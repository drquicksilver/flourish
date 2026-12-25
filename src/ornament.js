// Ornaments: small drawings set into the gaps the lettering leaves.
// Each is made of pen strokes like any other, so they are drawn, inked and dried the same way.
import { wander } from './geometry.js';
import { interlace, ring, triquetra, twist } from './knot.js';
import { HAIRLINE, smooth } from './script.js';

export const ORNAMENTS = {
  none: 'None',
  gold: 'Gold sprigs',
  holly: 'Holly and gold',
  deco: 'Deco corners',
  knots: 'Celtic knots',
};

// ---- Parts. Everything is in x-heights around the ornament's own middle, growing upwards

const line = (points) => [points[0], ...smooth(points)];

// a hairline that swells in the middle, or wherever `peak` says
const curl = (ink, swell, points) => {
  const pts = line(points);
  return { ink, pts, width: (t) => 0.02 + swell * Math.sin(Math.PI * t) ** 1.5 };
};

// one press of the pen, from a point to a point, swelling to a drop: a bud or a small leaf
const drop = (ink, wide, [x0, y0], [x1, y1]) => ({
  ink,
  pts: Array.from({ length: 21 }, (_, i) => [x0 + ((x1 - x0) * i) / 20, y0 + ((y1 - y0) * i) / 20]),
  width: (t) => 0.02 + wide * Math.sin(Math.PI * t ** 1.4) ** 1.2,
});

// a round dot, drawn as one short stroke whose width follows a circle
const dot = (ink, x, y, r) => ({
  ink,
  dot: true,
  pts: Array.from({ length: 25 }, (_, i) => [x, y + r * (1 - i / 12)]),
  width: (t) => 2 * r * Math.sqrt(Math.max(0.02, 1 - (2 * t - 1) ** 2)),
});

// a holly leaf from base to tip: the outline in one stroke, its edge hollowed between the spines, then the rib
function leaf([x0, y0], [x1, y1], wide) {
  const place = (along, out) => [
    x0 + (x1 - x0) * along - (y1 - y0) * out * wide,
    y0 + (y1 - y0) * along + (x1 - x0) * out * wide,
  ];
  const spines = [
    [0, 0],
    [0.2, 0.85],
    [0.47, 1],
    [0.76, 0.75],
    [1, 0],
  ];
  const side = (sign) =>
    spines.slice(1).flatMap(([a, o], i) => {
      const [b, q] = spines[i],
        mid = [(a + b) / 2, ((o + q) / 2) * 0.42]; // hollowed towards the rib
      return Array.from({ length: 14 }, (_, j) => {
        const t = (j + 1) / 14,
          s = 1 - t;
        return place(s * s * b + 2 * s * t * mid[0] + t * t * a, sign * (s * s * q + 2 * s * t * mid[1] + t * t * o));
      });
    });
  const up = [place(0, 0), ...side(1)],
    down = [place(0, 0), ...side(-1)].reverse();
  return [
    { ink: 'green', pts: [...up, ...down.slice(1)], width: (t) => 0.02 + 0.012 * Math.sin(Math.PI * t) ** 2 },
    {
      ink: 'green',
      pts: line([place(0.05, 0), place(0.4, 0.04), place(0.82, 0)]),
      width: (t) => 0.034 - 0.016 * t,
    },
  ];
}

