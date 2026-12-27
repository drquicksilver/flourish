// Performance: how the pen moves through the strokes, and the ink outline it leaves.
import { NIB_MM, STEP, convexHull, countUpTo, nibAngle, nibCorners, wander } from './geometry.js';
import { setLines } from './layout.js';

// the margin on each side of a page, as a share of the width and height together
const MARGIN = 0.03;

export const VERTS = 12; // vertices per ink step, four floats each: x, y, speed, film

const FADE = 20; // how far the second ink colours the first, in nib widths, once an initial is finished

// How much of the second ink is under one part of the nib, `side` from -1 to 1, after writing `since` nib widths
function tint(blend, side, since) {
  const ease = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  // a colour on each corner: they meet and mingle in the middle, and the line between them wanders a little
  if (blend === 'split') return ease(-0.45, 0.75, side + 0.22 * wander(Math.floor(since / 6), 80));
  // initials are in the second ink, as rubricators wrote them. It goes on over a nib already full of the first,
  // so it leaves first, and what is left of it runs out through the next letter
  if (blend === 'loaded') return 0.96 * (1 - ease(1, FADE, since + side));
  return 0;
}

// The outline a pointed pen leaves between samples i - 1 and i: as wide as it is pressed, square to its path.
// It reaches back a little under the previous step, so no gap shows on the outside of a bend
// level cuts it straight across the page instead, for slanting strokes that stand on the line
function ribbon(q, i, level) {
  const [ax, ay] = q[i - 1],
    [bx, by] = q[i],
    l = Math.hypot(bx - ax, by - ay) || 1,
    dx = (bx - ax) / l,
    dy = (by - ay) / l,
    a = q[i - 1][4] / 2,
    b = q[i][4] / 2,
    back = 0.04;
  if (level) {
    const k = 1 / Math.max(0.3, Math.abs(dy));
    return [
      [ax - a * k, ay],
      [ax + a * k, ay],
      [bx - b * k, by],
      [bx + b * k, by],
    ];
  }
  return [
    [ax - dx * back - dy * a, ay - dy * back + dx * a],
    [ax - dx * back + dy * a, ay - dy * back - dx * a],
    [bx - dy * b, by + dx * b],
    [bx + dy * b, by - dx * b],
  ];
}

// how much ink a step of a pointed pen uses: the area it covers
const draws = (sample) => STEP * sample[4];

