// Knotwork the way the scribes made it. A plait is laid over a grid of squares, filling it completely; then some of its
// crossings are broken and the loose ends joined up in pairs, which turns the plait into a knot.
// (After J. Romilly Allen, "Celtic Art in Pagan and Christian Times", 1904, chapter VIII.)
//
// Strands run diagonally between the midpoints of the squares' sides, and cross there. Positions are in half squares, so
// a midpoint is any (x, y) with x + y odd. A region is a list of squares [column, row], and can be any shape.
import { crossings } from './knot.js';
import { wander } from './geometry.js';

const key = (x, y) => x + ',' + y;
const lap = (x, round) => (round ? ((x % (2 * round)) + 2 * round) % (2 * round) : x);

export const rectangle = (w, h, x = 0, y = 0) =>
  Array.from({ length: w * h }, (_, i) => [x + (i % w), y + Math.floor(i / w)]);

// the sides of the squares: those inside the region, where strands cross, and those round its edge
// round is how many squares it takes to go right round, for a region that joins up with itself
export function sides(region, round = 0) {
  const count = new Map();
  for (const [c, r] of region)
    for (const [x, y] of [
      [2 * c + 1, 2 * r],
      [2 * c + 1, 2 * r + 2],
      [2 * c, 2 * r + 1],
      [2 * c + 2, 2 * r + 1],
    ])
      // prettier-ignore
      count.set(key(lap(x, round), y), (count.get(key(lap(x, round), y)) || 0) + 1);
  const inside = [],
    edge = [];
  for (const [k, n] of count) (n === 2 ? inside : edge).push(k.split(',').map(Number));
  return { inside, edge };
}

// Follows every strand. breaks maps a midpoint to '-' (the strands turn back up and down)
// or '|' (they turn back left and right). Returns loops of { x, y, type, dx, dy }: where, and heading which way on arrival
export function trace(region, breaks = new Map(), round = 0) {
  const { inside, edge } = sides(region, round),
    type = new Map(inside.map(([x, y]) => [key(x, y), breaks.get(key(x, y)) || '+']));
  const rim = new Set(edge.map(([x, y]) => key(x, y)));
  for (const [x, y] of edge) type.set(key(x, y), x % 2 ? '-' : '|');
  const used = new Set(),
    loops = [];
  for (const [c, r] of region)
    for (const [x0, y0, dx0, dy0] of [
      [2 * c + 1, 2 * r, 1, 1],
      [2 * c + 1, 2 * r, -1, 1],
      [2 * c + 1, 2 * r + 2, 1, -1],
      [2 * c + 1, 2 * r + 2, -1, -1],
    ]) {
      let [x, y, dx, dy] = [x0, y0, dx0, dy0];
      const loop = [];
      for (;;) {
        const [u, v] = [x + dx, y + dy],
          side = key(lap((x + u) / 2, round), (y + v) / 2);
        if (used.has(side)) break;
        used.add(side);
        const t = type.get(key(lap(u, round), v));
        loop.push({ x: u, y: v, type: t, dx, dy, rim: rim.has(key(lap(u, round), v)), id: key(lap(u, round), v) });
        if (t === '-') dy = -dy;
        if (t === '|') dx = -dx;
        [x, y] = [u, v];
      }
      if (loop.length) loops.push(loop);
    }
  return loops;
}

const unit = ([a, b]) => {
  const l = Math.hypot(a, b) || 1;
  return [a / l, b / l];
};

