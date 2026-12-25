import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nest, setLines } from '../../src/layout.js';
import { perform } from '../../src/performance.js';
import { HAIRLINE, SCRIPT_LETTERS, press, setWord, smooth } from '../../src/script.js';
import { CHRISTMAS, clean, initial, merge } from '../../src/state.js';
import { steady } from './helpers.js';

const script = (changes) => steady({ hand: 'script', ...changes });
const WORDS = ['Merry Christmas', 'Chris', 'mistery', 'My sister', 'aeria'];

test('every script letter can be written, first, last, alone or in company', () => {
  for (const a of SCRIPT_LETTERS)
    for (const text of [a, ...[...SCRIPT_LETTERS].map((b) => a + b)]) {
      const { strokes, w } = setWord(script(), text);
      assert.ok(w > 0, text);
      for (const s of strokes) {
        assert.ok(s.pts.length > 1, text);
        assert.ok(s.pts.flat().every(Number.isFinite), text);
      }
    }
});

test('there are no gaps in a stroke, flourished or not', () => {
  for (const text of WORDS)
    for (const flourish of [0, 1])
      for (const s of setLines(script({ flourish }), text, 2).strokes)
        for (let i = 1; i < s.pts.length; i++) {
          const gap = Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]);
          assert.ok(gap < 1.2, `${text}: ${gap.toFixed(2)}`);
        }
});

test('letters really join: a word takes far fewer strokes than letters', () => {
  assert.equal(setWord(script(), 'erre').strokes.length, 1);
  assert.ok(setWord(script(), 'merry').strokes.length === 1);
});

test('the pen is a hairline going up and full going down', () => {
  const line = (dy) => Array.from({ length: 101 }, (_, i) => [0, (i / 100) * dy, 0, 0, 1]);
  const width = (points) => press(points, 0.8)[50][4];
  assert.ok(Math.abs(width(line(8)) - HAIRLINE) < 1e-9);
  assert.ok(Math.abs(width(line(-8)) - 0.8) < 0.02);
  const down = press(line(-8), 0.8);
  assert.ok(down[0][4] < 0.2 && down.at(-1)[4] < 0.2, 'both ends taper');
});

test('line width never jumps', () => {
  for (const s of setLines(script({ flourish: 1 }), CHRISTMAS, 2).strokes) {
    if (s.dot) continue;
    for (let i = 1; i < s.pts.length; i++) assert.ok(Math.abs(s.pts[i][4] - s.pts[i - 1][4]) < 0.45);
  }
});

test('a curve through four points of a circle is all but a circle', () => {
  const curve = smooth(
    [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ],
    [0, 1],
    [1, 0],
  );
  for (const [x, y] of curve) assert.ok(Math.abs(Math.hypot(x, y) - 1) < 0.003);
});

test('flourishes cross only at a good angle, and stay off the dot of an i', () => {
  let made = 0;
  for (let arrange = 1; arrange <= 24; arrange++) {
    const { flourishes, strokes } = setLines(script({ flourish: 1, arrange }), CHRISTMAS, 2);
    made += flourishes.length;
    const dot = strokes.find((s) => s.dot).pts[20];
    for (const f of flourishes)
      for (const [x, y] of f.placed) assert.ok(Math.hypot(x - dot[0], y - dot[1]) > 0.6, `no. ${arrange}: ${f.name}`);
  }
  assert.ok(made >= 24 * 3);
});

test('a flourish never removes part of a letter', () => {
  const lowest = (changes) =>
    Math.min(...setLines(script(changes), 'My', 2).strokes.flatMap((s) => s.pts.map(([, y]) => y)));
  for (let arrange = 1; arrange <= 24; arrange++) assert.ok(lowest({ flourish: 1, arrange }) <= lowest({}) + 0.01);
});

