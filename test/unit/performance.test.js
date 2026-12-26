import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NIB_MM } from '../../src/geometry.js';
import { VERTS, penAt, perform } from '../../src/performance.js';
import { defaults } from '../../src/settings.js';
import { CARDS, FOX } from '../../src/state.js';
import { steady } from './helpers.js';

const minimum = perform(steady(), 'minimum', 3);
const writing = (m) => m.path.filter((row) => row[4] >= 0);

test('time only moves forward', () => {
  for (const m of [minimum, perform(steady({ drift: 1, dip: 30 }), FOX, 2)]) {
    for (let i = 1; i < m.path.length; i++) assert.ok(m.path[i][3] >= m.path[i - 1][3], `row ${i}`);
    for (let i = 1; i < m.times.length; i++) assert.ok(m.times[i] > m.times[i - 1], `ink step ${i}`);
    assert.ok(m.dur >= m.path.at(-1)[3]);
  }
});

test('there is ink for every step, and all of it is finite', () => {
  assert.equal(minimum.verts.length, minimum.times.length * VERTS * 4);
  assert.ok(minimum.verts.every(Number.isFinite));
  assert.ok(minimum.path.every((row) => row.every(Number.isFinite)));
});

test('the ink stays inside the area reported', () => {
  const m = perform(steady(), 'The jolly fox', 2);
  for (let i = 0; i < m.verts.length; i += 4) {
    assert.ok(m.verts[i] >= m.x0 && m.verts[i] <= m.x1);
    assert.ok(m.verts[i + 1] >= m.y0 && m.verts[i + 1] <= m.y1);
  }
});

test('the pen keeps to its top speed and nearly stops when it reverses', () => {
  const p = steady({ up: 1 }),
    speeds = writing(perform(p, 'minimum', 3)).map((row) => row[4]);
  assert.ok(Math.max(...speeds) <= p.tempo / NIB_MM + 1e-4);
  assert.ok(Math.min(...speeds) < (0.25 * p.tempo) / NIB_MM);
});

test('curves slow the pen only if they are asked to', () => {
  const seconds = (curve) => perform(steady({ curve }), 'ooo', 3).dur;
  assert.ok(seconds(0.8) > seconds(0) * 1.1);
});

test('the blind test is fair: constant speed, same shapes, same length', () => {
  const flat = perform(steady(), 'minimum', 3, true);
  const speeds = writing(flat).map((row) => row[4]);
  assert.ok(Math.max(...speeds) - Math.min(...speeds) < 1e-6);
  assert.ok(Math.abs(flat.dur - minimum.dur) < 0.05);
  assert.equal(flat.times.length, minimum.times.length);
  for (let i = 0; i < flat.verts.length; i += 4) {
    assert.equal(flat.verts[i], minimum.verts[i]);
    assert.equal(flat.verts[i + 1], minimum.verts[i + 1]);
  }
});

test('the pen dips between strokes, more often when it holds less', () => {
  const dips = (dip) => {
    const { path } = perform(steady({ dip }), FOX, 2);
    let n = 0;
    path.forEach((row, i) => {
      if (!row.dip) return;
      assert.equal(row[4], -1, 'a dip is in the air');
      if (!path[i - 1].dip) n++;
    });
    return n;
  };
  assert.ok(dips(30) > dips(130));
  assert.ok(dips(130) > dips(300));
});

test('the ink thins as the pen runs low, but never vanishes', () => {
  const m = perform(steady({ dip: 60 }), FOX, 2),
    film = [];
  for (let i = 3; i < m.verts.length; i += VERTS * 4) film.push(m.verts[i]);
  assert.ok(Math.min(...film) > 0.3);
  assert.ok(Math.max(...film) < 1.4);
  assert.ok(Math.min(...film) < Math.max(...film) * 0.7);
});

test('penAt holds at both ends and moves smoothly between', () => {
  assert.equal(penAt(minimum, -1), minimum.path[0]);
  assert.equal(penAt(minimum, 1e6), minimum.path.at(-1));
  let last = penAt(minimum, 0);
  for (let t = 0.01; t < minimum.dur; t += 0.01) {
    const now = penAt(minimum, t);
    assert.ok(Math.hypot(now[0] - last[0], now[1] - last[1]) < 2, `jump at ${t.toFixed(2)}s`);
    last = now;
  }
});

test('every piece has the same margin on all four sides, and it is never thin', () => {
  for (const [key, card] of Object.entries(CARDS)) {
    const m = perform({ ...defaults(), ...card.set }, card.text, 2),
      reach = [1e9, -1e9, 1e9, -1e9];
    for (let i = 0; i < m.verts.length; i += 4) {
      reach[0] = Math.min(reach[0], m.verts[i]);
      reach[1] = Math.max(reach[1], m.verts[i]);
      reach[2] = Math.min(reach[2], m.verts[i + 1]);
      reach[3] = Math.max(reach[3], m.verts[i + 1]);
    }
    const gaps = [reach[0] - m.x0, m.x1 - reach[1], reach[2] - m.y0, m.y1 - reach[3]];
    assert.ok(Math.max(...gaps) - Math.min(...gaps) < 1e-3, `${key}: ${gaps}`);
    assert.ok(gaps[0] > 0.05 * Math.min(m.x1 - m.x0, m.y1 - m.y0), key);
  }
});