// prettier-ignore
const DESIGNS = {
  // two scrolls from one stem, with buds in the fork
  spray: [
    curl('gold', 0.034, [[0.06, -0.62], [0.02, -0.28], [0.14, 0.12], [0.44, 0.36], [0.68, 0.22], [0.6, 0.02], [0.44, 0.08]]),
    curl('gold', 0.034, [[0.03, -0.34], [-0.12, -0.04], [-0.42, 0.14], [-0.7, 0], [-0.66, -0.24], [-0.48, -0.2]]),
    drop('gold', 0.085, [0.03, 0.06], [-0.03, 0.5]),
    drop('gold', 0.072, [-0.05, 0.04], [-0.27, 0.38]),
    drop('gold', 0.064, [0.12, 0.2], [0.24, 0.56]),
  ],
  // one long scroll with buds down its back
  tendril: [
    curl('gold', 0.037, [[-0.62, -0.3], [-0.3, -0.26], [0.02, -0.06], [0.22, 0.26], [0.1, 0.5], [-0.12, 0.42], [-0.06, 0.24]]),
    curl('gold', 0.028, [[-0.2, -0.2], [0.14, -0.22], [0.44, -0.08], [0.5, 0.14], [0.36, 0.18]]),
    drop('gold', 0.072, [-0.26, -0.18], [-0.4, 0.1]),
    drop('gold', 0.068, [-0.06, -0.06], [-0.18, 0.2]),
  ],
  dots: [dot('gold', -0.13, 0.05, 0.048), dot('gold', 0.12, 0.08, 0.048), dot('gold', 0.01, -0.12, 0.048)],
  // the leaves stop short of the berries, since these inks would turn black where they crossed
  holly: [
    ...leaf([-0.2, 0.05], [-0.9, 0.31], 0.31),
    ...leaf([0.09, 0.21], [0.46, 0.86], 0.31),
    curl('green', 0.022, [[0.2, -0.13], [0.38, -0.32], [0.62, -0.34], [0.78, -0.18]]),
    dot('crimson', 0, 0.1, 0.085),
    dot('crimson', 0.1, -0.07, 0.085),
    dot('crimson', -0.1, -0.06, 0.085),
  ],
};
const GOLD = ['spray', 'dots', 'tendril', 'spray', 'dots', 'tendril', 'dots', 'dots'];
const SETS = {
  gold: GOLD,
  holly: ['holly', 'holly', ...GOLD],
};

// ---- Placing

const CELL = 0.1; // of an x-height
const MOST = 0.75; // the most a good angle and size can add to a spot's score
const MARGIN = 0.22; // how near an ornament may come to anything else

// How far every spot on the sheet is from the nearest ink, in x-heights
function clearances(points, X, reach) {
  let [x0, x1, y0, y1] = [1e9, -1e9, 1e9, -1e9];
  for (const [x, y] of points) {
    x0 = Math.min(x0, x / X);
    x1 = Math.max(x1, x / X);
    y0 = Math.min(y0, y / X);
    y1 = Math.max(y1, y / X);
  }
  const W = Math.ceil((x1 - x0 + 2 * reach) / CELL) + 1,
    H = Math.ceil((y1 - y0 + 2 * reach) / CELL) + 1,
    far = new Float32Array(W * H).fill(99);
  const column = (x) => Math.round((x - x0 + reach) / CELL),
    row = (y) => Math.round((y - y0 + reach) / CELL);
  const add = (all) => {
    for (const [x, y] of all) {
      const [i, j] = [column(x / X), row(y / X)];
      if (i >= 0 && j >= 0 && i < W && j < H) far[j * W + i] = 0;
    }
    // sweep forwards then back, passing distances from neighbour to neighbour
    const D = CELL * Math.SQRT2;
    for (let j = 1; j < H - 1; j++)
      for (let k = j * W + 1; k < j * W + W - 1; k++)
        far[k] = Math.min(far[k], far[k - 1] + CELL, far[k - W] + CELL, far[k - W - 1] + D, far[k - W + 1] + D);
    for (let j = H - 2; j > 0; j--)
      for (let k = j * W + W - 2; k > j * W; k--)
        far[k] = Math.min(far[k], far[k + 1] + CELL, far[k + W] + CELL, far[k + W + 1] + D, far[k + W - 1] + D);
  };
  add(points);
  return {
    add,
    box: { x0, x1, y0, y1 },
    at(x, y) {
      const [i, j] = [column(x), row(y)];
      return i > 0 && j > 0 && i < W - 1 && j < H - 1 ? far[j * W + i] : -1;
    },
  };
}

