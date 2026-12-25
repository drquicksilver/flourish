import assert from 'node:assert/strict';
import { test } from 'node:test';
import { VERTS, perform } from '../../src/performance.js';
import { HANDS, initial, merge } from '../../src/state.js';
import { steady } from './helpers.js';

const write = (text, changes) => perform(steady({ hand: 'black', xh: 4.6, ink2: 'claret', ...changes }), text, 2);
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
// how much of the second ink each step lays
const shares = (m) => Array.from(m.times, (_, i) => mean([...m.tints.subarray(i * VERTS, (i + 1) * VERTS)]));

test('inks kept apart never share a stroke', () => {
  assert.ok(write('minim nim', { blend: 'apart' }).tints.every((t) => t === 0));
  assert.ok(write('minim', { blend: 'split', ink2: 'none' }).tints.every((t) => t === 0));
});

test('with an ink on each corner of the nib, a stem is dark on one side and coloured on the other', () => {
  for (const hand of Object.keys(HANDS)) {
    const m = write('mim', { hand, blend: 'split' }),
      sides = { left: [], right: [] };
    for (let i = 0; i < m.times.length; i++) {
      const at = [...Array(VERTS).keys()].map((j) => [m.verts[(i * VERTS + j) * 4], m.tints[i * VERTS + j]]),
        x = at.map((q) => q[0]),
        [x0, x1] = [Math.min(...x), Math.max(...x)];
      if (x1 - x0 < 0.6) continue; // hairlines are too narrow to have sides
      for (const [a, t] of at) {
        if (a < x0 + 0.08) sides.left.push(t);
        if (a > x1 - 0.08) sides.right.push(t);
      }
    }
    if (hand === 'script') continue; // its strokes are rarely that broad
    assert.ok(mean(sides.right) > mean(sides.left) + 0.4, `${hand}: ${mean(sides.left)} to ${mean(sides.right)}`);
  }
});

test('a loaded pen runs from the second ink into the first, then is loaded again', () => {
  const s = shares(write('minimum minimum', { blend: 'loaded' }));
  assert.ok(s[0] > 0.85);
  // it only ever changes gradually, except at the inkwell
  const jumps = s.slice(1).filter((v, i) => Math.abs(v - s[i]) > 0.25);
  assert.ok(jumps.length >= 1 && jumps.length <= 6, `${jumps.length} fillings`);
  assert.ok(Math.min(...s) < 0.05);
});

test('ink is dropped into strokes the moment they are written, from a second pen', () => {
  const plain = write('minim', { blend: 'apart' }),
    m = write('minim', { blend: 'drop' }),
    at = [...m.slots.keys()].filter((i) => i && m.slots[i] === 1 && m.slots[i - 1] === 0);
  assert.ok(at.length >= 4, `${at.length} drops`);
  // quickly enough that the stroke is still wet
  for (const i of at)
    assert.ok(m.times[i] - m.times[i - 1] < 0.8, `${(m.times[i] - m.times[i - 1]).toFixed(2)}s later`);
  const share = mean([...m.slots]);
  assert.ok(share > 0.005 && share < 0.3, `${(share * 100).toFixed(1)}% is dropped in`);
  assert.ok(m.dur - plain.dur < 10, `${(m.dur - plain.dur).toFixed(1)}s longer`);
});

test('a saved way of blending is only kept if it exists', () => {
  assert.equal(merge(initial(), { A: { blend: 'drop' } }).A.blend, 'drop');
  assert.equal(merge(initial(), { A: { blend: 'toString' } }).A.blend, 'apart');
});
