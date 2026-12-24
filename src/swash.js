// Flourishes for script. They are built from ovals, and unlike italic's they may cross other strokes,
// as long as a hairline does the crossing and does it at a good angle.
import { wander } from './geometry.js';
import { smooth } from './script.js';

const CLEAR = 0.75; // how near a parallel stroke may come
const WEIGHT = 0.42; // flourishes are pressed lightly

// Shapes are lists of points relative to where the flourish meets the letter, in x-heights.
// Those that lead into a letter end there; the others start there
const SHAPES = {
  // two ovals, one inside the other, before the first stroke of an M
  M: {
    into: true,
    list: [
      {
        name: 'ovals',
        points: [
          [-0.72, 0.62],
          [-1.05, 0.72],
          [-1.5, 0.4],
          [-1.42, -0.12],
          [-0.86, -0.12],
          [-0.34, 0.5],
          [-0.42, 1.12],
          [-0.86, 1.16],
          [-1.14, 0.6],
          [-0.98, 0.02],
          [-0.6, -0.22],
          [0, 0],
        ],
      },
      {
        name: 'loop',
        points: [
          [-0.98, 0.3],
          [-0.7, 0.86],
          [-0.98, 1.16],
          [-1.36, 0.8],
          [-1.3, 0.1],
          [-0.78, -0.22],
          [0, 0],
        ],
      },
    ],
  },
  // over the head of a C and back round into it
  C: {
    into: true,
    list: [
      {
        name: 'crest',
        points: [
          [-1.2, -1.02],
          [-1.62, -0.86],
          [-1.72, -0.42],
          [-1.2, -0.22],
          [-0.4, -0.42],
          [0.16, -0.46],
          [0.36, -0.2],
          [0.2, -0.02],
          [0, 0],
        ],
        arrive: [-1, -0.05],
      },
      {
        name: 'curl',
        points: [
          [0.12, -0.74],
          [0.5, -0.8],
          [0.74, -0.42],
          [0.5, -0.04],
          [0, 0],
        ],
        arrive: [-1, 0],
      },
    ],
  },
  // the last hairline of a word
  end: {
    list: [
      {
        name: 'crown',
        points: [
          [0, 0],
          [0.75, 0.42],
          [1.2, 1.2],
          [0.95, 1.95],
          [0.1, 2.2],
          [-0.85, 2.02],
          [-1.3, 2.26],
          [-0.9, 2.62],
          [-0.15, 2.46],
          [0.05, 2.02],
        ],
      },
      {
        name: 'curl',
        points: [
          [0, 0],
          [0.62, 0.36],
          [0.95, 0.98],
          [0.66, 1.52],
          [0.14, 1.36],
          [0.22, 0.98],
          [0.5, 1.02],
        ],
      },
      {
        name: 'volute',
        points: [
          [0, 0],
          [0.7, 0.3],
          [1.08, 1],
          [0.82, 1.68],
          [0.22, 1.86],
          [-0.3, 1.5],
          [-0.2, 1.02],
          [0.2, 1],
          [0.32, 1.32],
        ],
      },
      {
        name: 'eight',
        points: [
          [0, 0],
          [0.62, 0.1],
          [0.72, -0.42],
          [0.1, -0.78],
          [-1.1, -0.74],
          [-2.1, -1.06],
          [-2.5, -0.84],
          [-2.1, -0.62],
          [-1.1, -0.94],
          [0.1, -1.12],
          [0.7, -0.96],
        ],
      },
    ],
  },
  // the last leg of an m, on down through the line and back beneath the word
  leg: {
    pressed: 0.12, // how much of it carries on at the weight of the letter
    list: [
      {
        name: 'sweep',
        points: [
          [0, 0],
          [0, -0.52],
          [0.4, -1.08],
          [0.92, -0.92],
          [0.62, -0.6],
          [-0.4, -0.76],
          [-1.5, -1.18],
          [-2.3, -1.4],
          [-2.64, -1.2],
          [-2.2, -1.02],
          [-1.2, -1.14],
          [-0.2, -1.42],
        ],
      },
    ],
  },
  // the bar of a t, drawn right across the word
  bar: {
    whole: true,
    list: [
      {
        name: 'wave',
        points: [
          [-1.42, 0.02],
          [-1.3, 0.24],
          [-0.8, 0.26],
          [0, 0.05],
          [0.8, -0.06],
          [1.3, 0.16],
          [1.2, 0.34],
        ],
      },
      {
        name: 'dash',
        points: [
          [-0.62, -0.02],
          [-0.2, 0.09],
          [0.24, -0.03],
          [0.66, 0.1],
        ],
      },
    ],
  },
};

