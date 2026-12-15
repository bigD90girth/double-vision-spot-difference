// Drawing every little object that fills the scenes.
//
// One painter per prop family, all sharing the same chunky outline style so
// both panels read as one illustration at thumbnail size. A prop is drawn
// centred on (x, y) inside a box roughly `s` pixels wide; `opts` carries the
// pattern, flip and shadow switches the difference engine can change.

export const INK = 'rgba(38, 24, 14, 0.92)';

function outline(ctx, width = 2.6) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amount);
  const g = clamp(((n >> 8) & 255) + amount);
  const b = clamp((n & 255) + amount);
  return `rgb(${r},${g},${b})`;
}

export function propShadow(ctx, x, y, s) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 10, 4, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.46, s * 0.42, s * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function patternMarks(ctx, x, y, s, pattern, color) {
  if (!pattern) return;
  ctx.save();
  ctx.fillStyle = pattern === 'dots' ? 'rgba(255,248,234,0.9)' : shade(color.startsWith('#') ? color : '#888888', -55);
  if (pattern === 'dots') {
    for (const [dx, dy] of [[-0.2, -0.14], [0.16, -0.2], [0, 0.08], [-0.24, 0.18], [0.24, 0.14]]) {
      ctx.beginPath();
      ctx.arc(x + dx * s, y + dy * s, s * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'stripes') {
    for (const dy of [-0.22, -0.02, 0.18]) ctx.fillRect(x - s * 0.3, y + dy * s, s * 0.6, s * 0.09);
  } else if (pattern === 'star') {
    drawStarShape(ctx, x, y - s * 0.02, s * 0.2, '#fff8ea');
  }
  ctx.restore();
}

export function drawStarShape(ctx, x, y, r, fill) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  outline(ctx, 2.2);
  ctx.restore();
}

const PAINTERS = {
  bottle(ctx, x, y, s, c, o) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.1, y - s * 0.48);
    ctx.lineTo(x + s * 0.1, y - s * 0.48);
    ctx.lineTo(x + s * 0.12, y - s * 0.2);
    ctx.quadraticCurveTo(x + s * 0.34, y - s * 0.05, x + s * 0.32, y + s * 0.2);
    ctx.quadraticCurveTo(x + s * 0.3, y + s * 0.46, x, y + s * 0.46);
    ctx.quadraticCurveTo(x - s * 0.3, y + s * 0.46, x - s * 0.32, y + s * 0.2);
    ctx.quadraticCurveTo(x - s * 0.34, y - s * 0.05, x - s * 0.12, y - s * 0.2);
    ctx.closePath(); ctx.fill(); outline(ctx);
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(x - s * 0.11, y - s * 0.58, s * 0.22, s * 0.13);
    ctx.strokeRect(x - s * 0.11, y - s * 0.58, s * 0.22, s * 0.13);
    ctx.fillStyle = 'rgba(255,248,234,0.85)';
    ctx.fillRect(x - s * 0.19, y + s * 0.02, s * 0.38, s * 0.26);
    ctx.strokeRect(x - s * 0.19, y + s * 0.02, s * 0.38, s * 0.26);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(x - s * 0.24, y - s * 0.12, s * 0.09, s * 0.44);
    patternMarks(ctx, x, y + s * 0.14, s * 0.8, o.pattern, c);
  },
  flask(ctx, x, y, s, c, o) {
    ctx.fillStyle = 'rgba(220,240,245,0.75)';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.09, y - s * 0.5); ctx.lineTo(x + s * 0.09, y - s * 0.5);
    ctx.lineTo(x + s * 0.36, y + s * 0.42); ctx.quadraticCurveTo(x, y + s * 0.52, x - s * 0.36, y + s * 0.42);
    ctx.closePath(); ctx.fill(); outline(ctx);
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.22, y + s * 0.08); ctx.lineTo(x + s * 0.22, y + s * 0.08);
    ctx.lineTo(x + s * 0.33, y + s * 0.4); ctx.quadraticCurveTo(x, y + s * 0.49, x - s * 0.33, y + s * 0.4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const [dx, dy, r] of [[-0.1, 0.3, 0.05], [0.08, 0.22, 0.07], [0, 0.38, 0.04]]) {
      ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
    }
    patternMarks(ctx, x, y + s * 0.24, s * 0.7, o.pattern, c);
  },
  jar(ctx, x, y, s, c, o) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.roundRect(x - s * 0.3, y - s * 0.32, s * 0.6, s * 0.78, s * 0.12);
    ctx.fill(); outline(ctx);
    ctx.fillStyle = shade(c.startsWith('#') ? c : '#888888', -45);
    ctx.beginPath(); ctx.roundRect(x - s * 0.34, y - s * 0.48, s * 0.68, s * 0.18, s * 0.07); ctx.fill(); outline(ctx);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(x - s * 0.2, y - s * 0.2, s * 0.1, s * 0.52);
    patternMarks(ctx, x, y + s * 0.08, s, o.pattern, c);
  },
  candle(ctx, x, y, s, c, o) {
    const glow = ctx.createRadialGradient(x, y - s * 0.42, 2, x, y - s * 0.42, s * 0.75);
    glow.addColorStop(0, 'rgba(255,214,120,0.55)');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y - s * 0.42, s * 0.75, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.roundRect(x - s * 0.17, y - s * 0.28, s * 0.34, s * 0.74, s * 0.06); ctx.fill(); outline(ctx);
    ctx.fillStyle = 'rgba(255,248,234,0.9)';
    ctx.beginPath(); ctx.ellipse(x, y - s * 0.28, s * 0.17, s * 0.06, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb85c';
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.62);
    ctx.quadraticCurveTo(x + s * 0.13, y - s * 0.42, x, y - s * 0.32);
    ctx.quadraticCurveTo(x - s * 0.13, y - s * 0.42, x, y - s * 0.62);
    ctx.fill(); outline(ctx, 2);
    patternMarks(ctx, x, y + s * 0.12, s * 0.75, o.pattern, c);
  },
  book(ctx, x, y, s, c, o) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.roundRect(x - s * 0.3, y - s * 0.44, s * 0.6, s * 0.9, s * 0.05); ctx.fill(); outline(ctx);
    ctx.fillStyle = '#fff8ea';
    ctx.fillRect(x + s * 0.14, y - s * 0.38, s * 0.12, s * 0.78);
    ctx.fillStyle = shade(c.startsWith('#') ? c : '#888888', -50);
    ctx.fillRect(x - s * 0.3, y - s * 0.44, s * 0.13, s * 0.9);
    ctx.strokeStyle = 'rgba(255,248,234,0.9)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x - s * 0.08, y - s * 0.24); ctx.lineTo(x + s * 0.08, y - s * 0.24);
    ctx.moveTo(x - s * 0.08, y - s * 0.1); ctx.lineTo(x + s * 0.08, y - s * 0.1); ctx.stroke();
    drawStarShape(ctx, x, y + s * 0.2, s * 0.13, '#ffe9b0');
    patternMarks(ctx, x - s * 0.05, y + s * 0.34, s * 0.6, o.pattern, c);
  },
  plant(ctx, x, y, s, c, o) {
    ctx.strokeStyle = '#2f7a3d'; ctx.lineWidth = 3;
    for (const a of [-0.8, -0.4, 0, 0.4, 0.8]) {
      ctx.beginPath(); ctx.moveTo(x, y + s * 0.12);
      ctx.quadraticCurveTo(x + Math.sin(a) * s * 0.4, y - s * 0.25, x + Math.sin(a) * s * 0.52, y - s * (0.42 - Math.abs(a) * 0.14));
      ctx.stroke();
      ctx.fillStyle = c;
      ctx.save();
      ctx.translate(x + Math.sin(a) * s * 0.52, y - s * (0.42 - Math.abs(a) * 0.14));
      ctx.rotate(a);
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.11, s * 0.2, 0, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2);
      ctx.restore();
    }
    ctx.fillStyle = '#b45a32';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.3, y + s * 0.08); ctx.lineTo(x + s * 0.3, y + s * 0.08);
    ctx.lineTo(x + s * 0.22, y + s * 0.46); ctx.lineTo(x - s * 0.22, y + s * 0.46);
    ctx.closePath(); ctx.fill(); outline(ctx);
    ctx.fillStyle = '#8a4020'; ctx.fillRect(x - s * 0.33, y, s * 0.66, s * 0.11);
    ctx.strokeRect(x - s * 0.33, y, s * 0.66, s * 0.11);
    patternMarks(ctx, x, y + s * 0.26, s * 0.8, o.pattern, '#b45a32');
  },
  mushroom(ctx, x, y, s, c, o) {
    ctx.fillStyle = '#f2e3c6';
    ctx.beginPath(); ctx.roundRect(x - s * 0.14, y - s * 0.05, s * 0.28, s * 0.5, s * 0.1); ctx.fill(); outline(ctx);
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.46, y - s * 0.02);
    ctx.quadraticCurveTo(x - s * 0.42, y - s * 0.5, x, y - s * 0.52);
    ctx.quadraticCurveTo(x + s * 0.42, y - s * 0.5, x + s * 0.46, y - s * 0.02);
    ctx.quadraticCurveTo(x, y + s * 0.1, x - s * 0.46, y - s * 0.02);
    ctx.fill(); outline(ctx);
    ctx.fillStyle = 'rgba(255,248,234,0.92)';
    for (const [dx, dy, r] of [[-0.22, -0.3, 0.08], [0.14, -0.38, 0.06], [0.28, -0.16, 0.05], [-0.02, -0.18, 0.05]]) {
      ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
    }
    patternMarks(ctx, x, y + s * 0.22, s * 0.55, o.pattern, c);
  },
  skull(ctx, x, y, s, c, o) {
    ctx.fillStyle = '#efe6d0';
    ctx.beginPath(); ctx.ellipse(x, y - s * 0.12, s * 0.34, s * 0.36, 0, 0, Math.PI * 2); ctx.fill(); outline(ctx);
    ctx.beginPath(); ctx.roundRect(x - s * 0.2, y + s * 0.12, s * 0.4, s * 0.3, s * 0.06); ctx.fill(); outline(ctx);
    ctx.fillStyle = '#2b1d12';
    for (const dx of [-0.15, 0.15]) { ctx.beginPath(); ctx.ellipse(x + dx * s, y - s * 0.14, s * 0.1, s * 0.13, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(x, y + s * 0.02); ctx.lineTo(x - s * 0.06, y + s * 0.14); ctx.lineTo(x + s * 0.06, y + s * 0.14); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    for (const dx of [-0.12, -0.04, 0.04, 0.12]) { ctx.beginPath(); ctx.moveTo(x + dx * s, y + s * 0.2); ctx.lineTo(x + dx * s, y + s * 0.38); ctx.stroke(); }
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(x + s * 0.26, y - s * 0.42, s * 0.09, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2);
    patternMarks(ctx, x, y - s * 0.36, s * 0.6, o.pattern, c);
  },
  lantern(ctx, x, y, s, c, o) {
    const glow = ctx.createRadialGradient(x, y, 2, x, y, s * 0.85);
    glow.addColorStop(0, 'rgba(255,200,110,0.5)');
    glow.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, s * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(x, y, s * 0.36, s * 0.42, 0, 0, Math.PI * 2); ctx.fill(); outline(ctx);
    ctx.strokeStyle = 'rgba(38,24,14,0.55)'; ctx.lineWidth = 2;
    for (const k of [-0.55, 0, 0.55]) {
      ctx.beginPath(); ctx.ellipse(x, y, Math.abs(k) * s * 0.36 + s * 0.05, s * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#8a4020';
    ctx.fillRect(x - s * 0.16, y - s * 0.52, s * 0.32, s * 0.12);
    ctx.fillRect(x - s * 0.16, y + s * 0.4, s * 0.32, s * 0.12);
    ctx.strokeRect(x - s * 0.16, y - s * 0.52, s * 0.32, s * 0.12);
    ctx.strokeStyle = c; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y + s * 0.52); ctx.lineTo(x, y + s * 0.72); ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.ellipse(x, y, s * 0.14, s * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    patternMarks(ctx, x, y, s * 0.9, o.pattern, c);
  },
  fruit(ctx, x, y, s, c, o) {
    ctx.fillStyle = '#8a6a48';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.44, y + s * 0.08); ctx.lineTo(x + s * 0.44, y + s * 0.08);
    ctx.lineTo(x + s * 0.34, y + s * 0.46); ctx.lineTo(x - s * 0.34, y + s * 0.46);
    ctx.closePath(); ctx.fill(); outline(ctx);
    ctx.strokeStyle = 'rgba(38,24,14,0.5)'; ctx.lineWidth = 2;
    for (const dy of [0.2, 0.33]) { ctx.beginPath(); ctx.moveTo(x - s * 0.4, y + dy * s); ctx.lineTo(x + s * 0.4, y + dy * s); ctx.stroke(); }
    const fruits = [[-0.26, -0.06], [0, -0.18], [0.26, -0.06], [-0.13, 0.02], [0.13, 0.02]];
    fruits.forEach(([dx, dy], i) => {
      ctx.fillStyle = i % 2 ? shade(c.startsWith('#') ? c : '#888888', 35) : c;
      ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, s * 0.17, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2.2);
      ctx.fillStyle = '#2f7a3d';
      ctx.beginPath(); ctx.ellipse(x + dx * s + s * 0.07, y + dy * s - s * 0.17, s * 0.08, s * 0.045, -0.5, 0, Math.PI * 2); ctx.fill();
    });
    patternMarks(ctx, x, y + s * 0.27, s * 0.9, o.pattern, c);
  },
  dumpling(ctx, x, y, s, c, o) {
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.3, s * 0.46, s * 0.16, 0, 0, Math.PI * 2); ctx.fill(); outline(ctx);
    ctx.strokeStyle = 'rgba(38,24,14,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.3, s * 0.34, s * 0.1, 0, 0, Math.PI * 2); ctx.stroke();
    for (const [dx, dy] of [[-0.24, 0.08], [0, -0.08], [0.24, 0.08]]) {
      ctx.fillStyle = '#fff3dd';
      ctx.beginPath();
      ctx.moveTo(x + (dx - 0.2) * s, y + (dy + 0.16) * s);
      ctx.quadraticCurveTo(x + dx * s, y + (dy - 0.24) * s, x + (dx + 0.2) * s, y + (dy + 0.16) * s);
      ctx.quadraticCurveTo(x + dx * s, y + (dy + 0.24) * s, x + (dx - 0.2) * s, y + (dy + 0.16) * s);
      ctx.fill(); outline(ctx, 2.2);
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(x + dx * s, y + (dy - 0.05) * s, s * 0.055, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.6;
    for (const dx of [-0.16, 0.12]) {
      ctx.beginPath(); ctx.moveTo(x + dx * s, y - s * 0.34);
      ctx.quadraticCurveTo(x + (dx + 0.08) * s, y - s * 0.46, x + dx * s, y - s * 0.58); ctx.stroke();
    }
    patternMarks(ctx, x, y + s * 0.3, s * 0.8, o.pattern, c);
  },
  fan(ctx, x, y, s, c, o) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.34);
    ctx.arc(x, y + s * 0.34, s * 0.52, Math.PI * 1.12, Math.PI * 1.88);
    ctx.closePath(); ctx.fill(); outline(ctx);
    ctx.strokeStyle = 'rgba(38,24,14,0.6)'; ctx.lineWidth = 2.2;
    for (let i = 0; i <= 4; i++) {
      const a = Math.PI * (1.12 + i * 0.19);
      ctx.beginPath(); ctx.moveTo(x, y + s * 0.34);
      ctx.lineTo(x + Math.cos(a) * s * 0.52, y + s * 0.34 + Math.sin(a) * s * 0.52); ctx.stroke();
    }
    drawStarShape(ctx, x, y - s * 0.02, s * 0.13, '#fff8ea');
    ctx.fillStyle = '#8a4020';
    ctx.beginPath(); ctx.arc(x, y + s * 0.34, s * 0.08, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2);
    patternMarks(ctx, x, y - s * 0.16, s * 0.7, o.pattern, c);
  },
  teapot(ctx, x, y, s, c, o) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.08, s * 0.36, s * 0.32, 0, 0, Math.PI * 2); ctx.fill(); outline(ctx);
    ctx.beginPath();
    ctx.moveTo(x + s * 0.3, y - s * 0.02); ctx.lineTo(x + s * 0.56, y - s * 0.3); ctx.lineTo(x + s * 0.44, y + s * 0.08);
    ctx.closePath(); ctx.fill(); outline(ctx);
    ctx.strokeStyle = shade(c.startsWith('#') ? c : '#888888', -40); ctx.lineWidth = s * 0.09;
    ctx.beginPath(); ctx.arc(x - s * 0.42, y + s * 0.06, s * 0.17, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
    ctx.fillStyle = shade(c.startsWith('#') ? c : '#888888', -35);
    ctx.beginPath(); ctx.ellipse(x, y - s * 0.24, s * 0.2, s * 0.09, 0, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2);
    ctx.beginPath(); ctx.arc(x, y - s * 0.36, s * 0.07, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x + s * 0.5, y - s * 0.42);
    ctx.quadraticCurveTo(x + s * 0.58, y - s * 0.54, x + s * 0.5, y - s * 0.66); ctx.stroke();
    patternMarks(ctx, x, y + s * 0.1, s * 0.85, o.pattern, c);
  },
  box(ctx, x, y, s, c, o) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.roundRect(x - s * 0.38, y - s * 0.3, s * 0.76, s * 0.72, s * 0.04); ctx.fill(); outline(ctx);
    ctx.fillStyle = shade(c.startsWith('#') ? c : '#888888', -38);
    ctx.fillRect(x - s * 0.38, y - s * 0.3, s * 0.76, s * 0.16);
    ctx.strokeRect(x - s * 0.38, y - s * 0.3, s * 0.76, s * 0.16);
    ctx.fillStyle = '#ffe9b0';
    ctx.fillRect(x - s * 0.07, y - s * 0.3, s * 0.14, s * 0.72);
    ctx.strokeRect(x - s * 0.07, y - s * 0.3, s * 0.14, s * 0.72);
    ctx.beginPath(); ctx.ellipse(x - s * 0.13, y - s * 0.38, s * 0.13, s * 0.08, -0.5, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2);
    ctx.beginPath(); ctx.ellipse(x + s * 0.13, y - s * 0.38, s * 0.13, s * 0.08, 0.5, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2);
    patternMarks(ctx, x, y + s * 0.14, s * 0.9, o.pattern, c);
  },
  flower(ctx, x, y, s, c, o) {
    ctx.strokeStyle = '#2f7a3d'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(x, y + s * 0.46); ctx.quadraticCurveTo(x + s * 0.06, y + s * 0.1, x, y - s * 0.14); ctx.stroke();
    ctx.fillStyle = '#2f9e5f';
    ctx.beginPath(); ctx.ellipse(x - s * 0.14, y + s * 0.22, s * 0.15, s * 0.07, -0.6, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2);
    ctx.beginPath(); ctx.ellipse(x + s * 0.15, y + s * 0.32, s * 0.15, s * 0.07, 0.6, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * s * 0.2, y - s * 0.28 + Math.sin(a) * s * 0.2, s * 0.15, s * 0.11, a, 0, Math.PI * 2);
      ctx.fill(); outline(ctx, 2.2);
    }
    ctx.fillStyle = '#ffe066';
    ctx.beginPath(); ctx.arc(x, y - s * 0.28, s * 0.13, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2.2);
    patternMarks(ctx, x, y + s * 0.4, s * 0.6, o.pattern, c);
  },
  wheel(ctx, x, y, s, c, o) {
    ctx.strokeStyle = '#33302c'; ctx.lineWidth = s * 0.09;
    ctx.beginPath(); ctx.arc(x, y, s * 0.44, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = c; ctx.lineWidth = s * 0.05;
    ctx.beginPath(); ctx.arc(x, y, s * 0.36, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,240,240,0.9)'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * s * 0.42, y + Math.sin(a) * s * 0.42); ctx.stroke();
    }
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(x, y, s * 0.1, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2);
    patternMarks(ctx, x, y - s * 0.3, s * 0.6, o.pattern, c);
  },
  wrench(ctx, x, y, s, c, o) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(0.7);
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.roundRect(-s * 0.09, -s * 0.1, s * 0.18, s * 0.56, s * 0.08); ctx.fill(); outline(ctx);
    ctx.beginPath(); ctx.arc(0, -s * 0.26, s * 0.24, Math.PI * 0.75, Math.PI * 2.25); ctx.lineTo(0, -s * 0.26); ctx.closePath(); ctx.fill(); outline(ctx);
    ctx.beginPath(); ctx.arc(0, s * 0.4, s * 0.07, 0, Math.PI * 2);
    ctx.fillStyle = '#fff8ea'; ctx.fill(); outline(ctx, 2);
    ctx.restore();
    patternMarks(ctx, x, y + s * 0.3, s * 0.6, o.pattern, c);
  },
  helmet(ctx, x, y, s, c, o) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(x, y + s * 0.14, s * 0.42, Math.PI, 0); ctx.closePath(); ctx.fill(); outline(ctx);
    ctx.fillStyle = shade(c.startsWith('#') ? c : '#888888', -45);
    ctx.fillRect(x - s * 0.46, y + s * 0.1, s * 0.92, s * 0.13);
    ctx.strokeRect(x - s * 0.46, y + s * 0.1, s * 0.92, s * 0.13);
    ctx.fillStyle = 'rgba(255,248,234,0.9)';
    ctx.fillRect(x - s * 0.08, y - s * 0.28, s * 0.16, s * 0.38);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x - s * 0.3, y + s * 0.23); ctx.quadraticCurveTo(x, y + s * 0.52, x + s * 0.3, y + s * 0.23); ctx.stroke();
    patternMarks(ctx, x - s * 0.2, y - s * 0.08, s * 0.6, o.pattern, c);
  },
  pump(ctx, x, y, s, c, o) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.roundRect(x - s * 0.11, y - s * 0.34, s * 0.22, s * 0.72, s * 0.07); ctx.fill(); outline(ctx);
    ctx.fillStyle = '#8a4020';
    ctx.beginPath(); ctx.roundRect(x - s * 0.3, y - s * 0.5, s * 0.6, s * 0.13, s * 0.06); ctx.fill(); outline(ctx);
    ctx.fillRect(x - s * 0.32, y + s * 0.38, s * 0.64, s * 0.1);
    ctx.strokeRect(x - s * 0.32, y + s * 0.38, s * 0.64, s * 0.1);
    ctx.strokeStyle = '#33302c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + s * 0.11, y + s * 0.2);
    ctx.quadraticCurveTo(x + s * 0.5, y + s * 0.3, x + s * 0.42, y + s * 0.48); ctx.stroke();
    ctx.fillStyle = '#fff8ea';
    ctx.beginPath(); ctx.arc(x, y - s * 0.08, s * 0.09, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2);
    patternMarks(ctx, x, y + s * 0.18, s * 0.55, o.pattern, c);
  },
  gear(ctx, x, y, s, c, o) {
    ctx.fillStyle = c;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.rect(-s * 0.09, -s * 0.48, s * 0.18, s * 0.2);
      ctx.restore();
    }
    ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, s * 0.36, 0, Math.PI * 2); ctx.fill(); outline(ctx);
    ctx.fillStyle = '#fff8ea';
    ctx.beginPath(); ctx.arc(x, y, s * 0.15, 0, Math.PI * 2); ctx.fill(); outline(ctx);
    patternMarks(ctx, x, y - s * 0.26, s * 0.55, o.pattern, c);
  },
  bell(ctx, x, y, s, c, o) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.34, y + s * 0.3);
    ctx.quadraticCurveTo(x - s * 0.3, y - s * 0.34, x, y - s * 0.4);
    ctx.quadraticCurveTo(x + s * 0.3, y - s * 0.34, x + s * 0.34, y + s * 0.3);
    ctx.closePath(); ctx.fill(); outline(ctx);
    ctx.fillStyle = shade(c.startsWith('#') ? c : '#888888', -40);
    ctx.fillRect(x - s * 0.4, y + s * 0.28, s * 0.8, s * 0.12);
    ctx.strokeRect(x - s * 0.4, y + s * 0.28, s * 0.8, s * 0.12);
    ctx.beginPath(); ctx.arc(x, y + s * 0.5, s * 0.1, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(x - s * 0.2, y - s * 0.26, s * 0.1, s * 0.44);
    patternMarks(ctx, x + s * 0.12, y, s * 0.65, o.pattern, c);
  },
};

