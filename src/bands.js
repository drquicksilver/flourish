// Lines that go along a path. A path is a list of points, and any of these can follow any path: a single rule, three
// rules in three inks, a ribbon edged in gold, a braid, beads, a key pattern. shapes.js decides where the paths go.
//
// Distances are in x-heights, with y upwards. A band lies on the left of its path, so a path that runs anticlockwise
// has its bands inside it. Every stroke is { ink, pts: [x, y, width] }.
import { scallops, turnedBand } from './engraving.js';
import { interlace } from './knot.js';

const TURN = 2 * Math.PI;
export const RULES = {
  surprise: 'Any',
  deco: 'Three inks',
  single: 'Gold rule',
  ribbon: 'Edged in gold',
  braid: 'Braid',
  beads: 'Bead and reel',
  key: 'Key pattern',
  guilloche: 'Guilloché',
  scallops: 'Scallops',
};
// how much room each needs beside its path
export const BREADTH = { deco: 0.26, single: 0.02, ribbon: 0.2, braid: 0.46, beads: 0.3, key: 0.5, guilloche: 0.5, scallops: 0.42 }; // prettier-ignore
const FINE = 0.026;

// ---- Paths

const unit = ([a, b]) => {
  const l = Math.hypot(a, b) || 1;
  return [a / l, b / l];
};
export const lengthOf = (pts) =>
  pts.reduce((a, q, i) => (i ? a + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0), 0);

