// State: what is on the bench, and how saved settings are read back. Nothing here touches the page.
import { KNOTS, ORNAMENTS } from './ornament.js';
import { BLENDS, INKS, PAPERS, SLIDERS, defaults } from './settings.js';

export const FOX = 'The quick brown fox jumps over the lazy dog';
// the pairs that moved most, or needed a letter to change shape
const TRICKY = 'ra ro re ry rs rt ss os sa oz zz sz vo ve vv ws ox xs ff ft tt fl fi fj';
const CAPS = 'ABCDEFG HIJKLM NOPQRS TUVWXYZ',
  TRICKYCAPS = 'AV WA AT LT LY VA TA PA To Te Ty Va Ve We Yo Ya Fa Po Ro Ke Qu Ju';
export const CHRISTMAS = 'Merry Christmas';
export const WORDS = {
  [FOX]: 'Quick brown fox',
  minimum: 'minimum',
  [TRICKY]: 'Tricky letter pairs',
  [CAPS]: 'Capitals',
  [TRICKYCAPS]: 'Tricky capitals',
  [CHRISTMAS]: 'Merry Christmas',
};
// finished pieces: words with everything set to suit them
export const CARDS = {
  christmas: {
    label: 'Merry Christmas',
    text: CHRISTMAS,
    set: { hand: 'script', ink: 'green', ink2: 'crimson', ornament: 'holly', lines: 0, flourish: 0.8, arrange: 2 },
  },
  styles: {
    label: 'Mysterious Affair',
    text: 'The Mysterious / Affair at / Styles',
    set: {
      hand: 'deco',
      ink: 'navy',
      ink2: 'rust',
      ornament: 'deco',
      lines: 0,
      drift: 0.1,
      tempo: 45,
      air: 3,
      pause: 0.08,
    },
  },
  winter: {
    label: 'Winter’s Tale',
    text: "The / Winter's / Tale",
    set: {
      hand: 'uncial',
      ink: 'slate',
      ink2: 'storm',
      ornament: 'knots',
      knots: 'corners',
      lines: 0,
      xh: 4.5,
      drift: 0.15,
      tempo: 45,
      air: 3,
      pause: 0.08,
    },
  },
  poe: {
    label: 'Edgar Allan Poe',
    text: 'Edgar / Allan / Poe',
    set: {
      hand: 'black',
      ink: 'sepia',
      ink2: 'claret',
      blend: 'split',
      ornament: 'filigree',
      lines: 0,
      xh: 4.6,
      cap: 1.5,
      wash: 0.6,
      drift: 0.15,
      tempo: 45,
      air: 3,
      pause: 0.08,
    },
  },
  swan: {
    label: 'Swan',
    text: 'Grace',
    set: {
      hand: 'italic',
      ink: 'navy',
      ink2: 'none',
      ornament: 'swan',
      lines: 0,
      drift: 0.15,
      tempo: 50,
      air: 3,
      pause: 0.08,
    },
  },
  swift: {
    label: 'Swift',
    text: 'Farewell',
    set: {
      hand: 'italic',
      ink: 'navy',
      ink2: 'none',
      ornament: 'swift',
      lines: 0,
      drift: 0.15,
      tempo: 50,
      air: 3,
      pause: 0.08,
    },
  },
  peacock: {
    label: 'Peacock',
    text: 'Splendid',
    set: {
      hand: 'italic',
      ink: 'navy',
      ink2: 'none',
      ornament: 'peacock',
      lines: 0,
      drift: 0.15,
      tempo: 50,
      air: 3,
      pause: 0.08,
    },
  },
  fern: {
    label: 'Fern',
    text: 'Congratulations',
    set: {
      hand: 'italic',
      ink: 'navy',
      ink2: 'none',
      ornament: 'fern',
      lines: 0,
      drift: 0.15,
      tempo: 50,
      air: 3,
      pause: 0.08,
    },
  },
  blossom: {
    label: 'Blossom',
    text: 'With love',
    set: {
      hand: 'script',
      ink: 'navy',
      ink2: 'none',
      ornament: 'blossom',
      lines: 0,
      drift: 0.15,
      tempo: 50,
      air: 3,
      pause: 0.08,
    },
  },
  butterfly: {
    label: 'Butterfly',
    text: 'Daydream',
    set: {
      hand: 'script',
      ink: 'navy',
      ink2: 'none',
      ornament: 'butterfly',
      lines: 0,
      drift: 0.15,
      tempo: 50,
      air: 3,
      pause: 0.08,
    },
  },
  barley: {
    label: 'Barley',
    text: 'Harvest',
    set: {
      hand: 'italic',
      ink: 'navy',
      ink2: 'none',
      ornament: 'barley',
      lines: 0,
      drift: 0.15,
      tempo: 50,
      air: 3,
      pause: 0.08,
    },
  },
  olive: {
    label: 'Olive branches',
    text: 'Peace',
    set: {
      hand: 'italic',
      ink: 'navy',
      ink2: 'none',
      ornament: 'olive',
      lines: 0,
      drift: 0.15,
      tempo: 50,
      air: 3,
      pause: 0.08,
    },
  },
  koi: {
    label: 'Koi',
    text: 'Still water',
    set: {
      hand: 'script',
      ink: 'navy',
      ink2: 'none',
      ornament: 'koi',
      lines: 0,
      drift: 0.15,
      tempo: 50,
      air: 3,
      pause: 0.08,
    },
  },
  roses: {
    label: 'Roses',
    text: 'Amelia',
    set: {
      hand: 'script',
      ink: 'navy',
      ink2: 'none',
      ornament: 'roses',
      lines: 0,
      drift: 0.15,
      tempo: 50,
      air: 3,
      pause: 0.08,
    },
  },
  grapes: {
    label: 'Grapevine',
    text: 'Cheers',
    set: {
      hand: 'italic',
      ink: 'navy',
      ink2: 'none',
      ornament: 'grapes',
      lines: 0,
      drift: 0.15,
      tempo: 50,
      air: 3,
      pause: 0.08,
    },
  },
  heart: {
    label: 'Heart',
    text: 'Forever',
    set: {
      hand: 'script',
      ink: 'navy',
      ink2: 'none',
      ornament: 'heart',
      lines: 0,
      drift: 0.15,
      tempo: 50,
      air: 3,
      pause: 0.08,
    },
  },
  nautilus: {
    label: 'Nautilus',
    text: 'Voyage',
    set: {
      hand: 'uncial',
      ink: 'navy',
      ink2: 'none',
      ornament: 'nautilus',
      lines: 0,
      drift: 0.15,
      tempo: 50,
      air: 3,
      pause: 0.08,
    },
  },
};
// which card the bench is showing, if it hasn't been changed since
export const cardOf = (text, p) =>
  Object.keys(CARDS).find(
    (k) => CARDS[k].text === text && Object.entries(CARDS[k].set).every(([key, v]) => p[key] === v),
  );
