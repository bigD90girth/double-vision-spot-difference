// The state of a hunt: which scene, what is found, streak, timer and score.
//
// Kept free of DOM and canvas so the rules (penalties, blitz countdown,
// hint tiers, scene completion) can be read and tested on their own.

import { SCENES, DIFFS_PER_SCENE } from './scene-catalog.js';
import { buildLayout } from './scene-painter.js';
import { chooseDifferences } from './differences.js';

export const BLITZ_SECONDS = 90;
export const WRONG_PENALTY_SECONDS = 5;

export function prepareScene(sceneIndex) {
  const scene = SCENES[sceneIndex];
  const layout = buildLayout(scene, sceneIndex);
  const diffs = chooseDifferences(scene, sceneIndex, layout);
  return { scene, sceneIndex, layout, diffs };
}

export class GameState {
  constructor() {
    this.mode = 'relaxed'; // 'relaxed' counts up, 'blitz' counts down
    this.colorMode = 'normal'; // 'normal' | 'sepia' | 'night'
    this.magnifierOn = false;
    this.progress = SCENES.map(() => new Set()); // found diff ids per scene
    this.bestTimes = SCENES.map(() => null);
    this.score = 0;
    this.loadScene(0);
  }

  loadScene(sceneIndex) {
    const prepared = prepareScene(sceneIndex);
    this.scene = prepared.scene;
    this.sceneIndex = sceneIndex;
    this.layout = prepared.layout;
    this.diffs = prepared.diffs;
    this.found = this.progress[sceneIndex];
    this.streak = 0;
    this.bestStreak = 0;
    this.wrongClicks = 0;
    this.hintsUsed = 0;
    this.hintTier = 0; // 0 none, 1 area glow, 2 quadrant, 3 exact circle
    this.hintTarget = null;
    this.elapsed = 0;
    this.timeLeft = BLITZ_SECONDS;
    this.finished = this.found.size >= DIFFS_PER_SCENE;
    this.timedOut = false;
    this.lastFindAt = null;
  }

  get remaining() {
    return DIFFS_PER_SCENE - this.found.size;
  }

  get totalFound() {
    return this.progress.reduce((sum, set) => sum + set.size, 0);
  }

  get allComplete() {
    return this.totalFound >= SCENES.length * DIFFS_PER_SCENE;
  }

  tick(dtSeconds) {
    if (this.finished || this.timedOut) return;
    this.elapsed += dtSeconds;
    if (this.mode === 'blitz') {
      this.timeLeft -= dtSeconds;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.timedOut = true;
      }
    }
  }

  // Returns points earned. Faster finds and longer streaks pay more.
  registerFind(diff) {
    this.found.add(diff.id);
    this.streak += 1;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    const speedBonus = this.lastFindAt === null ? 40 : Math.max(0, 60 - Math.floor(this.elapsed - this.lastFindAt) * 4);
    this.lastFindAt = this.elapsed;
    const points = 100 + this.streak * 25 + speedBonus;
    this.score += points;
    if (this.hintTarget && this.hintTarget.id === diff.id) this.clearHint();
    if (this.remaining === 0) {
      this.finished = true;
      const previousBest = this.bestTimes[this.sceneIndex];
      if (previousBest === null || this.elapsed < previousBest) {
        this.bestTimes[this.sceneIndex] = this.elapsed;
      }
      const clearBonus = this.mode === 'blitz' ? Math.ceil(this.timeLeft) * 10 : 250;
      this.score += clearBonus;
      return points + clearBonus;
    }
    return points;
  }

  registerWrong() {
    this.wrongClicks += 1;
    this.streak = 0;
    this.score = Math.max(0, this.score - 30);
    if (this.mode === 'blitz') {
      this.timeLeft = Math.max(0, this.timeLeft - WRONG_PENALTY_SECONDS);
      if (this.timeLeft === 0) this.timedOut = true;
    } else {
      this.elapsed += WRONG_PENALTY_SECONDS;
    }
  }

  // Each press sharpens the hint on the same target: glow, quadrant, circle.
  requestHint() {
    const unfound = this.diffs.filter((diff) => !this.found.has(diff.id));
    if (unfound.length === 0) return null;
    if (!this.hintTarget || this.found.has(this.hintTarget.id) || this.hintTier >= 3) {
      this.hintTarget = unfound[0];
      this.hintTier = 1;
    } else {
      this.hintTier += 1;
    }
    this.hintsUsed += 1;
    this.score = Math.max(0, this.score - this.hintTier * 15);
    return { target: this.hintTarget, tier: this.hintTier };
  }

  clearHint() {
    this.hintTarget = null;
    this.hintTier = 0;
  }

  resetScene() {
    this.progress[this.sceneIndex] = new Set();
    this.loadScene(this.sceneIndex);
  }
}

export function formatTime(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}
