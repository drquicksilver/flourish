// Script: a pointed-pen hand. The line is a hairline until the pen is pressed, and it is pressed on the way down.
// So letters are only skeletons here; `press` works out how wide each point is from the way the pen is moving.
// Letters join: a word is drawn as few strokes, each running through several letters.
// Coordinates are upright, in shades (the width of a full downstroke), with the baseline at 0.

// the letters drawn so far
export const SCRIPT_LETTERS = "MCaehimrsty'";
export const HAIRLINE = 0.12;
const OPENING = 0.9; // how far the pen travels while its tines open or close

// Points are [x, y, nib turn, how freely the pen moves, weight]. Weight scales how hard the pen would be pressed
const point = (x, y, weight = 1, ease = 0) => [x, y, 0, ease, weight];

export function bezier([x0, y0], [x1, y1, x2, y2, x3, y3], count = 40) {
  return Array.from({ length: count }, (_, i) => {
    const t = (i + 1) / count,
      s = 1 - t;
    return [
      s * s * s * x0 + 3 * s * s * t * x1 + 3 * s * t * t * x2 + t * t * t * x3,
      s * s * s * y0 + 3 * s * s * t * y1 + 3 * s * t * t * y2 + t * t * t * y3,
    ];
  });
}

// The roundest curve through a list of points, by John Hobby's method (as used by METAFONT).
// It can be made to leave and arrive in given directions
export function smooth(points, leave, arrive) {
  // two points and no directions: nothing to round
  if (points.length === 2 && !leave && !arrive) {
    const [[x0, y0], [x1, y1]] = points;
    return bezier(
      [x0, y0],
      [x0 + (x1 - x0) / 3, y0 + (y1 - y0) / 3, x1 - (x1 - x0) / 3, y1 - (y1 - y0) / 3, x1, y1],
      28,
    );
  }
  const n = points.length - 1,
    angle = ([x, y]) => Math.atan2(y, x),
    wrap = (t) => Math.atan2(Math.sin(t), Math.cos(t));
  const chord = [],
    dist = [];
  for (let i = 0; i < n; i++) {
    const d = [points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]];
    chord.push(angle(d));
    dist.push(Math.hypot(...d) || 1e-6);
  }
  const bend = chord.map((c, i) => (i ? wrap(c - chord[i - 1]) : 0)); // the turn at each inner point
  // solve for the angle between the curve and its chord at every point: a tridiagonal system
  const A = [],
    B = [],
    C = [],
    R = [];
  for (let i = 0; i <= n; i++) {
    if (i === 0) {
      A.push(0);
      B.push(1);
      C.push(leave ? 0 : 1);
      R.push(leave ? wrap(angle(leave) - chord[0]) : n > 1 ? -bend[1] : 0);
    } else if (i === n) {
      A.push(arrive ? 0 : 1);
      B.push(1);
      C.push(0);
      R.push(arrive ? wrap(angle(arrive) - chord[n - 1]) : 0);
    } else {
      A.push(1 / dist[i - 1]);
      B.push(2 / dist[i - 1] + 2 / dist[i]);
      C.push(1 / dist[i]);
      R.push(-(2 * bend[i]) / dist[i - 1] - (i + 1 < n ? bend[i + 1] / dist[i] : 0));
    }
  }
  for (let i = 1; i <= n; i++) {
    const m = A[i] / B[i - 1];
    B[i] -= m * C[i - 1];
    R[i] -= m * R[i - 1];
  }
  const theta = Array(n + 1);
  theta[n] = R[n] / B[n];
  for (let i = n - 1; i >= 0; i--) theta[i] = (R[i] - C[i] * theta[i + 1]) / B[i];
  // how long the handles should be, given the angles at either end
  const velocity = (t, f) =>
    Math.min(
      4,
      Math.max(
        0,
        (2 +
          Math.SQRT2 *
            (Math.sin(t) - Math.sin(f) / 16) *
            (Math.sin(f) - Math.sin(t) / 16) *
            (Math.cos(t) - Math.cos(f))) /
          (1 + 0.5 * (Math.sqrt(5) - 1) * Math.cos(t) + 0.5 * (3 - Math.sqrt(5)) * Math.cos(f)),
      ),
    ) / 3;
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = theta[i],
      f = i + 1 === n ? -theta[n] : -bend[i + 1] - theta[i + 1];
    const a = chord[i] + t,
      b = chord[i] - f,
      ha = velocity(t, f) * dist[i],
      hb = velocity(f, t) * dist[i],
      [p, q] = [points[i], points[i + 1]];
    out.push(
      ...bezier(
        p,
        [p[0] + ha * Math.cos(a), p[1] + ha * Math.sin(a), q[0] - hb * Math.cos(b), q[1] - hb * Math.sin(b), ...q],
        28,
      ),
    );
  }
  return out;
}

