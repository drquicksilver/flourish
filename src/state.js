// State: what is on the bench, and how saved settings are read back. Nothing here touches the page.
export { CARDS, CARD_ROWS, cardOf } from './cards.js';
import { PLANS, THEMES } from './compose.js';
import { canWrite, compose } from './marks.js';
import { KNOTS, ORNAMENTS } from './ornament.js';
import { BLENDS, INKS, PAPERS, SLIDERS, defaults } from './settings.js';
import { RULES } from './bands.js';
import { SHAPES } from './shapes.js';
import { SWASHES } from './swashes.js';
import { TUNE_LENGTH, asTune, isTune } from './tune.js';

export const FOX = 'The quick brown fox jumps over the lazy dog';
// the pairs that moved most, or needed a letter to change shape
const TRICKY = 'ra ro re ry rs rt ss os sa oz zz sz vo ve vv ws ox xs ff ft tt fl fi fj';
const CAPS = 'ABCDEFG HIJKLM NOPQRS TUVWXYZ',
  TRICKYCAPS = 'AV WA AT LT LY VA TA PA To Te Ty Va Ve We Yo Ya Fa Po Ro Ke Qu Ju';
const FIGURES = '0123456789 & ! ? ; : £ % “ ”';
export const CHRISTMAS = 'Merry Christmas';
export const WORDS = {
  [FOX]: 'Quick brown fox',
  minimum: 'minimum',
  [TRICKY]: 'Tricky letter pairs',
  [CAPS]: 'Capitals',
  [TRICKYCAPS]: 'Tricky capitals',
  [FIGURES]: 'Figures and points',
  [CHRISTMAS]: 'Merry Christmas',
};
// ready-made texts that are there to show plain letters, so they are never flourished
export const SPECIMENS = [TRICKY, CAPS, TRICKYCAPS, FIGURES];
export const HANDS = {
  italic: 'Italic',
  script: 'Script',
  deco: 'Deco',
  uncial: 'Uncial',
  black: 'Blackletter',
  book: 'Book hand',
  chancery: 'Chancery',
  roman: 'Roman capitals',
};
// everything the pen can do: the hands, and music, which has notes in place of letters
export const WRITING = { ...HANDS, music: 'Music' };
export const SHOWS = { ink: 'Ink', flat: 'Flat black', dot: 'Dot only', speed: 'Speed as colour' };
export const CAMS = { whole: 'Whole sheet', follow: 'Follow nib', macro: 'Close-up' };
export const VIEWS = { one: 'One', two: 'A and B', blind: 'Blind test' };
const RATES = ['1', '.5', '.25'];

// Words without their line breaks, to tell what they are
export const bare = (text) => text.replace(/[ /]+/g, ' ').trim();
export const LONGEST = 60; // letters and spaces. A stroke that breaks a line stands in for a space, and one at the end is free
const strokes = (text) => text.length - text.replace(/ *\/[ /]*/g, (_, i, all) => (/^[ /]*$/.test(all.slice(i)) ? '' : ' ')).length; // prettier-ignore
const limited = (text) => {
  if (Object.hasOwn(WORDS, bare(text))) return text; // ours may be longer
  let end = text.length;
  while (end - strokes(text.slice(0, end)) > LONGEST) end--;
  return end < text.length ? text.slice(0, end).replace(/[ /]+$/, '') : text;
};
export const clean = (v) =>
  limited(
    compose(v)
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[^ /]/gu, (ch) => (canWrite(ch) ? ch : /\s/.test(ch) ? ' ' : ''))
      .replace(/^[ /]+/, '')
      .replace(/ +/g, ' ')
      .trim(),
  );
// what was typed, as whichever of the two it is meant to be
export const cleanFor = (hand, v) => (hand === 'music' ? asTune(v) : clean(v));
// how long the text box may let it get, given what is in it already
export const lengthFor = (hand, v = '') =>
  hand === 'music' ? TUNE_LENGTH - (isTune(v) ? 0 : 'treble: '.length) : LONGEST + strokes(v);
// the characters the pen can't write yet, each once
export const unwritable = (v) => [
  ...new Set([...compose(v)].filter((ch) => !/[\s/\u2018\u2019]/.test(ch) && !canWrite(ch))),
];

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

// takes whatever is valid from some saved settings, and leaves the rest as it was
export const adopt = (into, from) => {
  if (!from || typeof from !== 'object') return;
  for (const [k, s] of Object.entries(SLIDERS))
    if (Number.isFinite(from[k])) into[k] = Math.min(s.max, Math.max(s.min, from[k]));
  into.join = !!from.join;
  if (Object.hasOwn(WRITING, from.hand)) into.hand = from.hand;
  if (Object.hasOwn(INKS, from.ink)) into.ink = from.ink;
  if (from.ink2 === 'none' || Object.hasOwn(INKS, from.ink2)) into.ink2 = from.ink2;
  if (from.ink3 === 'none' || Object.hasOwn(INKS, from.ink3)) into.ink3 = from.ink3;
  if (Object.hasOwn(ORNAMENTS, from.ornament)) into.ornament = from.ornament;
  if (Object.hasOwn(PLANS, from.plan)) into.plan = from.plan;
  if (Object.hasOwn(THEMES, from.theme)) into.theme = from.theme;
  if (Object.hasOwn(SHAPES, from.shape)) into.shape = from.shape;
  if (Object.hasOwn(RULES, from.rule)) into.rule = from.rule;
  if (Object.hasOwn(SWASHES, from.swash)) into.swash = from.swash;
  if (Object.hasOwn(KNOTS, from.knots)) into.knots = from.knots;
  if (Object.hasOwn(BLENDS, from.blend)) into.blend = from.blend;
  if (Object.hasOwn(PAPERS, from.paper)) into.paper = from.paper;
};

// copy whatever is valid in a saved state into this one, and ignore the rest
export function merge(state, saved) {
  if (!saved || typeof saved !== 'object') return state;
  adopt(state.A, saved.A);
  adopt(state.B, saved.B);
  if (saved.slot === 'A' || saved.slot === 'B') state.slot = saved.slot;
  const { hand } = state[state.slot];
  if (hand === 'music') {
    if (typeof saved.text === 'string' && isTune(saved.text)) state.text = asTune(saved.text);
    else state[state.slot].hand = 'italic';
  } else if (Object.hasOwn(WORDS, saved.text)) state.text = saved.text;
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
