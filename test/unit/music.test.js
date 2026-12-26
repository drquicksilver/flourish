import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CARDS } from '../../src/cards.js';
import { setLines } from '../../src/layout.js';
import { perform } from '../../src/performance.js';
import { fromCard, readPiece } from '../../src/piece.js';
import { cleanFor, initial, merge } from '../../src/state.js';
import { asTune, isTune, readTune, spell, tuneName } from '../../src/tune.js';
import { steady } from './helpers.js';

const p = steady({ hand: 'music', ornament: 'none' });
const events = (text) => readTune(text).map((part) => part.bars.flatMap((bar) => bar.events));

test('the heading gives the clef, the key and the time, and any of them can be left out', () => {
  const head = (text) => readTune(text).map(({ clef, key, time }) => [clef, key, time]);
  assert.deepEqual(head('bass Bb 6/8: A,'), [['bass', -2, '6/8']]);
  assert.deepEqual(head('F#m C|: A'), [['treble', 3, 'C|']]);
  assert.deepEqual(head('3/4: A'), [['treble', 0, '3/4']]);
  assert.deepEqual(head('D 4/4: A & bass: D,'), [['treble', 2, '4/4'], ['bass', 2, '4/4']]); // prettier-ignore
  assert.deepEqual(head('A B c'), [['treble', 0, null]]);
  assert.equal(tuneName('Bb 6/8: A'), 'Tune in B♭');
  assert.equal(tuneName('treble F#m: A'), 'Tune in F♯ minor');
});

test('a length is spelled with notes and dots that exist', () => {
  assert.deepEqual(spell(3), [{ base: 2, dots: 1 }]);
  assert.deepEqual(spell(3.5), [{ base: 2, dots: 2 }]);
  assert.deepEqual(spell(0.75), [{ base: 0.5, dots: 1 }]);
  assert.deepEqual(spell(5), [{ base: 4, dots: 0 }, { base: 1, dots: 0 }]); // prettier-ignore
  const [[one, two]] = events('A5');
  assert.ok(one.ties && two.tied);
});

test('notes are where they should be on the stave', () => {
  const steps = (text) => events(text)[0].map((e) => e.notes.map((n) => n.step));
  assert.deepEqual(steps("C c C, c' [EGB]"), [[28], [35], [21], [42], [30, 32, 34]]);
  const heads = (text) => {
    prepared(text);
    return prepared(text).map((n) => n.y);
  };
  const prepared = (text) => {
    setLines(p, text, 2);
    const parts = readTune(text);
    return parts.flatMap((part) => part.bars.flatMap((bar) => bar.events.flatMap((e) => e.notes.map((n) => ({ y: (n.step - (part.clef === 'bass' ? 18 : 30)) / 2 }))))); // prettier-ignore
  };
  assert.deepEqual(heads('treble: E F f'), [0, 0.5, 4]);
  assert.deepEqual(heads('bass: G,, A, C'), [0, 4, 5]);
});

test('notes that touch share a beam, and a space or a bar line ends it', () => {
  const groups = (text) => events(text)[0].map((e) => e.group);
  const same = (list) => list.map((g, i) => +(g === list[i - 1])).slice(1);
  assert.deepEqual(same(groups('AB cd|ef')), [1, 0, 1, 0, 1]);
  assert.deepEqual(same(groups('A/B/z/B/')), [1, 0, 0]);
});

test('triplets and dotted pairs share out their time', () => {
  assert.ok(Math.abs(events('(3ABC')[0].reduce((a, e) => a + e.length, 0) - 2) < 1e-9);
  const pair = (text) => events(text)[0].map((e) => [e.base, e.dots, e.length]);
  assert.deepEqual(pair('A>B'), [[1, 1, 1.5], [0.5, 0, 0.5]]); // prettier-ignore
  assert.deepEqual(pair('A<B'), [[0.5, 0, 0.5], [1, 1, 1.5]]); // prettier-ignore
});

test('repeats and double bars end up on the right bars', () => {
  const marks = (text) => readTune(text)[0].bars.map((bar) => [bar.opens, bar.closes]);
  assert.deepEqual(marks('|: A2 | B2 :| c2 || d2 |]'), [['|:', '|'], ['', ':|'], ['', '||'], ['', '|]']]); // prettier-ignore
  assert.deepEqual(marks('A2 :: B2 :|'), [['', ':|'], ['|:', ':|']]); // prettier-ignore
  assert.deepEqual(marks('A2 :| |: B2'), [['', ':|'], ['|:', '']]); // prettier-ignore
});

