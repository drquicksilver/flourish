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

// absorb: how strongly the ink takes out red, green and blue. pale: how much lighter it is while wet.
// Paints also have a body colour, how opaque they are, and how metallic.
// Metals have the colour of their glint, and some turn towards another colour as their flakes tilt away from the light
const metal = (label, body, glint, turn) => ({
  label,
  absorb: body.map((v) => 0.5 + 2.4 * (1 - v)), // what little shows where it is too thin to cover
  pale: 0,
  body,
  opaque: 1.6,
  metal: 1,
  glint,
  turn,
});
export const INKS = {
  black: { label: 'Black', absorb: [6.2, 6.3, 6.1], pale: 0 },
  gall: { label: 'Iron gall', absorb: [6, 4.9, 3], pale: 0.5 },
  walnut: { label: 'Walnut', absorb: [1.35, 2.2, 3.4], pale: 0.12 },
  red: { label: 'Vermilion', absorb: [0.12, 2.1, 2.9], pale: 0.05, body: [0.68, 0.045, 0.02], opaque: 1.1 },
  crimson: { label: 'Crimson', absorb: [0.85, 4.6, 3], pale: 0.12 },
  green: { label: 'Green', absorb: [4.6, 1.5, 2.9], pale: 0.12 },
  teal: { label: 'Teal', absorb: [4.6, 1.6, 1.75], pale: 0.1 },
  navy: { label: 'Navy', absorb: [4.9, 3.7, 2.2], pale: 0.1 },
  olive: { label: 'Olive', absorb: [3.55, 3.1, 4.5], pale: 0.1 },
  ochre: { label: 'Ochre', absorb: [0.72, 1.6, 3.6], pale: 0.1 },
  fawn: { label: 'Fawn', absorb: [1.05, 1.5, 2.9], pale: 0.1 },
  russet: { label: 'Russet', absorb: [1.35, 3.5, 4.6], pale: 0.1 },
  rust: { label: 'Rust', absorb: [0.75, 2.9, 5], pale: 0.1 },
  slate: { label: 'Slate', absorb: [4.3, 3.15, 2.6], pale: 0.12 },
  storm: { label: 'Storm', absorb: [3.5, 3.3, 2.75], pale: 0.12 },
  bronze: { label: 'Bronze', absorb: [1.75, 2.35, 3.7], pale: 0.1 },
  sepia: { label: 'Sepia black', absorb: [5.1, 5.6, 6], pale: 0.06 },
  claret: { label: 'Claret', absorb: [2.3, 5.6, 4.6], pale: 0.08 },
  gold: { label: 'Gold', absorb: [0.5, 1.2, 2.6], pale: 0, body: [0.5, 0.31, 0.085], opaque: 1.6, metal: 1 },
  silver: metal('Silver', [0.33, 0.35, 0.38], [0.68, 0.71, 0.76]),
  copper: metal('Copper', [0.42, 0.115, 0.04], [0.8, 0.36, 0.17]),
  rose: metal('Rose gold', [0.47, 0.2, 0.155], [0.72, 0.46, 0.38]),
  gunmetal: metal('Gunmetal', [0.085, 0.1, 0.13], [0.2, 0.25, 0.33]),
  // mica: a thin skin on each flake splits the light, so the colour depends on where you stand
  pearl: metal('Pearl', [0.56, 0.5, 0.47], [0.5, 0.47, 0.42], [0.36, 0.45, 0.7]),
  peacock: metal('Peacock', [0.008, 0.2, 0.25], [0.08, 0.5, 0.5], [0.19, 0.045, 0.45]),
  beetle: metal('Beetle wing', [0.02, 0.2, 0.045], [0.2, 0.5, 0.07], [0.42, 0.21, 0.015]),
  ember: metal('Ember', [0.42, 0.012, 0.018], [0.62, 0.1, 0.035], [0.62, 0.25, 0.02]),
  amethyst: metal('Amethyst', [0.17, 0.045, 0.4], [0.36, 0.2, 0.62], [0.52, 0.05, 0.2]),
};
// feel: the ink sliders that choosing this paper sets.
// The rest belongs to the paper and isn't on a slider. What is left out comes from PLAIN.
export const PAPERS = {
  smooth: { label: 'Hot-pressed', colour: [0.955, 0.945, 0.915], feel: { tooth: 0.25, soak: 0.25, bleed: 0.06 } },
  rough: { label: 'Rough rag', colour: [0.93, 0.905, 0.85], feel: { tooth: 0.85, soak: 0.45, bleed: 0.12 } },
  thirsty: { label: 'Blotting', colour: [0.93, 0.925, 0.9], feel: { tooth: 0.4, soak: 1.3, bleed: 0.9 } },
  // ribbed by the wires of the mould, so ink settles in the furrows
  laid: {
    label: 'Laid',
    colour: [0.9, 0.84, 0.705],
    feel: { tooth: 0.6, soak: 0.35, bleed: 0.08 },
    pulp: 'laid',
    pool: 0.9,
    cloud: 0.15,
  },
  // skin, not paper: no fibres to creep along, so ink stands on it and dries slowly to a dark rim
  vellum: {
    label: 'Vellum',
    colour: [0.89, 0.79, 0.6],
    feel: { tooth: 0.15, soak: 0.05, bleed: 0 },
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
    pulp: 'card',
    cloud: 0.5,
    fibre: 0.9,
  },
  // dyed and burnished, for gold
  indigo: {
    label: 'Indigo',
    colour: [0.012, 0.02, 0.07],
    feel: { tooth: 0.2, soak: 0.15, bleed: 0.02 },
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
  cloud: 0.035, // how blotchy the colour is
  fibre: 0.02, // how much lighter the fibres are; less than nothing for darker
  stain: [1, 1, 1], // the colour of spots, as a share of the paper's
};
export const paperOf = (key) => ({ ...PLAIN, ...PAPERS[key] });
// black ink can't be seen on a dark sheet: only paint that covers it can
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
// The inks on a sheet, one to a slot, four at most: the first, the second, and any the ornaments need
export function palette(p) {
  const keys = [p.ink];
  if (p.ink2 && p.ink2 !== 'none') {
    keys.push(p.ink2);
    if (p.ink3 && p.ink3 !== 'none') keys.push(p.ink3);
  }
  const more = [];
  if (p.ornament === 'knots') more.push('bronze');
  if ((p.ornament && !['none', 'knots', 'candle', 'archive'].includes(p.ornament)) || (p.hand === 'deco' && p.drop > 0))
    more.push('gold');
  if (p.ornament === 'roses' || p.ornament === 'grapes') more.push('green');
  if (p.ornament === 'composed' && p.theme !== 'autumn') more.push('green'); // autumn leaves have turned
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