// ---- Deco corners: one corner drawn as if at the top left, then mirrored into the other three.
// It is its own mirror image about the diagonal, so only half is described. Units are x-heights in from the corner
// prettier-ignore
const HALF = [
  // the outer rule, and the thick curve that carries it in towards the square
  { ink: 'gold', width: 0.027, at: [[1.77, 0], [0.61, 0]] },
  { ink: 'gold', width: 0.05, at: [[0.612, 0], [0.6, 0.12], [0.555, 0.26], [0.485, 0.376]], round: true },
  { ink: 'gold', width: 0.027, at: [[0.49, 0.376], [0.383, 0.376]] },
  // the tick under the end of the first ink's rule
  { ink: 'gold', width: 0.03, at: [[1.38, 0.144], [1.25, 0.215], [1.15, 0.345]], round: true },
  { ink: 'gold', width: 0.03, at: [[1.158, 0.352], [1.122, 0.312]] },
  { ink: 'second', width: 0.027, at: [[1.126, 0.252], [0.4, 0.252]] },
  { ink: 'first', width: 0.025, at: [[1.468, 0.133], [0.383, 0.133], [0.383, 0.24]] },
];
// prettier-ignore
const ONCE = [
  // a square with a window in it, then a small solid one framed in gold
  { ink: 'gold', width: 0.108, at: [[0.092, 0.05], [0.092, 0.27]] },
  { ink: 'gold', width: 0.097, at: [[0.14, 0.098], [0.263, 0.098]] },
  { ink: 'gold', width: 0.03, at: [[0.25, 0.14], [0.25, 0.27]] },
  { ink: 'gold', width: 0.03, at: [[0.14, 0.255], [0.263, 0.255]] },
  { ink: 'gold', width: 0.022, at: [[0.262, 0.262], [0.378, 0.262], [0.378, 0.378], [0.262, 0.378], [0.262, 0.262]] },
  { ink: 'first', width: 0.09, at: [[0.32, 0.275], [0.32, 0.365]] },
  { ink: 'gold', width: 0.162, at: [[0.59, 0.509], [0.59, 0.671]], diamond: true },
];

function corners(p, strokes) {
  const X = p.xh;
  let [x0, x1, y0, y1] = [1e9, -1e9, 1e9, -1e9];
  for (const s of strokes)
    for (const [x, y] of s.pts) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  const margin = 0.86 * X;
  [x0, x1, y0, y1] = [x0 - margin, x1 + margin, y0 - margin, y1 + margin];
  // the arms of two corners must not meet
  const size = Math.min(X, (0.42 * (x1 - x0)) / 1.77, (0.42 * (y1 - y0)) / 1.77);
  const parts = [...HALF, ...HALF.map((s) => ({ ...s, at: s.at.map(([a, b]) => [b, a]) })), ...ONCE];
  const out = [];
  for (const [cx, cy, sx, sy] of [
    [x0, y1, 1, -1],
    [x1, y1, -1, -1],
    [x1, y0, -1, 1],
    [x0, y0, 1, 1],
  ])
    for (const { ink, width, at, round, diamond } of parts) {
      let path = round ? [at[0], ...smooth(at)] : at;
      if (diamond) path = Array.from({ length: 21 }, (_, i) => [at[0][0], at[0][1] + ((at[1][1] - at[0][1]) * i) / 20]);
      out.push({
        ink,
        pts: path.map(([a, b], i) => [
          cx + sx * a * size,
          cy + sy * b * size,
          0,
          2,
          size * (diamond ? Math.max(0.01, width * (1 - Math.abs(i / 10 - 1))) : width),
        ]),
      });
    }
  return { strokes: out, placed: [{ name: 'corners', x: (x0 + x1) / 2, y: (y0 + y1) / 2 }] };
}

// ---- Celtic knots: a woven panel in each corner of a ruled frame. The rules stop short wherever words come through,
// and a swash under the last line stands in the gap at the foot

