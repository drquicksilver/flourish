// Private output path for an immutable perform() result and its settings.
import { Sheet } from '../../src/sheet.js';
import { schedule, advanceTo, evaporate } from './policy.js';

export async function finish(
  model,
  settings,
  { width = 1800, height = 1200, budget = 3000000, batch = 24, signal } = {},
) {
  const p = { ...settings, lines: 0 };
  const { end, stop } = schedule(model, p);
  const cap = Math.max(stop, end + Math.ceil(30 * (2.4 * p.dry + 1)));
  if (
    ![width, height, budget, batch, cap].every((n) => Number.isSafeInteger(n) && n > 0) ||
    width > 4096 ||
    height > 4096 ||
    width * height > 9000000 ||
    budget > 3000000 ||
    batch > 28 ||
    cap > 12000
  )
    throw Error('Outside export limits');
  signal?.throwIfAborted();
  const cv = document.createElement('canvas');
  cv.width = width;
  cv.height = height;
  // Sheet.draw normally sizes itself from the DOM. Neutralise that resize on the private canvas.
  const d = Math.min(3, devicePixelRatio || 1);
  const s = new Sheet(
    {
      width,
      height,
      clientWidth: width / d,
      clientHeight: height / d,
      getContext: (...args) => cv.getContext(...args),
    },
    budget,
  );
  const g = s.g;
  if (!g) throw Error('No WebGL2');
  try {
    if (!s.canSim || g.drawingBufferWidth !== width || g.drawingBufferHeight !== height)
      throw Error('Cannot allocate requested image');
    s.set(model, p);
    const checkpoints = [];
    for (const tick of [stop, cap]) {
      if (checkpoints.length && tick <= stop) break;
      while (!advanceTo(s, tick, batch)) {
        signal?.throwIfAborted();
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      g.bindFramebuffer(g.FRAMEBUFFER, s.T[s.k].f);
      const data = new Float32Array(s.W * s.H * 4);
      g.readPixels(0, 0, s.W, s.H, g.RGBA, g.FLOAT, data);
      if (g.getError() || g.isContextLost()) throw Error('Cannot verify simulation');
      let peak = 0,
        mass = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (Math.min(data[i], data[i + 1], data[i + 2], data[i + 3]) < 0) throw Error('Negative cell');
        peak = Math.max(peak, data[i] + data[i + 2]);
        mass += data[i + 1] + data[i + 3];
      }
      if (!Number.isFinite(peak + mass) || mass <= 0) throw Error('Invalid ink');
      checkpoints.push({ tick, peak, mass });
      if (!peak) break;
    }
    const { tick, peak } = checkpoints.at(-1);
    if (peak) evaporate(s);
    signal?.throwIfAborted();
    if (s.draw(tick / 30, 'ink', 'whole', false) || g.getError() || g.isContextLost()) throw Error('Unfinished image');
    const png = await new Promise((resolve) => cv.toBlob(resolve, 'image/png'));
    if (!png || g.isContextLost()) throw Error('Encoding failed');
    return { png, projected: !!peak, checkpoints, grid: [s.W, s.H] };
  } finally {
    g.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
