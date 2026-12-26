import assert from 'node:assert/strict';
import test from 'node:test';
import { schedule, advanceTo } from './policy.js';
import { finish } from './final.js';
test('round up to a tick and retain the full hold', () => {
  assert.deepEqual(schedule({ dur: 2.501 }, { dry: 12 }), { end: 76, stop: 346 });
  assert.deepEqual(schedule({ dur: 1 }, { dry: 4 }), { end: 30, stop: 273 });
  assert.throws(() => schedule({ dur: 401 }, { dry: 1 }));
});
test('split batches cannot change the integration endpoint', () => {
  for (const batch of [1, 7, 17, 24]) {
    const s = {
      canSim: true,
      g: { isContextLost: () => false },
      simT: 0,
      advance(t, n) {
        while (t - this.simT >= 0.002 && n-- > 0) this.simT += Math.min(1 / 30, t - this.simT);
        return t - this.simT;
      },
    };
    for (let i = 0; i < 347 && !advanceTo(s, 347, batch); i++) {}
    assert.ok(Math.abs(s.simT - 347 / 30) < 1e-9);
    assert.throws(() => advanceTo(s, 120));
  }
});
test('reject unsuitable output and cancelled requests before allocating', async () => {
  const m = { dur: 2 },
    p = { dry: 12 };
  for (const opts of [{ width: 4100 }, { height: 0 }, { width: 3500, height: 3500 }, { budget: 3000001 }, { batch: 0 }])
    await assert.rejects(finish(m, p, opts), /limits/);
  await assert.rejects(finish(m, p, { signal: AbortSignal.abort() }), { name: 'AbortError' });
});
