// Every setting: its slider, its limits and its default.
const slider = (label, min, max, step, value, format) => ({ label, min, max, step, value, format });

export const SPEED = {
  tempo: slider('Top speed', 5, 90, 1, 28, (v) => v + ' mm/s'),
  curve: slider('Slowing on curves', 0, 0.8, 0.01, 0.33, (v) => (+v).toFixed(2)),
  ease: slider('Distance to reach full speed', 0.1, 6, 0.1, 1.6, (v) => (v * 2).toFixed(1) + ' mm'),
  up: slider('Upstroke speed', 0.5, 2, 0.05, 1.2, (v) => (+v).toFixed(2) + '×'),
  pause: slider('Settle before each stroke', 0, 0.8, 0.01, 0.14, (v) => Math.round(v * 1000) + ' ms'),
  air: slider('Speed in the air', 0.5, 5, 0.1, 1.8, (v) => (+v).toFixed(1) + '×'),
};

export const FLOURISH = {
  flourish: slider('Flourishes', 0, 1, 0.05, 0.5, (v) => (v > 0 ? Math.round(v * 100) + '%' : 'none')),
  arrange: slider('Arrangement of flourishes', 1, 99, 1, 1, (v) => 'no. ' + v),
};
export const COMPOSE = {
  lavish: slider(
    'How lavish',
    0,
    1,
    0.05,
    0.6,
    (v) => ['sparing', 'light', 'rich', 'lavish'][Math.min(3, Math.floor(v * 4))],
  ),
};
// only script uses these
export const SCRIPT = {
  slope: slider('Slope of script', 15, 45, 1, 31, (v) => v + '°'),
  shade: slider('Weight of downstrokes', 0.3, 1.1, 0.02, 0.76, (v) => (v * 2).toFixed(1) + ' mm'),
};
export const DECO = {
  weight: slider('Weight of the stems', 0.08, 0.2, 0.005, 0.14, (v) => (v * 100).toFixed(1) + '% of height'),
  drop: slider('Drop lines', 0, 0.09, 0.005, 0.05, (v) => (v ? (v * 100).toFixed(1) + '% away' : 'none')),
};

export const UNCIAL = {
  wash: slider('Unevenness of the wash', 0, 1, 0.05, 0.6, (v) => Math.round(v * 100) + '%'),
};

export const FORM = {
  angle: slider('Nib angle', 15, 70, 1, 45, (v) => v + '°'),
  slant: slider('Slant', 0, 20, 0.5, 7, (v) => v + '°'),
  xh: slider('Letter height', 3.5, 8, 0.1, 5, (v) => (+v).toFixed(1) + ' nibs'),
  width: slider('Letter width', 0.35, 0.9, 0.01, 0.54, (v) => Math.round(v * 100) + '% of height'),
  arch: slider('Where arches spring from', 0.15, 0.85, 0.01, 0.45, (v) => Math.round(v * 100) + '% up'),
  cap: slider('Capital height', 1.1, 1.75, 0.01, 1.42, (v) => Math.round(v * 100) + '% of height'),
  asc: slider('Ascenders and tails', 0.4, 1.4, 0.02, 0.78, (v) => Math.round(v * 100) + '% of height'),
  space: slider('Space between letters', 0.7, 1.6, 0.01, 1.02, (v) => Math.round(v * 100) + '%'),
  drift: slider('Hand drift', 0, 1, 0.05, 0.2, (v) => Math.round(v * 100) + '%'),
};

export const INK = {
  wet: slider('Wetness of the nib', 0.4, 2, 0.05, 1, (v) => Math.round(v * 100) + '%'),
  dip: slider('Writing per dip', 30, 300, 10, 130, (v) => Math.round((v * 2) / 10) + ' cm'),
  dry: slider('Drying time', 1, 12, 0.5, 4, (v) => (+v).toFixed(1) + ' s'),
  soak: slider('Paper thirst', 0, 2, 0.05, 0.25, (v) => Math.round(v * 100) + '%'),
  bleed: slider('Feathering', 0, 1, 0.02, 0.06, (v) => Math.round(v * 100) + '%'),
  tooth: slider('Paper roughness', 0, 1, 0.05, 0.25, (v) => Math.round(v * 100) + '%'),
};

