# Double Vision

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400?ref=kk8gvjx9)
[![current rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/bigD90girth/double-vision-spot-difference/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400?ref=kk8gvjx9)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/bigD90girth/double-vision-spot-difference/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400?ref=kk8gvjx9)

Twelve famous places, photographed for real, and then quietly tampered with.
Each postcard shows up twice, and eight things have changed between the
two prints. A flag goes missing off the Harbour Bridge. Boats vanish from
the Seine. Somebody repaints a dome in Santorini and hopes you won't
notice.

The stages run easiest first. Machu Picchu opens with changes you could
spot from across the room. Kyoto's tunnel of near-identical torii gates
is only stage ten now — after it come Burano seen from the air, a whole
island of coloured rooftops where one house has quietly changed colour,
and then Shibuya Crossing at night, every sign lit at once and a crowd
blurred through the zebra stripes. By then the edits are small and
buried in repeating detail. The dots next to each scene name tell you
how much trouble you're in.

## What's in it

- **12 real landmark photos, 96 differences**, staged easiest to hardest:
  Machu Picchu, the Golden Gate, Paris, the Taj Mahal, Sydney,
  Westminster, Borobudur, Venice, Santorini, Kyoto, Burano from above,
  and finally Shibuya Crossing at night.
- **Zoom right in, both pictures together.** Scroll, pinch, double-click
  or use the + / − buttons to zoom the photographs themselves up to 400%,
  then drag to pan. The twin always shows the same corner at the same
  size, and a tap lands true at any zoom — panning never spends a heart.
  The prints ship at 1600×1200, so leaning in shows actual detail —
  flags, rigging, window frames — not enlarged blur.
- **Fair changes only.** Things vanish by clone-stamp, houses and domes
  change colour, birds and moons and clouds move in, windows light up or
  go dark. Nothing is a single sneaky pixel — if it's changed, it's
  changed at a size a person can actually spot.
- **A magnifier that mirrors on both pictures**, sampling the
  full-resolution photograph on top of whatever zoom you are at, so you
  can compare the same corner side by side without flicking your eyes
  back and forth. Shift+scroll or `[` / `]` sizes the lens.
- **Five hearts a level.** A wrong tap loses one; lose them all and the
  level restarts. Three finds in a row earn a heart back, and stars fill
  in under the level banner as the hunt goes on.
- **Hints in three strengths** — a warm glow, then the lit quadrant, then
  a dashed circle. Five presses a level, counted down on the lightbulb
  badge, each costing a few points.
- **Relaxed or Blitz.** Blitz gives you 90 seconds a scene; wrong taps
  cost a heart and 5 seconds either way and break your streak. The gear
  gathers timer, lighting and lens settings in one place.
- **Day, Sepia and Night lighting**, streak and score counters, a progress
  strip that fills as you find things, and small synthesised sounds.
- **Full keyboard play.** Arrows move the crosshair (the view pans to
  follow it), Tab switches picture, Enter marks, `+`/`-` zoom, `0`
  resets the view, `H` hints, `L` toggles the lens, `M` opens the scene
  menu, `N` cycles the lighting, `R` restarts.

## Playing it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts   # then visit the printed local address
```

No build step and no network — the photographs ship in `game/photos/`
next to the code that hunts through them.

## How it's put together

`game/src/scene-catalog.js` lists the twelve scenes in stage order, with
their credits, difficulty, and the eight hotspot coordinates each.
`photo-painter.js` draws the two photographs into the panels, `viewport.js` is the shared zoom-and-pan maths both panels follow, `differences.js` does the hit-testing,
`game-state.js` holds the rules, `input.js` the mouse and keyboard,
`hud.js` everything around the panels, `audio.js` the sounds, and
`shots.js` the deterministic screenshot states
(`?shot=cover|menu|night|blitz`).

The twin pictures were composited offline with
`tools/build-photo-scenes.py`: it downloads each source photograph,
crops it to the panel at 1600×1200, and applies the eight edits —
clone-stamped removals with tone matching, feathered recolors, birds,
moons, lit windows — writing both prints as WebP plus the hotspot list
the game reads. Each stage carries an edit strength: early stages get
bigger, bolder changes and generous hotspots, late stages smaller,
tone-matched ones. `node tools/logic-test.mjs` checks the ramp really
does get harder stage by stage, that every scene can be cleared, that a
tap lands on the same difference at 100%, 200%, 300% and 400% zoom with
panning, and that hearts, game over and the hint badge behave.

`main.ts` at the root hands the game in: it copies `game/` and
`screenshots/` to the output directory and writes the dossier.

## Photo credits

All photographs are Creative Commons images from Wikimedia Commons,
found through Openverse. Each was cropped, and the second print edited;
the altered versions are shared under the same license as their source.

- Machu Picchu in the Clouds — "Machu Picchu, Peru" by Pedro Szekely,
  [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)

- Golden Gate, Clear Morning — "Golden Gate Bridge Clear" by Basham85,
  [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- The Seine and the Tower — "Eiffel Tower & Seine, Paris" by missbossy,
  [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
- The Taj at Midday — "Taj Mahal (Edited)" by Yann, edited by Jim Carter,
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- Sydney Harbour at Dusk — "Sydney Opera House and Harbour Bridge Dusk"
  by Benh LIEU SONG, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- Westminster at Blue Hour — "Palace of Westminster, London" by Diliff,
  [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/)
- Borobudur at Sunrise — "Borobudur-Temple-Park Indonesia" by CEphoto,
  Uwe Aranas, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Grand Canal, Venice — "Venice (grand canal)" by Paul Berzinn,
  [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Oia, Santorini — "Santorini Oia View" by Danbu14,
  [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- A Thousand Torii, Kyoto — "Fushimi Inari, Kyoto" by Kovacs
  Bela-Hungary, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- Burano from Above — "Burano Vendig Aug 2021 4" by Kasa Fue,
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- Shibuya Crossing at Night — "Tokyo Shibuya Scramble Crossing
  2018-10-09" by Benh LIEU SONG,
  [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)
