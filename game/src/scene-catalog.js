// The ten photo scenes: real landmark photographs, each with a composited
// twin carrying eight fair differences at known hotspots.
//
// Photos are Creative Commons images from Wikimedia Commons (via Openverse),
// cropped to the panel and edited for the second picture — clone-stamped
// removals, recolors, added birds, moons and clouds. Every credit below is
// shown in the game's help card and the README; the altered twins are shared
// under the same license as their source photo. Hotspot coordinates are in
// panel space (600x450) and match the edits baked into the "-b" picture.

export const PANEL_W = 600;
export const PANEL_H = 450;
export const DIFFS_PER_SCENE = 8;

function scene(id, name, note, credit, diffs) {
  return {
    id,
    name,
    note,
    credit,
    photos: [`photos/${id}-a.jpg`, `photos/${id}-b.jpg`],
    diffs: diffs.map(([x, y, r, label], i) => ({ id: `${id}-${i}`, x, y, r, label })),
  };
}

export const SCENES = [
  scene('sydney', 'Sydney Harbour at Dusk', 'opera sails, the bridge, and a flag that may not be there',
    '"Sydney Opera House and Harbour Bridge Dusk" by Benh LIEU SONG, CC BY-SA 4.0, via Wikimedia Commons',
    [
      [412, 176, 26, 'The bridge flag vanished'],
      [522, 68, 30, 'A moon rose over the harbour'],
      [92, 82, 42, 'Birds crossed the evening sky'],
      [338, 288, 34, 'The small sail blushed pink'],
      [150, 398, 48, 'The opera lights doubled in the water'],
      [70, 288, 34, 'The pylon windows lit up gold'],
      [522, 332, 40, 'More city windows lit up'],
      [178, 252, 42, 'The dark sail caught the light'],
    ]),
  scene('eiffel', 'The Seine and the Tower', 'tour boats, barges, and Paris doing its postcard thing',
    '"Eiffel Tower & Seine, Paris" by missbossy, CC BY 2.0, via Wikimedia Commons',
    [
      [255, 368, 44, 'The tour boat vanished'],
      [545, 360, 36, 'The speedboat and its wake vanished'],
      [425, 92, 44, 'Birds crossed over the Seine'],
      [199, 84, 26, 'A beacon lit on the tower tip'],
      [62, 302, 46, 'The trees turned autumn orange'],
      [392, 348, 40, 'The moored barges vanished'],
      [112, 392, 42, 'Another tour boat crossed the river'],
      [322, 68, 48, 'A cloud drifted in'],
    ]),
  scene('goldengate', 'Golden Gate, Clear Morning', 'one tower close, one tower far, traffic in between',
    '"Golden Gate Bridge Clear" by Basham85, CC BY-SA 3.0, via Wikimedia Commons',
    [
      [468, 122, 52, 'The big cloud vanished'],
      [335, 78, 42, 'Birds crossed the bay'],
      [118, 330, 42, 'A tour boat crossed under the bridge'],
      [148, 288, 34, 'The tower opening went dark'],
      [522, 338, 42, 'A boat wake streaked the water'],
      [455, 228, 30, 'The far tower turned teal'],
      [45, 238, 42, 'The city across the bay went dark'],
      [88, 418, 40, 'The foreground brush turned autumn'],
    ]),
  scene('bigben', 'Westminster at Blue Hour', 'the clock, the spires, and the Thames showing off',
    '"Palace of Westminster, London" by Diliff, CC BY-SA 2.5, via Wikimedia Commons',
    [
      [563, 184, 30, 'The clock face turned rose'],
      [92, 68, 30, 'A moon rose over Westminster'],
      [305, 92, 44, 'Birds crossed the dusk sky'],
      [142, 190, 38, 'The tall spire lit up gold'],
      [242, 300, 48, 'A wing of windows went dark'],
      [452, 402, 48, 'The river reflection caught fire'],
      [563, 148, 22, 'The tower light turned red'],
      [428, 292, 44, 'Windows lit up in the dark tower'],
    ]),
  scene('taj', 'The Taj at Midday', 'symmetry everywhere, which makes the cheats easier to hide',
    '"Taj Mahal (Edited)" by Yann, edited by Jim Carter, CC BY-SA 4.0, via Wikimedia Commons',
    [
      [82, 172, 32, 'The minaret lost its cap'],
      [472, 82, 52, 'A cloud drifted in'],
      [185, 72, 42, 'Birds crossed over the dome'],
      [512, 398, 36, 'A cypress tree vanished'],
      [300, 412, 46, 'The pool reflection brightened'],
      [300, 126, 26, 'The dome finial vanished'],
      [368, 218, 36, 'The side dome blushed pink'],
      [72, 388, 34, 'The visitors vanished from the path'],
    ]),
  scene('santorini', 'Oia, Santorini', 'white walls, blue domes, and houses that change their minds',
    '"Santorini Oia View" by Danbu14, CC BY-SA 3.0, via Wikimedia Commons',
    [
      [245, 208, 40, 'The blue dome turned teal'],
      [196, 288, 32, 'The little dome turned pink'],
      [428, 238, 44, 'The peach house changed colour'],
      [332, 112, 32, 'The bell tower vanished'],
      [572, 212, 38, 'The red house turned blue'],
      [362, 238, 36, 'The crowd in the lane vanished'],
      [520, 388, 44, 'The white dome turned gold'],
      [48, 302, 44, 'The orange house turned green'],
    ]),
  scene('kyoto', 'A Thousand Torii, Kyoto', 'vermilion pillars and one lantern that changed its glow',
    '"Fushimi Inari, Kyoto" by Kovacs Bela-Hungary, CC BY 3.0, via Wikimedia Commons',
    [
      [302, 88, 44, 'The lantern turned blue'],
      [472, 262, 44, 'The writing left the pillar'],
      [82, 302, 52, 'Light spilled into the tunnel'],
      [355, 420, 36, 'The black pillar base turned red'],
      [122, 212, 34, 'A distant lantern lit up'],
      [78, 58, 48, 'The ceiling beams went dark'],
      [248, 425, 44, 'Warm light pooled on the floor'],
      [228, 252, 40, 'The writing left another pillar'],
    ]),
  scene('venice', 'Grand Canal, Venice', 'gondolas, shutters, and palazzi in pastel',
    '"Venice (grand canal)" by Paul Berzinn, CC BY-SA 3.0, via Wikimedia Commons',
    [
      [235, 292, 36, 'The gondolier changed his shirt'],
      [502, 332, 44, 'The moored gondolas vanished'],
      [385, 152, 40, 'The shutters turned teal'],
      [285, 132, 32, 'The chimney vanished'],
      [408, 385, 48, 'The canal reflection caught the sun'],
      [150, 222, 46, 'The palazzo changed colour'],
      [562, 212, 36, 'The balcony flowers changed colour'],
      [92, 72, 42, 'Birds crossed over the canal'],
    ]),
  scene('borobudur', 'Borobudur at Sunrise', 'stone stupas, a patient Buddha, and thin mountain mist',
    '"Borobudur-Temple-Park Indonesia" by CEphoto, Uwe Aranas, CC BY-SA 3.0, via Wikimedia Commons',
    [
      [165, 248, 36, 'The stupa lost its spire'],
      [300, 348, 48, 'The Buddha turned to gold'],
      [445, 96, 28, 'The antenna vanished'],
      [562, 302, 44, 'The great stupa caught the sun'],
      [92, 82, 52, 'A cloud drifted in'],
      [62, 388, 44, 'Moss crept over the stone wall'],
      [215, 272, 32, 'Another spire vanished'],
      [38, 292, 36, 'Mist swallowed the far mountain'],
    ]),
  scene('machu', 'Machu Picchu in the Clouds', 'terraces, ruins, and weather that will not sit still',
    '"Machu Picchu, Peru" by Pedro Szekely, CC BY-SA 2.0, via Wikimedia Commons',
    [
      [118, 78, 44, 'Birds crossed the Andes sky'],
      [322, 302, 46, 'The terrace grass dried gold'],
      [95, 322, 42, 'The hut roof turned red'],
      [368, 98, 40, 'Snow settled on the peak'],
      [502, 392, 46, 'The ruin walls fell into shadow'],
      [452, 332, 42, 'The plaza grass changed colour'],
      [72, 172, 44, 'Mist swallowed the ridge'],
      [300, 52, 52, 'A cloud drifted in'],
    ]),
];

export function totalDifferences() {
  return SCENES.length * DIFFS_PER_SCENE;
}