export const LOOK = {
  lines: slider('Pencil lines', 0, 1, 0.05, 1, (v) => Math.round(v * 100) + '%'),
  dark: slider('Ink strength', 0.15, 1.6, 0.05, 0.8, (v) => Math.round(v * 100) + '%'),
  light: slider(
    'Light comes from',
    0,
    360,
    5,
    125,
    (v) =>
      ['right', 'upper right', 'above', 'upper left', 'left', 'lower left', 'below', 'lower right'][
        Math.round(v / 45) % 8
      ],
  ),
};

export const SLIDERS = { ...SPEED, ...FLOURISH, ...COMPOSE, ...FORM, ...SCRIPT, ...DECO, ...UNCIAL, ...INK, ...LOOK };

// What an ink is made of. Each of these stands alone, so an ink can be clear and shiny, or thick and matt.
//   absorb  how strongly it takes red, green and blue out of the light that comes back through it from the paper
//   pale    how much of its strength it has yet to gain when it is laid. It comes as the ink dries, and goes on after
//   opaque  how well it hides the paper, with a colour of its own (body) where it does
//   sheen   how it reflects the light: a soft glow, a flash, how tight the flash is, and stray sparks
//   glint   the colour of that reflection
//   turn    the colour the reflection becomes where its flakes lean away from the light
//   scatter how untidily the flakes lie
//   hold    how much of it is grains that stay where they were put, while what is dissolved goes with the water
const metal = (label, body, opaque, glint, sheen, scatter) => ({
    label,
    absorb: body.map((v) => 0.5 + 2.4 * (1 - Math.sqrt(v))), // the binder, which is all that soaks away from the stroke
    pale: 0,
    body,
    opaque,
    glint,
    sheen,
    scatter,
    hold: 0.74,
  }),
  // mica: clear plates that throw back one colour and let the rest through. Nearly nothing on white, and alight on black
  mica = (label, body, opaque, glint, turn, sheen, absorb) => ({
    label,
    absorb,
    pale: 0,
    body,
    opaque,
    glint,
    turn,
    sheen,
    scatter: 0.75,
    hold: 0.9,
  });
