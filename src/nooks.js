// Arrangements that follow the outline of the words, for compose.js. Short lines leave room beside them, and these
// make use of it: sprigs tucked into the gaps, rules that run out from the lines, a briar that sets off from the
// narrowest place and goes round the rest, and plumes. `rows` says how far each line of the words reaches.
import { along, curve, swell } from './strokes.js';

const TURN = 2 * Math.PI;
const step = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

// a line through some points, as smooth as a wrist would make it
const through = (points) => {
  const P = [points[0], ...points, points.at(-1)],
    rest = [];
  for (let i = 1; i < P.length - 2; i++)
    rest.push(
      [0, 1].map((k) => P[i][k] + (P[i + 1][k] - P[i - 1][k]) / 6),
      [0, 1].map((k) => P[i + 1][k] - (P[i + 2][k] - P[i][k]) / 6),
      P[i + 1],
    );
  return curve(points[0], ...rest);
};
// one pull of a flat pen: broad where it goes one way, fine where it goes across it, and drawn out at both ends
const pull = ({ mark }, ink, points, wide, stage, way = 0.35) => {
  const n = points.length - 1;
  mark(
    ink,
    points.map(([x, y], i) => {
      const [a, b] = [points[Math.max(0, i - 2)], points[Math.min(n, i + 2)]],
        turn = Math.atan2(b[1] - a[1], b[0] - a[0]) - way,
        ends = Math.min(1, (9 * i) / n, (9 * (n - i)) / n) ** 0.7;
      return [x, y, 1.5 + (wide - 1.5) * ends * Math.cos(turn) ** 4];
    }),
    stage,
  );
};
const shaped = ({ mark }, ink, a, b, wide, shape, stage) =>
  mark(
    ink,
    step(0, 1, 24).map((t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.max(0.9, wide * shape(t))]),
    stage,
  );
const nail = (t) => 1 - 0.7 * t ** 1.3;
const spindle = (t) => 0.3 + 0.7 * Math.sin(Math.PI * t);
const stageOf = { first: 1, leaf: 3, second: 5, gold: 9 };

// ---- Parts, each starting from (0, 0) and heading off along x

// a leaf in two presses, with a sliver of paper left between them for the rib
const ribbed = ({ pen }, ink, x, y, a, l) => {
  const P = (u, v) => [x + l * (u * Math.cos(a) - v * Math.sin(a)), y + l * (u * Math.sin(a) + v * Math.cos(a))];
  pen(ink, swell(1.6), curve(P(0, 0), P(0.06, 0), P(0.12, 0), P(0.2, 0)), 'turned', stageOf[ink]);
  for (const m of [1, -1])
    pen(
      ink,
      swell(l * 0.2, 0.46),
      curve(P(0.14, 0.012 * m), P(0.3, 0.19 * m), P(0.68, 0.17 * m + 0.02), P(1.16, -0.09)),
      'turned',
      stageOf[ink],
    );
};
const sprig =
  ({ leaves, bend, ink, tip }) =>
  (t, z) => {
    const line = curve([0, 0], [30, -20 * bend], [84, -26 * bend], [142, 34 * bend]),
      at = along(line);
    t.pen(ink, swell(4.6, 0.3), line, 'turned', stageOf[ink]);
    for (let j = 0; j < leaves; j++) {
      const side = j % 2 ? 1 : -1,
        [x, y, a] = at(0.22 + (0.66 * j) / (leaves - 0.4)),
        out = a + side * (0.85 - 0.04 * j),
        l = 9 + 4 * t.vary(j);
      const from = [x + l * Math.cos(out), y + l * Math.sin(out)];
      t.pen(ink, swell(1.8), curve([x, y], [x, y], from, from), 'turned', stageOf[ink]);
      ribbed(t, ink, ...from, out, 44 - 3.5 * j + 5 * t.vary(j + 7));
    }
    const [x, y, a] = at(1);
    if (tip) tip(t, x + 9 * Math.cos(a), y + 9 * Math.sin(a), 15 / z ** 0.5);
    else ribbed(t, ink, x, y, a, 42);
  };
