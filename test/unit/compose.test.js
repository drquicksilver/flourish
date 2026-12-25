import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PLANS, THEMES, composePlan } from '../../src/compose.js';
import { setLines } from '../../src/layout.js';
import { perform } from '../../src/performance.js';
import { defaults, palette } from '../../src/settings.js';
import { initial, merge } from '../../src/state.js';
import { steady } from './helpers.js';

const plans = Object.keys(PLANS).filter((plan) => plan !== 'surprise');
const settings = (changes) => steady({ ornament: 'composed', ink: 'navy', lavish: 0.6, ...changes });
const WORDS = [
  ['italic', 'Grace'],
  ['script', 'With love'],
  ['book', 'Happy / Birthday'],
  ['uncial', 'Jo'],
];
// every plan and theme, with a spread of words, arrangements and lavishness
const each = (check) => {
  let n = 0;
  for (const plan of plans)
    for (const theme of Object.keys(THEMES))
      for (const [hand, text] of WORDS) {
        n++;
        const p = settings({ plan, theme, hand, arrange: 1 + ((n * 7) % 99), lavish: (n % 5) / 4 }),
          sheet = setLines(p, text, 2);
        check({ p, sheet, name: `${plan}, ${theme}, ${text}, no. ${p.arrange}`, plan, text });
      }
};

test('every plan works with every theme, and brings several things', () => {
  each(({ p, sheet, name }) => {
    const drawn = sheet.strokes.filter((s) => s.inOrder);
    assert.ok(drawn.length > 15, `${name}: ${drawn.length} strokes`);
    assert.ok(sheet.ornaments.length >= 2, `${name}: ${sheet.ornaments.length} things`);
    assert.ok(
      drawn.every((s) => s.pts.every((q) => q.every(Number.isFinite))),
      name,
    );
    assert.ok(
      drawn.every((s) => s.slot >= 0 && s.slot < palette(p).length),
      name,
    );
  });
});

test('nothing is drawn over the words, except the line that grows out of them', () => {
  each(({ sheet, name, plan }) => {
    const ink = new Map(),
      square = (x, y) => `${Math.floor(x)},${Math.floor(y)}`,
      words = sheet.strokes.filter((s) => !s.inOrder);
    for (const q of words.flatMap((s) => s.pts)) {
      const key = square(...q);
      if (!ink.has(key)) ink.set(key, []);
      ink.get(key).push(q);
    }
    const touching = sheet.strokes.filter(
      (s) =>
        s.inOrder &&
        s.pts.some(([x, y, , , w]) =>
          [-1, 0, 1].some((i) =>
            [-1, 0, 1].some((j) =>
              (ink.get(square(x + i, y + j)) || []).some(([a, b]) => Math.hypot(a - x, b - y) < 0.4 + w / 2),
            ),
          ),
        ),
    );
    assert.ok(touching.length <= (plan === 'sprout' ? 4 : 0), `${name}: ${touching.length} strokes touch`);
  });
});

test('the same choices always give the same piece, and another arrangement a different one', () => {
  for (const plan of plans) {
    const draw = (arrange) => JSON.stringify(setLines(settings({ plan, arrange }), 'Grace', 2).strokes);
    assert.equal(draw(3), draw(3), plan);
    assert.equal(new Set([1, 2, 3, 4, 5, 6].map(draw)).size, 6, plan);
  }
});

test('being lavish means more of it', () => {
  for (const plan of plans) {
    const count = (lavish) => {
      let n = 0;
      for (let arrange = 1; arrange < 7; arrange++)
        n += setLines(settings({ plan, arrange, lavish }), 'Grace', 2).strokes.length;
      return n;
    };
    assert.ok(count(1) > 1.2 * count(0), plan);
  }
});

test('the surprise is one of the plans, and they all come up', () => {
  const seen = new Set();
  for (let arrange = 1; arrange < 20; arrange++) seen.add(composePlan({ plan: 'surprise', arrange }));
  assert.deepEqual([...seen].sort(), [...plans].sort());
});

test('visitors turn up in some arrangements but not in all of them', () => {
  let n = 0;
  for (let arrange = 1; arrange <= 40; arrange++)
    if (
      setLines(settings({ plan: 'crest', arrange }), 'Grace', 2).ornaments.some((o) =>
        ['bee', 'snail'].includes(o.name),
      )
    )
      n++;
  assert.ok(n > 8 && n < 34, `${n} of 40`);
});

test('one ink is finished before the next is begun', () => {
  each(({ p, sheet, name }) => {
    const slots = sheet.strokes.filter((s) => s.inOrder).map((s) => s.slot),
      changes = slots.filter((slot, i) => i && slot !== slots[i - 1]).length;
    assert.ok(changes <= 8, `${name}: ${changes} changes of ink`);
    assert.ok(perform(p, 'Grace', 2).verts.every(Number.isFinite), name);
  });
});

test('a saved plan or theme is only kept if it exists', () => {
  const back = (from) => merge(initial(), { A: from }).A;
  assert.equal(back({ plan: 'meadow' }).plan, 'meadow');
  assert.equal(back({ plan: 'toString' }).plan, 'surprise');
  assert.equal(back({ theme: 'sky' }).theme, 'sky');
  assert.equal(back({ theme: 'nonsense' }).theme, 'garden');
});

test('the Garden snail still finds its perch above Happy', () => {
  const p = { ...defaults(), hand: 'script', flourish: 0.8, lines: 0, ornament: 'composed' };
  const sheet = setLines(p, 'Happy / Birthday', 1.45);
  const snail = sheet.ornaments.find((o) => o.name === 'snail');
  assert.ok(snail);
  assert.ok(Math.abs(snail.x - 17.950302178835166) < 1e-6);
  assert.ok(Math.abs(snail.y - 6.283916385039025) < 1e-6);
});
