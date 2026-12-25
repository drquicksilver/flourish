import assert from 'node:assert/strict';
import { test } from 'node:test';
import { panelsFor } from '../../src/ornament.js';
import { crossings, weave } from '../../src/knot.js';
import { design, draw, flipDiagonal, flipX, flipY, rectangle, sides, trace } from '../../src/plait.js';

const SHAPES = {
  panel: [rectangle(7, 3), [flipX(7), flipY(3)]],
  tall: [rectangle(5, 6), [flipX(5), flipY(6)]],
  corner: [[...rectangle(7, 3), ...rectangle(3, 4, 0, 3)], [flipDiagonal]],
  band: [rectangle(14, 11).filter(([c, r]) => c < 2 || r < 2 || c > 11 || r > 8), [flipX(14), flipY(11)]],
};
const crossed = (loops) => loops.flat().filter((o) => o.type === '+').length / 2;
const common = (a, b) => (b ? common(b, a % b) : a);

test('an unbroken plait has as many loops as the common divisor of its sides', () => {
  for (const [w, h] of [
    [4, 3],
    [6, 3],
    [8, 4],
    [5, 5],
  ])
    // prettier-ignore
    assert.equal(trace(rectangle(w, h)).length, common(w, h), `${w} by ${h}`);
});

test('strands fill the whole of any shape: each passes through every square, twice each way', () => {
  for (const [name, [region, mirrors]] of Object.entries(SHAPES))
    for (const seed of [1, 2, 3]) {
      const { loops, breaks } = design(region, { mirrors, seed });
      assert.equal(loops.flat().length, region.length * 4, name);
      assert.equal(crossed(loops), sides(region).inside.length - breaks.size, name);
    }
});

test('drawn designs keep every crossing, and go over and under all the way round', () => {
  for (const [name, [region, mirrors]] of Object.entries(SHAPES))
    for (let seed = 1; seed <= 8; seed++) {
      const { loops } = design(region, { mirrors, seed }),
        paths = draw(loops);
      assert.equal(crossings(paths).length, crossed(loops), `${name} ${seed}`);
      for (const list of weave(paths))
        list.forEach((q, i) => assert.notEqual(q.over, list[(i + 1) % list.length].over, `${name} ${seed}`));
    }
});

test('designs are symmetrical, and hold together', () => {
  for (const [name, [region, mirrors]] of Object.entries(SHAPES))
    for (let seed = 1; seed <= 8; seed++) {
      const { breaks, score } = design(region, { mirrors, seed });
      assert.ok(score > -9, `${name} ${seed}: nothing suitable was found`);
      for (const [k, type] of breaks)
        for (const { move, swap } of mirrors) {
          const other = breaks.get(move(k.split(',').map(Number)).join());
          assert.equal(other, swap ? (type === '-' ? '|' : '-') : type, `${name} ${seed} at ${k}`);
        }
    }
});

test('each arrangement brings different knots', () => {
  for (const style of ['panels', 'corners', 'roundels'])
    for (const place of ['top', 'foot']) {
      const seen = new Set(Array.from({ length: 12 }, (_, i) => JSON.stringify(panelsFor(style, i + 1)[place])));
      assert.ok(seen.size >= 7, `${style}, ${place}: only ${seen.size} different designs in 12`);
    }
});