// a spray like a quill coming apart: two long strokes that curl over, and short ones between and behind them
const plume =
  ({ inks: [one, two], long, many }) =>
  (t) => {
    pull(
      t,
      one,
      curve([0, 0], [48, -34], [96, -64], [132, -50], [160, -38], [160, -6], [138, 4]),
      9,
      stageOf[one],
      -0.62,
    );
    t.pen(
      two,
      swell(11, 0.6),
      curve([-3, -8], [-24, -44], [-16, -92 * long], [22, -122 * long]),
      'turned',
      stageOf[two],
    );
    for (let j = 0; j < many; j++) {
      // short ones, fanned between the two
      const f = (j + 1) / (many + 1),
        a = -1.32 + 0.98 * f,
        l = 44 + 16 * Math.sin(Math.PI * f) + 4 * t.vary(j),
        ink = j % 2 ? one : two,
        r = 15 + 6 * f;
      const P = (d, off) => [d * Math.cos(a) - off * Math.sin(a), d * Math.sin(a) + off * Math.cos(a)];
      t.pen(
        ink,
        swell(6, 0.6),
        curve(P(r, 0), P(r + 0.35 * l, 4), P(r + 0.7 * l, 2), P(r + l, -7)),
        'turned',
        stageOf[ink],
      );
    }
    for (let j = 0; j < 3; j++)
      t.pen(
        two,
        swell(4, 0.4),
        curve(
          [24 + 25 * j, -2 - 13 * j],
          [40 + 25 * j, -5 - 11 * j],
          [52 + 25 * j, -6 - 9 * j],
          [62 + 25 * j, 1 - 8 * j],
        ),
        'turned',
        stageOf[two],
      );
  };

// two swashes laid across one another, to stand underneath
const swashes = (t, x, y, z, m, inks) => {
  const P = (list, f) => list.map(([a, b]) => [x + m * f * a * z, y + b * z]);
  pull(
    t,
    inks[1],
    through(P([[-150, 26], [-164, 8], [-128, -10], [-50, -2], [30, 22], [104, 36], [152, 22], [140, 0], [96, 2], [50, 26], [22, 54], [40, 72], [58, 62]], 1)), // prettier-ignore
    8 * z,
    stageOf[inks[1]],
    m > 0 ? 0.32 : -0.32,
  );
  pull(
    t,
    inks[0],
    through(P([[-96, -16], [-20, -14], [58, 6], [128, 14], [172, -6], [150, -22], [92, -8], [20, 22], [-52, 38], [-104, 30], [-96, 12], [-60, 10]], 1)), // prettier-ignore
    8 * z,
    1,
    m > 0 ? 0.2 : -0.2,
  );
};