// Draws a loop as a smooth curve: straight through crossings, along any side it turns back from, and out to a point
// where it turns back twice in one corner. `inset` is how far it stays from a side, in half squares
// bend maps every point somewhere else, such as round a circle.
export function curve(loop, { inset = 0.42, pointed = true, smooth = 6, round = 0, bend } = {}) {
  const n = loop.length,
    wall = (o) => o.type !== '+',
    // only the corners of the panel are pointed: loops inside it are round, so that several can meet at one spot
    square = (a, b) => a.rim && b.rim && a.type !== b.type;
  // which way a strand runs along the side it turns from
  const along = (o) => (o.type === '-' ? [o.dx, 0] : [0, o.dy]);
  const nodes = [];
  loop.forEach((o, i) => {
    const before = loop[(i + n - 1) % n];
    let after = loop[(i + 1) % n];
    // the end of a loop may have gone round and round since its beginning
    if (round) after = { ...after, x: after.x - 2 * round * Math.round((after.x - o.x) / (2 * round)) };
    if (!wall(o)) return nodes.push({ at: [o.x, o.y], in: unit([o.dx, o.dy]), out: unit([o.dx, o.dy]) });
    if (pointed && square(o, after)) {
      const across = o.type === '-' ? [after.x, o.y] : [o.x, after.y],
        out = unit([Math.sign(across[0] - (o.type === '-' ? o.x : after.x)), Math.sign(across[1] - (o.type === '-' ? after.y : o.y))]); // prettier-ignore
      const [a, b] = [along(o), along(after)];
      return nodes.push({
        at: across.map((q, k) => q - out[k] * inset * 1.25),
        in: unit([a[0] + out[0] * 0.75, a[1] + out[1] * 0.75]),
        out: unit([b[0] - out[0] * 0.75, b[1] - out[1] * 0.75]),
        tip: true,
      });
    }
    if (pointed && square(before, o)) return;
    const t = along(o);
    nodes.push({ at: o.type === '-' ? [o.x, o.y - o.dy * inset] : [o.x - o.dx * inset, o.y], in: t, out: t });
  });
  if (bend)
    for (const o of nodes) {
      const e = 0.01,
        to = (d) => unit([0, 1].map((k) => bend([o.at[0] + d[0] * e, o.at[1] + d[1] * e])[k] - bend(o.at)[k]));
      [o.in, o.out, o.at] = [to(o.in), to(o.out), bend(o.at)];
    }
  const STEPS = 12,
    pts = [],
    fixed = [];
  nodes.forEach((a, i) => {
    const b = nodes[(i + 1) % nodes.length],
      d = Math.hypot(b.at[0] - a.at[0], b.at[1] - a.at[1]) * 1.1;
    for (let j = 0; j < STEPS; j++) {
      // strands cross exactly at their nodes, so keep the samples to either side: a crossing found at the very end of
      // two segments could be counted twice, or not at all. A point, though, must be drawn exactly
      const t = (j + (a.tip ? 0 : 0.5)) / STEPS,
        [t2, t3] = [t * t, t * t * t],
        [h0, h1, h2, h3] = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, 3 * t2 - 2 * t3, t3 - t2];
      pts.push([0, 1].map((k) => h0 * a.at[k] + h1 * d * a.out[k] + h2 * b.at[k] + h3 * d * b.in[k]));
      fixed.push(j === 0 && a.tip);
    }
  });
  // ease the curve between its points, so that a run of turns becomes one long arc
  let now = pts;
  for (let pass = 0; pass < smooth * 4; pass++)
    now = now.map((q, i) => {
      if (fixed[i]) return q;
      const a = now[(i + now.length - 1) % now.length],
        b = now[(i + 1) % now.length];
      return [q[0] + ((a[0] + b[0]) / 2 - q[0]) * 0.5, q[1] + ((a[1] + b[1]) / 2 - q[1]) * 0.5];
    });
  return now;
}

// ---- Choosing which crossings to break

// How good a set of loops looks. Higher is better; null if it won't do at all
function judge(region, loops) {
  const lengths = loops.map((l) => l.length);
  if (loops.length > 4 || Math.min(...lengths) < 8) return null; // a little ring caught between breaks
  // it must hang together: every loop linked, through others, to the first
  const at = new Map();
  loops.forEach((loop, i) => loop.forEach((o) => o.type === '+' && at.set(o.id, [...(at.get(o.id) || []), i])));
  const linked = new Set([0]);
  for (let grown = true; grown;) {
    grown = false;
    for (const [i, j] of at.values())
      if (linked.has(i) !== linked.has(j)) {
        linked.add(i).add(j);
        grown = true;
      }
  }
  if (linked.size < loops.length) return null;
  let score = 0;
  for (const loop of loops) {
    const n = loop.length;
    let run = 0,
      plain = 0;
    for (let i = 0; i < 2 * n; i++) {
      const o = loop[i % n],
        next = loop[(i + 1) % n];
      if (o.type === '+') {
        run = 0;
        plain++;
        if (i < n && plain > 5) score -= 0.25; // a long straight stretch is just plait
      } else {
        plain = 0;
        run++;
        if (run > 3) return null; // boxed in
        if (i < n && run === 3) score -= 0.6;
        // zigzagging down a passage between two breaks
        if (i < n && next.type === o.type) score -= 0.5;
        if (i < n && next.type !== '+' && next.type !== o.type) score += 0.1; // tight loops are lively
      }
    }
  }
  // two loops can have an ink each; many would be a chain, not a knot
  score -= Math.abs(loops.length - 2) * 0.5 + Math.max(0, loops.length - 3);
  if (loops.length === 2) score -= 1.5 * Math.abs(lengths[0] - lengths[1]) / (lengths[0] + lengths[1]); // prettier-ignore
  return score;
}

