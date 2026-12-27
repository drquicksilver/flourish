// Geometric ornament: a shape round the words, drawn with one of the lines in bands.js, and a few small solid things
// where lines meet. Shapes and lines are chosen apart from each other, and the arrangement number settles the rest.
//
// Everything is in x-heights from the middle of the words, which reach `w` to either side and `h` up and down.
import {
  BREADTH,
  RULES,
  band as bandOf,
  diamond,
  disc,
  edged,
  lengthOf,
  line,
  offset,
  square,
  trim,
  window,
  woven,
} from './bands.js';
import { SHIELDS, coronet, laurels, scroll, shieldPath, stars as starCrest } from './emblem.js';
import { EDGES, ROSETTES, TWISTS, pearl, rosette, shadow, shell, swelled } from './engraving.js';
import { girih, khatam, starOf } from './girih.js';
import { carried } from './carry.js';
import { grown } from './grown.js';
import { design, flipX, flipY, mitred, rectangle } from './plait.js';
import { FLOWERS, whiplash } from './whiplash.js';

const TURN = 2 * Math.PI;
export const SHAPES = {
  surprise: 'Any',
  frame: 'Frame',
  corners: 'Corners',
  sunburst: 'Sunburst',
  stripes: 'Speed lines',
  knots: 'Knotted corners',
  ring: 'Ring',
  stars: 'Star lattice',
  rosettes: 'Engraved rosettes',
  cartouche: 'Cartouche',
  shield: 'Shield',
  whiplash: 'Whiplash',
  grown: 'Grown letters',
};

export const dice = (arrange) => (i) => {
  let q = Math.imul((i + 1) ^ (arrange * 0x9e3779b1), 0x85ebca6b);
  q = Math.imul(q ^ (q >>> 13), 0xc2b2ae35);
  return ((q ^ (q >>> 16)) >>> 0) / 2 ** 32;
};
const some = (names, f) => {
  const all = Object.keys(names).filter((k) => k !== 'surprise');
  return all[Math.min(all.length - 1, Math.floor(f * all.length))];
};
// what 'Any' turns out to be
export const shapeOf = (p) => (Object.hasOwn(SHAPES, p.shape) && p.shape !== 'surprise' ? p.shape : some(SHAPES, dice(p.arrange)(901))); // prettier-ignore
export const ruleOf = (p) => (Object.hasOwn(RULES, p.rule) && p.rule !== 'surprise' ? p.rule : some(RULES, dice(p.arrange)(902))); // prettier-ignore

// some shapes have lines of their own, and nowhere for another
export const takesLine = (p) =>
  !['whiplash', 'grown'].includes(p.shape) && !(p.shape === 'stars' && p.lavish > ALL_ROUND);
const ALL_ROUND = 0.5; // a lattice goes the whole way round if it is more lavish than this

const arc = (x, y, r, a, b, n = Math.max(8, Math.ceil((Math.abs(b - a) * r) / 0.05))) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = a + ((b - a) * i) / n;
    return [x + r * Math.cos(t), y + r * Math.sin(t)];
  });

// ---- One corner of a frame, as if the frame's own corner were at (0, 0) and it lay along x and y. It runs from the
// arm along y to the arm along x, and `z` is its size
const CORNER = {
  square: () => [[0, 0]],
  stepped: (z) => [[0, z], [z / 2, z], [z / 2, z / 2], [z, z / 2], [z, 0]], // prettier-ignore
  notched: (z) => [[0, z * 0.8], [z * 0.8, z * 0.8], [z * 0.8, 0]], // prettier-ignore
  cut: (z) => [[0, z], [z, 0]], // prettier-ignore
  scooped: (z) => arc(0, 0, z, Math.PI / 2, 0),
  round: (z) => arc(z, z, z, Math.PI, 1.5 * Math.PI),
};
const DIRECTIONS = [
  // anticlockwise from the bottom left. Every other one is met the other way about
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];
// a corner in its place on a frame that reaches W and H, going anticlockwise
const cornerAt = (i, W, H, style, z) => {
  const [sx, sy] = DIRECTIONS[i],
    pts = CORNER[style](z).map(([a, b]) => [sx * (W - a), sy * (H - b)]);
  return i % 2 ? pts.reverse() : pts;
};
const frameOf = (W, H, style, z) => {
  const pts = DIRECTIONS.flatMap((_, i) => cornerAt(i, W, H, style, z));
  return [...pts, pts[0]];
};
// from the middle of one side round a corner to the middle of the next, or only `reach` along each
const armAt = (i, W, H, style, z, rx = W, ry = H) => {
  const [sx, sy] = DIRECTIONS[i],
    [onX, onY] = [[sx * (W - rx), sy * H], [sx * W, sy * (H - ry)]], // prettier-ignore
    pts = cornerAt(i, W, H, style, z);
  return i % 2 ? [onX, ...pts, onY] : [onY, ...pts, onX];
};
// which corners suit which line
const SUITS = {
  deco: ['stepped', 'scooped', 'notched', 'cut'],
  single: ['stepped', 'scooped', 'notched', 'cut', 'square'],
  ribbon: ['stepped', 'notched', 'cut', 'square'],
  braid: ['round'],
  beads: ['round', 'cut'],
  key: ['square'],
  guilloche: ['round'],
  scallops: ['square'],
};

