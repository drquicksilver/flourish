import assert from 'node:assert/strict';
import { test } from 'node:test';
import { perform } from '../../src/performance.js';
import { INKS, INK_GROUPS, PAPERS, defaults, isDark, paints, palette } from '../../src/settings.js';
import { initial, merge } from '../../src/state.js';
import { contrast, tint } from '../../src/tint.js';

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
    if (ink.sheen) assert.ok(ink.sheen.length === 4 && ink.glint.length === 3 && ink.scatter >= 0, key);
    assert.ok(!(ink.hold < 0 || ink.hold >= 1), key);
  }
});

test('a saved second ink is only kept if it exists', () => {
  assert.equal(merge(initial(), { A: { ink2: 'gold' } }).A.ink2, 'gold');
  assert.equal(merge(initial(), { A: { ink2: 'none' } }).A.ink2, 'none');
  assert.equal(merge(initial(), { A: { ink2: 'toString' } }).A.ink2, 'none');
});

test('metals and lustres show on every dark sheet', () => {
  for (const key of [...INK_GROUPS.Metals, ...INK_GROUPS.Lustres])
    for (const paper of Object.keys(PAPERS).filter(isDark))
      assert.ok(contrast(INKS[key], paper, 0.8) > 1.8, `${key} on ${paper}: ${contrast(INKS[key], paper, 0.8)}`);
});

test('clear inks fail on dark sheets, as they should', () => {
  for (const key of ['black', 'gall', 'walnut', 'claret', 'teal'])
    assert.ok(contrast(INKS[key], 'card', 0.8) < 1.3, key);
});

test('pearl is a whisper on white and bright on black', () => {
  assert.ok(contrast(INKS.pearl, 'smooth', 0.8) < 1.4);
  assert.ok(contrast(INKS.pearl, 'card', 0.8) > 5);
});

test('vermilion lets some of the paper through', () => {
  const [white, black] = ['smooth', 'card'].map((paper) => tint(INKS.red, paper, 0.8)[0]);
  assert.ok(white > black * 1.1 && white < black * 2, `${white} against ${black}`);
});

test('every ink is in one group, and the groups are in the order of the inks', () => {
  assert.deepEqual(Object.values(INK_GROUPS).flat().sort(), Object.keys(INKS).sort());
  const group = (key) => Object.values(INK_GROUPS).findIndex((keys) => keys.includes(key)),
    order = Object.keys(INKS).map(group);
  assert.deepEqual(order, [...order].sort());
  // a heading goes before the first ink of its group
  for (const keys of Object.values(INK_GROUPS))
    assert.equal(
      keys[0],
      Object.keys(INKS).find((key) => keys.includes(key)),
    );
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
