import assert from 'node:assert/strict';
import test from 'node:test';
import { inkGrid } from '../../src/grid.js';
import { perform } from '../../src/performance.js';
import { initial } from '../../src/state.js';

test('ink density fits both axes of long unjoined messages and tall explicit breaks', () => {
  const p = { ...initial(false).A, join: false, flourish: 0 };
  for (const text of ['MerryChristmasToYou', 'M'.repeat(60), Array(30).fill('i').join('/')]) {
    const m = perform(p, text, 3);
    const ext = [m.x1 - m.x0 + 2, m.y1 - m.y0 + 1.6];
    for (const limit of [2048, 4096]) {
      const { W, H, dens } = inkGrid(ext, p.bleed, 3e6, limit);
      assert.equal(Math.max(W, H), limit);
      for (const [i, n] of [W, H].entries()) {
        assert.ok(n >= 1 && n <= limit);
        assert.ok(Math.abs(ext[i] * dens - n) <= 0.5);
      }
    }
  }
});
test('ordinary sheets retain the original bleed and area limits', () => {
  assert.deepEqual(inkGrid([10, 20], 0.5, 2e6, 4096), { W: 480, H: 960, dens: 48 });
  assert.deepEqual(inkGrid([100, 50], 0, 2e6, 4096), { W: 2000, H: 1000, dens: 20 });
});
