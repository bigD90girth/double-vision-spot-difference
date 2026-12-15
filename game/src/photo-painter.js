// Painting a scene picture: the landmark photo itself, drawn to fill the
// panel. Photos load once and stay cached; while one is still arriving the
// panel shows a dusk gradient with the scene name, then the caller is told
// to repaint through onReady. The two variants are the original photograph
// and its composited twin — nothing is drawn over them here, the living
// layer (rings, hints, lens) belongs to main.js.
//
// The prints ship at 1600x1200, well above the 600x450 panel, and panels
// render into a backing canvas at least twice panel size. The magnifier
// samples the full-resolution image element directly (photoImage below),
// never a downscaled canvas, so zooming in shows real detail instead of
// enlarged blur.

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

// The full-resolution image element for a scene variant, or null while it
// is still loading. The magnifier draws from this so the lens always has
// the original pixels, however far it zooms.
export function photoImage(scene, variant, onReady) {
  return loadPhoto(scene.photos[variant], onReady);
}

export function renderScene(canvas, scene, variant, onReady, scale = 2) {
  canvas.width = PANEL_W * scale;
  canvas.height = PANEL_H * scale;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  const img = loadPhoto(scene.photos[variant], onReady);
  if (img) {
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return;
  }
  ctx.scale(scale, scale);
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