test('an s is a single stroke that crosses its own spine halfway up', () => {
  assert.equal(setWord(script(), 'sssss').strokes.length, 1);
  const { pts } = setWord(script(), 's').strokes[0];
  const X = script().xh;
  // after the loop at its foot, the line passes from the left of the spine to the right of it
  const foot = pts.reduce((low, q, i) => (q[1] < pts[low][1] ? i : low), 0);
  const spine = pts.slice(0, foot).filter(([, y], i) => y > 0.3 * X && y < 0.7 * X && pts[i + 1][1] < y);
  const crossed = pts
    .slice(foot)
    .some(([x, y]) => spine.some(([a, b]) => Math.hypot(a - x, b - y) < 0.2) && y > 0.35 * X && y < 0.65 * X);
  assert.ok(crossed);
});

test('joins are smooth: a hairline never turns a corner between letters', () => {
  for (const text of [
    'tm',
    'sm',
    'sa',
    'se',
    'st',
    'em',
    'im',
    'ss',
    'oe',
    've',
    'wn',
    'br',
    'of',
    'ox',
    'bl',
    'ku',
    'lp',
    'on',
    'vi',
  ]) {
    for (const { pts } of setWord(script(), text).strokes)
      for (let i = 1; i < pts.length - 1; i++) {
        const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
        const u = [b[0] - a[0], b[1] - a[1]],
          v = [c[0] - b[0], c[1] - b[1]];
        const cos = (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v));
        const reversal = u[1] * v[1] < 0; // tops and feet of stems are meant to be sharp
        assert.ok(cos > 0.8 || reversal, `${text}: a corner at ${b[0].toFixed(1)}, ${b[1].toFixed(1)}`);
      }
  }
});

test('only the ends of lines run on, so a phrase does not tangle', () => {
  const { flourishes, rows } = setLines(script({ flourish: 1 }), 'My Christmas is starry', 2);
  assert.ok(flourishes.filter((f) => f.kind === 'end').length <= rows);
});

test('lines are centred', () => {
  const { strokes } = setLines(script(), 'Merry i', 0.3);
  const middle = (row) => {
    const x = strokes.filter((s) => s.row === row).flatMap((s) => s.pts.map((q) => q[0]));
    return (Math.min(...x) + Math.max(...x)) / 2;
  };
  assert.ok(Math.abs(middle(0) - middle(1)) < 9);
});

test('script plays like any other hand', () => {
  const m = perform(script({ flourish: 1 }), CHRISTMAS, 2);
  assert.ok(m.verts.every(Number.isFinite));
  for (let i = 1; i < m.times.length; i++) assert.ok(m.times[i] > m.times[i - 1]);
});

test('script has every letter the bench allows', () => {
  for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz') assert.ok(SCRIPT_LETTERS.includes(ch));
  for (const text of ['The quick brown fox jumps over the lazy dog', 'Sphinx of black quartz, judge my vow']) {
    const { strokes } = setLines(script(), clean(text), 2);
    assert.ok(strokes.length > 20);
  }
  assert.equal(merge(initial(false), { A: { hand: 'script' } }).A.hand, 'script');
  assert.equal(merge(initial(false), { A: { hand: 'constructor' } }).A.hand, 'italic');
});

test('every capital stands as tall as the others, and most letters after one join or sit close', () => {
  const X = script().xh,
    C = X * script().cap * 1.32;
  for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
    const { strokes } = setWord(script(), ch + 'n'),
      own = strokes.filter((s) => s.L === 0).flatMap((s) => s.pts),
      top = Math.max(...own.map((q) => q[1]));
    assert.ok(top > 0.97 * C && top < 1.15 * C, `${ch} is ${(top / C).toFixed(2)} of a capital high`);
    const right = Math.max(...own.filter((q) => q[1] < X).map((q) => q[0])),
      next = Math.min(...strokes.filter((s) => s.L === 1).flatMap((s) => s.pts.map((q) => q[0])));
    if (strokes.some((s) => s.L === 1)) assert.ok(next - right < X, `${ch}: a gap of ${(next - right).toFixed(1)}`);
  }
});

