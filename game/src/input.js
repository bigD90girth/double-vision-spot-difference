// Mouse, touch and keyboard input for both panels.
//
// Both pictures share one zoom-and-pan viewport (viewport.js): scroll or
// pinch to zoom the photographs themselves — not just the magnifier — drag
// to pan when zoomed, double-click to jump in or back out, and the twin
// picture follows every move exactly. A tap still marks a difference, so
// clicks are told apart from drags by how far the pointer travelled, and a
// single tap waits a beat so a double-click zoom never also spends a heart.
// Pointer and crosshair positions are kept in world (photograph)
// coordinates, with the screen position alongside for the lens, so
// hit-testing is the same at 100% and at 400%.

import { PANEL_W, PANEL_H } from './scene-catalog.js';
import {
  createViewport, resetViewport, screenToWorld, worldToScreen,
  zoomAt, zoomBy, panBy, centreOn, isWorldVisible,
} from './viewport.js';

const DRAG_THRESHOLD = 7; // panel pixels before a press becomes a pan
const DOUBLE_TAP_MS = 280; // a lone tap waits this long for a second tap

export class InputController {
  constructor(canvases, actions) {
    this.canvases = canvases; // [left, right]
    this.actions = actions;
    this.view = createViewport();
    this.pointer = { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2, screenX: PANEL_W / 2, screenY: PANEL_H / 2, inside: false };
    this.crosshair = { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2, active: false };
    this.lensZoom = 2.1;
    this.pointers = new Map(); // pointerId -> {panel, screenX, screenY}
    this.press = null; // single-pointer press being tracked for tap vs drag
    this.pinch = null; // two-pointer gesture state
    this.pendingTap = null; // tap held briefly in case it is a double-click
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

  setPointer(panel, screen) {
    const world = screenToWorld(this.view, screen.x, screen.y);
    this.pointer = { panel, x: world.x, y: world.y, screenX: screen.x, screenY: screen.y, inside: true };
    this.crosshair = { panel, x: world.x, y: world.y, active: this.crosshair.active };
  }

  notifyView() {
    if (this.actions.viewChanged) this.actions.viewChanged(this.view);
  }

  zoomStep(factor) {
    zoomBy(this.view, PANEL_W / 2, PANEL_H / 2, factor);
    this.notifyView();
  }

  resetView() {
    resetViewport(this.view);
    this.notifyView();
  }

  // Double-click: jump to 250% on the spot clicked, or back to the whole
  // picture when already zoomed in.
  toggleZoom(panel, screen) {
    if (this.view.zoom > 1.05) resetViewport(this.view);
    else zoomAt(this.view, screen.x, screen.y, 2.5);
    this.setPointer(panel, screen);
    this.notifyView();
  }

  cancelPendingTap() {
    if (this.pendingTap) {
      clearTimeout(this.pendingTap.timer);
      this.pendingTap = null;
    }
  }

  bindPointer() {
    this.canvases.forEach((canvas, panel) => {
      canvas.style.touchAction = 'none'; // pinch and pan are ours, not the browser's
      canvas.addEventListener('pointermove', (event) => {
        const screen = this.panelPoint(canvas, event);
        this.setPointer(panel, screen);
        if (!this.pointers.has(event.pointerId)) return;
        const previous = this.pointers.get(event.pointerId);
        this.pointers.set(event.pointerId, { panel, screenX: screen.x, screenY: screen.y });

        if (this.pointers.size === 2 && this.pinch) {
          const [a, b] = [...this.pointers.values()];
          const mid = { x: (a.screenX + b.screenX) / 2, y: (a.screenY + b.screenY) / 2 };
          const dist = Math.max(1, Math.hypot(a.screenX - b.screenX, a.screenY - b.screenY));
          panBy(this.view, mid.x - this.pinch.mid.x, mid.y - this.pinch.mid.y);
          zoomAt(this.view, mid.x, mid.y, this.pinch.zoom * (dist / this.pinch.dist));
          this.pinch.mid = mid;
          this.notifyView();
          return;
        }

        if (this.press && this.press.pointerId === event.pointerId) {
          const travelled = Math.hypot(screen.x - this.press.startX, screen.y - this.press.startY);
          if (travelled > DRAG_THRESHOLD) this.press.dragging = true;
          if (this.press.dragging && this.view.zoom > 1) {
            panBy(this.view, screen.x - previous.screenX, screen.y - previous.screenY);
            this.setPointer(panel, screen);
            this.notifyView();
          }
        }
      });

      canvas.addEventListener('pointerleave', () => {
        if (this.pointer.panel === panel && this.pointers.size === 0) this.pointer.inside = false;
      });

      canvas.addEventListener('pointerdown', (event) => {
        const screen = this.panelPoint(canvas, event);
        this.setPointer(panel, screen);
        try { canvas.setPointerCapture(event.pointerId); } catch { /* synthetic or already-released pointer */ }
        this.pointers.set(event.pointerId, { panel, screenX: screen.x, screenY: screen.y });

        if (this.pointers.size === 2) {
          // Second finger down: this is a pinch, never a mark.
          this.cancelPendingTap();
          this.press = null;
          const [a, b] = [...this.pointers.values()];
          this.pinch = {
            mid: { x: (a.screenX + b.screenX) / 2, y: (a.screenY + b.screenY) / 2 },
            dist: Math.max(1, Math.hypot(a.screenX - b.screenX, a.screenY - b.screenY)),
            zoom: this.view.zoom,
          };
          return;
        }

        // Second tap inside the window is a double-click zoom, and the
        // held first tap is dropped instead of marking the picture.
        if (this.pendingTap
          && Math.hypot(screen.x - this.pendingTap.screen.x, screen.y - this.pendingTap.screen.y) < 40) {
          this.cancelPendingTap();
          this.press = { pointerId: event.pointerId, panel, startX: screen.x, startY: screen.y, dragging: false, consumed: true };
          this.toggleZoom(panel, screen);
          return;
        }
        this.press = { pointerId: event.pointerId, panel, startX: screen.x, startY: screen.y, dragging: false, consumed: false };
      });

      const release = (event) => {
        const screen = this.panelPoint(canvas, event);
        const wasPinching = this.pointers.size >= 2;
        this.pointers.delete(event.pointerId);
        if (this.pointers.size < 2) this.pinch = null;
        if (wasPinching || !this.press || this.press.pointerId !== event.pointerId) return;
        const press = this.press;
        this.press = null;
        if (press.consumed || press.dragging) return; // a pan never marks
        const world = screenToWorld(this.view, screen.x, screen.y);
        this.cancelPendingTap();
        const timer = setTimeout(() => {
          this.pendingTap = null;
          this.actions.mark(panel, world.x, world.y);
        }, DOUBLE_TAP_MS);
        this.pendingTap = { timer, screen };
      };
      canvas.addEventListener('pointerup', release);
      canvas.addEventListener('pointercancel', (event) => {
        this.pointers.delete(event.pointerId);
        if (this.pointers.size < 2) this.pinch = null;
        if (this.press && this.press.pointerId === event.pointerId) this.press = null;
      });

      canvas.addEventListener('wheel', (event) => {
        event.preventDefault();
        const screen = this.panelPoint(canvas, event);
        if (event.shiftKey && this.actions.lensOn()) {
          this.adjustLensZoom(event.deltaY < 0 ? 0.25 : -0.25);
          return;
        }
        // The wheel zooms the photographs themselves, centred on the
        // cursor, whether or not the magnifier is up.
        zoomBy(this.view, screen.x, screen.y, event.deltaY < 0 ? 1.18 : 1 / 1.18);
        this.setPointer(panel, screen);
        this.notifyView();
      }, { passive: false });
    });
  }

  adjustLensZoom(delta) {
    this.lensZoom = Math.max(1.4, Math.min(3.6, this.lensZoom + delta));
  }

  bindKeyboard() {
    window.addEventListener('keydown', (event) => {
      const key = event.key;
      const step = (event.shiftKey ? 4 : 16) / this.view.zoom;
      const move = (dx, dy) => {
        this.crosshair.active = true;
        this.crosshair.x = Math.max(8, Math.min(PANEL_W - 8, this.crosshair.x + dx));
        this.crosshair.y = Math.max(8, Math.min(PANEL_H - 8, this.crosshair.y + dy));
        if (!isWorldVisible(this.view, this.crosshair.x, this.crosshair.y)) {
          centreOn(this.view, this.crosshair.x, this.crosshair.y);
          this.notifyView();
        }
        const screen = worldToScreen(this.view, this.crosshair.x, this.crosshair.y);
        this.pointer = {
          panel: this.crosshair.panel, x: this.crosshair.x, y: this.crosshair.y,
          screenX: screen.x, screenY: screen.y, inside: true,
        };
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
        case '+': case '=': this.zoomStep(1.25); break;
        case '-': case '_': this.zoomStep(1 / 1.25); break;
        case '0': this.resetView(); break;
        case '[': this.adjustLensZoom(-0.3); break;
        case ']': this.adjustLensZoom(0.3); break;
        case 'Escape': this.actions.escape(); break;
        default: break;
      }
    });
  }
}
