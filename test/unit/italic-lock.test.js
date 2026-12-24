// Italic is finished work. This compares it with a saved copy, so changes made for other hands can't alter it.
// If you mean to change italic, run: UPDATE_LOCK=1 npm test
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { perform } from '../../src/performance.js';
import { defaults } from '../../src/settings.js';
import { FOX } from '../../src/state.js';

const file = new URL('italic-lock.json', import.meta.url);
const CASES = [
  [FOX, {}],
  ['ABCDEFGHIJKLM NOPQRSTUVWXYZ', { flourish: 0 }],
  ['Jules Bean', { arrange: 2, flourish: 1 }],
  ['affluent minimum fjord', { join: true, drift: 1, slant: 14, dip: 40 }],
];
const sample = ([text, changes]) => {
  const m = perform({ ...defaults(), ...changes }, text, 2);
  const round = (v) => Math.round(v * 1000) / 1000;
  const verts = [];
  for (let i = 0; i < m.verts.length; i += 4 * 211) verts.push(...m.verts.slice(i, i + 4));
  return { text, steps: m.times.length, seconds: round(m.dur), verts: verts.map(round) };
};

test('italic is exactly as it was', () => {
  const now = CASES.map(sample);
  if (process.env.UPDATE_LOCK) return writeFileSync(file, `${JSON.stringify(now)}\n`);
  JSON.parse(readFileSync(file, 'utf8')).forEach((was, i) => {
    assert.equal(now[i].steps, was.steps, was.text);
    assert.ok(Math.abs(now[i].seconds - was.seconds) < 0.01, was.text);
    assert.equal(now[i].verts.length, was.verts.length);
    was.verts.forEach((v, j) => assert.ok(Math.abs(v - now[i].verts[j]) < 0.005, `${was.text}: value ${j}`));
  });
});
