// Measure nib triangles before diffusion. The viewer can compare the same pages in compare.js.
import assert from 'node:assert/strict';
import { CARDS } from '../src/state.js';
import { defaults, palette } from '../src/settings.js';
import { perform } from '../src/performance.js';
import { frame } from '../src/camera.js';
import { cards } from './cases.js';
function check(name, { text, set }, height) {
  const p = { ...defaults(), ...set },
    m = perform(p, text, 380 / height);
  const { x, y, scale } = frame(m, m.dur, 'whole', 380, height);
  const inks = palette(p);
  assert(m.slots.every((v) => v < inks.length));
  assert(m.verts.every(Number.isFinite));
  assert(m.times.every((v, i) => i === 0 || v >= m.times[i - 1]));
  let dx = Infinity,
    dy = Infinity;
  for (let i = 0; i < m.verts.length; i += 4) {
    dx = Math.min(dx, 190 - Math.abs(m.verts[i] - x) * scale);
    dy = Math.min(dy, height / 2 - Math.abs(m.verts[i + 1] - y) * scale);
  }
  assert(dx > 0 && dy > 0, name);
  const rows = Array.from({ length: m.lay.rows }, (_, i) => {
    const a = m.lay.strokes.filter((s) => s.row === i).flatMap((s) => s.pts.map((pt) => pt[0]));
    return ((Math.max(...a) + Math.min(...a)) / 2 - x) * scale;
  });
  if (p.quiet) assert(Math.max(...rows) - Math.min(...rows) < 0.01);
  if (p.quiet && p.plan === 'pair') assert.equal(m.lay.ornaments.length, 2);
  if (name === 'folio')
    assert.deepEqual([...new Set(m.lay.strokes.filter((s) => s.row !== undefined).map((s) => s.nibScale))], [0.55, 1]);
  if (name === 'jewel') assert(m.lay.strokes[0].nibScale > 1.6);
  console.log(
    [
      name,
      height,
      dx.toFixed(1),
      dy.toFixed(1),
      (scale * p.xh).toFixed(1),
      rows.map((x) => x.toFixed(1)).join('/'),
      m.dur.toFixed(1),
    ].join('\t'),
  );
}
console.log('case\theight\tgap-x\tgap-y\txh\trow centres\ttime');
for (const name of ['folio', 'jewel', 'briar', 'fiesta']) {
  for (const h of [165, 532, name === 'folio' ? 250 : 220]) check(name, CARDS[name], h);
}
for (const [name, text, h, base] of [
  ['short', 'Thank you / Jo', 165, cards.pair],
  ['long', 'Thank you / Alexandria', 165, cards.pair],
  ['tall', 'Happy / Birthday / Leo', 532, cards.crest],
]) {
  for (const quiet of [0, 1]) check(name + quiet, { text, set: { ...base.set, quiet } }, h);
}
