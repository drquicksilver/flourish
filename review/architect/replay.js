// Compare three potential snapshot boundaries without requiring a browser.
import { initial, merge } from '../../src/state.js';
import { perform } from '../../src/performance.js';
import assert from 'node:assert/strict';
const st = initial(false);
Object.assign(st.B, { hand: 'script', join: false, ornament: 'composed', plan: 'meadow', theme: 'water', arrange: 7 });
st.text = 'With love from Jules';
st.slot = 'B';
const aspect = 3;
const bytes = (o) => Buffer.byteLength(JSON.stringify(o));
const recipe = { version: 1, text: st.text, A: st.A, B: st.B, slot: st.slot, aspect };
const original = perform(st.B, st.text, aspect);
const parsed = JSON.parse(JSON.stringify(recipe));
const restored = merge(initial(false), parsed);
for (const ratio of [parsed.aspect, 0.7]) {
  const m = perform(restored[restored.slot], restored.text, ratio);
  console.log({
    ratio,
    rows: m.lay.rows,
    steps: m.times.length,
    recipe: bytes(recipe),
    pointsOnly: bytes(m.lay.strokes.map((s) => s.pts)),
    buffers: [m.verts, m.tints, m.times, m.slots].reduce((s, v) => s + v.byteLength, 0),
  });
  if (ratio === aspect)
    for (const key of ['verts', 'times', 'slots', 'tints'])
      assert.ok(Buffer.from(m[key].buffer).equals(Buffer.from(original[key].buffer)), key);
  else assert.notEqual(m.lay.rows, original.lay.rows);
}