export function setWord(p, text, first = 0) {
  const X = p.xh,
    W = X * p.width * 1.36, // from one stem to the next
    A = X * (1.12 + 0.95 * p.asc),
    D = -X * 1.4 * p.asc,
    C = X * p.cap * 1.32,
    gap = p.space / 1.02;
  const strokes = [],
    late = [];
  let cur = null, // the stroke being written, or null when the pen is up
    a = 0, // the last stem: the next letter measures its place from here
    L = 0;

  const start = (x, y) => {
    cur = { pts: [point(x, y)], L, flick: false, sites: [], pointed: true };
    strokes.push(cur);
  };
  const lift = () => {
    cur.flick = true;
    cur = null;
  };
  const at = () => cur.pts.at(-1);
  const add = (list, weight) => cur.pts.push(...list.map(([x, y]) => point(x, y, weight)));
  const cub = (x1, y1, x2, y2, x3, y3, weight) => add(bezier(at(), [x1, y1, x2, y2, x3, y3]), weight);
  const line = (x, y, weight) => {
    const [u, v] = at();
    cub(u + (x - u) / 3, v + (y - v) / 3, u + ((x - u) * 2) / 3, v + ((y - v) * 2) / 3, x, y, weight);
  };
  const through = (points, weight, arrive) => {
    const [u, v] = at(),
      [r, s] = cur.pts.at(-2) || [u, v - 1];
    add(smooth([[u, v], ...points], [u - r, v - s], arrive), weight);
  };

  // a point some way on in the direction the pen is already moving
  const ahead = (distance) => {
    const [u, v] = at(),
      [q, r] = cur.pts.at(-2) || [u - 1, v],
      l = Math.hypot(u - q, v - r) || 1;
    return [u + ((u - q) / l) * distance, v + ((v - r) / l) * distance];
  };

  // an s hands over halfway up instead of at the foot
  const midway = () => !!cur && at()[1] > 0.3 * X;

  // ---- parts
  // the hairline that carries the pen from the foot of one letter up to the next
  const rise = (b, top, lean = 0.3) => {
    if (!cur) start(b - 0.85 * W, 0.12 * X);
    // from halfway up, the line must not sag on its way
    const v = at()[1],
      waist = midway() ? v + 0.45 * (top - v) : top * 0.5;
    cub(...ahead(0.42 * (b - at()[0])), b - lean * W, waist, b, top);
  };
  const under = (b) => {
    line(b, 0.3 * X);
    cub(b, 0.07 * X, b + 0.13 * W, 0, b + 0.33 * W, 0);
    a = b;
  };
  // over the top into a stem that stands on the line
  const over = (b, foot = true) => {
    const [u, v] = at();
    const [q] = cur.pts.at(-2) || [u];
    if (midway()) cub(...ahead(0.2 * W), b - 0.46 * W, X, b - 0.2 * W, X);
    // rounding the foot of a letter, carry on round; from the foot of a stem, spring back up it
    else if (u - q > 0.02) cub(...ahead(0.3 * W), b - 0.62 * W, X, b - 0.2 * W, X);
    else cub(u + 0.1 * W, v + 0.42 * X, b - 0.5 * W, X, b - 0.22 * W, X);
    cub(b - 0.05 * W, X, b, 0.88 * X, b, 0.66 * X);
    if (foot) line(b, 0);
  };
  // the small knot at the top of r and s
  const knot = (b) => {
    rise(b + 0.02 * W, 1.04 * X);
    through(
      [
        [b + 0.03 * W, 1.19 * X],
        [b - 0.07 * W, 1.23 * X],
        [b - 0.13 * W, 1.12 * X],
        [b - 0.02 * W, 0.99 * X],
      ],
      0.35,
    );
  };

  const G = {
    "'"() {
      if (cur) lift();
      start(a + 0.62 * W, 1.75 * X);
      cub(a + 0.72 * W, 1.62 * X, a + 0.62 * W, 1.42 * X, a + 0.44 * W, 1.32 * X);
      lift();
      a += 0.2 * W;
    },
    M() {
      start(a - 1.05 * W, 0.5 * X);
      through(
        [
          [a - 0.98 * W, 0.14 * X],
          [a - 0.62 * W, -0.02 * X],
          [a - 0.2 * W, 0.2 * X],
        ],
        0.5,
      );
      cur.sites.push({ kind: 'M', keep: cur.pts.length - 1 });
      cub(a + 0.12 * W, 0.42 * X, a + 0.2 * W, 0.75 * C, a + 0.26 * W, C);
      cub(a + 0.4 * W, 0.7 * C, a + 0.66 * W, 0.3 * C, a + 0.7 * W, 0);
      cub(a + 0.84 * W, 0.35 * C, a + 1.28 * W, 0.7 * C, a + 1.5 * W, C + 0.02 * X);
      cub(a + 1.62 * W, 0.7 * C, a + 1.86 * W, 0.42 * C, a + 1.92 * W, 0.24 * X);
      cub(a + 1.95 * W, 0.05 * X, a + 2.08 * W, 0, a + 2.26 * W, 0);
      a += 1.93 * W;
    },
    C() {
      start(a + 1.36 * W, 1.22 * X);
      through(
        [
          [a + 1.44 * W, 0.86 * C],
          [a + 1.12 * W, C],
        ],
        0.7,
        [-1, 0],
      );
      cur.sites.push({ kind: 'C', keep: cur.pts.length - 1 });
      cub(a + 0.42 * W, C, a, 0.86 * C, a, 0.46 * C);
      cub(a, 0.16 * C, a + 0.3 * W, 0, a + 0.72 * W, 0);
      // round into a big open loop, and out through the foot to below the line
      through(
        [
          [a + 1.24 * W, 0.42 * X],
          [a + 1.06 * W, 0.8 * X],
          [a + 0.66 * W, 0.34 * X],
          [a + 0.66 * W, -0.22 * X],
          [a + 1.06 * W, -0.46 * X],
        ],
        0.32,
      );
      lift();
      a += 1.16 * W;
    },
    e() {
      const b = a + (midway() ? 0.84 : 0.72) * W * gap,
        w = 0.72 * W;
      if (!cur) start(b - 0.4 * W, 0.12 * X);
      const [u] = at(),
        high = midway();
      cub(...ahead(0.5 * (b - u)), b + 0.1 * w, (high ? 0.5 : 0.18) * X, b + 0.45 * w, (high ? 0.56 : 0.46) * X);
      cub(b + 0.75 * w, 0.62 * X, b + w, 0.72 * X, b + 0.98 * w, 0.86 * X);
      cub(b + 0.94 * w, X, b + 0.72 * w, 1.02 * X, b + 0.56 * w, X, 0.6);
      cub(b + 0.2 * w, 0.95 * X, b, 0.66 * X, b, 0.38 * X);
      cub(b, 0.13 * X, b + 0.2 * w, 0, b + 0.5 * w, 0);
      a = b + 0.2 * W;
    },
    r() {
      const b = a + 0.86 * W * gap;
      knot(b);
      through(
        [
          [b + 0.2 * W, 0.94 * X],
          [b + 0.42 * W, 0.95 * X],
          [b + 0.54 * W, 0.82 * X],
        ],
        0.6,
        [0, -1],
      );
      under(b + 0.54 * W);
    },
    s() {
      // one stroke: up into a narrow loop, down the spine, round an open loop at the foot,
      // and out through the spine again halfway up
      const b = a + 0.9 * W * gap,
        to = (x, y) => [b + x * X, y * X];
      rise(b, 0.84 * X, 0.24);
      through([to(0.1, 1.04), to(0.075, 1.2), to(0.0, 1.235), to(-0.06, 1.12), to(-0.035, 0.96)], 0.75);
      through([to(0.13, 0.72), to(0.33, 0.44), to(0.4, 0.2), to(0.2, 0.0)], 1.05);
      through([to(-0.055, 0.15), to(0.04, 0.41), to(0.32, 0.54)], 0.3, [0.14, 0.055]);
      a = b + 0.12 * X;
    },
    i() {
      const b = a + W * gap;
      rise(b, X);
      under(b);
      late.push([L, b, 'dot']);
    },
    t() {
      const b = a + W * gap;
      rise(b, 1.52 * X, 0.24);
      under(b);
      late.push([L, b, 'bar']);
    },
    h() {
      const b = a + 0.92 * W * gap;
      if (!cur) start(b - 0.75 * W, 0.12 * X);
      cub(...ahead(0.45 * W), b + 0.36 * W, 0.8 * X, b + 0.46 * W, 1.35 * X);
      cub(b + 0.54 * W, 0.9 * A, b + 0.4 * W, A, b + 0.26 * W, A, 0.4);
      cub(b + 0.08 * W, A, b, 0.86 * A, b, 0.68 * A);
      line(b, 0);
      over(b + 0.98 * W, false);
      under(b + 0.98 * W);
    },
    m() {
      const b = a + 1.02 * W * gap;
      if (!cur) start(b - 0.8 * W, 0.12 * X);
      over(b);
      over(b + 0.95 * W);
      over(b + 1.9 * W, false);
      const foot = cur.pts.length + 40; // where the last leg stops being straight
      under(b + 1.9 * W);
      cur.leg = { kind: 'leg', keep: foot, letter: L };
    },
    a() {
      const b = a + (midway() ? 0.82 : 0.7) * W * gap;
      if (cur) {
        const high = midway();
        cub(
          ...ahead(0.45 * (b - at()[0])),
          b - 0.12 * W,
          (high ? 0.55 : 0.2) * X,
          b + 0.03 * W,
          (high ? 0.62 : 0.46) * X,
        );
        // nothing hangs on the last leg of an m here, so it is free to run on below the line
        if (cur.leg?.letter === L - 1) cur.sites.push(cur.leg);
        lift();
      }
      start(b + 0.8 * W, 0.8 * X);
      cub(b + 0.76 * W, 0.96 * X, b + 0.62 * W, X, b + 0.5 * W, X);
      cub(b + 0.18 * W, X, b, 0.68 * X, b, 0.4 * X);
      cub(b, 0.14 * X, b + 0.12 * W, 0, b + 0.3 * W, 0);
      cub(b + 0.58 * W, 0, b + 0.8 * W, 0.5 * X, b + 0.88 * W, X);
      under(b + 0.88 * W);
    },
    y() {
      const b = a + W * gap,
        s = b + 0.98 * W;
      rise(b, X);
      under(b);
      rise(s, X);
      line(s, 0.45 * D);
      cub(s, 0.82 * D, s - 0.2 * W, D, s - 0.46 * W, D, 0.8);
      cub(s - 0.78 * W, D, s - 0.78 * W, 0.62 * D, s - 0.5 * W, 0.42 * D);
      cub(s - 0.2 * W, 0.2 * D, s + 0.15 * W, 0.12 * D, s + 0.36 * W, 0.1 * X);
      a = s + 0.05 * W;
    },
  };

  [...text].forEach((ch, i, all) => {
    if (!Object.hasOwn(G, ch)) throw new RangeError(`No script form for "${ch}"`);
    L = first + i;
    G[ch]();
    if (i === all.length - 1 && cur) {
      // the last letter runs out in a hairline, which a flourish can take over
      const [u, v] = at();
      cur.sites.push({ kind: 'end', keep: cur.pts.length, letter: L });
      cub(...ahead(0.3 * W), u + 0.52 * W, v + 0.2 * X, u + 0.7 * W, v + 0.42 * X);
      lift();
    }
  });
  // dots and bars wait for the end of the word
  for (const [letter, b, what] of late) {
    L = letter;
    if (what === 'dot') {
      start(b + 0.02 * W, 1.47 * X);
      line(b + 0.02 * W, 1.32 * X);
      cur.dot = true;
    } else {
      start(b - 0.5 * W, 1.12 * X);
      cub(b - 0.2 * W, 1.24 * X, b + 0.2 * W, 1.08 * X, b + 0.55 * W, 1.2 * X, 0);
      cur.sites.push({ kind: 'bar', keep: 0 });
      cur.flick = true;
    }
    cur = null;
  }
  return { strokes, w: a + 0.4 * W, text, first };
}

