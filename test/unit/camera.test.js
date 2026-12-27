import assert from 'node:assert/strict';
import { test } from 'node:test';
import { frame } from '../../src/camera.js';
import { penAt, perform } from '../../src/performance.js';
import { CARDS } from '../../src/cards.js';
import { defaults } from '../../src/settings.js';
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

const card = (key) => perform({ ...defaults(), ...CARDS[key].set }, CARDS[key].text, W / H);

for (const key of ['styles', 'rosa', 'museum', 'turca'])
  for (const mode of ['follow', 'macro'])
    test(`${mode} moves gently and keeps the nib in view through ${key}`, () => {
      const m = card(key),
        dt = 1 / 30;
      let before, speed;
      for (let t = 0; t < m.dur + 4; t += dt) {
        const now = frame(m, t, mode, W, H),
          [px, py, , , writing] = penAt(m, Math.min(t, m.dur));
        if (writing > 0) {
          assert.ok(Math.abs(px - now.x) * now.scale <= W / 2, `off the side at ${t.toFixed(2)}s`);
          assert.ok(Math.abs(py - now.y) * now.scale <= H / 2, `off the top or bottom at ${t.toFixed(2)}s`);
        }
        if (before) {
          // in widths of the sheet a second
          const v = ['x', 'y'].map((k) => ((now[k] - before[k]) * now.scale) / W / dt);
          if (speed) {
            const change = Math.hypot(v[0] - speed[0], v[1] - speed[1]) / dt;
            assert.ok(change < (mode === 'follow' ? 1.5 : 15), `a jolt of ${change.toFixed(1)} at ${t.toFixed(2)}s`);
          }
          speed = v;
        }
        before = now;
      }
    });

test('following shows the whole of each ornament while it is drawn', () => {
  for (const key of ['hotel', 'peacock', 'windrose', 'grapes']) {
    const m = card(key);
    for (const s of m.spans.filter((s) => s.row === undefined))
      for (const t of [s.from, (s.from + s.to) / 2, s.to]) {
        const { x, y, scale } = frame(m, t, 'follow', W, H);
        assert.ok(Math.max(x - s.x0, s.x1 - x) * scale <= W / 2 + 1, `${key} at ${t.toFixed(1)}s`);
        assert.ok(Math.max(y - s.y0, s.y1 - y) * scale <= H / 2 + 1, `${key} at ${t.toFixed(1)}s`);
      }
  }
});

test('one of a pair of rosettes is seen close to, and the rest from where they show their symmetry', () => {
  const m = card('hundred'),
    whole = frame(m, 0, 'whole', W, H).scale,
    middle = (which) => {
      const own = m.spans.filter((s) => s.part?.kind === 'rosette' && s.part.which === which),
        longest = own.reduce((a, b) => (b.to - b.from > a.to - a.from ? b : a));
      return frame(m, (longest.from + longest.to) / 2, 'follow', W, H).scale / whole;
    };
  assert.ok(middle(-1) > 1.6, `${middle(-1)}`);
  assert.ok(middle(1) < 1.1, `${middle(1)}`);
});
