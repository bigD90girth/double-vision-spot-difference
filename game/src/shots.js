// Deterministic screenshot states, reached with ?shot=<name>.
//
// Each state puts the real game into a moment worth photographing: the cover
// is mid-hunt with five rings placed and three differences still hiding, the
// menu shows all ten scene cards, night mode shows the magnifier at work, and
// blitz shows the clock nearly out. Nothing here fakes a render; it only
// sets state the player could reach by playing.

export function requestedShot() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}

function markFound(state, count) {
  state.found.clear();
  state.diffs.slice(0, count).forEach((diff) => state.found.add(diff.id));
  state.streak = count;
  state.bestStreak = count;
  state.score = count * 175;
}

export function applyShot(name, api) {
  const { state } = api;
  if (name === 'cover') {
    api.loadScene(0);
    markFound(state, 5);
    state.elapsed = 83;
    api.setMessage('Five ringed, three still hiding somewhere over the harbour.');
    api.placePointer(0, 402, 262);
  } else if (name === 'menu') {
    api.loadScene(0);
    // A believable mid-game progress spread across the ten cards.
    const spread = [8, 5, 3, 0, 6, 2, 0, 1, 0, 4];
    spread.forEach((count, index) => {
      const prepared = api.prepare(index);
      state.progress[index] = new Set(prepared.diffs.slice(0, count).map((d) => d.id));
    });
    state.found = state.progress[0];
    api.setMessage('Sydney cleared. Nine more postcards full of small lies to go.');
    api.openMenu();
  } else if (name === 'night') {
    api.loadScene(6);
    state.colorMode = 'night';
    state.magnifierOn = true;
    markFound(state, 3);
    state.elapsed = 64;
    const target = state.diffs[3];
    state.hintTarget = target;
    state.hintTier = 1;
    api.placePointer(1, 302, 118);
    api.setMessage('Night mode in the torii tunnel, lens up: the glow says something changed near here.');
  } else if (name === 'blitz') {
    api.loadScene(7);
    state.mode = 'blitz';
    markFound(state, 6);
    state.elapsed = 78;
    state.timeLeft = 12;
    api.setMessage('Blitz on the Grand Canal: two left, twelve seconds. No pressure.');
    api.placePointer(1, 318, 196);
  } else {
    return false;
  }
  api.syncControls();
  api.refresh();
  return true;
}
