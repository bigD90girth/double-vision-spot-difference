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
for (const name of ['scene-catalog', 'differences', 'game-state']) {
  const src = readFileSync(join(root, 'game/src', `${name}.js`), 'utf8')
    .replaceAll(".js'", ".mjs'");
  writeFileSync(join(stage, `${name}.mjs`), src);
}
const catalog = await import(pathToFileURL(join(stage, 'scene-catalog.mjs')));
const { hitTest } = await import(pathToFileURL(join(stage, 'differences.mjs')));
const { GameState } = await import(pathToFileURL(join(stage, 'game-state.mjs')));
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
console.log('logic tests passed: ramp monotonic (radius down, strength down, subtlety up), all scenes clearable 8/8');
