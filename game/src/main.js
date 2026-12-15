// Double Vision boot and frame loop.
//
// The two scene pictures are rendered once per scene into offscreen
// canvases; each frame blits them with the colour mode applied, then draws
// the living layer on top: found rings, hint glow, particles, wrong-click
// crosses, the magnifier lens and the keyboard crosshair.

import { SCENES, PANEL_W, PANEL_H } from './scene-catalog.js';
import { GameState, prepareScene } from './game-state.js';
import { renderScene, preloadPhotos, photoImage } from './photo-painter.js';
import { hitTest, alreadyFoundAt } from './differences.js';
import { InputController } from './input.js';
import * as hud from './hud.js';
import * as sound from './audio.js';
import { requestedShot, applyShot } from './shots.js';
import { clampViewport, worldToScreen } from './viewport.js';

const state = new GameState();
const canvases = [document.getElementById('panel-left'), document.getElementById('panel-right')];
const wraps = [document.getElementById('wrap-left'), document.getElementById('wrap-right')];
const offscreens = [document.createElement('canvas'), document.createElement('canvas')];

// Backing-store scale: at least 2x the panel so the HD prints stay sharp
// on retina screens (and in screenshots), capped at 3x to bound fill cost.
// All drawing stays in panel coordinates; the transform does the rest.
const VIEW_SCALE = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
canvases.forEach((canvas) => {
  canvas.width = PANEL_W * VIEW_SCALE;
  canvas.height = PANEL_H * VIEW_SCALE;
});

let frozenForShot = false;
let input = null; // created below; loadScene resets its view when it exists
let particles = [];
let wrongMarks = [];
const foundPopAt = new Map();
let winTimer = null;

function renderOffscreens() {
  renderScene(offscreens[0], state.scene, 0, renderOffscreens, VIEW_SCALE);
  renderScene(offscreens[1], state.scene, 1, renderOffscreens, VIEW_SCALE);
}

function loadScene(index) {
  state.loadScene(index);
  particles = [];
  wrongMarks = [];
  foundPopAt.clear();
  if (winTimer) { clearTimeout(winTimer); winTimer = null; }
  renderOffscreens();
  if (input) input.resetView();
  hud.buildProgressStrip(state);
  hud.hideOverlay();
  hud.setMessage(
    state.finished
      ? 'This scene is already cleared. Replay it or pick another.'
      : `Find ${state.remaining} differences in ${state.scene.name}. Scroll to zoom, drag to pan, tap to mark.`,
  );
}

const COLOR_FILTERS = {
  normal: 'none',
  sepia: 'sepia(0.62) saturate(0.92) contrast(1.04) brightness(1.02)',
  night: 'brightness(0.74) saturate(0.82) hue-rotate(14deg) contrast(1.06)',
};

