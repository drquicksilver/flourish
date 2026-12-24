import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setLines } from '../../src/layout.js';
import { perform } from '../../src/performance.js';
import { FOX } from '../../src/state.js';
import { EXTREMES, steady } from './helpers.js';

const TEXTS = ['Jules Bean', 'Happy Christmas', 'beloved', 'Kindly yours', 'Hill', 'Quay', FOX];
const lines = (text, changes) => setLines(steady({ flourish: 0.6, ...changes }), text, 2.4);

test('there are none at zero, and more as the slider rises', () => {
  const count = (flourish) => TEXTS.reduce((n, text) => n + lines(text, { flourish }).flourishes.length, 0);
  assert.equal(count(0), 0);
  assert.ok(count(0.2) >= TEXTS.length - 2);
  assert.ok(count(1) > count(0.2));
});

test('a flourish never comes near another letter', () => {
  for (const [name, changes] of Object.entries(EXTREMES))
    for (const text of TEXTS)
      for (let arrange = 1; arrange <= 6; arrange++) {
        const { flourishes } = lines(text, { ...changes, arrange, flourish: 1 });
        const plain = setLines(steady(changes), text, 2.4).strokes;
        for (const f of flourishes) {
          const others = plain.filter((s) => s.L !== f.letter).flatMap((s) => s.pts.filter((_, i) => i % 6 === 0));
          const [x0, y0] = f.placed[f.root];
          for (const [x, y] of f.placed) {
            if (Math.hypot(x - x0, y - y0) < 2) continue;
            const near = Math.min(...others.map(([a, b]) => Math.hypot(a - x, b - y)));
            assert.ok(near > 0.55, `${name}, ${text}, no. ${arrange}: ${f.name} is ${near.toFixed(2)} from a letter`);
          }
        }
      }
});

test('flourishes keep clear of each other', () => {
  for (const text of TEXTS)
    for (let arrange = 1; arrange <= 12; arrange++) {
      const { flourishes } = lines(text, { arrange, flourish: 1 });
      flourishes.forEach((f, i) =>
        flourishes.slice(i + 1).forEach((g) => {
          const near = Math.min(...f.placed.flatMap(([x, y]) => g.placed.map(([a, b]) => Math.hypot(a - x, b - y))));
          assert.ok(near > 0.55, `${text}, no. ${arrange}: ${f.name} and ${g.name}`);
        }),
      );
    }
});

test('flourishes join their letters without a break or a corner', () => {
  for (const text of TEXTS)
    for (const s of lines(text, { flourish: 1 }).strokes)
      for (let i = 1; i < s.pts.length; i++) {
        const step = Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]);
        assert.ok(step < 1.5, `${text}: a gap of ${step.toFixed(2)}`);
      }
});

test('the same settings always give the same flourishes, and other arrangements give others', () => {
  const picks = (arrange) =>
    JSON.stringify(
      lines('Jules Bean', { arrange }).flourishes.map((f) => [f.letter, f.name, f.placed.length, f.placed.at(-1)]),
    );
  assert.equal(picks(3), picks(3));
  assert.ok(new Set(Array.from({ length: 12 }, (_, i) => picks(i + 1))).size >= 6);
});

test('one letter gets at most one', () => {
  for (const text of TEXTS) {
    const letters = lines(text, { flourish: 1 }).flourishes.map((f) => f.letter);
    assert.equal(new Set(letters).size, letters.length);
  }
});

test('a capital is never hooked to the right, which would make it an f', () => {
  for (let arrange = 1; arrange <= 24; arrange++)
    for (const f of lines('Hill Kip', { arrange, flourish: 1 }).flourishes)
      if (f.letter === 0 || f.letter === 4) assert.notEqual(f.name, 'flag');
});

test('the nib turns gradually into a flourish, and the letters are left as they were', () => {
  const m = perform(steady({ flourish: 1 }), 'beloved', 3);
  let turned = 0;
  for (let i = 1; i < m.path.length; i++) {
    turned = Math.min(turned, m.path[i][5]);
    if (m.path[i][4] >= 0 && m.path[i - 1][4] >= 0) assert.ok(Math.abs(m.path[i][5] - m.path[i - 1][5]) < 2);
  }
  assert.ok(turned < -15);
  const strokes = (flourish) => setLines(steady({ flourish }), 'beloved', 3).strokes;
  strokes(0).forEach((s, i) => {
    if (JSON.stringify(s.pts) === JSON.stringify(strokes(1)[i].pts)) return;
    assert.ok(s.sites.length > 0, 'only strokes with a place for a flourish may change');
  });
});
