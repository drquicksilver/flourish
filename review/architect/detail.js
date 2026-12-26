// Compare visibility at planned deposition locations in the two actual PNGs.
// A neighbourhood accommodates subpixel hairlines. Nearby ink can also mask a miss.
import { execFileSync } from 'node:child_process';
import { CARDS } from '../../src/state.js';
import { defaults } from '../../src/settings.js';
import { perform } from '../../src/performance.js';
import { frame } from '../../src/camera.js';
import { inkGrid } from '../../src/grid.js';
const p = { ...defaults(), ...CARDS.stillness.set };
const m = perform(p, 'For Ada', 1.4);
const f = frame(m, m.dur, 'whole', 700, 500);
for (const budget of [80000, 320000]) {
  const path = 'review/architect/' + (budget === 80000 ? 'ink-80k.png' : 'ink.png');
  const pixels = execFileSync('convert', [path, '-depth', '8', 'rgb:-'], { maxBuffer: 2000000 });
  const { W, H } = inkGrid([m.x1 - m.x0 + 2, m.y1 - m.y0 + 1.6], p.bleed, budget, 4096);
  const data = { budget, W, H, steps: m.times.length, light: 0, lightRun: 0 };
  let run = 0;
  for (let i = 0; i < m.verts.length; i += 48) {
    let x = 0,
      y = 0;
    for (let j = i; j < i + 48; j += 4) {
      x += m.verts[j];
      y += m.verts[j + 1];
    }
    const X = Math.floor(350 + (x / 12 - f.x) * f.scale * 0.9),
      Y = Math.floor(250 - (y / 12 - f.y) * f.scale * 0.9);
    let min = 255;
    for (let a = X - 1; a <= X + 1; a++)
      for (let b = Y - 1; b <= Y + 1; b++) {
        const k = (b * 700 + a) * 3;
        min = Math.min(min, pixels[k], pixels[k + 1], pixels[k + 2]);
      }
    if (min >= 210) {
      data.light++;
      data.lightRun = Math.max(data.lightRun, ++run);
    } else run = 0;
  }
  console.log(JSON.stringify(data));
}
