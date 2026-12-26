import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SIGNS, isPoint } from '../../src/figures.js';
import { setLines as layOut } from '../../src/layout.js';
import { perform } from '../../src/performance.js';
import { HANDS, clean, unwritable } from '../../src/state.js';
import { EXTREMES, steady } from './helpers.js';

const hands = Object.keys(HANDS);
// without the gold lines that deco adds
const setLines = (...args) => {
  const m = layOut(...args);
  return { ...m, strokes: m.strokes.filter((s) => s.ch) };
};
const points = (list) => list.flatMap((s) => s.pts);
const span = (list, k) => [Math.min(...list.map((q) => q[k])), Math.max(...list.map((q) => q[k]))];

test('every sign can be written in every hand, whatever the settings', () => {
  assert.deepEqual(unwritable(SIGNS), []);
  for (const hand of hands)
    for (const [name, changes] of Object.entries(EXTREMES))
      for (const ch of SIGNS) {
        const { strokes } = setLines(steady({ hand, ...changes }), `n${ch}n`, 2);
        assert.ok(strokes.some((s) => s.L === 1), `${hand} ${ch}, ${name}`); // prettier-ignore
        assert.ok(strokes.every((s) => s.pts.length > 1 && s.pts.every((q) => q.every(Number.isFinite))), `${hand} ${ch}, ${name}`); // prettier-ignore
      }
});

test('letters are written just the same beside a sign', () => {
  for (const hand of hands) {
    const p = steady({ hand }),
      plain = setLines(p, 'Anna', 2).strokes,
      { strokes } = setLines(p, 'Anna!', 2);
    assert.deepEqual(strokes.filter((s) => s.L < 4).map((s) => s.pts), plain.map((s) => s.pts), hand); // prettier-ignore
  }
});

test('old-style figures rise and hang as letters do, and lining figures stand level', () => {
  for (const hand of hands) {
    const p = steady({ hand }),
      reach = (ch) => span(points(setLines(p, ch, 2).strokes), 1),
      low = (ch) => reach(ch)[0],
      high = (ch) => reach(ch)[1];
    if (['deco', 'roman', 'script'].includes(hand)) {
      for (const ch of '123456789') {
        assert.ok(Math.abs(low(ch) - low('0')) < 0.12 * p.xh, `${hand} ${ch}`);
        assert.ok(Math.abs(high(ch) - high('0')) < 0.12 * p.xh, `${hand} ${ch}`);
      }
    } else {
      for (const ch of '34579') assert.ok(low(ch) < low('0') - 0.3 * p.xh, `${hand} ${ch}`);
      for (const ch of '68') assert.ok(high(ch) > high('0') + 0.3 * p.xh, `${hand} ${ch}`);
      for (const ch of '12') assert.ok(Math.abs(high(ch) - high('0')) < 0.1 * p.xh, `${hand} ${ch}`);
    }
  }
});

test('figures and points stand clear of whatever is next to them', () => {
  for (const hand of hands)
    for (const text of ['1234567890', '24.12.2026', '“Oh, yes?”', 'No. 7; 8', '(1)', '£50', '11:47', 'Ta-da!', '4.1']) {
      const { strokes } = setLines(steady({ hand }), text, 9);
      for (const s of strokes)
        for (const t of strokes)
          if (t.L === s.L + 1 && (isPoint(s.ch) || isPoint(t.ch) || /[0-9]/.test(s.ch + t.ch))) {
            const near = Math.min(
              ...s.pts.map(([x, y]) => Math.min(...t.pts.map(([a, b]) => Math.hypot(a - x, b - y)))),
            );
            assert.ok(near > 0.4, `${hand}, ${text}: ${s.ch} and ${t.ch} are ${near.toFixed(2)} apart`);
          }
    }
});

test('straight quotation marks open before a word and close after it', () => {
  const p = steady({ hand: 'book' }),
    shape = (text) => setLines(p, text, 2).strokes.map((s) => s.pts);
  assert.deepEqual(shape('"Ah," she said'), shape('“Ah,” she said'));
  assert.equal(clean('"Yes!"'), '"Yes!"');
});

test('the first letter is still the first letter after a quotation mark', () => {
  const { strokes } = setLines(steady({ hand: 'book' }), '“Once” (upon) 1 & 2', 9),
    initials = strokes.filter((s) => s.initial).map((s) => s.ch);
  assert.deepEqual([...new Set(initials)], ['O', 'u', '1', '&', '2']);
});

test('signs survive accents, swashes, ornaments and the whole performance', () => {
  for (const hand of hands) {
    const p = steady({ hand, swash: 'many', ornament: 'composed', plan: 'border', lavish: 0.5 });
    for (const text of ['Zoë & André! / 24.12.2026', '7', '“¿Qué?”'])
      assert.ok(perform(p, text, 2).verts.every(Number.isFinite), `${hand}, ${text}`);
  }
});
