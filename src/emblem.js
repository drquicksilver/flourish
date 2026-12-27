// Shields, and the things that go with them: a coronet, laurels and a scroll, and cyphers of two or three letters
// laced through one another. Distances are in x-heights
import { pearl } from './engraving.js';
import { starOf } from './girih.js';
import { smooth } from './script.js';

const flow = (points) => [points[0], ...smooth(points)];
const line = (ink, pts, w) => ({ ink, pts: pts.map(([x, y]) => [x, y, w]) });
const swell = (ink, pts, w, least = 0.018, power = 1) => ({
  ink,
  pts: pts.map(([x, y], i) => [x, y, least + w * Math.sin(Math.PI * (i / (pts.length - 1)) ** power) ** 1.3]),
});
const both = (f) => [-1, 1].flatMap(f);

// The outline of a shield, anticlockwise from its point. `a` is half its width, its top is at `top` and its point at `foot`
export const SHIELDS = ['heater', 'plate', 'oval'];
export function shieldPath(a, top, foot, kind = 'heater') {
  if (kind === 'oval') {
    // fuller than an ellipse, since words are square
    const [cy, b] = [(top + foot) / 2, (top - foot) / 2 + 0.05];
    const list = Array.from({ length: 160 }, (_, i) => {
      const t = (Math.PI * i) / 80,
        round = (v) => Math.sign(v) * Math.abs(v) ** 0.86;
      return [1.04 * a * round(Math.sin(t)), cy - b * round(Math.cos(t))];
    });
    return [...list, list[0]];
  }
  const right = [];
  if (kind === 'plate')
    right.push([0, foot + 0.02], [0.1 * a, foot + 0.1], [0.24 * a, foot + 0.3], [0.5 * a, foot + 0.34], [a - 0.34, foot + 0.34], [a - 0.06, foot + 0.42], [a, foot + 0.74], [a, (top + foot) / 2]); // prettier-ignore
  else
    for (let i = 0; i <= 30; i++) {
      const t = i / 30,
        s = 1 - t,
        side = top - 0.5 * (top - foot);
      right.push([
        2 * s * t * a * 1.02 + t * t * a,
        s * s * foot + 2 * s * t * (foot + 0.2 * (top - foot)) + t * t * side,
      ]);
    }
  right.push(
    [a, top - 0.6],
    [a, top - 0.18],
    [a - 0.18, top],
    [a - 0.6, top - 0.07],
    [0.25 * a, top + 0.02],
    [0, top + 0.12],
  );
  const left = right.slice(1, -1).reverse().map(([x, y]) => [-x, y]); // prettier-ignore
  let list = [...right, ...left];
  // take the edge off the corners, so that any line can go round
  for (let k = 0; k < 4; k++)
    list = list.flatMap((q, i) => {
      const r = list[(i + 1) % list.length];
      return [[0.75 * q[0] + 0.25 * r[0], 0.75 * q[1] + 0.25 * r[1]], [0.25 * q[0] + 0.75 * r[0], 0.25 * q[1] + 0.75 * r[1]]]; // prettier-ignore
    });
  return [...list, list[0]];
}

// a star between two smaller ones, for those who would rather not have a crown
export function stars({ add }, R) {
  for (const [x, y, r, ink] of [
    [0, 0.42, 0.3, 'gold'],
    [-0.62, 0.2, 0.17, 'second'],
    [0.62, 0.2, 0.17, 'second'],
  ])
    // prettier-ignore
    add(starOf(ink, x * R, y * R, r * R, 6));
}
// a coronet standing on (0, 0)
export function coronet({ add, lavish }, R) {
  const a = 0.78 * R,
    up = (x) => 0.1 * R * (1 - (x / a) ** 2) * -1 + 0.12 * R, // the band curves, as a ring seen from a little above
    row = (y, w, ink = 'gold') => add(line(ink, Array.from({ length: 25 }, (_, i) => [a * (i / 12 - 1), up(a * (i / 12 - 1)) + y]), w)); // prettier-ignore
  row(0, 0.045);
  row(0.2 * R, 0.035);
  const n = lavish > 0.5 ? 5 : 3;
  for (let i = 0; i < n; i++) {
    const u = (2 * i) / (n - 1) - 1,
      x = a * 0.98 * u,
      foot = up(a * u) + 0.2 * R,
      tip = [x * 1.22, foot + R * (0.62 - 0.14 * Math.abs(u))];
    const next = i < n - 1 ? a * 0.98 * ((2 * (i + 1)) / (n - 1) - 1) : null;
    if (next !== null) {
      const u2 = (2 * (i + 1)) / (n - 1) - 1,
        to = [next * 1.22, up(a * u2) + 0.2 * R + R * (0.62 - 0.14 * Math.abs(u2))],
        low = [(tip[0] + to[0]) / 2 / 1.08, foot + 0.13 * R];
      add(line('gold', flow([tip, [(tip[0] + 2 * low[0]) / 3, low[1] + 0.12 * R], low, [(to[0] + 2 * low[0]) / 3, low[1] + 0.12 * R], to]), 0.032)); // prettier-ignore
    }
    add(pearl('gold', tip[0], tip[1] + 0.07 * R, 0.075 * R));
    add(pearl(i % 2 ? 'first' : 'second', x * 0.92, up(x * 0.92) + 0.1 * R, 0.05 * R));
  }
  for (const m of [-1, 1]) add(line('gold', [[m * a, up(a)], [m * a * 1.0, up(a) + 0.2 * R], [m * a * 0.98 * 1.22, up(a) + 0.68 * R]], 0.032)); // prettier-ignore
}