// how a proposal sits with what is already on the page: null if it can't stay, or the number of clean crossings
function crossings(placed, stroke, others, root) {
  let count = 0,
    inside = null;
  for (let i = 1; i < placed.length - 1; i += 2) {
    const [x, y] = placed[i];
    if (Math.hypot(x - root[0], y - root[1]) < 1.6) continue;
    const dx = placed[i + 1][0] - placed[i - 1][0],
      dy = placed[i + 1][1] - placed[i - 1][1],
      l = Math.hypot(dx, dy) || 1;
    const tip = i < 4 || i > placed.length - 5;
    let touching = null;
    for (const o of others.near(x, y)) {
      const ax = o.x - x,
        ay = o.y - y,
        d = Math.hypot(ax, ay);
      if (d > CLEAR + 0.4 || (o.stroke === stroke && Math.hypot(o.x - root[0], o.y - root[1]) < 1.6)) continue;
      const angle = Math.asin(Math.min(1, Math.abs((dx * o.dy - dy * o.dx) / l)));
      if (o.stroke.dot && d < CLEAR + 0.2) return null;
      if (tip && d < CLEAR + 0.2) return null; // stopping just short of another stroke looks like a miss
      if (angle > 0.6) {
        if (d < 0.35) touching = o.stroke;
      } else if (d < CLEAR) return null; // running alongside, which reads as a mistake
    }
    if (touching && touching !== inside) count++;
    inside = touching;
  }
  return count;
}

// points sorted into squares, so only the ones nearby need looking at
const SQUARE = CLEAR + 0.4;
function sorted(points) {
  const squares = new Map(),
    key = (i, j) => i * 4096 + j;
  for (const o of points) {
    const k = key(Math.floor(o.x / SQUARE), Math.floor(o.y / SQUARE));
    squares.has(k) ? squares.get(k).push(o) : squares.set(k, [o]);
  }
  return {
    near(x, y) {
      const out = [],
        a = Math.floor(x / SQUARE),
        b = Math.floor(y / SQUARE);
      for (let i = a - 1; i <= a + 1; i++)
        for (let j = b - 1; j <= b + 1; j++) {
          const found = squares.get(key(i, j));
          if (found) for (const o of found) out.push(o);
        }
      return out;
    },
  };
}

