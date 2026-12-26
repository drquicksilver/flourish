import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS } from '../../src/state.js';
import { defaults, palette } from '../../src/settings.js';
import { perform } from '../../src/performance.js';
import { makePiece, readPiece, preparePiece, fitPiece, fromBench, variation } from '../../src/piece.js';

const make = (text, p = defaults()) => makePiece(text, p, 1.4, 'bounded-ink-v1');
const roundTrip = (piece) => readPiece(JSON.stringify(piece));
const compare = (m, n) => {
  assert.equal(m.lay.rows, n.lay.rows);
  for (const key of ['times', 'verts', 'slots', 'tints'])
    assert.ok(Buffer.from(m[key].buffer).equals(Buffer.from(n[key].buffer)), key);
};

test('every composed card replays the original pen and ink inputs from JSON', () => {
  for (const { text, set } of Object.values(CARDS).filter((c) => c.set.ornament === 'composed')) {
    const p = { ...defaults(), ...set };
    const saved = roundTrip(make(text, p));
    const output = preparePiece(saved);
    compare(perform(p, text, 1.4), output.model);
    assert.deepEqual(output.palette, palette(p));
    assert.deepEqual(output.settings, p);
    assert.equal(output.finish, 'bounded-ink-v1');
  }
});

test('personal text survives style changes and the page fits without reflow', () => {
  const text = 'For O’Neil\nWith love';
  for (const key of ['graceful', 'stillness', 'harvesting']) {
    const p = { ...defaults(), ...CARDS[key].set, plan: 'surprise', arrange: 7 };
    const piece = make(text, p);
    p.arrange = 19;
    const saved = roundTrip(piece);
    assert.equal(saved.text, text);
    assert.equal(saved.settings.arrange, 7);
    assert.notEqual(saved.settings.plan, 'surprise');
    assert.ok(Object.isFrozen(saved.settings));
    for (const [w, h] of [
      [390, 844],
      [1366, 768],
    ]) {
      const box = fitPiece(saved, w, h);
      assert.ok(box.width <= w && box.height <= h && Math.abs(box.width / box.height - 1.4) < 1e-10);
    }
    compare(perform({ ...p, arrange: 7 }, "For O'Neil/With love", 1.4), preparePiece(saved).model);
  }
});

test('invalid drafts and incompatible recipes fail before drawing', () => {
  for (const text of ['', 'A//B', 'A\n ', 'Zoë', 'A!', 'x'.repeat(61), null]) assert.throws(() => make(text));
  const piece = make('Grace');
  for (const change of [
    { version: 2 },
    { engine: 'future' },
    { aspect: 0 },
    { aspect: null },
    { finish: 'dry' },
    { other: true },
    { text: 'A!' },
  ])
    assert.throws(() => roundTrip({ ...piece, ...change }));
  for (const change of [
    { ink: 'gone' },
    { arrange: 1.5 },
    { hand: ['script'] },
    { join: 1 },
    { bleed: -1 },
    { tempo: undefined },
    { ornament: 'composed', plan: 'surprise' },
  ])
    assert.throws(() => roundTrip({ ...piece, settings: { ...piece.settings, ...change } }));
  assert.equal(roundTrip(makePiece('Grace', defaults(), 1.4, 'flat-v1')).finish, 'flat-v1');
});

test('bench import requires exact wording and a slot, and variation replays from the saved base', () => {
  const state = { text: 'Happy th Zo', A: defaults(), B: { ...defaults(), ...CARDS.stillness.set, arrange: 99 } };
  const capture = (slot, raw) => fromBench(state, slot, raw, 1.4, 'bounded-ink-v1');
  assert.throws(() => capture('B', 'Happy 30th, Zoë!'));
  assert.throws(() => capture(undefined, 'Jane'));
  assert.throws(() => capture('B'));
  const base = capture('B', 'Jane');
  const next = variation(base, 1);
  assert.equal(next.settings.arrange, 1);
  assert.equal(next.settings.plan, 'pair');
  assert.equal(next.text, 'Jane');
  assert.deepEqual(variation(next, -1), base);
  assert.deepEqual(variation(base, 99), base);
  assert.notDeepEqual(preparePiece(base).model.times, preparePiece(next).model.times);
  compare(preparePiece(next).model, preparePiece(variation(roundTrip(base), 1)).model);
  assert.equal(base.settings.arrange, 99);
  assert.throws(() => readPiece(JSON.stringify(state)));
});
