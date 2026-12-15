// Painting a whole scene: layered backdrop, shelves of props, a character,
// an animal, and the painted sign. Both pictures come from the same layout;
// the changed picture applies the difference mutations while drawing, so the
// two panels are identical everywhere except the eight chosen spots.

import { PANEL_W, PANEL_H } from './scene-catalog.js';
import { drawProp, drawStarShape, INK } from './prop-painter.js';
import { mutatedProp, seededRandom } from './differences.js';

const SHELF_ROWS = [188, 266, 344];
const SHELF_XS = [54, 136, 218, 300, 382, 464, 546];
const HANGING_XS = [46, 126, 206, 394, 474, 554];
const FLOOR_XS = [158, 232, 306, 380, 452];
const PATTERNS = [null, null, null, 'dots', 'stripes', 'star'];

// Place every prop once. The layout is the single source of truth for both
// panels and for the difference hotspots.
export function buildLayout(scene, sceneIndex) {
  const rand = seededRandom(500 + sceneIndex * 104729);
  const items = [];
  let serial = 0;
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const add = (type, x, y, s, zone) => {
    items.push({
      id: `p${serial++}`,
      type,
      x: Math.round(x + (rand() - 0.5) * 10),
      y: Math.round(y + (rand() - 0.5) * 6),
      s: Math.round(s * scene.propScale * (0.92 + rand() * 0.16)),
      color: pick(scene.palette.colors),
      pattern: pick(PATTERNS),
      flip: rand() > 0.72,
      zone,
    });
  };

  HANGING_XS.forEach((x, i) => {
    add(scene.hanging[i % scene.hanging.length], x, 116 + (i % 2) * 14, 46, 'hanging');
  });
  SHELF_ROWS.forEach((y, row) => {
    SHELF_XS.forEach((x) => add(pick(scene.props), x, y, 56, `shelf${row}`));
    // Small clutter between the main props: the density the eye gets lost in.
    const clutter = Math.round(5 * scene.density);
    for (let i = 0; i < clutter; i++) {
      add(pick(scene.props), 95 + i * 82 + rand() * 18, y + 8, 30, `clutter${row}`);
    }
  });
  FLOOR_XS.forEach((x) => add(pick(scene.props), x, 410, 62, 'floor'));
  add('plant', 34, 402, 58, 'floor');
  add('plant', 568, 402, 58, 'floor');

  items.push({ id: 'sign', type: 'sign', x: PANEL_W / 2, y: 50, s: 64, color: scene.palette.accent, zone: 'sign' });
  items.push({ id: 'character', type: scene.character, x: 524, y: 398, s: 96, zone: 'character' });
  items.push({ id: 'animal', type: scene.animal, x: 92, y: 424, s: 44, zone: 'character' });
  return items;
}