// Capitals start well to the left of their first stem, so they need more room after another word
export const wordGap = (p, before, after) =>
  p.xh * p.width * p.space * (1.3 + (after?.[0] === 'M' ? 1.5 : after?.[0] === 'C' ? 0.5 : 0));

// Turns weights into widths: full on the way down, a hairline on the way up.
// The tines open only once the pen is heading down and close before it turns, so strokes taper at both ends
export function press(points, shade = 1, dot = false) {
  const n = points.length;
  if (dot)
    return points.map(([x, y, , ease], i) => [
      x,
      y,
      0,
      ease,
      shade * (0.35 + 0.85 * Math.sin((Math.PI * (i + 0.5)) / n) ** 0.5),
    ]);
  const along = [0],
    want = [];
  for (let i = 1; i < n; i++)
    along.push(along[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  for (let i = 0; i < n; i++) {
    const p = points[Math.max(0, i - 1)],
      q = points[Math.min(n - 1, i + 1)],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const down = Math.min(1, Math.max(0, ((p[1] - q[1]) / l - 0.15) / 0.8));
    want.push(down * down * (3 - 2 * down) * points[i][4]);
  }
  // running total of pressure over distance, to average any stretch of the stroke
  const total = [0];
  for (let i = 1; i < n; i++) total.push(total[i - 1] + ((along[i] - along[i - 1]) * (want[i] + want[i - 1])) / 2);
  let lo = 0,
    hi = 0;
  return points.map(([x, y, , ease], i) => {
    while (along[i] - along[lo] > OPENING) lo++;
    while (hi < n - 1 && along[hi] - along[i] < OPENING) hi++;
    const before = (total[i] - total[lo]) / OPENING,
      after = (total[hi] - total[i]) / OPENING;
    const w = Math.min(before, after, 1.1);
    return [x, y, 0, ease, HAIRLINE + (shade - HAIRLINE) * w * (2 - w)];
  });
}