// Breaks a region's plait so that it is unchanged by each of `mirrors`, functions from [x, y] to [x, y] in half squares.
// swaps says which mirrors exchange across and down, as a diagonal one does
export function design(region, { mirrors = [], seed = 1, share = 0.3, tries = 70, crosses = 1, round = 0 } = {}) {
  const { inside } = sides(region, round),
    known = new Set(inside.map(([x, y]) => key(x, y)));
  // midpoints that must be treated alike, and whether each has its break turned on its side
  const groups = [],
    seen = new Set();
  for (const [x, y] of inside) {
    if (seen.has(key(x, y))) continue;
    const group = [[x, y, false]];
    seen.add(key(x, y));
    for (let i = 0; i < group.length; i++)
      for (const { move, swap } of mirrors) {
        const [a0, b] = move(group[i].slice(0, 2)),
          a = lap(a0, round),
          k = key(a, b);
        if (!known.has(k) || seen.has(k)) continue;
        seen.add(k);
        group.push([a, b, group[i][2] !== !!swap]);
      }
    // on a diagonal mirror, a break would have to be both ways at once
    const stuck = mirrors.some(({ move, swap }) => swap && group.some(([a, b]) => key(...move([a, b])) === key(a, b)));
    if (!stuck) groups.push(group);
  }
  // the cross-shaped openings that so many of the old patterns have: four breaks round one spot
  const home = new Map(groups.flatMap((g) => g.map((q) => [key(q[0], q[1]), [g, q[2]]])));
  const spots = inside
    .flatMap(([x, y]) => [[x + 1, y], [x, y + 1]]) // prettier-ignore
    .filter(([x, y]) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].every(([a, b]) => home.has(key(lap(a, round), b)))); // prettier-ignore
  let best = null;
  for (let t = 0; t < tries; t++) {
    let n = 0;
    const chance = () => wander(++n * 1.37 + t * 41.3, seed * 7.1 + 3) * 0.5 + 0.5,
      breaks = new Map(),
      aim = share * (0.6 + 0.8 * chance());
    const put = (group, flat) => {
      for (const [x, y, turned] of group) breaks.set(key(x, y), flat !== turned ? '-' : '|');
    };
    for (const group of groups) if (chance() < aim) put(group, chance() > 0.5);
    const some = Math.floor(chance() * (crosses + 0.999));
    for (let c = 0; c < some && spots.length; c++) {
      const [x, y] = spots[Math.floor(chance() * spots.length) % spots.length];
      for (const [a, b, flat] of [
        [x + 1, y, true],
        [x - 1, y, true],
        [x, y + 1, false],
        [x, y - 1, false],
      ]) {
        const [group, turned] = home.get(key(lap(a, round), b));
        put(group, flat !== turned);
      }
    }
    const loops = trace(region, breaks, round),
      merit = judge(region, loops);
    if (merit === null) continue;
    const score = merit + 2.5 * chance(); // a little luck, so that each seed finds its own favourite
    if (!best || score > best.score) best = { score, breaks, loops };
  }
  return best || { score: -9, breaks: new Map(), loops: trace(region, new Map(), round) };
}

export const flipX = (w) => ({ move: ([x, y]) => [2 * w - x, y] });
export const flipY = (h) => ({ move: ([x, y]) => [x, 2 * h - y] });
export const halfTurn = (w, h) => ({ move: ([x, y]) => [2 * w - x, 2 * h - y] });
export const flipDiagonal = { move: ([x, y]) => [y, x], swap: true };

// The finished paths for a design, in squares. Smoothing must never undo a crossing, so ease off if it does
export function draw(loops, options = {}) {
  const wanted = loops.flat().filter((o) => o.type === '+').length / 2;
  for (const smooth of [options.smooth ?? 6, 3, 1, 0]) {
    const paths = loops.map((l) => curve(l, { ...options, smooth }).map(([x, y]) => [x / 2, y / 2]));
    if (smooth === 0 || crossings(paths).length === wanted) return paths;
  }
}

// The same design made of straight lines, with its corners cut off square: how a carpenter would do it, and not a scribe
export const mitred = (loops, inset = 0.34) =>
  loops.map((loop) => {
    const turns = loop.flatMap((o) => {
      const [x0, x1, y0, y1] = [o.x - o.dx * inset, o.x + o.dx * inset, o.y - o.dy * inset, o.y + o.dy * inset];
      return o.type === '+' ? [[o.x, o.y]] : o.type === '-' ? [[x0, y0], [x1, y0]] : [[x0, y0], [x0, y1]]; // prettier-ignore
    });
    // the ends of a piece must never fall exactly on a crossing
    return turns.flatMap((a, i) => {
      const b = turns[(i + 1) % turns.length];
      return Array.from({ length: 6 }, (_, j) => [0, 1].map((k) => (a[k] + ((b[k] - a[k]) * (j + 0.5)) / 6) / 2));
    });
  });
