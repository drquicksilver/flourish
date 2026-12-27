import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SEEN, another, difference } from '../../src/another.js';
import { RULES, lengthOf, offset, trim } from '../../src/bands.js';
import { girih } from '../../src/girih.js';
import { setLines } from '../../src/layout.js';
import { perform } from '../../src/performance.js';
import { readPiece, toPiece } from '../../src/piece.js';
import { defaults, palette } from '../../src/settings.js';
import { SHAPES, geometric, ruleOf, shapeOf, suggestShape, takesLine } from '../../src/shapes.js';
import { initial, merge } from '../../src/state.js';
import { EXTREMES, steady } from './helpers.js';

const shapes = Object.keys(SHAPES).filter((k) => k !== 'surprise'),
  rules = Object.keys(RULES).filter((k) => k !== 'surprise');
const settings = (changes) => steady({ ornament: 'geometric', hand: 'deco', ink: 'navy', lavish: 0.6, ...changes });
const WORDS = [
  ['deco', 'The Mysterious / Affair at / Styles'],
  ['roman', 'I'],
  ['uncial', 'Winter Tale'],
  ['script', 'With love'],
  ['italic', 'A / longer / line'],
];
// every shape with every line, and a spread of the rest
const each = (check) => {
  let n = 0;
  for (const shape of shapes)
    for (const rule of rules)
      for (const [hand, text] of WORDS) {
        n++;
        const p = settings({ shape, rule, hand, arrange: 1 + ((n * 11) % 99), lavish: (n % 5) / 4 });
        check({ p, sheet: setLines(p, text, 2), text, name: `${shape}, ${rule}, ${text}, no. ${p.arrange}` });
      }
};
// only the letters, as geometric() is given them
const letters = (sheet) => sheet.strokes.filter((s) => s.ch !== undefined);

test('every shape can be drawn with every line', () => {
  each(({ p, sheet, name }) => {
    const drawn = sheet.strokes.filter((s) => s.ch === undefined);
    assert.ok(drawn.length >= 5, `${name}: ${drawn.length}`);
    assert.ok(sheet.ornaments.length, name);
    for (const s of drawn) {
      assert.ok(s.pts.length > 1 && s.pts.every((q) => q.every(Number.isFinite) && q[4] > 0), name);
      assert.ok(s.slot >= 0 && s.slot < palette(p).length, name);
    }
  });
  for (const [name, changes] of Object.entries(EXTREMES))
    for (const shape of shapes)
      assert.ok(perform(settings({ shape, rule: 'braid', ...changes }), 'Oh', 2).verts.every(Number.isFinite), name);
});

test('none of it touches the words', () => {
  each(({ p, sheet, name }) => {
    if (p.shape === 'grown') return; // which grows out of them: see below
    const ink = new Map(),
      key = (x, y) => `${Math.floor(x)},${Math.floor(y)}`;
    for (const q of letters(sheet).flatMap((s) => s.pts)) {
      const k = key(...q);
      if (!ink.has(k)) ink.set(k, []);
      ink.get(k).push(q);
    }
    for (const s of geometric(p, letters(sheet)).strokes)
      for (const [x, y, , , w] of s.pts.filter((_, n) => n % 3 === 0))
        for (const i of [-1, 0, 1])
          for (const j of [-1, 0, 1])
            for (const [a, b] of ink.get(key(x + i, y + j)) || [])
              assert.ok(Math.hypot(a - x, b - y) > 0.35 + Math.min(0.3, w / 2), name);
  });
});

