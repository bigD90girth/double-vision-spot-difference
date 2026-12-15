// Tiny WebAudio sounds, synthesised on the spot: no audio files to ship.
// A soft chime for a find, a low buzz for a wrong click, a little arpeggio
// when a scene is cleared, and a paper-click for buttons.

let context = null;

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, startAt, duration, type, volume) {
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t0 = ctx.currentTime + startAt;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export function playFind(streak) {
  const base = 660 + Math.min(streak, 8) * 45;
  tone(base, 0, 0.16, 'sine', 0.16);
  tone(base * 1.5, 0.07, 0.22, 'sine', 0.14);
}

export function playWrong() {
  tone(150, 0, 0.2, 'sawtooth', 0.07);
  tone(118, 0.05, 0.24, 'sawtooth', 0.06);
}

export function playClick() {
  tone(880, 0, 0.06, 'triangle', 0.08);
}

export function playHint() {
  tone(1046, 0, 0.14, 'sine', 0.1);
  tone(1318, 0.1, 0.18, 'sine', 0.1);
}

export function playWin() {
  [523, 659, 784, 1046, 1318].forEach((freq, i) => tone(freq, i * 0.11, 0.34, 'triangle', 0.15));
}

export function playLose() {
  [392, 330, 262].forEach((freq, i) => tone(freq, i * 0.16, 0.3, 'triangle', 0.12));
}
