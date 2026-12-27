import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fromCard, readPiece } from '../../src/piece.js';
import { INKS, PAPERS, PLAIN, isDark, paperOf } from '../../src/settings.js';
import { contrast } from '../../src/tint.js';

test('every paper is fully described', () => {
  for (const [key, paper] of Object.entries(PAPERS)) {
    assert.ok(paper.label, key);
    assert.ok(paper.colour.length === 3 && paper.colour.every((v) => v > 0 && v < 1), key);
    assert.deepEqual(
      Object.keys(paper.feel).sort(),
      ['bleed', 'soak', 'tooth'],
      `${key} must set what the last one set`,
    );
    for (const own of Object.keys(paper))
      assert.ok(own in PLAIN || ['label', 'colour', 'feel'].includes(own), `${key}: ${own} means nothing`);
    const { reach, carry, steps } = paperOf(key);
    assert.ok(reach >= 0 && reach <= 1 && carry > 0 && carry <= 1 && steps >= 30, key);
  }
});

test('every paper suits an ink that shows on it', () => {
  for (const [key, { suits }] of Object.entries(PAPERS)) {
    assert.ok(suits.length > 1 && suits.every((ink) => INKS[ink]), key);
    assert.ok(contrast(INKS[suits[0]], key, 0.8) > 2.5, `${suits[0]} on ${key}: ${contrast(INKS[suits[0]], key, 0.8)}`);
  }
});

test('there is an ink to be seen on every paper', () => {
  for (const key of Object.keys(PAPERS)) assert.ok(!isDark(key) || Object.values(INKS).some((ink) => ink.opaque), key);
  assert.ok(isDark('indigo') && !isDark('kraft'));
});

test('a piece remembers its paper', () => {
  for (const [paper, { feel }] of Object.entries(PAPERS)) {
    const { settings, notes } = readPiece(fromCard({ label: 'x', text: 'ink', set: { paper, ...feel } }));
    assert.equal(settings.paper, paper);
    assert.deepEqual(notes, []);
  }
});
