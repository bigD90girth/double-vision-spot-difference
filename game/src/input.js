// Mouse and keyboard input for both panels.
//
// Pointer position is tracked in panel coordinates (600x450) whichever
// picture it is over, so the magnifier and crosshair can mirror between
// panels. The keyboard crosshair is a first-class way to play: arrows move
// it, Tab switches picture, Enter marks, and single keys drive hints, the
// lens, colour modes and the menu.

import { PANEL_W, PANEL_H } from './scene-catalog.js';

export class InputController {
  constructor(canvases, actions) {
    this.canvases = canvases; // [left, right]
    this.actions = actions;
    this.pointer = { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2, inside: false };
    this.crosshair = { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2, active: false };
    this.lensZoom = 2.1;
    this.bindPointer();
    this.bindKeyboard();
  }

  panelPoint(canvas, event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * PANEL_W,
      y: ((event.clientY - rect.top) / rect.height) * PANEL_H,
    };
  }

  bindPointer() {
    this.canvases.forEach((canvas, panel) => {
      canvas.addEventListener('pointermove', (event) => {
        const point = this.panelPoint(canvas, event);
        this.pointer = { panel, x: point.x, y: point.y, inside: true };
        this.crosshair = { panel, x: point.x, y: point.y, active: this.crosshair.active };
      });
      canvas.addEventListener('pointerleave', () => {
        if (this.pointer.panel === panel) this.pointer.inside = false;
      });
      canvas.addEventListener('pointerdown', (event) => {
        const point = this.panelPoint(canvas, event);
        this.pointer = { panel, x: point.x, y: point.y, inside: true };
        this.actions.mark(panel, point.x, point.y);
      });
      canvas.addEventListener('wheel', (event) => {
        if (!this.actions.lensOn()) return;
        event.preventDefault();
        this.adjustZoom(event.deltaY < 0 ? 0.25 : -0.25);
      }, { passive: false });
    });
  }

  adjustZoom(delta) {
    this.lensZoom = Math.max(1.4, Math.min(3.6, this.lensZoom + delta));
  }

  bindKeyboard() {
    window.addEventListener('keydown', (event) => {
      const key = event.key;
      const step = event.shiftKey ? 4 : 16;
      const move = (dx, dy) => {
        this.crosshair.active = true;
        this.crosshair.x = Math.max(8, Math.min(PANEL_W - 8, this.crosshair.x + dx));
        this.crosshair.y = Math.max(8, Math.min(PANEL_H - 8, this.crosshair.y + dy));
        this.pointer = { ...this.crosshair, inside: true };
        event.preventDefault();
      };
      switch (key) {
        case 'ArrowLeft': move(-step, 0); break;
        case 'ArrowRight': move(step, 0); break;
        case 'ArrowUp': move(0, -step); break;
        case 'ArrowDown': move(0, step); break;
        case 'Tab':
          this.crosshair.panel = 1 - this.crosshair.panel;
          this.crosshair.active = true;
          this.pointer = { ...this.crosshair, inside: true };
          event.preventDefault();
          break;
        case 'Enter':
        case ' ':
          this.crosshair.active = true;
          this.actions.mark(this.crosshair.panel, this.crosshair.x, this.crosshair.y);
          event.preventDefault();
          break;
        case 'h': case 'H': this.actions.hint(); break;
        case 'l': case 'L': this.actions.toggleLens(); break;
        case 'm': case 'M': this.actions.menu(); break;
        case 'n': case 'N': this.actions.cycleColor(); break;
        case 'r': case 'R': this.actions.restart(); break;
        case '+': case '=': this.adjustZoom(0.3); break;
        case '-': case '_': this.adjustZoom(-0.3); break;
        case 'Escape': this.actions.escape(); break;
        default: break;
      }
    });
  }
}