export const INKS = {
  // carbon: fine soot, some of which stays on top with a slight sheen
  black: {
    label: 'Black',
    absorb: [6.2, 6.3, 6.1],
    pale: 0,
    body: [0.007, 0.007, 0.008],
    opaque: 0.2,
    glint: [0.85, 0.92, 1],
    sheen: [0.003, 0.012, 9, 0],
    scatter: 0.25,
    hold: 0.35,
  },
  // goes on as pale grey and blackens in the air
  gall: { label: 'Iron gall', absorb: [6, 4.9, 3], pale: 0.68 },
  walnut: { label: 'Walnut', absorb: [1.35, 2.2, 3.4], pale: 0.2 },
  crimson: { label: 'Crimson', absorb: [0.85, 4.6, 3], pale: 0.16 },
  green: { label: 'Green', absorb: [4.6, 1.5, 2.9], pale: 0.16 },
  teal: { label: 'Teal', absorb: [4.6, 1.6, 1.75], pale: 0.14 },
  navy: { label: 'Navy', absorb: [4.9, 3.7, 2.2], pale: 0.14 },
  olive: { label: 'Olive', absorb: [3.55, 3.1, 4.5], pale: 0.14 },
  fawn: { label: 'Fawn', absorb: [1.05, 1.5, 2.9], pale: 0.14 },
  russet: { label: 'Russet', absorb: [1.35, 3.5, 4.6], pale: 0.14 },
  rust: { label: 'Rust', absorb: [0.75, 2.9, 5], pale: 0.14 },
  slate: { label: 'Slate', absorb: [4.3, 3.15, 2.6], pale: 0.16 },
  storm: { label: 'Storm', absorb: [3.5, 3.3, 2.75], pale: 0.16 },
  bronze: { label: 'Bronze brown', absorb: [1.75, 2.35, 3.7], pale: 0.14 },
  sepia: { label: 'Sepia black', absorb: [5.1, 5.6, 6], pale: 0.1, hold: 0.2 },
  claret: { label: 'Claret', absorb: [2.3, 5.6, 4.6], pale: 0.12 },
  // ground earth and stone, which hide some of the paper and leave the rest to show
  red: { label: 'Vermilion', absorb: [0.14, 3.4, 4.4], pale: 0.05, body: [0.68, 0.045, 0.02], opaque: 0.58, hold: 0.8 },
  ochre: { label: 'Ochre', absorb: [0.72, 1.6, 3.6], pale: 0.08, body: [0.46, 0.235, 0.045], opaque: 0.3, hold: 0.6 },
  malachite: { label: 'Malachite', absorb: [3.3, 0.95, 2.1], pale: 0.06, body: [0.07, 0.31, 0.17], opaque: 0.4, hold: 0.8 }, // prettier-ignore
  lapis: { label: 'Lapis', absorb: [4.4, 2.7, 0.62], pale: 0.06, body: [0.045, 0.085, 0.47], opaque: 0.4, hold: 0.75 },
  white: { label: 'Chalk white', absorb: [0.1, 0.12, 0.17], pale: 0.35, body: [0.84, 0.82, 0.77], opaque: 0.9, hold: 0.9 }, // prettier-ignore
  // rich, and flashes strongly
  gold: metal('Gold', [0.43, 0.215, 0.04], 1.45, [1, 0.72, 0.3], [0.2, 1.75, 8.5, 0.6], 0.72),
  // a mirror: bright where it is lit, and dark where it isn't
  silver: metal('Silver', [0.12, 0.127, 0.142], 1.4, [0.93, 0.96, 1], [0.16, 1.7, 12, 0.5], 0.72),
  // deep, with its highlights in small hot patches
  copper: metal('Copper', [0.3, 0.068, 0.022], 1.3, [1, 0.45, 0.2], [0.13, 1.5, 22, 0.4], 0.75),
  // satin
  rose: metal('Rose gold', [0.41, 0.175, 0.13], 1.2, [1, 0.68, 0.56], [0.42, 0.2, 4, 0.05], 0.4),
  bell: metal('Bronze', [0.2, 0.105, 0.028], 1.4, [0.95, 0.62, 0.27], [0.22, 0.7, 12, 0.2], 0.7),
  // dark, and shows its flakes one at a time
  gunmetal: metal('Gunmetal', [0.05, 0.058, 0.074], 1.5, [0.66, 0.8, 1], [0.1, 0.16, 10, 1], 0.95),
  pearl: mica('Pearl', [0.8, 0.8, 0.8], 0.16, [0.9, 0.95, 1], [0.4, 0.6, 1], [0.52, 0.4, 5, 0.2], [0.06, 0.05, 0.03]),
  peacock: mica('Peacock', [0.02, 0.2, 0.26], 0.36, [0.1, 0.8, 0.82], [0.4, 0.13, 0.95], [0.4, 0.75, 8, 0.5], [0.7, 0.2, 0.14]), // prettier-ignore
  beetle: mica('Beetle wing', [0.03, 0.2, 0.05], 0.36, [0.27, 0.85, 0.14], [0.86, 0.46, 0.04], [0.38, 0.75, 8, 0.5], [0.55, 0.18, 0.75]), // prettier-ignore
  ember: mica(
    'Ember',
    [0.4, 0.03, 0.025],
    0.45,
    [1, 0.12, 0.06],
    [1, 0.5, 0.05],
    [0.44, 0.75, 8, 0.6],
    [0.1, 0.65, 0.8],
  ),
  amethyst: mica('Amethyst', [0.2, 0.06, 0.36], 0.37, [0.6, 0.32, 1], [1, 0.16, 0.45], [0.4, 0.7, 8, 0.5], [0.35, 0.65, 0.15]), // prettier-ignore
};
export const INK_GROUPS = {
  Inks: ['black', 'gall', 'sepia', 'walnut', 'bronze', 'russet', 'rust', 'fawn', 'claret', 'crimson', 'green', 'olive', 'teal', 'navy', 'slate', 'storm'], // prettier-ignore
  Pigments: ['red', 'ochre', 'malachite', 'lapis', 'white'],
  Metals: ['gold', 'silver', 'copper', 'rose', 'bell', 'gunmetal'],
  Lustres: ['pearl', 'peacock', 'beetle', 'ember', 'amethyst'],
};
// how much of the ink in each slot stays put, which is all the simulation needs to know of its colour
export const holdsOf = (p) => paints(p).map((ink) => ink.hold || 0);

