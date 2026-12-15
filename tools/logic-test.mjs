// Logic tests for Double Vision: the difficulty ramp and clearability.
// Run: node tools/logic-test.mjs
// Imports the real game modules (copied to .mjs names in a temp dir is
// unnecessary — Node treats these by extension via the import below).
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// game/src/*.js are browser ES modules with no package.json type field,
// so stage them as .mjs copies with rewritten relative imports.
const stage = mkdtempSync(join(tmpdir(), 'double-vision-test-'));
for (const name of ['scene-catalog', 'differences', 'game-state', 'viewport']) {
  const src = readFileSync(join(root, 'game/src', `${name}.js`), 'utf8')
    .replaceAll(".js'", ".mjs'");
  writeFileSync(join(stage, `${name}.mjs`), src);
}
const catalog = await import(pathToFileURL(join(stage, 'scene-catalog.mjs')));
const { hitTest } = await import(pathToFileURL(join(stage, 'differences.mjs')));
const { GameState, MAX_LIVES, HINTS_PER_SCENE } = await import(pathToFileURL(join(stage, 'game-state.mjs')));
const viewport = await import(pathToFileURL(join(stage, 'viewport.mjs')));
const { SCENES, DIFFS_PER_SCENE, totalDifferences, subtlety } = catalog;

assert.equal(SCENES.length, 12, 'twelve scenes');
assert.equal(totalDifferences(), 96, 'ninety-six differences');

let prevAvgRadius = Infinity;
let prevSubtlety = -Infinity;
let prevStrength = Infinity;
const rows = [];
SCENES.forEach((scene, index) => {
  assert.equal(scene.difficulty.stage, index + 1, `${scene.id} stage order`);
  assert.equal(scene.diffs.length, DIFFS_PER_SCENE, `${scene.id} has 8 diffs`);
  assert.ok(scene.photos.every((p) => p.endsWith('.webp')), `${scene.id} HD webp prints`);
  const avgRadius = scene.diffs.reduce((s, d) => s + d.r, 0) / scene.diffs.length;
  const sub = subtlety(scene);
  assert.ok(avgRadius < prevAvgRadius,
    `stage ${index + 1} avg radius ${avgRadius} must shrink below ${prevAvgRadius}`);
  assert.ok(sub > prevSubtlety,
    `stage ${index + 1} subtlety ${sub} must rise above ${prevSubtlety}`);
  assert.ok(scene.difficulty.strength < prevStrength,
    `stage ${index + 1} edit strength must fall`);
  assert.ok(scene.diffs.every((d) => d.r >= 18 && d.x - d.r >= -20 && d.x + d.r <= 620
    && d.y - d.r >= -20 && d.y + d.r <= 470), `${scene.id} hotspots sane`);
  prevAvgRadius = avgRadius; prevSubtlety = sub; prevStrength = scene.difficulty.strength;
  rows.push(`stage ${index + 1} ${scene.id.padEnd(11)} ${scene.difficulty.label.padEnd(8)}`
    + ` strength=${scene.difficulty.strength} avgRadius=${avgRadius.toFixed(2)}`
    + ` subtlety=${(sub * 1000).toFixed(2)}`);

  // Clearable 8/8: clicking each hotspot centre through the real
  // hit-test and state machine finishes the scene.
  const state = new GameState();
  state.loadScene(index);
  for (const diff of scene.diffs) {
    const hit = hitTest(state.diffs, state.found, diff.x, diff.y);
    assert.ok(hit, `${scene.id} diff ${diff.id} clickable at its centre`);
    state.registerFind(hit);
  }
  assert.equal(state.found.size, 8, `${scene.id} cleared 8/8`);
  assert.ok(state.finished, `${scene.id} finished flag`);
});

console.log(rows.join('\n'));

