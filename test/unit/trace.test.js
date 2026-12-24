import assert from 'node:assert/strict';
import { test } from 'node:test';
import { perform } from '../../src/performance.js';
import { speedTrace } from '../../src/trace.js';
import { pairSheet } from '../../tools/pair-sheet.js';
import { steady } from './helpers.js';

test('the speed graph has one closed shape per stroke, inside its box', () => {
  const m = perform(steady(), 'minimum', 3),
    d = speedTrace(m.path, m.dur, 500);
  const lifts = m.path.filter((row, i) => row[4] >= 0 && !(m.path[i - 1]?.[4] >= 0)).length;
  assert.equal(d.match(/M/g).length, lifts);
  assert.equal(d.match(/Z/g).length, lifts);
  for (const [, x, y] of d.matchAll(/[ML](\S+) ([\d.]+)/g)) assert.ok(+x >= 0 && +x <= 500 && +y >= 0 && +y <= 52);
});

test('the pair sheet draws a word for each word it is given', () => {
  assert.equal(pairSheet('AV To/ra').match(/<path/g).length, 3);
});
