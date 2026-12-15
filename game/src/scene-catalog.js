// The twelve photo scenes, staged easiest first: real landmark photographs,
// each with a composited twin carrying eight fair differences at known
// hotspots. Stage 1 is a warm-up — big, bold changes in an open scene.
// By stage 12 the changes are smaller, closer in tone to what was there,
// and hiding in dense, repeating detail. The ramp is baked into the
// pictures themselves (tools/build-photo-scenes.py applies a per-stage
// edit strength and hotspot radius), not just the order they are listed.
//
// Photos are Creative Commons images from Wikimedia Commons (via Openverse),
// cropped to the panel and edited for the second picture — clone-stamped
// removals, recolors, added birds, moons and clouds. Every credit below is
// shown in the game's help card and the README; the altered twins are shared
// under the same license as their source photo. Hotspot coordinates are in
// panel space (600x450) and match the edits baked into the "-b" picture.
// The shipped prints are 1600x1200 WebP, so the magnifier lens and retina
// panels have real pixels to work with.

export const PANEL_W = 600;
export const PANEL_H = 450;
export const DIFFS_PER_SCENE = 8;

function scene(id, name, note, credit, difficulty, diffs) {
  return {
    id,
    name,
    note,
    credit,
    difficulty,
    photos: [`photos/${id}-a.webp`, `photos/${id}-b.webp`],
    diffs: diffs.map(([x, y, r, label], i) => ({ id: `${id}-${i}`, x, y, r, label })),
  };
}