// --- Zoom/pan transform: a tap lands on the same difference at any zoom ---
for (const zoom of [1, 2, 3, 4]) {
  const view = viewport.createViewport();
  viewport.zoomAt(view, 300, 225, zoom);
  viewport.panBy(view, -70, -45); // drag the picture, then tap through it
  for (const scene of SCENES) {
    for (const diff of scene.diffs) {
      const screen = viewport.worldToScreen(view, diff.x, diff.y);
      const back = viewport.screenToWorld(view, screen.x, screen.y);
      assert.ok(Math.abs(back.x - diff.x) < 1e-9 && Math.abs(back.y - diff.y) < 1e-9,
        `round-trip at ${zoom}x for ${scene.id}/${diff.id}`);
      const hit = hitTest(scene.diffs, new Set(), back.x, back.y);
      assert.equal(hit && hit.id, diff.id, `hit at ${zoom}x with pan: ${scene.id}/${diff.id}`);
    }
  }
  // The photograph always covers the panel: offsets stay clamped.
  viewport.panBy(view, 100000, 100000);
  assert.ok(view.offsetX <= 0 && view.offsetY <= 0, `pan clamp + at ${zoom}x`);
  viewport.panBy(view, -200000, -200000);
  assert.ok(view.offsetX >= 600 - 600 * zoom && view.offsetY >= 450 - 450 * zoom,
    `pan clamp - at ${zoom}x`);
}
// Zooming keeps the world point under the cursor under the cursor.
{
  const view = viewport.createViewport();
  const before = viewport.screenToWorld(view, 420, 140);
  viewport.zoomAt(view, 420, 140, 2.5);
  const after = viewport.screenToWorld(view, 420, 140);
  assert.ok(Math.abs(before.x - after.x) < 1e-9 && Math.abs(before.y - after.y) < 1e-9,
    'zoom anchor stays put');
  viewport.resetViewport(view);
  assert.deepEqual(view, { zoom: 1, offsetX: 0, offsetY: 0 }, 'reset view');
  viewport.zoomAt(view, 300, 225, 99);
  assert.equal(view.zoom, viewport.MAX_ZOOM, 'zoom capped at 400%');
}

// --- Hearts, game over, hint badge, stars ---
{
  const state = new GameState();
  state.loadScene(0);
  assert.equal(state.lives, MAX_LIVES, 'starts with five hearts');
  assert.equal(state.hintsLeft, HINTS_PER_SCENE, 'starts with five hints');
  for (let i = 0; i < HINTS_PER_SCENE; i++) {
    assert.ok(state.requestHint(), `hint ${i + 1} granted`);
    assert.equal(state.hintsLeft, HINTS_PER_SCENE - i - 1, 'hint badge decrements');
  }
  assert.equal(state.requestHint(), null, 'sixth hint refused');
  assert.equal(state.hintsLeft, 0, 'badge stays at zero');

  state.loadScene(0);
  for (let i = 0; i < MAX_LIVES - 1; i++) state.registerWrong();
  assert.equal(state.lives, 1, 'four wrong taps leave one heart');
  assert.equal(state.gameOver, false, 'still alive on one heart');
  // Three finds in a row earn a heart back.
  for (const diff of state.diffs.slice(0, 3)) state.registerFind(diff);
  assert.equal(state.lives, 2, 'streak of three restores a heart');
  assert.equal(state.stars, 1, 'three found earns the first star');
  for (const diff of state.diffs.slice(3, 5)) state.registerFind(diff);
  assert.equal(state.stars, 2, 'five found earns the second star');

  state.loadScene(1);
  for (let i = 0; i < MAX_LIVES; i++) state.registerWrong();
  assert.equal(state.lives, 0, 'five wrong taps empty the hearts');
  assert.equal(state.gameOver, true, 'game over at zero hearts');
  assert.equal(state.requestHint(), null, 'no hints after game over');
  state.resetScene();
  assert.equal(state.lives, MAX_LIVES, 'retry restores hearts');
  assert.equal(state.hintsLeft, HINTS_PER_SCENE, 'retry restores hints');
  assert.equal(state.gameOver, false, 'retry clears game over');
}

console.log('logic tests passed: ramp monotonic (radius down, strength down, subtlety up), '
  + 'all scenes clearable 8/8, zoom/pan hit-testing exact at 1x/2x/3x/4x, '
  + 'hearts/game-over/hint-badge/stars verified');
