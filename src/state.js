// State: what is on the bench, and how saved settings are read back. Nothing here touches the page.
import { PLANS, THEMES } from './compose.js';
import { KNOTS, ORNAMENTS } from './ornament.js';
import { BLENDS, INKS, PAPERS, SLIDERS, defaults } from './settings.js';
import { SWASHES } from './swashes.js';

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
  candle: {
    label: 'By Candlelight',
    text: 'By / Candlelight',
    set: {
      hand: 'book',
      ink: 'slate',
      ink2: 'none',
      ornament: 'candle',
      xh: 4.6,
      wash: 0.8,
      tempo: 45,
      lines: 0,
      drift: 0.15,
      air: 3,
      pause: 0.08,
    },
  },
  archive: {
    label: 'Whispers in the Archive',
    text: 'Whispers / in the / Archive',
    set: {
      hand: 'chancery',
      ink: 'slate',
      ink2: 'russet',
      ink3: 'olive',
      ornament: 'archive',
      xh: 4.6,
      wash: 0.7,
      tempo: 45,
      lines: 0,
      drift: 0.15,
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
  windrose: {
    label: 'Wind rose',
    text: 'Northward',
    set: {
      hand: 'chancery',
      ink: 'navy',
      ink2: 'none',
      ornament: 'windrose',
      lines: 0,
      drift: 0.15,
      tempo: 50,
      air: 3,
      pause: 0.08,
    },
  },
  hummingbird: {
    label: 'Hummingbird',
    text: 'Nectar',
    set: {
      hand: 'script',
      ink: 'navy',
      ink2: 'none',
      ornament: 'hummingbird',
      lines: 0,
      drift: 0.15,
      tempo: 50,
      air: 3,
      pause: 0.08,
    },
  },
  chain: {
    label: 'Chain',
    text: 'Thank you',
    set: {
      hand: 'italic',
      ink: 'navy',
      ink2: 'none',
      ornament: 'chain',
      lines: 0,
      drift: 0.15,
      tempo: 50,
      air: 3,
      pause: 0.08,
    },
  },
  seal: {
    label: 'Oval seal',
    text: 'Eleanor',
    set: {
      hand: 'script',
      ink: 'navy',
      ink2: 'none',
      ornament: 'seal',
      lines: 0,
      drift: 0.15,
      tempo: 50,
      air: 3,
      pause: 0.08,
    },
  },
  corners: {
    label: 'Tied corners',
    text: 'Ex libris',
    set: {
      hand: 'book',
      ink: 'navy',
      ink2: 'none',
      ornament: 'corners',
      lines: 0,
      drift: 0.15,
      tempo: 50,
      air: 3,
      pause: 0.08,
    },
  },
  lace: {
    label: 'Lace',
    text: 'Always',
    set: {
      hand: 'script',
      ink: 'navy',
      ink2: 'none',
      ornament: 'lace',
      lines: 0,
      drift: 0.15,
      tempo: 50,
      air: 3,
      pause: 0.08,
    },
  },
  graceful: {
    label: 'Vine border',
    text: 'Grace',
    set: {
      hand: 'italic',
      ink: 'navy',
      ink2: 'none',
      ornament: 'composed',
      plan: 'border',
      theme: 'garden',
      lavish: 0.8,
      arrange: 4,
      lines: 0,
      drift: 0.15,
      tempo: 85,
      air: 5,
      pause: 0.02,
    },
  },
  sunday: {
    label: 'Meadow',
    text: 'Sunday',
    set: {
      hand: 'script',
      ink: 'navy',
      ink2: 'none',
      ornament: 'composed',
      plan: 'meadow',
      theme: 'garden',
      lavish: 0.9,
      arrange: 2,
      lines: 0,
      drift: 0.15,
      tempo: 85,
      air: 5,
      pause: 0.02,
    },
  },
  stillness: {
    label: 'A pair of koi',
    text: 'Still',
    set: {
      hand: 'script',
      ink: 'navy',
      ink2: 'none',
      ornament: 'composed',
      plan: 'pair',
      theme: 'water',
      lavish: 0.7,
      arrange: 1,
      lines: 0,
      drift: 0.15,
      tempo: 85,
      air: 5,
      pause: 0.02,
    },
  },
  harvesting: {
    label: 'Harvest',
    text: 'Harvest / home',
    set: {
      hand: 'book',
      ink: 'navy',
      ink2: 'none',
      ornament: 'composed',
      plan: 'meadow',
      theme: 'harvest',
      lavish: 0.8,
      arrange: 5,
      lines: 0,
      drift: 0.15,
      tempo: 85,
      air: 5,
      pause: 0.02,
    },
  },
  courting: {
    label: 'From the words',
    text: 'Happy / Birthday',
    set: {
      hand: 'italic',
      ink: 'navy',
      ink2: 'none',
      ornament: 'composed',
      plan: 'sprout',
      theme: 'garden',
      lavish: 0.7,
      arrange: 1,
      lines: 0,
      drift: 0.15,
      tempo: 85,
      air: 5,
      pause: 0.02,
    },
  },
  illumined: {
    label: 'Knotwork and vine',
    text: 'Jo',
    set: {
      hand: 'uncial',
      ink: 'sepia',
      ink2: 'none',
      ornament: 'composed',
      plan: 'panel',
      theme: 'garden',
      lavish: 0.8,
      arrange: 3,
      lines: 0,
      drift: 0.15,
      tempo: 85,
      air: 5,
      pause: 0.02,
    },
  },
  gilded: {
    label: 'Gold filigree',
    text: 'Noel',
    set: {
      hand: 'black',
      ink: 'navy',
      ink2: 'none',
      ornament: 'composed',
      plan: 'filigree',
      theme: 'garden',
      lavish: 0.6,
      arrange: 6,
      lines: 0,
      drift: 0.15,
      tempo: 85,
      air: 5,
      pause: 0.02,
    },
  },
  invited: {
    label: 'Ruled frame',
    text: 'Olivia',
    set: {
      hand: 'deco',
      ink: 'navy',
      ink2: 'none',
      ornament: 'composed',
      plan: 'ruled',
      theme: 'sky',
      lavish: 0.7,
      arrange: 2,
      lines: 0,
      drift: 0.15,
      tempo: 85,
      air: 5,
      pause: 0.02,
    },
  },
  wreathed: {
    label: 'Looped wreath',
    text: 'With love',
    set: {
      hand: 'script',
      ink: 'navy',
      ink2: 'none',
      ornament: 'composed',
      plan: 'looped',
      theme: 'garden',
      lavish: 0.7,
      arrange: 8,
      lines: 0,
      drift: 0.15,
      tempo: 85,
      air: 5,
      pause: 0.02,
    },
  },
  secret: {
    label: 'The Secret Garden',
    text: 'The / Secret / Garden',
    set: {
      hand: 'book',
      ink: 'olive',
      ink2: 'none',
      swash: 'some',
      ornament: 'composed',
      plan: 'tucked',
      theme: 'autumn',
      lavish: 0.4,
      arrange: 6,
      lines: 0,
      wash: 0.8,
      drift: 0.15,
      tempo: 70,
      air: 5,
      pause: 0.03,
    },
  },
  chronicles: {
    label: 'The Chronicles of Time',
    text: 'The / Chronicles / of / Time',
    set: {
      hand: 'deco',
      ink: 'russet',
      ink2: 'none',
      ornament: 'composed',
      plan: 'arrows',
      theme: 'autumn',
      lavish: 0.4,
      arrange: 6,
      lines: 0,
      wash: 0.8,
      drift: 0.15,
      tempo: 70,
      air: 5,
      pause: 0.03,
    },
  },
  midnight: {
    label: 'Through the Midnight Woods',
    text: 'Through / the / Midnight / Woods',
    set: {
      hand: 'black',
      ink: 'navy',
      ink2: 'claret',
      blend: 'split',
      swash: 'some',
      ornament: 'composed',
      plan: 'briar',
      theme: 'garden',
      lavish: 0.6,
      arrange: 6,
      lines: 0,
      wash: 0.8,
      drift: 0.15,
      tempo: 70,
      air: 5,
      pause: 0.03,
    },
  },
  spheres: {
    label: 'The Music of the Spheres',
    text: 'The / Music of the / Spheres',
    set: {
      hand: 'script',
      ink: 'navy',
      ink2: 'none',
      swash: 'some',
      ornament: 'composed',
      plan: 'plumes',
      theme: 'autumn',
      lavish: 0.4,
      arrange: 6,
      lines: 0,
      wash: 0.8,
      drift: 0.15,
      tempo: 70,
      air: 5,
      pause: 0.03,
    },
  },
};
// the cards come in rows: finished pieces first, then drawings by what they are of
const IN = {
  arrangements: [
    'graceful',
    'sunday',
    'stillness',
    'harvesting',
    'courting',
    'illumined',
    'gilded',
    'invited',
    'wreathed',
  ],
  creatures: ['swan', 'swift', 'peacock', 'butterfly', 'koi', 'hummingbird'],
  plants: ['fern', 'blossom', 'barley', 'olive', 'roses', 'grapes'],
  shapes: ['heart', 'nautilus', 'windrose', 'chain', 'seal', 'corners', 'lace'],
};
export const CARD_ROWS = Object.fromEntries(
  Object.entries({ cards: Object.keys(CARDS).filter((k) => !Object.values(IN).flat().includes(k)), ...IN }).map(
    ([row, keys]) => [row, Object.fromEntries(keys.map((k) => [k, CARDS[k]]))],
  ),
);
// which card the bench is showing, if it hasn't been changed since
export const cardOf = (text, p) =>
  Object.keys(CARDS).find(
    (k) => CARDS[k].text === text && Object.entries(CARDS[k].set).every(([key, v]) => p[key] === v),
  );
// ready-made texts that are there to show plain letters, so they are never flourished
export const SPECIMENS = [TRICKY, CAPS, TRICKYCAPS];
export const HANDS = {
  italic: 'Italic',
  script: 'Script',
  deco: 'Deco',
  uncial: 'Uncial',
  black: 'Blackletter',
  book: 'Book hand',
  chancery: 'Chancery',
};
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
  if (from.ink3 === 'none' || Object.hasOwn(INKS, from.ink3)) into.ink3 = from.ink3;
  if (Object.hasOwn(ORNAMENTS, from.ornament)) into.ornament = from.ornament;
  if (Object.hasOwn(PLANS, from.plan)) into.plan = from.plan;
  if (Object.hasOwn(THEMES, from.theme)) into.theme = from.theme;
  if (Object.hasOwn(SWASHES, from.swash)) into.swash = from.swash;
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
