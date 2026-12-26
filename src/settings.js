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
// Paints also have a body colour, how opaque they are, and how metallic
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
};
// feel: the ink sliders that choosing this paper sets
export const PAPERS = {
  smooth: { label: 'Hot-pressed', colour: [0.955, 0.945, 0.915], feel: { tooth: 0.25, soak: 0.25, bleed: 0.06 } },
  rough: { label: 'Rough rag', colour: [0.93, 0.905, 0.85], feel: { tooth: 0.85, soak: 0.45, bleed: 0.12 } },
  thirsty: { label: 'Blotting', colour: [0.93, 0.925, 0.9], feel: { tooth: 0.4, soak: 1.3, bleed: 0.9 } },
};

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