function drawMarker(ctx, diff, now) {
  const z = input ? input.view.zoom : 1;
  const popAge = now - (foundPopAt.get(diff.id) ?? now - 1000);
  const pop = popAge < 320 ? 1 + Math.sin((popAge / 320) * Math.PI) * 0.35 : 1;
  const r = (diff.r + 4) * pop;
  ctx.save();
  ctx.strokeStyle = 'rgba(20, 60, 48, 0.9)';
  ctx.lineWidth = 7 / z;
  ctx.beginPath(); ctx.arc(diff.x, diff.y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#2ee6a8';
  ctx.lineWidth = 4 / z;
  ctx.beginPath(); ctx.arc(diff.x, diff.y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#1f7a6d';
  ctx.beginPath(); ctx.arc(diff.x + r * 0.72, diff.y - r * 0.72, 11 / z, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff8ea'; ctx.lineWidth = 2.4 / z; ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3 / z; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(diff.x + r * 0.72 - 5 / z, diff.y - r * 0.72);
  ctx.lineTo(diff.x + r * 0.72 - 1.5 / z, diff.y - r * 0.72 + 4 / z);
  ctx.lineTo(diff.x + r * 0.72 + 5.5 / z, diff.y - r * 0.72 - 4.5 / z);
  ctx.stroke();
  ctx.restore();
}

function drawHint(ctx, now) {
  if (!state.hintTarget || state.found.has(state.hintTarget.id)) return;
  const target = state.hintTarget;
  const pulse = 0.5 + Math.sin(now / 260) * 0.5;
  ctx.save();
  if (state.hintTier >= 2) {
    const qx = target.x < PANEL_W / 2 ? 0 : PANEL_W / 2;
    const qy = target.y < PANEL_H / 2 ? 0 : PANEL_H / 2;
    ctx.fillStyle = `rgba(255, 190, 80, ${0.13 + pulse * 0.08})`;
    ctx.fillRect(qx, qy, PANEL_W / 2, PANEL_H / 2);
    ctx.strokeStyle = 'rgba(255, 170, 60, 0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 7]);
    ctx.strokeRect(qx + 3, qy + 3, PANEL_W / 2 - 6, PANEL_H / 2 - 6);
    ctx.setLineDash([]);
  }
  const glowR = state.hintTier === 1 ? 150 : 105;
  const glow = ctx.createRadialGradient(target.x, target.y, 4, target.x, target.y, glowR);
  glow.addColorStop(0, `rgba(255, 214, 110, ${0.42 + pulse * 0.2})`);
  glow.addColorStop(1, 'rgba(255, 214, 110, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(target.x, target.y, glowR, 0, Math.PI * 2); ctx.fill();
  if (state.hintTier >= 3) {
    ctx.strokeStyle = '#ffb03a';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 8]);
    ctx.lineDashOffset = -now / 40;
    ctx.beginPath(); ctx.arc(target.x, target.y, target.r + 12 + pulse * 4, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawMagnifier(ctx, panel, pointer, lensZoom) {
  // The lens floats in screen space over the zoomed pictures: its centre is
  // where the cursor is on the panel, and it samples the full-resolution
  // photograph around the world point under the cursor, magnifying the
  // current view by lensZoom on top of whatever zoom the pictures are at.
  const radius = 82;
  const x = pointer.screenX;
  const y = pointer.screenY;
  const totalZoom = input.view.zoom * lensZoom;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.clip();
  ctx.filter = COLOR_FILTERS[state.colorMode];
  ctx.imageSmoothingQuality = 'high';
  const img = photoImage(state.scene, panel);
  const halfWorld = radius / totalZoom;
  if (img && img.naturalWidth) {
    const k = img.naturalWidth / PANEL_W;
    ctx.drawImage(
      img,
      (pointer.x - halfWorld) * k, (pointer.y - halfWorld) * k,
      halfWorld * 2 * k, halfWorld * 2 * k,
      x - radius, y - radius, radius * 2, radius * 2,
    );
  } else {
    const k = offscreens[panel].width / PANEL_W;
    ctx.drawImage(
      offscreens[panel],
      (pointer.x - halfWorld) * k, (pointer.y - halfWorld) * k,
      halfWorld * 2 * k, halfWorld * 2 * k,
      x - radius, y - radius, radius * 2, radius * 2,
    );
  }
  ctx.filter = 'none';
  if (state.colorMode === 'night') {
    ctx.fillStyle = 'rgba(24, 34, 84, 0.22)';
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  for (const diff of state.diffs) {
    if (!state.found.has(diff.id)) continue;
    const lx = x + (diff.x - pointer.x) * totalZoom;
    const ly = y + (diff.y - pointer.y) * totalZoom;
    if (Math.hypot(lx - x, ly - y) > radius + diff.r * totalZoom) continue;
    ctx.strokeStyle = '#2ee6a8';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(lx, ly, (diff.r + 4) * totalZoom, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = '#3a2413'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#e8a13a'; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#6b4226'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + radius * 0.72, y + radius * 0.72);
  ctx.lineTo(x + radius * 1.18, y + radius * 1.18);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath(); ctx.ellipse(x - radius * 0.36, y - radius * 0.44, radius * 0.34, radius * 0.16, -0.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawCrosshair(ctx, panel) {
  const cross = input.crosshair;
  const z = input.view.zoom;
  if (!cross.active || cross.panel !== panel) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(20, 12, 4, 0.85)'; ctx.lineWidth = 5 / z;
  ctx.beginPath(); ctx.arc(cross.x, cross.y, 17 / z, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 2.8 / z;
  ctx.beginPath(); ctx.arc(cross.x, cross.y, 17 / z, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  for (const [dx, dy] of [[-26, 0], [26, 0], [0, -26], [0, 26]]) {
    ctx.moveTo(cross.x + (dx * 0.62) / z, cross.y + (dy * 0.62) / z);
    ctx.lineTo(cross.x + dx / z, cross.y + dy / z);
  }
  ctx.stroke();
  ctx.restore();
}

function spawnParticles(panel, x, y) {
  const colors = ['#2ee6a8', '#ffd23a', '#ff8fa3', '#7fd0ff', '#fff8ea'];
  for (let i = 0; i < 26; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 130;
    particles.push({
      panel, x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 0, maxLife: 0.55 + Math.random() * 0.4,
      size: 2.5 + Math.random() * 3.5,
      color: colors[i % colors.length],
    });
  }
}

function drawPanel(panel, now, dt) {
  const ctx = canvases[panel].getContext('2d');
  const view = input.view;
  ctx.setTransform(VIEW_SCALE, 0, 0, VIEW_SCALE, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#20140a';
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  ctx.save();
  // World layer: the photograph and everything pinned to it, under the
  // shared zoom-and-pan transform. The full-resolution print is drawn
  // directly so a 400% zoom shows real pixels, not an enlarged downscale.
  ctx.translate(view.offsetX, view.offsetY);
  ctx.scale(view.zoom, view.zoom);
  ctx.filter = COLOR_FILTERS[state.colorMode];
  const img = photoImage(state.scene, panel);
  if (img && img.naturalWidth) ctx.drawImage(img, 0, 0, PANEL_W, PANEL_H);
  else ctx.drawImage(offscreens[panel], 0, 0, PANEL_W, PANEL_H);
  ctx.filter = 'none';
  if (state.colorMode === 'night') {
    ctx.fillStyle = 'rgba(24, 34, 84, 0.2)';
    ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  }
  drawHint(ctx, now);
  for (const diff of state.diffs) {
    if (state.found.has(diff.id)) drawMarker(ctx, diff, now);
  }
  for (const markEntry of wrongMarks) {
    if (markEntry.panel !== panel) continue;
    const age = (now - markEntry.at) / 650;
    if (age >= 1) continue;
    ctx.save();
    ctx.globalAlpha = 1 - age;
    ctx.strokeStyle = '#e83a2b';
    ctx.lineWidth = 7 / view.zoom;
    ctx.lineCap = 'round';
    const r = (16 + age * 8) / view.zoom;
    ctx.beginPath();
    ctx.moveTo(markEntry.x - r, markEntry.y - r); ctx.lineTo(markEntry.x + r, markEntry.y + r);
    ctx.moveTo(markEntry.x + r, markEntry.y - r); ctx.lineTo(markEntry.x - r, markEntry.y + r);
    ctx.stroke();
    ctx.restore();
  }
  for (const particle of particles) {
    if (particle.panel !== panel) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size / view.zoom, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  drawCrosshair(ctx, panel);
  ctx.restore();
  if (state.magnifierOn && input.pointer.inside) {
    drawMagnifier(ctx, panel, input.pointer, input.lensZoom);
  }
  void dt;
}

function mark(panel, x, y) {
  if (hud.overlayOpen() || state.finished || state.timedOut || state.gameOver) return;
  const diff = hitTest(state.diffs, state.found, x, y);
  if (diff) {
    const points = state.registerFind(diff);
    foundPopAt.set(diff.id, performance.now());
    spawnParticles(panel, diff.x, diff.y);
    spawnParticles(1 - panel, diff.x, diff.y);
    sound.playFind(state.streak);
    hud.setMessage(
      state.finished
        ? `${diff.label}. That was the last one!`
        : `${diff.label}! +${points} points, ${state.remaining} to go.`,
    );
    hud.refreshHud(state);
    if (state.finished) {
      sound.playWin();
      winTimer = setTimeout(showWin, 900);
    }
    return;
  }
  if (alreadyFoundAt(state.diffs, state.found, x, y)) {
    hud.setMessage('Already ringed. The remaining ones are sneakier.');
    return;
  }
  state.registerWrong();
  wrongMarks.push({ panel, x, y, at: performance.now() });
  wraps[panel].classList.remove('shake');
  void wraps[panel].offsetWidth;
  wraps[panel].classList.add('shake');
  sound.playWrong();
  hud.setMessage(state.gameOver
    ? 'That was the last heart.'
    : `Nothing changed there. One heart gone — ${state.lives} left, ${state.remaining} still hiding.`);
  hud.refreshHud(state);
  if (state.gameOver) {
    sound.playLose();
    setTimeout(showGameOver, 650);
  } else if (state.timedOut) showTimeout();
}

function requestHint() {
  if (hud.overlayOpen() || state.finished || state.gameOver) return;
  const hint = state.requestHint();
  if (!hint) {
    hud.setMessage('No hints left in this level. Zoom in and trust your eyes.');
    hud.refreshHud(state);
    return;
  }
  sound.playHint();
  const where = hint.tier === 1
    ? 'A warm glow marks the neighbourhood.'
    : hint.tier === 2
      ? 'The lit quadrant holds it.'
      : 'There it is, inside the dashed circle.';
  hud.setMessage(`Hint ${hint.tier} of 3: ${where} (${state.hintsLeft} left)`);
  hud.refreshHud(state);
}

function openMenu() {
  sound.playClick();
  hud.showSceneMenu(state, (index) => {
    sound.playClick();
    loadScene(index);
  });
}

function showWin() {
  hud.showWinCard(
    state,
    () => loadScene((state.sceneIndex + 1) % SCENES.length),
    openMenu,
    () => { state.resetScene(); loadScene(state.sceneIndex); },
  );
}

function showGameOver() {
  hud.showGameOverCard(
    state,
    () => { state.resetScene(); loadScene(state.sceneIndex); },
    openMenu,
  );
}

function showTimeout() {
  sound.playLose();
  hud.showTimeoutCard(
    state,
    () => { state.resetScene(); loadScene(state.sceneIndex); },
    openMenu,
  );
}

function syncControls() {
  document.querySelectorAll('#mode-seg .seg-btn').forEach((btn) => {
    btn.classList.toggle('is-on', btn.dataset.mode === state.mode);
  });
  document.querySelectorAll('#color-seg .seg-btn').forEach((btn) => {
    btn.classList.toggle('is-on', btn.dataset.color === state.colorMode);
  });
  const lensBtn = document.getElementById('btn-magnifier');
  lensBtn.classList.toggle('is-on', state.magnifierOn);
  lensBtn.setAttribute('aria-pressed', String(state.magnifierOn));
  if (input) hud.refreshZoom(input.view);
}

function toggleLens() {
  state.magnifierOn = !state.magnifierOn;
  sound.playClick();
  hud.setMessage(state.magnifierOn
    ? 'Magnifier up, mirrored on both pictures. Scroll zooms the pictures; Shift+scroll sizes the lens.'
    : 'Magnifier down.');
  syncControls();
}

function cycleColor() {
  const order = ['normal', 'sepia', 'night'];
  state.colorMode = order[(order.indexOf(state.colorMode) + 1) % order.length];
  sound.playClick();
  syncControls();
}

input = new InputController(canvases, {
  mark,
  hint: requestHint,
  toggleLens,
  menu: () => (hud.overlayOpen() ? hud.hideOverlay() : openMenu()),
  cycleColor,
  restart: () => { state.resetScene(); loadScene(state.sceneIndex); },
  escape: () => hud.hideOverlay(),
  lensOn: () => state.magnifierOn,
  viewChanged: (view) => {
    hud.refreshZoom(view);
    canvases.forEach((canvas) => canvas.classList.toggle('is-zoomed', view.zoom > 1.001));
  },
});

document.getElementById('btn-menu').addEventListener('click', openMenu);
document.getElementById('btn-help').addEventListener('click', () => { sound.playClick(); hud.showHelp(); });
document.getElementById('btn-hint').addEventListener('click', requestHint);
document.getElementById('btn-magnifier').addEventListener('click', toggleLens);
document.getElementById('btn-overlay-close').addEventListener('click', () => hud.hideOverlay());
function setMode(mode) {
  if (mode === state.mode) { syncControls(); return; }
  state.mode = mode;
  sound.playClick();
  state.resetScene();
  loadScene(state.sceneIndex);
  hud.setMessage(state.mode === 'blitz'
    ? 'Blitz: 90 seconds, wrong taps cost a heart and 5 seconds. Go!'
    : 'Relaxed: the clock counts up, take your time.');
  syncControls();
}

function setColor(color) {
  state.colorMode = color;
  sound.playClick();
  syncControls();
}

document.querySelectorAll('#mode-seg .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => setMode(btn.dataset.mode));
});
document.querySelectorAll('#color-seg .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => setColor(btn.dataset.color));
});
document.getElementById('btn-zoom-in').addEventListener('click', () => { sound.playClick(); input.zoomStep(1.3); });
document.getElementById('btn-zoom-out').addEventListener('click', () => { sound.playClick(); input.zoomStep(1 / 1.3); });
document.getElementById('btn-zoom-reset').addEventListener('click', () => { sound.playClick(); input.resetView(); });
const settingsActions = {
  setMode: (mode) => { setMode(mode); hud.hideOverlay(); },
  setColor: (color) => { setColor(color); hud.showSettings(state, settingsActions); },
  toggleLens: () => { toggleLens(); hud.showSettings(state, settingsActions); },
  help: () => hud.showHelp(),
};
document.getElementById('btn-settings').addEventListener('click', () => {
  sound.playClick();
  hud.showSettings(state, settingsActions);
});

preloadPhotos(SCENES);
loadScene(0);
syncControls();

const shotName = requestedShot();
if (shotName) {
  applyShot(shotName, {
    state,
    loadScene,
    prepare: prepareScene,
    openMenu,
    setMessage: hud.setMessage,
    syncControls,
    refresh: () => hud.refreshHud(state),
    placePointer: (panel, x, y) => {
      const screen = worldToScreen(input.view, x, y);
      input.pointer = { panel, x, y, screenX: screen.x, screenY: screen.y, inside: true };
      input.crosshair = { panel, x, y, active: false };
    },
    setView: (zoom, offsetX, offsetY) => {
      input.view.zoom = zoom;
      input.view.offsetX = offsetX;
      input.view.offsetY = offsetY;
      clampViewport(input.view);
      hud.refreshZoom(input.view);
      canvases.forEach((canvas) => canvas.classList.toggle('is-zoomed', input.view.zoom > 1.001));
    },
  });
  // Screenshot states hold still: no timer drift while the shutter clicks.
  frozenForShot = true;
}

let lastFrame = performance.now();
let timerRefreshAt = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!hud.overlayOpen() && !frozenForShot) {
    const wasTimedOut = state.timedOut;
    state.tick(dt);
    if (state.timedOut && !wasTimedOut) showTimeout();
  }
  for (const particle of particles) {
    particle.life += dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 260 * dt;
  }
  particles = particles.filter((particle) => particle.life < particle.maxLife);
  wrongMarks = wrongMarks.filter((markEntry) => now - markEntry.at < 700);
  drawPanel(0, now, dt);
  drawPanel(1, now, dt);
  if (now - timerRefreshAt > 200) {
    timerRefreshAt = now;
    hud.refreshTimer(state);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
