// Deco: condensed capitals in two sizes, large for capitals and small for everything else.
// Stems are thick, crossbars and rising strokes thin, and waists sit low.
// Coordinates are upright, in nib widths, with the baseline at 0.
import { smooth } from './script.js';

const LARGE = 0.96; // capitals, as a share of the capital height setting
const THIN = 0.57; // crossbars, as a share of a stem

// an arc of an ellipse, in degrees anticlockwise from three o'clock
const arc = (cx, cy, rx, ry, from, to) =>
  Array.from({ length: 49 }, (_, i) => {
    const a = ((from + ((to - from) * i) / 48) * Math.PI) / 180;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });

// Every letter is drawn in a box one unit high, and as wide as `w` says.
// t is the width of a stem, n of a crossbar; k stretches a letter sideways.
// A stroke is its path, then its weight: a width, or 'round' to be thick going down and thin going across.
// Those marked as feet end on the line, where the pen rests and leaves a pool
function drawing(ch, t, n, k) {
  const L = t / 2,
    top = 1 - n / 2,
    low = n / 2;
  const stem = (x, from = 1) => ({ path: [[x, from], [x, 0]], weight: t, foot: true }); // prettier-ignore
  const bar = (y, x0, x1) => ({ path: [[x0, y], [x1, y]], weight: n }); // prettier-ignore
  const slope = (x0, y0, x1, y1, weight) => ({ path: [[x0, y0], [x1, y1]], weight, level: true, foot: weight === t && y1 === 0 }); // prettier-ignore
  const round = (path, ends = [0, 0]) => ({ path, weight: 'round', ends });
  // from a stem, round to the right and back to it
  const bowl = (w, y1, y0) => {
    const rx = Math.min(w - L - L, (y1 - y0) * 0.62),
      x = w - L - rx;
    return round([[L, y1], ...arc(x, (y1 + y0) / 2, rx, (y1 - y0) / 2, 90, -90), [L, y0]]);
  };
  const W = (w) => w * k;
  const LETTERS = {
    "'": () => [t * 1.3, slope(t * 0.8, 1.02, t * 0.35, 0.76, t * 0.85)],
    A() {
      const w = W(0.59),
        m = w * 0.49;
      const left = (y) => n / 2 + 0.01 + (m - 0.035 - n / 2 - 0.01) * y,
        right = (y) => w - L - 0.01 + (m + 0.01 - w + L + 0.01) * y;
      return [
        w,
        slope(m - 0.035, 1, left(0), 0, n),
        slope(m + 0.01, 1, right(0), 0, t),
        bar(0.29, left(0.29), right(0.29)),
      ];
    },
    B() {
      const w = W(0.52);
      return [w, stem(L), bowl(w * 0.93, top, 0.52), bowl(w, 0.52, low)];
    },
    C() {
      const w = W(0.5);
      return [w, round(arc(w * 0.58, 0.5, w * 0.58 - L, 0.5 - low, 48, 312), [1, 1])];
    },
    D() {
      const w = W(0.56);
      return [w, stem(L), bowl(w, top, low)];
    },
    E() {
      const w = W(0.44);
      return [w, stem(L), bar(top, L, w * 0.96), bar(0.48, L, w * 0.79), bar(low, L, w)];
    },
    F() {
      const w = W(0.42);
      return [w, stem(L), bar(top, L, w), bar(0.49, L, w * 0.83)];
    },
    G() {
      const w = W(0.54),
        cx = w * 0.52,
        path = [...arc(cx, 0.5, cx - L, 0.5 - low, 50, 270), ...arc(cx, 0.24, w - L - cx, 0.24 - low, 270, 360)];
      return [w, round([...path, [w - L, 0.46]], [1, 0]), bar(0.46 - n / 2, w * 0.52, w - L)];
    },
    H() {
      const w = W(0.52);
      return [w, stem(L), stem(w - L), bar(0.485, L, w - L)];
    },
    I: () => [t, stem(L)],
    J() {
      const w = W(0.38),
        x = w - L;
      return [w, round([[x, 1], [x, 0.3], ...arc(x - (x - n) / 2, 0.27, (x - n) / 2, 0.27 - low, 0, -160)], [0, 1])];
    },
    K() {
      const w = W(0.53);
      return [w, stem(L), slope(w - n * 0.8, 1, t * 0.9, 0.4, n), slope(t + (w - t) * 0.2, 0.52, w - L, 0, t)];
    },
    L() {
      const w = W(0.42);
      return [w, stem(L), bar(low, L, w)];
    },
    M() {
      const w = W(0.58),
        m = w / 2;
      return [w, stem(L), slope(L, 0.985, m + 0.01, 0.44, t * 0.9), slope(w - L, 0.985, m, 0.43, n), stem(w - L)];
    },
    N() {
      const w = W(0.54);
      return [w, stem(L), slope(L, 0.985, w - L, 0.03, t * 0.9), stem(w - L)];
    },
    O() {
      const w = W(0.6),
        half = (from, to) => round(arc(w / 2, 0.5, w / 2 - L, 0.5 - low, from, to));
      return [w, half(86, 274), half(94, -94)];
    },
    P() {
      const w = W(0.5);
      return [w, stem(L), bowl(w, top, 0.42)];
    },
    Q() {
      const [w, ...o] = LETTERS.O();
      return [w, ...o, slope(w * 0.52, 0.24, w * 0.98, -0.06, t * 0.8)];
    },
    R() {
      const w = W(0.52);
      return [w, stem(L), bowl(w * 0.98, top, 0.43), slope(t * 1.25, 0.43, w - L, 0, t)];
    },
    S() {
      const w = W(0.5),
        at = (x, y) => [L * 0.8 + x * (w - 1.6 * L), y];
      const path = [at(0.94, 0.76), at(0.84, 0.92), at(0.52, top), at(0.13, 0.9), at(0.04, 0.72), at(0.24, 0.57)];
      path.push(at(0.76, 0.41), at(0.98, 0.24), at(0.84, 0.08), at(0.46, low), at(0.12, 0.09), at(0.02, 0.27));
      return [w, round([path[0], ...smooth(path, [0, 1], [0, 1])], [1, 1])];
    },
    T() {
      const w = W(0.54);
      return [w, stem(w / 2), bar(top, 0, w)];
    },
    U() {
      const w = W(0.53),
        r = w / 2 - L;
      return [w, round([[L, 1], [L, 0.32], ...arc(w / 2, 0.3, r, 0.3 - low, 180, 360)]), { path: [[w - L, 1], [w - L, 0.28]], weight: t }]; // prettier-ignore
    },
    V() {
      const w = W(0.56);
      return [w, slope(L, 1, w * 0.52, 0, t), slope(w - n / 2, 1, w * 0.52 + 0.02, 0, n)];
    },
    W() {
      const w = W(0.84);
      return [
        w,
        slope(L, 1, w * 0.29, 0, t),
        slope(w * 0.5, 0.9, w * 0.29 + 0.02, 0, n),
        slope(w * 0.5, 0.9, w * 0.74, 0, t),
        slope(w - n / 2, 1, w * 0.74 + 0.02, 0, n),
      ];
    },
    X() {
      const w = W(0.55);
      return [w, slope(L, 1, w - L, 0, t), slope(w - n, 1, n, 0, n)];
    },
    Y() {
      const w = W(0.55),
        m = w * 0.52;
      return [w, slope(L, 1, m, 0.44, t), slope(w - n / 2, 1, m + 0.02, 0.44, n), stem(m, 0.5)];
    },
    Z() {
      const w = W(0.5);
      return [w, bar(top, 0.01, w), slope(w - L * 1.1, 0.97, L * 1.1, 0.03, t * 0.9), bar(low, 0, w)];
    },
  };
  return LETTERS[ch]();
}

