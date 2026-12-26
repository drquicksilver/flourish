import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INKS, PAPERS, SLIDERS, defaults } from '../../src/settings.js';
import { FOX, LONGEST, WORDS, clean, initial, lengthFor, merge, unwritable } from '../../src/state.js';

test('every default, and every paper, is within its slider', () => {
  const within = (key, value) => value >= SLIDERS[key].min && value <= SLIDERS[key].max;
  for (const [key, s] of Object.entries(SLIDERS)) {
    assert.ok(within(key, s.value), key);
    assert.equal(typeof s.format(s.value), 'string');
  }
  for (const { feel } of Object.values(PAPERS)) for (const key in feel) assert.ok(within(key, feel[key]), key);
  assert.ok(INKS[defaults().ink] && PAPERS[defaults().paper]);
});

test('typed text is reduced to what can be written', () => {
  assert.equal(clean('  Jules   Bean! 2026 @'), 'Jules Bean! 2026');
  assert.equal(clean('ệ@#'), '');
  assert.equal(clean('a'.repeat(100)).length, 60);
});

test('every ready-made text can be written', () => {
  for (const text of Object.keys(WORDS)) assert.deepEqual(unwritable(text), []);
});

test('a saved state comes back as it was', () => {
  const saved = initial(true);
  Object.assign(saved, { slot: 'B', text: 'Kate', view: 'two', cam: 'macro', rate: '.5' });
  Object.assign(saved.A, { slant: 12, join: true, ink: 'walnut' });
  assert.deepEqual(merge(initial(false), JSON.parse(JSON.stringify(saved))), saved);
});

test('the ready-made texts survive saving, although they are longer than a typed one may be', () => {
  for (const text of Object.keys(WORDS)) assert.equal(merge(initial(false), { text }).text, text);
});

test('numbers out of range are pulled back in', () => {
  const { A } = merge(initial(false), { A: { slant: 999, xh: -4 } });
  assert.equal(A.slant, SLIDERS.slant.max);
  assert.equal(A.xh, SLIDERS.xh.min);
});

test('nonsense is ignored', () => {
  const junk = { slot: 'C', text: 42, show: 'toString', view: 'constructor', cam: null, rate: '9' };
  junk.A = { slant: 'steep', angle: null, xh: NaN, ink: 'constructor', paper: '__proto__' };
  for (const saved of [junk, null, undefined, 7, 'x', [], { A: 3, B: null }])
    assert.deepEqual(merge(initial(false), saved), initial(false));
});

test('settings saved before there were capitals get the capital', () => {
  assert.equal(merge(initial(false), { text: FOX.toLowerCase() }).text, FOX);
});

test('line breaks do not count towards the length of a message', () => {
  const words = 'An invitation to the wedding of Elizabeth and Alexander Rose';
  assert.equal(words.length, LONGEST);
  for (const text of [words, words.replaceAll(' ', ' / '), `${words} /`, words.replace(' the ', ' / the ')]) {
    assert.equal(clean(text), text);
    assert.equal(clean(`${text} & so on`).replace(/[ /]+/g, ' ').trim(), words);
    assert.equal(merge(initial(false), { text }).text, text);
    assert.equal(lengthFor('book', text), text.length);
  }
  assert.equal(clean('a / '.repeat(60)).length, 30 * 4 - 3);
  // the ready-made texts are as long as they are, on however many lines
  for (const text of Object.keys(WORDS)) assert.equal(clean(text.replaceAll(' ', ' / ')), text.replaceAll(' ', ' / '));
});