// two branches of laurel that start under the shield and rise either side of it
export function laurels(a, top, foot, lavish, square = false) {
  return both((m) => {
    const out = [],
      stem = flow([[m * 0.12, foot - 0.32], square ? [m * a * 0.72, foot - 0.16] : [m * a * 0.62, foot - 0.12 + 0.12 * (top - foot)], [m * (a + (square ? 0.5 : 0.42)), foot + (square ? 0.3 : 0.42) * (top - foot)], [m * (a + 0.5), foot + 0.72 * (top - foot)], [m * (a + 0.34), top - 0.02]]); // prettier-ignore
    out.push(swell('gold', stem, 0.03));
    const n = 6 + Math.round(4 * lavish);
    for (let i = 0; i < n; i++) {
      const at = Math.floor((stem.length - 4) * (0.16 + (0.84 * i) / (n - 1))) + 1,
        [x, y] = stem[at],
        b = stem[Math.min(stem.length - 1, at + 2)],
        c = stem[at - 1],
        head = Math.atan2(b[1] - c[1], b[0] - c[0]),
        size = 0.44 - 0.12 * (i / n);
      for (const side of [-1, 1]) {
        const inner = side === m,
          turn = head + side * 0.62,
          s = inner ? size * 0.72 : size;
        if (inner && i < n * 0.42) continue; // where the shield is
        const go = (r, bend) => [x + s * r * Math.cos(turn + side * bend), y + s * r * Math.sin(turn + side * bend)];
        out.push(swell('third', flow([go(0.14, 0), go(0.55, 0.12), go(1, -0.08)]), 0.115 * (inner ? 0.8 : 1), 0.016, 0.85)); // prettier-ignore
        if (!inner && i % 2 && i < n - 1) out.push(pearl('gold', ...go(0.62, 0.72), 0.042));
      }
    }
    return out;
  });
}

// a scroll under the shield, folded back once at each side. Its middle is at (0, y)
export function scroll(y, half) {
  const t = 0.36,
    sag = (x) => y + 0.24 * (x / half) ** 2,
    edge = (d) => Array.from({ length: 21 }, (_, i) => [half * (i / 10 - 1), sag(half * (i / 10 - 1)) + d]);
  const out = [line('gold', edge(t / 2), 0.034), line('gold', edge(-t / 2), 0.034)];
  for (const m of [-1, 1]) {
    const x = m * half,
      v = sag(half);
    out.push(line('gold', [[x, v + t / 2], [x, v - t / 2]], 0.034)); // prettier-ignore
    // the fold, in shadow, and the tail behind it with a notch in its end
    const back = x - m * 0.28,
      low = v - t / 2,
      tail = [x + m * 0.62, v - 0.02]; // where the notch starts
    out.push(line('gold', [[x, low], [back, low - 0.17]], 0.03), line('gold', [[back, low - 0.17], [back, sag(back) - t / 2]], 0.03)); // prettier-ignore
    out.push(line('gold', [[back, low - 0.17], [tail[0] + m * 0.12, low - 0.06]], 0.03)); // prettier-ignore
    out.push(line('gold', [[tail[0] + m * 0.12, low - 0.06], [tail[0] - m * 0.08, tail[1] - 0.04]], 0.03)); // prettier-ignore
    out.push(line('gold', [[tail[0] - m * 0.08, tail[1] - 0.04], [tail[0] + m * 0.12, v + t / 2 - 0.04]], 0.03)); // prettier-ignore
    out.push(line('gold', [[tail[0] + m * 0.12, v + t / 2 - 0.04], [x, v + t / 2 - 0.12]], 0.03)); // prettier-ignore
    for (let i = 0; i < 4; i++) {
      const u = x - m * (0.06 + 0.05 * i);
      out.push(line('first', [[u, sag(u) - t / 2 - 0.02], [u, low - (0.17 * (0.06 + 0.05 * i)) / 0.28 + 0.01]], 0.018)); // prettier-ignore
    }
  }
  // where a motto would be
  for (let i = -3; i <= 3; i++) {
    const x = (i * half) / 4.2;
    out.push(pearl(i % 2 ? 'second' : 'first', x, sag(x), i % 2 ? 0.04 : 0.062));
  }
  return out;
}

