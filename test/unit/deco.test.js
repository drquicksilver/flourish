import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gap, setWord } from '../../src/deco.js';
import { setLines } from '../../src/layout.js';
import { perform } from '../../src/performance.js';
import { defaults, palette } from '../../src/settings.js';
import { CARDS, canWrite, cardOf, clean, initial, merge } from '../../src/state.js';
import { steady } from './helpers.js';

const SMALL = 'abcdefghijklmnopqrstuvwxyz',
  ALL = SMALL + SMALL.toUpperCase();
const deco = (changes) => steady({ hand: 'deco', ...changes });
const span = (strokes, axis) => {
  const v = strokes.flatMap((s) => s.pts.map((q) => q[axis]));
  return [Math.min(...v), Math.max(...v)];
};

test('deco has every letter, in two heights, standing on the line', () => {
  const p = deco();
  for (const ch of ALL) {
    const { strokes, w } = setWord(p, ch),
      [low, high] = span(strokes, 1);
    assert.ok(strokes.flatMap((s) => s.pts.flat()).every(Number.isFinite), ch);
    assert.ok(w > 0.1 * p.xh && w < 1.6 * p.xh, `${ch} is ${w.toFixed(1)} wide`);
    assert.ok(low > -0.12 * p.xh && low < 0.12 * p.xh, `${ch} starts at ${low.toFixed(2)}`);
    const height = ch < 'a' ? p.xh * p.cap * 0.96 : p.xh;
    assert.ok(Math.abs(high - height) < 0.1 * p.xh, `${ch} reaches ${high.toFixed(2)}, not ${height}`);
  }
});

test('letters never collide, and leave room for a drop line', () => {
  const p = deco();
  for (const a of ALL)
    for (const b of SMALL) {
      const { strokes } = setWord(p, a + b),
        [one, two] = [0, 1].map((L) => strokes.filter((s) => s.L === L).flatMap((s) => s.pts));
      const near = Math.min(
        ...one.map((q) => Math.min(...two.map((r) => Math.hypot(q[0] - r[0], q[1] - r[1]) - (q[4] + r[4]) / 2))),
      );
      assert.ok(near > 0.03 * p.xh, `${a}${b}: ${(near / p.xh).toFixed(3)}`);
    }
  assert.ok(gap(p, 'T', 'a') < gap(p, 'H', 'h'), 'open letters tuck together');
});

test('drop lines stay outside every letter, to the right of and below them', () => {
  const p = deco(),
    { strokes } = setLines(p, 'Styles', 3),
    letters = strokes.filter((s) => s.L < 6),
    lines = strokes.filter((s) => s.L >= 6);
  assert.ok(lines.length >= 10);
  for (const s of lines)
    for (const [x, y] of s.pts)
      for (const o of letters)
        for (const q of o.pts.slice(2, -2)) assert.ok(Math.hypot(q[0] - x, q[1] - y) > q[4] / 2 + p.drop * p.xh * 0.8);
  assert.ok(span(lines, 0)[1] > span(letters, 0)[1]);
  assert.equal(setLines(deco({ drop: 0 }), 'Styles', 3).strokes.length, letters.length);
});

test('a stroke in the text starts a new line, in any hand', () => {
  for (const hand of ['italic', 'script', 'deco'])
    for (const aspect of [0.5, 2, 20])
      assert.equal(setLines(steady({ hand }), 'Merry / Christmas / Mary', aspect).rows, 3);
  assert.equal(setLines(deco(), 'one two', 20).rows, 1);
  assert.equal(setLines(deco(), 'one // two /', 20).rows, 2);
  assert.equal(clean(' / The Mysterious / Affair!'), 'The Mysterious / Affair');
  assert.ok(canWrite('Merry / Christmas', 'script'));
});

test('deco changes ink by the line, not by the word', () => {
  const p = deco({ ink2: 'rust', drop: 0 }),
    { strokes } = setLines(p, 'The Mysterious / Affair at / Styles', 2);
  for (const s of strokes) assert.equal(s.slot, s.row % 2);
});

test('the corners mirror each other', () => {
  const p = deco({ ornament: 'deco', drop: 0 }),
    { strokes } = setLines(p, 'Styles', 2),
    [x0, x1] = span(strokes, 0),
    [y0, y1] = span(strokes, 1);
  const extra = strokes.filter((s) => s.L >= 6);
  assert.equal(extra.length % 4, 0);
  const key = ([x, y]) => `${Math.abs(x - (x0 + x1) / 2).toFixed(2)},${Math.abs(y - (y0 + y1) / 2).toFixed(2)}`;
  const seen = {};
  for (const s of extra) seen[key(s.pts[0])] = (seen[key(s.pts[0])] || 0) + 1;
  assert.ok(Object.values(seen).every((n) => n % 4 === 0));
});

test('every card can be written, and is recognised until something is changed', () => {
  for (const [key, { text, set }] of Object.entries(CARDS)) {
    const p = { ...defaults(), ...set };
    assert.ok(canWrite(text, p.hand) && clean(text) === text, key);
    assert.equal(cardOf(text, p), key);
    assert.equal(cardOf(text, { ...p, ink: 'walnut' }), undefined);
    assert.ok(palette(p).length <= 4);
    assert.deepEqual(merge(initial(), { A: p }).A, p); // survives being saved
    const m = perform(p, text, 2);
    assert.ok(m.verts.every(Number.isFinite) && m.dur < 120, `${key} takes ${m.dur.toFixed(0)}s`);
  }
});
