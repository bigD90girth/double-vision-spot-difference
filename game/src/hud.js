// Everything around the panels: counters, the progress strip, the scene
// menu with live thumbnails, the help card and the win card.

import { SCENES, DIFFS_PER_SCENE, totalDifferences, difficultyDots } from './scene-catalog.js';
import { prepareScene, formatTime, BLITZ_SECONDS, MAX_LIVES } from './game-state.js';
import { renderScene } from './photo-painter.js';

const el = (id) => document.getElementById(id);

export function buildProgressStrip(state) {
  const strip = el('progress-strip');
  strip.innerHTML = '';
  for (let i = 0; i < DIFFS_PER_SCENE; i++) {
    const slot = document.createElement('li');
    slot.textContent = String(i + 1);
    strip.appendChild(slot);
  }
  refreshHud(state);
}

export function refreshHud(state) {
  el('remaining-value').textContent = String(state.remaining);
  el('streak-value').textContent = state.streak > 1 ? `${state.streak} in a row` : String(state.streak);
  el('score-value').textContent = String(state.score);
  el('scene-number').textContent = `Level ${state.sceneIndex + 1} of ${SCENES.length}`;
  el('scene-name').textContent = state.scene.name;
  el('scene-difficulty').textContent =
    `${difficultyDots(state.scene)} ${state.scene.difficulty.label}`;
  el('scene-difficulty').title =
    `Difficulty ${state.scene.difficulty.dots} of 5 — scenes run easiest first`;
  el('scene-note').textContent = state.scene.note;
  el('versus-count').innerHTML = `${state.found.size}<small>/${DIFFS_PER_SCENE}</small>`;
  el('found-count').textContent = `${state.found.size}/${DIFFS_PER_SCENE}`;
  el('progress-count').textContent = `${state.found.size}/${DIFFS_PER_SCENE}`;
  el('overall-progress').textContent =
    `${state.totalFound} of ${totalDifferences()} found overall`;
  // Stars fill as the hunt progresses; hearts empty as wrong taps land.
  el('level-stars').textContent = '★'.repeat(state.stars) + '☆'.repeat(3 - state.stars);
  el('level-stars').title = `${state.stars} of 3 stars earned in this level`;
  el('hearts').innerHTML = Array.from({ length: MAX_LIVES }, (_, i) =>
    `<span class="heart${i < state.lives ? '' : ' is-lost'}">${i < state.lives ? '♥' : '♡'}</span>`).join('');
  el('hearts').title = `${state.lives} of ${MAX_LIVES} hearts left — a wrong tap loses one`;
  const badge = el('hint-badge');
  badge.textContent = String(state.hintsLeft);
  badge.classList.toggle('is-empty', state.hintsLeft <= 0);
  el('btn-hint').disabled = state.hintsLeft <= 0;
  el('btn-hint').title = state.hintsLeft > 0
    ? `${state.hintsLeft} hints left in this level${state.hintTier ? ` (current hint ${state.hintTier} of 3)` : ''}`
    : 'No hints left in this level';

  const slots = el('progress-strip').children;
  for (let i = 0; i < slots.length; i++) {
    slots[i].classList.toggle('is-found', i < state.found.size);
    slots[i].textContent = i < state.found.size ? '✓' : '?';
    slots[i].classList.toggle(
      'is-hinted',
      Boolean(state.hintTarget) && i === state.found.size,
    );
  }
  refreshTimer(state);
}

export function refreshZoom(view) {
  el('zoom-level').textContent = `${Math.round(view.zoom * 100)}%`;
  el('btn-zoom-out').disabled = view.zoom <= 1.001;
  el('btn-zoom-in').disabled = view.zoom >= 3.999;
  el('btn-zoom-reset').disabled = view.zoom <= 1.001;
}

export function refreshTimer(state) {
  const timerStat = el('stat-timer');
  if (state.mode === 'blitz') {
    el('timer-label').textContent = 'blitz left';
    el('timer-value').textContent = formatTime(state.timeLeft);
    timerStat.classList.toggle('is-danger', state.timeLeft <= 15 && !state.finished);
  } else {
    el('timer-label').textContent = 'time';
    el('timer-value').textContent = formatTime(state.elapsed);
    timerStat.classList.remove('is-danger');
  }
}

export function setMessage(text) {
  el('message').textContent = text;
}

export function showOverlay(titleHtml) {
  el('overlay-title').innerHTML = titleHtml;
  el('overlay').classList.remove('hidden');
}

export function hideOverlay() {
  el('overlay').classList.add('hidden');
}

export function overlayOpen() {
  return !el('overlay').classList.contains('hidden');
}

