// Carrying on. A flourish that grows out of a letter is the end of that letter's own stroke, not another laid against it:
// the pen never leaves the paper, and neither its direction, how tightly it is turning, nor the breadth of its line
// changes suddenly. Lengths are in whatever units the caller uses, with X the x-height in them, unless they say otherwise
import { nibAngle } from './geometry.js';

const TURN = 2 * Math.PI;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const mix = (a, b, t) => a + (b - a) * t;
const easeIn = (t) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * u * (u * (6 * u - 15) + 10);
};

// The heading of a line over the last `back` before point i, going towards higher i, and how fast it is turning there
function bearing(pts, i, back) {
  const before = (from, far) => {
    let j = from,
      d = 0;
    while (j > 0 && d < far) {
      d += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]);
      j--;
    }
    return [j, d];
  };
  const [j, d] = before(i, back),
    [k, e] = before(j, back),
    heading = (a, b) => Math.atan2(pts[b][1] - pts[a][1], pts[b][0] - pts[a][0]);
  if (j === i) return null;
  const late = heading(j, i);
  if (k === j) return { heading: late, bend: 0 };
  const bend = wrap(late - heading(k, j)) / ((d + e) / 2);
  return { heading: late + (bend * d) / 2, bend }; // the chord points where the pen was going half way along it
}

// The places where a stroke could be carried on from, near one end of it: `start` for the end that is written first.
// The pen's closing flick, or the rounding off of a pressed stroke, can be left out, since it isn't closing any more
export function leaves(s, start, X) {
  const pts = start ? [...s.pts].reverse() : s.pts,
    n = pts.length - 1,
    out = [];
  // letters that are made to be extended say where
  const kept = (s.sites || [])
    .filter(({ kind }) => (start ? ['rise', 'crown', 'lead'] : ['tail', 'exit', 'leg']).includes(kind))
    .map(({ keep }) => (start ? s.pts.length - 1 - keep : keep - 1));
  let far = 0,
    next = 0,
    total = 0;
  for (let i = 1; i <= n; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const reach = Math.min(0.4 * X, 0.35 * total),
    widest = (i) => {
      let w = 0,
        d = 0;
      for (let j = n; j > 0 && d < 0.6 * X; j--) {
        w = Math.max(w, pts[j][4] || 0);
        d += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]);
      }
      return (w - (pts[i][4] || 0)) / X;
    };
  for (let i = n; i > 2; i--) {
    const site = kept.includes(i);
    if ((far <= reach && far >= next) || site) {
      const b = bearing(pts, i, 0.07 * X);
      if (b) {
        out.push({ s, start, i: start ? n - i : i, x: pts[i][0], y: pts[i][1], ...b, cut: site ? 0 : far / X, thinner: s.pointed ? widest(i) : 0 }); // prettier-ignore
        if (!site) next = far + 0.035 * X;
      }
    }
    far += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  return out;
}

// Steers a pen from where it leaves a letter along a rough route: it looks a little way ahead, and can only change how
// tightly it is turning by degrees. It ends in a curl if `curl` is 1 or -1, for which way. In x-heights.
// Returns the points, how much bending it took, and the length, or null if it lost its way
export function steer({ x, y, heading, bend }, route, { curl = 0, ahead = 0.8, tight = 3.4, nimble = 7 } = {}) {
  const ds = 0.03,
    pts = [[x, y]],
    line = [[x, y], ...route];
  // the route, in small steps
  const way = [];
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]],
      n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05));
    for (let j = 1; j <= n; j++) way.push([mix(a[0], b[0], j / n), mix(a[1], b[1], j / n)]);
  }
  let k = Math.max(-tight, Math.min(tight, bend)),
    at = 0,
    work = 0,
    worst = 0,
    sway = 0, // how much its turning changes, all told
    turned = 0;
  const step = () => {
    heading += k * ds;
    turned += k * ds;
    x += Math.cos(heading) * ds;
    y += Math.sin(heading) * ds;
    pts.push([x, y]);
    work += k * k * ds;
  };
  for (let n = 0; ; n++) {
    if (n > 1600 || Math.abs(turned) > 1.6 * TURN) return null;
    // where it has got to, never going back
    for (let j = at; j < Math.min(way.length, at + 30); j++)
      if (Math.hypot(way[j][0] - x, way[j][1] - y) < Math.hypot(way[at][0] - x, way[at][1] - y)) at = j;
    let j = at;
    while (j < way.length - 1 && Math.hypot(way[j][0] - x, way[j][1] - y) < ahead) j++;
    const [gx, gy] = way[j],
      d = Math.hypot(gx - x, gy - y);
    if (j === way.length - 1 && d < (curl ? ahead * 0.8 : 0.08)) break;
    if (at === way.length - 1 && d > 0.3 && !curl) return null;
    const off = wrap(Math.atan2(gy - y, gx - x) - heading),
      want = Math.abs(off) > TURN / 4 ? Math.sign(off) * tight : (2 * Math.sin(off)) / Math.max(0.25, d),
      change = Math.max(-nimble * ds, Math.min(nimble * ds, want - k));
    k = Math.max(-tight, Math.min(tight, k + change));
    sway += Math.abs(change);
    worst = Math.max(worst, Math.abs(k));
    step();
  }
  if (curl) {
    // round and round, a little tighter all the time
    const from = k,
      long = 3.1;
    for (let s = 0; s < long; s += ds) {
      const u = s / long;
      k = mix(from, curl * 1.3, easeIn(u * 4)) * 1 + curl * 5.2 * u ** 2.1;
      step();
    }
  }
  return { pts, work, worst, sway, heading };
}

// The points that carry a stroke on, in nib widths on the sheet. `path` starts where the stroke is left, and `width` is
// how broad the line should be so far along it, from 0 to 1. Whatever the breadth of the letter, it is eased into that.
// A pointed pen is pressed less. A broad one keeps its angle, so the line still swells and thins as it turns, but it is
// lifted by degrees on to one corner until the line is no broader than that
export function carried(p, s, from, path, width) {
  const own = s.pts[from.i],
    turn = own[2] ?? s.turn ?? 0,
    X = p.xh,
    first = s.pointed ? own[4] : 1,
    nib = nibAngle(p, turn);
  let total = 0;
  const far = path.map((q, i) => (i ? (total += Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1])) : 0));
  const soft = Math.min(0.5 * total, (s.pointed ? 0.7 + 0.5 * first : 1.6) * X);
  return path.map(([x, y], i) => {
    const want = mix(first, width(far[i] / total), easeIn(far[i] / soft)),
      ease = Math.min(1, far[i] / X);
    if (s.pointed) return [x, y, turn, ease, want];
    const a = path[Math.max(0, i - 1)],
      b = path[Math.min(path.length - 1, i + 1)],
      across = Math.abs(Math.sin(Math.atan2(b[1] - a[1], b[0] - a[0]) - nib));
    // how far the nib is lifted: 0 is flat on the paper
    return [x, y, turn, ease, 1 - Math.min(1, want / Math.max(across, 0.05))];
  });
}

// A stroke with one or both of its ends carried on. Each is { from, pts }, with the points going away from the letter
export function joined(s, ends) {
  const start = ends.find((e) => e.from.start),
    finish = ends.find((e) => !e.from.start),
    kept = s.pts.slice(start ? start.from.i : 0, finish ? finish.from.i + 1 : undefined),
    own = kept.map(([x, y, turn = s.turn ?? 0, ...rest]) => [x, y, turn, ...rest]);
  return [...(start ? start.pts.slice(1).reverse() : []), ...own, ...(finish ? finish.pts.slice(1) : [])];
}
