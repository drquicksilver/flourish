import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setLines } from '../../src/layout.js';
import { VERTS, perform } from '../../src/performance.js';
import { BLENDS, defaults } from '../../src/settings.js';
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

test('initials take the second ink, which runs out into the first through the next letter', () => {
  for (const hand of ['black', 'italic', 'uncial']) {
    const s = shares(write('minimum minimum', { hand, blend: 'loaded' })),
      red = s.map((v) => v > 0.85),
      runs = red.filter((v, i) => v && !red[i - 1]).length;
    assert.equal(runs, 2, `${hand}: one for each word`);
    assert.ok(red[0]);
    // it only changes suddenly at the inkwell, when the second word begins
    assert.equal(s.slice(1).filter((v, i) => Math.abs(v - s[i]) > 0.25).length, 1, hand);
    // most of each word is in the first ink alone
    assert.ok(s.filter((v) => v < 0.05).length > 0.5 * s.length, hand);
  }
});

test('a capital inside a word is an initial too, but not in a word that is all capitals', () => {
  const starts = (text, changes) => {
    const s = shares(write(text, { blend: 'loaded', ...changes }));
    return s.filter((v, i) => v > 0.85 && !(s[i - 1] > 0.85)).length;
  };
  assert.equal(starts('AllanPoe'), 2);
  assert.equal(starts('POE', { hand: 'italic' }), 1);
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

test('a drop stays on the stroke it was dropped into, right to its end', () => {
  const texts = { script: ['Mary Christmas'], others: ['A', 'Ada', 'Art', 'Allan', 'gypsy', 'The quick brown fox'] };
  let drops = 0;
  for (const hand of Object.keys(HANDS))
    for (const text of texts[hand] || texts.others) {
      const p = { ...defaults(), flourish: 0, hand, ink2: 'crimson', blend: 'drop' },
        { strokes } = setLines(p, text, 2);
      strokes.forEach((s, i) => {
        if (!s.dab) return;
        drops++;
        const parent = strokes[i - 1].pts;
        for (const [x, y] of s.pts) {
          const near = Math.min(...parent.map(([a, b]) => Math.hypot(a - x, b - y)));
          assert.ok(near < 0.3, `${hand} ${text}: ${near.toFixed(2)} nib widths off`);
        }
      });
      if (text === 'A' && hand === 'italic') assert.equal(strokes.filter((s) => s.dab).length, 1);
    }
  assert.ok(drops > 30);
});

test('with one ink, a way of blending chosen earlier changes nothing', () => {
  for (const hand of ['italic', 'black']) {
    const [plain, ...rest] = Object.keys(BLENDS).map((blend) => write('mim nim', { hand, ink2: 'none', blend }));
    for (const m of rest)
      for (const key of ['times', 'verts', 'slots', 'tints']) assert.deepEqual(m[key], plain[key], `${hand} ${key}`);
  }
});
