import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advice } from '../../src/advice.js';
import { INKS, PAPERS, defaults } from '../../src/settings.js';

const p = (paper, ink, more) => ({ ...defaults(), paper, ...PAPERS[paper].feel, ink, ...more });

test('an ink that shows needs no advice, unless the paper was just chosen', () => {
  assert.equal(advice(p('smooth', 'black')), '');
  assert.match(advice(p('smooth', 'black'), true), /^Hot-pressed paper suits iron gall, with vermilion or gold/);
  assert.equal(advice(p('smooth', 'gall'), true), '');
  assert.equal(advice(p('vellum', 'red'), true), '');
});

test('advice follows the strength of the ink', () => {
  assert.equal(advice(p('smooth', 'fawn', { dark: 0.15 })), 'Fawn may be faint on hot-pressed paper at this strength.');
  assert.equal(advice(p('smooth', 'fawn', { dark: 0.8 })), '');
});

test('an ink that is good for ornament but not for lettering is told apart from one that is good for neither', () => {
  assert.equal(
    advice(p('kraft', 'copper')),
    'Copper is subtle on kraft paper. Try iron gall for the lettering and copper for decoration.',
  );
  assert.match(advice(p('card', 'black')), /^Black may hardly show on black card. Try silver for the lettering, with /);
});

test('advice never recommends the ink it warns about for lettering', () => {
  for (const paper of Object.keys(PAPERS))
    for (const ink of Object.keys(INKS))
      for (const dark of [0.15, 0.8, 1.6])
        assert.ok(
          !advice(p(paper, ink, { dark })).includes(`Try ${INKS[ink].label.toLowerCase()} for the lettering`),
          `${ink} on ${paper}`,
        );
});