// ---- Sprigs of leaves, tucked in wherever there is a place for one
export function tucked(c) {
  const { rows, w, lavish, roll, pick, fit } = c,
    most = 2 + Math.round(4 * lavish),
    ends = [];
  // the ends of every line, those with the most room beside them first
  rows.forEach((row, r) => {
    for (const m of [1, -1])
      ends.push({
        row,
        m,
        room: w - m * row[m > 0 ? 'x1' : 'x0'] + (r === 0 ? 60 : 0) + 34 * roll(80 + 2 * r + (m > 0)),
      });
  });
  ends.sort((a, b) => b.room - a.room);
  let n = 0;
  for (const { row, m } of ends) {
    if (n >= most) break;
    const edge = m * row[m > 0 ? 'x1' : 'x0'],
      flower = lavish > 0.45 && roll(100 + n) < 0.32 * lavish + 0.1,
      kind = flower ? pick(c.open, 110 + n) : null,
      design = sprig({
        leaves: 3 + Math.floor(roll(120 + n) * 2.99),
        bend: roll(130 + n) > 0.4 ? -1 : 1,
        ink: 'leaf',
        tip: kind && ((t, x, y, r) => c.heads[kind](t, x, y, r, 0.4)),
      }),
      spots = [];
    for (const out of [18, 30, 44, 60])
      for (const f of [0.95, 0.75, 0.5, 0.25]) spots.push([m * (edge + out), row.top + (row.foot - row.top) * f]);
    if (
      fit('sprig', design, spots, {
        face: m,
        scales: [1.02, 0.92, 0.82, 0.7, 0.58],
        apart: 30,
        angles: [-0.5, -0.8, -0.2, -1.15, 0.1, 0.4].map((a) => a - 0.2 * roll(140 + n)),
        reach: 120,
      })
    )
      n++;
  }
  // a longer one lying underneath, and its answer above when there is only a line or two
  const under = roll(150) > 0.5 ? 1 : -1,
    size = Math.max(0.95, Math.min(1.5, (0.9 * w) / 150));
  const long = (y, way, m, i) =>
    fit(
      'sprig',
      sprig({ leaves: 5, bend: 0.75, ink: 'leaf' }),
      [18, 30, 44, 60, 80, 100].map((d) => [-m * 0.42 * w * roll(i + 160), y + way * d]),
      { face: m, flip: way, scales: [size, 0.85 * size, 0.7 * size], angles: [-0.05, 0.1, -0.2], reach: 400 },
    );
  long(rows.at(-1).foot, 1, under, 0);
  if (rows.length < 3) long(rows[0].top, -1, -under, 1);
}

// ---- Rules that run out from the short lines, each with a thinner one for company and a diamond at the end
export function arrows(c) {
  const { rows, w, h, lavish, roll, pick, tools, head, clearLine, keep, kit, motif, free, sheetPoints } = c,
    t = tools(),
    style = Math.floor(roll(181) * 3), // every rule in a piece ends the same way
    APART = 7; // half the distance between the two rules
  const diamond = (ink, x, y, rx, ry) =>
    t.mark(
      ink,
      step(-1, 1, 24).map((f) => [x + rx * f, y, Math.max(0.8, 2 * ry * (1 - Math.abs(f)) ** 0.85)]),
      stageOf[ink],
    );
  // the end of a rule. Whatever it is, the tip of it is at x
  const point = (x, y, m) => {
    diamond('first', x - 15 * m, y, 15, 7);
    if (style === 1)
      for (const n of [1, -1]) shaped(t, 'second', [x - 30 * m, y + 6 * n], [x - 45 * m, y + 14 * n], 6, spindle, 5);
    if (style === 2) diamond('gold', x - 44 * m, y, 6, 9);
  };
  const reach = style === 2 ? 58 : 28; // how much of the rule the end takes up
  let sides = 0;
  const wide = Math.max(...rows.map((r) => r.x1 - r.x0));
  rows.forEach((row, r) => {
    // the last line of several has the rule underneath it instead
    if (row.x1 - row.x0 > 0.93 * wide || (rows.length > 2 && r === rows.length - 1)) return;
    const over = r < rows.length / 2 ? -1 : 1, // which side the thinner one is on
      y = row.middle; // the pair of them is level with the middle of the letters
    for (const m of [1, -1]) {
      // clear of the letters at that height, and of anything that hangs over above or below it
      const from = Math.max(m * row.at(y, 22)[m > 0 ? 1 : 0] + 32, m * row[m > 0 ? 'x1' : 'x0'] + 20);
      if (w - from < 84 || !clearLine(m * from, m * w, y)) continue;
      sides++;
      const [near, far] = [y - over * APART, y + over * APART];
      shaped(t, 'first', [m * from, near], [m * (w - reach), near], 6.4, nail, 1);
      shaped(t, 'second', [m * from, far], [m * (from + 0.66 * (w - from)), far], 4.6, nail, 5);
      point(m * w, near, m);
    }
  });
  // one under the words, and one over them when there was nowhere else to put any
  const across = (y, way, half, i) => {
    const flower = lavish > 0.4 && roll(185 + i) > 0.25;
    if (flower) {
      head(pick(c.open, 190), 0, y, 22, 0.3);
      for (const m of [1, -1]) {
        shaped(t, 'first', [m * 38, y], [m * (half - reach), y], 6.4, nail, 1);
        shaped(t, 'second', [m * 48, y + 14 * way], [m * (0.68 * half), y + 14 * way], 4.6, nail, 5);
      }
    } else {
      shaped(t, 'first', [reach - half, y], [half - reach, y], 6.6, spindle, 1);
      shaped(t, 'second', [-0.6 * half, y + 14 * way], [0.6 * half, y + 14 * way], 4.6, spindle, 5);
    }
    for (const m of [1, -1]) point(m * half, y, m);
  };
  // as far from the last line as the lines are from each other, and as wide as that line or a little wider
  const last = rows.at(-1),
    gaps = rows.slice(1).map((row, i) => row.y0 - rows[i].y1),
    gap = Math.max(34, Math.min(60, gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : 46)),
    span = Math.max(-last.x0, last.x1),
    half = span > 0.9 * w ? Math.max(120, 0.62 * w) : Math.max(120, Math.min(w, span + 34));
  across(h + gap, 1, half, 0);
  if (!sides || lavish > 0.8) {
    const name = lavish > 0.5 && roll(195) > 0.3 ? pick(kit.crest, 196) : null;
    if (name) {
      const { list } = motif(name, 0, -h - 88, 220, 80 + 40 * lavish);
      if (free(sheetPoints(list))) {
        keep(list, name, [0, -h - 88]);
        if (!sides) {
          keep(t.done(), 'rules', [0, h + 46], 8);
          return;
        }
      }
    } else across(-h - gap, -1, half * 0.8, 1);
  }
  keep(t.done(), 'rules', [0, h + 46], 8);
}