// the same path a little to one side, with its corners still sharp
export function offset(pts, d, closed = false) {
  const list = closed ? pts.slice(0, -1) : pts,
    n = list.length;
  const out = list.map((q, i) => {
    const a = closed || i ? list[(i + n - 1) % n] : null,
      b = closed || i < n - 1 ? list[(i + 1) % n] : null,
      u = a && unit([q[0] - a[0], q[1] - a[1]]),
      v = b && unit([b[0] - q[0], b[1] - q[1]]),
      [s, t] = [u || v, v || u],
      k = 1 / Math.max(0.35, 1 + s[0] * t[0] + s[1] * t[1]);
    return [q[0] - (s[1] + t[1]) * k * d, q[1] + (s[0] + t[0]) * k * d];
  });
  if (!closed) return out;
  // where a curved path turns more tightly than that, the new one would loop over itself
  const kept = n > 40 ? out.filter(([x, y]) => list.every(([a, b]) => Math.hypot(a - x, b - y) > Math.abs(d) * 0.96)) : out; // prettier-ignore
  return [...kept, kept[0]];
}
// a path without some of its beginning and end
export function trim(pts, from, to = from) {
  const long = lengthOf(pts);
  if (from + to >= long - 0.05) return null;
  const out = [];
  let far = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      at = (d) => [0, 1].map((k) => a[k] + ((b[k] - a[k]) * (d - far)) / (l || 1));
    if (far + l > from && far < long - to) {
      if (!out.length) out.push(at(Math.max(far, from)));
      out.push(at(Math.min(far + l, long - to)));
    }
    far += l;
  }
  return out;
}
// where something is: so far along a path, and so far to its left
function rail(pts, closed) {
  const far = [0];
  for (let i = 1; i < pts.length; i++)
    far.push(far[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const long = far.at(-1);
  const spot = (s) => {
    let e = closed ? ((s % long) + long) % long : Math.min(long, Math.max(0, s)),
      [lo, hi] = [1, far.length - 1];
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (far[mid] < e) lo = mid + 1;
      else hi = mid;
    }
    const [a, b] = [pts[lo - 1], pts[lo]],
      f = (e - far[lo - 1]) / (far[lo] - far[lo - 1] || 1);
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  };
  return {
    long,
    at(s, d) {
      const [x, y] = spot(s),
        [a, b] = [spot(s - 0.03), spot(s + 0.03)],
        [u, v] = unit([b[0] - a[0], b[1] - a[1]]);
      return [x - v * d, y + u * d, Math.atan2(v, u)];
    },
  };
}
// the stretches of a path between its sharp corners
function runs(pts, closed, bend = 0.8) {
  const list = closed ? pts.slice(0, -1) : pts,
    n = list.length,
    sharp = (i) => {
      const [a, q, b] = [list[(i + n - 1) % n], list[i % n], list[(i + 1) % n]],
        [u, v] = [unit([q[0] - a[0], q[1] - a[1]]), unit([b[0] - q[0], b[1] - q[1]])];
      return u[0] * v[0] + u[1] * v[1] < bend;
    };
  if (!closed) {
    const out = [[list[0]]];
    for (let i = 1; i < n; i++) {
      out.at(-1).push(list[i]);
      if (i < n - 1 && sharp(i)) out.push([list[i]]);
    }
    return out;
  }
  const first = list.findIndex((_, i) => sharp(i));
  if (first < 0) return null; // it goes round without any
  const round = [...list.slice(first), ...list.slice(0, first + 1)];
  return runs(round, false, bend);
}

// ---- Small solid things

export const line = (ink, pts, w, more = {}) => ({ ink, pts: pts.map(([x, y]) => [x, y, w]), ...more });
// Broad lines are made a side at a time, so that the corners are crisp. At a square corner each side starts beside the
// end of the last; at a shallow one both run on just far enough to meet in a point
export function sides(ink, pts, w) {
  const closed = Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 1e-6,
    all = runs(pts, closed, 0.9);
  if (!all || all.length < 2) return [line(ink, pts, w)];
  const heads = (run) => [unit([run[1][0] - run[0][0], run[1][1] - run[0][1]]), unit([run.at(-1)[0] - run.at(-2)[0], run.at(-1)[1] - run.at(-2)[1]])]; // prettier-ignore
  // how far the sides either side of a corner run past it: [the one that ends, the one that begins]
  const past = (one, two) => {
    const [, a] = heads(one),
      [b] = heads(two),
      cos = a[0] * b[0] + a[1] * b[1];
    if (cos < 0.3) return [w / 2, -w / 2];
    const on = (w / 2) * Math.tan(Math.acos(Math.min(1, cos)) / 2);
    return [on, on];
  };
  return all.map((run, i) => {
    const [a, b] = heads(run),
      n = all.length,
      before = closed || i ? past(all[(i + n - 1) % n], run)[1] : 0,
      after = closed || i < n - 1 ? past(run, all[(i + 1) % n])[0] : 0,
      out = run.map((q) => [...q]);
    out[0] = [out[0][0] - a[0] * before, out[0][1] - a[1] * before];
    out[out.length - 1] = [out.at(-1)[0] + b[0] * after, out.at(-1)[1] + b[1] * after];
    return line(ink, out, w);
  });
}
export const diamond = (ink, x, y, r, more = {}) => ({
  ink,
  pts: Array.from({ length: 21 }, (_, i) => [x, y + r * (1 - i / 10), Math.max(0.012, 2 * r * (1 - Math.abs(1 - i / 10)))]), // prettier-ignore
  ...more,
});
export const disc = (ink, x, y, r, more = {}) => ({
  ink,
  pts: Array.from({ length: 17 }, (_, i) => {
    const u = (i / 8 - 1) * 0.98;
    return [x + r * u, y, 2 * r * Math.sqrt(1 - u * u)];
  }),
  ...more,
});
export const square = (ink, x, y, r, more = {}) => line(ink, [[x, y - r], [x, y + r]], 2 * r, more); // prettier-ignore
// a square with a smaller one of another colour in the middle of it
export const window = (x, y, r, pane = 'first') => [
  line('gold', [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r], [x - r, y - r]], 0.42 * r), // prettier-ignore
  square(pane, x, y, 0.5 * r),
];

// a strand of a knot or a braid: a colour with a line of gold down each side
export function edged(ink, pieces, wide) {
  return pieces.flatMap((pts) => [
    ...[1, -1].map((m) => line('gold', offset(pts, m * wide * 0.42), wide * 0.17)),
    line(ink, pts, wide * 0.56),
  ]);
}
export const woven = (loops, wide, gap, dress) =>
  interlace(
    loops.map(([, pts]) => pts),
    wide,
    gap,
  ).flatMap(({ path, pts }) => dress(loops[path][0], [pts], wide));

