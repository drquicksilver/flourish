import assert from 'node:assert/strict';
import { test } from 'node:test';
import { frame } from '../../src/camera.js';
import { penAt, perform } from '../../src/performance.js';
import { FOX } from '../../src/state.js';
import { steady } from './helpers.js';

const W = 390,
  H = 250;
const m = perform(steady(), FOX, W / H);

test('the whole sheet fits', () => {
  const { x, y, scale } = frame(m, 0, 'whole', W, H);
  assert.ok(x - W / scale / 2 <= m.x0 + 1e-6 && x + W / scale / 2 >= m.x1 - 1e-6);
  assert.ok(y - H / scale / 2 <= m.y0 + 1e-6 && y + H / scale / 2 >= m.y1 - 1e-6);
});

for (const mode of ['follow', 'macro'])
  test(`${mode} keeps the nib in view while it writes`, () => {
    for (let t = 0; t < m.dur; t += 0.05) {
      const [px, py, , , speed] = penAt(m, t),
        { x, y, scale } = frame(m, t, mode, W, H);
      if (!(speed > 0)) continue; // off dipping, or crossing to a new line
      assert.ok(Math.abs(px - x) * scale <= W / 2, `off the side at ${t.toFixed(2)}s`);
      assert.ok(Math.abs(py - y) * scale <= H / 2, `off the top or bottom at ${t.toFixed(2)}s`);
    }
  });

test('following ends on the whole sheet', () => {
  const whole = frame(m, 0, 'whole', W, H);
  for (const mode of ['follow', 'macro']) {
    const last = frame(m, m.dur + 5, mode, W, H);
    for (const key of ['x', 'y', 'scale']) assert.ok(Math.abs(last[key] - whole[key]) < 1e-6, `${mode} ${key}`);
  }
});