// Turns a drawing into points that carry their own width, and how much extra ink the pen leaves there
function letter(p, ch) {
  const large = ch >= 'A' && ch <= 'Z',
    X = p.xh,
    h = large ? X * p.cap * LARGE : X,
    t = (p.weight * X * (large ? 1.1 : 1)) / h,
    [w, ...strokes] = drawing(ch.toUpperCase(), t, t * THIN, p.width / 0.54);
  return {
    w: w * h,
    h,
    strokes: strokes.map(({ path, weight, foot, level, ends = [0, 0] }) => {
      // even steps along the path, fine enough for a width that changes
      const fine = [path[0]];
      for (let i = 1; i < path.length; i++) {
        const [a, b] = [path[i - 1], path[i]],
          m = Math.max(1, Math.ceil((Math.hypot(b[0] - a[0], b[1] - a[1]) * h) / 0.15));
        for (let j = 1; j <= m; j++) fine.push([a[0] + ((b[0] - a[0]) * j) / m, a[1] + ((b[1] - a[1]) * j) / m]);
      }
      const last = fine.length - 1;
      const pts = fine.map(([x, y], i) => {
        const a = fine[Math.max(0, i - 1)],
          b = fine[Math.min(last, i + 1)],
          down = Math.abs(b[1] - a[1]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
        // open curves are drawn in to thin ends
        const thinned = Math.max(ends[0] * (1 - (6 * i) / last), ends[1] * (1 - (6 * (last - i)) / last), 0);
        const width = weight === 'round' ? t * (THIN + (1 - THIN) * down ** 1.5 * (1 - thinned)) : weight;
        return [
          x * h,
          y * h,
          0,
          0,
          width * h,
          foot ? 0.45 * Math.min(1, Math.max(0, (0.19 * X - y * h) / (0.05 * X))) : 0,
        ];
      });
      return { pts, level };
    }),
  };
}

// ---- Spacing: letters are set so that the white between any two looks the same

const BINS = 24;
function profile({ w, strokes }, height) {
  const left = Array(BINS).fill(w),
    right = Array(BINS).fill(0);
  for (const { pts: s } of strokes)
    for (const [x, y, , , width] of s) {
      const r = width / 2;
      // stems are as wide as they are, but bars are not wider than their ends
      const flat = s.every((q) => Math.abs(q[1] - s[0][1]) < 1e-6);
      for (let b = Math.floor(((y - r) / height) * BINS); b <= ((y + r) / height) * BINS; b++) {
        if (b < 0 || b >= BINS) continue;
        left[b] = Math.min(left[b], x - (flat ? 0 : r));
        right[b] = Math.max(right[b], x + (flat ? 0 : r));
      }
    }
  return { w, left, right };
}

// from the right-hand edge of one letter to the left-hand edge of the next
export function gap(p, a, b) {
  const [one, two] = [letter(p, a), letter(p, b)],
    // compared over the height they share
    A = profile(one, Math.min(one.h, two.h)),
    B = profile(two, Math.min(one.h, two.h)),
    X = p.xh,
    apart = A.right.map((r, i) => A.w - r + B.left[i]),
    want = 0.18 * X * p.space;
  const white = (g) => apart.reduce((sum, d) => sum + Math.min(d + g, 0.36 * X), 0) / BINS;
  let g = (0.075 + p.drop) * X * p.space - Math.min(...apart); // never nearer than this
  while (white(g) < want) g += 0.005 * X;
  return g;
}

export function setWord(p, text, first = 0) {
  let x = 0;
  const strokes = [];
  [...text].forEach((ch, i, all) => {
    const one = letter(p, ch);
    for (const { pts, level } of one.strokes)
      strokes.push({ pts: pts.map(([a, ...rest]) => [x + a, ...rest]), L: first + i, sites: [], pointed: true, level });
    x += one.w + (i + 1 < all.length ? gap(p, ch, all[i + 1]) : 0);
  });
  return { strokes, w: x, text, first };
}

export const wordGap = (p) => 0.38 * p.xh * p.space;

// ---- Drop lines: a hairline that follows the right and lower edges of every stroke, just clear of the letters

// how far a point is from the inked shape of a stroke
function outside(s, x, y) {
  let near = 1e9;
  for (let i = 1; i < s.pts.length; i++) {
    const [ax, ay, , , aw] = s.pts[i - 1],
      [bx, by] = s.pts[i],
      l = Math.hypot(bx - ax, by - ay);
    if (l < 1e-6) continue;
    const u = ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l,
      v = Math.abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / l;
    near = Math.min(near, Math.hypot(Math.max(-u, u - l, 0), Math.max(v - aw / 2, 0)));
  }
  return near;
}

export function dropLines(p, strokes, pitch) {
  const X = p.xh,
    off = p.drop * X,
    out = [];
  if (!(off > 0)) return out;
  const boxes = strokes.map((s) => {
    const x = s.pts.map((q) => q[0]),
      y = s.pts.map((q) => q[1]);
    return [Math.min(...x) - X * 0.3, Math.max(...x) + X * 0.3, Math.min(...y) - X * 0.3, Math.max(...y) + X * 0.3];
  });
  strokes.forEach((s) => {
    const base = -s.row * pitch,
      roof = Math.max(...strokes.filter((o) => o.L === s.L).flatMap((o) => o.pts.map((q) => q[1])));
    for (const side of [1, -1]) {
      let run = [];
      const flush = () => {
        const long = run.reduce((a, q, i) => a + (i ? Math.hypot(q[0] - run[i - 1][0], q[1] - run[i - 1][1]) : 0), 0);
        if (long > 0.12 * X) {
          if (run[0][1] < run.at(-1)[1] - 0.01) run.reverse(); // always drawn downwards
          out.push({ row: s.row, pts: run.map(([x, y]) => [x, y, 0, 2, 0.027 * X]) });
        }
        run = [];
      };
      // work in small steps so that lines stop just where they should
      for (let i = 1; i < s.pts.length; i++) {
        const [a, b] = [s.pts[i - 1], s.pts[i]],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 1e-6) continue;
        const nx = (side * (b[1] - a[1])) / -l,
          ny = (side * (b[0] - a[0])) / l,
          steps = Math.ceil(l / 0.04);
        for (let j = 0; j < steps; j++) {
          const f = j / steps,
            r = (a[4] + (b[4] - a[4]) * f) / 2 + off,
            x = a[0] + (b[0] - a[0]) * f + nx * r,
            y = a[1] + (b[1] - a[1]) * f + ny * r;
          const lit = (nx - ny) * Math.SQRT1_2 > 0.42; // the light comes from the upper left
          const clear =
            lit &&
            y > base - 0.01 * X &&
            y < roof - 0.02 * X &&
            strokes.every((o, k) => {
              const [x0, x1, y0, y1] = boxes[k];
              return x < x0 || x > x1 || y < y0 || y > y1 || outside(o, x, y) > off * 0.97;
            });
          if (clear) run.push([x, y]);
          else flush();
        }
      }
      flush();
    }
  });
  return out;
}
