import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setLines } from '../../src/layout.js';
import { ORNAMENTS, ORNAMENT_GROUPS } from '../../src/ornament.js';
import { perform } from '../../src/performance.js';
import { palette } from '../../src/settings.js';
import { CARDS, CARD_ROWS, initial, merge } from '../../src/state.js';
import { EXTREMES, steady } from './helpers.js';

const LETTERS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'";
const span = (list, k) => [Math.min(...list.map((q) => q[k])), Math.max(...list.map((q) => q[k]))];

test('both hands have every letter, at any setting', () => {
  for (const hand of ['book', 'chancery'])
    for (const [name, changes] of Object.entries(EXTREMES))
      for (const ch of LETTERS) {
        const { strokes } = setLines(steady({ hand, ...changes }), `n${ch}n`, 2);
        assert.ok(strokes.length > 3, `${hand} ${ch}, ${name}`);
        assert.ok(
          strokes.every((s) => s.pts.every((q) => q.every(Number.isFinite))),
          `${hand} ${ch}, ${name}`,
        );
      }
});

test('small letters stand on the line and reach the same height, and tall ones go above it', () => {
  for (const hand of ['book', 'chancery']) {
    const p = steady({ hand }),
      ys = (ch) =>
        span(
          setLines(p, ch, 2).strokes.flatMap((s) => s.pts),
          1,
        );
    for (const ch of 'acemnorsuvwxz') {
      const [lo, hi] = ys(ch);
      assert.ok(
        lo > -0.05 && lo < 0.6 && hi < p.xh && hi > p.xh - 0.8,
        `${hand} ${ch}: ${lo.toFixed(2)} to ${hi.toFixed(2)}`,
      );
    }
    for (const ch of 'bdfhkl') assert.ok(ys(ch)[1] > 1.4 * p.xh, `${hand} ${ch}`);
    for (const ch of 'gpqy') assert.ok(ys(ch)[0] < -0.3 * p.xh, `${hand} ${ch}`);
  }
});

test('chancery slants and the book hand does not', () => {
  const lean = (hand) => {
    const { strokes } = setLines(steady({ hand }), 'l', 2),
      [x] = strokes[0].pts.filter((q) => q[1] < 2).slice(0, 1),
      top = strokes[0].pts.filter((q) => q[1] > 4 && q[1] < 5)[0];
    return top[0] - x[0];
  };
  assert.ok(Math.abs(lean('book')) < 0.1);
  assert.ok(lean('chancery') > 0.2);
});

test('with three inks, each line of chancery has its own, and they come round again', () => {
  const p = steady({ hand: 'chancery', ink: 'slate', ink2: 'rust', ink3: 'olive' }),
    { strokes } = setLines(p, 'One / two / three / four', 2);
  assert.deepEqual(palette(p), ['slate', 'rust', 'olive']);
  for (const s of strokes) assert.equal(s.slot, s.row % 3);
  // a third ink means nothing without a second
  assert.deepEqual(palette(steady({ ink: 'slate', ink3: 'olive' })), ['slate']);
  assert.equal(merge(initial(), { A: { ink3: 'rust' } }).A.ink3, 'rust');
  assert.equal(merge(initial(), { A: { ink3: 'toString' } }).A.ink3, 'none');
});

test('ruled ornaments keep off the words, whatever shape the lines make', () => {
  for (const ornament of ['candle', 'archive'])
    for (const [hand, text] of [
      ['book', 'By / Candlelight'],
      ['chancery', 'Whispers / in the / Archive'],
      ['chancery', 'Once / upon a / time'],
      ['book', 'Jo'],
      ['italic', 'gypsy / jumping / Ivy'],
      ['black', 'Poe'],
    ]) {
      const p = steady({ hand, ornament }),
        { strokes } = setLines(p, text, 2),
        words = strokes.filter((s) => !s.inOrder).flatMap((s) => s.pts),
        rules = strokes.filter((s) => s.inOrder),
        thread = ornament === 'candle' ? 2 * text.split(' / ').filter((line) => /^[CGOQ]/.test(line)).length : 0; // in a round initial
      assert.ok(rules.length > 10);
      for (const s of rules.slice(0, rules.length - thread))
        for (const [x, y, , , w] of s.pts)
          for (const [a, b] of words)
            assert.ok(
              Math.hypot(a - x, b - y) > 0.45 + w / 2,
              `${ornament} touches ${text} at ${x.toFixed(1)}, ${y.toFixed(1)}`,
            );
    }
});

test('an e that ends a piece in chancery runs on, if flourishes are wanted', () => {
  const reach = (flourish, text = 'Archive') =>
    span(
      setLines(steady({ hand: 'chancery', flourish }), text, 2).strokes.flatMap((s) => s.pts),
      0,
    )[1];
  assert.ok(reach(0.5) > reach(0) + 3);
  assert.equal(reach(0.5, 'Archives'), reach(0, 'Archives'));
  assert.ok(perform(steady({ hand: 'chancery', flourish: 0.5 }), 'Archive', 2).verts.every(Number.isFinite));
});

test('every ornament is in the menu once, and every card is in a row once', () => {
  assert.deepEqual(Object.values(ORNAMENT_GROUPS).flat().sort(), Object.keys(ORNAMENTS).sort());
  assert.deepEqual(Object.values(CARD_ROWS).flatMap(Object.keys).sort(), Object.keys(CARDS).sort());
});
