// Measurements of how a piece is drawn, coarse enough to be the same on any computer, and fine enough to change if a
// stroke does. Lengths are in nib widths and times in seconds. Another program that draws these pieces could use them
// to check itself.
import { perform } from '../src/performance.js';
import { readPiece } from '../src/piece.js';

export function measure(piece) {
  const { text, settings } = readPiece(piece),
    m = perform(settings, text, 1.5),
    round = (v) => Math.round(v * 100) / 100;
  let long = 0,
    x = 0,
    y = 0,
    n = 0;
  for (const s of m.lay.strokes)
    s.pts.forEach(([a, b], i) => {
      if (i) long += Math.hypot(a - s.pts[i - 1][0], b - s.pts[i - 1][1]);
      x += a;
      y += b;
      n++;
    });
  return {
    lines: m.lay.lines,
    strokes: m.lay.strokes.length,
    length: round(long),
    seconds: round(m.dur),
    left: round(m.x0),
    right: round(m.x1),
    bottom: round(m.y0),
    top: round(m.y1),
    centre: [round(x / n), round(y / n)], // the middle of all its points
  };
}
// near enough to be the same drawing
export const same = (a, b) =>
  JSON.stringify(a.lines) === JSON.stringify(b.lines) &&
  a.strokes === b.strokes &&
  ['length', 'seconds', 'left', 'right', 'bottom', 'top'].every(
    (k) => Math.abs(a[k] - b[k]) < 0.05 + 1e-4 * Math.abs(a[k]),
  ) &&
  a.centre.every((v, i) => Math.abs(v - b.centre[i]) < 0.05);
