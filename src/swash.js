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
    let touching = null;
    for (const o of others) {
      const ax = o.x - x,
        ay = o.y - y,
        d = Math.hypot(ax, ay);
      if (d > CLEAR + 0.4 || (o.stroke === stroke && Math.hypot(o.x - root[0], o.y - root[1]) < 1.6)) continue;
      const angle = Math.asin(Math.min(1, Math.abs((dx * o.dy - dy * o.dx) / l)));
      if (o.stroke.dot && d < CLEAR + 0.2) return null;
      if (angle > 0.6) {
        if (d < 0.35) touching = o.stroke;
      } else if (d < CLEAR) return null; // running alongside, which reads as a mistake
    }
    if (touching && touching !== inside) count++;
    inside = touching;
  }
  return count;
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

export function swash(p, strokes) {
  if (!(p.flourish > 0)) return [];
  const X = p.xh,
    done = [];
  const chance = (i, n) => wander(i * 3 + p.arrange * 101, 40 + n);
  let ink = strokes.flatMap(samples);
  // the ends of lines first, then the bars of t's
  const order = { M: 0, C: 0, end: 1, bar: 2 };
  const sites = strokes
    .flatMap((s) => s.sites.map((site) => ({ s, site })))
    .filter(({ s, site }) => site.kind !== 'end' || site.letter === s.lineEnd)
    .sort((a, b) => order[a.site.kind] - order[b.site.kind]);

  sites.forEach(({ s, site }, i) => {
    const family = SHAPES[site.kind],
      root = family.whole
        ? s.upright[Math.floor(s.upright.length / 2)]
        : s.upright[Math.min(site.keep, s.upright.length - 1)];
    const kept = family.whole ? [] : family.into ? s.upright.slice(site.keep) : s.upright.slice(0, site.keep);
    const start = family.whole || family.into ? root : kept.at(-1);
    const others = family.whole ? ink.filter((o) => o.stroke !== s) : ink.filter((o) => o.stroke !== s || !replaced(o));
    // points this flourish would replace don't count as being in its way
    function replaced(o) {
      const gone = family.into ? s.pts.slice(0, site.keep) : s.pts.slice(site.keep);
      return gone.some(([x, y]) => Math.hypot(x - o.x, y - o.y) < 0.2);
    }
    let best = null;
    family.list.forEach((shape, n) => {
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
            return [x, y, 0, family.whole ? 0.3 : Math.min(1, away * 3), family.whole ? 0.12 : WEIGHT];
          });
          const placed = pts.map((q) => s.put(q));
          const crossed = crossings(placed, s, others, family.whole ? [1e9, 1e9] : s.put(start));
          if (crossed === null || crossed > 5) continue;
          const size = shape.points.length / 10 + 0.4 * (sx + sy);
          const score = size * (0.4 + p.flourish) + 0.8 * chance(i, n) + 0.12 * chance(i, 10 + sx * 7 + sy * 3);
          if (!best || score > best.score) best = { score, pts, placed, shape };
        }
    });
    if (!best) return;
    // points added at the front move every other place along
    if (family.into) for (const other of s.sites) if (other !== site) other.keep += best.pts.length - 1 - site.keep;
    s.upright = family.whole
      ? best.pts
      : family.into
        ? [...best.pts, ...kept.slice(1)]
        : [...kept, ...best.pts.slice(1)];
    s.pts = s.upright.map((q) => s.put(q));
    ink = [...ink.filter((o) => o.stroke !== s), ...samples(s)];
    done.push({ kind: site.kind, name: best.shape.name, letter: s.L, placed: best.placed });
  });
  return done;
}
