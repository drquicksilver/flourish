// The engraver's vocabulary: lines turned on a rose engine, as on banknotes, and the small repeated marks of trade cards
// and certificates. Distances are in x-heights, and every stroke is { ink, pts: [x, y, width] }.
const TURN = 2 * Math.PI,
  HAIR = 0.017;

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const ease = (t) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};

// ---- Engine turning

// Two families of waves run along a path and cross, each of several lines a little out of step, so that they gather and
// spread like a twisted ribbon. `at(s, d)` gives the place so far along the middle of the band and so far to one side
export function turnedBand({ at, long }, wide, closed, kind = 'twist') {
  const n = Math.max(2, Math.round(long / { twist: 0.95, sheaf: 1.7, chain: 0.72 }[kind])),
    steps = Math.ceil(long / 0.03),
    out = [];
  const wave = (ink, d, w) =>
    out.push({
      ink,
      swift: true,
      pts: Array.from({ length: steps + 1 }, (_, i) => {
        const f = i / steps,
          s = f * long,
          pinch = closed ? 1 : ease(s / 0.5) * ease((long - s) / 0.5); // an open one is gathered to a point at each end
        return [...at(s, pinch * d(TURN * n * f)).slice(0, 2), w];
      }),
    });
  if (kind === 'sheaf') {
    // long slow waves, each line a little lower than the last, with a quick one threading them
    for (const [ink, m] of [
      ['first', 1],
      ['second', -1],
    ])
      // prettier-ignore
      for (let k = 0; k < 5; k++) wave(ink, (a) => m * wide * (0.42 - 0.17 * k) * Math.sin(a), HAIR);
    wave('gold', (a) => wide * 0.2 * Math.sin(3 * a), 0.02);
  } else if (kind === 'chain') {
    // three inks a third of a wave apart, so that no two are ever together
    ['first', 'second', 'third'].forEach((ink, i) => {
      for (let k = 0; k < 3; k++) wave(ink, (a) => wide * 0.38 * Math.sin(a + (TURN * i) / 3 + 0.3 * (k - 1)), HAIR);
    });
  } else {
    for (const [ink, m] of [
      ['first', 1],
      ['second', -1],
    ])
      // prettier-ignore
      for (let k = 0; k < 4; k++)
      wave(ink, (a) => m * wide * (0.4 - 0.055 * k) * Math.sin(a + 0.36 * (k - 1.5)), HAIR);
    wave('gold', (a) => wide * 0.12 * Math.sin(2 * a), 0.024);
  }
  return out;
}

// how a border of engine turning or of scallops may be done, and a medallion
export const TWISTS = ['twist', 'sheaf', 'chain'],
  EDGES = ['fan', 'wide', 'pearls'],
  ROSETTES = ['lattice', 'petals', 'star'];

// One unbroken line that waves in and out as it goes round and round, and closes only after `turns` times round. With
// `waves` to all the turns together, it makes a lattice with that many points
export function lathe(ink, x, y, inner, outer, waves, turns, { w = HAIR, stretch = 1, lean = 0 } = {}) {
  while (gcd(waves, turns) > 1) waves++;
  const middle = (inner + outer) / 2,
    amp = (outer - inner) / 2,
    n = Math.max(waves * 26, turns * 90);
  return {
    ink,
    swift: true,
    pts: Array.from({ length: n + 1 }, (_, i) => {
      const a = (TURN * turns * i) / n,
        r = middle + amp * Math.sin((waves / turns) * a + lean);
      return [x + stretch * r * Math.sin(a), y + r * Math.cos(a), w];
    }),
  };
}
const circle = (ink, x, y, r, w, stretch = 1) => ({
  ink,
  pts: Array.from({ length: 73 }, (_, i) => [
    x + stretch * r * Math.sin((TURN * i) / 72),
    y + r * Math.cos((TURN * i) / 72),
    w,
  ]),
});

