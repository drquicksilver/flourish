import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALPHABET } from '../../src/letters.js';
import { contexts, setWord } from '../../src/layout.js';
import { pairGap } from '../../src/spacing.js';
import { EXTREMES, inked, steady } from './helpers.js';

const gap = (pair, p = steady()) => {
  const [a, b] = contexts(pair);
  return pairGap(p, pair[0], pair[1], a, b);
};

test('straight sides need the most room, and round sides the least', () => {
  assert.ok(gap('nn') > gap('no'));
  assert.ok(gap('no') > gap('oo'));
});

test('two straight stems stand about as far apart as the stems inside an n', () => {
  const p = steady({ space: 1 });
  assert.ok(Math.abs(gap('nn', p) - p.width * p.xh) < 0.2);
});

test('open and diagonal letters close up', () => {
  for (const pair of ['ra', 'ro', 're', 'oz', 'sz', 'zz', 'vo', 've']) assert.ok(gap(pair) < gap('nn') - 0.5, pair);
  for (const pair of ['AV', 'VA', 'LT', 'TA', 'PA']) assert.ok(gap(pair) < gap('HH') - 0.5, pair);
});

test('a small letter tucks part of the way under a capital arm', () => {
  assert.ok(gap('To') < gap('Ho'));
  assert.ok(gap('Vo') < gap('Ho'));
});

test('spacing follows the sliders, and going back gives the first answer', () => {
  const before = gap('ra');
  assert.ok(gap('ra', steady({ space: 1.4 })) > before);
  assert.notEqual(gap('ra', steady({ slant: 18 })), before);
  assert.notEqual(gap('AV', steady({ cap: 1.7 })), gap('AV'));
  assert.equal(gap('ra'), before);
});

for (const [name, changes] of Object.entries(EXTREMES))
  test(`no two letters run into each other: ${name}`, () => {
    const p = steady(changes),
      clashes = [];
    for (const a of ALPHABET)
      for (const b of ALPHABET) {
        if (/[A-Z]/.test(b) && /[a-z]/.test(a)) continue; // a capital inside a word isn't something we set
        const { strokes } = setWord(p, a + b);
        const first = inked(
          strokes.filter((s) => s.L === 0 && !s.bar),
          p,
        );
        const second = inked(
          strokes.filter((s) => s.L === 1 && !s.bar),
          p,
        );
        if ([...second].some((cell) => first.has(cell))) clashes.push(a + b);
      }
    assert.deepEqual(clashes, []);
  });