// ---- Crowns: what stands in the middle of a line. Drawn standing on (0, 0), `R` tall, and turned over for below
const CROWN = {
  // rays of a rising sun
  rays({ add, roll, lavish }, R) {
    const n = 2 * Math.round(6 + 3 * lavish + 2 * roll(11)),
      hub = 0.3 * R;
    for (let i = 0; i <= n; i++) {
      const a = Math.PI * (0.02 + (0.96 * i) / n),
        even = i % 2 === (n / 2) % 2, // the middle one is always long
        far = (even ? 1 : 0.76) * R,
        ink = even ? ['first', 'second'][((Math.abs(i - n / 2) / 2) % 2) | 0] : 'gold',
        wide = ((Math.PI * R) / n) * 0.5,
        from = hub + 0.06 * R;
      add({
        ink,
        pts: Array.from({ length: 25 }, (_, j) => {
          const t = j / 24,
            r = from + (far - from) * t;
          return [
            r * Math.cos(a),
            r * Math.sin(a),
            Math.max(0.014, wide * (t < 0.86 ? 0.16 + 0.98 * t : (1 - t) * 7.15)),
          ];
        }),
      });
    }
    add(line('gold', arc(0, 0, hub, 0, Math.PI), 0.05), line('first', arc(0, 0, hub * 0.76, 0, Math.PI), 0.032));
    add(half('second', hub * 0.5));
  },
  // a fan of petals, each a colour held between lines of gold
  fan({ add, roll, lavish }, R) {
    const n = 5 + 2 * Math.round(lavish + roll(12)),
      hub = 0.26 * R,
      each = Math.PI / n;
    for (let i = 0; i < n; i++) {
      const a = each * (i + 0.5),
        ink = ['first', 'second', 'third'][Math.abs(i - (n - 1) / 2) % 3],
        at = (r, b) => [r * Math.cos(a + b), r * Math.sin(a + b)],
        tip = Math.min(0.24 * R, R * 0.8 * Math.sin(each / 2)),
        mid = R - tip,
        [cx, cy] = at(mid, 0);
      add(line('gold', [at(hub, 0.5 * each), at(mid, 0.5 * each)], 0.034));
      if (!i) add(line('gold', [at(hub, -0.5 * each), at(mid, -0.5 * each)], 0.034));
      const lobe = Array.from({ length: 21 }, (_, j) => {
        const b = Math.PI * (j / 20 - 0.5);
        const [ex, ey] = [tip * 0.98 * Math.cos(b), mid * Math.sin(each / 2) * Math.sin(b)];
        return [cx + ex * Math.cos(a) - ey * Math.sin(a), cy + ex * Math.sin(a) + ey * Math.cos(a)];
      });
      add(line('gold', lobe, 0.034));
      const [r0, r1] = [hub + 0.1 * R, mid + 0.42 * tip];
      add({
        ink,
        pts: Array.from({ length: 25 }, (_, j) => {
          const t = j / 24,
            r = r0 + (r1 - r0) * t,
            full = 2 * Math.min(r, mid) * Math.sin(each / 2) - 0.13;
          return [...at(r, 0), Math.max(0.02, full * (t > 0.8 ? Math.sqrt(1 - ((t - 0.8) / 0.2) ** 2 * 0.92) : 1))];
        }),
      });
    }
    add(line('gold', arc(0, 0, hub, 0, Math.PI), 0.05), half('gold', hub * 0.58));
  },
  // a skyline: upright bars, tallest in the middle
  steps({ add, roll, lavish }, R) {
    const n = 3 + Math.round(lavish + roll(13)),
      gap = R * 0.17;
    for (let i = n; i >= 0; i--)
      for (const m of i ? [-1, 1] : [1]) {
        const x = m * i * gap,
          tall = R * (1 - (0.8 * i) / (n + 0.6)),
          ink = ['first', 'gold', 'second', 'gold', 'third', 'gold'][i % 6];
        add(line(ink, [[x, 0.08 * R], [x, tall]], ink === 'gold' ? 0.036 : gap * 0.5)); // prettier-ignore
        if (ink === 'gold') add(diamond('gold', x, tall + 0.1, 0.055));
      }
    add(diamond('gold', 0, R + 0.12, 0.09));
  },
  // chevrons, one inside another
  peaks({ add, lavish }, R) {
    const n = 3 + Math.round(2 * lavish);
    for (let i = 0; i < n; i++) {
      const z = R * (1 - (0.86 * i) / n),
        ink = ['gold', 'first', 'gold', 'second', 'gold', 'third'][i];
      const w = ink === 'gold' ? 0.036 : 0.085,
        slope = Math.atan2(z - 0.05, z * 1.15),
        on = (w / 2) * Math.tan(slope), // both sides run on past the point just far enough to make it sharp
        tip = (m) => [m * on * Math.cos(slope), z + on * Math.sin(slope)];
      if (ink === 'gold')
        add(line(ink, [[-z * 1.15, 0.05], [0, z], [z * 1.15, 0.05]], w)); // prettier-ignore
      else for (const m of [-1, 1]) add(line(ink, [[m * z * 1.15, 0.05], tip(-m)], w));
    }
    add(diamond('gold', 0, R + 0.13, 0.08));
  },
};

CROWN.shell = shell;

// half a disc standing on the line, filled from the top down
const half = (ink, r) => ({
  ink,
  pts: Array.from({ length: 17 }, (_, i) => {
    const y = r * (0.99 - (0.97 * i) / 16);
    return [0, y, 2 * Math.sqrt(r * r - y * y)];
  }),
});