const samples = (stroke) => {
  const out = [];
  let last = null;
  stroke.pts.forEach(([x, y], i, all) => {
    if (last && Math.hypot(x - last[0], y - last[1]) < 0.3) return;
    last = [x, y];
    const [a, b] = [all[Math.max(0, i - 1)], all[Math.min(all.length - 1, i + 1)]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    out.push({ x, y, dx: (b[0] - a[0]) / l, dy: (b[1] - a[1]) / l, stroke });
  });
  return out;
};

// Every way of drawing one flourish that sits well with the letters, best first
function proposals(p, { s, site }, i, ink) {
  const X = p.xh,
    family = SHAPES[site.kind],
    chance = (n) => wander(i * 3 + p.arrange * 101, 40 + n);
  const root = family.whole
    ? s.upright[Math.floor(s.upright.length / 2)]
    : s.upright[Math.min(site.keep, s.upright.length - 1)];
  const kept = family.whole ? [] : family.into ? s.upright.slice(site.keep) : s.upright.slice(0, site.keep);
  const start = family.whole || family.into ? root : kept.at(-1);
  // points this flourish would replace don't count as being in its way
  const gone = family.whole ? s.pts : family.into ? s.pts.slice(0, site.keep) : s.pts.slice(site.keep);
  const others = sorted(
    ink.filter((o) => o.stroke !== s || !gone.some(([x, y]) => Math.hypot(x - o.x, y - o.y) < 0.2)),
  );
  const at = family.whole ? [1e9, 1e9] : s.put(start);
  return family.list.flatMap((shape, n) => {
    const fits = [];
    for (const sx of [0.8, 1, 1.25])
      for (const sy of [0.85, 1, 1.15]) {
        const lift = family.whole ? (sy - 1) * 1.1 : 0; // a bar can sit higher or lower on its stem
        const points = shape.points.map(([x, y]) => [start[0] + x * X * sx, start[1] + (y * sy + lift) * X]);
        let leave, arrive;
        if (family.into) arrive = shape.arrive || [kept[1][0] - kept[0][0], kept[1][1] - kept[0][1]];
        else if (!family.whole) leave = [start[0] - kept.at(-3)[0], start[1] - kept.at(-3)[1]];
        const curve = [points[0], ...smooth(points, leave, arrive)];
        const pts = curve.map(([x, y], j) => {
          const away = family.into ? 1 - j / curve.length : j / curve.length;
          // an ordinary flourish is pressed lightly throughout; one that carries on a stem eases off
          const press = WEIGHT + (1 - WEIGHT) * Math.min(1, Math.max(0, 2 - away / (family.pressed || 1e-9)));
          return [x, y, 0, family.whole ? 0.3 : Math.min(1, away * 3), family.whole ? 0.12 : press];
        });
        const placed = pts.map((q) => s.put(q));
        const crossed = crossings(placed, s, others, at);
        if (crossed === null || crossed > 5) continue;
        const size = shape.points.length / 10 + 0.4 * (sx + sy);
        fits.push({
          s,
          site,
          family,
          shape,
          pts,
          placed,
          ink: samples({ pts: placed }),
          score:
            size * (0.4 + p.flourish) +
            0.8 * chance(n) +
            0.12 * chance(10 + sx * 7 + sy * 3) -
            0.15 * Math.max(0, crossed - 1),
        });
      }
    return fits.sort((a, b) => b.score - a.score).slice(0, 3);
  });
}

// How well a set of flourishes suits the piece as a whole. Lower is better
function faults(set, box, X) {
  let { left, right } = box,
    repeats = 0;
  const seen = {};
  for (const f of set) {
    repeats += seen[f.shape.name] || 0;
    seen[f.shape.name] = (seen[f.shape.name] || 0) + 1;
    for (const { x } of f.ink) {
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
  }
  // the writing should stay in the middle, with as much going on to its left as to its right
  const lopsided = Math.abs(box.left - left - (right - box.right)) / X;
  return 1.3 * repeats + 0.55 * lopsided;
}

export function swash(p, strokes, rows = 1) {
  if (!(p.flourish > 0)) return [];
  const X = p.xh,
    ink = strokes.flatMap(samples);
  const sites = strokes
    .flatMap((s) => s.sites.map((site) => ({ s, site })))
    .filter(({ s, site }) => site.kind !== 'end' || site.letter === s.lineEnd)
    .filter(({ s, site }) => site.kind !== 'leg' || s.row === rows - 1); // only the last line has room beneath it
  const box = {
    left: ink.reduce((a, o) => Math.min(a, o.x), 1e9),
    right: ink.reduce((a, o) => Math.max(a, o.x), -1e9),
  };
  const agree = (a, b) =>
    (a.pals ??= new Map()).get(b) ??
    (a.pals.set(b, crossings(a.placed, null, (b.squares ??= sorted(b.ink)), [1e9, 1e9]) !== null), a.pals.get(b));
  // choose them all together: keep the most promising part-finished sets, and add one place at a time
  let sets = [{ all: [], score: 0, worth: 0 }];
  sites.forEach((place, i) => {
    const options = proposals(p, place, i, ink);
    sets = sets
      .flatMap((set) => [
        set,
        ...options
          .filter((f) => set.all.every((o) => agree(o, f)))
          .map((f) => {
            const all = [...set.all, f],
              score = set.score + f.score;
            return { all, score, worth: score - faults(all, box, X) };
          }),
      ])
      .sort((a, b) => b.worth - a.worth)
      .slice(0, 60);
  });
  for (const { s, site, family, pts } of sets[0].all) {
    const keep = site.keep;
    if (family.whole) s.upright = pts;
    else if (family.into) {
      s.upright = [...pts, ...s.upright.slice(keep + 1)];
      // points added at the front move every other place along
      for (const other of s.sites) if (other !== site) other.keep += pts.length - 1 - keep;
    } else s.upright = [...s.upright.slice(0, keep), ...pts.slice(1)];
    s.pts = s.upright.map((q) => s.put(q));
  }
  return sets[0].all.map(({ s, site, shape, placed }) => ({ kind: site.kind, name: shape.name, letter: s.L, placed }));
}
