import assert from 'node:assert/strict';
import { test } from 'node:test';
import { perform } from '../../src/performance.js';
import { INKS, defaults } from '../../src/settings.js';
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