const STRAND = 0.1; // widths and distances in x-heights
const TOP = { w: 2.25, h: 0.6 };
const FOOT = 0.62; // the size of the three-pointed knot
// loops, each with its ink, about the middle of the panel
export const PANELS = {
  top: [
    ['bronze', twist(TOP.w, TOP.h, 4).map(([x, y]) => [x - TOP.w / 2, y])],
    ['second', ring(0, 0, 0.47, 1.6)],
  ],
  foot: [
    ['bronze', triquetra(FOOT, -Math.PI / 2)],
    ['second', ring(0, 0, FOOT * 0.88)],
  ],
};
// the points of a loop, where its direction changes at once
const tips = (loop) =>
  loop.flatMap((q, i) => {
    const a = loop.at(i - 1),
      b = loop[(i + 1) % loop.length],
      u = [q[0] - a[0], q[1] - a[1]],
      v = [b[0] - q[0], b[1] - q[1]],
      lu = Math.hypot(...u),
      lv = Math.hypot(...v);
    if (u[0] * v[0] + u[1] * v[1] > 0.6 * lu * lv) return [];
    const out = [u[0] / lu - v[0] / lv, u[1] / lu - v[1] / lv],
      l = Math.hypot(...out);
    return [[q, [out[0] / l, out[1] / l]]];
  });

