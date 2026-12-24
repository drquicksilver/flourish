import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setLines } from '../../src/layout.js';
import { ORNAMENTS } from '../../src/ornament.js';
import { perform } from '../../src/performance.js';
import { INKS, palette } from '../../src/settings.js';
import { CHRISTMAS, initial, merge } from '../../src/state.js';
import { steady } from './helpers.js';

const card = (changes) => steady({ hand: 'script', flourish: 0.8, ornament: 'holly', ...changes });

test('without ornaments nothing is added', () => {
  const plain = setLines(card({ ornament: 'none' }), CHRISTMAS, 2),
    full = setLines(card(), CHRISTMAS, 2);
  assert.equal(plain.ornaments.length, 0);
  assert.ok(full.ornaments.length >= 6);
  // the lettering itself is not disturbed
  plain.strokes.forEach((s, i) => assert.deepEqual(s.pts, full.strokes[i].pts));
});

test('ornaments keep clear of the letters and of each other', () => {
  for (const [text, changes] of [
    [CHRISTMAS, {}],
    [CHRISTMAS, { arrange: 7 }],
    ['The quick fox', { hand: 'italic', ornament: 'gold' }],
  ]) {
    const p = card(changes),
      { strokes, ornaments } = setLines(p, text, 2);
    const extra = strokes.filter((s) => s.L >= text.replaceAll(' ', '').length),
      letters = strokes.filter((s) => !extra.includes(s)).flatMap((s) => s.pts);
    assert.ok(ornaments.length && extra.length);
    for (const s of extra)
      for (const [x, y] of s.pts)
        for (const [a, b] of letters)
          assert.ok(Math.hypot(a - x, b - y) > 0.1 * p.xh, `${text}: something touches a letter`);
    for (const [i, a] of ornaments.entries())
      for (const b of ornaments.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 0.4 * p.xh);
  }
});

test('neither side is left bare', () => {
  for (let arrange = 1; arrange <= 8; arrange++) {
    const { ornaments, strokes } = setLines(card({ arrange }), CHRISTMAS, 2);
    const x = strokes.flatMap((s) => s.pts.map((q) => q[0])),
      middle = (Math.min(...x) + Math.max(...x)) / 2;
    const right = ornaments.filter((o) => o.x > middle).length;
    assert.ok(
      right >= 3 && ornaments.length - right >= 3,
      `no. ${arrange}: ${right} of ${ornaments.length} on the right`,
    );
  }
});

test('ornaments come after the writing, one ink at a time', () => {
  const p = card({ ink: 'green', ink2: 'crimson' }),
    m = perform(p, CHRISTMAS, 2),
    runs = [...m.slots].filter((v, i, all) => v !== all[i - 1]).map((i) => palette(p)[i]);
  assert.deepEqual(runs, ['green', 'crimson', 'gold', 'green', 'crimson']);
  assert.ok(m.verts.every(Number.isFinite));
});

test('a sheet never needs more than four inks', () => {
  for (const ink of Object.keys(INKS))
    for (const ink2 of ['none', ...Object.keys(INKS)])
      for (const ornament of Object.keys(ORNAMENTS)) {
        const p = card({ ink, ink2, ornament });
        assert.ok(palette(p).length <= 4);
        if (ornament === 'holly' && ink === 'black')
          for (const s of setLines(p, 'Merry', 2).strokes) assert.ok(s.slot >= 0 && s.slot < palette(p).length);
      }
});

test('a saved choice of ornament is only kept if it exists', () => {
  assert.equal(merge(initial(), { A: { ornament: 'holly' } }).A.ornament, 'holly');
  assert.equal(merge(initial(), { A: { ornament: 'valueOf' } }).A.ornament, 'none');
});

test('berries never sit on the green of their leaves', () => {
  const p = card({ ink: 'black' }),
    keys = palette(p),
    { strokes } = setLines(p, CHRISTMAS, 2);
  const of = (ink) => strokes.filter((s) => s.slot === keys.indexOf(ink)).flatMap((s) => s.pts);
  for (const [x, y, , , w] of of('crimson'))
    for (const [a, b, , , v] of of('green')) assert.ok(Math.hypot(a - x, b - y) > (w + v) / 2 - 0.05);
});
