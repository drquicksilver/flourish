import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setLines } from '../../src/layout.js';
import { ROMAN_LETTERS } from '../../src/roman.js';
import { EXTREMES, steady } from './helpers.js';

const roman = (extra) => steady({ hand: 'roman', ...extra }),
  points = (p, text) => setLines(p, text, 2).strokes.flatMap((s) => s.pts),
  span = (list, k) => [Math.min(...list.map((q) => q[k])), Math.max(...list.map((q) => q[k]))];

test('there is a capital for every letter, at any setting', () => {
  assert.equal([...ROMAN_LETTERS].sort().join(''), "'ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  for (const [name, changes] of Object.entries(EXTREMES))
    for (const ch of ROMAN_LETTERS + ROMAN_LETTERS.toLowerCase()) {
      const { strokes } = setLines(roman(changes), `n${ch}n`, 2);
      assert.ok(strokes.length > 10, `${ch}, ${name}`);
      assert.ok(strokes.every((s) => s.pts.every((q) => q.every(Number.isFinite))), `${ch}, ${name}`); // prettier-ignore
    }
});

test('small letters are the same capitals, a little smaller, and they all stand on the line', () => {
  const p = roman();
  for (const ch of 'abcdefghiklmnoprstuvwxyz') {
    const [low, top] = span(points(p, ch), 1),
      [, tall] = span(points(p, ch.toUpperCase()), 1);
    assert.ok(low > -0.1 && low < 0.5, `${ch}: ${low}`);
    assert.ok(tall > top * 1.05 && tall < top * 1.4, `${ch}: ${top} and ${tall}`);
  }
});

test('stems are broad and crossbars fine', () => {
  const { strokes } = setLines(roman(), 'H', 2),
    broad = (s, upright) => {
      const a = ((45 + s.pts[0][2]) * Math.PI) / 180;
      return upright ? Math.cos(a) : Math.sin(a);
    };
  const [w, h] = [strokes[0], strokes.at(-1)];
  assert.ok(broad(w, true) > 2.5 * broad(h, false));
});

test('neighbouring letters keep apart', () => {
  for (const pair of ['HI', 'AV', 'LT', 'RY', 'TO', 'EE', 'QU', 'MM', 'CK']) {
    const { strokes } = setLines(roman(), pair, 2),
      [a, b] = [0, 1].map((L) => strokes.filter((s) => s.L === L).flatMap((s) => s.pts));
    const near = Math.min(...a.map(([x, y]) => Math.min(...b.map(([u, v]) => Math.hypot(u - x, v - y)))));
    assert.ok(near > 0.6, `${pair}: ${near.toFixed(2)}`);
  }
});
