import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BLACK_LETTERS, setWord } from '../../src/black.js';
import { setLines } from '../../src/layout.js';
import { perform } from '../../src/performance.js';
import { palette } from '../../src/settings.js';
import { CARDS } from '../../src/state.js';
import { steady } from './helpers.js';

const black = (changes) => steady({ hand: 'black', xh: 4.6, ...changes });
const heights = (ch) => {
  const y = setWord(black(), ch).strokes.flatMap((s) => s.pts.map((q) => q[1]));
  return [Math.min(...y), Math.max(...y)];
};

test('blackletter has every letter in both sizes, and an apostrophe', () => {
  assert.equal(new Set(BLACK_LETTERS).size, 52);
  for (const ch of BLACK_LETTERS + "'") {
    const { strokes, w } = setWord(black(), ch);
    assert.ok(w > 0 && strokes.flatMap((s) => s.pts.flat()).every(Number.isFinite), ch);
    for (const s of strokes)
      for (let i = 1; i < s.pts.length; i++)
        assert.ok(Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]) < 0.7, `a gap in ${ch}`);
  }
  for (const ch of 'abcdeiklmnorstuvwxz')
    assert.ok(Math.abs(heights(ch)[0] - heights('n')[0]) < 0.6, `${ch} sits on the line`);
  for (const ch of 'bdfhkl') assert.ok(heights(ch)[1] > heights('n')[1] + 1, `${ch} is tall`);
  for (const ch of 'gjpqy') assert.ok(heights(ch)[0] < -0.5, `${ch} hangs below the line`);
  for (const ch of 'ABCEOPS') assert.ok(heights(ch)[1] > heights('n')[1] + 1, `${ch} stands tall`);
});

test('its stems are evenly spaced: the picket fence of textura', () => {
  const { strokes } = setWord(black(), 'minim');
  // where the pen comes straight down
  const stems = strokes
    .flatMap((s) => s.pts.slice(1).map((q, i) => [q, s.pts[i]]))
    .filter(([a, b]) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - 2.3) < 0.06)
    .map(([a]) => a[0])
    .sort((a, b) => a - b)
    .filter((x, i, all) => !i || x - all[i - 1] > 0.3);
  assert.equal(stems.length, 10);
  const gaps = stems.slice(1).map((x, i) => x - stems[i]);
  assert.ok(Math.max(...gaps) / Math.min(...gaps) < 1.3, gaps.map((g) => g.toFixed(2)).join(' '));
});

test('a second ink is dropped into the first, without another trip to the inkwell', () => {
  const plain = perform(black(), 'minim', 2),
    two = perform(black({ ink2: 'claret' }), 'minim', 2);
  assert.deepEqual([...new Set(plain.slots)], [0]);
  const share = two.slots.reduce((a, b) => a + b, 0) / two.slots.length;
  assert.ok(share > 0.03 && share < 0.4, `${(share * 100).toFixed(0)}% is in the second ink`);
  assert.ok(Math.abs(two.dur - plain.dur) < 0.01);
});

test('filigree keeps clear of the words and is on both sides of them', () => {
  for (const [text, hand] of [
    [CARDS.poe.text, 'black'],
    ['Merry / Christmas', 'script'],
    ['Raven', 'black'],
  ])
    for (const arrange of [1, 2, 3]) {
      const p = black({ hand, ornament: 'filigree', arrange }),
        { strokes, ornaments } = setLines(p, text, 2),
        n = text.replace(/[ /]/g, '').length,
        words = strokes.filter((s) => s.L < n).flatMap((s) => s.pts);
      for (const s of strokes.filter((s) => s.L >= n)) {
        assert.ok(s.slot >= 0 && s.slot < palette(p).length);
        for (const [x, y] of s.pts)
          for (const [a, b] of words) assert.ok(Math.hypot(a - x, b - y) > 0.15 * p.xh, `${text} ${arrange}`);
      }
      const x = words.map((q) => q[0]),
        middle = (Math.min(...x) + Math.max(...x)) / 2;
      assert.ok(ornaments.some((o) => o.x < middle) && ornaments.some((o) => o.x > middle));
    }
});
