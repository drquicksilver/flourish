// Small things to compose with, for compose.js: flowers, scrolls and a vine that follows any path. An x-height is 70
// units, y runs downwards, and `leaf` is whatever ink the leaves are in.
import { broadLeaf, rose } from './plants.js';
import { along, always, curve, swell } from './strokes.js';

const TURN = 2 * Math.PI;

// ---- Flowers, each centred on (x, y) with a radius of r
function daisy({ pen, dot }, x, y, r, turn) {
  const n = 7;
  for (let k = 0; k < n; k++) {
    const a = turn + (k * TURN) / n,
      P = (u, v) => [x + r * (u * Math.cos(a) - v * Math.sin(a)), y + r * (u * Math.sin(a) + v * Math.cos(a))];
    pen('second', swell(r * 0.36, 0.62), curve(P(0.32, 0), P(0.5, 0.05), P(0.8, 0.05), P(1.05, 0)), 'turned', 5);
  }
  dot('gold', x, y, r * 0.2, 9);
}
function blossomHead({ pen, dot }, x, y, r, turn) {
  for (let k = 0; k < 5; k++)
    for (const side of [-1, 1]) {
      const a = turn + (k * TURN) / 5,
        P = (u, v) => [
          x + r * (u * Math.cos(a) - side * v * Math.sin(a)),
          y + r * (u * Math.sin(a) + side * v * Math.cos(a)),
        ];
      pen('gold', swell(r * 0.36, 0.62), curve(P(0.26, 0.02), P(0.5, 0.14), P(0.95, 0.3), P(1.15, 0.13)), 'turned', 9);
    }
  dot('second', x, y, r * 0.15, 5);
}
function berries({ pen, dot }, x, y, r, turn) {
  for (let k = 0; k < 5; k++) {
    const a = turn + (k * TURN) / 5,
      [u, v] = [x + r * 0.78 * Math.cos(a), y + r * 0.78 * Math.sin(a)];
    pen('first', swell(0.8), curve([x, y], [x + 0.2 * (u - x), y], [u, v], [u, v]), 'turned', 2);
    dot(k % 2 ? 'gold' : 'second', u, v, r * 0.24, k % 2 ? 9 : 5);
  }
  dot('second', x, y, r * 0.2, 5);
}
// a bud that has begun to open: two petals and a gold one between them
function bud({ pen }, x, y, r, turn) {
  const P = (u, v) => [
    x + r * (u * Math.cos(turn) - v * Math.sin(turn)),
    y + r * (u * Math.sin(turn) + v * Math.cos(turn)),
  ];
  for (const m of [1, -1])
    pen(
      'second',
      swell(r * 0.3),
      curve(P(-0.8, 0), P(-0.5, 1.0 * m), P(0.5, 0.95 * m), P(1.05, 0.62 * m)),
      'turned',
      5,
    );
  pen('gold', swell(r * 0.42, 0.6), curve(P(-0.5, 0), P(0, 0), P(0.6, 0), P(1.35, 0)), 'turned', 9);
}
export const HEADS = {
  rose: (tools, x, y, r, turn) => rose(tools, x, y, r * 0.92, turn, Math.round(turn * 10)),
  daisy,
  blossom: blossomHead,
  berries,
  bud,
};

// one leaf, pulled from the stem out to its tip
export function blade({ pen }, x, y, a, l, wide, side = 1, ink = 'leaf') {
  const P = (u, v) => [x + u * Math.cos(a) - side * v * Math.sin(a), y + u * Math.sin(a) + side * v * Math.cos(a)];
  pen(
    ink,
    swell(wide, 0.42),
    curve(P(2, 0), P(l * 0.3, l * 0.16), P(l * 0.7, l * 0.12), P(l, -l * 0.08)),
    'turned',
    { gold: 9, second: 5 }[ink] || 3,
  );
}

