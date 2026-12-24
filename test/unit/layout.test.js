import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contexts, setLines, setWord, wordGap } from '../../src/layout.js';
import { FOX } from '../../src/state.js';
import { steady } from './helpers.js';

const bars = (text, changes) => setWord(steady(changes), text).strokes.filter((s) => s.bar);

test('neighbouring crossbars become one stroke through all the letters', () => {
  for (const pair of ['tt', 'ff', 'ft', 'tf']) assert.equal(bars(pair).length, 1, pair);
  assert.equal(bars('tat').length, 2);
  assert.equal(bars('fft').length, 1);
  const width = ([s]) => s.pts.at(-1)[0] - s.pts[0][0];
  assert.ok(width(bars('tt')) > width(bars('t')) + 1);
});

test('letters are told about their neighbours', () => {
  const flags = (text, key, join) =>
    contexts(text, join)
      .map((c) => +c[key])
      .join('');
  assert.equal(flags('fly', 'tuck'), '100');
  assert.equal(flags('foe', 'tuck'), '000');
  assert.equal(flags('fjord', 'short'), '01000');
  assert.equal(flags('minim', 'join', true), '11110');
  assert.equal(flags('minim', 'join', false), '00000');
  assert.equal(flags('hoop', 'join', true), '0000');
});

test('joining letters takes fewer strokes', () => {
  assert.ok(setWord(steady({ join: true }), 'minimum').strokes.length < setWord(steady(), 'minimum').strokes.length);
});

test('dots wait until the word is finished', () => {
  const { strokes } = setWord(steady(), 'minim');
  assert.deepEqual(
    strokes.slice(-2).map((s) => s.L),
    [1, 3],
  );
});

test('every letter is set once, in order, whatever the shape of the sheet', () => {
  const letters = FOX.replaceAll(' ', '').length;
  for (const aspect of [0.5, 1, 2, 4, 40]) {
    const { strokes } = setLines(steady(), FOX, aspect);
    const seen = [...new Set(strokes.map((s) => s.L))].sort((a, b) => a - b);
    assert.deepEqual(
      seen,
      Array.from({ length: letters }, (_, i) => i),
    );
  }
});

test('narrow sheets get more lines than wide ones', () => {
  const rows = (aspect) => setLines(steady(), FOX, aspect).rows;
  assert.equal(rows(40), 1);
  assert.ok(rows(0.6) > rows(2));
  assert.equal(setLines(steady(), 'minimum', 0.2).rows, 1);
});

test('strokes stay inside the height reported for their line', () => {
  const { strokes, lo, hi } = setLines(steady(), 'The jolly fox', 3);
  for (const s of strokes) assert.ok(s.lo >= lo && s.hi <= hi);
});

test('the space between words is wider than between letters, and closes up after an open letter', () => {
  const p = steady();
  const between = (a, b) => setWord(p, a + b).w - setWord(p, a).w - setWord(p, b).w;
  assert.ok(wordGap(p, 'n', 'n') > between('n', 'n') * 1.5);
  assert.ok(wordGap(p, 'for', 'a') < wordGap(p, 'fon', 'a') - 0.3);
  assert.ok(wordGap(p, 'n', 'n') < wordGap(steady({ space: 1.3 }), 'n', 'n'));
});

test('a single letter can be set, however narrow', () => {
  for (const text of ['i', 'I', 'l', 'J']) assert.equal(setLines(steady(), text, 2).rows, 1);
});
