import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setLines } from '../../src/layout.js';
import { exit, growsFrom, joins } from '../../src/offhand.js';
import { ORNAMENTS } from '../../src/ornament.js';
import { VERTS, perform } from '../../src/performance.js';
import { palette } from '../../src/settings.js';
import { HANDS } from '../../src/state.js';
import { steady } from './helpers.js';

const KINDS = Object.keys(ORNAMENTS).filter(growsFrom);
const TEXTS = ['Grace', 'Jo', 'Congratulations', 'Happy / Birthday', 'gypsy'];
const sheet = (ornament, text, changes) => {
  const p = steady({ ornament, ink: 'navy', ...changes }),
    { strokes } = setLines(p, text, 2),
    letters = strokes.filter((s) => !s.inOrder),
    drawn = strokes.filter((s) => s.inOrder),
    joined = letters.find((s) => s.swashed);
  if (!joined) return { p, letters, drawn };
  // the first line of the drawing is the rest of a letter's stroke. Here they are told apart again
  const own = joined.upright.map(joined.put),
    key = ([x, y]) => `${x.toFixed(6)},${y.toFixed(6)}`,
    letter = new Set(own.map(key)),
    added = joined.pts.filter((q) => !letter.has(key(q)));
  if (letter.has(key(joined.pts.at(-1)))) added.reverse(); // an s is led into, not out of
  return {
    p,
    letters: letters.map((s) => (s === joined ? { ...s, pts: own } : s)),
    drawn: [{ ...joined, pts: added, sites: [], first: true }, ...drawn],
  };
};
const each = (check) => {
  for (const kind of KINDS) {
    for (const text of TEXTS) check(kind, text, sheet(kind, text));
    for (const text of ['With love', 'Jumping']) check(kind, text, sheet(kind, text, { hand: 'script' }));
  }
};

test('there are nineteen drawings, and only the olive branches and the borders stand apart from the words', () => {
  assert.equal(KINDS.length, 19);
  assert.deepEqual(
    KINDS.filter((kind) => !joins(kind)),
    ['olive', 'chain', 'seal', 'corners', 'lace'],
  );
});

test('each drawing grows out of the last letter, whatever the hand', () => {
  for (const hand of Object.keys(HANDS))
    for (const kind of KINDS.filter(joins)) {
      const { p, letters, drawn } = sheet(kind, 'Grace', { hand }),
        off = exit(letters, p.xh),
        [x, y] = drawn[0].pts[0];
      assert.ok(drawn[0].first, `${kind} in ${hand} is a separate stroke`);
      assert.ok(Math.hypot(x - off.x, y - off.y) < 0.15 * p.xh, `${kind} in ${hand}`);
      const [u, v] = drawn[0].pts[3];
      assert.ok((u - x) * off.dx + (v - y) * off.dy > 0, 'it carries on the way the letter was going');
    }
});

test('in script the drawing leaves from the last letter, not from a dot or a bar added afterwards', () => {
  for (const text of ['Still water', 'little', 'Betty', 'wit', 'Mitzi', 'fix'])
    for (const kind of ['koi', 'swift']) {
      const { letters, drawn } = sheet(kind, text, { hand: 'script' }),
        low = Math.max(...letters.map((s) => s.row)),
        right = Math.max(
          ...letters.filter((s) => s.row === low && s.sites.some((q) => q.kind === 'end')).map((s) => s.pts.at(-1)[0]),
        );
      assert.ok(Math.abs(drawn[0].pts[0][0] - right) < 0.4 * 4.7, `${text}: ${drawn[0].pts[0][0]} against ${right}`);
    }
});

