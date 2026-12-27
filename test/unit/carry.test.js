import assert from 'node:assert/strict';
import { test } from 'node:test';
import { steer } from '../../src/carry.js';
import { CARDS } from '../../src/cards.js';
import { setLines } from '../../src/layout.js';
import { DRAWINGS, joins } from '../../src/offhand.js';
import { defaults } from '../../src/settings.js';
import { nibAngle } from '../../src/geometry.js';

const settings = (more) => ({ ...defaults(), drift: 0.1, lines: 0, flourish: 0, ink2: 'none', ...more });
const HANDS = ['script', 'italic', 'book', 'uncial', 'chancery', 'black', 'roman', 'deco'];

// Along the parts of a stroke that were added to it, and a little way into the letter: the most sudden change of
// direction, in radians, and of breadth, in nib widths, within a tenth of an x-height
function jolts(p, s, plain) {
  const own = new Set(plain.map(([x, y]) => `${x.toFixed(4)},${y.toFixed(4)}`)),
    step = 0.1 * p.xh,
    even = [s.pts[0]];
  for (const q of s.pts) if (Math.hypot(q[0] - even.at(-1)[0], q[1] - even.at(-1)[1]) >= step) even.push(q);
  const isOwn = even.map(([x, y]) => own.has(`${x.toFixed(4)},${y.toFixed(4)}`)),
    heading = (i) => Math.atan2(even[i + 1][1] - even[i][1], even[i + 1][0] - even[i][0]);
  let turn = 0,
    width = 0;
  for (let i = 1; i < even.length - 1; i++) {
    // what the letter does by itself is its own affair, and so is a drawing once it is well away: a heart has a point
    if (isOwn[i - 1] && isOwn[i] && isOwn[i + 1]) continue;
    if (!isOwn.slice(Math.max(0, i - 15), i + 16).some(Boolean)) continue;
    const change = heading(i) - heading(i - 1);
    turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(change), Math.cos(change))));
    const broad = (i) =>
      s.pointed ? even[i][4] : (1 - (even[i][4] || 0)) * Math.max(0.1, Math.abs(Math.sin(heading(i) - nibAngle(p, even[i][2] ?? s.turn ?? 0)))); // prettier-ignore
    width = Math.max(width, Math.abs(broad(i) - broad(i - 1)));
  }
  return { turn, width };
}
// a broad nib's line changes quickly by itself when it turns, as it does within the letters
function smooth(s, turn, width, name) {
  assert.ok(turn < 0.9, `${name}: ${s.ch} turns by ${turn.toFixed(2)} at once`);
  assert.ok(width < (s.pointed ? 0.25 : 0.6), `${name}: ${s.ch} changes breadth by ${width.toFixed(2)} at once`);
}
const grownFrom = (p, text) => {
  const plain = setLines({ ...p, ornament: 'none' }, text, 2).strokes.filter((s) => s.row !== undefined && !s.ink),
    drawn = setLines(p, text, 2).strokes.filter((s) => s.swashed);
  // letters may be moved to make room for an ornament, but a stroke keeps its own points
  return drawn.map((s) => ({ s, own: s.upright.map(s.put), plain }));
};

test('what grows from a letter is the same stroke, and nothing about it changes suddenly', () => {
  for (const hand of HANDS)
    for (const text of ['Daphne', 'Honeysuckle', 'Evening / Primrose', 'Young / Magnolia', 'Rose'])
      for (const arrange of [1, 4]) {
        const p = settings({ hand, arrange, ornament: 'geometric', shape: 'grown', rule: 'single', lavish: 0.7 }),
          name = `${text} in ${hand}, ${arrange}`,
          grown = grownFrom(p, text);
        assert.ok(grown.length >= 1, `nothing grows from ${name}`);
        for (const { s, own } of grown) {
          const { turn, width } = jolts(p, s, own);
          smooth(s, turn, width, name);
        }
      }
});

test('nor in the drawings that grow out of the last letter', () => {
  for (const ornament of Object.keys(DRAWINGS).filter(joins))
    for (const [hand, text] of [
      ['italic', 'Cheers'],
      ['script', 'Nectar'],
      ['uncial', 'Voyage'],
      ['book', 'Primrose'],
      ['black', 'Long'],
      ['chancery', 'Bird'],
    ]) {
      // prettier-ignore
      const p = settings({ hand, ornament }),
        [one, ...more] = grownFrom(p, text);
      assert.ok(one && !more.length, `${ornament} is not joined to ${text} in ${hand}`);
      const { turn, width } = jolts(p, one.s, one.own);
      smooth(one.s, turn, width, `${ornament} from ${text} in ${hand}`);
    }
});

test('and every set piece that ought to be joined is', () => {
  for (const [key, { set, text }] of Object.entries(CARDS))
    if (joins(set.ornament) || set.shape === 'grown')
      assert.ok(setLines({ ...defaults(), ...set }, text, 1.5).strokes.some((s) => s.swashed), key); // prettier-ignore
});

test('steering changes how tightly it turns only by degrees', () => {
  const way = steer({ x: 0, y: 0, heading: -2, bend: 0 }, [[-2, -1], [-4, 0], [-4, 2]], { curl: 1 }), // prettier-ignore
    bends = way.pts.slice(2).map((q, i) => {
      const [a, b] = [way.pts[i], way.pts[i + 1]],
        d = Math.atan2(q[1] - b[1], q[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
      return Math.atan2(Math.sin(d), Math.cos(d)) / 0.03;
    });
  for (let i = 1; i < bends.length; i++) assert.ok(Math.abs(bends[i] - bends[i - 1]) < 0.4, `${i}: ${bends[i - 1]} to ${bends[i]}`); // prettier-ignore
});
