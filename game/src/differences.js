// Choosing and applying the eight differences in a scene.
//
// Differences are picked from the placed props with a seeded shuffle, spread
// at least 100px apart so hotspots never crowd each other, and each one gets
// a different kind of change: something vanishes, changes colour, gains a
// pattern, flips, multiplies, grows, loses its shadow, or the sign is
// repainted. The same seed always picks the same eight, so a scene is stable
// between visits and screenshot states are reproducible.

import { DIFFS_PER_SCENE } from './scene-catalog.js';

export const DIFF_KINDS = [
  'vanish', 'color', 'pattern', 'flip', 'count', 'size', 'shadow', 'sign',
];

const KIND_LABELS = {
  vanish: (item) => `The ${item.type} vanished`,
  color: (item) => `The ${item.type} changed colour`,
  pattern: (item) => `The ${item.type} gained a pattern`,
  flip: (item) => `The ${item.type} turned around`,
  count: (item) => `Extra ${item.type}s appeared`,
  size: (item) => `The ${item.type} changed size`,
  shadow: (item) => `The ${item.type} lost its shadow`,
  sign: () => 'The sign was repainted',
};

const ASYMMETRIC = new Set([
  'teapot', 'fish', 'fan', 'umbrella', 'hat', 'mug', 'anchor', 'wrench', 'pump', 'book', 'butterfly',
]);

export function seededRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(items, rand) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function farEnough(candidate, chosen, minDist) {
  return chosen.every((other) => {
    const dx = candidate.x - other.x;
    const dy = candidate.y - other.y;
    return dx * dx + dy * dy >= minDist * minDist;
  });
}

// layout: every placed prop plus a { id: 'sign' } entry for the painted sign.
export function chooseDifferences(scene, sceneIndex, layout) {
  const rand = seededRandom(1000 + sceneIndex * 7919);
  const sign = layout.find((item) => item.id === 'sign');
  const props = layout.filter((item) => item.id !== 'sign' && item.zone !== 'character');
  const kinds = DIFF_KINDS.filter((kind) => kind !== 'sign');
  const chosen = [];
  const pool = shuffled(props, rand);

  // One flip needs a prop that visibly faces a direction; reserve it first.
  const flipPick = pool.find((item) => ASYMMETRIC.has(item.type) && farEnough(item, [sign], 105));
  const ordered = flipPick ? [flipPick, ...pool.filter((item) => item !== flipPick)] : pool;

  for (const item of ordered) {
    if (chosen.length >= DIFFS_PER_SCENE - 1) break;
    if (!farEnough(item, [sign, ...chosen], 102)) continue;
    // Keep the hunt spread over the whole picture, not one shelf.
    const sameZone = chosen.filter((other) => other.zone === item.zone).length;
    if (sameZone >= 3) continue;
    chosen.push(item);
  }
  // Relax spacing if a dense late scene could not fill the quota.
  for (const item of ordered) {
    if (chosen.length >= DIFFS_PER_SCENE - 1) break;
    if (chosen.includes(item)) continue;
    if (farEnough(item, [sign, ...chosen], 78)) chosen.push(item);
  }

  const nonFlipKinds = kinds.filter((kind) => kind !== 'flip');
  let kindIndex = 0;
  const diffs = chosen.map((item) => {
    const kind = item === flipPick ? 'flip' : nonFlipKinds[kindIndex++];
    return makeDiff(item, kind, scene, rand);
  });
  diffs.push(makeDiff(sign, 'sign', scene, rand));
  return diffs;
}

function makeDiff(item, kind, scene, rand) {
  const palette = scene.palette.colors;
  const otherColors = palette.filter((color) => color !== item.color);
  return {
    id: `${item.id}-${kind}`,
    itemId: item.id,
    kind,
    x: item.x,
    y: item.y,
    r: Math.max(30, item.s * 0.78),
    label: KIND_LABELS[kind](item),
    altColor: otherColors[Math.floor(rand() * otherColors.length)],
    altPattern: item.pattern === 'dots' ? 'stripes' : item.pattern === 'stripes' ? 'star' : 'dots',
    grow: rand() > 0.45,
  };
}

// How one prop should be drawn in the changed picture (variant 1).
// Returns null when the prop is gone entirely.
export function mutatedProp(item, diff) {
  if (!diff) return item;
  switch (diff.kind) {
    case 'vanish':
      return null;
    case 'color':
      return { ...item, color: diff.altColor };
    case 'pattern':
      return { ...item, pattern: diff.altPattern };
    case 'flip':
      return { ...item, flip: !item.flip };
    case 'size':
      return { ...item, s: item.s * (diff.grow ? 1.38 : 0.66) };
    case 'shadow':
      return { ...item, shadow: false };
    case 'count':
      return { ...item, extraCopies: 2 };
    default:
      return item;
  }
}

// Nearest unfound difference within its hotspot, or null for a wrong click.
export function hitTest(diffs, foundIds, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const diff of diffs) {
    if (foundIds.has(diff.id)) continue;
    const dx = x - diff.x;
    const dy = y - diff.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= diff.r && dist < bestDist) {
      best = diff;
      bestDist = dist;
    }
  }
  return best;
}

export function alreadyFoundAt(diffs, foundIds, x, y) {
  return diffs.some(
    (diff) => foundIds.has(diff.id) && Math.hypot(x - diff.x, y - diff.y) <= diff.r,
  );
}