// ---- Cyphers

const reachOf = (strokes, k) => {
  const all = strokes.flatMap((s) => s.pts.map((q) => q[k]));
  return [Math.min(...all), Math.max(...all)];
};
// where two strokes cross, as the index into each, and the sine of the angle
function meets(a, b) {
  const out = [];
  for (let i = 1; i < a.length; i++)
    for (let j = 1; j < b.length; j++) {
      const [p, q, r, s] = [a[i - 1], a[i], b[j - 1], b[j]],
        [ux, uy, vx, vy] = [q[0] - p[0], q[1] - p[1], s[0] - r[0], s[1] - r[1]],
        cross = ux * vy - uy * vx;
      if (Math.abs(cross) < 1e-12) continue;
      const t = ((r[0] - p[0]) * vy - (r[1] - p[1]) * vx) / cross,
        u = ((r[0] - p[0]) * uy - (r[1] - p[1]) * ux) / cross;
      if (t >= 0 && t < 1 && u >= 0 && u < 1)
        out.push({ i: i - 1 + t, j: j - 1 + u, sine: Math.abs(cross) / (Math.hypot(ux, uy) * Math.hypot(vx, vy)) });
    }
  return out;
}
const shareOf = (pts, at) => at / (pts.length - 1);

// Lays two or three letters over one another, and passes each stroke over and under the others by turns. The strokes are
// a word's, in nib widths, and it returns them moved, and cut where they go under. It tries a few hundred ways and keeps
// the ones with the most clean crossings and the fewest strokes that nearly coincide: `which` is 0 for the best, and then on
export function cypher(strokes, X, which = 0) {
  const names = [...new Set(strokes.map((s) => s.L))];
  if (names.length < 2 || names.length > 3) return strokes;
  const letters = names.map((L) => {
    const own = strokes.filter((s) => s.L === L),
      [x0, x1] = reachOf(own, 0),
      [y0, y1] = reachOf(own, 1);
    return { own, w: x1 - x0, h: y1 - y0, x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
  });
  const lay = (dx, dy, k) =>
    letters.flatMap((l, n) => {
      const side = letters.length === 2 ? (n ? 1 : -1) : n - 1,
        middle = letters.length === 3 && n === 1,
        size = middle ? k : 1;
      const big = 1.45; // a cypher is the whole of the piece, so it is large
      const [cx, cy] = [side * dx, letters.length === 2 ? -side * dy : middle ? 0 : -dy];
      return l.own.map((s) => ({
        ...s,
        letter: n,
        pts: s.pts.map(([x, y, a, b, wd, ...rest]) => [
          cx + (x - l.x) * size,
          cy + (y - l.y) * size,
          a,
          b,
          wd,
          ...rest,
        ]),
      }));
    });
  const thin = (s) => ({ ...s, pts: s.pts.filter((_, i) => i % 4 === 0 || i === s.pts.length - 1) });
  const wide = (letters[0].w + letters.at(-1).w) / 2;
  const found = [];
  for (let dx = 0.16; dx <= 1; dx += 0.04)
    for (const dy of letters.length === 2 ? [0, 0.12, 0.24, 0.36, 0.48] : [-0.2, -0.1, 0, 0.1, 0.2])
      for (const k of letters.length === 3 ? [1.25, 1.4, 1.55] : [1]) {
        const reach = letters.length === 3 ? dx * 1.1 : dx * 0.62,
          all = lay(reach * wide, dy * X, k).map(thin);
        let score = -0.9 * Math.abs(dx - 0.5),
          clean = 0;
        for (let a = 0; a < all.length; a++)
          for (let b = a + 1; b < all.length; b++) {
            if (all[a].letter === all[b].letter) continue;
            const [P, Q] = [all[a].pts, all[b].pts];
            for (const q of meets(P, Q)) {
              const ends = Math.min(...[shareOf(P, q.i), shareOf(Q, q.j)].map((v) => Math.min(v, 1 - v)));
              if (q.sine < 0.42) score -= 0.8;
              else if (ends < 0.07) score -= 0.35;
              else clean++;
            }
            // strokes that run along each other
            let close = 0,
              hidden = 0;
            for (const u of P) {
              const near = Math.min(...Q.map((v) => Math.hypot(u[0] - v[0], u[1] - v[1])));
              if (near < 0.36 * X) close++;
              if (near < 0.13 * X) hidden++;
            }
            score -= 0.08 * Math.max(0, close - 6) + (hidden > 3 && (all[a].letter + all[b].letter) % 2 === 0 ? 3 : 0); // one that lies along another of its colour can’t be read
          }
        score += Math.min(clean, 5) * 0.4 - (clean < 2 ? 3 : 0) - (clean < 1 ? 2 : 0); // letters that don't cross aren't laced
        found.push({ score, args: [reach * wide, dy * X, k] });
      }
  // the best of them, and others almost as good that can be told from it
  found.sort((a, b) => b.score - a.score);
  const good = [];
  for (const o of found) {
    if (good.length === 4 || o.score < found[0].score - 2) break;
    if (good.every((q) => Math.abs(q.args[0] - o.args[0]) + Math.abs(q.args[1] - o.args[1]) > 0.26 * X)) good.push(o);
  }
  const best = good[which % good.length];
  const all = lay(...best.args).map((s) => ({ ...s, cuts: [] }));
  // by turns: along each letter in the order it is written, first over and then under
  const passes = [];
  all.forEach((s, a) =>
    all.forEach((o, b) => {
      if (b <= a || s.letter === o.letter) return;
      for (const q of meets(s.pts, o.pts)) passes.push({ a, b, ...q });
    }),
  );
  passes.sort((p, q) => p.a - q.a || p.i - q.i);
  const last = {},
    lengthTo = (pts, i) => pts.slice(1, Math.ceil(i) + 1).reduce((d, q, k) => d + Math.hypot(q[0] - pts[k][0], q[1] - pts[k][1]), 0); // prettier-ignore
  for (const { a, b, i, j, sine } of passes) {
    const pair = `${all[a].letter}${all[b].letter}`,
      half = (over) => ((over.pts[0][4] || 0.8) / 2 + 0.17) / Math.max(0.5, sine),
      // going under so near its end that only a crumb would be left beyond
      crumb = (s, at, over) => {
        const d = lengthTo(s.pts, at);
        return Math.min(d, lengthTo(s.pts, s.pts.length - 1) - d) < half(over) + 0.9;
      };
    let under = !last[pair];
    if (crumb(...(under ? [all[a], i, all[b]] : [all[b], j, all[a]])) && !crumb(...(under ? [all[b], j, all[a]] : [all[a], i, all[b]]))) under = !under; // prettier-ignore
    last[pair] = under;
    const [low, at, high] = under ? [all[a], i, all[b]] : [all[b], j, all[a]];
    low.cuts.push({ at, half: half(high) });
  }
  return all.flatMap(({ cuts, letter, ...s }) => {
    void letter;
    if (!cuts.length) return [s];
    const far = [0];
    for (let i = 1; i < s.pts.length; i++) far.push(far[i - 1] + Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1])); // prettier-ignore
    const at = (i) => far[Math.floor(i)] + (i % 1) * ((far[Math.floor(i) + 1] ?? far.at(-1)) - far[Math.floor(i)]),
      place = (d) => {
        let i = 1;
        while (i < far.length - 1 && far[i] < d) i++;
        const f = (d - far[i - 1]) / (far[i] - far[i - 1] || 1);
        return s.pts[i].map((v, k) => (s.pts[i - 1][k] ?? 0) + (v - (s.pts[i - 1][k] ?? 0)) * f);
      };
    const gaps = cuts.map((c) => [at(c.at) - c.half, at(c.at) + c.half]).sort((p, q) => p[0] - q[0]),
      out = [];
    let from = 0;
    for (const [a, b] of [...gaps, [far.at(-1), Infinity]]) {
      if (a - from > 0.5) out.push({ ...s, pts: [place(from), ...s.pts.filter((_, i) => far[i] > from + 1e-6 && far[i] < a - 1e-6), place(a)] }); // prettier-ignore
      from = Math.max(from, b);
    }
    return out;
  });
}
