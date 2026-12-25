// Ruled ornaments: tapering lines and small diamonds, set square to the words. They look at where each line of the
// words begins and ends, and use the space beside the short ones.
import { HAIRLINE } from './script.js';

// one pull of the pen: `shape` says how the width runs along it, from 0 to 1
const rod = (ink, [x0, y0], [x1, y1], wide, shape) => {
  const n = Math.max(12, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 3));
  return {
    ink,
    pointed: true,
    flick: false,
    sites: [],
    inOrder: true,
    pts: Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0, 0.3, Math.max(HAIRLINE * 0.8, wide * shape(t))];
    }),
  };
};
const spindle = (t) => 0.2 + 0.8 * Math.sin(Math.PI * t) ** 0.9; // broadest in the middle
const nail = (t) => 1 - 0.72 * t ** 1.3; // broad where it starts, running out to a point
const diamond = (ink, x, y, r) => ({
  ...rod(ink, [x, y + r], [x, y - r], 2 * r, (t) => 1 - Math.abs(2 * t - 1)),
  dot: true,
});

// where each line of the words is: its ends, its baseline and its top
function measure(p, strokes) {
  const rows = [];
  for (const s of strokes) (rows[s.row || 0] ||= []).push(s);
  return rows.map((row) => {
    const pts = row.flatMap((s) => s.pts),
      feet = row.map((s) => s.put([0, 0])[1]).sort((a, b) => a - b),
      first = Math.min(...row.map((s) => s.L));
    return {
      x0: Math.min(...pts.map((q) => q[0])) - 0.5,
      x1: Math.max(...pts.map((q) => q[0])) + 0.5,
      y0: Math.min(...pts.map((q) => q[1])) - 0.4,
      y1: Math.max(...pts.map((q) => q[1])) + 0.4,
      base: feet[feet.length >> 1],
      round: row.some((s) => s.L === first && s.round),
      first: row.filter((s) => s.L === first).flatMap((s) => s.pts),
    };
  });
}

// Square corners on either side of a short first line, a rule with a pendant below, and a thread through a round initial
export function candle(p, strokes) {
  const X = p.xh,
    rows = measure(p, strokes),
    [top, bottom] = [rows[0], rows.at(-1)],
    [x0, x1] = [Math.min(...rows.map((r) => r.x0)), Math.max(...rows.map((r) => r.x1))],
    middle = (x0 + x1) / 2,
    out = [];
  for (const m of [1, -1]) {
    const from = (m > 0 ? top.x1 : top.x0) + m * 0.34 * X,
      room = Math.min(2.3 * X, Math.max(1.7 * X, m * ((m > 0 ? x1 : x0) - from) - 0.5 * X)),
      y = top.base + 0.04 * X,
      at = (u, v) => [from + m * u * X, y + v * X];
    out.push(
      rod('ochre', at(0, 0), at(room / X, 0), 0.4, nail),
      rod('ochre', at(0, -0.03), at(0, 1.16), 0.4, nail),
      rod('first', at(0.2, 0.2), at(1.08, 0.2), 0.34, nail),
      rod('first', at(0.2, 0.17), at(0.2, 0.94), 0.34, nail),
      diamond('ochre', ...at(0.56, 0.56), 0.17 * X),
      diamond('first', ...at(0, 1.44), 0.1 * X),
      diamond('first', ...at(room / X + 0.3, 0), 0.1 * X),
    );
  }
  const y = bottom.y0 - 0.42 * X,
    half = Math.min(2.4 * X, 0.3 * (x1 - x0));
  out.push(
    rod('ochre', [middle - half, y], [middle + half, y], 0.44, (t) => 0.4 + 0.6 * t ** 0.7),
    rod('first', [middle - 0.2 * X, y - 0.24 * X], [middle - 0.72 * half, y - 0.24 * X], 0.4, nail),
    rod('first', [middle + 0.2 * X, y - 0.24 * X], [middle + 0.72 * half, y - 0.24 * X], 0.4, nail),
    diamond('first', middle - half - 0.3 * X, y, 0.1 * X),
    diamond('first', middle + half + 0.3 * X, y, 0.1 * X),
    diamond('ochre', middle, y - 0.46 * X, 0.17 * X),
    rod('first', [middle, y - 0.82 * X], [middle, y - 1.32 * X], 0.36, nail),
    diamond('first', middle, y - 0.84 * X, 0.1 * X),
  );
  for (const row of rows) {
    if (!row.round) continue;
    const xs = row.first.map((q) => q[0]),
      ys = row.first.map((q) => q[1]),
      x = Math.min(...xs) + 0.44 * (Math.max(...xs) - Math.min(...xs)),
      [lo, hi] = [Math.min(...ys) + 0.3, Math.max(...ys) - 0.3],
      mid = (lo + hi) / 2;
    out.push(rod('ochre', [x, hi], [x, lo], 0.24, spindle), diamond('ochre', x, mid, 0.13 * X));
  }
  return { strokes: out, placed: [{ name: 'candle', x: middle, y }] };
}