// ---- A briar. It sets off beside the shortest line, goes round the outside of the others and comes back underneath
export function briar(c) {
  const { rows, w, h, lavish, roll, pick, vary, tools, keep, claim, freeOfWords, head, fit } = c;
  // the narrowest place, and whether there is more of the piece above it or below it
  const middle = rows.length > 2 ? rows.slice(1, -1) : rows,
    waist = middle.reduce((a, b) => (b.x1 - b.x0 < a.x1 - a.x0 ? b : a)),
    alone = rows.length < 2 || waist.x1 - waist.x0 > 1.7 * w,
    // `d` is 1 when it runs downwards
    d = alone || rows.indexOf(waist) <= (rows.length - 1) / 2 ? 1 : -1;
  const t = tools(),
    flowers = [];
  for (const m of [1, -1]) {
    const from = alone ? 0.3 * w : m * waist[m > 0 ? 'x1' : 'x0'] + 30,
      y0 = alone ? -h - 46 : (waist.top + 2 * waist.foot) / 3,
      end = d * (h + (alone ? 60 : 4));
    // as close to the words as it will go
    let path = null;
    for (let gap = 40; gap < 260 && !path; gap += 14) {
      const X = w + gap,
        rise = Math.min(46, 0.3 * (X - from)),
        trial = through([
          [from, y0],
          [from + 0.3 * (X - from), y0 - d * rise * 0.85],
          [from + 0.66 * (X - from), y0 - d * rise * 0.7],
          [X - 6, y0 + d * 0.28 * Math.abs(end - y0)],
          [X, y0 + d * 0.56 * Math.abs(end - y0)],
          [X - 34, end - d * 26],
          [X - 84, end + d * 12],
          [X - 122, end - d * 6],
          [X - 112, end - d * 32],
          [X - 88, end - d * 28],
        ]).map(([a, b]) => [m * a, b]);
      if (freeOfWords(trial)) path = trial;
    }
    if (!path) continue;
    const at = along(path);
    let long = 0;
    for (let i = 1; i < path.length; i++) long += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    // broad at the root and thinner as it goes
    t.mark(
      'first',
      step(0, 1, Math.round(long / 5)).map((f) => {
        const [x, y] = at(f);
        return [x, y, Math.max(1.4, 6.4 * Math.min(1, 14 * f + 0.2) * (1 - 0.78 * f))];
      }),
      1,
    );
    const turn = m * d, // which side is outward
      thorn = (f, side, l, wide = 5) => {
        const [x, y, a] = at(f),
          P = (u, v) => [x + u * Math.cos(a) - side * v * Math.sin(a), y + u * Math.sin(a) + side * v * Math.cos(a)];
        const line = curve(P(0, 0), P(0.4 * l, 0.12 * l), P(0.8 * l, 0.4 * l), P(0.9 * l, 0.92 * l));
        if (freeOfWords(line))
          t.pen('second', (u) => wide * (1 - u) ** 0.8 * Math.min(1, 9 * u + 0.3), line, 'turned', 5);
      };
    // bigger ones by the root, like the first shoots, then small ones all the way along
    const big = alone ? 0.7 : 1;
    thorn(0.05, -turn, 40 * big, 8 * big);
    thorn(0.09, turn, 34 * big, 7 * big);
    thorn(0.15, -turn, 46 * big, 8 * big);
    const n = Math.round((long / 62) * (0.7 + 0.6 * lavish));
    for (let j = 0; j < n; j++) thorn(0.2 + (0.58 * j) / n, j % 2 ? turn : -turn, 19 + 4 * vary(j + 3 * m), 4.6);
    // tendrils, which cross it and each other
    const tendril = (f, side, l, ink, lean) => {
      let [x, y, a] = at(f);
      a += side * lean;
      for (const z of [1, 0.82, 0.66, 0.5]) {
        const line = [[x, y]];
        let [u, v] = [x, y];
        for (let i = 0; i < 90; i++) {
          const g = (i + 0.5) / 90,
            b = a + side * TURN * (-0.16 * g + 1.05 * g ** 2.6);
          u += ((l * z) / 90) * Math.cos(b);
          v += ((l * z) / 90) * Math.sin(b);
          line.push([u, v]);
        }
        if (!freeOfWords(line)) continue;
        t.pen(ink, (g) => 4.2 * (1 - 0.4 * g), line, null, stageOf[ink]);
        // with a thorn or two of its own
        for (const g of [0.34, 0.6]) {
          const [p, q, b] = along(line)(g),
            e = b - side * 0.7;
          t.pen(ink, swell(3, 0.3), curve([p, q], [p + 5 * Math.cos(b), q + 5 * Math.sin(b)], [p + 12 * Math.cos(e), q + 12 * Math.sin(e)], [p + 17 * Math.cos(e - side * 0.4), q + 17 * Math.sin(e - side * 0.4)]), 'turned', stageOf[ink]); // prettier-ignore
        }
        return;
      }
    };
    tendril(0.17, -turn, 230, 'gold', 0.5);
    // this one leaves on the inside and comes back across the stem
    tendril(0.2, turn, 250, 'first', -0.5);
    if (lavish > 0.3) tendril(0.36, -turn, 150, 'gold', 0.55);
    if (lavish > 0.5) tendril(0.62, turn, 150, 'gold', 0.7);
    if (lavish > 0.7) tendril(0.72, -turn, 130, 'gold', 0.6);
    if (lavish > 0.55) for (const f of lavish > 0.8 ? [0.46, 1] : [1]) flowers.push(at(f));
  }
  if (alone && lavish > 0.4) head(pick(c.open, 201), 0, -h - 62, 22, 0.3);
  const list = t.done();
  keep(list, 'briar', [w, 0], 8);
  for (const [i, [x, y]] of flowers.entries()) {
    claim([[x, y]], 6);
    head(pick(c.open, 200), x, y, 17, i);
  }
  // the last of it lies on the other side of the words, by itself
  const s = roll(205) > 0.5 ? 1 : -1;
  fit(
    'briar',
    (u) => {
      const line = through([[0, 26], [-14, 14], [4, 0], [50, 0], [120, 22], [190, 36], [250, 22], [280, -6]]); // prettier-ignore
      pull(u, 'first', line, 7.5, 1, 0.25);
      const on = along(line);
      for (const [f, side] of [
        [0.3, 1],
        [0.48, -1],
        [0.62, 1],
        [0.74, -1],
        [0.86, 1],
      ]) {
        // prettier-ignore
        const [x, y, a] = on(f),
          b = a + side * 0.75;
        u.pen('second', swell(4.4, 0.25), curve([x, y], [x + 8 * Math.cos(a), y + 8 * Math.sin(a)], [x + 18 * Math.cos(b), y + 18 * Math.sin(b)], [x + 24 * Math.cos(b + side * 0.4), y + 24 * Math.sin(b + side * 0.4)]), 'turned', 5); // prettier-ignore
      }
      u.pen(
        'gold',
        swell(4),
        curve([60, -10], [96, 14], [116, 34], [118, 62], [118, 74], [106, 74], [106, 64]),
        null,
        9,
      );
      u.pen('gold', swell(4), curve([84, 40], [110, 30], [140, 12], [152, -14]), null, 9);
    },
    [30, 44, 60, 78, 98, 120].map((g) => [-s * 0.36 * w, (alone ? 1 : d) * (h + g)]),
    { face: s, flip: alone ? 1 : d, scales: [1.1, 0.9, 0.72], angles: [0, 0.1, -0.1], reach: 500 },
  );
}

