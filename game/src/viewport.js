// The shared zoom-and-pan viewport for both pictures.
//
// One viewport drives both panels, so zooming or dragging either picture
// moves the twin by exactly the same amount and the two prints always show
// the same corner at the same size — comparing a detail never means hunting
// for it twice. Coordinates: "world" is the 600x450 photograph, "screen" is
// where a point lands on the panel. screen = world * zoom + offset, and the
// offset is clamped so the photograph always covers the whole panel (no
// empty margins to get lost in). Pure maths, no DOM, so the logic test can
// prove a click lands on the same difference at any zoom and pan.

import { PANEL_W, PANEL_H } from './scene-catalog.js';

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

export function createViewport() {
  return { zoom: 1, offsetX: 0, offsetY: 0 };
}

export function clampViewport(view) {
  view.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, view.zoom));
  view.offsetX = Math.max(PANEL_W - PANEL_W * view.zoom, Math.min(0, view.offsetX));
  view.offsetY = Math.max(PANEL_H - PANEL_H * view.zoom, Math.min(0, view.offsetY));
  return view;
}

export function worldToScreen(view, x, y) {
  return { x: x * view.zoom + view.offsetX, y: y * view.zoom + view.offsetY };
}

export function screenToWorld(view, x, y) {
  return { x: (x - view.offsetX) / view.zoom, y: (y - view.offsetY) / view.zoom };
}

// Zoom so the world point under the cursor stays under the cursor: the
// corner you are looking at is the corner that grows.
export function zoomAt(view, screenX, screenY, nextZoom) {
  const anchor = screenToWorld(view, screenX, screenY);
  view.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoom));
  view.offsetX = screenX - anchor.x * view.zoom;
  view.offsetY = screenY - anchor.y * view.zoom;
  return clampViewport(view);
}

export function zoomBy(view, screenX, screenY, factor) {
  return zoomAt(view, screenX, screenY, view.zoom * factor);
}

// Pan by a screen-space drag delta. At 1x the clamp pins the offset to
// zero, so dragging an unzoomed picture does nothing, as it should.
export function panBy(view, dx, dy) {
  view.offsetX += dx;
  view.offsetY += dy;
  return clampViewport(view);
}

export function resetViewport(view) {
  view.zoom = 1;
  view.offsetX = 0;
  view.offsetY = 0;
  return view;
}

// Centre a world point in the panel at the current zoom (keyboard play
// uses this to keep the crosshair on screen).
export function centreOn(view, worldX, worldY) {
  view.offsetX = PANEL_W / 2 - worldX * view.zoom;
  view.offsetY = PANEL_H / 2 - worldY * view.zoom;
  return clampViewport(view);
}

export function isWorldVisible(view, worldX, worldY, margin = 24) {
  const screen = worldToScreen(view, worldX, worldY);
  return screen.x >= margin && screen.x <= PANEL_W - margin
    && screen.y >= margin && screen.y <= PANEL_H - margin;
}
