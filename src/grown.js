// Letters that go on growing. The ornament begins where the pen left a letter, as wide as the pen was there and heading the
// way it was heading: a tail becomes the border, a capital puts out a flower, and ends of lines reach into the space beside
// them. Distances are in x-heights from the middle of the words
import { pearl } from './engraving.js';
import { FLOWERS, beside, bump, flow, leaf, part, spot, stroke } from './whiplash.js';

const dir = (a, b) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
};
// both ends of every stroke: where, which way the pen would go on, and how broad it is there
function tips(letters) {
  return letters.flatMap((s) => {
    const at = (i) => s.pts[Math.max(0, Math.min(s.pts.length - 1, i))],
      n = s.pts.length - 1,
      far = Math.max(2, Math.ceil(n * 0.12));
    return [[0, far], [n, n - far]].map(([i, j]) => ({ L: s.L, ch: s.ch, row: s.row, x: at(i)[0], y: at(i)[1], go: dir(at(j), at(i)), wide: s.pointed ? at(i)[2] : 0.11, last: i > 0 })); // prettier-ignore
  });
}

// `letters` are strokes in x-heights, each { L, ch, row, pointed, pts: [x, y, width] }; `rows` are how far each line
// reaches, and `clear` is how far a point is from the nearest letter
export function grown({ add, w, h, letters, rows, clear, lavish, placed, flower }) {
  const all = tips(letters),
    [W, H] = [w + 0.42, h + 0.36],
    R = 0.8 + 0.35 * lavish,
    foot = rows.at(-1).y[0],
    list = [],
    put = (...more) => list.push(...more.flat());
  const lastRow = Math.max(...letters.map((s) => s.row)),
    names = [...new Set(letters.map((s) => s.L))],
    firstOf = names[0],
    finalOf = names.at(-1);

  // ---- The tail. A letter that hangs below the line if there is one, and otherwise the end of the last letter
  const low = all.filter((q) => q.row === lastRow && q.y < foot + 0.3 && q.go[1] < 0.75),
    hanging = low.filter((q) => /[fgjpqyzQJ]/.test(q.ch)),
    // the one that is already on its way out sideways is easiest to follow
    ease = (q) => Math.abs(q.go[0]) + 0.35 * +q.last - 0.8 * (q.y - foot),
    choose = (from) => from.reduce((a, b) => (!a || ease(b) > ease(a) ? b : a), null),
    tail = choose(hanging) || choose(low.filter((q) => q.L === finalOf)) || choose(low) || all.find((q) => q.L === finalOf && q.last); // prettier-ignore
  const s = Math.abs(tail.go[0]) > 0.35 ? Math.sign(tail.go[0]) : tail.x < 0 ? 1 : -1, // which way it sets off
    high = s > 0, // on the right it can go all the way over the top. On the left it leaves that to the capital
    // a flick upwards is only the pen lifting, so the stem doesn't follow that far
    out =
      tail.go[1] > 0.05
        ? [tail.x + tail.go[0] * 0.24, tail.y + 0.02]
        : [tail.x + tail.go[0] * 0.32, tail.y + tail.go[1] * 0.32],
    under = Math.min(-H - 0.06, out[1] - 0.12),
    route = [
      [tail.x, tail.y],
      out,
      [out[0] + s * 0.5 * Math.max(0.6, Math.abs(s * W - out[0]) * 0.45), under - 0.1],
      [s * 0.82 * W, under - 0.24],
      [s * (W + 0.32), -0.55 * H],
      [s * (W + 0.42), 0.15 * H],
    ].filter(([x], i) => i < 2 || i > 3 || s * x > s * out[0] + 0.35);
  const stem = high
    ? flow([...route, [s * (W + 0.04), H + 0.16], [s * 0.66 * W, H + 0.62], [s * 0.34 * W, H + 0.66], [s * 0.22 * W, H + 0.42], [s * 0.32 * W, H + 0.24], [s * 0.42 * W, H + 0.36], [s * 0.37 * W, H + 0.45]]) // prettier-ignore
    : flow([...route, [s * (W + 0.3), 0.62 * H], [s * (W + 0.62), 0.92 * H], [s * (W + 0.92), 0.7 * H], [s * (W + 0.8), 0.42 * H], [s * (W + 0.64), 0.5 * H], [s * (W + 0.68), 0.62 * H]]); // prettier-ignore
  const grow = (from, swell) => (t) => 0.024 + Math.max(0, from - 0.024) * Math.exp(-t * 9) + swell(t);
  put({ ...stroke('first', stem, grow(tail.wide, (t) => 0.17 * bump(t, high ? 0.4 : 0.5, 0.12) + 0.1 * bump(t, 0.75, 0.08))), next: true }); // prettier-ignore

  // ---- The capital. Its highest end on the left goes up and out, or right over the top to the far side
  const first = all.filter((q) => q.L === firstOf),
    top = Math.max(...first.map((q) => q.y)),
    crest = first.filter((q) => q.y > top - 0.5).reduce((a, b) => (b.x - 0.4 * b.y < a.x - 0.4 * a.y ? b : a)),
    up = [crest.x + Math.min(0, crest.go[0]) * 0.25 - 0.12, Math.max(crest.y + 0.3, H * 0.9)];
  const branch = high
    ? flow([[crest.x, crest.y], up, [-W - 0.22, H + 0.12], [-W - 0.34, H + 0.5], [-0.86 * W, H + 0.86]]) // prettier-ignore
    : flow([[crest.x, crest.y], [up[0], up[1]], [-0.8 * W, H + 0.42], [-0.45 * W, H + 0.62], [0.05 * W, H + 0.3], [0.45 * W, H + 0.36], [0.74 * W, H + 0.62]]); // prettier-ignore
  put({
    ...stroke(
      'first',
      branch,
      grow(crest.wide, (t) => 0.1 * bump(t, 0.5, 0.16)),
    ),
    next: true,
  });
  const [fx, fy, fa] = [...branch.at(-1), spot(branch, 0.99)[2]];
  const head = { lily: fa * 0.6 + (high ? 0.45 : 0.15), poppy: fa * 0.7 + 0.3, bells: high ? Math.PI : 0 }[flower];
  FLOWERS[flower](fx, fy, head, R, put);
  placed.push({ name: flower, x: fx, y: fy }, { name: 'tail', x: tail.x, y: tail.y }, { name: 'crest', x: crest.x, y: crest.y }); // prettier-ignore

  // ---- Lines that go with them
  put(stroke('gold', beside(part(stem, 0.1, high ? 0.76 : 0.7), (t) => -s * (0.1 + 0.17 * Math.sin(Math.PI * t) ** 2 + 0.2 * Math.max(0, t - 0.85))), (t) => 0.018 + 0.03 * Math.sin(Math.PI * t))); // prettier-ignore
  put(stroke('gold', beside(part(branch, 0.12, 0.8), (t) => 0.07 + 0.1 * Math.sin(Math.PI * t) ** 2), (t) => 0.018 + 0.022 * Math.sin(Math.PI * t))); // prettier-ignore
  for (let k = 1; k <= Math.round(2.4 * lavish); k++)
    put(stroke('first', beside(part(stem, 0.14 + 0.03 * k, 0.5 + 0.03 * k), (t) => s * 0.1 * k * Math.sin(Math.PI * t) ** 1.5), (t) => 0.018 + 0.018 * Math.sin(Math.PI * t))); // prettier-ignore

  // ---- Leaves, on the outside of both
  const leaves = [[stem, 0.3, -s, 0.72], [stem, 0.52, -s, 0.8], [branch, 0.42, 1, 0.55], [stem, 0.42, -s, 0.62], [stem, 0.66, -s, 0.62]]; // prettier-ignore
  leaves.slice(0, 2 + Math.round(3 * lavish)).forEach(([on, at, side, size]) => {
    const [x, y, a] = spot(on, at);
    put(leaf(x, y, a + side * 0.2, size, side, 0.14));
  });

  // ---- A short line leaves room beside it, and its last letter puts a bud there
  const widest = Math.max(...rows.map((r) => r.x[1]));
  rows.forEach((row, r) => {
    const room = widest - row.x[1];
    if (rows.length < 2 || room < 1.1) return;
    const own = letters.filter((q) => q.row === r),
      L = Math.max(...own.map((q) => q.L)),
      from = all.filter((q) => q.L === L).reduce((a, b) => (b.x + 0.3 * b.go[0] > a.x + 0.3 * a.go[0] ? b : a)),
      long = Math.min(1.9, room * 0.8),
      up = from.y < (row.y[0] + row.y[1]) / 2 ? 1 : -1,
      twig = flow([[from.x, from.y], [from.x + 0.24, from.y + 0.02 * up], [from.x + 0.55 * long, from.y + 0.42 * up], [from.x + long, from.y + 0.3 * up]]); // prettier-ignore
    if (!twig.slice(8).every(([x, y]) => clear(x, y) > 0.2 || Math.hypot(x - from.x, y - from.y) < 0.35)) return;
    put({
      ...stroke(
        'first',
        twig,
        grow(from.wide, () => 0),
      ),
      next: true,
    });
    const [x, y, a] = spot(twig, 0.98);
    put(stroke('second', flow([[x, y], [x + 0.17 * Math.cos(a + 0.3), y + 0.17 * Math.sin(a + 0.3)], [x + 0.38 * Math.cos(a + 0.1), y + 0.38 * Math.sin(a + 0.1)]]), (t) => 0.018 + 0.17 * Math.sin(Math.PI * t ** 0.75) ** 1.3)); // prettier-ignore
    const [u, v, b] = spot(twig, 0.55);
    if (lavish > 0.4) put(leaf(u, v, b - up * 0.5, 0.42, -up, 0.09));
    if (lavish > 0.7) put(pearl('gold', x + 0.5 * Math.cos(a), y + 0.5 * Math.sin(a), 0.04));
  });
  // none of it may touch a letter, but for the one it grows from, near where it does
  const free = list.every((q) =>
    q.pts.every(([x, y, c]) => clear(x, y) > 0.1 + c / 2 || all.some((t) => Math.hypot(t.x - x, t.y - y) < 0.75)),
  );
  add(list);
  return free;
}
