'use strict';
/*
 * Scene catalogue for The Twin Glass Conservatory.
 * Each difference is [x, y, radius, label] in panel coordinates
 * (a panel is 600 x 540). art.js draws variant 0 (original) and
 * variant 1 (twin); the twin differs exactly at these points.
 */
window.TwinScenes = [
  {
    id: 'conservatory',
    name: 'The Glass Conservatory',
    subtitle: 'Morning under the dome',
    timePar: 150,
    diffs: [
      [432, 148, 36, 'butterfly wings changed colour'],
      [148, 118, 36, 'hanging lamp went dark'],
      [368, 432, 44, 'cat vanished from the bench'],
      [92, 468, 40, 'flower pot changed colour'],
      [300, 348, 46, 'fountain spray stopped'],
      [516, 108, 38, 'wall clock shows a new time'],
      [502, 306, 38, 'bird left the window sill'],
      [182, 400, 40, 'teapot is missing'],
      [252, 290, 42, 'tall bloom changed colour'],
      [300, 508, 48, 'rug stripe changed colour']
    ]
  },
  {
    id: 'harbor',
    name: 'Harbour at Dusk',
    subtitle: 'Last light over the water',
    timePar: 165,
    diffs: [
      [96, 245, 44, 'lighthouse bands changed colour'],
      [300, 298, 46, 'sail emblem changed'],
      [452, 96, 38, 'a gull is missing'],
      [520, 300, 42, 'cottage window went dark'],
      [196, 206, 36, 'harbour flag changed colour'],
      [138, 432, 44, 'a crate is missing'],
      [540, 84, 40, 'moon changed shape'],
      [408, 424, 38, 'dock lantern went out'],
      [330, 452, 42, 'fish sign changed colour'],
      [470, 490, 44, 'rope coil is missing']
    ]
  },
  {
    id: 'observatory',
    name: 'The Observatory Library',
    subtitle: 'Books, brass and starlight',
    timePar: 180,
    diffs: [
      [120, 182, 42, 'one book changed colour'],
      [455, 335, 52, 'telescope tilted'],
      [250, 360, 46, 'globe continent changed'],
      [520, 418, 38, 'candle flame went out'],
      [470, 120, 46, 'a star joined the constellation'],
      [300, 108, 38, 'clock shows a new time'],
      [150, 450, 46, 'armchair cushion changed colour'],
      [352, 222, 42, 'ladder moved'],
      [540, 250, 40, 'owl is missing'],
      [220, 482, 42, 'a scroll is missing']
    ]
  },
  {
    id: 'market',
    name: 'Night Market Garden',
    subtitle: 'Lanterns, fruit and jam',
    timePar: 180,
    diffs: [
      [110, 130, 40, 'paper lantern changed colour'],
      [300, 208, 54, 'awning stripes changed colour'],
      [150, 400, 46, 'fruit in the crate changed'],
      [470, 180, 42, 'shop sign symbol changed'],
      [530, 300, 42, 'balloon is missing'],
      [332, 462, 44, 'market cat vanished'],
      [252, 430, 46, 'a jam jar is missing'],
      [450, 400, 46, 'umbrella closed'],
      [300, 96, 50, 'garland flower changed colour'],
      [90, 300, 42, 'teapot steam vanished']
    ]
  }
];