// feel: the ink sliders that choosing this paper sets.
// The rest belongs to the paper and isn't on a slider. What is left out comes from PLAIN.
export const PAPERS = {
  smooth: {
    label: 'Hot-pressed',
    colour: [0.955, 0.945, 0.915],
    feel: { tooth: 0.25, soak: 0.25, bleed: 0.06 },
    finish: 0.75,
    suits: ['gall', 'red', 'gold'],
  },
  rough: {
    label: 'Rough rag',
    colour: [0.93, 0.905, 0.85],
    feel: { tooth: 0.85, soak: 0.45, bleed: 0.12 },
    finish: 0.12,
    suits: ['walnut', 'gold'],
  },
  thirsty: {
    label: 'Blotting',
    colour: [0.93, 0.925, 0.9],
    feel: { tooth: 0.4, soak: 1.3, bleed: 0.9 },
    finish: 0,
    suits: ['walnut', 'russet'],
  },
  // ribbed by the wires of the mould, so ink settles in the furrows
  laid: {
    label: 'Laid',
    colour: [0.9, 0.84, 0.705],
    feel: { tooth: 0.6, soak: 0.35, bleed: 0.08 },
    finish: 0.45,
    suits: ['sepia', 'claret'],
    pulp: 'laid',
    pool: 0.9,
    cloud: 0.15,
  },
  // skin, not paper: no fibres to creep along, so ink stands on it and dries slowly to a dark rim
  vellum: {
    label: 'Vellum',
    colour: [0.89, 0.79, 0.6],
    feel: { tooth: 0.15, soak: 0.05, bleed: 0 },
    finish: 0.92,
    suits: ['sepia', 'gold', 'red'],
    pulp: 'vellum',
    pool: 0.35,
    cloud: 0.2,
    stain: [0.8, 0.7, 0.55],
  },
  // long mulberry fibres in a thin sheet: ink runs out along them as whiskers
  kozo: {
    label: 'Mulberry',
    colour: [0.925, 0.88, 0.775],
    feel: { tooth: 0.3, soak: 1, bleed: 0.94 },
    finish: 0.3,
    shed: 0.55,
    suits: ['black', 'red'],
    pulp: 'kozo',
    reach: 0.75,
    steps: 120,
    carry: 0.72,
    cloud: 0.06,
    fibre: 0.055,
  },
  // raw rice paper: no size at all, and fibres too fine to see
  xuan: {
    label: 'Raw xuan',
    colour: [0.94, 0.925, 0.88],
    feel: { tooth: 0.2, soak: 1.8, bleed: 1 },
    finish: 0.12,
    shed: 0.1,
    suits: ['black', 'red'],
    pulp: 'xuan',
    reach: 1,
    steps: 120,
    carry: 0.5,
    cloud: 0.08,
  },
  // strips of reed laid across each other: ink creeps along the upper ones
  papyrus: {
    label: 'Papyrus',
    colour: [0.72, 0.505, 0.25],
    feel: { tooth: 0.55, soak: 0.8, bleed: 0.55 },
    finish: 0.35,
    shed: 0.6,
    suits: ['black', 'crimson'],
    pulp: 'papyrus',
    reach: 0.6,
    steps: 60,
    grain: [2.2, 0.12],
    between: 0.05,
    cloud: 0.42,
    fibre: -0.28,
    stain: [0.62, 0.5, 0.36],
  },
  kraft: {
    label: 'Kraft',
    colour: [0.5, 0.29, 0.135],
    feel: { tooth: 0.45, soak: 0.7, bleed: 0.4 },
    finish: 0.15,
    shed: 0.25,
    suits: ['gall', 'claret', 'copper'],
    pulp: 'kraft',
    cloud: 0.16,
    fibre: 0.22,
    stain: [0.5, 0.42, 0.36],
  },
  // old paper whose size has perished in spots, and ink spreads wherever it finds one
  foxed: {
    label: 'Foxed',
    colour: [0.86, 0.75, 0.545],
    feel: { tooth: 0.35, soak: 0.35, bleed: 0.08 },
    finish: 0.4,
    suits: ['gall', 'claret'],
    pulp: 'foxed',
    steps: 60,
    weak: 1.4,
    cloud: 0.16,
    stain: [0.72, 0.5, 0.29],
  },
  // dyed in the pulp and pressed between felts, with an eggshell surface
  card: {
    label: 'Black card',
    colour: [0.0105, 0.0102, 0.0108],
    feel: { tooth: 0.35, soak: 0.2, bleed: 0.03 },
    finish: 0.65,
    suits: ['silver', 'gold', 'peacock'],
    pulp: 'card',
    cloud: 0.5,
    fibre: 0.9,
  },
  // dyed and burnished, for gold
  indigo: {
    label: 'Indigo',
    colour: [0.012, 0.02, 0.07],
    feel: { tooth: 0.2, soak: 0.15, bleed: 0.02 },
    finish: 0.95,
    suits: ['gold', 'silver', 'pearl'],
    pulp: 'indigo',
    cloud: 0.7,
    fibre: 0.7,
  },
};
export const PLAIN = {
  pulp: 'wove', // which texture, in paper.js
  reach: 0, // how much further than feathering alone the damp spreads, from 0 to 1
  steps: 30, // of the ink to a second. Damp can only cross a cell or so in one, so quick papers need more
  weak: 0, // how thirsty the paper is where its size has failed
  carry: 0.85, // how much of its ink the damp takes along; the less, the paler the halo
  between: 0.1, // how readily damp crosses from one fibre to the next; along them it is 1.9
  grain: [1, 1], // how readily damp moves across the sheet, and up and down it
  pool: 0, // how much ink settles into the hollows
  finish: 0.5, // how flat and close the surface is, and so how clearly metal shines on it. It can be thirsty all the same
  shed: 0, // how much its fibres stand up through what is put on them
  suits: ['black'], // the ink that suits it for writing, and then some for ornament
  cloud: 0.035, // how blotchy the colour is
  fibre: 0.02, // how much lighter the fibres are; less than nothing for darker
  stain: [1, 1, 1], // the colour of spots, as a share of the paper's
};
export const paperOf = (key) => ({ ...PLAIN, ...PAPERS[key] });
export const isDark = (key) => Math.max(...PAPERS[key].colour) < 0.1;

