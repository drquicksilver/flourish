import assert from 'node:assert/strict';
import { test } from 'node:test';
import { convexHull, countUpTo, nibAngle, nibCorners, wander } from '../../src/geometry.js';

const area = (P) => P.reduce((a, [x, y], i) => a + x * P[(i + 1) % P.length][1] - y * P[(i + 1) % P.length][0], 0) / 2;

test('a hull keeps the corners, drops inner points and runs anticlockwise', () => {
  const hull = convexHull([
    [0, 0],
    [1, 1],
    [2, 0],
    [2, 2],
    [0, 2],
    [1, 0],
  ]);
  assert.equal(hull.length, 4);
  assert.equal(area(hull), 4);
});

test('a nib swept along its own edge leaves a hairline, and across it a full stroke', () => {
  const swept = (dx, dy) => {
    const nib = nibCorners(Math.PI / 4);
    return area(convexHull([...nib, ...nib.map(([x, y]) => [x + dx, y + dy])])) - area(convexHull([...nib]));
  };
  assert.ok(swept(Math.SQRT1_2, Math.SQRT1_2) < 0.1);
  assert.ok(Math.abs(swept(Math.SQRT1_2, -Math.SQRT1_2) - 1) < 1e-9);
});

test('the nib never turns quite flat', () => {
  assert.equal(nibAngle({ angle: 15 }, -30), nibAngle({ angle: 8 }));
});

test('countUpTo finds the place in a sorted list', () => {
  const list = [1, 2, 2, 5];
  assert.deepEqual(
    [0, 1, 2, 4, 9].map((t) => countUpTo(4, (i) => list[i], t)),
    [0, 1, 3, 3, 4],
  );
});

test('drift is repeatable, bounded and related between neighbours', () => {
  let near = 0,
    far = 0;
  for (let i = 0; i < 400; i++) {
    assert.equal(wander(i, 1), wander(i, 1));
    assert.ok(Math.abs(wander(i, 1)) <= 1);
    near += wander(i, 1) * wander(i + 1, 1);
    far += wander(i, 1) * wander(i + 7, 1);
  }
  assert.ok(near / 400 > 0.05, 'neighbours should drift together');
  assert.ok(Math.abs(far / 400) < 0.05, 'distant letters should not');
});