// Scene menu: twelve cards, each a real thumbnail render of that scene.
export function showSceneMenu(state, onPick) {
  showOverlay(`Pick a scene <span class="overlay-sub">${SCENES.length} stages, easiest first · ${totalDifferences()} differences · ${state.totalFound} found</span>`);
  const body = el('overlay-body');
  body.innerHTML = '';
  const grid = document.createElement('div');
  grid.id = 'scene-grid';
  SCENES.forEach((scene, index) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'scene-card' + (index === state.sceneIndex ? ' is-current' : '');
    const thumb = document.createElement('canvas');
    const prepared = prepareScene(index);
    renderScene(thumb, prepared.scene, 0, () => renderScene(thumb, prepared.scene, 0, null, 1), 1);
    card.appendChild(thumb);
    const foundCount = state.progress[index].size;
    const dots = Array.from({ length: DIFFS_PER_SCENE }, (_, i) =>
      i < foundCount ? '●' : '<span class="dot-off">●</span>').join('');
    const info = document.createElement('div');
    info.className = 'card-body';
    info.innerHTML =
      `<div class="card-name">${index + 1}. ${scene.name}</div>` +
      `<div class="card-meta"><span>${foundCount}/${DIFFS_PER_SCENE} found</span>` +
      `<span class="card-dots">${dots}</span></div>` +
      `<div class="card-difficulty">${difficultyDots(scene)} ${scene.difficulty.label}</div>`;
    card.appendChild(info);
    card.addEventListener('click', () => onPick(index));
    grid.appendChild(card);
  });
  body.appendChild(grid);
}

export function showHelp() {
  showOverlay('How to play');
  el('overlay-body').innerHTML = `
    <div class="help-cols">
      <div>
        <h3>The hunt</h3>
        <p>Two pictures, ${DIFFS_PER_SCENE} differences. Click a changed spot in
        <em>either</em> picture to ring it. A wrong tap costs one of your five
        hearts, 5 seconds and your streak — lose every heart and the level
        restarts. Three finds in a row earn a heart back.</p>
        <p><strong>Zoom right in:</strong> scroll, pinch, double-click or use the
        + / − buttons to zoom both photographs together up to 400%, then drag
        to pan. The twin picture always shows the same corner at the same
        size, and clicks land true at any zoom. Reset view (or <kbd>0</kbd>)
        brings the whole picture back.</p>
        <p>The twelve stages run easiest first. Early on the changes are big
        and bold — a boat gone, a whole terrace turned gold. Later they get
        smaller and closer in tone to what was there, buried in crowds of
        white houses, a tunnel of near-identical torii gates, an island
        of coloured rooftops seen from the air, and finally every lit
        sign in Shibuya at once. The dots
        next to each scene name say how much trouble you are in.</p>
        <h3>Hints, in three strengths</h3>
        <p>Press <kbd>H</kbd> or the lightbulb: first a warm glow over the
        area, then the quadrant lights up, then an exact circle. You get five
        hint presses a level — the badge counts them down — and each press
        costs a few points.</p>
        <h3>Modes</h3>
        <p><strong>Relaxed</strong> counts up, no pressure. <strong>Blitz</strong>
        gives you ${BLITZ_SECONDS} seconds a scene and pays a bonus for every
        second left. Day, Sepia and Night re-light both pictures.</p>
      </div>
      <div>
        <h3>Keyboard play</h3>
        <p><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd> move the crosshair,
        <kbd>Tab</kbd> switches picture, <kbd>Enter</kbd> marks a spot,
        <kbd>Shift</kbd> moves slowly for fine aim.</p>
        <p><kbd>+</kbd>/<kbd>−</kbd> zoom both pictures, <kbd>0</kbd> resets
        the view, <kbd>L</kbd> toggles the magnifier lens
        (<kbd>[</kbd>/<kbd>]</kbd> size it), <kbd>H</kbd> asks for a hint,
        <kbd>M</kbd> opens the scene menu, <kbd>N</kbd> cycles
        Day/Sepia/Night, <kbd>R</kbd> restarts the scene, <kbd>Esc</kbd>
        closes cards. The gear opens settings.</p>
        <h3>Scoring</h3>
        <p>Every find pays 100 plus streak and speed bonuses. All
        ${totalDifferences()} differences across ${SCENES.length} scenes are
        fair-sized: nothing here is a single sneaky pixel.</p>
      </div>
    </div>
    <div class="credits">
      <h3>Photo credits</h3>
      <p>Real landmark photographs, cropped and edited for the twin picture.
      The altered versions are shared under the same license as each source.</p>
      <ul>${SCENES.map((scene) => `<li><strong>${scene.name}:</strong> ${scene.credit}</li>`).join('')}</ul>
    </div>`;
}

