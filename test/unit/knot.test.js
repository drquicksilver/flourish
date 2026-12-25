import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KNOTS as STYLES, panelsFor } from '../../src/ornament.js';
import { crossings, interlace, ring, triquetra, twist, weave } from '../../src/knot.js';

const KNOTS = {
  'trefoil shape': [triquetra(1)],
  'with a ring': [triquetra(1), ring(0, 0, 0.88)],
  'three rings': [ring(0, 0, 1), ring(1, 0, 1), ring(0.5, 0.9, 1)],
  'twist and ring': [twist(2, 0.6, 4), ring(1, 0, 0.42)],
};

test('crossings are found where loops really meet', () => {
  assert.equal(crossings(KNOTS['trefoil shape']).length, 3);
  assert.equal(crossings([ring(0, 0, 1), ring(1, 0, 1)]).length, 2);
  assert.equal(crossings([ring(0, 0, 1), ring(5, 0, 1)]).length, 0);
  assert.equal(crossings(KNOTS['three rings']).length, 6);
});

test('every strand goes over and under in turn, all the way round', () => {
  for (const [name, paths] of Object.entries(KNOTS)) {
    const passes = weave(paths);
    for (const list of passes)
      list.forEach((q, i) => assert.notEqual(q.over, list[(i + 1) % list.length].over, `${name}: pass ${i}`));
    // at each crossing exactly one strand is on top
    const over = passes.flat().filter((q) => q.over).length;
    assert.equal(over, crossings(paths).length, name);
    assert.equal(passes.flat().length, over * 2, name);
  }
});

test('a strand is cut only where it goes under, and clears the one above', () => {
  const paths = KNOTS['with a ring'],
    [width, gap] = [0.12, 0.04],
    pieces = interlace(paths, width, gap);
  assert.equal(pieces.length, crossings(paths).length);
  for (const a of pieces)
    for (const end of [a.pts[0], a.pts.at(-1)])
      for (const b of pieces) {
        if (b === a) continue;
        const near = Math.min(...b.pts.map(([x, y]) => Math.hypot(x - end[0], y - end[1])));
        assert.ok(near > width / 2, `an end touches another strand: ${near.toFixed(3)}`);
      }
});

test('a loop on its own is left whole', () => {
  const [only, ...rest] = interlace([ring(0, 0, 1)], 0.1, 0.03);
  assert.equal(rest.length, 0);
  assert.deepEqual(only.pts[0], only.pts.at(-1));
});

test('in every panel we use, strands never touch except where one crosses another', () => {
  for (const style of Object.keys(STYLES).filter((k) => k !== 'border'))
    for (const seed of [1, 2, 7]) {
      const { width, gap, ...panels } = panelsFor(style, seed);
      for (const [name, loops] of Object.entries(panels)) {
        const paths = loops.map(([, loop]) => loop),
          pieces = interlace(paths, width, gap),
          met = crossings(paths).map(({ at }) => paths[at[0].path][Math.floor(at[0].i)]);
        pieces.forEach((a, i) =>
          pieces.slice(i + 1).forEach((b) => {
            for (const [x, y] of a.pts)
              for (const [u, v] of b.pts)
                if (Math.hypot(x - u, y - v) < width * 0.95)
                  assert.ok(
                    met.some(([c, d]) => Math.hypot(c - x, d - y) < width * 1.6),
                    `${style} ${seed} ${name}: strands touch at ${x.toFixed(2)}, ${y.toFixed(2)}`,
                  );
          }),
        );
      }
    }
});