// Ways of using two inks. All but the first put both of them into the same strokes
export const BLENDS = {
  apart: 'Kept apart',
  split: 'Both on the nib', // a colour brushed onto each corner of the nib
  loaded: 'Coloured initials', // the second for each initial, running out into the first
  drop: 'Dropped in', // touched into the letters while they are still wet
};

// the second ink some ornaments bring with them when the words have only one
export const SECOND = {
  filigree: 'claret',
  archive: 'russet',
  roses: 'claret',
  grapes: 'claret',
  heart: 'claret',
  seal: 'claret',
  lace: 'claret',
  ...Object.fromEntries(
    [
      'swan',
      'swift',
      'peacock',
      'fern',
      'blossom',
      'butterfly',
      'barley',
      'olive',
      'koi',
      'nautilus',
      'windrose',
      'hummingbird',
      'chain',
      'corners',
    ].map((kind) => [kind, 'teal']),
  ),
};

// and the one that comes with each theme, when the ornament is a whole arrangement
export const THEME_INK = { garden: 'claret', water: 'teal', harvest: 'claret', sky: 'teal', autumn: 'fawn' };
export const goldOf = (p) =>
  p.ink2 && p.ink2 !== 'none' ? [p.ink2, p.ink3].find((key) => INK_GROUPS.Metals.includes(key)) || 'gold' : 'gold';
