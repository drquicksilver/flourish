import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setLines } from '../../src/layout.js';
import { perform } from '../../src/performance.js';
import { defaults } from '../../src/settings.js';
import { adorn } from '../../src/swashes.js';

const HANDS = ['book', 'chancery', 'italic', 'black', 'uncial', 'script'];
const TEXTS = [
  'The / Secret / Garden',
  'The brightly / lit abbey',
  'Thistle',
  'Through / the / Midnight / Woods',
  'Beth',
];
const settings = (extra) => ({ ...defaults(), flourish: 0, ...extra });

test('a swash never comes near a letter it is not part of', () => {
  let made = 0;
  for (const hand of HANDS)
    for (const text of TEXTS)
      for (let arrange = 1; arrange < 5; arrange++) {
        const { strokes } = setLines(settings({ hand, swash: 'many', arrange }), text, 2);
        for (const s of strokes) {
          assert.ok(
            s.pts.every((q) => q.every(Number.isFinite)),
            `${hand}, ${text}`,
          );
          if (!s.swashed) continue;
          made++;
          // the letter next door is allowed to touch, as a T does its h and joined letters do
          const others = strokes.filter((o) => Math.abs(o.L - s.L) > 1).flatMap((o) => o.pts);
          const near = s.pts
            .slice(...s.swashed)
            .some(([x, y]) => others.some(([a, b]) => Math.hypot(a - x, b - y) < 0.7));
          assert.ok(!near, `${hand}, ${text}, no. ${arrange}: the ${s.ch} hits something`);
        }
      }
  assert.ok(made > 200, `${made} swashes`);
});

test('T and h share one stroke in every hand that has small letters', () => {
  for (const hand of HANDS) {
    const plain = setLines(settings({ hand }), 'The', 2).strokes,
      strokes = setLines(settings({ hand, swash: 'some' }), 'The', 2).strokes;
    assert.ok(strokes.length < plain.length, hand);
    const long = strokes.find((s) => s.swashed);
    assert.ok(Math.min(...long.pts.map((q) => q[0])) < plain[0].pts[0][0] + 1, `${hand}: it starts over the T`);
  }
});

test('nothing changes without them', () => {
  for (const hand of [...HANDS, 'deco']) assert.deepEqual(adorn(settings({ hand }), []), []);
  const some = setLines(settings({ hand: 'deco', swash: 'many' }), 'The', 2).strokes;
  assert.ok(!some.some((s) => s.swashed));
});

test('lines of deco capitals are evenly spaced, with or without a large one', () => {
  const { strokes } = setLines(settings({ hand: 'deco', drift: 0, drop: 0 }), 'The / Chronicles / of / Time', 2),
    rows = [0, 1, 2, 3].map((r) => strokes.filter((s) => s.row === r).flatMap((s) => s.pts.map((q) => q[1]))),
    gaps = [1, 2, 3].map((r) => Math.min(...rows[r - 1]) - Math.max(...rows[r]));
  assert.ok(Math.max(...gaps) - Math.min(...gaps) < 0.35, gaps.join(' '));
});

test('the pen has enough ink for a swash before it starts one', () => {
  for (const hand of HANDS)
    for (const dip of [60, 90, 130]) {
      const p = settings({ hand, swash: 'many', dip }),
        { path } = perform(p, 'Through the bright abbey', 2),
        { strokes } = setLines(p, 'Through the bright abbey', 2);
      for (const s of strokes.filter((o) => o.swashed && !o.pointed)) {
        const [x, y] = s.pts[0],
          at = path.findIndex((q) => q[4] > 0 && Math.hypot(q[0] - x, q[1] - y) < 0.3);
        assert.ok(at > 0, hand);
        let since = 0;
        for (let i = at; i > 0 && !path[i].dip; i--)
          if (path[i][4] > 0 && path[i - 1][4] > 0) since += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); // prettier-ignore
        let long = 0;
        for (let i = 1; i < s.pts.length; i++) long += Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]); // prettier-ignore
        // a stroke longer than a whole dip can only start with a full pen
        assert.ok(
          since + Math.min(long, 0.65 * dip) < dip,
          `${hand}, ${dip}: ${since.toFixed(0)} + ${long.toFixed(0)}`,
        );
      }
    }
});