// A medallion: rings of lathe work, one inside another, with a plain circle between them
export function rosette(x, y, R, { roll, lavish }, stretch = 1, kind = 'lattice') {
  const more = { stretch },
    a = 6 + Math.round(3 * roll(41) + 2 * lavish), // waves in one turn
    out = [];
  out.push(
    circle('gold', x, y, R, 0.032, stretch),
    circle('gold', x, y, 0.62 * R, 0.024, stretch),
    circle('gold', x, y, 0.28 * R, 0.024, stretch),
  );
  if (lavish > 0.35) out.push(lathe('first', x, y, 1.05 * R, 1.17 * R, a * 9, 1, more), lathe('first', x, y, 1.05 * R, 1.17 * R, a * 9, 1, { ...more, lean: Math.PI })); // prettier-ignore
  if (kind === 'petals') {
    // few waves and deep, so that they make petals, one ring of them inside another
    for (let k = 0; k < 3; k++)
      for (const lean of [0, Math.PI])
        out.push(lathe('first', x, y, (0.66 + 0.055 * k) * R, (0.965 - 0.035 * k) * R, a + 8, 1, { ...more, lean: lean + k / 3 })); // prettier-ignore
    out.push(lathe('second', x, y, 0.3 * R, 0.6 * R, (a - 2) * 3 + 1, 3, more));
    out.push(lathe('second', x, y, 0.38 * R, 0.52 * R, (a + 2) * 3 + 1, 3, more));
    out.push(lathe('first', x, y, 0.03 * R, 0.25 * R, 7, 2, more));
  } else if (kind === 'star') {
    // lines that swing right across the ring, and leave a star in the middle
    out.push(lathe('first', x, y, 0.3 * R, 0.965 * R, a * 5 + 2, 5 + 2 * Math.round(roll(42)), more));
    for (const lean of [0, Math.PI]) out.push(lathe('second', x, y, 0.65 * R, 0.965 * R, a * 4, 1, { ...more, lean }));
    out.push(lathe('second', x, y, 0.06 * R, 0.25 * R, 9, 2, more));
  } else {
    out.push(lathe('first', x, y, 0.66 * R, 0.965 * R, a * 7 + 2, 7, more));
    out.push(lathe('second', x, y, 0.31 * R, 0.59 * R, (a - 2) * 5 + 2, 5, more));
    out.push(lathe('first', x, y, 0.05 * R, 0.25 * R, 8, 3, more));
  }
  return out;
}

// ---- Scallops, pearls and hatching

// A row of scallops hung from a pair of rules, each shaded by three strokes of the graver, with a pearl where two meet.
// `runs` are { at, long, from, to, loop }: a stretch of the path, and what to leave at each end
export function scallops(list, wide, kind = 'fan') {
  const out = [],
    top = 0.075,
    deep = wide - top - 0.05;
  for (const { at, long, from, to, loop } of list) {
    const room = long - from - to,
      n = Math.max(1, Math.round(room / { fan: 0.44, wide: 0.66, pearls: 0.5 }[kind])),
      each = room / n,
      hung = (depth, ink, w) => {
        const pts = [];
        for (let i = 0; i < n; i++)
          for (let j = i ? 1 : 0; j <= 14; j++) {
            const u = j / 14,
              inset = ((1 - depth) * each) / 2;
            if (depth < 1 && (j === 0 || j === 14) && i) continue;
            const [x, y] = at(from + i * each + inset + u * (each - 2 * inset), top + depth * deep * Math.sin(Math.PI * u) ** 0.7); // prettier-ignore
            pts.push([x, y, w]);
          }
        out.push({ ink, pts });
      };
    if (room < 0.3) continue;
    hung(1, 'first', 0.03);
    if (kind === 'pearls') hung(0.8, 'first', 0.014);
    for (let i = 0; i < n; i++) {
      const c = from + (i + 0.5) * each;
      if (kind === 'pearls') {
        // a pearl hung in each, with a smaller one under it
        const [x, y] = at(c, top + 0.42 * deep),
          [u, v] = at(c, top + 0.78 * deep);
        out.push(pearl('second', x, y, 0.058), pearl('gold', u, v, 0.022));
        continue;
      }
      const rays =
        kind === 'wide'
          ? [[-0.36, 0.5], [-0.19, 0.7], [0, 0.82], [0.19, 0.7], [0.36, 0.5]] // prettier-ignore
          : [[-0.27, 0.6], [0, 0.8], [0.27, 0.6]]; // prettier-ignore
      for (const [side, far] of rays)
        // prettier-ignore
        out.push({
          ink: side ? 'first' : 'second',
          pts: Array.from({ length: 9 }, (_, j) => {
            const u = j / 8;
            const [x, y] = at(c + side * each * u, top + 0.02 + deep * far * u);
            return [x, y, 0.012 + (side ? 0.036 : 0.075) * Math.sin(Math.PI * Math.min(1, 0.15 + u * 0.85))];
          }),
        });
    }
    for (let i = loop ? 0 : 1; i < n; i++) {
      const [x, y] = at(from + i * each, top + 0.13);
      out.push(pearl('gold', x, y, 0.045));
    }
  }
  return out;
}
export const pearl = (ink, x, y, r) => ({
  ink,
  pts: Array.from({ length: 13 }, (_, i) => {
    const u = (i / 6 - 1) * 0.98;
    return [x + r * u, y, 2 * r * Math.sqrt(1 - u * u)];
  }),
});

