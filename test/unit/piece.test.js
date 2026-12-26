import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { CARDS } from '../../src/cards.js';
import { DRAWING } from '../../src/drawing.js';
import { setLines } from '../../src/layout.js';
import { FORMAT, PLACES, fromCard, readPiece, toPiece } from '../../src/piece.js';
import { defaults } from '../../src/settings.js';
import { shelf } from '../../src/shelf.js';
import { measure, same } from '../../tools/measure.js';

const folder = new URL('../../pieces/', import.meta.url),
  file = (name) => JSON.parse(readFileSync(new URL(name, folder), 'utf8'));
const points = (settings, text, aspect) => setLines(settings, text, aspect).strokes.map((s) => s.pts);

test('every setting has a place in the document, and only one', () => {
  const placed = Object.values(PLACES).flatMap(Object.values);
  assert.deepEqual([...placed].sort(), Object.keys(defaults()).sort());
});

test('a set piece reads back as exactly what it was', () => {
  for (const [key, card] of Object.entries(CARDS)) {
    const { text, settings, name, notes } = readPiece(JSON.stringify(fromCard(card)));
    assert.equal(text, card.text, key);
    assert.equal(name, card.label);
    assert.deepEqual(settings, { ...defaults(), ...card.set }, key);
    assert.deepEqual(notes, []);
  }
});

test('the documents in pieces/ are up to date. If not, run npm run pieces', () => {
  const files = readdirSync(folder).filter((f) => f.endsWith('.json') && f !== 'drawn.json');
  assert.deepEqual(files.map((f) => f.slice(0, -5)).sort(), Object.keys(CARDS).sort());
  for (const [key, card] of Object.entries(CARDS)) assert.deepEqual(file(`${key}.json`), fromCard(card), key);
});

test('the set pieces are drawn as they were. If a change was meant, run npm run pieces', () => {
  const { drawing, pieces } = file('drawn.json');
  assert.equal(drawing, DRAWING);
  for (const [key, card] of Object.entries(CARDS)) {
    const now = measure(fromCard(card));
    assert.ok(same(pieces[key], now), `${key}: ${JSON.stringify(pieces[key])} is now ${JSON.stringify(now)}`);
  }
});

test('a saved piece keeps its lines on a sheet of any shape', () => {
  const settings = { ...defaults(), hand: 'script' },
    { lines } = setLines(settings, 'With love from Jules', 0.8);
  assert.ok(lines.length > 1);
  for (const words of [lines, ['With love from Jules']]) {
    const { text } = readPiece(toPiece({ name: 'a', lines: words, settings }));
    for (const aspect of [0.4, 1, 4]) assert.deepEqual(setLines(settings, text, aspect).lines, words);
  }
});

test('what Any turned out to be is written down, and draws the same thing', () => {
  const settings = { ...defaults(), hand: 'uncial', ornament: 'composed', plan: 'surprise', arrange: 12 },
    piece = toPiece({ name: 'a', lines: ['Jo'], settings });
  assert.notEqual(piece.ornament.plan, 'surprise');
  assert.deepEqual(points(readPiece(piece).settings, 'Jo', 2), points(settings, 'Jo', 2));
});

test('an older piece without a newer setting gets the default for it', () => {
  const piece = fromCard(CARDS.secret);
  delete piece.letters.swashes;
  delete piece.pen;
  const { settings, notes } = readPiece(piece);
  assert.equal(settings.swash, 'none');
  assert.equal(settings.tempo, defaults().tempo);
  assert.deepEqual(notes, []);
});

test('what cannot be used is left out, with a note', () => {
  const piece = fromCard(CARDS.secret);
  piece.words.lines = ['For', 'Zoë @ #~'];
  piece.letters.hand = 'toString';
  piece.pen.speed = 1e9;
  piece.ink.first = null;
  piece.ink.colourOfMyOwn = 'puce';
  const { text, settings, notes } = readPiece(piece);
  assert.equal(text, 'For / Zoë');
  assert.equal(settings.hand, defaults().hand);
  assert.ok(settings.tempo <= 90);
  assert.equal(settings.ink, defaults().ink);
  assert.equal(notes.length, 4, notes.join(' '));
  assert.match(notes[0], /@ # ~/);
});

test('something that is not a piece is refused, with a reason', () => {
  const piece = fromCard(CARDS.secret);
  for (const [bad, why] of [
    ['not json', /isn’t a Flourish piece/],
    ['null', /isn’t/],
    [{ ...piece, format: 'other' }, /isn’t/],
    [{ format: FORMAT }, /version/],
    [{ ...piece, version: 99 }, /newer/],
    [{ ...piece, words: { lines: [7, '@#'] } }, /no words/],
    [{ ...piece, words: null }, /no words/],
  ])
    assert.throws(() => readPiece(bad), why);
});

const drawer = () => {
  const kept = {};
  return { getItem: (k) => kept[k] ?? null, setItem: (k, v) => (kept[k] = v), kept };
};
test('the shelf keeps pieces, newest first, and changes one in place', () => {
  const s = shelf(drawer()),
    a = s.keep({ name: 'a' }, { saved: '2026-01-01' }),
    b = s.keep({ name: 'b' }, { saved: '2026-01-02' });
  assert.notEqual(a, b);
  assert.deepEqual(s.all().map((o) => o.piece.name), ['b', 'a']); // prettier-ignore
  assert.equal(s.keep({ name: 'a again' }, { id: a, saved: '2026-01-03' }), a);
  assert.deepEqual(s.all().map((o) => o.piece.name), ['a again', 'b']); // prettier-ignore
  const gone = s.get(b);
  s.remove(b);
  assert.equal(s.all().length, 1);
  assert.equal(s.keep(gone.piece, gone), b, 'and one that was removed can come back as it was');
});

test('the shelf copes with storage that is broken, full or switched off', () => {
  const broken = drawer();
  broken.setItem('flourish-pieces-1', '{"half":');
  assert.deepEqual(shelf(broken).all(), []);
  const full = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); } }; // prettier-ignore
  assert.throws(() => shelf(full).keep({ name: 'a' }), /no room/);
  assert.deepEqual(shelf(undefined).all(), []);
});

test('a long piece keeps every letter, however its lines were broken', () => {
  const lines = ['An invitation to', 'the wedding of', 'Elizabeth and', 'Alexander Rose'],
    read = (l) => readPiece({ ...fromCard(CARDS.secret), words: { lines: l, mayBreak: false } });
  assert.equal(read(lines).text, lines.join(' / '));
  assert.deepEqual(read(lines).notes, []);
  assert.match(read([...lines, 'at noon']).notes.join(), /first 60/);
  assert.equal(read(['Merry Christmas']).text, 'Merry Christmas /');
});