Object.assign(PAINTERS, {
  fish(ctx, x, y, s, c, o) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.46, y);
    ctx.quadraticCurveTo(x - s * 0.1, y - s * 0.34, x + s * 0.28, y - s * 0.1);
    ctx.lineTo(x + s * 0.5, y - s * 0.34); ctx.lineTo(x + s * 0.44, y); ctx.lineTo(x + s * 0.5, y + s * 0.34);
    ctx.lineTo(x + s * 0.28, y + s * 0.1);
    ctx.quadraticCurveTo(x - s * 0.1, y + s * 0.34, x - s * 0.46, y);
    ctx.fill(); outline(ctx);
    ctx.fillStyle = shade(c.startsWith('#') ? c : '#888888', -40);
    ctx.beginPath();
    ctx.moveTo(x - s * 0.02, y - s * 0.2); ctx.lineTo(x + s * 0.16, y - s * 0.42); ctx.lineTo(x + s * 0.24, y - s * 0.14);
    ctx.closePath(); ctx.fill(); outline(ctx, 2);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x - s * 0.3, y - s * 0.06, s * 0.09, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2);
    ctx.fillStyle = '#2b1d12';
    ctx.beginPath(); ctx.arc(x - s * 0.31, y - s * 0.06, s * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(38,24,14,0.55)'; ctx.lineWidth = 2.2;
    for (const dx of [-0.08, 0.08, 0.22]) {
      ctx.beginPath(); ctx.arc(x + dx * s, y, s * 0.16, -1.1, 1.1); ctx.stroke();
    }
    patternMarks(ctx, x + s * 0.02, y + s * 0.08, s * 0.8, o.pattern, c);
  },
  barrel(ctx, x, y, s, c, o) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.32, y - s * 0.44);
    ctx.quadraticCurveTo(x - s * 0.44, y, x - s * 0.32, y + s * 0.46);
    ctx.lineTo(x + s * 0.32, y + s * 0.46);
    ctx.quadraticCurveTo(x + s * 0.44, y, x + s * 0.32, y - s * 0.44);
    ctx.closePath(); ctx.fill(); outline(ctx);
    ctx.fillStyle = shade(c.startsWith('#') ? c : '#888888', 30);
    ctx.beginPath(); ctx.ellipse(x, y - s * 0.44, s * 0.32, s * 0.09, 0, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2.2);
    ctx.strokeStyle = 'rgba(38,24,14,0.65)'; ctx.lineWidth = s * 0.07;
    for (const dy of [-0.24, 0.26]) {
      ctx.beginPath(); ctx.moveTo(x - s * 0.4, y + dy * s); ctx.quadraticCurveTo(x, y + (dy + 0.05) * s, x + s * 0.4, y + dy * s); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(38,24,14,0.35)'; ctx.lineWidth = 2;
    for (const dx of [-0.16, 0, 0.16]) { ctx.beginPath(); ctx.moveTo(x + dx * s, y - s * 0.42); ctx.lineTo(x + dx * s, y + s * 0.44); ctx.stroke(); }
    patternMarks(ctx, x, y, s * 0.85, o.pattern, c);
  },
  rope(ctx, x, y, s, c, o) {
    ctx.strokeStyle = c; ctx.lineWidth = s * 0.11;
    for (const r of [0.4, 0.28, 0.16]) {
      ctx.beginPath(); ctx.ellipse(x, y + s * 0.12, s * r, s * r * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(38,24,14,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.12, s * 0.4, s * 0.25, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = c; ctx.lineWidth = s * 0.09;
    ctx.beginPath(); ctx.moveTo(x + s * 0.36, y + s * 0.2);
    ctx.quadraticCurveTo(x + s * 0.58, y + s * 0.34, x + s * 0.5, y + s * 0.52); ctx.stroke();
    patternMarks(ctx, x, y - s * 0.28, s * 0.6, o.pattern, c);
  },
  anchor(ctx, x, y, s, c, o) {
    ctx.strokeStyle = c; ctx.lineWidth = s * 0.12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y - s * 0.3); ctx.lineTo(x, y + s * 0.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - s * 0.26, y - s * 0.14); ctx.lineTo(x + s * 0.26, y - s * 0.14); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y + s * 0.08, s * 0.38, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    ctx.fillStyle = c;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + dir * s * 0.42, y + s * 0.28);
      ctx.lineTo(x + dir * s * 0.2, y + s * 0.3);
      ctx.lineTo(x + dir * s * 0.38, y + s * 0.06);
      ctx.closePath(); ctx.fill(); outline(ctx, 2);
    }
    ctx.strokeStyle = c; ctx.lineWidth = s * 0.08;
    ctx.beginPath(); ctx.arc(x, y - s * 0.42, s * 0.11, 0, Math.PI * 2); ctx.stroke();
    patternMarks(ctx, x, y + s * 0.2, s * 0.6, o.pattern, c);
  },
  shell(ctx, x, y, s, c, o) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.42);
    ctx.arc(x, y + s * 0.42, s * 0.46, Math.PI, 0);
    ctx.closePath(); ctx.fill(); outline(ctx);
    ctx.strokeStyle = 'rgba(38,24,14,0.5)'; ctx.lineWidth = 2.2;
    for (let i = -3; i <= 3; i++) {
      const a = -Math.PI / 2 + i * 0.36;
      ctx.beginPath(); ctx.moveTo(x, y + s * 0.42);
      ctx.lineTo(x + Math.cos(a) * s * 0.46, y + s * 0.42 + Math.sin(a) * s * 0.46); ctx.stroke();
    }
    ctx.fillStyle = '#fff8ea';
    ctx.beginPath(); ctx.arc(x, y + s * 0.3, s * 0.1, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2);
    patternMarks(ctx, x, y - s * 0.12, s * 0.75, o.pattern, c);
  },
  mug(ctx, x, y, s, c, o) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.roundRect(x - s * 0.3, y - s * 0.3, s * 0.56, s * 0.72, s * 0.08); ctx.fill(); outline(ctx);
    ctx.strokeStyle = shade(c.startsWith('#') ? c : '#888888', -35); ctx.lineWidth = s * 0.1;
    ctx.beginPath(); ctx.arc(x + s * 0.36, y + s * 0.05, s * 0.19, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.fillStyle = '#5d3d24';
    ctx.beginPath(); ctx.ellipse(x - s * 0.02, y - s * 0.3, s * 0.28, s * 0.08, 0, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.6;
    for (const dx of [-0.14, 0.08]) {
      ctx.beginPath(); ctx.moveTo(x + dx * s, y - s * 0.46);
      ctx.quadraticCurveTo(x + (dx + 0.08) * s, y - s * 0.56, x + dx * s, y - s * 0.68); ctx.stroke();
    }
    patternMarks(ctx, x - s * 0.02, y + s * 0.08, s * 0.8, o.pattern, c);
  },
  suitcase(ctx, x, y, s, c, o) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.roundRect(x - s * 0.44, y - s * 0.26, s * 0.88, s * 0.66, s * 0.08); ctx.fill(); outline(ctx);
    ctx.strokeStyle = shade(c.startsWith('#') ? c : '#888888', -45); ctx.lineWidth = s * 0.09;
    for (const dx of [-0.26, 0.26]) { ctx.beginPath(); ctx.moveTo(x + dx * s, y - s * 0.26); ctx.lineTo(x + dx * s, y + s * 0.4); ctx.stroke(); }
    ctx.strokeStyle = '#5d3d24'; ctx.lineWidth = s * 0.08;
    ctx.beginPath(); ctx.moveTo(x - s * 0.16, y - s * 0.26);
    ctx.quadraticCurveTo(x, y - s * 0.52, x + s * 0.16, y - s * 0.26); ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.fillRect(x - s * 0.08, y - s * 0.04, s * 0.16, s * 0.14);
    ctx.strokeRect(x - s * 0.08, y - s * 0.04, s * 0.16, s * 0.14);
    drawStarShape(ctx, x - s * 0.26, y + s * 0.18, s * 0.09, '#fff8ea');
    patternMarks(ctx, x + s * 0.12, y + s * 0.2, s * 0.6, o.pattern, c);
  },
  clock(ctx, x, y, s, c, o) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(x, y, s * 0.46, 0, Math.PI * 2); ctx.fill(); outline(ctx);
    ctx.fillStyle = '#fff8ea';
    ctx.beginPath(); ctx.arc(x, y, s * 0.37, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2.2);
    ctx.fillStyle = '#2b1d12';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * s * 0.3, y + Math.sin(a) * s * 0.3, i % 3 === 0 ? s * 0.035 : s * 0.02, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#2b1d12'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s * 0.16, y - s * 0.2); ctx.stroke();
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - s * 0.24, y + s * 0.1); ctx.stroke();
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(x, y, s * 0.055, 0, Math.PI * 2); ctx.fill();
    patternMarks(ctx, x, y + s * 0.26, s * 0.55, o.pattern, c);
  },
  hat(ctx, x, y, s, c, o) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.24, s * 0.5, s * 0.14, 0, 0, Math.PI * 2); ctx.fill(); outline(ctx);
    ctx.beginPath();
    ctx.moveTo(x - s * 0.3, y + s * 0.22);
    ctx.quadraticCurveTo(x - s * 0.28, y - s * 0.4, x, y - s * 0.42);
    ctx.quadraticCurveTo(x + s * 0.28, y - s * 0.4, x + s * 0.3, y + s * 0.22);
    ctx.closePath(); ctx.fill(); outline(ctx);
    ctx.fillStyle = shade(c.startsWith('#') ? c : '#888888', -48);
    ctx.fillRect(x - s * 0.3, y + s * 0.08, s * 0.6, s * 0.14);
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.arc(x + s * 0.3, y + s * 0.15, s * 0.08, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2);
    patternMarks(ctx, x - s * 0.1, y - s * 0.16, s * 0.65, o.pattern, c);
  },
  umbrella(ctx, x, y, s, c, o) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y - s * 0.05, s * 0.5, Math.PI, 0);
    for (let i = 0; i < 4; i++) {
      ctx.quadraticCurveTo(x + s * (0.375 - i * 0.25), y - s * 0.2, x + s * (0.25 - i * 0.25), y - s * 0.05);
    }
    ctx.closePath(); ctx.fill(); outline(ctx);
    ctx.strokeStyle = 'rgba(38,24,14,0.5)'; ctx.lineWidth = 2.2;
    for (const dx of [-0.25, 0, 0.25]) {
      ctx.beginPath(); ctx.moveTo(x, y - s * 0.55); ctx.quadraticCurveTo(x + dx * s * 1.4, y - s * 0.3, x + dx * s, y - s * 0.05); ctx.stroke();
    }
    ctx.strokeStyle = '#5d3d24'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y - s * 0.55); ctx.lineTo(x, y + s * 0.4);
    ctx.quadraticCurveTo(x, y + s * 0.56, x + s * 0.16, y + s * 0.52); ctx.stroke();
    patternMarks(ctx, x, y - s * 0.3, s * 0.85, o.pattern, c);
  },
  globe(ctx, x, y, s, c, o) {
    ctx.fillStyle = '#5bc0de';
    ctx.beginPath(); ctx.arc(x, y - s * 0.1, s * 0.38, 0, Math.PI * 2); ctx.fill(); outline(ctx);
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(x - s * 0.14, y - s * 0.22, s * 0.17, s * 0.12, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + s * 0.16, y + s * 0.02, s * 0.14, s * 0.18, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x - s * 0.2, y + s * 0.1, s * 0.1, s * 0.08, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(38,24,14,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y - s * 0.1, s * 0.38, s * 0.14, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#8a6a48'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(x, y - s * 0.1, s * 0.44, Math.PI * 0.35, Math.PI * 0.95); ctx.stroke();
    ctx.fillStyle = '#8a6a48';
    ctx.fillRect(x - s * 0.26, y + s * 0.38, s * 0.52, s * 0.1);
    ctx.strokeRect(x - s * 0.26, y + s * 0.38, s * 0.52, s * 0.1);
    patternMarks(ctx, x, y - s * 0.34, s * 0.6, o.pattern, c);
  },
  butterfly(ctx, x, y, s, c, o) {
    for (const dir of [-1, 1]) {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.ellipse(x + dir * s * 0.24, y - s * 0.14, s * 0.26, s * 0.17, dir * -0.55, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2.2);
      ctx.fillStyle = shade(c.startsWith('#') ? c : '#888888', 42);
      ctx.beginPath(); ctx.ellipse(x + dir * s * 0.2, y + s * 0.16, s * 0.2, s * 0.14, dir * 0.5, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2.2);
      ctx.fillStyle = '#fff8ea';
      ctx.beginPath(); ctx.arc(x + dir * s * 0.3, y - s * 0.18, s * 0.06, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#2b1d12';
    ctx.beginPath(); ctx.ellipse(x, y, s * 0.07, s * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2b1d12'; ctx.lineWidth = 2.2;
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(x, y - s * 0.26);
      ctx.quadraticCurveTo(x + dir * s * 0.16, y - s * 0.48, x + dir * s * 0.26, y - s * 0.44); ctx.stroke();
    }
    patternMarks(ctx, x, y + s * 0.34, s * 0.55, o.pattern, c);
  },
  drum(ctx, x, y, s, c, o) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.roundRect(x - s * 0.38, y - s * 0.3, s * 0.76, s * 0.66, s * 0.06); ctx.fill(); outline(ctx);
    ctx.fillStyle = '#fff3dd';
    ctx.beginPath(); ctx.ellipse(x, y - s * 0.3, s * 0.38, s * 0.11, 0, 0, Math.PI * 2); ctx.fill(); outline(ctx, 2.2);
    ctx.strokeStyle = 'rgba(255,248,234,0.9)'; ctx.lineWidth = 2.6;
    for (let i = 0; i < 4; i++) {
      const dx = -0.3 + i * 0.2;
      ctx.beginPath(); ctx.moveTo(x + dx * s, y - s * 0.18); ctx.lineTo(x + (dx + 0.1) * s, y + s * 0.24);
      ctx.lineTo(x + (dx + 0.2) * s, y - s * 0.18); ctx.stroke();
    }
    ctx.strokeStyle = '#8a6a48'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - s * 0.44, y - s * 0.62); ctx.lineTo(x - s * 0.14, y - s * 0.34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + s * 0.44, y - s * 0.62); ctx.lineTo(x + s * 0.14, y - s * 0.34); ctx.stroke();
    patternMarks(ctx, x, y + s * 0.05, s * 0.8, o.pattern, c);
  },
  herb(ctx, x, y, s, c, o) {
    ctx.strokeStyle = '#2f7a3d'; ctx.lineWidth = 2.8;
    for (const a of [-0.55, -0.28, 0, 0.28, 0.55]) {
      ctx.beginPath(); ctx.moveTo(x, y - s * 0.42);
      ctx.quadraticCurveTo(x + Math.sin(a) * s * 0.5, y, x + Math.sin(a) * s * 0.44, y + s * 0.4);
      ctx.stroke();
      ctx.fillStyle = c;
      for (const t of [0.35, 0.6, 0.85]) {
        const px = x + Math.sin(a) * s * 0.5 * t;
        const py = y - s * 0.42 + t * s * 0.82;
        ctx.beginPath(); ctx.ellipse(px, py, s * 0.09, s * 0.13, a, 0, Math.PI * 2); ctx.fill(); outline(ctx, 1.8);
      }
    }
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(x - s * 0.13, y - s * 0.5, s * 0.26, s * 0.13);
    ctx.strokeRect(x - s * 0.13, y - s * 0.5, s * 0.26, s * 0.13);
    patternMarks(ctx, x, y + s * 0.18, s * 0.7, o.pattern, c);
  },
  star(ctx, x, y, s, c, o) {
    drawStarShape(ctx, x, y, s * 0.44, c);
    ctx.fillStyle = '#2b1d12';
    for (const dx of [-0.11, 0.11]) { ctx.beginPath(); ctx.arc(x + dx * s, y - s * 0.04, s * 0.04, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#2b1d12'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(x, y + s * 0.02, s * 0.12, 0.25, Math.PI - 0.25); ctx.stroke();
    patternMarks(ctx, x, y + s * 0.28, s * 0.55, o.pattern, c);
  },
  moon(ctx, x, y, s, c, o) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, s * 0.42, Math.PI * 0.42, Math.PI * 1.58);
    ctx.quadraticCurveTo(x + s * 0.34, y, x + Math.cos(Math.PI * 0.42) * s * 0.42, y + Math.sin(Math.PI * 0.42) * s * 0.42);
    ctx.closePath(); ctx.fill(); outline(ctx);
    drawStarShape(ctx, x + s * 0.34, y + s * 0.3, s * 0.14, '#ffe9b0');
    patternMarks(ctx, x - s * 0.24, y + s * 0.18, s * 0.55, o.pattern, c);
  },
});

// Draw one prop. `opts`: { pattern, flip, shadow } — shadow defaults on.
export function drawProp(ctx, type, x, y, s, color, opts = {}) {
  const painter = PAINTERS[type] || PAINTERS.box;
  ctx.save();
  if (opts.shadow !== false) propShadow(ctx, x, y, s);
  if (opts.flip) {
    ctx.translate(x, y);
    ctx.scale(-1, 1);
    ctx.translate(-x, -y);
  }
  painter(ctx, x, y, s, color, opts);
  ctx.restore();
}

export function propTypes() {
  return Object.keys(PAINTERS);
}