export const SCENES = [
  scene('machu', "Machu Picchu in the Clouds", "terraces, ruins, and weather that will not sit still",
    "\"Machu Picchu, Peru\" by Pedro Szekely, CC BY-SA 2.0, via Wikimedia Commons",
    { stage: 1, label: 'Warm-up', dots: 1, strength: 1.45 },
    [
      [118, 78, 54, "Birds crossed the Andes sky"],
      [322, 302, 54, "The terrace grass dried gold"],
      [95, 322, 54, "The hut roof turned red"],
      [368, 98, 52, "Snow settled on the peak"],
      [502, 392, 54, "The ruin walls fell into shadow"],
      [452, 332, 54, "The plaza grass changed colour"],
      [72, 172, 54, "Mist swallowed the ridge"],
      [300, 52, 54, "A cloud drifted in"],
    ]),
  scene('goldengate', "Golden Gate, Clear Morning", "one tower close, one tower far, traffic in between",
    "\"Golden Gate Bridge Clear\" by Basham85, CC BY-SA 3.0, via Wikimedia Commons",
    { stage: 2, label: 'Gentle', dots: 1, strength: 1.34 },
    [
      [468, 122, 54, "The big cloud vanished"],
      [335, 78, 51, "Birds crossed the bay"],
      [118, 330, 51, "A tour boat crossed under the bridge"],
      [148, 288, 41, "The tower opening went dark"],
      [522, 338, 51, "A boat wake streaked the water"],
      [455, 228, 37, "The far tower turned teal"],
      [45, 238, 51, "The city across the bay went dark"],
      [88, 418, 49, "The foreground brush turned autumn"],
    ]),
  scene('eiffel', "The Seine and the Tower", "tour boats, barges, and Paris doing its postcard thing",
    "\"Eiffel Tower & Seine, Paris\" by missbossy, CC BY 2.0, via Wikimedia Commons",
    { stage: 3, label: 'Easy', dots: 2, strength: 1.24 },
    [
      [255, 368, 50, "The tour boat vanished"],
      [545, 360, 41, "The speedboat and its wake vanished"],
      [425, 92, 50, "Birds crossed over the Seine"],
      [199, 84, 30, "A beacon lit on the tower tip"],
      [62, 302, 52, "The trees turned autumn orange"],
      [392, 348, 46, "The moored barges vanished"],
      [112, 392, 48, "Another tour boat crossed the river"],
      [322, 68, 54, "A cloud drifted in"],
    ]),
  scene('taj', "The Taj at Midday", "symmetry everywhere, which makes the cheats easier to hide",
    "\"Taj Mahal (Edited)\" by Yann, edited by Jim Carter, CC BY-SA 4.0, via Wikimedia Commons",
    { stage: 4, label: 'Steady', dots: 2, strength: 1.14 },
    [
      [82, 172, 34, "The minaret lost its cap"],
      [472, 82, 54, "A cloud drifted in"],
      [185, 72, 45, "Birds crossed over the dome"],
      [512, 398, 38, "A cypress tree vanished"],
      [300, 412, 49, "The pool reflection brightened"],
      [300, 126, 28, "The dome finial vanished"],
      [368, 218, 38, "The side dome blushed pink"],
      [72, 388, 36, "The visitors vanished from the path"],
    ]),
  scene('sydney', "Sydney Harbour at Dusk", "opera sails, the bridge, and a flag that may not be there",
    "\"Sydney Opera House and Harbour Bridge Dusk\" by Benh LIEU SONG, CC BY-SA 4.0, via Wikimedia Commons",
    { stage: 5, label: 'Tricky', dots: 3, strength: 1.04 },
    [
      [412, 176, 26, "The bridge flag vanished"],
      [522, 68, 30, "A moon rose over the harbour"],
      [92, 82, 42, "Birds crossed the evening sky"],
      [338, 288, 34, "The small sail blushed pink"],
      [150, 398, 48, "The opera lights doubled in the water"],
      [70, 288, 34, "The pylon windows lit up gold"],
      [522, 332, 40, "More city windows lit up"],
      [178, 252, 42, "The dark sail caught the light"],
    ]),
  scene('bigben', "Westminster at Blue Hour", "the clock, the spires, and the Thames showing off",
    "\"Palace of Westminster, London\" by Diliff, CC BY-SA 2.5, via Wikimedia Commons",
    { stage: 6, label: 'Sneaky', dots: 3, strength: 0.94 },
    [
      [563, 184, 28, "The clock face turned rose"],
      [92, 68, 28, "A moon rose over Westminster"],
      [305, 92, 40, "Birds crossed the dusk sky"],
      [142, 190, 35, "The tall spire lit up gold"],
      [242, 300, 44, "A wing of windows went dark"],
      [452, 402, 44, "The river reflection caught fire"],
      [563, 148, 24, "The tower light turned red"],
      [428, 292, 40, "Windows lit up in the dark tower"],
    ]),
  scene('borobudur', "Borobudur at Sunrise", "stone stupas, a patient Buddha, and thin mountain mist",
    "\"Borobudur-Temple-Park Indonesia\" by CEphoto, Uwe Aranas, CC BY-SA 3.0, via Wikimedia Commons",
    { stage: 7, label: 'Hard', dots: 4, strength: 0.84 },
    [
      [165, 248, 31, "The stupa lost its spire"],
      [300, 348, 41, "The Buddha turned to gold"],
      [445, 96, 24, "The antenna vanished"],
      [562, 302, 37, "The great stupa caught the sun"],
      [92, 82, 44, "A cloud drifted in"],
      [62, 388, 37, "Moss crept over the stone wall"],
      [215, 272, 27, "Another spire vanished"],
      [38, 292, 31, "Mist swallowed the far mountain"],
    ]),
  scene('venice', "Grand Canal, Venice", "gondolas, shutters, and palazzi in pastel",
    "\"Venice (grand canal)\" by Paul Berzinn, CC BY-SA 3.0, via Wikimedia Commons",
    { stage: 8, label: 'Harder', dots: 4, strength: 0.74 },
    [
      [235, 292, 28, "The gondolier changed his shirt"],
      [502, 332, 34, "The moored gondolas vanished"],
      [385, 152, 31, "The shutters turned teal"],
      [285, 132, 25, "The chimney vanished"],
      [408, 385, 37, "The canal reflection caught the sun"],
      [150, 222, 36, "The palazzo changed colour"],
      [562, 212, 28, "The balcony flowers changed colour"],
      [92, 72, 33, "Birds crossed over the canal"],
    ]),
  scene('santorini', "Oia, Santorini", "white walls, blue domes, and houses that change their minds",
    "\"Santorini Oia View\" by Danbu14, CC BY-SA 3.0, via Wikimedia Commons",
    { stage: 9, label: 'Expert', dots: 5, strength: 0.63 },
    [
      [245, 208, 28, "The blue dome turned teal"],
      [196, 288, 22, "The little dome turned pink"],
      [428, 238, 31, "The peach house changed colour"],
      [332, 112, 22, "The bell tower vanished"],
      [572, 212, 27, "The red house turned blue"],
      [362, 238, 25, "The crowd in the lane vanished"],
      [520, 388, 31, "The white dome turned gold"],
      [48, 302, 31, "The orange house turned green"],
    ]),
  scene('kyoto', "A Thousand Torii, Kyoto", "vermilion pillars and one lantern that changed its glow",
    "\"Fushimi Inari, Kyoto\" by Kovacs Bela-Hungary, CC BY 3.0, via Wikimedia Commons",
    { stage: 10, label: 'Brutal', dots: 5, strength: 0.52 },
    [
      [302, 88, 27, "The lantern turned blue"],
      [472, 262, 27, "The writing left the pillar"],
      [82, 302, 32, "Light spilled into the tunnel"],
      [355, 420, 22, "The black pillar base turned red"],
      [122, 212, 21, "A distant lantern lit up"],
      [78, 58, 30, "The ceiling beams went dark"],
      [248, 425, 27, "Warm light pooled on the floor"],
      [228, 252, 25, "The writing left another pillar"],
    ]),
  scene('burano', "Burano from Above", "a whole island of coloured houses, seen from the air",
    "\"Burano Vendig Aug 2021 4\" by Kasa Fue, CC BY-SA 4.0, via Wikimedia Commons",
    { stage: 11, label: 'Merciless', dots: 5, strength: 0.46 },
    [
      [390, 72, 22, "The church roof turned slate blue"],
      [232, 255, 24, "The blue house turned violet"],
      [395, 335, 22, "The green house turned orange"],
      [508, 338, 20, "The red boat turned blue"],
      [78, 340, 21, "The cafe umbrellas turned violet"],
      [275, 336, 22, "The pink house turned teal"],
      [322, 232, 25, "Sunlight pooled on the piazza"],
      [42, 292, 21, "The red awning turned teal"],
    ]),
  scene('shibuya', "Shibuya Crossing at Night", "every sign in Tokyo, all lit at once, plus the crowd",
    "\"Tokyo Shibuya Scramble Crossing 2018-10-09\" by Benh LIEU SONG, CC BY-SA 2.0, via Wikimedia Commons",
    { stage: 12, label: 'Impossible', dots: 5, strength: 0.40 },
    [
      [105, 155, 21, "The round sign turned orange"],
      [215, 172, 21, "The green billboard turned violet"],
      [360, 112, 23, "The big screen turned magenta"],
      [262, 205, 19, "The pink sign turned green"],
      [355, 275, 21, "The coffee sign glowed gold"],
      [492, 205, 18, "The blue banner turned orange"],
      [70, 62, 19, "A moon rose over Shibuya"],
      [272, 365, 21, "A commuter changed his shirt"],
    ]),
];

export function totalDifferences() {
  return SCENES.length * DIFFS_PER_SCENE;
}

// How subtle a scene's changes are, from the two things the build
// actually tuned: edit strength (bold early, tone-matched late) and the
// average hotspot radius (generous early, tight late). Higher is harder.
// The logic test asserts this rises at every stage.
export function subtlety(sceneEntry) {
  const avgRadius =
    sceneEntry.diffs.reduce((sum, diff) => sum + diff.r, 0) / sceneEntry.diffs.length;
  return 1 / (sceneEntry.difficulty.strength * avgRadius);
}

export function difficultyDots(sceneEntry) {
  const filled = sceneEntry.difficulty.dots;
  return '●'.repeat(filled) + '○'.repeat(5 - filled);
}