export function showWinCard(state, onNext, onMenu, onReplay) {
  const lastScene = state.sceneIndex === SCENES.length - 1;
  const title = state.allComplete
    ? 'Every difference found!'
    : `Scene cleared — ${state.scene.name}`;
  showOverlay(title);
  const body = el('overlay-body');
  body.innerHTML = `
    <div class="win-summary">
      <div class="win-big">${state.found.size} / ${DIFFS_PER_SCENE} found</div>
      <p>Time ${formatTime(state.elapsed)} · best streak ${state.bestStreak} ·
      wrong clicks ${state.wrongClicks} · hints ${state.hintsUsed}</p>
      <p>Score <strong>${state.score}</strong> · ${state.totalFound} of
      ${totalDifferences()} differences found overall.</p>
      <div class="win-actions">
        <button type="button" class="bar-btn" id="win-replay">Replay scene</button>
        <button type="button" class="bar-btn" id="win-menu">All scenes</button>
        <button type="button" class="bar-btn primary" id="win-next">
          ${lastScene ? 'Back to scene 1' : 'Next scene →'}</button>
      </div>
    </div>`;
  el('win-replay').addEventListener('click', onReplay);
  el('win-menu').addEventListener('click', onMenu);
  el('win-next').addEventListener('click', onNext);
}

export function showTimeoutCard(state, onRetry, onMenu) {
  showOverlay('Out of time!');
  const body = el('overlay-body');
  body.innerHTML = `
    <div class="win-summary">
      <div class="win-big">${state.found.size} / ${DIFFS_PER_SCENE} found</div>
      <p>The blitz clock beat you this time. The remaining
      ${state.remaining} differences are still hiding in ${state.scene.name}.</p>
      <div class="win-actions">
        <button type="button" class="bar-btn" id="timeout-menu">All scenes</button>
        <button type="button" class="bar-btn primary" id="timeout-retry">Try again</button>
      </div>
    </div>`;
  el('timeout-retry').addEventListener('click', onRetry);
  el('timeout-menu').addEventListener('click', onMenu);
}

// Settings: the same timer and lighting choices as the bar, gathered
// behind the gear with the rules that go with them.
export function showSettings(state, actions) {
  showOverlay('Settings');
  const body = el('overlay-body');
  body.innerHTML = `
    <div class="settings-rows">
      <div class="settings-row"><span>Timer</span>
        <div class="seg" id="settings-mode">
          <button type="button" data-mode="relaxed" class="seg-btn${state.mode === 'relaxed' ? ' is-on' : ''}">Relaxed</button>
          <button type="button" data-mode="blitz" class="seg-btn${state.mode === 'blitz' ? ' is-on' : ''}">Blitz 90s</button>
        </div></div>
      <div class="settings-row"><span>Lighting</span>
        <div class="seg" id="settings-color">
          <button type="button" data-color="normal" class="seg-btn${state.colorMode === 'normal' ? ' is-on' : ''}">Day</button>
          <button type="button" data-color="sepia" class="seg-btn${state.colorMode === 'sepia' ? ' is-on' : ''}">Sepia</button>
          <button type="button" data-color="night" class="seg-btn${state.colorMode === 'night' ? ' is-on' : ''}">Night</button>
        </div></div>
      <div class="settings-row"><span>Magnifier lens</span>
        <button type="button" class="bar-btn${state.magnifierOn ? ' is-on' : ''}" id="settings-lens">${state.magnifierOn ? 'On' : 'Off'}</button></div>
      <p class="settings-note">Five hearts a level, five hint presses, zoom to
      400% with scroll, pinch or double-click and drag to pan — both pictures
      move together. Changing the timer restarts the level.</p>
      <div class="win-actions">
        <button type="button" class="bar-btn" id="settings-help">How to play</button>
        <button type="button" class="bar-btn primary" id="settings-done">Back to the hunt</button>
      </div>
    </div>`;
  body.querySelectorAll('#settings-mode .seg-btn').forEach((btn) =>
    btn.addEventListener('click', () => actions.setMode(btn.dataset.mode)));
  body.querySelectorAll('#settings-color .seg-btn').forEach((btn) =>
    btn.addEventListener('click', () => actions.setColor(btn.dataset.color)));
  el('settings-lens').addEventListener('click', actions.toggleLens);
  el('settings-help').addEventListener('click', actions.help);
  el('settings-done').addEventListener('click', hideOverlay);
}

export function showGameOverCard(state, onRetry, onMenu) {
  showOverlay('Out of hearts!');
  const body = el('overlay-body');
  body.innerHTML = `
    <div class="win-summary">
      <div class="win-big hearts-empty">♡ ♡ ♡ ♡ ♡</div>
      <p>Five wrong taps and the hearts are gone. You had ringed
      ${state.found.size} of ${DIFFS_PER_SCENE} in ${state.scene.name} —
      retry the level with fresh hearts and hints, or pick another scene.</p>
      <div class="win-actions">
        <button type="button" class="bar-btn" id="gameover-menu">All scenes</button>
        <button type="button" class="bar-btn primary" id="gameover-retry">Retry level</button>
      </div>
    </div>`;
  el('gameover-retry').addEventListener('click', onRetry);
  el('gameover-menu').addEventListener('click', onMenu);
}
