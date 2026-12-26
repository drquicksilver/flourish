// A piece as a document: the words, the hand, the ink, the paper, the ornament and the pen. It is plain JSON that says
// what was chosen and not how to draw it, so that something other than this page could read it. See pieces/README.md.
import { composePlan } from './compose.js';
import { DRAWING } from './drawing.js';
import { defaults } from './settings.js';
import { LONGEST, adopt, bare, clean, unwritable } from './state.js';
import { ruleOf, shapeOf } from './shapes.js';
import { asTune } from './tune.js';

export const FORMAT = 'flourish-piece';
export const VERSION = 1;

// Where each of the page's settings goes in the document, and what it is called there
export const PLACES = {
  letters: {
    hand: 'hand',
    height: 'xh', // of the small letters, in widths of the nib, as every length is
    capitals: 'cap', // these three are shares of that height
    ascenders: 'asc',
    width: 'width',
    spacing: 'space',
    nibAngle: 'angle', // degrees
    slant: 'slant',
    archFrom: 'arch',
    joined: 'join',
    unevenness: 'drift',
    swashes: 'swash',
    scriptSlope: 'slope',
    scriptWeight: 'shade',
    decoWeight: 'weight',
    decoDropLines: 'drop',
  },
  ink: {
    first: 'ink',
    second: 'ink2',
    third: 'ink3',
    together: 'blend',
    wash: 'wash',
    strength: 'dark',
    wetness: 'wet',
    perDip: 'dip',
    dryingTime: 'dry', // seconds
  },
  paper: {
    kind: 'paper',
    thirst: 'soak',
    feathering: 'bleed',
    roughness: 'tooth',
    pencilLines: 'lines',
    lightFrom: 'light',
  },
  ornament: {
    kind: 'ornament',
    plan: 'plan',
    theme: 'theme',
    shape: 'shape',
    rule: 'rule',
    lavishness: 'lavish',
    knots: 'knots',
    flourishes: 'flourish',
    seed: 'arrange', // the same number always gives the same arrangement
  },
  pen: { speed: 'tempo', slowOnCurves: 'curve', ease: 'ease', upstrokes: 'up', settle: 'pause', inTheAir: 'air' }, // speed in mm/s
};

// What to do to a document from an older version to bring it up to the next: { 1: (doc) => doc of version 2 }
const UPGRADES = {};

// `lines` are the words as they are broken on the sheet. With `mayBreak` they could be broken again to suit another shape
export function toPiece({ name, lines, mayBreak = false, settings, drawing = DRAWING }) {
  const p = { ...defaults(), ...settings };
  if (p.ornament === 'geometric') [p.shape, p.rule] = [shapeOf(p), ruleOf(p)];
  if (p.ornament === 'composed') p.plan = composePlan(p); // what 'Any' turned out to be
  const piece = { format: FORMAT, version: VERSION, drawing, name, words: { lines: [...lines], mayBreak } };
  for (const [part, keys] of Object.entries(PLACES))
    piece[part] = Object.fromEntries(
      Object.entries(keys).map(([key, own]) => [key, p[own] === 'none' ? null : p[own]]),
    );
  return piece;
}

// a set piece from cards.js. Its lines are as written, and one without any breaks may be broken to fit
export const fromCard = ({ label, text, set }) =>
  toPiece({
    name: label,
    // in a tune a stroke halves a note
    lines: set.hand === 'music' ? [text] : text.split('/').map((line) => line.trim()),
    mayBreak: set.hand === 'music' || !text.includes('/'),
    settings: set,
  });

// Reads a document, which may have come from anywhere. Throws an Error that can be shown to a person if it is no use at
// all. Anything missing or unknown falls back to the default, and `notes` says what couldn't be kept
export function readPiece(from) {
  let doc = from;
  if (typeof doc === 'string')
    try {
      doc = JSON.parse(doc);
    } catch {
      throw new Error('That file isn’t a Flourish piece.');
    }
  if (!doc || typeof doc !== 'object' || doc.format !== FORMAT) throw new Error('That file isn’t a Flourish piece.');
  if (!Number.isInteger(doc.version) || doc.version < 1) throw new Error('That piece has no version number.');
  if (doc.version > VERSION) throw new Error('That piece was made by a newer version of Flourish.');
  while (doc.version < VERSION) doc = UPGRADES[doc.version](doc);
  const notes = [],
    lines = Array.isArray(doc.words?.lines) ? doc.words.lines.filter((line) => typeof line === 'string') : [],
    music = doc.letters?.hand === 'music',
    missing = music ? [] : unwritable(lines.join(' ')),
    mayBreak = !!doc.words?.mayBreak,
    kept = music
      ? [asTune(lines.join(' '))].filter(Boolean)
      : lines.map((line) => clean(line.replaceAll('/', ' '))).filter(Boolean);
  if (!kept.length && music) throw new Error('That piece has no notes in it.');
  if (!kept.length) throw new Error('That piece has no words in it.');
  // a stroke at the end keeps one line whole
  const joined = kept.join(' / ') + (kept.length === 1 && !mayBreak && !music ? ' /' : ''),
    text = music ? joined : clean(joined);
  if (bare(text) !== bare(joined)) notes.push(`Only the first ${LONGEST} letters fit.`);
  if (missing.length) notes.push(`The pen can’t write ${missing.join(' ')} yet.`);
  const raw = {},
    settings = defaults();
  for (const [part, keys] of Object.entries(PLACES))
    for (const [key, own] of Object.entries(keys)) {
      const value = doc[part]?.[key];
      if (value !== undefined) raw[own] = value === null ? 'none' : value;
    }
  adopt(settings, raw);
  for (const [part, keys] of Object.entries(PLACES))
    for (const [key, own] of Object.entries(keys))
      if (own in raw && raw[own] !== settings[own]) notes.push(`${part}: ${key} can’t be ${JSON.stringify(raw[own])}.`);
  return {
    name: (typeof doc.name === 'string' && doc.name.trim().slice(0, 80)) || kept.join(' '),
    text,
    settings,
    drawing: Number.isInteger(doc.drawing) ? doc.drawing : 0,
    notes,
  };
}