// Crossed rules in the gaps either side of a short middle line, small crossed corners, and single rules above and below
export function archive(p, strokes) {
  const X = p.xh,
    rows = measure(p, strokes),
    [top, bottom] = [rows[0], rows.at(-1)],
    [x0, x1] = [Math.min(...rows.map((r) => r.x0)), Math.max(...rows.map((r) => r.x1))],
    middle = (x0 + x1) / 2,
    // the crosses go beside the shortest of the lines in between, if there are any
    between = rows.length > 2 ? rows.slice(1, -1) : rows,
    waist = between.reduce((a, r) => (r.x1 - r.x0 < a.x1 - a.x0 ? r : a)),
    out = [];
  const line = (ink, a, b, wide = 0.42) => out.push(rod(ink, a, b, wide, spindle));
  for (const m of [1, -1]) {
    const edge = m > 0 ? waist.x1 : waist.x0,
      // clear of the lines above and below as well, since the uprights run past them
      cx = m > 0 ? Math.max(x1 + 0.28 * X, edge + 1.25 * X) : Math.min(x0 - 0.28 * X, edge - 1.25 * X),
      cy = waist.base + 0.5 * X,
      at = (u, v) => [cx + m * u * X, cy + v * X],
      inner = Math.min(1.5, (m * (cx - edge)) / X - 0.3);
    line('second', at(-inner, 0), at(0.62, 0));
    for (const v of [1, -1]) {
      line('second', at(0, v * 0.24), at(0, v * 1.42));
      line('third', at(-0.2, v * 0.2), at(-Math.min(inner, 1.05), v * 0.2), 0.32);
      line('third', at(-0.2, v * 0.3), at(-0.2, v * 0.9), 0.32);
    }
  }
  // a rule over the end of the first line, and two under the last
  const over = top.y1 + 0.24 * X,
    under = bottom.y0 - 0.3 * X;
  line('second', [middle + 0.05 * (x1 - x0), over], [middle + 0.38 * (x1 - x0), over]);
  line('second', [middle - 0.32 * (x1 - x0), under], [middle + 0.32 * (x1 - x0), under], 0.46);
  line('third', [middle - 0.14 * (x1 - x0), under - 0.22 * X], [middle + 0.18 * (x1 - x0), under - 0.22 * X], 0.36);
  // two corners, where short rules cross like a basket. With fewer lines the crosses fill that space
  if (rows.length < 3) return { strokes: out, placed: [{ name: 'archive', x: middle, y: over }] };
  for (const [m, x, y] of [
    [1, x1 + 0.28 * X, over + 0.06 * X],
    [-1, x0 - 0.28 * X, under - 0.06 * X],
  ]) {
    const at = (u, v) => [x - m * u * X, y - m * v * X];
    line('third', at(-0.02, 0.0), at(0.95, 0.0), 0.34);
    line('third', at(0.0, -0.02), at(0.0, 0.95), 0.34);
    line('second', at(-0.14, 0.17), at(0.72, 0.17), 0.3);
    line('second', at(0.17, -0.14), at(0.17, 0.72), 0.3);
    line('second', at(0.34, -0.12), at(0.34, 0.46), 0.26);
    line('second', at(-0.12, 0.34), at(0.46, 0.34), 0.26);
    out.push(diamond('third', ...at(0.085, 0.085), 0.1 * X));
  }
  return { strokes: out, placed: [{ name: 'archive', x: middle, y: over }] };
}