test('the staves are ruled first, five lines at a time', () => {
  const { strokes, rows } = setLines(p, CARDS.minuet.text, 1.5),
    ruled = strokes.filter((s) => s.rake);
  assert.equal(rows, 2);
  assert.equal(ruled.length, 4);
  assert.deepEqual(strokes.slice(0, 4), ruled);
  assert.ok(ruled.every((s) => s.rake.length === 5));
  // and all five are inked together
  const m = perform(p, 'treble: C', 2),
    first = m.lay.strokes[0].q.length - 1;
  for (let i = 0; i < 5; i++) assert.equal(m.times[i], m.times[0]);
  assert.ok(m.times[5] > m.times[0] && m.times.length > first * 5);
});

test('ink is laid in order, and stays on the page', () => {
  for (const key of ['ode', 'minuet', 'turca', 'syne']) {
    const { text, settings } = readPiece(fromCard(CARDS[key]));
    assert.equal(text, CARDS[key].text);
    for (const aspect of [0.6, 1.5, 4]) {
      const m = perform(settings, text, aspect);
      assert.ok(m.verts.every(Number.isFinite), key);
      assert.ok(m.times.every((t, i) => !i || t >= m.times[i - 1]), key); // prettier-ignore
      assert.ok(m.dur < 120, `${key} takes ${m.dur.toFixed(0)}s`);
    }
  }
});

test('lines of music keep clear of each other', () => {
  const { strokes, rows } = setLines(p, "treble: C, D, G,, A,, | a' c'' g' f' $ a' c'' a' b' | (C, D,) .G,, HA,,", 1);
  assert.ok(rows >= 2);
  const reach = Array.from({ length: rows }, (_, r) => {
    const ys = strokes.filter((s) => s.row === r).flatMap((s) => s.pts.map((q) => q[1]));
    return [Math.min(...ys), Math.max(...ys)];
  });
  for (let r = 1; r < rows; r++) assert.ok(reach[r][1] < reach[r - 1][0], `line ${r}`);
});

test('nothing that can be typed breaks it', () => {
  const bits = ['A', 'b', "c'", 'D,', '^', '_', '=', '2', '3/2', '/', '//', '|', '|:', ':|', '||', '|]', '::', '(', ')', '(3', '-', '>', '<', '[', ']', '[CEG]', 'z', 'z4', ' ', '$', '.', 'H', '&', ':', '#', '19', 'bass Eb 6/8:', 'x']; // prettier-ignore
  let seed = 7;
  const pick = (n) => (seed = (seed * 48271) % 2147483647) % n;
  for (let i = 0; i < 400; i++) {
    const text = Array.from({ length: 1 + pick(24) }, () => bits[pick(bits.length)]).join('');
    const { strokes, pitch } = setLines(p, text, 1.6);
    assert.ok(strokes.length && Number.isFinite(pitch), text);
    assert.ok(strokes.every((s) => s.pts.length > 1 && s.pts.every((q) => q.every(Number.isFinite))), text); // prettier-ignore
  }
  for (const text of ['', ':', 'Merry Christmas', '|', '&']) assert.ok(setLines(p, text, 2).strokes.length, text);
});

test('a tune is told from words, and kept when it is saved', () => {
  assert.ok(isTune('treble G 3/4: A') && isTune('bass: A') && isTune('C|: A'));
  assert.ok(!isTune('Bach: a tune') && !isTune('Merry Christmas') && !isTune(': A'));
  assert.equal(asTune('AB c2 | é d'), 'treble: AB c2 | d');
  assert.equal(asTune('???'), '');
  assert.equal(cleanFor('book', 'A/B!'), 'A/B!');
  const saved = initial(false);
  saved.A.hand = 'music';
  saved.text = "Am 2/4: B/A/^G/A/ | c'2";
  const back = merge(initial(false), JSON.parse(JSON.stringify(saved)));
  assert.equal(back.text, saved.text);
  assert.equal(back.A.hand, 'music');
  // music without a tune would have nothing to write
  assert.equal(merge(initial(false), { A: { hand: 'music' }, text: 'Kate' }).A.hand, 'italic');
});
