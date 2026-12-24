// Flourishes: extensions of strokes that are already there. Letters mark the places where a pen could carry on.
// For each place we propose a family of curves, throw out any that come near other ink, score the rest,
// and accept the best few. The same settings always give the same result.
import { wander } from './geometry.js';

const CELL = 0.5; // size of the squares used to look for collisions
const CLEAR = 1.05; // how far a flourish keeps from other centrelines
const POINTS = 48; // per curve

// Each family gives curves as [control, control, end] triples, relative to the point P where the letter lets go.
// `d` is the pen's direction there. Families that lead into a letter are written towards P, so they give
// their own starting point first.
// over the top from the left
const arches = () =>
  each([2.4, 4, 6, 8], [2.4, 3.2], (l, h) => ({
    name: 'arch',
    reach: l * 1.15,
    from: [-l, 0.1 * h],
    curves: [
      [
        [-0.8 * l, h],
        [0, h + 0.3],
        [0, 0],
      ],
    ],
  }));

const FAMILIES = {
  // a tail sweeping left, or swinging round to run back under the word
  tail: (d) => [
    ...each([3.5, 5, 7.5, 11, 15], [0.4, 1.3], (l, drop) => ({
      name: 'sweep',
      reach: l,
      curves: [[along(d, 0.3 * l), [-0.6 * l, -drop - 0.7], [-l, -drop + 0.8]]],
    })),
    ...[1.7, 3.8].flatMap((r) =>
      each([7, 10, 14, 19], [2.6, 3.6], (l, h) => ({
        name: 'underline',
        group: 'under',
        reach: 0.7 * l,
        curves: [
          [along(d, 0.55 * r), [-r, 0.25], [-r, -0.45 * h]],
          [
            [-r, -0.92 * h],
            [-0.45 * r, -1.1 * h],
            [0.12 * l, -1.02 * h],
          ],
          [
            [0.45 * l, -0.9 * h],
            [0.68 * l, -0.42 * h],
            [l, -0.78 * h],
          ],
        ],
      })),
    ),
  ],
  // the last stroke of a line running on, or turning back beneath the word like the end of a signature
  exit: (d, xh) => [
    ...each([3.5, 5.5, 8, 11], [0.25, 0.5], (l, up) => ({
      name: 'wave',
      reach: 1.2 * l,
      curves: [
        [along(d, 0.28 * l), [0.36 * l, up * xh], [0.62 * l, up * xh]],
        [
          [0.78 * l, up * xh],
          [0.86 * l, up * xh - 0.7],
          [l, up * xh + 0.2],
        ],
      ],
    })),
    ...each([8, 12, 17, 23], [3.3, 4.4], (l, h) => ({
      name: 'paraph',
      group: 'under',
      reach: 0.6 * l,
      curves: [
        [along(d, 2), [4.9, 0.1], [4.7, -0.42 * h]],
        [
          [4.5, -0.86 * h],
          [1.9, -1.02 * h],
          [-0.18 * l, -0.92 * h],
        ],
        [
          [-0.46 * l, -0.8 * h],
          [-0.66 * l, -0.5 * h],
          [2 - l, -0.86 * h],
        ],
      ],
    })),
  ],
  // a leg kicking out below the line
  leg: (d) =>
    each([4, 6, 9, 13], [1.5, 2.3], (l, drop) => ({
      name: 'kick',
      reach: l,
      curves: [
        [along(d, 0.25 * l), [0.35 * l, -drop], [0.66 * l, -drop]],
        [
          [0.86 * l, -drop],
          [0.97 * l, -0.7 * drop],
          [1.03 * l, -0.35 * drop],
        ],
      ],
    })),
  // a tall stem arriving from a curl to the right, or over the top from the left
  rise: () => [
    ...each([1.9, 3, 4.5, 6.5, 9], [2.3, 3.1], (l, h) => ({
      name: 'flag',
      reach: l,
      from: [l, 0.6 * h],
      curves: [
        [
          [0.62 * l, h],
          [0, h + 0.2],
          [0, 0],
        ],
      ],
    })),
    ...arches(),
  ],
  // the same for a capital's stem, which a hook to the right would turn into an f
  crown: arches,
  // a stroke that starts at the left arriving on a wave
  lead: (d) =>
    each([2.5, 4, 6, 8.5], [0.9, 1.7], (l, dip) => ({
      name: 'wave',
      reach: l * 1.1,
      from: [-l, -0.6],
      curves: [[[-0.8 * l, dip], along(d, -0.45 * l), [0, 0]]],
    })),
};
const LEADS_IN = new Set(['rise', 'crown', 'lead']);
const FLATTER = -20; // the nib turns this far along a flourish, so long level runs stay light

function each(lengths, sizes, make) {
  return lengths.flatMap((l) => sizes.map((size) => make(l, size)));
}

function along([x, y], distance) {
  return [x * distance, y * distance];
}

function bezier([x0, y0], [[x1, y1], [x2, y2], [x3, y3]]) {
  return Array.from({ length: POINTS }, (_, i) => {
    const t = (i + 1) / POINTS,
      s = 1 - t;
    return [
      s * s * s * x0 + 3 * s * s * t * x1 + 3 * s * t * t * x2 + t * t * t * x3,
      s * s * s * y0 + 3 * s * s * t * y1 + 3 * s * t * t * y2 + t * t * t * y3,
    ];
  });
}

// the points of a proposal, placed at P, each with how far the nib has turned and how freely the pen moves
function trace(proposal, [px, py], leadsIn, turn) {
  let at = proposal.from || [0, 0];
  const pts = leadsIn ? [at] : [];
  for (const curve of proposal.curves) {
    pts.push(...bezier(at, curve));
    at = curve[2];
  }
  return pts.map(([x, y], i) => {
    const away = leadsIn ? 1 - i / (pts.length - 1) : (i + 1) / pts.length;
    const ease = Math.min(1, away * 3);
    return [px + x, py + y, turn + (FLATTER - turn) * ease, ease];
  });
}

