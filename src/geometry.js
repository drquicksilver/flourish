// Small shared maths. Lengths are in nib widths unless a name says otherwise.
export const NIB_MM = 2;
export const THICK = 0.09; // thickness of the nib's edge
export const STEP = 0.05; // spacing of samples along a stroke

export const radians = (degrees) => (degrees * Math.PI) / 180;

// the pen's real angle after a turn; it never goes quite flat
export const nibAngle = (p, turn = 0) => radians(Math.max(8, p.angle + turn));

// corners of the nib's edge, centred on the origin
export function nibCorners(angle, width = 1, thick = THICK) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return [
    [-width, -thick],
    [width, -thick],
    [width, thick],
    [-width, thick],
  ].map(([a, b]) => [(a * c - b * s) / 2, (a * s + b * c) / 2]);
}

// anticlockwise convex hull; reorders the array it is given
export function convexHull(P) {
  P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (Q) => {
    const h = [];
    for (const p of Q) {
      while (h.length > 1) {
        const a = h.at(-2),
          b = h.at(-1);
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 1e-9) break;
        h.pop();
      }
      h.push(p);
    }
    h.pop();
    return h;
  };
  return [...half(P), ...half([...P].reverse())];
}

// how many of n sorted values are at or below t
export const countUpTo = (n, get, t) => {
  let a = 0,
    b = n;
  while (a < b) {
    const m = (a + b) >> 1;
    if (get(m) <= t) a = m + 1;
    else b = m;
  }
  return a;
};

// repeatable noise in -1..1. Neighbouring letters share a term, so drift is correlated
const hash = (n) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};
export const wander = (i, channel) => (hash(i + channel * 31) + hash(i + 1 + channel * 31)) / 2;
