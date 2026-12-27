// Art Nouveau: long stems that travel together, part, and whip back on themselves, and one flower they were leading to.
// Nothing is the same on both sides. Distances are in x-heights from the middle of the words, which reach w and h
import { smooth } from './script.js';
import { pearl } from './engraving.js';

export const flow = (points) => [points[0], ...smooth(points)];
export const bump = (t, at, wide) => Math.exp(-(((t - at) / wide) ** 2));

// how far along each point is, from 0 to 1
function shares(pts) {
  const far = [0];
  for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); // prettier-ignore
  return far.map((d) => d / far.at(-1));
}
export const stroke = (ink, pts, width) => {
  const t = shares(pts);
  return { ink, pts: pts.map(([x, y], i) => [x, y, width(t[i])]) };
};
// a line beside another, whose distance from it changes along the way
export function beside(pts, apart) {
  const t = shares(pts);
  return pts.map(([x, y], i) => {
    const a = pts[Math.max(0, i - 2)],
      b = pts[Math.min(pts.length - 1, i + 2)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      d = apart(t[i]);
    return [x - ((b[1] - a[1]) / l) * d, y + ((b[0] - a[0]) / l) * d];
  });
}
export const part = (pts, from, to) => {
  const t = shares(pts);
  return pts.filter((_, i) => t[i] >= from && t[i] <= to);
};
// the place and heading a share of the way along
export function spot(pts, at) {
  const t = shares(pts),
    i = Math.min(
      pts.length - 3,
      Math.max(
        2,
        t.findIndex((v) => v >= at),
      ),
    ),
    [a, b] = [pts[i - 2], pts[i + 2]];
  return [...pts[i], Math.atan2(b[1] - a[1], b[0] - a[0])];
}

// a long leaf, pressed from its stalk to a tip that turns away
export function leaf(x, y, a, long, side, wide, ink = 'third') {
  const go = (r, turn) => [x + r * long * Math.cos(a + side * turn), y + r * long * Math.sin(a + side * turn)],
    pts = flow([[x, y], go(0.35, 0.32), go(0.7, 0.42), go(1, 0.24)]);
  return stroke(ink, pts, (t) => 0.018 + wide * Math.sin(Math.PI * t ** 0.8) ** 1.3);
}

// A lily seen from the side, on a stem that arrives heading `a`: petals that open and curl back at the tip
function lily(x, y, a, R, add) {
  const at = (r, turn) => [x + r * R * Math.cos(a + turn), y + r * R * Math.sin(a + turn)];
  const petal = (turn, curl, long, wide, ink) =>
    stroke(
      ink,
      flow([at(0.05, 0), at(0.36 * long, turn * 0.5), at(0.72 * long, turn * 0.86), at(0.96 * long, turn * 1.18), at(0.9 * long, turn * 1.18 + curl)]), // prettier-ignore
      (t) => 0.016 + wide * R * Math.sin(Math.PI * t ** 0.92) ** 1.25,
    );
  for (const m of [-1, 1]) add(petal(m * 1.12, m * 0.24, 0.98, 0.17, 'second'), petal(m * 0.5, m * 0.13, 1.08, 0.2, 'second')); // prettier-ignore
  for (const turn of [-0.2, 0.02, 0.23]) {
    const pts = flow([at(0.2, turn * 0.4), at(0.7, turn * 0.7), at(1.13, turn * 1.1)]);
    add(stroke('gold', pts, () => 0.022));
    const [u, v] = pts.at(-1);
    add(pearl('gold', u, v, 0.05));
  }
  // the cup it opens from
  add(leaf(...at(-0.12, 0), a, 0.42 * R, 1, 0.12 * R), leaf(...at(-0.12, 0), a, 0.42 * R, -1, 0.12 * R));
}

// A poppy: a cup of broad petals, with its stamens showing over the rim
function poppy(x, y, a, R, add) {
  const at = (r, turn) => [x + r * R * Math.cos(a + turn), y + r * R * Math.sin(a + turn)];
  const petal = (turn, long, wide, lean) =>
    stroke('second', flow([at(0.04, 0), at(0.4 * long, turn), at(0.75 * long, turn * 1.05 + lean), at(long, turn * 0.8 + lean)]), (t) => 0.02 + wide * R * Math.sin(Math.PI * t ** 0.75) ** 0.8); // prettier-ignore
  for (const m of [-1, 1]) add(petal(m * 0.98, 0.9, 0.36, -m * 0.12));
  add(petal(0, 0.86, 0.44, 0));
  for (const turn of [-0.42, -0.2, 0.02, 0.24, 0.46]) {
    const tip = at(1.14 - 0.3 * turn * turn, turn);
    add(
      stroke('gold', [at(0.62, turn * 0.7), tip], () => 0.02),
      pearl('gold', ...tip, 0.042),
    );
  }
  add(pearl('third', x, y, 0.1 * R));
}
// Bells that hang from a stem which bows over: each a flared cup with three tips
function bells(x, y, a, R, add) {
  const side = Math.cos(a) < 0 ? -1 : 1,
    // it carries on the way the stem was going, and then bows
    bow = [[x, y], ...smooth([[x, y], [x + side * 0.42 * R, y + (0.15 + 0.1 * Math.sin(a)) * R], [x + side * 0.88 * R, y + 0.02 * R], [x + side * 1.12 * R, y - 0.36 * R]], [Math.cos(a), Math.sin(a)])]; // prettier-ignore
  add(stroke('first', bow, (t) => 0.034 - 0.014 * t));
  for (const [share, size] of [
    [0.42, 0.82],
    [0.72, 0.92],
    [0.99, 1],
  ]) {
    // prettier-ignore
    const [u, v] = bow[Math.min(bow.length - 1, Math.floor(share * bow.length))],
      k = size * R * 0.8,
      go = (dx, dy) => [u + side * dx * k, v - dy * k];
    add(stroke('second', flow([go(0, 0.02), go(0.02, 0.3), go(0.03, 0.62)]), (t) => 0.02 + 0.5 * k * Math.sin(Math.PI * 0.68 * t) ** 0.62)); // prettier-ignore
    for (const m of [-1, 0, 1]) add(stroke('second', flow([go(m * 0.13, 0.42), go(m * 0.24, 0.72), go(m * 0.44, 0.92)]), (t) => 0.018 + 0.15 * k * (1 - t))); // prettier-ignore
    add(pearl('gold', ...go(0.02, 0.98), 0.045));
  }
}
export const FLOWERS = { lily, poppy, bells };

export function whiplash({ add, w, h, roll, lavish, placed, flower }) {
  const flip = roll(31) < 0.5 ? 1 : -1, // it may come from either side
    W = w + 0.5,
    H = h + 0.42,
    lift = 0.12 * roll(32),
    R = 0.85 + 0.35 * lavish;
  const list = [],
    put = (...more) => list.push(...more.flat());
  // under the words, up round the far side, over the top and back in a tight curl
  const long = flow([[-0.78 * W, -H - 0.5], [-0.35 * W, -H - 0.2], [0.2 * W, -H - 0.26], [0.72 * W, -H - 0.42], [W + 0.34, -0.62 * H], [W + 0.44, 0.15 * H], [W + 0.02, H + 0.22], [0.6 * W, H + 0.68 + lift], [0.24 * W, H + 0.62], [0.14 * W, H + 0.3], [0.27 * W, H + 0.14], [0.37 * W, H + 0.28], [0.31 * W, H + 0.4]]); // prettier-ignore
  put(stroke('first', long, (t) => 0.026 + 0.2 * bump(t, 0.36, 0.12) + 0.13 * bump(t, 0.73, 0.08) + 0.05 * bump(t, 0.1, 0.06))); // prettier-ignore
  // two that set out with it, and leave it at different places
  const gold = beside(
    part(long, 0.03, 0.8),
    (t) => -0.1 - 0.2 * Math.sin(Math.PI * t) ** 2 - 0.3 * Math.max(0, t - 0.8),
  );
  put(stroke('gold', gold, (t) => 0.02 + 0.03 * Math.sin(Math.PI * t)));
  // and a sheaf of fine lines that spread from it and gather again
  for (let k = 1; k <= 1 + Math.round(2 * lavish); k++)
    put(stroke('first', beside(part(long, 0.05 + 0.03 * k, 0.4 + 0.04 * k), (t) => 0.11 * k * Math.sin(Math.PI * t) ** 1.5), (t) => 0.018 + 0.02 * Math.sin(Math.PI * t))); // prettier-ignore
  const [gx, gy] = spot(long, 0.4);
  const whip = flow([[gx + 0.06, gy], [gx + 0.42, gy + 0.55], [gx + 0.5, gy + 1.05], [gx + 0.22, gy + 1.3], [gx + 0.12, gy + 1.08], [gx + 0.25, gy + 1]]); // prettier-ignore
  if (lavish > 0.4) put(stroke('gold', whip, (t) => 0.018 + 0.05 * Math.sin(Math.PI * t) ** 2));
  // the end divides over the words, and the second whip turns the other way
  const [ux, uy] = spot(long, 0.7),
    fork = flow([[ux, uy], [ux - 0.3 * W, uy + 0.34], [ux - 0.72 * W, uy + 0.46], [ux - 0.98 * W, uy + 0.22], [ux - 0.94 * W, uy - 0.04], [ux - 0.8 * W, uy], [ux - 0.8 * W, uy + 0.13]]); // prettier-ignore
  if (lavish > 0.6) put(stroke('gold', fork, (t) => 0.018 + 0.05 * bump(t, 0.4, 0.25)));
  // the other way: a stem that climbs the near side to the flower
  const near = flow([[-0.78 * W, -H - 0.5], [-W - 0.2, -H - 0.2], [-W - 0.46, -0.35 * H], [-W - 0.22, 0.45 * H], [-W + 0.02, H + 0.1], [-0.72 * W, H + 0.55]]); // prettier-ignore
  put(stroke('first', near, (t) => 0.026 + 0.16 * bump(t, 0.45, 0.17)));
  put(stroke('gold', beside(part(near, 0.05, 0.86), (t) => 0.09 + 0.13 * Math.sin(Math.PI * t) ** 2), (t) => 0.018 + 0.025 * Math.sin(Math.PI * t))); // prettier-ignore
  const [fx, fy, fa] = [...near.at(-1), spot(near, 0.99)[2]];
  FLOWERS[flower](fx, fy, flower === 'bells' ? fa : fa * 0.55 + 0.3, R, put);
  placed.push({ name: flower, x: flip * fx, y: fy });
  // leaves and buds where the stems have room for them, all on the outside
  const leaves = [[near, 0.2, 1, 0.75], [near, 0.62, 1, 0.8], [long, 0.13, -1, 0.72], [long, 0.3, -1, 0.85], [long, 0.56, -1, 0.7], [long, 0.7, -1, 0.62]]; // prettier-ignore
  leaves.slice(0, 3 + Math.round(3 * lavish)).forEach(([stem, at, side, size]) => {
    const [x, y, a] = spot(stem, at);
    put(leaf(x, y, a + side * 0.18, size, side, 0.15));
  });
  const [bx, by] = spot(long, 0.2);
  const stalk = flow([
    [bx, by],
    [bx + 0.3, by - 0.34],
    [bx + 0.8, by - 0.62],
    [bx + 1.2, by - 0.58],
  ]);
  if (lavish > 0.3) {
    put(stroke('first', stalk, () => 0.024));
    const [x, y] = stalk.at(-1);
    put(stroke('second', flow([[x, y], [x + 0.16, y + 0.12], [x + 0.36, y + 0.2]]), (t) => 0.018 + 0.19 * Math.sin(Math.PI * t ** 0.75) ** 1.3)); // prettier-ignore
  }
  add(list.map((s) => ({ ...s, pts: s.pts.map(([x, y, c]) => [flip * x, y, c]) })));
}