// ready-made texts that are there to show plain letters, so they are never flourished
export const SPECIMENS = [TRICKY, CAPS, TRICKYCAPS];
export const HANDS = { italic: 'Italic', script: 'Script', deco: 'Deco', uncial: 'Uncial', black: 'Blackletter' };
export const SHOWS = { ink: 'Ink', flat: 'Flat black', dot: 'Dot only', speed: 'Speed as colour' };
export const CAMS = { whole: 'Whole sheet', follow: 'Follow nib', macro: 'Close-up' };
export const VIEWS = { one: 'One', two: 'A and B', blind: 'Blind test' };
const RATES = ['1', '.5', '.25'];

export const clean = (v) =>
  String(v)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^a-zA-Z /']/g, '')
    .replace(/^[ /]+/, '')
    .replace(/ +/g, ' ')
    .trim()
    .slice(0, 60);

export const initial = (narrow) => ({
  A: defaults(),
  B: { ...defaults(), curve: 0.6, ease: 3, pause: 0.24, ink: 'gall', paper: 'rough', ...PAPERS.rough.feel },
  slot: 'A',
  text: FOX,
  show: 'ink',
  view: 'one',
  cam: narrow ? 'follow' : 'whole',
  rate: '1',
});

const mergeSettings = (into, from) => {
  if (!from || typeof from !== 'object') return;
  for (const [k, s] of Object.entries(SLIDERS))
    if (Number.isFinite(from[k])) into[k] = Math.min(s.max, Math.max(s.min, from[k]));
  into.join = !!from.join;
  if (Object.hasOwn(HANDS, from.hand)) into.hand = from.hand;
  if (Object.hasOwn(INKS, from.ink)) into.ink = from.ink;
  if (from.ink2 === 'none' || Object.hasOwn(INKS, from.ink2)) into.ink2 = from.ink2;
  if (Object.hasOwn(ORNAMENTS, from.ornament)) into.ornament = from.ornament;
  if (Object.hasOwn(KNOTS, from.knots)) into.knots = from.knots;
  if (Object.hasOwn(BLENDS, from.blend)) into.blend = from.blend;
  if (Object.hasOwn(PAPERS, from.paper)) into.paper = from.paper;
};

// copy whatever is valid in a saved state into this one, and ignore the rest
export function merge(state, saved) {
  if (!saved || typeof saved !== 'object') return state;
  mergeSettings(state.A, saved.A);
  mergeSettings(state.B, saved.B);
  if (saved.slot === 'A' || saved.slot === 'B') state.slot = saved.slot;
  if (Object.hasOwn(WORDS, saved.text)) state.text = saved.text;
  else if (typeof saved.text === 'string' && clean(saved.text)) state.text = clean(saved.text);
  if (state.text === FOX.toLowerCase()) state.text = FOX; // saved before there were capitals
  for (const [key, set] of [
    ['show', SHOWS],
    ['view', VIEWS],
    ['cam', CAMS],
  ])
    if (Object.hasOwn(set, saved[key])) state[key] = saved[key];
  if (RATES.includes(saved.rate)) state.rate = saved.rate;
  return state;
}
