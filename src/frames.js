// The more formal arrangements, for compose.js: a knotwork panel with a vine growing out of it, a ruled frame that
// something has broken into, a border of loops tied with flowers, and gold filigree. Each is given the composer's
// tools. Everything is in units from the middle of the words, which reach `w` to either side and `h` up and down.
import { ring, twist } from './knot.js';
import { inked, scaled } from './knotwork.js';
import { design, draw, flipX, flipY, rectangle } from './plait.js';
import { blade } from './sprigs.js';
import { along, always, curve, swell } from './strokes.js';

const TURN = 2 * Math.PI;
const SQUARE = 25; // the side of one square of a plait's grid
const step = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

// ---- Parts

// a line of the same thickness all the way, and a diamond
const rule = ({ mark }, ink, a, b, wide, stage = 1) => {
  const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 14));
  mark(
    ink,
    step(0, 1, n).map((t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, wide]),
    stage,
  );
};
const diamond = ({ mark }, ink, x, y, r) =>
  mark(
    ink,
    step(-1, 1, 20).map((t) => [x, y + r * t, Math.max(0.8, 2 * r * (1 - Math.abs(t)))]),
    9,
  );
const pearls = (t, x, y, across = true, r = 8) => {
  diamond(t, 'gold', x, y, r);
  for (const m of [1, -1]) t.dot('second', x + (across ? 21 * m : 0), y + (across ? 0 : 21 * m), 3.6, 5);
};
// a stem with leaves down both sides of it, getting smaller
const spray = (t, points, leaves, z = 1) => {
  t.pen('first', swell(4 * z, 0.3), points, 'turned', 1);
  const at = along(points);
  for (let j = 0; j < leaves; j++)
    for (const side of [1, -1]) {
      const f = (j + (side > 0 ? 0.35 : 0.75)) / leaves,
        [x, y, a] = at(0.08 + 0.86 * f);
      blade(t, x, y, a + 0.62 * side, (32 - 13 * f) * z, (10 - 3 * f) * z, side);
    }
  const [x, y, a] = at(1);
  blade(t, x, y, a, 20 * z, 7 * z);
};

// ---- A knotwork panel beside the words, like the bar of an old border, and a vine growing out of it over and under them
export function panel(c) {
  const { w, h, lavish, roll, pick, kit, weave, tools, keep, vineOn, head, tryEach, block } = c,
    both = roll(41) > 0.72,
    wide = roll(42) > 0.6 ? 4 : 3,
    rows = Math.max(9, Math.round((2 * h + 90) / SQUARE)),
    [pw, ph] = [wide * SQUARE, rows * SQUARE],
    cx = w + 58 + pw / 2,
    top = -ph / 2,
    chained = roll(43) > 0.66;
  let loops;
  if (chained) {
    // rings linked in a row, with a twist of two strands running
    // through them all. The twist crosses in the middle of every ring, well away from the links
    const n = Math.max(3, Math.ceil(ph / (pw * 0.6)) - 1),
      gap = (ph - 4) / (n + 1),
      r = gap / 1.36;
    loops = [
      ...Array.from({ length: n }, (_, j) => ['second', ring(0, top + 2 + (j + 1) * gap, r)]),
      ['gold', twist(ph - 4, 0.62 * r, n + 1).map(([u, v]) => [v, u + top + 2])],
    ];
  } else {
    const plait = design(rectangle(wide, rows), {
      mirrors: [flipX(wide), flipY(rows)],
      seed: c.arrange,
      share: 0.26,
      crosses: 1,
      tries: 50,
    });
    loops = inked(scaled(draw(plait.loops), SQUARE, -pw / 2, top), 'gold', 'second');
  }
  for (const m of both ? [-1, 1] : [-1]) {
    const x = m * cx;
    keep(
      weave(loops, 7, 2.6, ([a, b]) => [x + a, b]),
      'knotwork',
      [x, 0],
      8,
    );
    const t = tools(),
      [ex, ey] = [pw / 2 + 11, ph / 2 + 11];
    for (const s of [1, -1]) {
      rule(t, 'gold', [x + s * ex, -ey - 14], [x + s * ex, ey + 14], 4.6, 9);
      rule(t, 'first', [x + s * (ex + 9), -ey], [x + s * (ex + 9), ey], 2);
      rule(t, 'gold', [x - ex - 12, s * ey], [x + ex + 12, s * ey], 4.6, 9);
      t.dot('second', x + m * ex, s * (ey + 21), 4.5, 5);
    }
    keep(t.done(), 'frame', [x, 0], 10);
    block(x, 0, ex + 12, ey + 12);
  }
  // the vines set off from the ends of the panel and run along the words
  const y = Math.max(h + 104, ph / 2 + 44),
    from = -cx,
    to = both ? -34 : w + 60 + 50 * lavish;
  for (const [i, s] of [-1, 1].entries()) {
    if (i && lavish < 0.2) break;
    const start = s * (ph / 2 + 11),
      far = i && !both ? to - 0.22 * (to - from) : to,
      path = curve(
        [from, start],
        [from + 6, start + s * 26],
        [from + 40, s * (y - 4)],
        [from + 118, s * (y + 6)],
        [from + 118 + 0.35 * (far - from - 118), s * (y + 14)],
        [far - 0.3 * (far - from - 118), s * (y - 8)],
        [far, s * (y + 2)],
      ),
      waves = Math.max(2, Math.round((far - from) / 158)),
      options = { waves, size: (t) => 0.98 - 0.3 * t, leafy: lavish, side: -s, taper: 0.16 };
    for (const m of both ? [1, -1] : [1])
      vineOn(
        path.map(([a, b]) => [m * a, b]),
        { ...options, side: m * options.side },
        m,
        i,
        lavish > 0.4 && !i,
      );
    if (both) head(pick(c.open, 11 + i), 0, s * (y + 2), 27, 0.3);
  }
  // something looking on from the far side
  if (!both && lavish > 0.5)
    tryEach(
      [1, 0.82, 0.66, 0.5].map((z) => ({
        name: pick(kit.small, 44),
        x: w + 40 + 80 * z,
        y: 0,
        bw: 160 * z,
        bh: 190 * z,
        face: -1,
      })),
    );
}

