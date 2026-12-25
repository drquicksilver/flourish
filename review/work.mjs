// Exercise the actual scheduling code without allocating GPU resources.
import { Sheet } from '../src/sheet.js';
import { perform } from '../src/performance.js';
import { defaults } from '../src/settings.js';
for (const [text, params] of [
  ['Hi', {}],
  ['Happy / Birthday', { hand: 'script', ornament: 'composed', flourish: 0.8, lines: 0 }],
]) {
  const p = { ...defaults(), ...params },
    m = perform(p, text, 1.45);
  for (const budget of [3000000, 2000000, 720000]) {
    let passes = 0,
      area = 0,
      ink = 0;
    const g = new Proxy(
      {
        scissor(x, y, w, h) {
          passes++;
          area += w * h;
        },
        drawArrays(mode, start, n) {
          if (n > 3) ink++;
        },
        getParameter: () => 4,
        checkFramebufferStatus: () => 1,
        FRAMEBUFFER_COMPLETE: 1,
      },
      { get: (o, k) => o[k] ?? (() => {}) },
    );
    const s = Object.assign(Object.create(Sheet.prototype), {
      g,
      p,
      m,
      budget,
      canSim: true,
      stale: true,
      T: [],
      film: { u: {} },
      step: { u: {} },
    });
    s.advance(m.dur + Math.min(9, 2.5 + 1.4 * p.dry), 1e6);
    console.log({
      text,
      budget,
      W: s.W,
      H: s.H,
      passes,
      area,
      ink,
      empty: passes - ink,
      steps: m.times.length,
      bytes: m.verts.byteLength + m.tints.byteLength + m.times.byteLength + m.slots.byteLength,
    });
  }
}