// ---- The bands

const INKS = ['first', 'second', 'third'];
const BAND = {
  single: (pts) => [line('gold', pts, 0.045)],

  // each rule stops short of the one outside it, and a closed path is opened in the middle of its sides to let them
  deco(pts, closed, { arms }) {
    const steps = [0.34, 0.68],
      parts = closed ? arms || [] : [pts],
      out = [line('gold', pts, 0.036)];
    [['first', 0.13], ['second', 0.24]].forEach(([ink, d], i) => {
      if (closed && !arms) out.push(line(ink, offset(pts, d, true), FINE));
      for (const arm of parts) {
        const cut = trim(offset(arm, d), steps[i]);
        if (cut) out.push(line(ink, cut, FINE));
      }
    }); // prettier-ignore
    return out;
  },

  ribbon: (pts, closed) => [
    line('gold', pts, FINE),
    line('gold', offset(pts, 0.2, closed), FINE),
    ...sides('first', offset(pts, 0.1, closed), 0.105),
  ],

  // three strands if it goes all the way round, and two that turn back at the ends if it doesn't
  braid(pts, closed) {
    const { at, long } = rail(pts, closed),
      middle = BREADTH.braid / 2,
      out = [line('gold', pts, FINE), line('gold', offset(pts, BREADTH.braid, closed), FINE)];
    if (closed) {
      const n = Math.max(6, Math.round(long / 0.62)),
        steps = n * 40;
      const strands = INKS.map((ink, k) => [
        ink,
        Array.from({ length: steps }, (_, i) => {
          const f = (i + 0.37) / steps;
          return at(f * long, middle + 0.105 * Math.sin(TURN * (n * f + k / 3))).slice(0, 2);
        }),
      ]);
      return [...out, ...woven(strands, 0.092, 0.018, edged)];
    }
    const n = Math.max(2, Math.round((long - 0.12) / 0.4)),
      lobe = (long - 0.12) / n,
      half = 0.085; // cut away on either side of a crossing, for the strand that goes under
    for (const [ink, m] of [
      ['first', 1],
      ['second', -1],
    ]) {
      // each goes under at every other crossing
      const cuts = [];
      for (let c = 1; c < n; c++) if (c % 2 === (m > 0 ? 0 : 1)) cuts.push(c * lobe);
      const stops = [0, ...cuts.flatMap((c) => [c - half, c + half]), n * lobe];
      for (let k = 0; k < stops.length; k += 2) {
        const [a, b] = [stops[k], stops[k + 1]],
          steps = Math.max(4, Math.ceil((b - a) / 0.03));
        out.push(...edged(ink, [Array.from({ length: steps + 1 }, (_, i) => {
          const at0 = a + ((b - a) * i) / steps;
          return at(0.06 + at0, middle + m * 0.11 * Math.sin((Math.PI * at0) / lobe)).slice(0, 2);
        })], 0.1)); // prettier-ignore
      }
    }
    return out;
  },

  // a long bead and a pair of reels, over and over, as on a classical moulding
  beads(pts, closed) {
    const out = [line('gold', pts, FINE), line('gold', offset(pts, BREADTH.beads, closed), FINE)],
      middle = BREADTH.beads / 2;
    const whole = runs(pts, closed);
    for (const [r, run] of (whole || [pts]).entries()) {
      const loop = closed && !whole,
        { at, long } = rail(run, loop),
        free = (end) => !closed && (end ? r === whole.length - 1 : r === 0), // rather than running into a corner
        from = loop ? 0 : free(0) ? 0.17 : 0.34,
        to = loop ? 0 : free(1) ? 0.17 : 0.34,
        room = long - from - to;
      if (room < 0.62 && !loop) {
        // only one of them fits
        const [x, y] = [0, 1].map((k) => (at(long / 2 - 0.1, middle)[k] + at(long / 2 + 0.1, middle)[k]) / 2);
        out.push(diamond('second', x, y, 0.08));
        continue;
      }
      // an even number of gaps, so that both ends are the same colour, and so is a ring where it meets itself
      const n = 2 * Math.max(1, Math.round(room / 0.88)),
        gap = room / n,
        ends = from;
      for (let i = 0; i < n + (loop ? 0 : 1); i++) {
        const s = ends + i * gap,
          bead = Array.from({ length: 13 }, (_, j) => {
            const u = (j / 6 - 1) * 0.97,
              [x, y] = at(s + 0.115 * u, middle);
            return [x, y, 0.15 * Math.sqrt(1 - u * u) + 0.01];
          });
        out.push({ ink: i % 2 ? 'second' : 'first', pts: bead });
        if (i === n) continue;
        for (const m of [-1, 1]) out.push(line('gold', [at(s + gap / 2 + m * 0.032, middle - 0.07), at(s + gap / 2 + m * 0.032, middle + 0.07)], 0.032)); // prettier-ignore
      }
    }
    return out;
  },

  // a line that winds into a square and out again. Corners are left for something solid
  key(pts, closed) {
    const out = [line('gold', pts, FINE), line('gold', offset(pts, BREADTH.key, closed), FINE)],
      whole = runs(pts, closed),
      [low, high] = [0.095, BREADTH.key - 0.095],
      u = (high - low) / 4;
    for (const [r, run] of (whole || [pts]).entries()) {
      const loop = closed && !whole,
        { at, long } = rail(run, loop),
        free = (end) => !closed && (end ? r === whole.length - 1 : r === 0),
        from = loop ? 0 : free(0) ? 0.06 : BREADTH.key + 0.06,
        to = loop ? 0 : free(1) ? 0.06 : BREADTH.key + 0.06,
        spare = loop ? 0 : 2, // nothing follows the last one, so it needs no gap after it
        n = Math.floor(((long - from - to) / u + spare) / 6),
        k = (long - from - to) / ((n * 6 - spare) * u); // stretched a little, so that it comes out whole
      if (n < 1) continue;
      // each winding is a stroke of its own, standing on a line that runs underneath them all
      for (let i = 0; i < n; i++) {
        const path = [[0, 0], [0, 4], [4, 4], [4, 1.35], [1.9, 1.35], [1.9, 2.75]].map(([a, b]) => [from + (i * 6 + a) * u * k, low + b * u]); // prettier-ignore
        const fine = path.flatMap((q, j) => (j ? Array.from({ length: 6 }, (_, m) => [0, 1].map((c) => path[j - 1][c] + ((q[c] - path[j - 1][c]) * (m + 1)) / 6)) : [q])); // prettier-ignore
        out.push(line('first', fine.map(([s, d]) => at(s, d)), 0.046)); // prettier-ignore
      }
      const steps = Math.max(3, Math.ceil(long / 0.1)),
        foot = Array.from({ length: steps }, (_, i) => at(from + ((long - from - to) * i) / (steps - 1), low));
      out.push(line('first', foot, 0.046));
    }
    return out;
  },

  // engine turning, between two hairlines
  guilloche: (pts, closed, { twist }) => [
    line('gold', pts, FINE),
    line('gold', offset(pts, BREADTH.guilloche, closed), FINE),
    ...turnedBand(rail(offset(pts, BREADTH.guilloche / 2, closed), closed), BREADTH.guilloche, closed, twist),
  ],

  // corners are left for something solid
  scallops(pts, closed, { edge }) {
    const whole = runs(pts, closed),
      list = (whole || [pts]).map((run, r) => {
        const loop = closed && !whole,
          free = (end) => !closed && (end ? r === whole.length - 1 : r === 0);
        const [from, to] = [0, 1].map((end) => (loop || free(end) ? 0 : BREADTH.scallops + 0.03));
        return { ...rail(run, loop), from, to, loop };
      });
    return [line('first', pts, 0.036), line('gold', offset(pts, 0.065, closed), 0.02), ...scallops(list, BREADTH.scallops, edge)]; // prettier-ignore
  },
};

// `arms` are the pieces of a closed path from the middle of one side to the middle of the next, if it has corners
export const band = (rule, pts, closed = false, more = {}) => BAND[rule](pts, closed, more);