const key = (x, y) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;

// which squares have a centreline near them, and whose
function occupy(map, stroke, points) {
  const r = Math.ceil(CLEAR / CELL);
  let last = null;
  for (const [x, y] of points) {
    if (last && Math.hypot(x - last[0], y - last[1]) < CELL / 2) continue;
    last = [x, y];
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++) {
        if (Math.hypot(i, j) * CELL > CLEAR) continue;
        const k = key(x + i * CELL, y + j * CELL);
        if (!map.has(k)) map.set(k, new Set());
        map.get(k).add(stroke);
      }
  }
}

function box(points) {
  let x0 = Infinity,
    x1 = -Infinity,
    y0 = Infinity,
    y1 = -Infinity;
  for (const [x, y] of points) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  return { x0, x1, y0, y1 };
}

// How much a place deserves a flourish, before chance has its say. Beginnings and endings come first
function worth(site, stroke, rows) {
  const top = stroke.row === 0,
    bottom = stroke.row === rows - 1;
  switch (site.kind) {
    case 'exit':
      return stroke.closes ? (bottom ? 1.1 : 0.75) : 0;
    case 'leg':
      return stroke.closes ? 1 : 0.6;
    case 'tail':
      return bottom ? 1 : 0.45;
    case 'rise':
    case 'crown':
      return stroke.opens ? 1 : top ? 0.55 : 0.2;
    case 'lead':
      return stroke.opens ? 1.05 : 0;
    default:
      return 0;
  }
}

// Strokes come from the layout, each with `sites` (where it can be extended), `row`, `opens` and `closes`
// (first or last letter of its line) and `put`, which takes upright coordinates to the sheet.
// Extends some of them in place, and returns what it did
export function flourish(p, strokes, rows, words) {
  if (!(p.flourish > 0)) return [];
  const chance = (i, channel) => wander(i * 3 + p.arrange * 101, 20 + channel);
  const map = new Map();
  for (const s of strokes) occupy(map, s, s.pts);
  const page = box(strokes.flatMap((s) => s.pts));
  const room = { side: p.xh * (0.5 + 1.3 * p.flourish), height: p.xh * (0.7 + 0.6 * p.flourish) };

  const sites = strokes
    .flatMap((s) => s.sites.map((site) => ({ s, site })))
    .map(({ s, site }, i) => ({ s, site, i, worth: worth(site, s, rows) + 0.45 * chance(i, 0) }))
    .filter((place) => place.worth > 0.3)
    .sort((a, b) => b.worth - a.worth);
  const wanted = Math.max(1, Math.round(p.flourish * (1.5 + 0.8 * words)));

  const done = [],
    letters = new Set(),
    used = new Set(); // variety: a second of the same kind counts for less
  for (const { s, site, i } of sites) {
    if (done.length >= wanted) break;
    if (letters.has(s.L)) continue; // one to a letter
    const { kind, keep } = site,
      leadsIn = LEADS_IN.has(kind);
    const kept = leadsIn ? s.upright.slice(keep) : s.upright.slice(0, keep);
    const [P, Q] = leadsIn ? [kept[0], kept[1]] : [kept.at(-1), kept.at(-2)];
    const length = Math.hypot(P[0] - Q[0], P[1] - Q[1]) || 1;
    const sign = leadsIn ? -1 : 1,
      d = [(sign * (P[0] - Q[0])) / length, (sign * (P[1] - Q[1])) / length];

    const own = kept.filter((_, n) => n % 4 === 0).map((q) => s.put(q));
    let best = null;
    const names = [];
    FAMILIES[kind](d, p.xh).forEach((proposal, n) => {
      const pts = trace(proposal, P, leadsIn, s.turn || 0),
        placed = pts.map((q) => s.put(q));
      const start = s.put(P);
      const clear = placed.every(([x, y]) => {
        if (Math.hypot(x - start[0], y - start[1]) < 1.8) return true; // it has to leave somewhere
        for (const other of map.get(key(x, y)) || []) if (other !== s) return false;
        return own.every(([a, b]) => Math.hypot(a - x, b - y) > CLEAR);
      });
      if (!clear) return;
      const b = box(placed);
      const side = Math.max(0, page.x0 - b.x0) + Math.max(0, b.x1 - page.x1);
      const height = Math.max(0, page.y0 - b.y0) + Math.max(0, b.y1 - page.y1);
      if (side > room.side || height > room.height) return;
      if (!names.includes(proposal.name)) names.push(proposal.name);
      const group = proposal.group || proposal.name;
      const score =
        Math.min(proposal.reach, 4 + 14 * p.flourish) / 14 -
        0.04 * side -
        0.07 * height +
        0.35 * chance(i, 1 + n) + // which size
        0.9 * chance(i, 60 + names.indexOf(proposal.name)) - // which kind, so that longer lists don't always win
        (used.has(group) ? 0.45 : 0);
      if (!best || score > best.score) best = { score, pts, placed, proposal };
    });
    if (!best) continue;

    s.upright = leadsIn ? [...best.pts, ...kept] : [...kept, ...best.pts];
    s.pts = s.upright.map((q) => s.put(q));
    if (!leadsIn) s.flick = true;
    occupy(map, s, best.placed);
    letters.add(s.L);
    used.add(best.proposal.group || best.proposal.name);
    // root is the point where it meets the letter
    done.push({
      kind,
      name: best.proposal.name,
      letter: s.L,
      placed: best.placed,
      root: leadsIn ? best.placed.length - 1 : 0,
    });
  }
  return done;
}