// a line that swells in the middle, with a small one either side of it: the rule that printers called an English dash
export function swelled(ink, x, y, long, w) {
  const part = (a, b, full) => ({
    ink,
    pts: Array.from({ length: 25 }, (_, i) => {
      const u = i / 24;
      return [a + (b - a) * u, y, 0.016 + full * Math.sin(Math.PI * u) ** 2.2];
    }),
  });
  return [part(x - long, x + long, w)];
}

// The shadow a raised plate throws: short slanting strokes outside its right and lower edges, long where the edge faces
// away from the light. `edge` is a closed path that goes anticlockwise
export function shadow(edge, gap, deep) {
  const out = [];
  let far = 0;
  for (let i = 1; i < edge.length; i++) {
    const [a, b] = [edge[i - 1], edge[i]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1e-9) continue;
    const [nx, ny] = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], // outwards
      away = (nx - ny) * Math.SQRT1_2; // how squarely it faces down and to the right
    for (; far < l; far += gap) {
      const reach = deep * ease((away - 0.25) / 0.6);
      if (reach < 0.03) continue;
      const [x, y] = [0, 1].map((k) => a[k] + ((b[k] - a[k]) * far) / l);
      const [x0, y0] = [x + nx * 0.05, y + ny * 0.05];
      out.push({
        ink: 'first',
        pts: [0, 0.5, 1].map((u) => [x0 + reach * u, y0 - reach * u, 0.034 * (1 - 0.75 * u)]),
      });
    }
    far -= l;
  }
  return out;
}

// a scallop shell standing on (0, 0): ribs that swell outwards, a scalloped lip, and shading between the ribs
export function shell({ add, lavish }, R) {
  const n = 7 + 2 * Math.round(lavish),
    spread = 1.12,
    lip = [];
  const at = (r, a) => [r * Math.sin(a), 0.1 * R + r * 0.92 * Math.cos(a)];
  for (let i = 0; i < n; i++) {
    const a = spread * ((2 * (i + 0.5)) / n - 1),
      half = spread / n,
      reach = R * (0.98 - 0.13 * (a / spread) ** 2);
    for (let j = 0; j <= 10; j++) {
      const u = j / 10;
      lip.push(at(reach * (0.9 + 0.09 * Math.sin(Math.PI * u)), a - half + 2 * half * u));
    }
    add({
      ink: i % 2 === ((n - 1) / 2) % 2 ? 'second' : 'first',
      pts: Array.from({ length: 21 }, (_, j) => {
        const u = j / 20,
          r = (0.2 + 0.64 * u) * R;
        return [...at(r, a), Math.max(0.014, 1.15 * half * r * (u > 0.85 ? Math.sqrt(1 - ((u - 0.85) / 0.17) ** 2) : 0.3 + 0.7 * u))]; // prettier-ignore
      }),
    });
  }
  add({ ink: 'gold', pts: lip.map((q) => [...q, 0.034]) });
  for (const m of [-1, 1]) {
    const [x, y] = at(0.88 * R, m * spread);
    add({ ink: 'gold', pts: Array.from({ length: 13 }, (_, i) => [x * (1 - i / 12) + m * 0.1 * R * (i / 12), y * (1 - i / 12) ** 1.3 + 0.05 * R, 0.034]) }); // prettier-ignore
    // the hinge ends in a small scroll on each side
    add({
      ink: 'gold',
      pts: Array.from({ length: 31 }, (_, i) => {
        const u = i / 30,
          t = TURN * 1.15 * u,
          r = 0.15 * R * (1 - 0.72 * u);
        return [m * (0.1 * R + 0.15 * R + 0.02 - r * Math.cos(t)), 0.13 * R - r * Math.sin(t), 0.02 + 0.03 * (1 - u)];
      }),
    });
  }
  add(pearl('gold', 0, 0.11 * R, 0.07 * R));
}