// ---- A vine. It waves along `path`, which is a list of points, and in the hollow of every wave a shoot curls round
// something: a flower, or whatever `fill` puts there. `waves` is how many there are and `size` how big at each place
export function vine(
  tools,
  path,
  { waves, size = () => 1, fill, amp = 32, round = 46, leafy = 1, side = 1, taper = 0, curls = true },
) {
  const { pen, vary } = tools,
    at = along(path),
    z = (t) => size(t),
    wave = (t) => {
      const [x, y, h] = at(t),
        ends = taper ? Math.min(1, (1 - t) / taper) : 1,
        v = amp * z(t) * ends * side * Math.sin(Math.PI * waves * t);
      return [x - v * Math.sin(h), y + v * Math.cos(h)];
    },
    stem = Array.from({ length: waves * 36 + 1 }, (_, i) => wave(i / (waves * 36))),
    on = along([...stem]);
  if (taper) {
    // a loose end curls up on itself
    const [a, b] = [stem.at(-4), stem.at(-1)],
      way = Math.atan2(b[1] - a[1], b[0] - a[0]),
      s = -side * (waves % 2 ? -1 : 1),
      R = 24 * z(1);
    const [cx, cy] = [b[0] - s * R * Math.sin(way), b[1] + s * R * Math.cos(way)];
    for (let i = 1; i <= 44 && curls; i++) {
      const f = i / 44,
        turn = way - (s * Math.PI) / 2 + s * f * 1.2 * TURN;
      stem.push([cx + R * (1 - 0.55 * f) * Math.cos(turn), cy + R * (1 - 0.55 * f) * Math.sin(turn)]);
    }
  }
  pen('first', always(5.5), stem, null, 1);
  for (let j = 0; j < waves; j++) {
    const s = side * (j % 2 ? -1 : 1), // the side the stem swings to; the shoot goes to the other
      mid = Math.min(1, (j + 0.56) / waves),
      k = z(mid),
      [x, y, h] = at(mid),
      R = round * k,
      off = -s * 20 * k,
      cx = x - off * Math.sin(h),
      cy = y + off * Math.cos(h);
    const what = fill(j, { x: cx, y: cy, r: R, heading: h, side: -s });
    // the shoot leaves the stem going forwards, rounds the far side of the hollow, and curls in
    const from = wave((j + 0.04) / waves),
      next = wave((j + 0.1) / waves),
      d = Math.hypot(next[0] - from[0], next[1] - from[1]) || 1,
      full = what === 'room', // something big is there already, so only go round it
      spiral = (t) => {
        const a = h + Math.PI + s * (0.12 + t * (full ? 0.62 : 1.16)) * TURN,
          r = R * (full ? 1 + 0.06 * t : 1 - 0.52 * t ** 1.15);
        return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      },
      ring = Array.from({ length: 81 }, (_, i) => spiral(i / 80)),
      e = Math.hypot(ring[1][0] - ring[0][0], ring[1][1] - ring[0][1]) || 1,
      lead = 0.45 * Math.hypot(ring[0][0] - from[0], ring[0][1] - from[1]);
    const shoot = [
      ...curve(
        from,
        [from[0] + ((next[0] - from[0]) / d) * lead, from[1] + ((next[1] - from[1]) / d) * lead],
        [ring[0][0] - ((ring[1][0] - ring[0][0]) / e) * lead, ring[0][1] - ((ring[1][1] - ring[0][1]) / e) * lead],
        ring[0],
      ),
      ...ring.slice(1),
    ];
    pen('first', always(3.6 * k), shoot, null, 1);
    // leaves on the outside of the shoot, and one on the stem across from it
    const curl = along(shoot),
      n = Math.round(2 + 3 * leafy);
    for (let i = 0; i < n; i++) {
      const [u, v, a] = curl(0.2 + (0.42 * i) / Math.max(1, n - 1));
      blade(tools, u, v, a - s * 0.75, (25 + 3 * vary(j * 9 + i)) * k, 9 * k, -s);
    }
    const [u, v, a] = on(Math.min(0.985, (j + 0.5) / waves));
    if (leafy > 0.15)
      for (const lean of [0.5, 1.15]) blade(tools, u, v, a + s * lean, (27 + 3 * vary(j + lean)) * k, 9.5 * k, s);
  }
  return on;
}