// The inks on a sheet, one to a slot, four at most: the first, the second, and any the ornaments need
export function palette(p) {
  const keys = [p.ink];
  if (p.ink2 && p.ink2 !== 'none') {
    keys.push(p.ink2);
    if (p.ink3 && p.ink3 !== 'none') keys.push(p.ink3);
  }
  // an ornament's gold gives way to a metal that was chosen to go with the words
  const gold = goldOf(p),
    more = [];
  if (p.ornament === 'knots') more.push('bronze');
  if ((p.ornament && !['none', 'knots', 'candle', 'archive'].includes(p.ornament)) || (p.hand === 'deco' && p.drop > 0))
    more.push(gold);
  if (p.ornament === 'roses' || p.ornament === 'grapes') more.push('green');
  if (p.ornament === 'composed' && p.theme !== 'autumn' && keys.length < 3) more.push('green'); // autumn leaves have turned
  if (p.ornament === 'candle') more.push('ochre');
  if (p.ornament === 'archive') more.push('olive');
  if (p.ornament === 'holly') more.push('green', 'crimson');
  // two colours beside the gold, whichever are not in the words already
  if (p.ornament === 'geometric') more.push(...['claret', 'teal', 'navy'].filter((k) => !keys.includes(k)));
  const second = p.ornament === 'composed' ? THEME_INK[p.theme] : SECOND[p.ornament];
  if (second && keys.length < 2) more.push(second);
  for (const key of more) if (!keys.includes(key) && keys.length < 4) keys.push(key);
  return keys;
}

// What ornaments bring with them is meant for pale paper. On a dark sheet each gives way to the nearest ink that shows,
// but the inks that were chosen for the words are left alone
const ON_DARK = {
  green: 'beetle',
  olive: 'beetle',
  teal: 'peacock',
  navy: 'peacock',
  claret: 'ember',
  crimson: 'ember',
  russet: 'copper',
  bronze: 'copper',
  fawn: 'rose',
  ochre: 'gold',
};
export function paints(p) {
  const chosen = p.ink2 && p.ink2 !== 'none' ? (p.ink3 && p.ink3 !== 'none' ? 3 : 2) : 1;
  return palette(p).map((key, i) => INKS[(i >= chosen && isDark(p.paper) && ON_DARK[key]) || key]);
}

export const defaults = () => ({
  ...Object.fromEntries(Object.entries(SLIDERS).map(([k, s]) => [k, s.value])),
  join: false,
  hand: 'italic',
  ink: 'black',
  blend: 'apart',
  ink2: 'none', // every other word can have an ink of its own
  ink3: 'none', // and so can a third
  swash: 'none', // how many letters have strokes that run on
  ornament: 'none',
  plan: 'surprise', // how an arrangement is laid out
  theme: 'garden', // and what is in it
  shape: 'surprise', // a geometric ornament is a shape,
  rule: 'surprise', // drawn with one kind of line
  knots: 'panels', // the style of Celtic knots
  paper: 'smooth',
});
