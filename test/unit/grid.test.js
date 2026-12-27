import assert from 'node:assert/strict';
import test from 'node:test';
import { FURTHEST, inkGrid, stepOf, dryingTime } from '../../src/grid.js';
import { PAPERS, PLAIN, paperOf } from '../../src/settings.js';
import { perform } from '../../src/performance.js';
import { initial } from '../../src/state.js';

test('ink density fits both axes of long unjoined messages and tall explicit breaks', () => {
  const p = { ...initial(false).A, join: false, flourish: 0 };
  for (const text of ['MerryChristmasToYou', 'M'.repeat(60), Array(30).fill('i').join('/')]) {
    const m = perform(p, text, 3);
    const ext = [m.x1 - m.x0 + 2, m.y1 - m.y0 + 1.6];
    for (const limit of [2048, 4096]) {
      const { W, H, dens } = inkGrid(ext, p.bleed, 3e6, limit);
      // as sharp as the device allows, unless the whole sheet would be too much to simulate
      assert.ok(Math.max(W, H) === limit || Math.abs(W * H - 3e6) < 0.01 * 3e6, `${W} by ${H}`);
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

test('the ink never goes down more than a short way at a time, however fast the pen is', () => {
  for (const speed of [2, 10, 45, 90]) {
    const times = Array.from({ length: 2000 }, (_, i) => 0.5 + (i * 0.05) / speed);
    let now = 0,
      steps = 0;
    while (3 - now > 0.002 && steps < 1e4) {
      const dt = stepOf(times, now, 3, 0.05);
      assert.ok(dt > 0 && dt <= 1 / 30 + 1e-9);
      const laid = times.filter((t) => t > now && t <= now + dt).length;
      assert.ok(laid * 0.05 <= FURTHEST + 0.051, `${laid} pieces at ${speed}`);
      now += dt;
      steps++;
    }
    assert.ok(steps < 95 + (2.5 * speed) / (FURTHEST - 0.05), `${steps} steps at ${speed}`);
  }
});

test('a pen with five nibs takes no more steps than a pen with one', () => {
  const count = (times) => {
    let now = 0,
      steps = 0;
    while (2 - now > 0.002) {
      now += stepOf(times, now, 2, 0.05);
      steps++;
    }
    return steps;
  };
  const one = Array.from({ length: 900 }, (_, i) => 0.1 + i / 600);
  assert.equal(count(one.flatMap((t) => [t, t, t, t, t])), count(one));
});

test('fine lines drawn at speed are inked in longer steps, and others are not', () => {
  const times = Array.from({ length: 200 }, (_, i) => i * 0.0005),
    count = (quick) => {
      let t = 0,
        n = 0;
      for (; t < 0.0995; n++) t += stepOf(times, t, 0.1, 0.05, quick);
      return n;
    };
  assert.ok(count(times.map(() => 1)) * 3 < count(), `${count(times.map(() => 1))} and ${count()}`);
});

test('ink that is wetter, slower or on paper that drinks less takes longer to dry', () => {
  const p = { wet: 1, dry: 4, soak: 0.25 },
    time = (more, paper = PLAIN) => dryingTime({ ...p, ...more }, paper);
  assert.ok(time({ wet: 2 }) > time({}) + 2);
  assert.ok(time({ dry: 12 }) > time({}) * 2);
  assert.ok(time({ soak: 0 }) >= time({}));
  assert.ok(time({}, paperOf('xuan')) > time({}));
  for (const [key, { feel }] of Object.entries(PAPERS))
    for (const wet of [0.4, 2])
      for (const dry of [1, 12]) assert.ok(dryingTime({ wet, dry, ...feel }, paperOf(key)) < 60, key);
});