// ---- Two rules round the words, as straight as they can be, with something in the way of them
export function ruled(c) {
  const { w, h, lavish, roll, pick, kit, tools, keep, motif, head, vary, block } = c,
    [W, H] = [w + 84, h + 74],
    corner = pick(['tied', 'stepped', 'scooped', 'crossed'], 51),
    t = tools();
  // who has broken in: near one end of the top or the bottom, and a smaller answer at the opposite corner
  const up = roll(52) > 0.3 ? -1 : 1,
    m = roll(53) > 0.5 ? 1 : -1,
    name = pick(roll(54) > 0.35 ? kit.animals : kit.crest, 55),
    tall = 135 + 75 * lavish,
    size = motif(name, 0, 0, Math.min(0.95 * W, 250), tall),
    gx = m * Math.max(0, W - size.w / 2 - 74 - 0.25 * W * roll(56)),
    lift = Math.max(6, size.h / 2 - (H - h) + 20), // it stands clear of the words
    guest = motif(name, gx, up * (H + lift), Math.min(0.95 * W, 250), tall, -m);
  keep(guest.list, name, [gx, up * (H + lift)], 12);
  const answer = lavish > 0.25 ? -gx * 0.96 : null;
  const holes = [
    { side: up, at: gx, half: size.w / 2 + 14 },
    ...(answer === null ? [] : [{ side: -up, at: answer, half: 40 }]),
  ];
  const cut = corner === 'crossed' ? -26 : corner === 'tied' ? 58 : 38;
  for (const [inset, ink, wide, stage] of [
    [0, 'gold', 4.6, 9],
    [13, 'first', 2, 1],
  ]) {
    const [X, Y] = [W - inset, H - inset],
      end = corner === 'crossed' ? cut + inset * 0.4 : corner === 'tied' ? cut - inset : cut;
    for (const s of [-1, 1]) {
      rule(t, ink, [s * X, -Y + end], [s * X, Y - end], wide, stage);
      // the long sides stop short of whatever is in the way, and end in a dot
      let runs = [[-X + end, X - end]];
      for (const { side, at, half } of holes)
        if (side === s)
          runs = runs.flatMap(([a, b]) => [
            [a, Math.min(b, at - half)],
            [Math.max(a, at + half), b],
          ]);
      for (const [a, b] of runs) {
        if (b - a < 12) continue;
        rule(t, ink, [a, s * Y], [b, s * Y], wide, stage);
        if (!inset) for (const x of [a, b]) if (Math.abs(x) < X - end - 1) t.dot('gold', x, s * Y, 5, 9);
      }
      for (const n of [-1, 1]) {
        const P = (u, v) => [s * (X - u), n * (Y - v)];
        if (corner === 'stepped') {
          rule(t, ink, P(0, end), P(end, end), wide, stage);
          rule(t, ink, P(end, 0), P(end, end), wide, stage);
        }
        if (corner === 'scooped')
          t.mark(
            ink,
            step(0, TURN / 4, 24).map((a) => [...P(end * Math.sin(a), end * Math.cos(a)), wide]),
            stage,
          );
      }
    }
  }
  for (const s of [-1, 1])
    for (const n of [-1, 1]) {
      if (corner === 'tied') {
        // two square rings, one an eighth of a turn from the other: a star
        const q = [
            [0, 0],
            [46, 0],
            [46, 46],
            [0, 46],
          ],
          square = q.flatMap(([a, b], i) => {
            const [u, v] = q[(i + 1) % 4];
            return step(0, 1, 16)
              .slice(0, 16)
              .map((f) => [a + (u - a) * f, b + (v - b) * f]);
          }),
          loops = [
            ['gold', square.map(([a, b]) => [a - 8, b - 8])],
            ['second', square.map(([a, b]) => [15 + (a - b) * Math.SQRT1_2, 15 + (a + b - 46) * Math.SQRT1_2])],
          ];
        keep(
          c.weave(loops, 4.6, 1.1, ([a, b]) => [s * (W - a), n * (H - b)]),
          'knotwork',
          [s * W, n * H],
          4,
        );
      } else if (corner === 'crossed') t.dot('second', s * (W - 28), n * (H - 28), 4, 5);
      else diamond(t, 'gold', s * (W - 15), n * (H - 15), 9);
    }
  // diamonds in the middle of the sides, where there is still a middle
  for (const s of [-1, 1]) {
    if (!holes.some((o) => o.side === s && Math.abs(o.at) < o.half + 44)) pearls(t, 0, s * (H + 16));
    if (h > 60) pearls(t, s * (W + 16), 0, false, 7);
  }
  keep(t.done(), 'frame', [0, H], 9);
  block(0, 0, W, H, true);
  if (answer !== null) {
    head(pick(c.open, 57), answer, -up * H, 27, 0.4);
    // leaves run out from it along the rule
    if (lavish > 0.45) {
      const s = tools(),
        long = Math.min(190, 0.5 * W) * (0.55 + 0.45 * lavish);
      for (const n of [1, -1]) {
        const l = Math.min(long, n * answer > 0 ? W - Math.abs(answer) + 40 : long);
        if (l > 50)
          spray(
            s,
            curve(
              [answer + 26 * n, -up * (H + 8)],
              [answer + n * 0.35 * l, -up * (H + 34 + 4 * vary(3))],
              [answer + n * 0.7 * l, -up * (H + 36)],
              [answer + n * l, -up * (H + 24)],
            ),
            Math.max(3, Math.round(l / 27)),
            0.85,
          );
      }
      keep(s.done(), 'spray', [answer, -up * H], 6);
    }
  }
}