// Returns a performance:
//   path   rows of [x, y, height above the paper, time, speed (-1 in the air), nib turn]
//   cam    the same without trips to the inkwell, for the camera to follow
//   spans  when each stroke is written, the letter and row or the part of an ornament it belongs to, and the area it covers
//   verts  triangles for each ink step; times is when each is laid, and slots which ink it is. quick marks hairlines drawn at speed
//   lay    the layout; x0..y1 is the area it covers; dur is its length in seconds
// flat moves the pen at one constant speed over the same total writing time
export function perform(p, text, aspect, flat = false) {
  const lay = setLines(p, text, aspect),
    strokes = lay.strokes,
    V = p.tempo / NIB_MM;
  let len = 0,
    time = 0;
  for (const s of strokes) {
    const [x0, y0, t0 = s.turn || 0, f0 = 0, w0 = 0, c0 = 0] = s.pts[0];
    const q = [[x0, y0, t0, f0, w0, c0]];
    let acc = 0;
    for (let i = 1; i < s.pts.length; i++) {
      // points may carry a nib turn of their own, how freely the pen moves there (0 to 1),
      // for a pointed pen, how wide the line is (for a broad one, how far it is lifted), and how much extra ink is left there (1 for twice as much)
      let [ax, ay, at = s.turn || 0, af = 0, aw = 0] = s.pts[i - 1];
      const [bx, by, bt = s.turn || 0, bf = 0, bw = 0, bc = 0] = s.pts[i];
      let d = Math.hypot(bx - ax, by - ay);
      while (acc + d >= STEP) {
        const f = (STEP - acc) / d;
        ax += (bx - ax) * f;
        ay += (by - ay) * f;
        at += (bt - at) * f;
        af += (bf - af) * f;
        aw += (bw - aw) * f;
        q.push([ax, ay, at, af, aw, bc]);
        d = Math.hypot(bx - ax, by - ay);
        acc = 0;
      }
      acc += d;
    }
    const n = q.length,
      v = new Float32Array(n),
      top = V * (1 + 0.18 * p.drift * wander(s.L, 6)),
      acc2 = ((top * top) / p.ease) * STEP;
    for (let i = 0; i < n; i++) {
      const a = q[Math.max(0, i - 3)],
        b = q[i],
        c = q[Math.min(n - 1, i + 3)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        m = Math.hypot(c[0] - b[0], c[1] - b[1]),
        o = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const cr = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
      let r = cr < 1e-7 ? 99 : (l * m * o) / (2 * cr);
      const turn = l && m ? ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) / (l * m) : 1;
      let f = Math.min(1, (r / 3) ** p.curve);
      if (turn < 0.5) f = Math.min(f, 0.2); // a reversal is nearly a stop
      const dy = o ? (c[1] - a[1]) / o : 0;
      v[i] = Math.max(0.08, f) * top * (1 + (p.up - 1) * Math.max(0, dy)) * (1 + 0.4 * b[3]);
      if (s.pointed) v[i] *= 1 - 0.35 * b[4]; // pressing slows the hand
    }
    v[0] = 0.08 * top;
    v[n - 1] = Math.min(v[n - 1], (s.flick ? 0.75 : 0.08) * top);
    for (let i = 1; i < n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + acc2));
    for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + acc2));
    s.q = q;
    s.v = v;
    len += (n - 1) * STEP;
    for (let i = 1; i < n; i++) time += (2 * STEP) / (v[i] + v[i - 1]);
  }
  if (flat) for (const s of strokes) s.v.fill(len / time);
  // timeline rows: x, y, height above the paper, time, speed
  const path = [],
    ink = [],
    spans = [];
  let t = 0,
    last = null,
    load = 1,
    was = 0,
    used = 0,
    since = 0, // how far it has written since the last initial
    initial = strokes[0]?.L,
    held = strokes[0]?.slot || 0; // the ink in the pen
  for (const s of strokes) {
    const from = path.length;
    const [sx, sy] = s.q[0],
      need = s.pointed ? s.q.reduce((sum, a) => sum + draws(a), 0) / p.dip : (s.q.length * STEP) / p.dip;
    let dipped = false;
    // a second pen, in the other hand, drops ink in: there's no trip to the inkwell for that
    const other = !s.dab && (s.slot || 0) !== held,
      reload = s.merged && s.initial && p.blend === 'loaded' && s.L !== initial;
    // and nobody starts a swash without enough ink to finish it
    if (
      last &&
      !s.dab &&
      (other || reload || load < (s.pointed ? 0.5 : 0.27) || load < need * 0.6 || (s.swashed && load < need + 0.3))
    ) {
      dipped = true;
      held = s.slot || 0;
      load = 1;
      used = 0;
    }
    if (s.initial) {
      initial = s.L;
      since = 0;
    }
    if (dipped) {
      const [ax, ay] = last,
        ex = p.xh + 6;
      for (let i = 1; i <= 44; i++) {
        const u = i / 44,
          e = Math.sin(Math.PI * u) ** 2,
          b = u * u * (3 - 2 * u),
          q = [
            ax + (sx - ax) * b + e * ex * 1.3,
            ay + (sy - ay) * b - e * ex * 1.5,
            Math.min(1.4, e * 2.4 + (u < 0.5 ? 0 : 0.3 * (1 - u))),
            t + 1.9 * u,
            -1,
          ];
        q.dip = true;
        path.push(q);
      }
      t += 1.9;
    } else if (last) {
      const [ax, ay] = last,
        D = Math.hypot(sx - ax, sy - ay),
        far = D < 4 ? D : 4 * Math.sqrt(D / 4),
        dur = far / (V * p.air) + 0.08;
      for (let i = 1; i <= 20; i++) {
        const u = i / 20,
          e = flat ? u : u * u * u * (u * (6 * u - 15) + 10);
        path.push([ax + (sx - ax) * e, ay + (sy - ay) * e, Math.sin(Math.PI * u * 0.86), t + dur * u, -1]);
      }
      t += dur;
    } else {
      path.push([sx, sy, 1, 0, -1]);
      t = 0.35;
    }
    const set = Math.max(0.02, p.pause);
    path.push([sx, sy, last ? 0.3 : 0.5, t + set * 0.3, -1]);
    t += set;
    const touch = path.length,
      began = t;
    s.q.forEach((a, i) => {
      if (i) t += (2 * STEP) / (s.v[i] + s.v[i - 1]);
      path.push([a[0], a[1], 0, t, s.v[i], a[2]]);
      if (i) {
        if (!s.dab) used += STEP;
        if (!s.initial) since += STEP;
        if (!s.dab) load = Math.max(0, load - (s.pointed ? draws(a) : STEP) / p.dip);
        // a pen with several nibs lays several lines at once
        for (const off of s.rake || [0])
          ink.push([
            off ? [s.q[i - 1][0], s.q[i - 1][1] + off, ...s.q[i - 1].slice(2)] : s.q[i - 1],
            off ? [a[0], a[1] + off, ...a.slice(2)] : a,
            t,
            s.v[i] / V,
            (1.3 - 0.5 * Math.min(1, s.v[i] / V)) *
              (0.4 + 0.6 * Math.min(1, (s.dab ? 1 : load) * 2.2) ** 0.7) *
              (s.pointed ? 0.86 + 0.28 * a[4] : 1) * // open tines let out more ink
              (1 + (a[5] || 0)),
            a[2],
            s.pointed ? ribbon(s.q, i, s.level).map(([x, y]) => [x, y + off]) : null,
            s.slot || 0,
            s.merged ? (p.blend === 'loaded' ? since : used) : -1, // how far it has written since that ink was taken
            !!s.swift,
          ]);
      }
    });
    const reach = Math.max(0, ...(s.rake || []).map(Math.abs));
    spans.push({
      from: began,
      to: t,
      L: s.L,
      row: s.row,
      part: s.part,
      line: s.put?.([0, 0])[1], // the height of its baseline
      pts: s.q,
      x0: Math.min(...s.q.map((q) => q[0])) - 0.5,
      x1: Math.max(...s.q.map((q) => q[0])) + 0.5,
      y0: Math.min(...s.q.map((q) => q[1])) - 0.5 - reach,
      y1: Math.max(...s.q.map((q) => q[1])) + 0.5 + reach,
    });
    // in the air, the hand turns the nib ready for the next stroke
    for (let i = from; i < touch; i++) path[i][5] = was + ((s.q[0][2] - was) * (i - from + 1)) / (touch - from);
    was = s.q.at(-1)[2];
    last = s.q.at(-1);
  }
  path.push([last[0] + 0.5, last[1] + 0.8, 1, t + 0.3, -1, was]);
  // each step inks the exact area swept by the nib: the convex hull of its two positions
  const nibs = {},
    // a broad nib that is being lifted touches the paper with less of its edge
    nibFor = (turn, lift = 0) =>
      (nibs[`${Math.round(turn * 4)} ${Math.round(lift * 240)}`] ||= nibCorners(nibAngle(p, turn), Math.max(0.08, 1 - Math.round(lift * 240) / 240))); // prettier-ignore
  const verts = new Float32Array(ink.length * 48),
    times = new Float32Array(ink.length),
    slots = new Uint8Array(ink.length),
    quick = new Uint8Array(ink.length),
    tints = new Float32Array(ink.length * VERTS);
  ink.forEach(([a, b, tt, sp, film, tw, outline, slot, since, swift], i) => {
    slots[i] = slot;
    quick[i] = swift;
    const nib = nibFor(tw, outline ? 0 : b[4]);
    const h = convexHull(
      outline || [...nib.map((n) => [a[0] + n[0], a[1] + n[1]]), ...nib.map((n) => [b[0] + n[0], b[1] + n[1]])],
    );
    // which part of the nib each corner of the outline lies under, from -1 to 1
    const along = outline ? [a[1] - b[1], b[0] - a[0]] : [nib[1][0] - nib[0][0], nib[1][1] - nib[0][1]],
      l = Math.hypot(...along) || 1,
      half = outline ? Math.max(0.05, b[4] / 2) : Math.max(0.05, (1 - b[4]) / 2);
    const across = (v) => ((v[0] - b[0]) * along[0] + (v[1] - b[1]) * along[1]) / l / half;
    let o = i * 48,
      c = i * VERTS;
    for (let j = 1; j <= 4; j++)
      for (const v of [h[0], h[Math.min(j, h.length - 1)], h[Math.min(j + 1, h.length - 1)]]) {
        verts[o++] = v[0];
        verts[o++] = v[1];
        verts[o++] = sp;
        verts[o++] = film;
        tints[c++] = since < 0 ? 0 : tint(p.blend, across(v), since);
      }
    times[i] = tt;
  });
  const cam = path.filter((q) => !q.dip);
  // the page: as far as the ink goes, and the same margin all the way round, which grows with the piece
  let [x0, x1, y0, y1] = [1e9, -1e9, 1e9, -1e9];
  for (let i = 0; i < verts.length; i += 4) {
    x0 = Math.min(x0, verts[i]);
    x1 = Math.max(x1, verts[i]);
    y0 = Math.min(y0, verts[i + 1]);
    y1 = Math.max(y1, verts[i + 1]);
  }
  const margin = 0.4 + MARGIN * (x1 - x0 + (y1 - y0));
  return {
    path,
    cam,
    spans,
    verts,
    times,
    slots,
    quick,
    tints,
    lay,
    dur: t + 0.3,
    x0: x0 - margin,
    x1: x1 + margin,
    y0: y0 - margin,
    y1: y1 + margin,
    xh: p.xh,
  };
}

// where the pen is at time t
export function penAt(m, t, P = m.path) {
  const i = countUpTo(P.length, (j) => P[j][3], t);
  if (!i) return P[0];
  if (i >= P.length) return P.at(-1);
  const a = P[i - 1],
    b = P[i],
    f = (t - a[3]) / (b[3] - a[3] || 1);
  return [0, 1, 2, 3, 4, 5].map((k) => a[k] + ((b[k] || 0) - a[k]) * f);
}