test('the nib only opens where it is pulled', () => {
  each((kind, text, { drawn }) => {
    for (const s of drawn.filter((q) => !q.dot && !q.first)) {
      const fine = Math.min(...s.pts.map((q) => q[4]));
      assert.ok(fine > 0.07, `${kind}: a hairline of ${fine}`);
      s.pts.forEach((q, i) => {
        const a = s.pts[Math.max(0, i - 1)],
          b = s.pts[Math.min(s.pts.length - 1, i + 1)],
          along = (b[0] - a[0]) * s.pull[0] + (b[1] - a[1]) * s.pull[1];
        if (along < 0) assert.ok(q[4] < fine + 1e-6, `${kind} on ${text}: pressed while pushing`);
      });
    }
  });
});

test('apart from the line that joins them, the drawing stays off the words', () => {
  each((kind, text, { p, letters, drawn }) => {
    // sorted into squares, so that only the letters nearby need looking at
    const square = (x, y) => `${Math.floor(x)},${Math.floor(y)}`,
      ink = new Map();
    for (const q of letters.flatMap((s) => s.pts)) {
      const key = square(...q);
      if (!ink.has(key)) ink.set(key, []);
      ink.get(key).push(q);
    }
    for (const s of joins(kind) ? drawn.slice(1) : drawn)
      for (const [x, y, , , w] of s.pts)
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++)
            for (const [a, b] of ink.get(square(x + i, y + j)) || [])
              assert.ok(Math.hypot(a - x, b - y) > 0.09 * p.xh + w / 2, `${kind} runs into ${text}`);
  });
});

test('feathers keep apart, so transparent ink does not build up to black', () => {
  for (const kind of ['swan', 'swift', 'peacock', 'butterfly']) {
    const { p, drawn } = sheet(kind, 'Grace'),
      slot = palette(p).indexOf('teal'),
      cells = new Map();
    drawn
      .filter((s) => s.slot === slot)
      .forEach((s, n) => {
        for (let i = 1; i < s.pts.length; i++) {
          const [a, b] = [s.pts[i - 1], s.pts[i]],
            l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          for (let u = 0; u <= l; u += 0.03)
            for (let v = -b[4] / 2; v <= b[4] / 2; v += 0.03) {
              const x = a[0] + ((b[0] - a[0]) * u - (b[1] - a[1]) * v) / l,
                y = a[1] + ((b[1] - a[1]) * u + (b[0] - a[0]) * v) / l,
                key = `${Math.round(x / 0.06)},${Math.round(y / 0.06)}`;
              if (!cells.has(key)) cells.set(key, new Set());
              cells.get(key).add(n);
            }
        }
      });
    const all = [...cells.values()];
    assert.ok(all.filter((c) => c.size > 2).length < 0.01 * all.length, `${kind}: three feathers deep`);
    const twice = all.filter((c) => c.size > 1).length / all.length;
    assert.ok(twice < 0.12, `${kind}: ${(twice * 100).toFixed(1)}% is drawn twice`);
  }
});

test('they are drawn in a natural order: the body first, then feathers, and the gold last', () => {
  each((kind, text, { p, drawn }) => {
    const gold = palette(p).indexOf('gold');
    assert.equal(drawn[0].slot, 0);
    assert.ok(drawn.findIndex((s) => s.slot === gold) > drawn.findIndex((s) => s.slot && s.slot !== gold), kind);
  });
});

test('another arrangement varies the drawing a little', () => {
  for (const kind of KINDS.filter((k) => joins(k) || k === 'olive'))
    assert.ok(
      JSON.stringify(sheet(kind, 'Grace', { arrange: 1 }).drawn) !==
        JSON.stringify(sheet(kind, 'Grace', { arrange: 2 }).drawn),
      kind,
    );
});

test('a drawing can be performed from start to finish', () => {
  for (const kind of KINDS) {
    const m = perform(steady({ ornament: kind, ink: 'navy' }), 'Grace', 2);
    assert.ok(m.verts.every(Number.isFinite));
    assert.equal(m.tints.length, m.times.length * VERTS);
    assert.ok(m.dur > 15 && m.dur < 150, `${kind} takes ${m.dur.toFixed(0)}s`);
  }
});
