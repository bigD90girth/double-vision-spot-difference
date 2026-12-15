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

// Seed believable progress on earlier stages so the overall counter
// matches a player who has actually climbed the ramp to this scene.
function seedProgress(api, spread) {
  const { state } = api;
  spread.forEach((count, index) => {
    const prepared = api.prepare(index);
    state.progress[index] = new Set(prepared.diffs.slice(0, count).map((d) => d.id));
  });
  state.found = state.progress[state.sceneIndex];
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
    // Shibuya, level 12: the densest postcard we have, mid-hunt and zoomed
    // to 150% so the cover shows the new view controls, hearts, hint badge
    // and progress checks at work, lens up over the signs.
    api.loadScene(11);
    seedProgress(api, [8, 8, 8, 8, 7, 6, 5, 4, 3, 2, 1, 5]);
    markFound(state, 5);
    state.elapsed = 83;
    state.lives = 4; // one heart spent getting here
    state.hintsLeft = 3;
    state.magnifierOn = true;
    api.setView(1.5, -60, -45);
    api.setMessage('Zoomed to 150% — drag to pan, both pictures move together. Three still hiding in the neon.');
    api.placePointer(0, 300, 170);
  } else if (name === 'menu') {
    api.loadScene(4);
    // A believable mid-game progress spread: early stages cleared, the
    // brutal end of the ramp still untouched.
    seedProgress(api, [8, 8, 7, 6, 5, 4, 3, 2, 1, 0, 0, 0]);
    api.setMessage('Halfway up the ramp. Burano and Shibuya are still waiting at the top.');
    api.openMenu();
  } else if (name === 'night') {
    api.loadScene(9); // Kyoto, the brutal final stage
    seedProgress(api, [8, 8, 8, 8, 7, 6, 5, 4, 2, 3, 0, 0]);
    state.colorMode = 'night';
    state.magnifierOn = true;
    markFound(state, 3);
    state.elapsed = 64;
    state.lives = 5;
    state.hintsLeft = 4;
    api.setView(1.4, -120, -60);
    const target = state.diffs[3];
    state.hintTarget = target;
    state.hintTier = 1;
    api.placePointer(1, 302, 118);
    api.setMessage('Night mode in the torii tunnel, lens up: the glow says something changed near here.');
  } else if (name === 'blitz') {
    api.loadScene(7); // Venice, stage 8
    seedProgress(api, [8, 8, 7, 6, 6, 5, 3, 6, 0, 0, 0, 0]);
    state.mode = 'blitz';
    markFound(state, 6);
    state.elapsed = 78;
    state.timeLeft = 12;
    state.lives = 3;
    state.hintsLeft = 2;
    api.setMessage('Blitz on the Grand Canal: two left, twelve seconds. No pressure.');
    api.placePointer(1, 318, 196);
  } else {
    return false;
  }
  api.syncControls();
  api.refresh();
  return true;
}