// ---- Things that stand up from the ground, for a meadow. `h` is how tall and `lean` how far over they bend
export function grow(tools, kind, x, ground, h, lean, seed) {
  const { pen, dot, vary, few } = tools,
    tip = [x + lean * h, ground - h],
    line = curve([x, ground], [x + 0.02 * h, ground - 0.4 * h], [x + 0.5 * lean * h, ground - 0.8 * h], tip),
    at = along(line);
  pen(
    kind === 'grass' ? 'leaf' : 'first',
    kind === 'grass' ? swell(5, 0.3) : always(2.6),
    line,
    'turned',
    kind === 'grass' ? 3 : 1,
  );
  if (kind === 'grass') return tip;
  const pairs = Math.max(1, Math.round(h / 62));
  if (kind !== 'wheat' && kind !== 'fern')
    for (let j = 0; j < pairs; j++)
      for (const side of [1, -1]) {
        const [u, v, a] = at(0.14 + (0.46 * (j + (side > 0 ? 0 : 0.4))) / pairs);
        blade(tools, u, v, a + side * 0.62, 30 + 3 * vary(seed + j), 9, side);
      }
  const r = Math.min(30, 10 + 0.11 * h);
  if (HEADS[kind]) HEADS[kind](tools, ...tip, r, vary(seed) - 1.2);
  else if (kind === 'wheat') {
    const n = few(7);
    for (let j = 0; j < n; j++)
      for (const side of [1, -1]) {
        const [u, v, a] = at(0.99 - (0.052 * (j + (side > 0 ? 0 : 0.5)) * 150) / Math.max(150, h));
        blade(tools, u, v, a + side * 0.42, 19, 8, side, side > 0 ? 'gold' : 'second');
        if (j < 4)
          pen(
            'first',
            swell(0.6),
            curve(
              [u, v],
              [u + 14 * Math.cos(a + side * 0.4), v + 14 * Math.sin(a + side * 0.4)],
              [u + 36 * Math.cos(a + side * 0.3), v + 36 * Math.sin(a + side * 0.3)],
              [u + 52 * Math.cos(a + side * 0.24), v + 52 * Math.sin(a + side * 0.24)],
            ).slice(12),
            'turned',
            2,
          );
      }
  } else if (kind === 'fern') {
    const n = few(11);
    for (let j = 0; j < n; j++)
      for (const side of [1, -1]) {
        const t = 0.16 + (0.8 * (j + (side > 0 ? 0 : 0.5))) / n,
          [u, v, a] = at(t);
        blade(tools, u, v, a + side * 0.95, h * 0.24 * (1.05 - t) + 6, 6.5, side);
      }
  } else if (kind === 'clock') {
    // a dandelion clock, with a few of its seeds already gone
    const n = 14;
    for (let j = 0; j < n; j++) {
      const a = (j * TURN) / n + 0.2,
        P = (d) => [tip[0] + d * Math.cos(a), tip[1] + d * Math.sin(a)];
      if (j === 12 || j === 13 || j === 0) continue;
      pen('first', swell(0.5), curve(P(3), P(r * 0.4), P(r * 0.7), P(r)), 'turned', 2);
      dot('gold', ...P(r * 1.12), 2.1, 9);
    }
    for (let j = 0; j < 4; j++) {
      const [u, v] = [tip[0] + r * (1.7 + 0.8 * j), tip[1] - r * (0.5 + 0.42 * j + 0.25 * vary(seed + j))];
      pen('first', swell(0.5), curve([u - 7, v + 7], [u - 4, v + 4], [u - 2, v + 2], [u, v]), 'turned', 2);
      dot('gold', u + 1.5, v - 1.5, 2.1, 9);
    }
  }
  return tip;
}

// ---- Visitors, which turn up now and then
export const VISITORS = {
  bee({ pen, dot }) {
    // she has come the long way round
    const trail = along(
      curve(
        [-150, 36],
        [-110, 74],
        [-60, 60],
        [-74, 26],
        [-88, -6],
        [-122, 20],
        [-86, 34],
        [-60, 44],
        [-36, 18],
        [-20, 6],
      ),
    );
    for (let i = 0; i < 15; i++) dot('first', ...trail(i / 14.6).slice(0, 2), 1.2, 2);
    for (const [u, a] of [
      [-4, -1.95],
      [4, -1.35],
    ])
      pen(
        'second',
        swell(9, 0.62),
        curve(
          [u, -7],
          [u + 8 * Math.cos(a), -7 + 8 * Math.sin(a)],
          [u + 18 * Math.cos(a), -7 + 18 * Math.sin(a)],
          [u + 27 * Math.cos(a), -7 + 27 * Math.sin(a)],
        ),
        'turned',
        5,
      );
    dot('first', 13, 0, 6.5, 2);
    for (const u of [-12, -4, 4])
      pen('first', swell(4.5), curve([u, -8], [u - 3, -3], [u - 3, 3], [u, 8]), 'turned', 2);
    pen('gold', swell(17), curve([-19, 0], [-8, 0], [0, 0], [11, 0]), 'turned', 9);
    for (const m of [0, 1])
      pen('first', swell(0.6), curve([16, -5], [19, -12], [23 + 4 * m, -14], [27 + 4 * m, -13 + 3 * m]), 'turned', 2);
  },
  snail({ pen, dot }) {
    const shell = Array.from({ length: 90 }, (_, i) => {
      const a = 0.9 - (i / 89) * 2.3 * TURN,
        r = 23 * Math.exp(-0.17 * (i / 89) * 2.3 * TURN * 0.5);
      return [r * Math.cos(a), -23 + r * Math.sin(a)];
    });
    pen('second', always(6), shell, null, 5);
    pen(
      'first',
      swell(8, 0.45),
      curve([-34, 3], [-10, -2], [16, 6], [32, -2], [42, -8], [38, -22], [46, -28]),
      'turned',
      2,
    );
    for (const u of [0, 7]) {
      pen('first', swell(0.6), curve([46, -27], [48, -34], [50 + u, -40], [52 + u, -44]), 'turned', 2);
      dot('gold', 52 + u, -45, 2, 9);
    }
  },
};

export { broadLeaf };
