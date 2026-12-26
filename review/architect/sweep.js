// Static audit: fit every packed vertex inside the paper grid and the presentation frame.
import { HANDS } from '../../src/state.js';
import { defaults } from '../../src/settings.js';
import { perform } from '../../src/performance.js';
import { inkGrid } from '../../src/grid.js';
import { frame } from '../../src/camera.js';
import assert from 'node:assert/strict';
const results = { models: 0, grids: 0, limited: 0, outside: 0, minEdge: 1, minDensity: Infinity, maxAreaRatio: 0 };
for (const hand of Object.keys(HANDS)) {
  for (const text of ['M'.repeat(60), Array(30).fill('i').join('/'), "With love from O'Neil", 'Thank you / Alice']) {
    for (const aspect of [0.5, 1.4, 3]) {
      const p = { ...defaults(), join: false, hand, flourish: 0 };
      const m = perform(p, text, aspect);
      results.models++;
      const ext = [m.x1 - m.x0 + 2, m.y1 - m.y0 + 1.6];
      const camera = frame(m, m.dur, 'whole', aspect, 1);
      for (let i = 0; i < m.verts.length; i += 4) {
        const x = m.verts[i],
          y = m.verts[i + 1];
        const margin = 0.5 - 0.9 * camera.scale * Math.max(Math.abs(x - camera.x) / aspect, Math.abs(y - camera.y));
        results.minEdge = Math.min(results.minEdge, margin);
        if (!(x >= m.x0 - 1 && x <= m.x1 + 1 && y >= m.y0 - 0.8 && y <= m.y1 + 0.8)) results.outside++;
      }
      for (const budget of [80000, 320000, 1000000, 2000000, 3000000]) {
        for (const limit of [1024, 2048, 4096]) {
          const { W, H, dens } = inkGrid(ext, p.bleed, budget, limit);
          assert.ok(W > 0 && H > 0 && Math.max(W, H) <= limit);
          assert.ok(Math.abs(W - dens * ext[0]) <= 0.5 && Math.abs(H - dens * ext[1]) <= 0.5);
          results.grids++;
          if (Math.max(W, H) === limit) results.limited++;
          results.minDensity = Math.min(results.minDensity, dens);
          results.maxAreaRatio = Math.max(results.maxAreaRatio, (W * H) / budget);
        }
      }
    }
  }
}
console.log(JSON.stringify(results, null, 2));
assert.equal(results.outside, 0);
assert.ok(results.minEdge > 0);
