// A pointed pen. The nib only opens when it is pulled, so every swell here is a pull: towards the writer, or along
// the stroke itself where the writer would have turned the page to make it.

const FINE = 0.075; // the thinnest line, in nib widths. Gold is thicker, and breaks up if it is any finer than this
const FINEGOLD = 0.115;
const OPENING = 0.5; // how far the pen travels while the tines open or close

// How wide the line is at each point: open where the pen is pulled, fine where it is pushed or runs across.
// Both ends of every swell taper, because the tines take a little distance to open and to close
export function pulled(points, weight, fine, pull = [0, -1]) {
  const n = points.length,
    far = [0];
  for (let i = 1; i < n; i++)
    far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const want = points.map((_, i) => {
    const a = points[Math.max(0, i - 1)],
      b = points[Math.min(n - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      c = ((b[0] - a[0]) * pull[0] + (b[1] - a[1]) * pull[1]) / l,
      f = Math.min(1, Math.max(0, (c - 0.1) / 0.75));
    return f * f * (3 - 2 * f) * weight(far[i] / (far[n - 1] || 1));
  });
  // no swell grows or fades faster than the tines can move
  const steep = Math.max(...want) / Math.min(OPENING, 0.2 * far[n - 1]);
  want[0] = 0;
  for (let i = 1; i < n; i++) want[i] = Math.min(want[i], want[i - 1] + steep * (far[i] - far[i - 1]));
  want[n - 1] = 0;
  for (let i = n - 2; i >= 0; i--) want[i] = Math.min(want[i], want[i + 1] + steep * (far[i + 1] - far[i]));
  return want.map((w) => fine + w);
}

// A pen and a dotter that collect strokes. Drawings are made in units of their own: `put` takes a point to the sheet,
// and `k` is how many nib widths one unit is
export function sketch(put, k, bold = 1) {
  const strokes = [];
  const add = (ink, stage, pts, extra) =>
    strokes.push({ ink, stage, pts, pointed: true, flick: true, sites: [], inOrder: true, ...extra });
  let stage = 1;
  const pen = (ink, weight, points, turned = null, when = stage) => {
    stage = when;
    const pts = points.filter((q, i) => !i || q[0] !== points[i - 1][0] || q[1] !== points[i - 1][1]).map(put),
      [a, b] = [pts[0], pts.at(-1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      pull = turned ? [(b[0] - a[0]) / l, (b[1] - a[1]) / l] : [-0.17, -0.985],
      wide = pulled(pts, (t) => weight(t) * k, (ink === 'gold' ? FINEGOLD : FINE) * bold, pull);
    add(
      ink,
      when,
      pts.map(([x, y], i) => [x, y, 0, 0.4, wide[i]]),
      { pull },
    );
  };
  // and one whose widths are given
  pen.raw = (ink, points, widths, when) => {
    add(
      ink,
      when,
      points.map((q, i) => [...put(q), 0, 1, widths[i] * k]),
      { flick: false },
    );
  };
  const dot = (ink, x, y, r, when = stage) => {
    const [a, b] = put([x, y]),
      R = Math.max(r * k, 0.13);
    add(
      ink,
      when,
      Array.from({ length: 25 }, (_, i) => {
        const t = i / 24;
        return [a, b + R * (1 - 2 * t), 0, 0, 2 * R * Math.sqrt(Math.max(0.02, 1 - (2 * t - 1) ** 2))];
      }),
      { dot: true, flick: false },
    );
  };
  // in the order they would be drawn
  const done = () => strokes.sort((a, b) => a.stage - b.stage);
  return { pen, dot, done };
}
