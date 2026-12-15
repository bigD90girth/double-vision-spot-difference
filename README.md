# Double Vision

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400?ref=kk8gvjx9)
[![current rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/bigD90girth/double-vision-spot-difference/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400?ref=kk8gvjx9)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/bigD90girth/double-vision-spot-difference/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400?ref=kk8gvjx9)

Ten famous places, photographed for real, and then quietly tampered with.
Sydney Harbour at dusk, the Seine under the Eiffel Tower, Borobudur at
sunrise — each postcard shows up twice, and eight things have changed
between the two prints. A flag goes missing off the Harbour Bridge. Boats
vanish from the Seine. Somebody repaints a dome in Santorini and hopes you
won't notice.

## What's in it

- **10 real landmark photos, 80 differences.** Sydney, Paris, the Golden
  Gate, Westminster, the Taj Mahal, Santorini, Kyoto's torii tunnel,
  Venice, Borobudur, and Machu Picchu.
- **Fair changes only.** Things vanish by clone-stamp, houses and domes
  change colour, birds and moons and clouds move in, windows light up or
  go dark. Nothing is a single sneaky pixel — if it's changed, it's
  changed at a size a person can actually spot.
- **A magnifier that mirrors on both pictures**, so you can compare the
  same corner side by side without flicking your eyes back and forth.
  Scroll or `+`/`-` to zoom it.
- **Hints in three strengths** — a warm glow, then the lit quadrant, then
  a dashed circle — each press costing a few points.
- **Relaxed or Blitz.** Blitz gives you 90 seconds a scene; wrong clicks
  cost 5 seconds either way and break your streak.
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

No build step and no network — the photographs ship in `game/photos/`
next to the code that hunts through them.

## How it's put together

`game/src/scene-catalog.js` lists the ten scenes with their credits and
the eight hotspot coordinates each. `photo-painter.js` draws the two
photographs into the panels, `differences.js` does the hit-testing,
`game-state.js` holds the rules, `input.js` the mouse and keyboard,
`hud.js` everything around the panels, `audio.js` the sounds, and
`shots.js` the deterministic screenshot states
(`?shot=cover|menu|night|blitz`).

The twin pictures were composited offline with
`tools/build-photo-scenes.py`: it downloads each source photograph,
crops it to the panel, and applies the eight edits — clone-stamped
removals with tone matching, feathered recolors, birds, moons, lit
windows — writing both prints and the hotspot list the game reads.

`main.ts` at the root hands the game in: it copies `game/` and
`screenshots/` to the output directory and writes the dossier.

## Photo credits

All photographs are Creative Commons images from Wikimedia Commons,
found through Openverse. Each was cropped, and the second print edited;
the altered versions are shared under the same license as their source.

- Sydney Harbour at Dusk — "Sydney Opera House and Harbour Bridge Dusk"
  by Benh LIEU SONG, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- The Seine and the Tower — "Eiffel Tower & Seine, Paris" by missbossy,
  [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
- Golden Gate, Clear Morning — "Golden Gate Bridge Clear" by Basham85,
  [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Westminster at Blue Hour — "Palace of Westminster, London" by Diliff,
  [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/)
- The Taj at Midday — "Taj Mahal (Edited)" by Yann, edited by Jim Carter,
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- Oia, Santorini — "Santorini Oia View" by Danbu14,
  [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- A Thousand Torii, Kyoto — "Fushimi Inari, Kyoto" by Kovacs
  Bela-Hungary, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- Grand Canal, Venice — "Venice (grand canal)" by Paul Berzinn,
  [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Borobudur at Sunrise — "Borobudur-Temple-Park Indonesia" by CEphoto,
  Uwe Aranas, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Machu Picchu in the Clouds — "Machu Picchu, Peru" by Pedro Szekely,
  [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)
