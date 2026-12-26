import { studies, study } from './dedications.js';
import { edition, editions } from './editions.js';
// Ornaments: small drawings set into the gaps the lettering leaves.
// Each is made of pen strokes like any other, so they are drawn, inked and dried the same way.
import { wander } from './geometry.js';
import { interlace, ring, triquetra, twist } from './knot.js';
import { compose } from './compose.js';
import { growsFrom, offhand } from './offhand.js';
import { design, draw, flipDiagonal, flipX, flipY, halfTurn, rectangle } from './plait.js';
import { archive, candle } from './rules.js';
import { HAIRLINE, smooth } from './script.js';

export const ORNAMENTS = {
  ...studies,
  ...editions,
  none: 'None',
  composed: 'An arrangement',
  gold: 'Gold sprigs',
  holly: 'Holly and gold',
  deco: 'Deco corners',
  knots: 'Celtic knots',
  filigree: 'Filigree',
  candle: 'Square corners',
  archive: 'Crossed rules',
  swan: 'Swan',
  swift: 'Swift',
  peacock: 'Peacock',
  fern: 'Fern',
  blossom: 'Blossom',
  butterfly: 'Butterfly',
  barley: 'Barley',
  olive: 'Olive branches',
  koi: 'Koi',
  roses: 'Roses',
  grapes: 'Grapevine',
  heart: 'Heart',
  nautilus: 'Nautilus',
  windrose: 'Wind rose',
  hummingbird: 'Hummingbird',
  chain: 'Chain',
  seal: 'Oval seal',
  corners: 'Tied corners',
  lace: 'Lace',
};