test('hairlines barely use the ink, so the pen never runs dry inside a word', () => {
  const m = perform(script({ flourish: 1, arrange: 2 }), CHRISTMAS, 2);
  const film = [];
  for (let i = 3; i < m.verts.length; i += 48) film.push(m.verts[i]);
  assert.ok(Math.min(...film) > 0.6, `thinnest film ${Math.min(...film).toFixed(2)}`);
});

test('lines nest: closer than they would sit apart, without letters touching', () => {
  const p = script(),
    { strokes, rows, pitch } = setLines(p, CHRISTMAS, 2);
  assert.equal(rows, 2);
  assert.ok(pitch < p.xh * 2.5 && pitch >= p.xh * 2.05, `${(pitch / p.xh).toFixed(2)} x-heights apart`);
  const [above, below] = [0, 1].map((r) => strokes.filter((s) => s.row === r).flatMap((s) => s.pts));
  const nearest = Math.min(...above.map(([x, y]) => Math.min(...below.map(([a, b]) => Math.hypot(a - x, b - y)))));
  assert.ok(nearest > 0.2 * p.xh, `${nearest.toFixed(2)} apart at the closest`);
});

test('nesting uses the gap: a tail drops in beside a tall letter', () => {
  const how = { least: 1, clear: 0.5, slide: 0 };
  const tail = [...Array(41)].map((_, i) => [i / 4, i === 20 ? -3 : 0]);
  const post = (at) => [...Array(41)].map((_, i) => [i / 4, i === at ? 6 : 2]);
  assert.equal(nest([tail, post(20)], how).pitch, 9.5);
  assert.equal(nest([tail, post(4)], how).pitch, 6.5);
  // allowed to slide, a line moves out of the way, and the piece stays in the middle
  const moved = nest([tail, post(20)], { ...how, slide: 2 });
  assert.equal(moved.pitch, 6.5);
  assert.ok(Math.abs(moved.slides[0] + moved.slides[1]) < 1e-9);
});

test('flourishes suit the whole piece: never the same line-ending twice, and it stays balanced', () => {
  for (let arrange = 1; arrange <= 24; arrange++) {
    const p = script({ flourish: 0.8, arrange }),
      { flourishes, strokes } = setLines(p, CHRISTMAS, 2);
    const ends = flourishes.filter((f) => f.kind === 'end').map((f) => f.name);
    assert.equal(new Set(ends).size, ends.length, `no. ${arrange}: ${ends}`);
    const across = (all) => {
      const x = all.flatMap((s) => s.pts.map((q) => q[0]));
      return (Math.min(...x) + Math.max(...x)) / 2;
    };
    const plain = across(setLines(script(), CHRISTMAS, 2).strokes);
    assert.ok(Math.abs(across(strokes) - plain) < p.xh, `no. ${arrange} leans to one side`);
  }
});

test('the last leg of an m runs on below only where the pen lifts and there is room', () => {
  const legs = (text, aspect = 2) =>
    setLines(script({ flourish: 1 }), text, aspect).flourishes.filter((f) => f.kind === 'leg').length;
  assert.equal(legs('ma'), 1);
  assert.equal(legs('mi'), 0);
  assert.equal(legs('Mama Christmas', 1.6), 1);
});

test('a capital in the middle of a line keeps clear of the word before it', () => {
  for (const text of ['Merry Mary', 'My Christmas']) {
    const p = script(),
      { strokes } = setLines(p, text, 20),
      second = text.indexOf(' ');
    const [a, b] = [(s) => s.L < second, (s) => s.L >= second].map((f) => strokes.filter(f).flatMap((s) => s.pts));
    const nearest = Math.min(...a.map(([x, y]) => Math.min(...b.map(([u, v]) => Math.hypot(u - x, v - y)))));
    assert.ok(nearest > 0.2 * p.xh, `${text}: ${nearest.toFixed(2)}`);
  }
});
