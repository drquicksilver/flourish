import assert from 'node:assert/strict';
import { test } from 'node:test';
import { perform } from '../../src/performance.js';
import { INKS, PAPERS, defaults, isDark, paints, palette } from '../../src/settings.js';
import { initial, merge } from '../../src/state.js';

const write = (text, changes) => perform({ ...defaults(), drift: 0, flourish: 0, ...changes }, text, 1.6);

test('one ink writes everything unless a second is chosen', () => {
  assert.deepEqual([...new Set(write('one two', {}).slots)], [0]);
});

for (const hand of ['italic', 'script'])
  test(`${hand}: a second ink takes every other word`, () => {
    const m = write('mary her mary', { hand, ink2: 'crimson' }),
      runs = [...m.slots].filter((v, i, all) => v !== all[i - 1]);
    assert.deepEqual(runs, [0, 1, 0]);
  });

test('the pen is dipped before it changes ink', () => {
  // the ordinary pause between words is short; going to the inkwell takes much longer
  const plain = write('i i', {}),
    two = write('i i', { ink2: 'red' }),
    at = two.slots.indexOf(1);
  const pause = (m) => m.times[at] - m.times[at - 1];
  assert.ok(pause(two) > pause(plain) + 0.5, `${pause(two)} against ${pause(plain)}`);
});

test('every ink is fully described', () => {
  for (const [key, ink] of Object.entries(INKS)) {
    assert.ok(ink.label, key);
    assert.equal(ink.absorb.length, 3, key);
    assert.ok(ink.pale >= 0 && ink.pale < 1, key);
    if (ink.opaque) assert.equal(ink.body.length, 3, `${key} is opaque, so it needs a colour of its own`);
  }
});

test('a saved second ink is only kept if it exists', () => {
  assert.equal(merge(initial(), { A: { ink2: 'gold' } }).A.ink2, 'gold');
  assert.equal(merge(initial(), { A: { ink2: 'none' } }).A.ink2, 'none');
  assert.equal(merge(initial(), { A: { ink2: 'toString' } }).A.ink2, 'none');
});

test('metals show on every dark sheet, and say how they shine', () => {
  const bright = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2],
    metals = Object.entries(INKS).filter(([, ink]) => ink.metal);
  assert.ok(metals.length >= 10);
  for (const [key, { body, glint = [1, 0.8, 0.42], turn }] of metals)
    for (const paper of Object.keys(PAPERS).filter(isDark)) {
      // half lit, as the shader has it, with half a glint
      const lit = (c) => bright(c.map((v, i) => v * 0.9 + glint[i] * 0.4)),
        ratio = (Math.min(...[body, turn].filter(Boolean).map(lit)) + 0.05) / (bright(PAPERS[paper].colour) + 0.05);
      assert.ok(ratio > 3, `${key} on ${paper}: ${ratio.toFixed(1)}`);
    }
});

test('on a dark sheet the inks an ornament brings give way to metals, but not the ones that were chosen', () => {
  for (const ornament of ['roses', 'holly', 'knots', 'candle', 'archive', 'geometric', 'swan'])
    for (const paper of ['card', 'indigo']) {
      const p = { ...defaults(), ink: 'silver', ornament, paper };
      assert.ok(
        paints(p).every((ink) => ink.opaque),
        `${ornament} on ${paper}`,
      );
      assert.deepEqual(
        paints({ ...p, paper: 'smooth' }),
        palette(p).map((key) => INKS[key]),
      );
    }
  assert.deepEqual(paints({ ...defaults(), ink: 'black', ink2: 'claret', paper: 'card' }), [INKS.black, INKS.claret]);
});