test('it is the same on the left as on the right', () => {
  for (const shape of shapes.filter((k) => !['whiplash', 'grown'].includes(k)))
    // whose point is that it isn't
    for (const rule of ['deco', 'single', 'ribbon', 'beads']) {
      const p = settings({ shape, rule, arrange: 7, lavish: 0.8 }),
        sheet = setLines(p, 'O', 2),
        { strokes } = geometric(p, letters(sheet)),
        middle = (Math.min(...letters(sheet).flatMap((s) => s.pts.map((q) => q[0]))) + Math.max(...letters(sheet).flatMap((s) => s.pts.map((q) => q[0])))) / 2; // prettier-ignore
      for (const ink of shape === 'cartouche' ? ['gold', 'second'] : ['gold', 'first', 'second']) {
        // a cartouche throws a shadow to one side
        const xs = strokes.filter((s) => s.ink === ink).flatMap((s) => s.pts.map((q) => q[0] - middle));
        if (xs.length)
          assert.ok(Math.abs(Math.min(...xs) + Math.max(...xs)) < 0.12 * p.xh, `${shape}, ${rule}, ${ink}`);
      }
    }
});

test('gold goes down first and each ink is finished before the next, with a last touch of gold', () => {
  const p = settings({ shape: 'corners', rule: 'deco', arrange: 1, ink2: 'rust' }),
    { strokes } = setLines(p, 'The Mysterious / Affair', 2),
    inks = strokes.filter((s) => s.ch === undefined).map((s) => palette(p)[s.slot]),
    order = inks.filter((ink, i) => ink !== inks[i - 1]);
  assert.equal(order[0], 'gold');
  assert.ok(order.length <= 5, order.join());
  assert.ok(new Set(inks).size >= 3, order.join());
});

test('a path keeps its corners when it is moved to one side, and can be cut short', () => {
  const box = [[0, 0], [4, 0], [4, 3], [0, 3], [0, 0]]; // prettier-ignore
  const near = (a, b) => a.forEach((q, i) => q.forEach((v, k) => assert.ok(Math.abs(v - b[i][k]) < 1e-9)));
  near(offset(box, 1, true), [[1, 1], [3, 1], [3, 2], [1, 2], [1, 1]]); // prettier-ignore
  assert.equal(lengthOf(box), 14);
  near(trim(box, 1, 2), [[1, 0], [4, 0], [4, 3], [0, 3], [0, 2]]); // prettier-ignore
  assert.equal(trim(box, 7, 7), null);
});

test('the shape and the line are remembered, and Any turns into what it was', () => {
  const back = (saved) => merge(initial(false), { A: saved }).A;
  assert.deepEqual([back({ shape: 'ring' }).shape, back({ rule: 'key' }).rule], ['ring', 'key']);
  assert.deepEqual([back({ shape: 'toString' }).shape, back({ rule: 'x' }).rule], ['surprise', 'surprise']);
  const p = { ...defaults(), hand: 'deco', ornament: 'geometric', arrange: 23 },
    { settings: read } = readPiece(toPiece({ name: 'x', lines: ['Oh'], settings: p }));
  assert.deepEqual([read.shape, read.rule], [shapeOf(p), ruleOf(p)]);
  const seen = new Set(Array.from({ length: 99 }, (_, i) => shapeOf({ arrange: i + 1 })));
  assert.equal(seen.size, shapes.length);
  let n = 0;
  const { shape, rule } = suggestShape(() => (n += 0.4));
  assert.ok(shapes.includes(shape) && rules.includes(rule));
});

test('the lines of a star pattern are closed, and carry on straight through every crossing', () => {
  const block = [0, 1, 2].flatMap((c) => [0, 1, 2].map((r) => [c, r])),
    { loops, squares } = girih(block);
  assert.equal(squares.length, 4);
  // every polygon has as many corners as sides, and the lines turn back once at each edge on the outside
  const inside = 9 * 8 + 4 * 4,
    outside = 9 * 8 - 2 * 12 - 4 * 4;
  assert.equal(loops.flat().length, inside + outside);
});