// A quarter of a cartouche, from the middle of the right side to the middle of the top
const QUARTER = {
  eared: (W, H) => [
    [W + 0.22, 0],
    [W + 0.2, 0.22 * H],
    [W + 0.02, 0.5 * H],
    [W + 0.02, H - 0.34],
    [W - 0.34, H],
    [0.62 * W, H],
    [0.34 * W, H],
    [0.16 * W, H + 0.14],
    [0, H + 0.2],
  ],
  bowed: (W, H) => [[W + 0.42, 0], [W + 0.4, 0.3 * H], [W + 0.22, 0.72 * H], [W - 0.12, H + 0.06], [0.72 * W, H + 0.18], [0.4 * W, H + 0.24], [0.2 * W, H + 0.24], [0, H + 0.24]], // prettier-ignore
  notched: (W, H) => [[W + 0.14, 0], [W + 0.14, 0.3 * H], [W + 0.14, H - 0.66], [W + 0.06, H - 0.34], [W - 0.3, H - 0.2], [W - 0.42, H + 0.1], [W - 0.8, H + 0.14], [0.36 * W, H + 0.14], [0.16 * W, H + 0.18], [0, H + 0.24]], // prettier-ignore
};

export function geometric(p, strokes) {
  const X = p.xh,
    pts = strokes.flatMap((s) => s.pts),
    reach = (list, k) => list.reduce(([a, b], q) => [Math.min(a, q[k]), Math.max(b, q[k])], [1e9, -1e9]),
    [[x0, x1], [y0, y1]] = [reach(pts, 0), reach(pts, 1)],
    [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2],
    // room for half a nib round the letters
    [w, h] = [(x1 - x0) / 2 / X + 0.1, (y1 - y0) / 2 / X + 0.1];
  const lines = [];
  for (const s of strokes) (lines[s.row || 0] ||= []).push(...s.pts.map(([x, y]) => [(x - mx) / X, (y - my) / X]));
  const rows = lines.filter(Boolean).map((row) => ({ x: reach(row, 0), y: reach(row, 1) }));

  const words = lines.filter(Boolean).flat(),
    clear = (x, y) => Math.min(...words.map(([a, b]) => Math.hypot(a - x, b - y)));
  const shape = shapeOf(p),
    rule = ruleOf(p),
    wide = BREADTH[rule],
    roll = dice(p.arrange),
    lavish = p.lavish,
    pick = (list, i) => list[Math.min(list.length - 1, Math.floor(roll(i) * list.length))],
    band = (name, path, closed, more) =>
      bandOf(name, path, closed, { twist: pick(TWISTS, 104), edge: pick(EDGES, 80), ...more }),
    out = [],
    extend = [], // letters whose strokes carry on into the ornament
    placed = [];
  // what is being drawn, for the camera: its name, which others of its kind share, and which of them it is
  let part = null;
  const add = (...list) => out.push(...list.flat().map((s) => (part && !s.part ? { ...s, part } : s)));
  const as = (kind, which, draw) => {
    const before = part;
    part = { kind, which };
    draw();
    part = before;
  };
  // everything drawn by `f`, moved, turned over or made smaller
  const put = (f, x, y, k = 1, up = 1) => {
    const list = [];
    f({ add: (...some) => list.push(...some.flat()), roll, lavish });
    add(list.map((s) => ({ ...s, pts: s.pts.map(([a, b, c]) => [x + a * k, y + b * k * up, c]) })));
  };
  // scallops and engine turning belong with a shell, and the rest with rays and steps
  const suits = ['guilloche', 'scallops'].includes(rule)
    ? [pick(['shell', 'fan', 'shell', 'rays'], 88)]
    : ['rays', 'fan', 'steps', 'peaks'];
  const crown = (x, y, R, up = 1, kind = pick(suits, 21)) => {
    as('crown', Math.sign(y), () => put((c) => CROWN[kind](c, R), x, y, 1, up));
    placed.push({ name: kind, x, y });
  };
  // small solid things where a corner turns. (x, y) is the corner itself, and sx and sy point out of the frame
  const jewel = (x, y, sx, sy, style, z) => {
    if (style === 'square' || style === 'round') return;
    if (style === 'cut') add(diamond('gold', x - sx * 0.2 * z, y - sy * 0.2 * z, 0.12));
    else {
      // a window in the corner, and a small solid square on the way in from it
      add(window(x - sx * 0.11, y - sy * 0.11, 0.1));
      if (style !== 'notched') add(square('second', x - sx * 0.31, y - sy * 0.31, 0.045));
    }
    const d = z + wide + 0.22;
    const [u, v] = [x - sx * d * 0.82, y - sy * d * 0.82];
    // the last touch of gold, if there is room for it
    if ((rule === 'deco' || rule === 'single') && DIRECTIONS.every(([a, b]) => clear(a * Math.abs(u), b * Math.abs(v)) > 0.26)) add(diamond('gold', u, v, 0.075, { last: true })); // prettier-ignore
  };
  // straight lines that run out to the side and stop one after another
  const wing = (x, y, m, long, apart = 0.16) => {
    [['gold', 0, 1, 0.04], ['first', apart, 0.8, FINE], ['second', -apart, 0.8, FINE]].forEach(([ink, d, f, wd]) => add(line(ink, [[x, y + d], [x + m * long * f, y + d]], wd))); // prettier-ignore
    add(diamond('second', x + m * (long + 0.17), y, 0.085));
  };

  // how much further out a frame must go for its corners to clear the words
  const roomFor = (W, H, style, z) => {
    for (let more = 0; more < 1.5; more += 0.06)
      if (
        DIRECTIONS.every((_, i) => {
          const list = cornerAt(i, W + more, H + more, style, z),
            inner = offset(list.length > 1 ? list : armAt(i, W + more, H + more, style, z, 1, 1), wide);
          return [...list, ...inner].every(([x, y]) => clear(x, y) > 0.3);
        })
      )
        return more;
    return 1.5;
  };

  const DRAW = {
    frame() {
      const style = pick(SUITS[rule], 1),
        z =
          style === 'round'
            ? rule === 'guilloche'
              ? pick([0.75, 1.05, 0.75], 104)
              : 0.75
            : style === 'square'
              ? 0
              : 0.5 + 0.18 * roll(2),
        inner = style === 'square' ? 0.42 : 0.5,
        [W0, H0] = [w + inner + wide, h + inner + wide - (style === 'square' ? 0 : 0.06)],
        more = roomFor(W0, H0, style, z),
        [W, H] = [W0 + more, H0 + more],
        path = frameOf(W, H, style, z);
      add(band(rule, path, true, { arms: DIRECTIONS.map((_, i) => armAt(i, W, H, style, z)) }));
      for (const [sx, sy] of DIRECTIONS) {
        jewel(sx * W, sy * H, sx, sy, style, z);
        if (rule === 'key' || rule === 'scallops')
          add(window(sx * (W - wide / 2), sy * (H - wide / 2), 0.13, 'second'));
        if (rule === 'ribbon' && style === 'square') add(diamond('gold', sx * (W - 0.44), sy * (H - 0.44), 0.08));
      }
      placed.push({ name: 'frame', x: 0, y: H });
      // something in the middle of the top, and an answer at the foot
      if (lavish > 0.35) crown(0, H + 0.03, Math.min(0.7 + 0.45 * lavish, 0.5 * W));
      else add(diamond('second', 0, H + 0.2, 0.09), diamond('gold', 0.26, H + 0.16, 0.05), diamond('gold', -0.26, H + 0.16, 0.05)); // prettier-ignore
      add(
        diamond('second', 0, -H - 0.2, 0.09),
        [-0.26, 0.26].map((x) => diamond('gold', x, -H - 0.16, 0.05)),
      );
      if (lavish > 0.65) for (const m of [-1, 1]) add(diamond('gold', m * (W + 0.17), 0, 0.09), [-0.24, 0.24].map((y) => diamond('second', m * (W + 0.14), y, 0.05))); // prettier-ignore
    },

    corners() {
      const style = pick(SUITS[rule], 1),
        z = style === 'round' ? 0.7 : style === 'square' ? 0 : 0.5 + 0.14 * roll(2),
        [W0, H0] = [w + 0.44 + wide, h + 0.4 + wide],
        more = roomFor(W0, H0, style, z),
        [W, H] = [W0 + more, H0 + more],
        most = (1.5 + 0.7 * lavish) * (['key', 'beads', 'braid'].includes(rule) ? 1.25 : 1), // a pattern needs room to be one
        [rx, ry] = [Math.min(most, 0.84 * W), Math.min(most, 0.84 * H)];
      DIRECTIONS.forEach(([sx, sy], i) => {
        const arm = armAt(i, W, H, style, z, rx, ry);
        add(band(rule, arm));
        jewel(sx * W, sy * H, sx, sy, style, z);
        if (rule === 'key' || rule === 'scallops')
          add(window(sx * (W - wide / 2), sy * (H - wide / 2), 0.13, 'second'));
        // both ends finish with something small
        for (const [x, y] of [arm[0], arm.at(-1)]) {
          const along = Math.abs(Math.abs(y) - H) < 1e-6,
            b = wide > 0.1 && rule !== 'deco' ? wide / 2 : 0;
          add(diamond('gold', along ? x - sx * 0.14 : x - sx * b, along ? y - sy * b : y - sy * 0.14, 0.055));
        }
        placed.push({ name: 'corner', x: sx * W, y: sy * H });
      });
      if (lavish > 0.6 && W > 3) {
        const R = 0.5 + 0.3 * lavish;
        crown(0, h + 0.4, R);
        crown(0, -h - 0.4, R * 0.8, -1);
      }
    },

    sunburst() {
      const R = Math.min(3, Math.max(1.3, 0.56 * w)) * (0.8 + 0.3 * lavish),
        half = Math.max(R + 0.45, 0.86 * w),
        y = h + 0.34 + wide;
      add(band(rule, [[half, y], [-half, y]])); // prettier-ignore
      for (const m of [-1, 1]) add(diamond('second', m * (half + 0.2), y - (rule === 'deco' ? 0 : wide / 2), 0.09)); // prettier-ignore
      crown(0, y + 0.03, R, 1, suits.length > 1 ? pick(['rays', 'fan', 'rays', 'steps'], 21) : suits[0]);
      // the same line under the words, turned over and not as long
      const low = 0.62 * half;
      add(band(rule, [[-low, -y], [low, -y]])); // prettier-ignore
      for (const m of [-1, 1]) add(diamond('gold', m * (low + 0.18), -y + (rule === 'deco' ? 0 : wide / 2), 0.07));
      if (lavish > 0.3) crown(0, -y - 0.03, 0.42 * R, -1, 'peaks');
      else add(diamond('second', 0, -y - 0.24, 0.12));
      placed.push({ name: 'rule', x: 0, y: -y });
    },

    stripes() {
      const W = Math.max(w, 2.2),
        y = h + 0.32 + wide;
      for (const m of [1, -1]) {
        add(band(rule, m > 0 ? [[W, y], [-W, y]] : [[-W, -y], [W, -y]])); // prettier-ignore
        placed.push({ name: 'rule', x: 0, y: m * y });
        if (lavish > 0.4) for (const s of [-1, 1]) add(diamond('gold', s * (W + 0.18), m * (y - (rule === 'deco' ? 0 : wide / 2)), 0.07)); // prettier-ignore
      }
      // beside every short line, stripes run out from it as if it were moving
      let beside = 0;
      for (const row of rows)
        for (const m of [-1, 1]) {
          const from = m * row.x[m > 0 ? 1 : 0] + 0.34,
            long = W - from,
            middle = (row.y[0] + row.y[1]) / 2;
          if (long < 0.8) continue;
          beside++;
          const n = 3 + 2 * Math.round(lavish);
          for (let i = 0; i < n; i++) {
            const d = i - (n - 1) / 2,
              cut = Math.abs(d) * 0.26 * Math.min(1.4, long / 2);
            if (long - cut < 0.35) continue;
            const ink = d === 0 ? 'gold' : Math.abs(d) % 2 ? 'first' : 'second';
            add(line(ink, [[m * from, middle + d * 0.17], [m * (W - cut), middle + d * 0.17]], d ? 0.032 : 0.055)); // prettier-ignore
          }
          add(square('gold', m * (from - 0.1), middle, 0.05));
        }
      if (!beside) for (const m of [-1, 1]) wing(m * (w + 0.4), 0, m, 1 + 1.1 * lavish);
      if (lavish > 0.55) crown(0, y + 0.03, 0.5 + 0.3 * lavish);
    },

    knots() {
      // a square of knotwork at each corner, made of straight strands, with the line running between them
      const n = lavish > 0.62 && h > 1.5 ? 4 : 3,
        S = 0.4,
        side = n * S,
        box = side / 2 + 0.13,
        [W, H] = [w + 0.4 + box, Math.max(h + 0.42 + wide / 2, box * 2 + 0.3)],
        { loops } = design(rectangle(n, n), {
          mirrors: [flipX(n), flipY(n)],
          seed: p.arrange,
          share: 0.3,
          crosses: 1,
          tries: 60,
        }),
        knot = mitred(loops).map((l) => l.map(([x, y]) => [(x - n / 2) * S, (y - n / 2) * S]));
      for (const [sx, sy] of DIRECTIONS) {
        const [x, y] = [sx * W, sy * H];
        part = { kind: 'knot', which: `${sx},${sy}` };
        add(line('gold', [[x - box, y - box], [x + box, y - box], [x + box, y + box], [x - box, y + box], [x - box, y - box]], 0.034)); // prettier-ignore
        add(
          woven(
            knot.map((l, i) => [['first', 'second', 'third'][i % 3], l.map(([a, b]) => [x + sx * a, y + sy * b])]),
            0.15,
            0.035,
            edged,
          ),
        );
        part = null;
        placed.push({ name: 'knot', x, y });
      }
      const gap = box + 0.12,
        d = wide / 2;
      const long = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      for (const path of [
        [[-W + gap, -H - d], [W - gap, -H - d]],
        [[W + d, -H + gap], [W + d, H - gap]],
        [[W - gap, H + d], [-W + gap, H + d]],
        [[-W - d, H - gap], [-W - d, -H + gap]],
      ]) if (long(...path) > 0.8) add(band(rule, path)); // prettier-ignore
      if (lavish > 0.45 && W - box > 1.6) crown(0, H + d + 0.04, 0.45 + 0.3 * lavish);
    },

    ring() {
      // a circle if the words are compact, and otherwise two straight sides with a half circle at each end
      const far = Math.max(...lines.filter(Boolean).flatMap((row) => row.map(([x, y]) => Math.hypot(x, y)))),
        circle = far < 1.5 * h + 0.4,
        r = circle ? far + 0.4 : h + 0.44,
        cx = circle ? 0 : Math.max(0, w - Math.sqrt((r - 0.2) ** 2 - h * h)),
        around = (q) => [...arc(cx, 0, q, -Math.PI / 2, Math.PI / 2), ...arc(-cx, 0, q, Math.PI / 2, 1.5 * Math.PI)],
        R = r + wide + 0.06,
        closed = (q) => {
          const list = around(q).filter((a, i, all) => !i || Math.hypot(a[0] - all[i - 1][0], a[1] - all[i - 1][1]) > 1e-6); // prettier-ignore
          if (Math.hypot(list[0][0] - list.at(-1)[0], list[0][1] - list.at(-1)[1]) > 1e-6) list.push(list[0]);
          else list[list.length - 1] = list[0];
          return list;
        };
      add(band(rule === 'deco' ? 'deco' : rule, closed(R), true));
      placed.push({ name: 'ring', x: 0, y: R });
      const round = pick(['plain', 'rays', 'loops', 'bare'], 72),
        past = { rays: 0.42, loops: 0.5 }[round] || 0; // how far whatever is round the outside reaches
      if (rule !== 'deco') add(line('second', closed(R + 0.11), FINE));
      if (round === 'rays' || round === 'loops') {
        // small rays all the way round it, or two lines of loops that cross
        const edge = closed(R + 0.17),
          far = lengthOf(edge);
        if (round === 'rays') {
          const n = 4 * Math.round(far / 0.9);
          for (let i = 0; i < n; i++) {
            const from = trim(edge, (far * i) / n + 1e-4, 0)?.[0],
              to = trim(closed(R + (i % 2 ? 0.3 : 0.44)), (lengthOf(closed(R + (i % 2 ? 0.3 : 0.44))) * i) / n + 1e-4, 0)?.[0]; // prettier-ignore
            if (from && to) add({ ink: i % 2 ? 'second' : 'gold', pts: [0, 0.5, 1].map((u) => [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u, 0.05 * (1 - 0.7 * u)]) }); // prettier-ignore
          }
        } else add(bandOf('guilloche', closed(R + 0.5), true, { twist: 'chain' }).slice(2));
      }
      if (lavish > 0.3) {
        // beads inside it
        const path = closed(r - 0.02),
          long = path.reduce((a, q, i) => (i ? a + Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1]) : 0), 0),
          n = 4 * Math.max(3, Math.round(long / 1.5));
        for (let i = 0; i < n; i++) {
          const cut = trim(path, (long * i) / n + 1e-4, 0);
          if (cut) add(disc('gold', ...cut[0], i % 2 ? 0.026 : 0.045));
        }
      }
      for (const m of [-1, 1]) wing(m * (cx + R + past + 0.26), 0, m, circle ? 1.1 + 1.3 * lavish : 0.7 + 0.5 * lavish);
      if (lavish > 0.6) for (const m of [-1, 1]) add(diamond('second', 0, m * (R + past + 0.34), 0.11), [-0.28, 0.28].map((x) => diamond('gold', x, m * (R + past + 0.28), 0.06))); // prettier-ignore
    },

    // stars of eight points in a lattice two deep, all the way round or only at the corners
    stars() {
      const all = lavish > ALL_ROUND,
        [inW, inH] = [2 * (w + 0.34), 2 * (h + 0.3)],
        // which polygons, how sharp the points, how many rows deep, and about how large each cell is
        { tiles, angle, deep, ideal, strap, heart } = pick(
          [
            { tiles: 'eight', angle: 19.6, deep: 2, ideal: 0.68, strap: 0.058, heart: 0.2 },
            { tiles: 'twelve', angle: 34, deep: 1, ideal: 0.98, strap: 0.07, heart: 0.22 },
            { tiles: 'eight', angle: 33, deep: 2, ideal: 0.7, strap: 0.05, heart: 0.15 },
            { tiles: 'twelve', angle: 34, deep: 2, ideal: 0.86, strap: 0.045, heart: 0.2 },
            { tiles: 'eight', angle: 12, deep: 1, ideal: 1, strap: 0.06, heart: 0.26 },
          ],
          70,
        ),
        turned = pick([0, 1], 75); // which colour comes first
      // the size that comes nearest to fitting a whole number of times both ways
      let S = ideal,
        least = 1e9;
      for (let size = Math.round(ideal * 170) / 200; size <= ideal * 1.18; size += 0.005) {
        const spare = [inW, inH].reduce((a, v) => a + (Math.ceil(v / size) * size - v), 0) + Math.abs(size - ideal);
        if (spare < least) [least, S] = [spare, size];
      }
      const [nx, ny] = [inW, inH].map((v) => Math.max(1, Math.ceil(v / S)) + 2 * deep),
        arm = Math.max(deep, Math.min(deep + 2, Math.floor((Math.min(nx, ny) - 1) / 2))),
        inwards = ([c, r]) => [Math.min(c, nx - 1 - c), Math.min(r, ny - 1 - r)],
        cells = Array.from({ length: nx * ny }, (_, i) => [i % nx, Math.floor(i / nx)]).filter((q) => {
          const [c, r] = inwards(q);
          return Math.min(c, r) < deep && (all || Math.max(c, r) < arm);
        }),
        at = ([a, b]) => [(a - (nx - 1) / 2) * S, (b - (ny - 1) / 2) * S],
        { loops, stars, squares } = girih(cells, tiles, angle);
      add(
        woven(
          loops.map((l) => ['gold', l.map(at)]),
          strap,
          0.018,
          (ink, pieces, wide) => pieces.map((pts) => line(ink, pts, wide, { swift: true })),
        ),
      );
      for (const q of stars) {
        const [c, r] = inwards(q),
          ink = (c + r + turned) % 2 ? 'first' : 'second';
        if (tiles === 'eight') add(khatam(ink, ...at(q), heart * S));
        else add(starOf(ink, ...at(q), heart * S, 6));
      }
      for (const q of squares) add(diamond('third', ...at(q), (tiles === 'eight' ? 0.075 : 0.06) * S));
      const [W, H] = [(nx * S) / 2, (ny * S) / 2],
        in2 = deep * S + 0.07;
      placed.push({ name: 'stars', x: 0, y: H });
      const box = (x, y) => [[-x, -y], [x, -y], [x, y], [-x, y], [-x, -y]]; // prettier-ignore
      if (all) {
        add(line('gold', box(W + 0.08, H + 0.08), 0.045), line('first', box(W + 0.16, H + 0.16), FINE));
        add(line('gold', box(W - in2, H - in2), 0.03));
        return;
      }
      // the line runs between the corners
      const [gx, gy] = [W - arm * S - 0.16, H - arm * S - 0.16],
        [ex, ey] = [W - (deep * S) / 2 + wide / 2, H - (deep * S) / 2 + wide / 2];
      if (gx > 0.4) add(band(rule, [[-gx, -ey], [gx, -ey]]), band(rule, [[gx, ey], [-gx, ey]])); // prettier-ignore
      if (gy > 0.4) add(band(rule, [[ex, -gy], [ex, gy]]), band(rule, [[-ex, gy], [-ex, -gy]])); // prettier-ignore
    },

    // a medallion of engine turning at each side, and a line above and below, as on a banknote
    rosettes() {
      const kind = pick(ROSETTES, 61),
        stretch = pick([1, 1.32], 95), // some are ovals, lying on their sides
        R = Math.min(1.9, Math.max(1, 0.78 * h + 0.25)) * (0.86 + 0.2 * lavish) * (stretch > 1 ? 0.9 : 1),
        x = w + 0.42 + 1.17 * R * stretch,
        y = h + 0.36 + wide;
      for (const m of [-1, 1]) {
        as('rosette', m, () => add(rosette(m * x, 0, R, { roll, lavish }, stretch, kind)));
        placed.push({ name: 'rosette', x: m * x, y: 0 });
      }
      const half = y - wide > 0.72 * R + 0.2 ? x : w + 0.3;
      add(band(rule, [[half, y], [-half, y]]), band(rule, [[-half, -y], [half, -y]])); // prettier-ignore
      for (const [sx, sy] of DIRECTIONS) add(pearl('gold', sx * (half + 0.15), sy * (y - wide / 2), 0.06));
      if (lavish > 0.7) crown(0, y + 0.04, 0.55 + 0.3 * lavish);
    },

    // a plate with ears, that stands out from the paper and throws a shadow
    cartouche() {
      const outline = pick(Object.keys(QUARTER), 86);
      const round = (W, H) => {
        // a quarter, from the middle of the right side to the middle of the top
        const q = QUARTER[outline](W, H); // prettier-ignore
        const up = q.slice(1, -1),
          pts = [q[0], ...up, q.at(-1), ...up.map(([a, b]) => [-a, b]).reverse(), [-q[0][0], 0], ...up.map(([a, b]) => [-a, -b]), [0, -q.at(-1)[1]], ...up.map(([a, b]) => [a, -b]).reverse()]; // prettier-ignore
        let list = pts;
        for (let k = 0; k < 3; k++)
          list = list.flatMap((a, i) => {
            const b = list[(i + 1) % list.length];
            return [[0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]]; // prettier-ignore
          });
        return [...list, list[0]];
      };
      let W = Math.max(1.6, w + 0.36 + wide),
        H = Math.max(1.2, h + 0.36 + wide),
        path = round(W, H);
      for (let i = 0; i < 30 && !offset(path, wide, true).every(([x, y]) => clear(x, y) > 0.3); i++) path = round((W += 0.05), (H += 0.05)); // prettier-ignore
      add(band(rule, path, true), shadow(path, 0.1, 0.12 + 0.12 * lavish));
      placed.push({ name: 'cartouche', x: 0, y: H });
      if (lavish > 0.3) crown(0, H + 0.17, 0.55 + 0.45 * lavish);
      // the foot answers with a swelled rule and pearls
      const y = -H - 0.62;
      add(swelled('first', 0, y, Math.min(1.5, 0.6 * W), 0.09), [-1, 1].map((m) => pearl('gold', m * (Math.min(1.5, 0.6 * W) + 0.12), y, 0.05))); // prettier-ignore
    },

    shield() {
      let a = Math.max(1.15, w + 0.34 + wide),
        top = h + 0.42 + wide,
        foot = -h - 0.7 - wide,
        kind = pick(SHIELDS, 69),
        path = shieldPath(a, top, foot, kind);
      for (let i = 0; i < 60 && !offset(path, wide + 0.14, true).every(([x, y]) => clear(x, y) > 0.3); i++) path = shieldPath((a += 0.03), top, (foot -= kind === 'heater' ? 0.05 : 0.02), kind); // prettier-ignore
      add(line('second', offset(path, -0.1, true), FINE));
      if (wide < 0.28 || kind === 'oval') add(band(rule, path, true));
      else {
        // a pattern goes down each side and along the top, and leaves the corners empty
        const n = path.length - 1,
          ear = path.reduce((best, [x, y], i) => (x > 0 && x + y > path[best][0] + path[best][1] ? i : best), 1),
          right = trim(path.slice(0, ear + 1), 0.42, 0.42 + wide / 2),
          over = trim(path.slice(ear, n - ear + 1), 0.4 + wide / 2);
        add(line('gold', path, 0.03), line('gold', offset(path, wide + 0.14, true), FINE));
        const inside = (pts) => offset(pts, 0.07);
        if (right) add(band(rule, inside(right)), band(rule, inside(right.map(([x, y]) => [-x, y]).reverse())));
        if (over) add(band(rule, inside(over)));
      }
      placed.push({ name: 'shield', x: 0, y: top });
      if (lavish <= 0.25)
        for (const x of [-0.3, 0, 0.3]) add(pearl(x ? 'gold' : 'second', x, top + (x ? 0.36 : 0.44), x ? 0.06 : 0.09));
      if (lavish > 0.25) {
        const R = Math.min(1.1, 0.62 * a + 0.2);
        const crest = pick(['coronet', 'coronet', 'stars', 'shell'], 73);
        as('crown', 1, () => put((c) => ({ coronet, stars: starCrest, shell })[crest](c, R), 0, top + 0.26));
        placed.push({ name: 'coronet', x: 0, y: top + 0.26 });
      }
      if (lavish > 0.45) {
        // all the way up both sides, or only crossed at the foot
        const high = pick([1, 1, 0.5], 75);
        add(laurels(a, foot + high * (top - foot), foot, lavish * high, kind !== 'heater'));
      }
      if (lavish > 0.7) add(scroll(foot - (kind === 'heater' ? 0.72 : 0.94), Math.max(1, 0.8 * a)));
    },

    // stems that begin where the pen left a letter
    grown() {
      const own = strokes.map((s) => ({
        ...s,
        row: s.row || 0,
        base: s.put ? (s.put([0, 0])[1] - my) / X : -h,
        pts: s.pts.map(([x, y, turn, ease, c = 0]) => [(x - mx) / X, (y - my) / X, turn, ease, c / X]),
      }));
      // nothing further off than this matters, so only the letters nearby need looking at
      const FAR = 0.5,
        squares = new Map(),
        key = (x, y) => Math.floor(x / FAR) * 8192 + Math.floor(y / FAR);
      for (const [x, y] of words)
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++) {
            const k = key(x + i * FAR, y + j * FAR);
            if (!squares.has(k)) squares.set(k, []);
            squares.get(k).push([x, y]);
          }
      const clear = (x, y) => {
        let d = FAR * FAR;
        for (const [a, b] of squares.get(key(x, y)) || []) d = Math.min(d, (a - x) ** 2 + (b - y) ** 2);
        return Math.sqrt(d);
      };
      const flower = pick(Object.keys(FLOWERS), 86);
      for (let more = 0; more < 1.3; more += 0.1) {
        const list = [],
          marks = [];
        const carry = grown({ add: (some) => list.push(...some), w: w + more, h: h + 0.7 * more, letters: own, rows, clear, roll, lavish, placed: marks, flower }); // prettier-ignore
        if (!carry) continue;
        add(list);
        placed.push(...marks);
        for (const { from, path, width } of carry) {
          const s = strokes[own.indexOf(from.s)];
          extend.push({ s, from, pts: carried(p, s, from, path.map(([x, y]) => [mx + x * X, my + y * X]), (t) => width(t) * X) }); // prettier-ignore
        }
        return;
      }
      // nothing would grow there, so there are only stems round about
      DRAW.whiplash();
    },

    whiplash() {
      // it stands back until none of it is in the way of the letters
      for (let more = 0; more < 1.6; more += 0.08) {
        const list = [],
          marks = [];
        whiplash({
          add: (some) => list.push(...some),
          w: w + more,
          h: h + more * 0.7,
          roll,
          lavish,
          placed: marks,
          flower: pick(Object.keys(FLOWERS), 86),
        });
        if (more < 1.5 && !list.every((s) => s.pts.every(([x, y, c]) => clear(x, y) > 0.13 + c / 2))) continue;
        add(list);
        placed.push(...marks);
        return;
      }
    },
  };
  DRAW[shape]();
  // A border made of many small marks is done a quarter at a time, from the top left, so that there is a corner to watch
  // instead of a pen that is everywhere at once
  const quartered = ['frame', 'cartouche'].includes(shape)
    ? ['scallops', 'key', 'beads', 'braid'].includes(rule)
    : shape === 'stars' && takesLine({ shape, lavish }) === false;
  if (quartered) {
    const wideOf = (s) => {
        const [a, b] = reach(s.pts, 0),
          [c, d] = reach(s.pts, 1);
        return Math.max((b - a) / w, (d - c) / h);
      },
      turn = (s) => {
        if (s.part || wideOf(s) > 0.5) return 0;
        const [[a, b], [c, d]] = [reach(s.pts, 0), reach(s.pts, 1)];
        return c + d > 0 ? (a + b < 0 ? 1 : 2) : a + b > 0 ? 3 : 4;
      };
    const list = out.map((s) => [turn(s), s]).sort(([a], [b]) => a - b); // which leaves the rest in order
    out.splice(0, out.length, ...list.map(([n, s]) => (n ? { ...s, part: { kind: 'quarter', which: n } } : s)));
  }
  return {
    extend,
    strokes: out.map(({ ink, pts, last, swift, part: what }) => ({
      ink,
      part: what,
      last,
      swift,
      // straight to a stop at each corner, and firmly pressed. What an engine would have turned goes faster
      pts: dense(pts).map(([x, y, wd]) => [mx + x * X, my + y * X, 0, swift ? 3 : 1.2, wd * X]),
    })),
    placed: placed.map((o) => ({ ...o, x: mx + o.x * X, y: my + o.y * X })),
  };
}
const FINE = 0.028;
// points close enough together that a width can change along a line, and both sides of a corner are drawn in full
const dense = (pts) =>
  pts.flatMap((q, i) => {
    if (!i) return [q];
    const a = pts[i - 1],
      l = Math.hypot(q[0] - a[0], q[1] - a[1]);
    if (l < 1e-9) return [];
    const n = Math.max(1, Math.ceil(l / 0.3));
    return Array.from({ length: n }, (_, j) => q.map((v, k) => a[k] + ((v - a[k]) * (j + 1)) / n));
  });

// Round lettering used to have knots and arcades, and square lettering had rules and rays. `chance` gives 0 to 1
export function suggestShape(chance) {
  return { shape: some(SHAPES, chance()), rule: some(RULES, chance()) };
}
// how often a hand is given geometry rather than plants and animals, when it is left to chance
export const SQUARE = {
  deco: 0.85,
  roman: 0.6,
  uncial: 0.55,
  black: 0.5,
  book: 0.4,
  chancery: 0.35,
  italic: 0.35,
  script: 0.2,
};