function paintWall(ctx, scene, sceneIndex) {
  const { palette } = scene;
  const grad = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  grad.addColorStop(0, palette.wall);
  grad.addColorStop(0.72, palette.wall2);
  grad.addColorStop(1, palette.floor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  // Wallpaper flecks and drifting motes of light, same in both pictures.
  const rand = seededRandom(9000 + sceneIndex * 331);
  ctx.fillStyle = 'rgba(255,248,234,0.16)';
  for (let i = 0; i < 90; i++) {
    ctx.beginPath();
    ctx.arc(rand() * PANEL_W, rand() * 360, 1 + rand() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(20,10,4,0.18)';
  ctx.lineWidth = 2;
  for (let x = 75; x < PANEL_W; x += 75) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 372); ctx.stroke();
  }
}

function paintBackdrop(ctx, scene, sceneIndex) {
  const { palette } = scene;
  const rand = seededRandom(3000 + sceneIndex * 977);
  ctx.save();

  if (scene.backdrop === 'glass' || scene.backdrop === 'arches') {
    // Tall arched windows with pale light behind the shelves.
    for (const cx of [105, 300, 495]) {
      ctx.fillStyle = 'rgba(255,246,214,0.5)';
      ctx.beginPath();
      ctx.moveTo(cx - 62, 368);
      ctx.lineTo(cx - 62, 130);
      ctx.quadraticCurveTo(cx, 52, cx + 62, 130);
      ctx.lineTo(cx + 62, 368);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = palette.trim; ctx.lineWidth = 5; ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, 78); ctx.lineTo(cx, 368); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 62, 220); ctx.lineTo(cx + 62, 220); ctx.stroke();
    }
  } else if (scene.backdrop === 'harbor') {
    // Low sun, distant boats, masts.
    const sun = ctx.createRadialGradient(472, 108, 4, 472, 108, 90);
    sun.addColorStop(0, 'rgba(255,236,180,0.95)');
    sun.addColorStop(0.35, 'rgba(255,205,120,0.55)');
    sun.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.fillStyle = sun;
    ctx.beginPath(); ctx.arc(472, 108, 90, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.arc(472, 108, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(60,35,20,0.75)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    for (const [bx, by, bs] of [[86, 150, 1], [196, 128, 0.7], [540, 168, 0.8]]) {
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 52 * bs); ctx.stroke();
      ctx.fillStyle = 'rgba(255,248,234,0.92)';
      ctx.beginPath();
      ctx.moveTo(bx + 3, by - 50 * bs); ctx.lineTo(bx + 30 * bs, by - 8 * bs); ctx.lineTo(bx + 3, by - 8 * bs);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(90,50,28,0.95)';
      ctx.beginPath();
      ctx.moveTo(bx - 30 * bs, by); ctx.lineTo(bx + 34 * bs, by); ctx.lineTo(bx + 22 * bs, by + 13 * bs); ctx.lineTo(bx - 18 * bs, by + 13 * bs);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(43,29,18,0.8)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 5; i++) {
      const gx = 60 + rand() * 480;
      const gy = 56 + rand() * 60;
      ctx.beginPath();
      ctx.moveTo(gx - 11, gy); ctx.quadraticCurveTo(gx - 4, gy - 7, gx, gy);
      ctx.quadraticCurveTo(gx + 4, gy - 7, gx + 11, gy);
      ctx.stroke();
    }
  } else if (scene.backdrop === 'garden') {
    // Tree silhouettes and a picket fence behind everything.
    ctx.fillStyle = 'rgba(18,40,26,0.85)';
    for (const [tx, ts] of [[52, 1.15], [150, 0.85], [452, 0.9], [552, 1.2], [300, 0.65]]) {
      ctx.fillRect(tx - 7 * ts, 210, 14 * ts, 165);
      for (const [dx, dy, r] of [[0, 168, 58], [-42, 196, 42], [42, 196, 42], [0, 214, 48]]) {
        ctx.beginPath(); ctx.arc(tx + dx * ts, dy * ts + 40, r * ts, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = 'rgba(240,225,195,0.9)';
    for (let x = 8; x < PANEL_W; x += 34) {
      ctx.beginPath();
      ctx.moveTo(x, 356); ctx.lineTo(x + 9, 340); ctx.lineTo(x + 18, 356); ctx.lineTo(x + 18, 392); ctx.lineTo(x, 392);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillRect(0, 362, PANEL_W, 7);
  } else if (scene.backdrop === 'stalls') {
    // Striped awning over the whole stall.
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 ? palette.accent : '#f7ead2';
      ctx.beginPath();
      ctx.moveTo(i * 50, 0); ctx.lineTo(i * 50 + 50, 0); ctx.lineTo(i * 50 + 42, 58);
      ctx.quadraticCurveTo(i * 50 + 25, 72, i * 50 + 8, 58);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(38,24,14,0.5)'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.fillStyle = palette.trim;
    ctx.fillRect(6, 58, 13, 392);
    ctx.fillRect(PANEL_W - 19, 58, 13, 392);
  } else if (scene.backdrop === 'pegboard') {
    ctx.fillStyle = 'rgba(20,14,8,0.35)';
    for (let x = 26; x < PANEL_W; x += 34) {
      for (let y = 96; y < 366; y += 34) {
        ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  // Bunting across the top corners in every scene: instant festivity.
  for (const [x0, x1, sag] of [[-6, 238, 44], [362, 606, 44]]) {
    ctx.strokeStyle = 'rgba(38,24,14,0.75)'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x0, 6);
    ctx.quadraticCurveTo((x0 + x1) / 2, sag + 18, x1, 6);
    ctx.stroke();
    for (let i = 1; i < 7; i++) {
      const t = i / 7;
      const bx = x0 + (x1 - x0) * t;
      const by = 6 + (sag + 18 - 6) * 2 * t * (1 - t) + 4;
      ctx.fillStyle = palette.colors[i % palette.colors.length];
      ctx.beginPath();
      ctx.moveTo(bx - 13, by); ctx.lineTo(bx + 13, by); ctx.lineTo(bx, by + 26);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(38,24,14,0.6)'; ctx.lineWidth = 1.8; ctx.stroke();
    }
  }
  ctx.restore();
}

function paintShelvesAndFloor(ctx, scene) {
  const { palette } = scene;
  ctx.save();
  for (const y of SHELF_ROWS) {
    ctx.fillStyle = 'rgba(20,10,4,0.3)';
    ctx.fillRect(14, y + 38, PANEL_W - 28, 10);
    ctx.fillStyle = palette.shelf;
    ctx.beginPath(); ctx.roundRect(10, y + 27, PANEL_W - 20, 13, 4); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = 'rgba(255,248,234,0.22)';
    ctx.fillRect(14, y + 29, PANEL_W - 28, 3.5);
    for (const bx of [40, 290, 540]) {
      ctx.fillStyle = palette.trim;
      ctx.beginPath();
      ctx.moveTo(bx, y + 40); ctx.lineTo(bx + 22, y + 40); ctx.lineTo(bx, y + 60);
      ctx.closePath(); ctx.fill();
    }
  }
  // Floor boards and a patterned rug.
  ctx.fillStyle = palette.floor;
  ctx.fillRect(0, 442 - 62, PANEL_W, 70);
  ctx.strokeStyle = 'rgba(20,10,4,0.4)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, 380); ctx.lineTo(PANEL_W, 380); ctx.stroke();
  for (let x = 30; x < PANEL_W; x += 62) {
    ctx.beginPath(); ctx.moveTo(x, 382); ctx.lineTo(x - 14, PANEL_H); ctx.stroke();
  }
  ctx.fillStyle = palette.accent;
  ctx.beginPath(); ctx.ellipse(300, 432, 205, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = 'rgba(255,248,234,0.85)';
  ctx.beginPath(); ctx.ellipse(300, 432, 168, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = palette.accent;
  ctx.beginPath(); ctx.ellipse(300, 432, 118, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function paintSign(ctx, scene, variant) {
  const lines = variant === 1 ? scene.signAlt : scene.sign;
  const x = PANEL_W / 2;
  const y = 50;
  ctx.save();
  ctx.strokeStyle = 'rgba(38,24,14,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - 78, 0); ctx.lineTo(x - 88, y - 24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 78, 0); ctx.lineTo(x + 88, y - 24); ctx.stroke();
  ctx.fillStyle = 'rgba(20,10,4,0.35)';
  ctx.beginPath(); ctx.roundRect(x - 102, y - 25, 208, 58, 10); ctx.fill();
  ctx.fillStyle = '#f7ead2';
  ctx.beginPath(); ctx.roundRect(x - 106, y - 29, 208, 58, 10); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.strokeStyle = scene.palette.accent; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.roundRect(x - 98, y - 22, 192, 44, 7); ctx.stroke();
  ctx.fillStyle = '#3a2413';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(lines[0], x, y - 10);
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillStyle = scene.palette.accent;
  ctx.fillText(lines[1], x, y + 13);
  drawStarShape(ctx, x - 86, y, 8, scene.palette.accent);
  drawStarShape(ctx, x + 86, y, 8, scene.palette.accent);
  ctx.restore();
}

// A small round-headed character whose hat and outfit say who they are.
function paintCharacter(ctx, scene, x, y, s) {
  const { palette } = scene;
  const kind = scene.character;
  ctx.save();
  ctx.fillStyle = 'rgba(20,10,4,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + s * 0.5, s * 0.34, s * 0.08, 0, 0, Math.PI * 2); ctx.fill();
  // Robe / coat body.
  ctx.fillStyle = palette.accent;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.3, y + s * 0.48);
  ctx.quadraticCurveTo(x - s * 0.34, y - s * 0.02, x - s * 0.16, y - s * 0.16);
  ctx.lineTo(x + s * 0.16, y - s * 0.16);
  ctx.quadraticCurveTo(x + s * 0.34, y - s * 0.02, x + s * 0.3, y + s * 0.48);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
  ctx.fillStyle = 'rgba(255,248,234,0.9)';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.13, y - s * 0.15); ctx.lineTo(x + s * 0.13, y - s * 0.15); ctx.lineTo(x, y + s * 0.1);
  ctx.closePath(); ctx.fill();
  // Arms, one raised holding the scene's tool of trade.
  ctx.strokeStyle = palette.accent; ctx.lineWidth = s * 0.11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - s * 0.2, y - s * 0.06); ctx.quadraticCurveTo(x - s * 0.42, y + s * 0.14, x - s * 0.36, y + s * 0.3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + s * 0.2, y - s * 0.06); ctx.quadraticCurveTo(x + s * 0.44, y - s * 0.18, x + s * 0.42, y - s * 0.34); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  for (const [hx, hy] of [[-0.36, 0.32], [0.42, -0.36]]) {
    ctx.beginPath(); ctx.arc(x + hx * s, y + hy * s, s * 0.07, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  }
  const held = {
    witch: 'flask', vendor: 'fan', mechanic: 'wrench', gardener: 'flower', sailor: 'lantern',
    cook: 'teapot', conductor: 'bell', librarian: 'book', fisher: 'fish', drummer: 'drum',
  }[kind] || 'star';
  drawProp(ctx, held, x + s * 0.46, y - s * 0.44, s * 0.42, palette.colors[1], { shadow: false });
  // Head.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(x, y - s * 0.34, s * 0.21, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
  ctx.fillStyle = '#5d3d24';
  ctx.beginPath(); ctx.arc(x - s * 0.19, y - s * 0.26, s * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + s * 0.19, y - s * 0.26, s * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b1d12';
  for (const dx of [-0.075, 0.075]) {
    ctx.beginPath(); ctx.arc(x + dx * s, y - s * 0.35, s * 0.026, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#2b1d12'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x, y - s * 0.29, s * 0.08, 0.3, Math.PI - 0.3); ctx.stroke();
  ctx.fillStyle = 'rgba(232,106,146,0.65)';
  for (const dx of [-0.14, 0.14]) {
    ctx.beginPath(); ctx.ellipse(x + dx * s, y - s * 0.28, s * 0.05, s * 0.03, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (kind === 'librarian') {
    ctx.strokeStyle = '#2b1d12'; ctx.lineWidth = 2.4;
    for (const dx of [-0.08, 0.08]) {
      ctx.beginPath(); ctx.arc(x + dx * s, y - s * 0.35, s * 0.065, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(x - s * 0.015, y - s * 0.35); ctx.lineTo(x + s * 0.015, y - s * 0.35); ctx.stroke();
  }
  // Hat per trade.
  ctx.fillStyle = palette.trim;
  if (kind === 'witch') {
    ctx.beginPath(); ctx.ellipse(x, y - s * 0.5, s * 0.34, s * 0.08, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - s * 0.2, y - s * 0.5);
    ctx.quadraticCurveTo(x - s * 0.05, y - s * 0.92, x + s * 0.24, y - s * 0.98);
    ctx.quadraticCurveTo(x + s * 0.1, y - s * 0.7, x + s * 0.2, y - s * 0.5);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    drawStarShape(ctx, x + s * 0.02, y - s * 0.66, s * 0.07, '#ffe9b0');
  } else if (kind === 'cook') {
    ctx.fillStyle = '#fff8ea';
    for (const [dx, dy, r] of [[-0.14, -0.56, 0.13], [0, -0.64, 0.16], [0.14, -0.56, 0.13]]) {
      ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
    }
    ctx.fillRect(x - s * 0.2, y - s * 0.54, s * 0.4, s * 0.1);
    ctx.strokeRect(x - s * 0.2, y - s * 0.54, s * 0.4, s * 0.1);
  } else if (kind === 'gardener' || kind === 'vendor') {
    ctx.fillStyle = '#e8c87a';
    ctx.beginPath(); ctx.ellipse(x, y - s * 0.5, s * 0.36, s * 0.09, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y - s * 0.5, s * 0.2, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = palette.accent;
    ctx.fillRect(x - s * 0.2, y - s * 0.56, s * 0.4, s * 0.07);
  } else if (kind === 'drummer') {
    ctx.fillStyle = palette.accent;
    ctx.fillRect(x - s * 0.21, y - s * 0.56, s * 0.42, s * 0.11);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.strokeRect(x - s * 0.21, y - s * 0.56, s * 0.42, s * 0.11);
    ctx.beginPath(); ctx.arc(x, y - s * 0.56, s * 0.2, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = '#2b1d12'; ctx.fill();
  } else {
    // Flat cap for mechanic, sailor, conductor, fisher, librarian.
    ctx.beginPath(); ctx.arc(x, y - s * 0.48, s * 0.22, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x + s * 0.12, y - s * 0.47, s * 0.24, s * 0.06, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = palette.glow;
    ctx.beginPath(); ctx.arc(x, y - s * 0.62, s * 0.045, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function paintAnimal(ctx, scene, x, y, s) {
  const kind = scene.animal;
  const c = scene.palette.colors[3];
  ctx.save();
  ctx.fillStyle = 'rgba(20,10,4,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + s * 0.42, s * 0.4, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineJoin = 'round';
  if (kind === 'cat' || kind === 'dog') {
    const fur = kind === 'cat' ? '#3a3040' : '#b47a45';
    ctx.strokeStyle = fur; ctx.lineWidth = s * 0.13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - s * 0.34, y + s * 0.24);
    ctx.quadraticCurveTo(x - s * 0.62, y - s * 0.1, x - s * 0.5, y - s * 0.42); ctx.stroke();
    ctx.fillStyle = fur;
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.14, s * 0.38, s * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.beginPath(); ctx.arc(x + s * 0.3, y - s * 0.18, s * 0.24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (kind === 'cat') {
      for (const dx of [0.16, 0.44]) {
        ctx.beginPath();
        ctx.moveTo(x + (dx - 0.1) * s, y - s * 0.34); ctx.lineTo(x + dx * s, y - s * 0.58); ctx.lineTo(x + (dx + 0.1) * s, y - s * 0.34);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#8a5a33';
      ctx.beginPath(); ctx.ellipse(x + s * 0.14, y - s * 0.2, s * 0.1, s * 0.22, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8cfa8';
      ctx.beginPath(); ctx.ellipse(x + s * 0.48, y - s * 0.1, s * 0.14, s * 0.1, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = kind === 'cat' ? '#ffe066' : '#2b1d12';
    for (const dx of [0.22, 0.38]) {
      ctx.beginPath(); ctx.arc(x + dx * s, y - s * 0.2, s * 0.045, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#e86a92';
    ctx.beginPath(); ctx.arc(x + (kind === 'cat' ? 0.3 : 0.56) * s, y - s * 0.1, s * 0.04, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c;
    ctx.fillRect(x + s * 0.12, y + s * 0.02, s * 0.36, s * 0.09);
  } else {
    // Bird, seagull or owl on a little perch.
    ctx.strokeStyle = '#6e4a2c'; ctx.lineWidth = s * 0.1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - s * 0.42, y + s * 0.4); ctx.lineTo(x + s * 0.42, y + s * 0.34); ctx.stroke();
    const feather = kind === 'seagull' ? '#f4f6f8' : kind === 'owl' ? '#8a6a48' : c;
    ctx.fillStyle = feather;
    ctx.beginPath(); ctx.ellipse(x, y, s * 0.3, s * 0.38, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = 'rgba(255,248,234,0.9)';
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.14, s * 0.18, s * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = feather;
    ctx.beginPath(); ctx.ellipse(x - s * 0.26, y + s * 0.02, s * 0.13, s * 0.26, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y - s * 0.38, s * 0.23, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (kind === 'owl') {
      for (const dx of [-0.16, 0.16]) {
        ctx.beginPath();
        ctx.moveTo(x + (dx - 0.08) * s, y - s * 0.52); ctx.lineTo(x + dx * s, y - s * 0.72); ctx.lineTo(x + (dx + 0.08) * s, y - s * 0.52);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = '#fff8ea';
      for (const dx of [-0.09, 0.09]) {
        ctx.beginPath(); ctx.arc(x + dx * s, y - s * 0.4, s * 0.09, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    ctx.fillStyle = '#2b1d12';
    for (const dx of [-0.09, 0.09]) {
      ctx.beginPath(); ctx.arc(x + dx * s, y - s * 0.4, s * 0.04, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#f2a13a';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.07, y - s * 0.3); ctx.lineTo(x + s * 0.07, y - s * 0.3); ctx.lineTo(x, y - s * 0.18);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// Render one picture (variant 0 = original, 1 = changed) into a canvas.
export function renderScene(canvas, scene, sceneIndex, layout, diffs, variant) {
  canvas.width = PANEL_W;
  canvas.height = PANEL_H;
  const ctx = canvas.getContext('2d');
  const diffByItem = new Map(diffs.map((diff) => [diff.itemId, diff]));

  paintWall(ctx, scene, sceneIndex);
  paintBackdrop(ctx, scene, sceneIndex);
  paintShelvesAndFloor(ctx, scene);

  // Hanging strings first so props sit on them.
  ctx.save();
  ctx.strokeStyle = 'rgba(38,24,14,0.8)'; ctx.lineWidth = 2.2;
  for (const item of layout) {
    if (item.zone !== 'hanging') continue;
    ctx.beginPath(); ctx.moveTo(item.x, 0); ctx.lineTo(item.x, item.y - item.s * 0.5); ctx.stroke();
  }
  ctx.restore();

  // Props back-to-front, then the character and animal in front of them all
  // so their faces are never hidden behind a plant pot.
  const drawOrder = [...layout]
    .filter((item) => item.zone !== 'character')
    .sort((a, b) => a.y - b.y);
  for (const item of drawOrder) {
    if (item.id === 'sign') { paintSign(ctx, scene, variant); continue; }
    const shown = variant === 1 ? mutatedProp(item, diffByItem.get(item.id)) : item;
    if (!shown) continue;
    drawProp(ctx, shown.type, shown.x, shown.y, shown.s, shown.color, {
      pattern: shown.pattern, flip: shown.flip, shadow: shown.shadow,
    });
    if (shown.extraCopies) {
      drawProp(ctx, shown.type, shown.x - shown.s * 0.62, shown.y + shown.s * 0.22, shown.s * 0.55, shown.color, { pattern: shown.pattern });
      drawProp(ctx, shown.type, shown.x + shown.s * 0.62, shown.y + shown.s * 0.22, shown.s * 0.55, shown.color, { pattern: shown.pattern });
    }
  }

  const character = layout.find((item) => item.id === 'character');
  const animal = layout.find((item) => item.id === 'animal');
  if (animal) paintAnimal(ctx, scene, animal.x, animal.y, animal.s);
  if (character) paintCharacter(ctx, scene, character.x, character.y, character.s);

  // Warm vignette to seat the illustration in its frame.
  const vignette = ctx.createRadialGradient(300, 215, 240, 300, 225, 470);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(24,12,4,0.34)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}