// ---- A wreath of loops, tied with flowers
export function looped(c) {
  const { w, h, lavish, roll, pick, kit, tools, keep, motif, head } = c,
    crest = pick(kit.crest, 61),
    big = 120 + 60 * lavish,
    square = 2.5, // rounder than a box and squarer than an oval
    [rx, ry] = [1.13 * w + 92, 1.2 * h + 88],
    oval = step(0, TURN, 1440).map((a) => {
      const [u, v] = [Math.sin(a), -Math.cos(a)];
      return [rx * Math.sign(u) * Math.abs(u) ** (2 / square), ry * Math.sign(v) * Math.abs(v) ** (2 / square)];
    }),
    at = along(oval);
  let long = 0;
  for (let i = 1; i < oval.length; i++) long += Math.hypot(oval[i][0] - oval[i - 1][0], oval[i][1] - oval[i - 1][1]);
  const { list, w: cw } = motif(crest, 0, -ry - 12, 0.9 * rx, big, roll(62) > 0.5 ? 1 : -1);
  keep(list, crest, [0, -ry], 8);
  // places for flowers, on the right from the top to the bottom. The left is the same
  const ties = lavish < 0.25 ? [0, 0.5] : lavish < 0.6 ? [0, 0.25, 0.5] : [0, 0.14, 0.25, 0.36, 0.5],
    style = pick(['coil', 'loops', 'lace'], 63),
    t = tools();
  for (const m of [1, -1])
    for (let i = 1; i < ties.length; i++) {
      const from = ties[i - 1] * long + (i === 1 ? cw / 2 + 16 : 36),
        to = ties[i] * long - 36,
        size = 19,
        n = Math.max(1, Math.round((to - from) / { coil: 44, loops: 40, lace: 92 }[style]));
      if (to - from < 40) continue;
      // both strands start and finish at a point
      const strand = (s, tall, forward, turns = n) =>
        step(0, 1, turns * 44).map((f) => {
          const [x, y, a] = at((from + (to - from) * f) / long),
            open = Math.min(1, 6 * f, 6 * (1 - f)) ** 0.7,
            turn = TURN * turns * f,
            [u, v] = [forward * Math.sin(turn) * open, s * tall * open * (forward ? Math.cos(turn) : Math.sin(turn))];
          return [m * (x + u * Math.cos(a) - v * Math.sin(a)), y + u * Math.sin(a) + v * Math.cos(a)];
        });
      if (style === 'loops') {
        // one line that loops outwards as it goes, along a plain gold one
        const loose = step(0, 1, n * 44).map((f) => {
          const [x, y, a] = at((from + (to - from) * f) / long),
            open = Math.min(1, 5 * f, 5 * (1 - f)) ** 0.7,
            [u, v] = [-22 * Math.sin(TURN * n * f) * open, -17 * (1 - Math.cos(TURN * n * f)) * open];
          return [m * (x + u * Math.cos(a) - v * Math.sin(a)), y + u * Math.sin(a) + v * Math.cos(a)];
        });
        t.pen(i % 2 ? 'first' : 'second', always(7), loose, null, i % 2 ? 1 : 5);
        t.mark(
          'gold',
          step(0, 1, 60).map((f) => {
            const [x, y, a] = at((from + (to - from) * f) / long);
            return [m * (x - 13 * Math.sin(a)), y + 13 * Math.cos(a), 2.6];
          }),
          9,
        );
        continue;
      }
      if (style === 'coil') {
        t.pen('first', always(6), strand(1, size, 26), null, 1);
        t.pen('second', always(6), strand(-1, size, 26), null, 5);
      } else {
        // wide open eyes of one ink, with a finer line of the other round them
        t.pen('first', always(5), strand(1, 14, 0), null, 1);
        t.pen('first', always(5), strand(-1, 14, 0), null, 1);
        t.pen('second', always(2.4), strand(1, 23, 0), null, 5);
        t.pen('second', always(2.4), strand(-1, 23, 0), null, 5);
      }
      for (let j = 0; j < 2 * n && style !== 'coil'; j++) {
        const [x, y] = at((from + ((to - from) * (j + 0.5)) / (2 * n)) / long);
        t.dot('gold', m * x, y, 3.2, 9);
      }
    }
  // leaves behind every flower, along the border both ways
  for (const [i, f] of ties.entries()) {
    if (!i) continue;
    for (const m of f === 0.5 ? [1] : [1, -1]) {
      const [x, y, a] = at(f),
        z = i % 2 && ties.length > 3 ? 0.78 : 1;
      for (const way of [0, Math.PI])
        for (const lean of [-0.95, -0.5, 0.5, 0.95]) {
          const b = m > 0 ? a + way + lean : Math.PI - (a + way + lean);
          blade(t, m * x + 13 * Math.cos(b), y + 13 * Math.sin(b), b, (44 - 7 * Math.abs(lean)) * z, 11 * z);
        }
    }
  }
  keep(t.done(), 'loops', [rx, 0], 6);
  for (const [i, f] of ties.entries()) {
    if (!i) continue;
    const [x, y] = at(f),
      small = i % 2 && ties.length > 3;
    for (const m of f === 0.5 ? [1] : [1, -1]) head(pick(c.open, small ? 64 : 65), m * x, y, small ? 19 : 26, 0.3 * m);
  }
}

