// Letter forms, as pen movements. Centrelines are upright, in nib widths, with the baseline at 0.
// Slant is applied later, by the layout.
import { nibAngle, radians, wander } from './geometry.js';

export const ALPHABET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

// A scribe writes letters one after another along a line. Each stroke is
//   pts   the centreline
//   L     index of the letter it belongs to, which seeds its drift
//   flick the pen is still moving when it lifts
//   turn  degrees the nib is turned from its usual angle
//   bar   a crossbar, which the eye reads through
//   sites places a flourish could take over: the kind, and which points to keep
export function scribe(p) {
  const h = Math.sin(radians(p.angle)) / 2,
    B = h,
    T = p.xh - h,
    H = T - B,
    A = T + p.asc * p.xh,
    D = B - p.asc * p.xh,
    strokes = [],
    late = [],
    R = 1.05,
    d = p.drift;
  let cur = null,
    L = 0,
    open = false,
    joins = false,
    W = 0,
    spring = 0,
    x = 0,
    tuck = false,
    short = false,
    tieFrom = null,
    tieNext = false;
  const start = (a, b) => {
    cur = { pts: [[a, b]], L, flick: false, sites: [] };
    strokes.push(cur);
  };
  const cub = (a, b, c, e, f, g) => {
    const [u, v] = cur.pts.at(-1);
    for (let i = 1; i <= 48; i++) {
      const t = i / 48,
        s = 1 - t;
      cur.pts.push([
        s * s * s * u + 3 * s * s * t * a + 3 * s * t * t * c + t * t * t * f,
        s * s * s * v + 3 * s * s * t * b + 3 * s * t * t * e + t * t * t * g,
      ]);
    }
  };
  const line = (a, b) => {
    const [u, v] = cur.pts.at(-1);
    cub(u + (a - u) / 3, v + (b - v) / 3, u + ((a - u) * 2) / 3, v + ((b - v) * 2) / 3, a, b);
  };
  // a flourish could replace whatever is drawn after this point, or everything before it
  const endSite = (kind) => {
    cur.sites.push({ kind, keep: cur.pts.length });
  };
  const startSite = (kind) => {
    cur.sites.push({ kind, keep: cur.pts.length - 1 });
  };
  // shared parts
  const entry = (a) => {
    if (open) {
      const [u] = cur.pts.at(-1),
        q = a - u;
      cub(u + 0.36 * q, B, u + 0.65 * q, B + H * 0.55, a, T);
    } else {
      start(a - 0.75, T - 0.75);
      line(a, T);
    }
    open = false;
  };
  const tall = (a) => {
    start(a - 0.65, A - 0.65);
    line(a, A);
    line(a, A - 1.6);
    startSite('rise');
  };
  const out = (a, b, c, e, f, g) => {
    if (joins) open = true;
    else {
      endSite('exit');
      cub(a, b, c, e, f, g);
      cur.flick = true;
    }
  };
  const exit = (a) => {
    line(a, B + R);
    cub(a, B + 0.3, a + 0.1, B, a + 0.38, B);
    out(a + 0.68, B, a + 0.95, B + 0.3, a + 1.25, B + 0.7);
  };
  const over = (a) => {
    cub(a + 0.03 * W, spring + 0.45 * (T - spring), a + 0.42 * W, T, a + 0.74 * W, T);
    cub(a + 0.93 * W, T, a + W, T - 0.3, a + W, T - R);
  };
  const arch = (a) => {
    line(a, B);
    line(a, spring);
    over(a);
  };
  const cup = (a) => {
    const fall = B + T - spring;
    cub(a, B + 0.3, a + 0.07 * W, B, a + 0.26 * W, B);
    cub(a + 0.58 * W, B, a + 0.97 * W, fall - 0.45 * (fall - B), a + W, fall);
    line(a + W, T);
  };
  // the bowl of a d g q, after Arrighi: flat top, straight-ish side, tight turn, thin diagonal climbing into the stem
  const climb = () => B + H * (1 - 0.42 * p.arch);
  const bowl = (a) => {
    start(a + W, T - 0.04);
    line(a + 0.66 * W, T);
    cub(a + 0.3 * W, T, a, B + 0.78 * H, a, B + 0.36 * H);
    cub(a, B + 0.11 * H, a + 0.06 * W, B, a + 0.19 * W, B);
    cub(a + 0.42 * W, B, a + 0.8 * W, climb() - 0.42 * H, a + W, climb());
    line(a + W, T);
  };
  // b and p: the same leaf turned upside down, drawn from the stem
  const belly = (a) => {
    const q = B + T - climb();
    line(a, q);
    cub(a + 0.2 * W, q + 0.42 * H, a + 0.56 * W, T, a + 0.79 * W, T);
    cub(a + 0.94 * W, T, a + W, T - 0.11 * H, a + W, T - 0.36 * H);
    cub(a + W, B + 0.24 * H, a + 0.72 * W, B, a + 0.36 * W, B);
    cub(a + 0.24 * W, B, a + 0.12 * W, B + 0.04, a + 0.03 * W, B + 0.2);
  };
  // tails sweep off the stem and stop while still moving left: curling upward would show the nib's full width
  const tail = (a, w) => {
    line(a, D + 0.62 * (B - D));
    cub(a, D + 0.24 * (B - D), a - 0.3 * w, D + 0.02, a - 0.86 * w, D + 0.02);
    cur.sites.push({ kind: 'tail', keep: cur.pts.length - 18 });
    cub(a - 1.0 * w, D + 0.02, a - 1.1 * w, D + 0.06, a - 1.2 * w, D + 0.14);
    cur.flick = true;
  };
  const loop = (a) => {
    const h = B - D,
      lx = a - 1.2 * W;
    line(a, B - 0.2 * h);
    cub(a, D + 0.3 * h, a - 0.3 * W, D, a - 0.72 * W, D);
    cub(a - 1.02 * W, D, lx, D + 0.1 * h, lx, D + 0.3 * h);
    cub(lx, D + 0.52 * h, a - 0.78 * W, D + 0.68 * h, a - 0.3 * W, D + 0.86 * h);
    cur.flick = true;
  };
  const left = (a, w) => {
    cub(a + 0.2 * w, T, a, B + 0.68 * H, a, B + 0.42 * H);
    cub(a, B + 0.12 * H, a + 0.17 * w, B, a + 0.45 * w, B);
  };
  const bar = (a, b) => {
    start(a, T);
    line(b, T);
    cur.bar = true;
  }; // read through, so it doesn't count as mass when spacing
  // neighbouring crossbars are written as one stroke through both letters
  const cross = (a, l, q) => {
    if (tieNext) {
      if (tieFrom === null) tieFrom = a - l;
    } else {
      bar(tieFrom === null ? a - l : tieFrom, a + q);
      tieFrom = null;
    }
  };
  const vee = (a, w) => {
    cub(a + 0.1 * w, B + 0.62 * H, a + 0.28 * w, B + 0.25 * H, a + 0.42 * w, B);
    cub(a + 0.72 * w, B + 0.28 * H, a + 1.06 * w, B + 0.62 * H, a + w, T);
  };
  // parts of capitals
  const CT = p.xh * p.cap,
    C = CT - h,
    H2 = C - B,
    flat = Math.sin(radians(p.angle - 25)) / 2,
    top = CT - Math.max(0.06, flat),
    low = Math.max(0.06, flat);
  const turn = (g) => {
      cur.turn = g;
    },
    stem = (a) => {
      start(a, C);
      line(a, B);
    },
    pole = (a) => {
      start(a - 0.6, C - 0.6);
      line(a, C);
      line(a, C - 1.6);
      startSite('crown');
      line(a, B);
    };
  const slab = (a, b, y) => {
      start(a, y);
      turn(-25);
      line(b, y);
    },
    foot = (a) => slab(a - 0.68, a + 0.72, low);
  const sole = (a, b) => {
    start(a, low);
    turn(-25);
    line(b - 0.7, low);
    cub(b - 0.25, low, b, low + 0.2, b + 0.18, low + 0.95);
    cur.flick = true;
  };
  const leg = (a) => {
    cub(a + 0.1, B + 0.1, a + 0.25, B, a + 0.42, B);
    endSite('leg');
    cub(a + 0.68, B, a + 0.9, B + 0.2, a + 1.15, B + 0.5);
    cur.flick = true;
  };
  const round = (a, w) => {
    start(a + 0.98 * w, C - 0.6);
    cub(a + 0.88 * w, C - 0.04, a + 0.74 * w, C, a + 0.58 * w, C);
    cub(a + 0.2 * w, C, a, B + 0.72 * H2, a, B + 0.44 * H2);
    cub(a, B + 0.15 * H2, a + 0.24 * w, B, a + 0.54 * w, B);
  };
  const ring = (a, w) => {
    start(a + 0.58 * w, C);
    cub(a + 0.2 * w, C, a, B + 0.7 * H2, a, B + 0.43 * H2);
    cub(a, B + 0.13 * H2, a + 0.18 * w, B, a + 0.43 * w, B);
    cub(a + 0.8 * w, B, a + w, B + 0.3 * H2, a + w, B + 0.57 * H2);
    cub(a + w, B + 0.87 * H2, a + 0.84 * w, C, a + 0.55 * w, C);
  };
  // each letter draws itself from x and returns the position of its right-hand edge
  const G = {
    "'"() {
      start(x + 0.4, A - 0.1);
      cub(x + 0.62, A - 0.5, x + 0.4, A - 1, x + 0.05, A - 1.4);
      return 0.5;
    },
    // ---- capitals. C is the top, H2 the height; slabs are written with the nib turned flatter, as a scribe would
    A() {
      const w = 1.5 * W;
      start(x + 0.545 * w, C - 0.12);
      line(x, B);
      start(x + 0.53 * w, C);
      line(x + w, B + 0.5);
      leg(x + w);
      slab(x + 0.2 * w, x + 0.8 * w, B + 0.33 * H2);
      foot(x);
      return w;
    },
    B() {
      const w = 1.1 * W,
        M = B + 0.53 * H2;
      stem(x);
      start(x - 0.55, C);
      cur.sites.push({ kind: 'lead', keep: 0 });
      line(x + 0.36 * w, C);
      cub(x + w, C, x + w, M, x + 0.36 * w, M);
      line(x + 0.1, M);
      start(x + 0.2 * w, M);
      line(x + 0.4 * w, M);
      cub(x + 1.2 * w, M, x + 1.2 * w, B, x + 0.38 * w, B);
      line(x - 0.5, B);
      return w;
    },
    C() {
      const w = 1.4 * W;
      round(x, w);
      cub(x + 0.76 * w, B, x + 0.9 * w, B + 0.25, x + 1.03 * w, B + 0.85);
      cur.flick = true;
      return 0.95 * w;
    },
    D() {
      const w = 1.45 * W;
      stem(x);
      start(x - 0.55, C);
      cur.sites.push({ kind: 'lead', keep: 0 });
      line(x + 0.32 * w, C);
      cub(x + 0.8 * w, C, x + w, B + 0.8 * H2, x + w, B + 0.52 * H2);
      cub(x + w, B + 0.2 * H2, x + 0.76 * w, B, x + 0.3 * w, B);
      line(x - 0.5, B);
      return w;
    },
    E() {
      const w = 0.98 * W;
      stem(x);
      slab(x - 0.55, x + w, top);
      slab(x, x + 0.82 * w, B + 0.52 * H2);
      sole(x - 0.55, x + w);
      return 0.95 * w;
    },
    F() {
      const w = 0.95 * W;
      stem(x);
      foot(x);
      slab(x - 0.55, x + w, top);
      slab(x, x + 0.8 * w, B + 0.5 * H2);
      return 0.8 * w;
    },
    G() {
      const w = 1.45 * W;
      round(x, w);
      cub(x + 0.72 * w, B, x + 0.88 * w, B + 0.12, x + 0.96 * w, B + 0.5);
      start(x + 0.96 * w, B + 0.43 * H2);
      line(x + 0.96 * w, B + 0.5);
      slab(x + 0.68 * w, x + 1.13 * w, B + 0.45 * H2);
      return 0.98 * w;
    },
    H() {
      const w = 1.4 * W;
      pole(x);
      foot(x);
      pole(x + w);
      foot(x + w);
      slab(x, x + w, B + 0.52 * H2);
      return w;
    },
    I() {
      pole(x);
      foot(x);
      return 0;
    },
    J() {
      start(x - 0.6, C - 0.6);
      line(x, C);
      line(x, B + 0.8);
      cub(x, B - 0.7, x - 0.3 * W, B - 1.15, x - 0.85 * W, B - 1.15);
      cur.sites.push({ kind: 'tail', keep: cur.pts.length - 14 });
      cur.flick = true;
      return 0;
    },
    K() {
      const w = 1.15 * W;
      pole(x);
      foot(x);
      start(x + 0.95 * w, C);
      turn(-17);
      line(x + 0.05 * w, B + 0.44 * H2);
      start(x + 0.2 * w, B + 0.55 * H2);
      line(x + 0.95 * w, B + 0.5);
      leg(x + 0.95 * w);
      return w;
    },
    L() {
      const w = 0.98 * W;
      start(x - 0.6, C - 0.6);
      line(x, C);
      line(x, B);
      sole(x - 0.5, x + w);
      return 0.9 * w;
    },
    M() {
      const w = 1.9 * W;
      start(x + 0.115 * w, C - 0.12);
      line(x, B);
      foot(x);
      start(x + 0.105 * w, C - 0.04);
      turn(10);
      line(x + 0.5 * w, B + 0.06 * H2);
      start(x + 0.945 * w, C - 0.12);
      line(x + 0.5 * w, B + 0.06 * H2);
      start(x + 0.94 * w, C);
      line(x + w, B);
      foot(x + w);
      return w;
    },
    N() {
      const w = 1.45 * W;
      start(x, C);
      line(x, B);
      foot(x);
      // a steeper pen keeps the long diagonal from outweighing the stems
      start(x - 0.02, C - 0.08);
      turn(18);
      line(x + w - 0.04, B + 0.08);
      slab(x - 0.62, x + 0.1, top);
      start(x + w, C);
      line(x + w, B);
      slab(x + w - 0.65, x + w + 0.65, top);
      return w;
    },
    O() {
      const w = 1.55 * W;
      ring(x, w);
      return w;
    },
    P() {
      const w = 1.08 * W,
        M = B + 0.45 * H2;
      stem(x);
      foot(x);
      start(x - 0.55, C);
      cur.sites.push({ kind: 'lead', keep: 0 });
      line(x + 0.36 * w, C);
      cub(x + 1.21 * w, C, x + 1.21 * w, M, x + 0.36 * w, M);
      line(x + 0.12, M);
      return w;
    },
    Q() {
      const w = 1.55 * W;
      ring(x, w);
      start(x + 0.46 * w, B + 0.25);
      cub(x + 0.75 * w, B - 0.5, x + 1.05 * w, B - 1.3, x + 1.65 * w, B - 0.95);
      cur.flick = true;
      return w;
    },
    R() {
      const w = 1.12 * W,
        M = B + 0.5 * H2;
      stem(x);
      foot(x);
      start(x - 0.55, C);
      cur.sites.push({ kind: 'lead', keep: 0 });
      line(x + 0.34 * w, C);
      cub(x + 1.1 * w, C, x + 1.1 * w, M, x + 0.34 * w, M);
      line(x + 0.12, M);
      start(x + 0.38 * w, M);
      line(x + w, B + 0.5);
      leg(x + w);
      return w;
    },
    S() {
      const w = 1.0 * W;
      start(x + 0.98 * w, C - 0.55);
      turn(-12);
      cub(x + 0.86 * w, C - 0.03, x + 0.72 * w, C, x + 0.54 * w, C);
      cub(x + 0.16 * w, C, x - 0.02 * w, B + 0.92 * H2, x + 0.02 * w, B + 0.75 * H2);
      cub(x + 0.07 * w, B + 0.53 * H2, x + 0.95 * w, B + 0.5 * H2, x + w, B + 0.25 * H2);
      cub(x + 1.03 * w, B + 0.07 * H2, x + 0.74 * w, B, x + 0.45 * w, B);
      cub(x + 0.25 * w, B, x + 0.08 * w, B + 0.06, x - 0.06 * w, B + 0.6);
      return w;
    },
    T() {
      const w = 1.4 * W;
      stem(x + 0.5 * w);
      foot(x + 0.5 * w);
      start(x - 0.02 * w, top - 0.5);
      turn(-25);
      cub(x + 0.02 * w, top, x + 0.08 * w, top, x + 0.16 * w, top);
      startSite('lead');
      line(x + w, top);
      return w;
    },
    U() {
      const w = 1.38 * W;
      start(x - 0.6, C - 0.6);
      line(x, C);
      line(x, B + 1.7);
      cub(x, B + 0.45, x + 0.16 * w, B, x + 0.4 * w, B);
      cub(x + 0.72 * w, B, x + w, B + 0.1 * H2, x + w, B + 0.34 * H2);
      line(x + w, C);
      line(x + w, B + 0.5);
      leg(x + w);
      return w;
    },
    V() {
      const w = 1.4 * W;
      start(x - 0.65, C - 0.4);
      cur.sites.push({ kind: 'lead', keep: 0 });
      line(x, C);
      line(x + 0.52 * w, B);
      start(x + w, C);
      line(x + 0.52 * w, B);
      slab(x + w - 0.55, x + w + 0.55, top);
      return w;
    },
    W() {
      const w = 1.2 * W;
      start(x - 0.65, C - 0.4);
      cur.sites.push({ kind: 'lead', keep: 0 });
      line(x, C);
      line(x + 0.5 * w, B);
      start(x + 0.95 * w, C);
      line(x + 0.5 * w, B);
      start(x + 0.92 * w, C);
      line(x + 1.42 * w, B);
      start(x + 1.9 * w, C);
      line(x + 1.42 * w, B);
      slab(x + 1.9 * w - 0.55, x + 1.9 * w + 0.55, top);
      return 1.9 * w;
    },
    X() {
      const w = 1.35 * W;
      start(x - 0.55, C - 0.35);
      cur.sites.push({ kind: 'lead', keep: 0 });
      line(x + 0.04 * w, C);
      line(x + w, B + 0.5);
      leg(x + w);
      start(x + 0.96 * w, C);
      turn(-14);
      line(x, B);
      foot(x);
      return w;
    },
    Y() {
      const w = 1.35 * W;
      start(x - 0.65, C - 0.4);
      cur.sites.push({ kind: 'lead', keep: 0 });
      line(x, C);
      line(x + 0.52 * w, B + 0.44 * H2);
      line(x + 0.52 * w, B);
      foot(x + 0.52 * w);
      start(x + w, C);
      line(x + 0.52 * w, B + 0.44 * H2);
      slab(x + w - 0.5, x + w + 0.5, top);
      return w;
    },
    Z() {
      const w = 1.3 * W;
      start(x + 0.02 * w, top - 0.5);
      turn(-25);
      cub(x + 0.05 * w, top, x + 0.12 * w, top, x + 0.2 * w, top);
      line(x + w, top);
      start(x + w, CT - 0.12);
      turn(-30);
      line(x + 0.02 * w, 0.12);
      sole(x - 0.02 * w, x + w);
      return w;
    },
    a() {
      bowl(x);
      exit(x + W);
      return W;
    },
    b() {
      tall(x);
      line(x, B);
      belly(x);
      return W;
    },
    c() {
      const w = 0.86 * W;
      start(x + w, T - 0.3);
      cub(x + 0.88 * w, T + 0.02, x + 0.74 * w, T, x + 0.6 * w, T);
      left(x, w);
      out(x + 0.68 * w, B, x + 0.88 * w, B + 0.2, x + 1.08 * w, B + 0.75);
      return 0.9 * w;
    },
    d() {
      bowl(x);
      tall(x + W);
      exit(x + W);
      return W;
    },
    e() {
      const w = 0.84 * W;
      start(x + 0.04 * w, B + 0.43 * H);
      cub(x + 0.4 * w, B + 0.47 * H, x + w, B + 0.6 * H, x + 0.97 * w, B + 0.83 * H);
      cub(x + 0.95 * w, T - 0.04 * H, x + 0.8 * w, T, x + 0.58 * w, T);
      left(x, w);
      out(x + 0.7 * w, B, x + 0.9 * w, B + 0.2, x + 1.1 * w, B + 0.75);
      return 0.92 * w;
    },
    f() {
      const f = tuck ? 0.6 : 1;
      start(x + 1.75 * f, A - 0.4 * f);
      cub(x + 1.5 * f, A - 0.02, x + 1.25 * f, A, x + f, A);
      cub(x + 0.3 * f, A, x, A - 0.8 * f, x, A - 1.9 * f);
      tail(x, (short ? 0.4 : 0.8) * W);
      cross(x, 0.8, 1.2);
      return 0.1 * W;
    },
    g() {
      bowl(x);
      loop(x + W);
      return W;
    },
    h() {
      tall(x);
      arch(x);
      exit(x + W);
      return W;
    },
    i() {
      entry(x);
      exit(x);
      late.push([L, x, 'dot']);
      return 0;
    },
    j() {
      entry(x);
      tail(x, (short ? 0.5 : 1) * W);
      late.push([L, x, 'dot']);
      return 0;
    },
    k() {
      tall(x);
      line(x, B);
      const w = 0.98 * W;
      // a small closed bowl, then a separate leg kicking out from under it
      start(x, B + 0.5 * H);
      cub(x + 0.1 * w, B + 0.82 * H, x + 0.38 * w, T, x + 0.62 * w, T);
      cub(x + 1.0 * w, T, x + 0.98 * w, B + 0.52 * H, x + 0.56 * w, B + 0.47 * H);
      cub(x + 0.4 * w, B + 0.45 * H, x + 0.2 * w, B + 0.45 * H, x + 0.08 * w, B + 0.46 * H);
      start(x + 0.4 * w, B + 0.47 * H);
      cub(x + 0.55 * w, B + 0.3 * H, x + 0.68 * w, B, x + 0.95 * w, B);
      out(x + 1.08 * w, B, x + 1.2 * w, B + 0.25, x + 1.33 * w, B + 0.6);
      return 0.95 * w;
    },
    l() {
      tall(x);
      exit(x);
      return 0;
    },
    m() {
      entry(x);
      arch(x);
      arch(x + W);
      exit(x + 2 * W);
      return 2 * W;
    },
    n() {
      entry(x);
      arch(x);
      exit(x + W);
      return W;
    },
    o() {
      const w = 0.98 * W;
      start(x + 0.6 * w, T);
      left(x, w);
      cub(x + 0.8 * w, B, x + w, B + 0.32 * H, x + w, B + 0.58 * H);
      cub(x + w, B + 0.88 * H, x + 0.86 * w, T, x + 0.55 * w, T);
      return w;
    },
    p() {
      entry(x);
      line(x, D);
      start(x, B + T - climb());
      belly(x);
      return W;
    },
    q() {
      bowl(x);
      line(x + W, D);
      line(x + W + 0.6, D + 0.6);
      cur.flick = true;
      return W;
    },
    r() {
      entry(x);
      line(x, B);
      line(x, spring);
      cub(x + 0.03 * W, spring + 0.45 * (T - spring), x + 0.32 * W, T, x + 0.56 * W, T);
      cub(x + 0.68 * W, T, x + 0.76 * W, T - 0.1, x + 0.84 * W, T - 0.38);
      return 0.78 * W;
    },
    s() {
      // written with a flatter pen and a flatter spine: at the usual angle the spine is the nib's full width
      const w = 0.78 * W,
        half = Math.sin(nibAngle(p, -22)) / 2,
        t = p.xh - half,
        b = half,
        q = t - b;
      start(x + 0.98 * w, t - 0.34);
      turn(-22);
      cub(x + 0.88 * w, t - 0.02, x + 0.74 * w, t, x + 0.56 * w, t);
      cub(x + 0.18 * w, t, x - 0.02 * w, b + 0.92 * q, x + 0.04 * w, b + 0.75 * q);
      cub(x + 0.1 * w, b + 0.58 * q, x + 0.9 * w, b + 0.48 * q, x + 0.96 * w, b + 0.26 * q);
      cub(x + 1.0 * w, b + 0.06 * q, x + 0.74 * w, b, x + 0.45 * w, b);
      cub(x + 0.25 * w, b, x + 0.08 * w, b + 0.03, x - 0.05 * w, b + 0.36);
      return w;
    },
    t() {
      start(x, T + 1.25);
      exit(x);
      if (joins && !tieNext && tieFrom === null) late.push([L, x, 'bar']);
      else cross(x, 0.75, 1.05);
      return 0;
    },
    u() {
      entry(x);
      line(x, B + R);
      cup(x);
      exit(x + W);
      return W;
    },
    v() {
      entry(x);
      vee(x, 0.88 * W);
      return 0.88 * W;
    },
    w() {
      entry(x);
      vee(x, 0.8 * W);
      vee(x + 0.8 * W, 0.8 * W);
      return 1.6 * W;
    },
    x() {
      const w = 0.86 * W;
      start(x - 0.2, T - 0.5);
      cub(x + 0.02 * w, T + 0.02, x + 0.18 * w, T + 0.05, x + 0.27 * w, T - 0.18 * H);
      line(x + 0.7 * w, B + 0.18 * H);
      cub(x + 0.78 * w, B - 0.02, x + 0.95 * w, B, x + 1.15 * w, B + 0.55);
      cur.flick = true;
      start(x + w, T - 0.05);
      line(x - 0.04 * w, B + 0.05);
      return w;
    },
    y() {
      entry(x);
      line(x, B + R);
      cup(x);
      tail(x + W, W);
      return W;
    },
    z() {
      const w = 0.84 * W;
      start(x - 0.05 * w, T - 0.3);
      cub(x + 0.15 * w, T + 0.08, x + 0.6 * w, T - 0.08, x + w, T);
      line(x, B);
      cub(x + 0.35 * w, B + 0.12, x + 0.75 * w, B - 0.1, x + 1.08 * w, B + 0.35);
      return w;
    },
  };

  return {
    strokes,
    get x() {
      return x;
    },
    advance(by) {
      x += by;
    },
    // index: position in the text. join: carry on into the next letter. tieNext: share a crossbar with it.
    // tuck: shorten an f's hook. short: shorten a tail
    write(ch, context = {}) {
      if (!Object.hasOwn(G, ch)) throw new RangeError(`No letter form for "${ch}"`);
      L = context.index || 0;
      joins = !!context.join;
      tieNext = !!context.tieNext;
      tuck = !!context.tuck;
      short = !!context.short;
      W = p.width * p.xh * (1 + 0.09 * d * wander(L, 1));
      spring = B + H * Math.min(0.9, Math.max(0.1, p.arch + 0.12 * d * wander(L, 3)));
      const width = G[ch]();
      x += width;
      return width;
    },
    // dots, and the crossbars of joined t's, wait until the word is finished
    finish() {
      for (const [l, a, what] of late) {
        L = l;
        if (what === 'dot') {
          const y = p.xh + 1.55;
          start(a - 0.1, y);
          line(a + 0.24, y - 0.3);
        } else bar(a - 0.75, a + 1.05);
      }
      late.length = 0;
    },
  };
}