function knotted(p, strokes) {
  const X = p.xh,
    rows = Math.max(...strokes.map((s) => s.row)),
    points = strokes.flatMap((s) => s.pts),
    space = clearances(points, X, 5),
    { box } = space,
    last = strokes.filter((s) => s.row === rows).flatMap((s) => s.pts),
    lastX = last.map((q) => q[0] / X),
    middle = (Math.min(...lastX) + Math.max(...lastX)) / 2,
    centre = (box.x0 + box.x1) / 2;
  const out = [];
  // the swash, written with the same broad nib as the words
  const under = Math.min(...last.map((q) => q[1])) / X - 0.62;
  // prettier-ignore
  const swash = [[-1.15, -0.02], [-0.8, 0.2], [-0.2, 0.08], [0.3, -0.1], [0.75, -0.19], [1.12, -0.04], [1.1, 0.18], [0.75, 0.2], [0.25, 0], [-0.3, -0.3]]
    .map(([x, y]) => [middle + x, under + y]);
  const line = [swash[0], ...smooth(swash)];
  // script has flourishes enough of its own
  if (p.hand !== 'script') {
    const pts = line.map(([x, y]) => [x * X, y * X, -20, 0.6, 0, -0.15]);
    out.push({ ink: 'first', pointed: false, flick: true, pts });
    space.add(pts);
  }

  // find the smallest frame whose corners are free. A panel sits a little inside its corner
  // One line has room only for a knot at either end
  const panels = { ...(rows ? { top: [TOP.w / 2 + 0.26, -0.62] } : {}), foot: [1.04, 0.86] },
    tall = rows ? 3.1 : 2.3; // so that one panel never sits on another
  const free = (loops, x, y, mirror) =>
    loops.every(([, loop]) => loop.every(([a, b]) => space.at(x + mirror * a, y + b) > 0.36));
  let frame = null;
  const least = Math.max(-0.1, ((rows ? 2 * TOP.w + 1.2 : 4.4) - (box.x1 - box.x0)) / 2); // two panels side by side
  for (let mx = least; mx <= least + 3.5; mx += 0.1) {
    const [x0, x1] = [box.x0 - mx, box.x1 + mx];
    const fit = (loops, [dx, dy], from, step) => {
      for (let m = 0; m <= 3; m += 0.1)
        if (free(loops, x0 + dx, from + step * m + dy, 1) && free(loops, x1 - dx, from + step * m + dy, -1)) return m;
      return 9;
    };
    const down = fit(PANELS.foot, panels.foot, under - 0.1, -1);
    const up = Math.max(
      rows ? fit(PANELS.top, panels.top, box.y1 - 0.35, 1) : 0,
      tall - (box.y1 - 0.35 - under + 0.1 + down),
    );
    const size = 2 * mx * (box.y1 - under) + (up + down) * (box.x1 - box.x0 + 2 * mx);
    if (!frame || size < frame.size) frame = { size, x0, x1, y0: under - 0.1 - down, y1: box.y1 - 0.35 + up };
  }
  const { x0, x1, y0, y1 } = frame;

  // a ruled box, starting from the middle of the top so that each corner is turned in one stroke
  const rule = (ink, inset, width, clear) => {
    const [a, b, c, d] = [x0 + inset, x1 - inset, y0 + inset, y1 - inset],
      turns = [[centre, d], [b, d], [b, c], [a, c], [a, d], [centre, d]]; // prettier-ignore
    let run = [],
      whole = true; // until something interrupts it
    const flush = () => {
      if (run.length > 12)
        out.push({
          ink,
          pts: run.map(([x, y], i) => {
            const end = whole ? 1 : Math.min(1, 0.45 + Math.min(i, run.length - 1 - i) * 0.14); // drawn in a little at the ends
            return [x * X, y * X, 0, 1.6, width * X * end];
          }),
        });
      run = [];
    };
    for (let i = 1; i < turns.length; i++) {
      const [u, v] = [turns[i - 1], turns[i]],
        n = Math.ceil(Math.hypot(v[0] - u[0], v[1] - u[1]) / 0.05);
      for (let j = i > 1 ? 1 : 0; j <= n; j++) {
        const q = [u[0] + ((v[0] - u[0]) * j) / n, u[1] + ((v[1] - u[1]) * j) / n];
        if (clear(...q)) run.push(q);
        else {
          whole = false;
          flush();
        }
      }
    }
    flush();
  };
  rule('first', 0, 0.036, (x, y) => space.at(x, y) > 0.3);
  const placed = [];
  for (const [name, [dx, dy]] of Object.entries(panels))
    for (const mirror of [1, -1]) {
      const x = mirror > 0 ? x0 + dx : x1 - dx,
        y = (name === 'top' ? y1 : y0) + dy,
        put = ([a, b]) => [(x + mirror * a) * X, (y + b) * X],
        loops = PANELS[name];
      const sharp = loops.flatMap(([, loop], path) => tips(loop).map(([q, [u, v]]) => ({ path, q, u, v })));
      const woven = interlace(
        loops.map(([, loop]) => loop),
        STRAND,
        0.032,
      );
      for (const { path, pts } of woven) {
        const strand = pts.map((q) => [...q, STRAND]);
        // a square-ended nib leaves a notch at a point, so there the pen runs out to nothing and back while still wet
        for (const { q, u, v } of sharp.filter((o) => o.path === path)) {
          const far = strand.map(([a, b]) => Math.hypot(a - q[0], b - q[1])),
            k = far.indexOf(Math.min(...far));
          if (far[k] > STRAND * 0.3) continue;
          const spur = [0, 0.3, 0.6, 0.95].map((d) => [
            q[0] + u * d * STRAND,
            q[1] + v * d * STRAND,
            STRAND * Math.max(0.06, 1.05 - 1.1 * d),
          ]);
          strand.splice(k, 1, ...spur, ...spur.slice(0, -1).reverse());
        }
        out.push({ ink: loops[path][0], pts: strand.map(([a, b, width]) => [...put([a, b]), 0, 0.6, width * X]) });
      }
      placed.push({ name: `${name} knot`, x: x * X, y: y * X });
    }
  // the inner rule also keeps clear of the knots, though it may come closer to them than to words
  const knots = clearances(
    out.filter((s) => s.ink !== 'first').flatMap((s) => s.pts),
    X,
    1,
  );
  rule('bronze', 0.13, 0.03, (x, y) => {
    const near = knots.at(x, y);
    return space.at(x, y) > 0.45 && (near < 0 || near > 0.17);
  });
  return { strokes: out, placed };
}

