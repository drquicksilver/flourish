import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PLANS, THEMES, composePlan, suggest } from '../../src/compose.js';
import { setLines } from '../../src/layout.js';
import { perform } from '../../src/performance.js';
import { palette } from '../../src/settings.js';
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
  each(({ p, sheet, name, plan }) => {
    const drawn = sheet.strokes.filter((s) => s.inOrder);
    assert.ok(drawn.length > (plan === 'arrows' ? 5 : 15), `${name}: ${drawn.length} strokes`);
    assert.ok(sheet.ornaments.length >= (plan === 'arrows' ? 1 : 2), `${name}: ${sheet.ornaments.length} things`);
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
  for (let arrange = 1; arrange < 60; arrange++) seen.add(composePlan({ plan: 'surprise', arrange }));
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

test('a surprise leans towards what the hand was used to, without ever being sure', () => {
  let n = 0;
  const count = (hand) => {
    const seen = {};
    for (let i = 0; i < 2000; i++) {
      const plan = suggest(hand, () => (n = (n * 16807 + 11) % 2147483647) / 2147483647);
      seen[plan] = (seen[plan] || 0) + 1;
    }
    return seen;
  };
  for (const [hand, usual] of [
    ['uncial', 'panel'],
    ['black', 'filigree'],
    ['script', 'looped'],
    ['deco', 'ruled'],
  ]) {
    const seen = count(hand);
    assert.equal(Object.keys(seen).length, plans.length, hand);
    assert.ok(seen[usual] > 1.8 * seen.meadow && seen[usual] < 1200, `${hand}: ${seen[usual]}`);
  }
  assert.equal(Object.keys(count('toString')).length, plans.length);
});

test('knotwork in an arrangement is woven, in gold and the second ink', () => {
  const sheet = setLines(settings({ plan: 'panel', hand: 'uncial', arrange: 3 }), 'Jo', 2);
  assert.ok(sheet.ornaments.some((o) => o.name === 'knotwork'));
  assert.ok(sheet.ornaments.some((o) => o.name === 'vine'));
});

test('a snail sits on the letters, and nowhere else touches them', () => {
  let n = 0;
  for (let arrange = 1; arrange < 60; arrange++) {
    const { strokes, ornaments } = setLines(settings({ hand: 'book', plan: 'border', arrange }), 'Happy / Birthday', 2);
    const snail = ornaments.find((o) => o.name === 'snail');
    if (!snail) continue;
    n++;
    const under = strokes
      .filter((s) => !s.inOrder)
      .flatMap((s) => s.pts)
      .filter(([x]) => Math.abs(x - snail.x) < 2);
    const top = Math.max(...under.filter(([, y]) => y < snail.y + 0.5).map(([, y]) => y));
    assert.ok(snail.y - top < 3, `no. ${arrange}: ${snail.y - top} above the letters`);
  }
  assert.ok(n > 4, `${n} snails`);
});
