// Small tools for drawing with a pen: curves, places along them, and the ways a stroke can swell.

// a run of cubic curves: a start, then two handles and an end for each
export function curve([x, y], ...rest) {
  const out = [[x, y]];
  for (let i = 0; i < rest.length; i += 3) {
    const [a, b, c, d] = [out.at(-1), rest[i], rest[i + 1], rest[i + 2]],
      n = Math.max(30, Math.ceil((Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(d[0] - b[0], d[1] - b[1])) / 5));
    for (let j = 1; j <= n; j++) {
      const t = j / n,
        s = 1 - t;
      out.push([0, 1].map((k) => a[k] * s ** 3 + 3 * b[k] * s * s * t + 3 * c[k] * s * t * t + d[k] * t ** 3));
    }
  }
  return out;
}
// a point part of the way along some points, and which way they are heading there
export function along(points) {
  const far = [0];
  for (let i = 1; i < points.length; i++)
    far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return (t) => {
    const want = t * far.at(-1),
      i = Math.max(
        1,
        far.findIndex((d) => d >= want - 1e-9),
      ),
      [a, b] = [points[i - 1], points[i]],
      f = (want - far[i - 1]) / (far[i] - far[i - 1] || 1);
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[1] - a[1], b[0] - a[0])];
  };
}
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export const always = (w) => () => w;
export const swell = (w, peak = 0.5) => {
  const k = Math.log(0.5) / Math.log(peak);
  return (t) => w * Math.sin(Math.PI * t ** k) ** 1.3;
};

// one press for a leaf, from the stem out to its tip
export const leaf = (pen, at, t, angle, l, wide, side, stage) => {
  const [x, y, heading] = at(t),
    a = heading + side * angle,
    P = (u, v) => [x + u * Math.cos(a) - side * v * Math.sin(a), y + u * Math.sin(a) + side * v * Math.cos(a)];
  pen(
    'second',
    swell(wide, 0.42),
    curve(P(3, 0), P(l * 0.3, l * 0.14), P(l * 0.7, l * 0.1), P(l, -l * 0.08)),
    'turned',
    stage,
  );
  return P;
};

// feathers, rays or fins: strokes pulled out from one curve to another, side by side
export function fan({ pen, vary, few }, ink, roots, tips, count, bend, wide, stage = 4) {
  const [a, b] = [along(roots), along(tips)],
    n = few(count);
  for (let j = 0; j < n; j++) {
    const t = j / (n - 1),
      [x, y] = a(t),
      [u, v] = b(t),
      [p, q] = [u - x, v - y],
      c = bend * (1 + 0.1 * vary(j));
    pen(
      ink,
      swell(wide, 0.6),
      curve([x, y], [x + 0.35 * p - c * q, y + 0.35 * q + c * p], [x + 0.72 * p - c * q, y + 0.72 * q + c * p], [u, v]),
      'turned',
      stage,
    );
  }
}
