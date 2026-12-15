# Double Vision

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400?ref=kk8gvjx9)
[![current rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/bigD90girth/double-vision-spot-difference/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400?ref=kk8gvjx9)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/bigD90girth/double-vision-spot-difference/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400?ref=kk8gvjx9)

Ten crowded little rooms, two pictures of each, eight things quietly changed
between them. That's the whole game, and it's harder than it sounds — the
witch's apothecary alone has fifty-odd bottles, skulls and candles to keep
straight, and the cat is no help at all.

## What's in it

- **10 scenes, 80 differences.** Apothecary, lantern night market, bike
  workshop, greenhouse, dusk harbor, a warung kitchen, train station, sleepy
  library, fishing village, and a festival garden after dark. Later scenes
  pack in more clutter and make the changes subtler.
- **Fair changes only.** Things vanish, swap colour, gain spots or stripes,
  turn around, multiply, grow, lose their shadow, or the painted sign gets
  repainted with a typo. Nothing is a single sneaky pixel.
- **A magnifier that mirrors on both pictures**, so you can compare the same
  spot side by side without moving your eyes back and forth. Scroll or
  `+`/`-` to zoom it.
- **Hints in three strengths** — a warm glow, then the lit quadrant, then a
  dashed circle — each press costing a few points.
- **Relaxed or Blitz.** Blitz gives you 90 seconds a scene; wrong clicks cost
  5 seconds either way and break your streak.
- **Day, Sepia and Night lighting**, streak and score counters, a progress
  strip that fills as you find things, and small synthesised sounds.
- **Full keyboard play.** Arrows move the crosshair, Tab switches picture,
  Enter marks, `H` hints, `L` toggles the lens, `M` opens the scene menu,
  `N` cycles the lighting, `R` restarts.

## Playing it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts   # then visit the printed local address
```

No build step, no network, no assets to download — every scene is drawn in
code on canvas, which is also how the two pictures stay identical except for
the eight changes.

## How it's put together

`game/src/scene-catalog.js` describes the ten scenes (palette, backdrop, prop
families, sign wording). `scene-painter.js` lays out and paints a scene,
`prop-painter.js` draws the thirty-odd little objects that fill the shelves,
and `differences.js` picks the eight changes per scene and applies them to
the second picture. `game-state.js` holds the rules, `input.js` the mouse and
keyboard, `hud.js` everything around the panels, `audio.js` the sounds, and
`shots.js` the deterministic screenshot states (`?shot=cover|menu|night|blitz`).

`main.ts` at the root hands the game in: it copies `game/` and
`screenshots/` to the output directory and writes the dossier.