test('a cypher laces its letters together without losing any', () => {
  for (const text of ['VR', 'AM', 'CO', 'JRB', 'WE']) {
    const p = settings({ shape: 'shield', rule: 'single' }),
      drawn = letters(setLines(p, text, 1.5)),
      reach = (L) =>
        [Math.min, Math.max].map((f) => f(...drawn.filter((s) => s.L === L).flatMap((s) => s.pts.map((q) => q[0]))));
    assert.equal(new Set(drawn.map((s) => s.L)).size, text.length, text);
    for (let L = 1; L < text.length; L++) assert.ok(reach(L)[0] < reach(L - 1)[1], `${text}: ${L} stands apart`);
    assert.ok(new Set(drawn.map((s) => s.slot)).size > 1, `${text} is all one colour`);
  }
  // but words are left as they are
  const plain = (shape) => letters(setLines(settings({ shape, rule: 'single' }), 'Oxford', 2)).map((s) => s.pts.length);
  assert.deepEqual(plain('shield'), plain('frame'));
});

test('a pattern can be made of twelve-sided figures too, and still comes back to where it began', () => {
  const block = [0, 1, 2].flatMap((c) => [0, 1].map((r) => [c, r])),
    { loops, squares } = girih(block, 'twelve', 34);
  assert.equal(squares.length, 2);
  // six dodecagons, two squares and eight triangles, and every side that has nothing beyond it
  const sides = 6 * 12 + 2 * 4 + 8 * 3,
    shared = 7 + 2 * 4 + 2 * 8; // between dodecagons, square and triangles, and triangles and dodecagons
  assert.equal(loops.flat().length, sides + (sides - 2 * shared));
});

test('only capitals are laced in a shield', () => {
  const laced = (text, hand = 'deco') =>
    letters(setLines(settings({ shape: 'shield', rule: 'single', hand }), text, 1.5)).some((s) => s.slot > 0);
  for (const text of ['VR', 'JRB', 'ÉM']) assert.ok(laced(text), text);
  for (const text of ['Jo', '202', 'Ann', 'I', 'A B', 'ABCD', 'jo']) assert.ok(!laced(text), text);
});

test('the choice of line is offered only where it makes a difference', () => {
  for (const shape of shapes)
    for (const lavish of [0.2, 0.8]) {
      const drawn = ['single', 'ribbon'].map((rule) => settings({ shape, rule, lavish })),
        far = difference(...drawn, 'Granada', 2);
      assert.equal(far > 0, takesLine(drawn[0]), `${shape} at ${lavish}`);
    }
});

test('another arrangement is one that looks different', () => {
  const range = { min: 1, max: 99 };
  for (const shape of shapes) {
    const p = settings({ shape, rule: 'scallops', arrange: 98 }),
      next = another(p, 'VR', 2, range);
    assert.ok(next !== null && difference(p, { ...p, arrange: next }, 'VR', 2) > SEEN, `${shape}: ${next}`);
  }
  // and it says so if there is none
  assert.equal(another(steady({ ornament: 'none', flourish: 0 }), 'Oh', 2, range), null);
});

test('letters grow from where the pen left them', () => {
  for (const [hand, text] of [
    ['script', 'Daphne'],
    ['italic', 'Jenny'],
    ['roman', 'Floral'],
    ['uncial', 'Oh / Lily'],
  ]) {
    // prettier-ignore
    const p = settings({ shape: 'grown', hand }),
      sheet = setLines(p, text, 2),
      stems = sheet.strokes.filter((s) => s.next),
      ends = letters(sheet).flatMap((s) => [s.pts[0], s.pts.at(-1)]);
    assert.ok(stems.length >= 2, text);
    for (const s of stems)
      assert.ok(Math.min(...ends.map(([x, y]) => Math.hypot(x - s.pts[0][0], y - s.pts[0][1]))) < 0.01 * p.xh, text);
    // they come straight after the words
    const from = sheet.strokes.findIndex((s) => s.ch === undefined && s.row === undefined);
    assert.ok(sheet.strokes[from].next, text);
    // and away from there they keep clear
    for (const s of stems)
      for (const [x, y] of s.pts.filter(([x, y]) => ends.every((e) => Math.hypot(e[0] - x, e[1] - y) > p.xh)))
        assert.ok(
          letters(sheet).every((o) => o.pts.every((q) => Math.hypot(q[0] - x, q[1] - y) > 0.4)),
          text,
        );
  }
});