// how they are grouped in the menu
export const ORNAMENT_GROUPS = {
  Ornaments: [
    'none',
    ...Object.keys(editions),
    ...Object.keys(studies),
    'composed',
    'gold',
    'holly',
    'deco',
    'knots',
    'filigree',
    'candle',
    'archive',
  ],
  Creatures: ['swan', 'swift', 'peacock', 'butterfly', 'koi', 'hummingbird'],
  Plants: ['fern', 'blossom', 'barley', 'olive', 'roses', 'grapes'],
  'Shapes and borders': ['heart', 'nautilus', 'windrose', 'chain', 'seal', 'corners', 'lace'],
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
// a thorn growing out of a leaf: broad where it joins, and drawn out to a point
const thorn = (ink, wide, [x0, y0], [x1, y1]) => ({
  ink,
  pts: Array.from({ length: 13 }, (_, i) => [x0 + ((x1 - x0) * i) / 12, y0 + ((y1 - y0) * i) / 12]),
  width: (t) => 0.012 + wide * (1 - t) ** 1.3,
});

// Filigree: gold hairlines that swell into leaves, dark half-moons, and long stars. These keep the way up they are drawn;
// those for the right-hand side are drawn for the left and turned over
// prettier-ignore
const swell = (ink, thin, thick, at, spread, points) => {
  const pts = line(points);
  return { ink, pts, width: (t) => thin + thick * Math.exp(-(((t - at) / spread) ** 2)) * Math.min(1, 12 * Math.min(t, 1 - t)) };
};
// prettier-ignore
const HALFMOON = [
  swell('claret', 0.02, 0.15, 0.55, 0.2, [[0.16, 0.27], [0.06, 0.31], [-0.06, 0.2], [-0.05, 0], [0.07, -0.17]]),
  thorn('claret', 0.13, [-0.05, 0.09], [0.09, 0.05]), // the barb inside its curve
];
// prettier-ignore
Object.assign(DESIGNS, {
  // the tall scroll at each side: a leaf on its back, and two curls crossing it
  scroll: [
    swell('gold', 0.026, 0.14, 0.42, 0.11, [[0.34, 0.86], [0.12, 0.9], [-0.2, 0.62], [-0.34, 0.12], [-0.1, -0.44], [0.28, -0.62], [0.5, -0.48], [0.36, -0.32], [0.08, -0.42], [-0.12, -0.72]]),
    thorn('gold', 0.16, [-0.3, 0.1], [-0.5, -0.02]),
    swell('gold', 0.028, 0.05, 0.12, 0.12, [[0.46, 1.16], [0.36, 1.3], [0.1, 1.16], [0.02, 0.8], [0.24, 0.5], [0.52, 0.46], [0.62, 0.68]]),
  ],
  // the lower one, ending in a dark leaf
  crook: [
    swell('claret', 0.024, 0.17, 0.62, 0.15, [[0.42, 0.46], [0.3, 0.6], [0.04, 0.5], [-0.18, 0.14], [-0.08, -0.26], [0.2, -0.46], [0.5, -0.54]]),
    thorn('claret', 0.15, [-0.06, -0.2], [0.14, -0.12]),
    drop('gold', 0.06, [0.1, 0.16], [0.3, -0.06]),
  ],
  halfmoon: HALFMOON,
  halfmoonUp: HALFMOON.map((o) => ({ ...o, pts: o.pts.map(([x, y]) => [x, -y]) })),
  star: [
    swell('gold', 0.016, 0.17, 0.5, 0.1, [[-0.34, 0], [-0.1, 0.004], [0.1, -0.004], [0.34, 0]]),
  ],
  // long ribbons for the spaces between lines
  ribbon: [
    swell('gold', 0.022, 0.1, 0.38, 0.17, [[-1, -0.16], [-0.94, 0.06], [-0.62, 0.14], [-0.1, 0], [0.4, -0.12], [0.86, -0.04], [1, 0.2], [0.84, 0.3], [0.72, 0.18]]),
    swell('gold', 0.018, 0.045, 0.5, 0.2, [[-0.62, 0], [-0.3, -0.12], [0.06, -0.24]]),
  ],
  // and one that crosses itself, for underneath
  eight: [
    swell('gold', 0.022, 0.09, 0.62, 0.13, [[0.5, 0.17], [0.42, 0.25], [0.1, 0.06], [-0.4, -0.18], [-0.82, -0.1], [-0.8, 0.12], [-0.45, 0.18], [0.1, 0], [0.55, -0.12], [0.88, 0], [0.86, 0.16]]),
  ],
});
// where each goes: which side, where between the bottom (-1) and the top (1), and how much it matters to be there
const FILIGREE = [
  { name: 'ribbon', side: 0, at: null, inner: true },
  { name: 'ribbon', side: 0, at: null, inner: true },
  { name: 'eight', side: 0, at: -1.15 },
  { name: 'scroll', side: -1, at: 0.62 },
  { name: 'scroll', side: 1, at: 0.3 },
  { name: 'crook', side: 1, at: -0.3 },
  { name: 'crook', side: -1, at: 0.0 },
  { name: 'star', side: -1, at: -0.28 },
  { name: 'star', side: 1, at: 0.0 },
  { name: 'halfmoon', side: -1, at: -0.5 },
  { name: 'halfmoon', side: 1, at: -0.55 },
  { name: 'halfmoonUp', side: -1, at: -0.85 },
  { name: 'halfmoonUp', side: 1, at: -0.9 },
  { name: 'star', side: 1, at: -0.7 },
];

function filigree(p, strokes) {
  const X = p.xh,
    space = clearances(
      strokes.flatMap((s) => s.pts),
      X,
      3,
    ),
    { x0, x1, y0, y1 } = space.box,
    [cx, cy, ry] = [(x0 + x1) / 2, (y0 + y1) / 2, (y1 - y0) / 2],
    placed = [];
  // how far from the words themselves, for keeping the small ones close
  const words = clearances(
    strokes.flatMap((s) => s.pts),
    X,
    3,
  );
  // one line of writing has room for only some of these
  const rows = Math.max(...strokes.map((s) => s.row)) + 1,
    wanted = FILIGREE.filter(({ name, at, inner }) =>
      inner ? rows > 1 : rows > 1 || (at !== null && !/moon/.test(name)),
    );
  wanted.forEach(({ name, side, at, inner }, n) => {
    const design = DESIGNS[name],
      outline = design.flatMap((s) => s.pts.filter((_, i) => i % 4 === 0 || i === s.pts.length - 1)),
      big = name === 'scroll' || name === 'crook' || name === 'ribbon';
    let best = null;
    for (const flip of side ? [-side] : [1, -1])
      for (const scale of big ? [1.15, 1, 0.85, 0.7] : [1.1, 0.95, 0.8])
        for (const angle of name === 'star' ? [0] : name === 'ribbon' ? [0, 0.12, -0.12] : [0, 0.2, -0.2, 0.4, -0.4])
          for (let y = y0 - 1.1; y <= y1 + 1; y += 0.12)
            for (let x = side > 0 ? cx : x0 - 1.4; x <= (side < 0 ? cx : x1 + 1.4); x += 0.12) {
              const here = space.at(x, y);
              if (here < 0.1 || here > (name === 'star' ? 0.62 : 1.8)) continue;
              if (inner && (y < y0 + 0.4 || y > y1 - 0.8)) continue;
              const c = Math.cos(angle) * scale,
                s = Math.sin(angle) * scale;
              const off = at === null ? 0 : Math.abs((y - cy) / ry - at);
              const start =
                1.5 * scale -
                1.1 * off -
                0.25 * Math.abs(angle) -
                (big ? 0 : 1.2 * Math.max(0, words.at(x, y) - 0.75)) -
                (side || inner ? 0 : 0.4 * Math.abs(x - cx)) +
                0.3 * wander(n * 17 + Math.round(x * 3) * 5 + Math.round(y * 3) * 41, p.arrange + 90);
              if (best && start < best.score) continue;
              let sum = 0,
                near = 9;
              for (const [a, b] of outline) {
                const d = space.at(x + flip * (a * c - b * s), y + a * s + b * c);
                near = Math.min(near, d);
                sum += d;
                if (near < 0.27) break;
              }
              if (near < 0.27) continue;
              const score = start - 1.15 * (sum / outline.length); // tucked in close
              if (!best || score > best.score) best = { score, x, y, c, s, flip, scale, name };
            }
    if (!best) return;
    const { x, y, c, s, flip, scale } = best;
    best.strokes = design.map((part) => {
      const last = part.pts.length - 1;
      return {
        ink: part.ink === 'claret' ? 'second' : part.ink,
        pts: part.pts.map(([a, b], i) => [
          (x + flip * (a * c - b * s)) * X,
          (y + a * s + b * c) * X,
          0,
          1,
          Math.max(HAIRLINE * 0.7, part.width(i / last) * X * scale),
        ]),
      };
    });
    space.add(best.strokes.flatMap((o) => o.pts));
    placed.push(best);
  });
  // gold first, down one side and up the other
  const drawn = [...placed].sort((a, b) => Math.atan2(a.x - cx, a.y - cy) - Math.atan2(b.x - cx, b.y - cy));
  return {
    strokes: drawn.flatMap((o) => o.strokes),
    placed: placed.map(({ name, x, y }) => ({ name, x: x * X, y: y * X })),
  };
}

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

export const KNOTS = {
  panels: 'Panels',
  corners: 'Corners',
  roundels: 'Roundels',
  border: 'Border',
  simple: 'Simple',
};
const SQUARE = 0.32; // widths and distances in x-heights. This is the side of one square of a plait's grid,
const BAND = 0.27 * SQUARE; // the width of its strands,
const BREATH = 0.1 * SQUARE; // and the gap where one goes under another

// the longest loop in bronze, and any others in the words' second ink
function inked(paths) {
  const size = paths.map((p) => p.length),
    main = size.indexOf(Math.max(...size));
  return paths.map((p, i) => [i === main ? 'bronze' : 'second', p]);
}
const scaled = (paths, k, dx = 0, dy = 0) => paths.map((p) => p.map(([x, y]) => [x * k + dx, y * k + dy]));

// Each style gives a panel for the corners at the top and one for the foot: loops, each with its ink, measured inwards
// from the corner of the frame. y goes down from the top, but up from the foot
const IN = 0.33; // how far inside the corner a panel starts
const PANELS = {
  simple: () => {
    const band = twist(2.25, 0.6, 4).map(([x, y]) => [x + 0.26, y + 0.62]),
      size = 0.62;
    const at = (loop) => loop.map(([x, y]) => [x + 1.04, y + 0.86]);
    return {
      width: 0.1,
      gap: 0.032,
      top: [['bronze', band], ['second', ring(1.385, 0.62, 0.47, 1.6)]], // prettier-ignore
      foot: [['bronze', at(triquetra(size, Math.PI / 2 + Math.PI))], ['second', at(ring(0, 0, size * 0.88))]], // prettier-ignore
    };
  },
  panels: (seed) => {
    const panel = (w, h, n) =>
      inked(scaled(draw(design(rectangle(w, h), { mirrors: n % 2 ? [flipX(w), flipY(h)] : [halfTurn(w, h)], seed: n, crosses: 2 }).loops), SQUARE, IN, IN)); // prettier-ignore
    return { width: BAND, gap: BREATH, top: panel(7, 3, seed), foot: panel(5, 6, seed + 50) };
  },
  corners: (seed) => {
    const bend = (long, n) =>
      inked(
        scaled(
          draw(
            design([...rectangle(long, 3), ...rectangle(3, long - 3, 0, 3)], {
              mirrors: [flipDiagonal],
              seed: n,
              share: 0.32,
              crosses: 2,
            }).loops,
          ),
          SQUARE,
          IN,
          IN,
        ),
      );
    return { width: BAND, gap: BREATH, top: bend(7, seed), foot: bend(7, seed + 50) };
  },
  roundels: (seed) => {
    // a plait taken round in a circle, with the three-pointed knot in the middle
    const disc = (n, turn) => {
      const turns = 12,
        size = 0.92,
        half = { move: ([x, y]) => [x + turns, y] },
        round = design(rectangle(turns, 2), { mirrors: [half], seed: n, share: 0.14, crosses: 0, round: turns }),
        bend = ([x, y]) => {
          const a = (x * Math.PI) / turns,
            r = 2 * (0.56 + (0.44 * y) / 4);
          return [r * Math.cos(a), r * Math.sin(a)];
        };
      const outer = draw(round.loops, { round: turns, bend, smooth: 3 });
      return [
        ...inked(scaled(outer, size, IN + size, IN + size)),
        ['bronze', triquetra(0.3, turn).map(([x, y]) => [x + IN + size, y + IN + size])],
      ];
    };
    return { width: BAND, gap: BREATH, top: disc(seed, -Math.PI / 2), foot: disc(seed + 50, Math.PI / 2) };
  },
};
export const panelsFor = (style, seed = 1) => (PANELS[style] || PANELS.panels)(seed);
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

// a ruled box, starting from the middle of the top so that each corner is turned in one stroke
function ruler(X, out, { x0, x1, y0, y1 }, centre) {
  return (ink, inset, width, clear) => {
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
}

// Weaves some loops and adds them to `out`, with `put` saying where each point goes
function strands(X, out, loops, width, gap, put) {
  const sharp = loops.flatMap(([, loop], path) => tips(loop).map(([q, [u, v]]) => ({ path, q, u, v })));
  const woven = interlace(
    loops.map(([, loop]) => loop),
    width,
    gap,
  );
  for (const { path, pts } of woven) {
    const strand = pts.map((q) => [...q, width]);
    // a square-ended nib leaves a notch at a point, so there the pen runs out to nothing and back while still wet
    for (const { q, u, v } of sharp.filter((o) => o.path === path)) {
      const far = strand.map(([a, b]) => Math.hypot(a - q[0], b - q[1])),
        k = far.indexOf(Math.min(...far));
      if (far[k] > width * 0.3) continue;
      const spur = [0, 0.3, 0.6, 0.95].map((d) => [
        q[0] + u * d * width,
        q[1] + v * d * width,
        width * Math.max(0.06, 1.05 - 1.1 * d),
      ]);
      strand.splice(k, 1, ...spur, ...spur.slice(0, -1).reverse());
    }
    out.push({
      ink: loops[path][0],
      pts: strand.map(([a, b, w]) => {
        const [x, y] = put([a, b]);
        return [x * X, y * X, 0, 2, w * X];
      }),
    });
  }
}

// one continuous band of knotwork all the way round, between two rules
function border(p, X, out, { box, under }) {
  const room = 0.36, // between the words and the inner rule
    edge = 0.16; // between a rule and the band
  const inner = [box.x1 - box.x0 + 2 * room, box.y1 - under + 0.35 + 2 * room],
    // whole squares round the inside, and the same number of them for every seed
    [w, h] = inner.map((l) => Math.ceil((l + 2 * edge) / SQUARE) + 4),
    band = rectangle(w, h).filter(([c, r]) => c < 2 || r < 2 || c >= w - 2 || r >= h - 2);
  const { loops } = design(band, { mirrors: [flipX(w), flipY(h)], seed: p.arrange, share: 0.2, crosses: 0, tries: 40 });
  const [cx, cy] = [(box.x0 + box.x1) / 2, (box.y1 + under - 0.35) / 2],
    [x0, y0] = [cx - (w * SQUARE) / 2, cy - (h * SQUARE) / 2];
  const frame = (d) => ({ x0: x0 - d, x1: x0 + w * SQUARE + d, y0: y0 - d, y1: y0 + h * SQUARE + d });
  const all = () => true;
  ruler(X, out, frame(edge), cx)('first', 0, 0.036, all);
  strands(X, out, inked(scaled(draw(loops), SQUARE, x0, y0)), BAND, BREATH, (q) => q);
  ruler(X, out, frame(-2 * SQUARE - edge), cx)('bronze', 0, 0.03, all);
  return { strokes: out, placed: [{ name: 'border', x: cx * X, y: cy * X }] };
}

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

  if (p.knots === 'border') return border(p, X, out, { box, under });

  // find the smallest frame whose corners are free
  const { top, foot, width: STRAND, gap } = panelsFor(p.knots, p.arrange);
  // One line has room only for a knot at either end
  const panels = { ...(rows ? { top } : {}), foot },
    reach = (loops, k) => Math.max(...loops.flatMap(([, loop]) => loop.map((q) => q[k]))),
    across = 2 * Math.max(...Object.values(panels).map((o) => reach(o, 0))) + 0.6,
    tall = Object.values(panels).reduce((a, o) => a + reach(o, 1) + 0.24, 0); // so that no panel sits on another
  // where a point of a panel falls: down from the top or up from the foot, and in from the left or the right
  const spot = ([a, b], name, mirror, { x0, x1, y0, y1 }) => [
    mirror > 0 ? x0 + a : x1 - a,
    name === 'top' ? y1 - b : y0 + b,
  ];
  const free = (name, frame) =>
    panels[name].every(([, loop]) =>
      loop.every((q, i) => i % 3 || [1, -1].every((mirror) => space.at(...spot(q, name, mirror, frame)) > 0.36)),
    );
  let frame = null;
  const least = Math.max(-0.1, (across - (box.x1 - box.x0)) / 2); // two panels side by side
  const [low, high] = [under - 0.1, box.y1 - 0.35];
  for (let mx = least; mx <= least + 3.5; mx += 0.1) {
    const [x0, x1] = [box.x0 - mx, box.x1 + mx];
    const fit = (name) => {
      for (let m = 0; m <= 4; m += 0.1) if (free(name, { x0, x1, y0: low - m, y1: high + m })) return m;
      return 9;
    };
    const down = fit('foot'),
      up = Math.max(rows ? fit('top') : 0, tall - (high - low + down)),
      size = 2 * mx * (high - low) + (up + down) * (box.x1 - box.x0 + 2 * mx);
    if (!frame || size < frame.size) frame = { size, x0, x1, y0: low - down, y1: high + up };
  }
  const { x0, x1, y0, y1 } = frame;

  const rule = ruler(X, out, frame, centre);
  rule('first', 0, 0.036, (x, y) => space.at(x, y) > 0.3);
  const placed = [];
  for (const [name, loops] of Object.entries(panels))
    for (const mirror of [1, -1]) {
      strands(X, out, loops, STRAND, gap, (q) => spot(q, name, mirror, frame));
      const middle = [0, 1].map((k) => (reach(loops, k) + IN) / 2),
        [x, y] = spot(middle, name, mirror, frame);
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
  if (strokes.length && Object.hasOwn(studies, p.ornament)) return study(p, strokes);
  if (strokes.length && Object.hasOwn(editions, p.ornament)) return edition(p, strokes);
  if (p.ornament === 'deco' && strokes.length) return corners(p, strokes);
  if (p.ornament === 'knots' && strokes.length) return knotted(p, strokes);
  if (p.ornament === 'composed' && strokes.length) return compose(p, strokes);
  if (p.ornament === 'candle' && strokes.length) return candle(p, strokes);
  if (p.ornament === 'archive' && strokes.length) return archive(p, strokes);
  if (growsFrom(p.ornament) && strokes.length) return offhand(p, strokes);
  if (p.ornament === 'filigree' && strokes.length) return filigree(p, strokes);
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