// ---- Gold filigree: scrolls that open out of one another until there is no more room for them
export function filigree(c) {
  const { w, h, lavish, roll, pick, kit, tools, keep, motif, head, free, claim, vary } = c,
    t = tools(),
    ends = [],
    // it keeps within a shape of its own, so that the whole of it reads as a frame
    [RX, RY] = [w + 190 + 90 * lavish, h + 185 + 50 * lavish];
  // a line that turns faster and faster, until it has wound itself up
  const volute = (x, y, heading, s, l) => {
    const pts = [[x, y]],
      n = 110;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        a = heading + s * TURN * (0.1 * u + 1.12 * u ** 3);
      x += (l / n) * Math.cos(a);
      y += (l / n) * Math.sin(a);
      pts.push([x, y]);
    }
    return pts;
  };
  const both = (pts) => [pts, pts.map(([x, y]) => [-x, y])];
  // the biggest scrolls all get their place before any smaller ones grow from them
  let made = 0;
  const waiting = [],
    branch = (...rest) => waiting.push(rest);
  const grow = (x, y, heading, s, long, depth) => {
    // the longest that fits, nudged one way or the other if need be
    let pts = null,
      l;
    search: for (const z of [1, 0.86, 0.73, 0.61, 0.5, 0.4, 0.31])
      for (const lean of [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8]) {
        l = long * z;
        const trial = volute(x, y, heading + lean, s, l);
        if (l < 64 || trial.some(([a, b]) => a < 7 || (a / RX) ** 4 + (b / RY) ** 4 > 1)) continue;
        const clear = trial.filter(([a, b]) => Math.hypot(a - x, b - y) > 30);
        if (!both(clear).every(free)) continue;
        pts = trial;
        break search;
      }
    if (!pts) return;
    made++;
    const thick = 2.5 + l / 62;
    for (const side of both(pts)) {
      t.pen('gold', (u) => thick * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, 1.25 * u)) ** 2), side, null, 9);
      claim(side, 9);
    }
    const at = along(pts),
      [ex, ey] = pts.at(-1);
    ends.push({ x: ex, y: ey, l, depth });
    // a leaf where each scroll sets off, lying along the outside of it
    for (const [f, ink, r] of [
      [0.17, 'gold', 0.13],
      [0.5, 'second', 0.1],
    ]) {
      const [u, v, a] = at(f),
        leafs = volute(u, v, a - s * 0.5, -s * 0.35, Math.max(16, r * l)),
        tip = both(leafs.filter(([p, q]) => Math.hypot(p - u, q - v) > 17));
      if (tip.every(free))
        for (const side of both(leafs)) {
          t.pen(ink, swell(4 + l / 42, 0.4), side, 'turned', ink === 'gold' ? 9 : 5);
          claim(side, 6);
        }
    }
    if (depth <= 0) return;
    for (const [i, f] of [0.26, 0.42, 0.56].slice(0, lavish > 0.5 ? 3 : 2).entries()) {
      const [u, v, a] = at(f + 0.02 * vary(made * 3 + i));
      branch(u, v, a - s * 0.42, -s, l * (0.7 - 0.09 * i), depth - 1);
    }
  };
  const depth = lavish < 0.3 ? 1 : lavish < 0.75 ? 2 : 3,
    crest = lavish > 0.4 && roll(71) > 0.35 ? pick(kit.crest, 72) : null,
    long = Math.min(560, Math.max(330, 0.95 * w + 170)),
    curlUp = roll(73) > 0.5 ? 1 : -1;
  // the middle first, so that the scrolls make room for it
  let cw = 20;
  if (crest) {
    const { list, w: wide, h: high } = motif(crest, 0, -h - 40 - 62, 230, 124, 1);
    keep(list, crest, [0, -h - 40 - high / 2], 10);
    cw = wide / 2 + 14;
  } else head(pick(c.open, 74), 0, -h - 62, 25, 0.3);
  head(pick(c.open, 75), 0, h + 62, 22, 0.3);
  branch(cw + 12, -h - 58, -0.35 * curlUp - 0.1, curlUp, long, depth);
  branch(34, h + 60, 0.3, -1, long * 0.86, depth);
  // and up and down from the middle of each side
  const x = w + 58;
  let sides = 0;
  for (const s of [-1, 1]) branch(x, s * 14, s * 0.95, s, 0.72 * long * (s < 0 ? 1 : 0.85), depth);
  while (waiting.length) {
    const next = waiting.shift(),
      before = made;
    grow(...next);
    if (next[0] === x && made > before) sides++;
  }
  if (sides) for (const m of [1, -1]) diamond(t, 'gold', m * (x - 4), 0, 11);
  // a berry in the eye of every scroll
  for (const { x: u, y: v, l } of ends)
    for (const m of [1, -1]) t.dot(l > 190 ? 'second' : 'gold', m * u, v, 2.5 + l / 75, l > 190 ? 5 : 9);
  keep(t.done(), 'filigree', [w, -h], 6);
}