// strokes are those already on the sheet. Returns more of them, with what was put where
export function ornament(p, strokes) {
  if (p.ornament === 'deco' && strokes.length) return corners(p, strokes);
  if (p.ornament === 'knots' && strokes.length) return knotted(p, strokes);
  const set = SETS[p.ornament];
  if (!set || !strokes.length) return { strokes: [], placed: [] };
  const X = p.xh,
    space = clearances(
      strokes.flatMap((s) => s.pts),
      X,
      1.2,
    ),
    { x0, x1, y0, y1 } = space.box,
    [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2],
    // the piece should fill an oval, and ornaments belong inside it or only just out of it
    [rx, ry] = [(x1 - x0) / 2 + 0.45, (y1 - y0) / 2 + 0.45];
  const placed = [];
  let lean = 0; // how much more there is on the right than on the left
  // a single word doesn't want as many as three lines do
  const room = (x1 - x0) * (y1 - y0),
    most = Math.max(3, Math.round(room / 7));
  set.slice(0, most).forEach((name, n) => {
    const design = DESIGNS[name],
      outline = design.flatMap((s) => s.pts.filter((_, i) => i % 6 === 0 || i === s.pts.length - 1)),
      weight = name === 'dots' ? 0.25 : 1;
    const spots = [];
    let best = null;
    const angles = name === 'dots' ? [0] : Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);
    for (let x = x0 - 0.8; x <= x1 + 0.8; x += 0.28)
      for (let y = y0 - 0.8; y <= y1 + 0.8; y += 0.28) {
        const here = space.at(x, y);
        if (here < (name === 'dots' ? 0.42 : 0.24) || here > 1.6) continue;
        const [u, v] = [(x - cx) / rx, (y - cy) / ry],
          out = Math.hypot(u, v),
          outwards = Math.atan2(y - cy, x - cx);
        if (name === 'holly' && out < 0.8) continue; // in among the letters, a berry passes for the dot of an i
        const side = Math.abs(lean + weight * u);
        const fellow = placed.reduce(
          (a, o) => Math.min(a, Math.hypot(o.x - x, o.y - y) * (o.name === name ? 0.6 : 1)),
          4,
        );
        const start =
          -2.6 * Math.max(0, out - 1) -
          0.5 * side +
          0.42 * fellow +
          0.5 * wander(Math.round(x * 5) + Math.round(y * 5) * 97 + n * 13, p.arrange + 60);
        spots.push({ x, y, u, start, outwards });
      }
    // the most promising spots first, until nothing left could do better
    spots.sort((a, b) => b.start - a.start);
    for (const { x, y, u, start, outwards } of spots) {
      if (best && start + MOST < best.score) break;
      for (const angle of angles)
        for (const flip of name === 'dots' ? [1] : [1, -1])
          for (const scale of name === 'dots' ? [1] : [1.3, 1.1, 0.92]) {
            const c = Math.cos(angle) * scale,
              s = Math.sin(angle) * scale;
            let near = 9,
              sum = 0;
            for (const [a, b] of outline) {
              const d = space.at(x + flip * a * c - b * s, y + flip * a * s + b * c);
              near = Math.min(near, d);
              sum += d;
              if (near < MARGIN) break;
            }
            if (near < MARGIN) continue;
            // growing away from the writing, and tucked in close rather than floating
            const grows = name === 'dots' ? 0 : 0.35 * Math.cos(angle + Math.PI / 2 - outwards);
            const score = start + grows + 0.4 * scale - 0.9 * (sum / outline.length);
            if (!best || score > best.score) best = { score, x, y, u, c, s, flip, scale, name };
          }
    }
    if (!best) return;
    const { x, y, c, s, flip, scale } = best;
    best.strokes = design.map((part) => {
      const last = part.pts.length - 1,
        thick = (t) => Math.max(HAIRLINE * 0.75, part.width(t) * X * scale);
      return {
        ink: part.ink,
        dot: part.dot,
        pts: part.pts.map(([a, b], i) => [
          (x + flip * a * c - b * s) * X,
          (y + flip * a * s + b * c) * X,
          0,
          part.dot ? 0 : 0.4,
          thick(i / last),
        ]),
      };
    });
    space.add(best.strokes.flatMap((o) => o.pts));
    lean += weight * best.u;
    placed.push(best);
  });
  // all of one ink before the next, working across the sheet
  const order = { gold: 0, green: 1, crimson: 2 };
  const drawn = [...placed]
    .sort((a, b) => a.x - b.x)
    .flatMap((o) => o.strokes)
    .map((s, i) => ({ s, i }))
    .sort((a, b) => order[a.s.ink] - order[b.s.ink] || a.i - b.i)
    .map(({ s }) => ({ ...s, pointed: true, flick: !s.dot, sites: [] }));
  return { strokes: drawn, placed: placed.map(({ name, x, y }) => ({ name, x: x * X, y: y * X })) };
}
