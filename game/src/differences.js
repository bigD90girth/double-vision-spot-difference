// Hit-testing the eight differences in a photo scene.
//
// The edits themselves are baked into the twin photograph at build time
// (see tools/build-photo-scenes.py); what lives here is the hunt logic:
// which unfound hotspot a click landed in, and whether it re-clicked one
// already ringed. Hotspots are generous — fair-sized, never pixel-hunting.

// Nearest unfound difference within its hotspot, or null for a wrong click.
export function hitTest(diffs, foundIds, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const diff of diffs) {
    if (foundIds.has(diff.id)) continue;
    const dist = Math.hypot(x - diff.x, y - diff.y);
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
