import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALPHABET, scribe } from '../../src/letters.js';
import { EXTREMES, steady } from './helpers.js';

const draw = (ch, p = steady(), context) => {
  const pen = scribe(p),
    width = pen.write(ch, context);
  pen.finish();
  return { strokes: pen.strokes, width };
};
const points = (strokes) => strokes.flatMap((s) => s.pts);
const range = (values) => [Math.min(...values), Math.max(...values)];

for (const [name, changes] of Object.entries(EXTREMES))
  test(`every letter is well formed: ${name}`, () => {
    const p = steady(changes);
    for (const ch of ALPHABET) {
      const { strokes, width } = draw(ch, p);
      assert.ok(strokes.length > 0, `${ch} has no strokes`);
      assert.ok(Number.isFinite(width) && width >= 0, `${ch} has width ${width}`);
      for (const s of strokes) assert.ok(s.pts.length > 1, `${ch} has an empty stroke`);
      assert.ok(points(strokes).flat().every(Number.isFinite), `${ch} has a bad coordinate`);
    }
  });

test('letters keep to their lines', () => {
  const p = steady(),
    x = p.xh,
    cap = p.xh * p.cap,
    up = p.xh * (1 + p.asc),
    down = -p.xh * p.asc;
  const reach = (ch) => range(points(draw(ch, p).strokes).map(([, y]) => y));
  for (const ch of 'aceimnorsuvwxz') {
    const [lo, hi] = reach(ch);
    assert.ok(lo >= -0.2 && lo < 1, `${ch} sits at ${lo}`);
    assert.ok(hi > x - 1 && hi <= (ch === 'i' ? x + 2 : x + 0.2), `${ch} rises to ${hi}`);
  }
  for (const ch of 'bdfhkl') assert.ok(Math.abs(reach(ch)[1] - up) < 0.7, `${ch} should reach the ascender line`);
  for (const ch of 'fgjpqy') assert.ok(Math.abs(reach(ch)[0] - down) < 0.7, `${ch} should reach the descender line`);
  for (const ch of ALPHABET.slice(26)) assert.ok(Math.abs(reach(ch)[1] - cap) < 0.6, `${ch} should be cap height`);
});

test('dots are written last', () => {
  const { strokes } = draw('i');
  assert.equal(strokes.length, 2);
  assert.ok(strokes[1].pts[0][1] > steady().xh);
});

test('an f can shorten its hook and its tail', () => {
  const xs = (context) => range(points(draw('f', steady(), context).strokes.slice(0, 1)).map(([x]) => x));
  const [left, right] = xs(),
    [shortLeft] = xs({ short: true }),
    [, tuckedRight] = xs({ tuck: true });
  assert.ok(shortLeft > left + 0.5);
  assert.ok(tuckedRight < right - 0.5);
});

test('crossbars and slabs are written with a flatter nib', () => {
  assert.ok(draw('E').strokes.filter((s) => s.turn < 0).length >= 3);
  assert.ok(draw('n').strokes.every((s) => !s.turn));
});

test('a letter with no form is refused, including names every object has', () => {
  for (const ch of ['é', '1', 'toString', 'constructor']) assert.throws(() => draw(ch), RangeError);
});
