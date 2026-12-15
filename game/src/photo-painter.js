// Painting a scene picture: the landmark photo itself, drawn to fill the
// panel. Photos load once and stay cached; while one is still arriving the
// panel shows a dusk gradient with the scene name, then the caller is told
// to repaint through onReady. The two variants are the original photograph
// and its composited twin — nothing is drawn over them here, the living
// layer (rings, hints, lens) belongs to main.js.

import { PANEL_W, PANEL_H } from './scene-catalog.js';

const cache = new Map();

function loadPhoto(src, onReady) {
  let entry = cache.get(src);
  if (!entry) {
    const img = new Image();
    entry = { img, ready: false, waiters: [] };
    img.onload = () => {
      entry.ready = true;
      entry.waiters.splice(0).forEach((fn) => fn());
    };
    img.src = src;
    cache.set(src, entry);
  }
  if (entry.ready) return entry.img;
  if (onReady) entry.waiters.push(onReady);
  return null;
}

// Warm every photo up front so scene switches and the menu feel instant.
export function preloadPhotos(scenes) {
  scenes.forEach((scene) => scene.photos.forEach((src) => loadPhoto(src)));
}

export function renderScene(canvas, scene, variant, onReady) {
  canvas.width = PANEL_W;
  canvas.height = PANEL_H;
  const ctx = canvas.getContext('2d');
  const img = loadPhoto(scene.photos[variant], onReady);
  if (img) {
    ctx.drawImage(img, 0, 0, PANEL_W, PANEL_H);
    return;
  }
  const sky = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  sky.addColorStop(0, '#2c4a7c');
  sky.addColorStop(0.62, '#7d6a8f');
  sky.addColorStop(1, '#e8a13a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  ctx.fillStyle = 'rgba(255,248,234,0.92)';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(scene.name, PANEL_W / 2, PANEL_H / 2 - 8);
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText('developing the photograph…', PANEL_W / 2, PANEL_H / 2 + 24);
}
