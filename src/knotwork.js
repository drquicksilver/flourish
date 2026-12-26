// Knotwork as pen strokes: which ink each loop is in, and how a woven strand is drawn. Shared by the Celtic frames in
// ornament.js and the panels in frames.js.
import { interlace } from './knot.js';

export const SQUARE = 0.32; // widths and distances in x-heights. This is the side of one square of a plait's grid,
export const BAND = 0.27 * SQUARE; // the width of its strands,
export const BREATH = 0.1 * SQUARE; // and the gap where one goes under another

// the longest loop in one ink, and any others in another
export function inked(paths, main = 'bronze', rest = 'second') {
  const size = paths.map((p) => p.length),
    longest = size.indexOf(Math.max(...size));
  return paths.map((p, i) => [i === longest ? main : rest, p]);
}
export const scaled = (paths, k, dx = 0, dy = 0) => paths.map((p) => p.map(([x, y]) => [x * k + dx, y * k + dy]));

// the points of a loop, where its direction changes at once
const tips = (loop) =>
  loop.flatMap((q, i) => {
    const a = loop.at(i - 1),
      b = loop[(i + 1) % loop.length],
      u = [q[0] - a[0], q[1] - a[1]],
      v = [b[0] - q[0], b[1] - q[1]],
      lu = Math.hypot(...u),
      lv = Math.hypot(...v);
    if (u[0] * v[0] + u[1] * v[1] > 0.6 * lu * lv) return [];
    const out = [u[0] / lu - v[0] / lv, u[1] / lu - v[1] / lv],
      l = Math.hypot(...out);
    return [[q, [out[0] / l, out[1] / l]]];
  });

// Weaves some loops and adds them to `out`, with `put` saying where each point goes
export function strands(X, out, loops, width, gap, put) {
  const sharp = loops.flatMap(([, loop], path) => tips(loop).map(([q, [u, v]]) => ({ path, q, u, v })));
  const woven = interlace(
    loops.map(([, loop]) => loop),
    width,
    gap,
  );
  for (const { path, pts } of woven) {
    const strand = pts.map((q) => [...q, width]);
    // a square-ended nib leaves a notch at a point, so there the pen runs out to nothing and back while still wet
    for (const { q, u, v } of sharp.filter((o) => o.path === path)) {
      const far = strand.map(([a, b]) => Math.hypot(a - q[0], b - q[1])),
        k = far.indexOf(Math.min(...far));
      if (far[k] > width * 0.3) continue;
      const spur = [0, 0.3, 0.6, 0.95].map((d) => [
        q[0] + u * d * width,
        q[1] + v * d * width,
        width * Math.max(0.06, 1.05 - 1.1 * d),
      ]);
      strand.splice(k, 1, ...spur, ...spur.slice(0, -1).reverse());
    }
    out.push({
      ink: loops[path][0],
      pts: strand.map(([a, b, w]) => {
        const [x, y] = put([a, b]);
        return [x * X, y * X, 0, 2, w * X];
      }),
    });
  }
}