// ---- Plumes at the corners, and a pair of crossed swashes to stand on
export function plumes(c) {
  const { rows, w, h, lavish, roll, fit, tools, keep, pick, head } = c,
    [top, foot] = [rows[0], rows.at(-1)],
    many = 2 + Math.round(3 * lavish),
    set = roll(210) > 0.5 ? ['first', 'second'] : ['second', 'first'],
    low = lavish < 0.25 ? [] : [[foot, 1]];
  // the two sides don't match exactly, any more than two hands would
  for (const [i, [row, way]] of [[top, -1], ...low].entries())
    for (const m of [-1, 1]) {
      const edge = m * row[m > 0 ? 'x1' : 'x0'],
        spots = [];
      for (const out of [20, 34, 50, 68, 90])
        for (const f of way < 0 ? [0.62, 0.4, 0.2, 0] : [0.42, 0.62, 0.82, 1])
          spots.push([m * (edge + out), row.top + (row.foot - row.top) * f]);
      const design = plume({ inks: i ? [...set].reverse() : set, long: m > 0 ? 0.92 : 1.06, many });
      fit('plume', design, spots, {
        face: m,
        flip: -way,
        scales: [1.25, 1.1, 0.95, 0.8, 0.66],
        angles: [0, 0.25, -0.2, 0.45, -0.4],
        reach: 190,
      });
    }
  // lines in between have smaller ones of their own
  if (lavish > 0.6)
    for (const row of rows.slice(1, -1))
      for (const m of [-1, 1]) {
        const edge = m * row[m > 0 ? 'x1' : 'x0'];
        fit(
          'plume',
          plume({ inks: ['gold', 'second'], long: 0.9, many: 2 }),
          [20, 34, 50].flatMap((out) => [0.4, 0.6].map((f) => [m * (edge + out), row.top + (row.foot - row.top) * f])),
          { face: m, scales: [0.75, 0.62, 0.5], angles: [0.3, 0.55, 0], reach: 130 },
        );
      }
  const z = Math.max(0.85, Math.min(1.35, w / 230)),
    t = tools(),
    m = roll(215) > 0.5 ? 1 : -1,
    y = h + 34 + 24 * z;
  swashes(t, 0, y, z, m, ['first', 'second']);
  if (lavish > 0.5)
    for (const [j, u] of [-14, 8, 30].entries()) t.dot('gold', m * u * z, y - (15 - 3 * j) * z - 12, 3 - 0.3 * j, 9);
  keep(t.done(), 'swash', [0, y], 8);
  if (rows.length < 2 && lavish > 0.7) head(pick(c.open, 220), 0, -h - 52, 22, 0.3);
}
