import { cards } from './cases.js';
import { CARDS } from '../src/state.js';
import { defaults } from '../src/settings.js';
import { perform } from '../src/performance.js';
import { frame } from '../src/camera.js';
import assert from 'node:assert/strict';
console.log(
  'case | xh at 380 | 7x5 mm clearance | horizontal and vertical gaps desktop px | row centres relative to card px | seconds',
);
for (const [name, { text, set }] of Object.entries({
  ...cards,
  ...Object.fromEntries(['graceful', 'orchard', 'marquee', 'fizz'].map((key) => [key, CARDS[key]])),
})) {
  const data = [];
  for (const [W, H] of [
    [1150, text.length > 12 ? 470 : 400],
    [2100, 1500],
  ]) {
    const m = perform({ ...defaults(), ...set }, text, W / H);
    const { x, y, scale: s } = frame(m, m.dur, 'whole', W, H);
    let dx = W,
      dy = H;
    for (let i = 0; i < m.verts.length; i += 4) {
      dx = Math.min(dx, W / 2 - Math.abs(m.verts[i] - x) * s);
      dy = Math.min(dy, H / 2 - Math.abs(m.verts[i + 1] - y) * s);
    }
    assert.ok(dx >= 0 && dy >= 0, name);
    if (W === 1150) {
      const centres = Array.from({ length: m.lay.rows }, (_, i) => {
        const a = m.lay.strokes.filter((q) => q.row === i).flatMap((q) => q.pts.map((v) => v[0]));
        return Math.round(((Math.min(...a) + Math.max(...a)) / 2 - x) * s);
      });
      data.push(
        name,
        ((s * m.xh * 380) / W).toFixed(1),
        null,
        [dx, dy].map(Math.round).join(','),
        centres.join(','),
        m.dur.toFixed(1),
      );
    } else data[2] = ((Math.min(dx, dy) * 25.4) / 300).toFixed(2);
  }
  console.log(data.join(' | '));
}
