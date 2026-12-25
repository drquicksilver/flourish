import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setLines } from '../../src/layout.js';
import { canWrite, clean } from '../../src/state.js';
import { UNCIAL_LETTERS, setWord } from '../../src/uncial.js';
import { steady } from './helpers.js';

const uncial = (changes) => steady({ hand: 'uncial', xh: 4.5, ...changes });
const heights = (ch) => {
  const y = setWord(uncial(), ch).strokes.flatMap((s) => s.pts.map((q) => q[1]));
  return [Math.min(...y), Math.max(...y)];
};

test('uncial has every letter in both sizes, and an apostrophe', () => {
  assert.equal(UNCIAL_LETTERS.length, 53);
  for (const ch of UNCIAL_LETTERS) {
    const { strokes, w } = setWord(uncial(), ch);
    assert.ok(w > 0 && strokes.flatMap((s) => s.pts.flat()).every(Number.isFinite), ch);
    for (const s of strokes)
      for (let i = 1; i < s.pts.length; i++)
        assert.ok(Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]) < 0.6, `a gap in ${ch}`);
  }
  for (const ch of 'aceimnorstuvwxz')
    assert.ok(Math.abs(heights(ch)[0] - heights('o')[0]) < 0.3, `${ch} sits on the line`);
  for (const ch of 'bdhkl') assert.ok(heights(ch)[1] > heights('o')[1] + 1.2, `${ch} is tall`);
  for (const ch of 'fgjpqy') assert.ok(heights(ch)[0] < -1, `${ch} hangs below the line`);
  assert.ok(heights('T')[1] > heights('t')[1] + 1);
});

test('letters follow one another without running into each other', () => {
  const p = uncial();
  for (const a of 'abcdehilmnoprstuTW')
    for (const b of 'aeinorsthu') {
      const { strokes } = setWord(p, a + b),
        [one, two] = [0, 1].map((L) => strokes.filter((s) => s.L === L).flatMap((s) => s.pts));
      const near = Math.min(...one.map((q) => Math.min(...two.map((r) => Math.hypot(q[0] - r[0], q[1] - r[1])))));
      assert.ok(near > 0.35, `${a}${b}: ${near.toFixed(2)}`);
    }
});

test('the second ink is for capitals', () => {
  const { strokes } = setLines(uncial({ ink2: 'storm' }), "The / Winter's", 2);
  for (const s of strokes) assert.equal(s.slot, "TheWinter's"[s.L] <= 'Z' && "TheWinter's"[s.L] >= 'A' ? 1 : 0);
});

test('every hand can write an apostrophe, straight or curly', () => {
  assert.equal(clean('Winter’s'), "Winter's");
  for (const hand of ['italic', 'script', 'deco', 'uncial', 'black']) {
    assert.ok(canWrite("Mary's", hand));
    const p = steady({ hand }),
      { strokes } = setLines(p, "Mary's cat's".replace('cat', hand === 'script' ? 'emma' : 'cat'), 3);
    const mark = strokes.filter((s) => s.L === 4).flatMap((s) => s.pts.map((q) => q[1]));
    assert.ok(mark.every(Number.isFinite) && Math.min(...mark) > 0.6 * p.xh, `${hand}: it hangs above the line`);
  }
});

test('the knotted frame makes way for the words, whatever their shape', () => {
  for (const knots of ['panels', 'corners', 'roundels', 'border', 'simple'])
    for (const text of ['Winter', "The / Winter's / Tale", 'The quick / brown dog', 'A / B / C / D']) {
      const p = uncial({ ornament: 'knots', ink2: 'storm', knots }),
        { strokes, ornaments } = setLines(p, text, 2),
        letters = text.replace(/[ /]/g, '').length;
      const words = strokes.filter((s) => s.L < letters).flatMap((s) => s.pts),
        frame = strokes.filter((s) => s.L >= letters);
      for (const s of frame)
        for (const [x, y] of s.pts)
          for (const [a, b] of words)
            assert.ok(Math.hypot(a - x, b - y) > 0.18 * p.xh, `${knots}, ${text}: something touches a word`);
      for (const [i, a] of ornaments.entries())
        for (const b of ornaments.slice(i + 1))
          assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 1.5 * p.xh, `${text}: ${a.name} on ${b.name}`);
    }
});
