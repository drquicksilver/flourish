// Offhand hearts and shells, for offhand.js.
// Each drawing is laid out around a box for the words, on a page measured in pixels with y downwards.
// `pen` draws a stroke, and `go` carries on from where the last letter leaves off
import { along, always, curve, mix, swell } from './strokes.js';

export function heart({ pen, dot, go, vary }) {
  // one line from the last letter: a loop, round the heart, and a loop to match on the other side
  pen('first', always(8), [
    ...go([826, 352], [700, 352]),
    ...curve(
      [700, 352],
      [600, 352],
      [584, 288],
      [636, 288],
      [694, 288],
      [676, 404],
      [530, 406],
      [470, 407],
      [424, 408],
      [400, 400],
    ),
    ...curve([400, 400], [322, 374], [256, 306], [294, 260], [320, 230], [388, 238], [400, 298]),
    ...curve([400, 298], [412, 238], [480, 230], [506, 260], [544, 306], [478, 374], [400, 400]),
    ...curve(
      [400, 400],
      [376, 408],
      [330, 407],
      [270, 406],
      [124, 404],
      [106, 288],
      [164, 288],
      [216, 288],
      [200, 352],
      [100, 352],
    ),
    ...curve([100, 352], [56, 352], [30, 322], [46, 300], [58, 284], [80, 294], [72, 308]),
  ]);
  // inside it, smaller hearts, each pulled down from the dip to the point on either side
  for (const [i, z] of [0.84, 0.7, 0.56, 0.42, 0.28].entries())
    for (const m of [-1, 1]) {
      const P = (x, y) => [400 + m * z * x, 330 + z * (y - 330) - 4 * i * (1 - z)];
      pen(
        'second',
        swell(8 - i + vary(i), 0.45),
        curve(P(1.5, 300), P(14, 240), P(82, 232), P(106, 262), P(142, 306), P(76, 372), P(1.5, 398)),
        null,
        4,
      );
    }
  dot('gold', 400, 326, 5.5, 9);
  for (const m of [1, -1]) {
    const S = (...q) => curve(...q.map(([x, y]) => [400 + m * x, y]));
    pen(
      'gold',
      swell(4),
      S([128, 268], [170, 236], [206, 262], [186, 282], [170, 294], [158, 276], [172, 268]),
      null,
      9,
    );
    for (const [x, y, r] of [
      [146, 356, 3.4],
      [162, 340, 2.6],
      [174, 324, 2],
    ])
      dot('gold', 400 + m * x, y, r, 9);
  }
}

export function nautilus({ pen, dot, go, vary, few, bare }) {
  // the last letter runs under the shell and winds up into it, each turn a third of the size of the one before
  const [cx, cy, R] = [756, 206, 138],
    at = (turns) => {
      const a = Math.PI / 2 - turns * 2 * Math.PI,
        r = R * Math.exp(-1.12 * turns);
      return [cx + 1.12 * r * Math.cos(a), cy + r * Math.sin(a)];
    },
    spiral = Array.from({ length: 420 }, (_, i) => at((2.5 * i) / 419)),
    [[x0, y0], [x1, y1]] = spiral,
    l = Math.hypot(x1 - x0, y1 - y0);
  pen('first', always(9), [...go([x0 - (90 * (x1 - x0)) / l, y0 - (90 * (y1 - y0)) / l], [x0, y0]), ...spiral]);
  // the mouth of the shell
  const wall = (t, hollow) => {
    const [a, b] = [at(t + 1), at(t)],
      [u, v] = [b[0] - a[0], b[1] - a[1]];
    return curve(
      a,
      [a[0] + 0.36 * u + hollow * v, a[1] + 0.36 * v - hollow * u],
      [a[0] + 0.7 * u + hollow * v, a[1] + 0.7 * v - hollow * u],
      b,
    );
  };
  pen('first', swell(8), wall(0.03, 0.42), 'turned');
  // the walls between its chambers, closer and closer together
  const n = few(17);
  for (let j = 0; j < n; j++) {
    const t = 0.19 + 1.12 * (j / n) ** 0.95,
      q = wall(t, 0.3 + 0.02 * vary(j));
    pen(j % 4 === 3 ? 'gold' : 'second', swell(5.5 * Math.exp(-0.7 * t), 0.6), q, 'turned', j % 4 === 3 ? 9 : 4);
    // stripes on the outside of the shell, lifting off before the wall
    if (t < 0.8)
      for (const [s, long] of [
        [0.018, 0.2],
        [0.034, 0.13],
      ]) {
        const from = at(t + s),
          to = mix(from, at(t + s + 1), long);
        pen('second', swell(2.4, 0.35), curve(from, mix(from, to, 0.3), mix(from, to, 0.7), to), 'turned', 5);
      }
  }
  if (bare) return dot('gold', cx, cy, 2.6, 9);
  // bubbles
  for (const [x, y, r] of [
    [596, 118, 11],
    [574, 84, 6],
    [600, 60, 4],
  ])
    for (const m of [1, -1])
      pen(
        'second',
        swell(2),
        curve([x, y - r], [x + m * 1.33 * r, y - r], [x + m * 1.33 * r, y + r], [x, y + r]),
        null,
        6,
      );
  const under = along(curve([610, 384], [700, 362], [790, 402], [900, 374]));
  for (let j = 0; j < 2; j++) {
    const line = Array.from({ length: 60 }, (_, i) => under(i / 59)).map(([x, y]) => [x + 16 * j, y + 11 * j]);
    pen('gold', swell(2), line, 'turned', 9);
  }
  dot('gold', cx, cy, 2.6, 9);
}

export function windrose({ pen, dot, go, vary }) {
  // the last letter runs round in a ring, and the points of the compass are drawn across it
  const [cx, cy, R] = [752, 208, 74],
    ring = Array.from({ length: 200 }, (_, i) => {
      const a = Math.PI / 2 - (i / 199) * 2.06 * Math.PI;
      return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
    });
  pen('first', always(5), [...go([cx - 120, cy + R], [cx, cy + R]), ...ring]);
  // each point has a light side and a dark one, as on an old chart
  const point = (i, long, wide, ink, stage) => {
    const a = (i * Math.PI) / 8 - Math.PI / 2,
      P = (u, v) => [cx + u * Math.cos(a) - v * Math.sin(a), cy + u * Math.sin(a) + v * Math.cos(a)];
    pen(
      ink,
      swell(1),
      curve(
        P(18, 0),
        P(24, -wide),
        P(34, -wide),
        P(44, -wide * 0.8),
        P(60, -wide * 0.5),
        P(long * 0.8, -2),
        P(long, 0),
      ),
      'turned',
      stage,
    );
    pen(
      ink,
      swell(wide * 0.95, 0.3),
      curve(P(20, wide * 0.42), P(30, wide * 0.5), P(long * 0.55, wide * 0.42), P(long, 0)),
      'turned',
      stage,
    );
  };
  for (let i = 0; i < 16; i += 4) point(i, 142, 13, 'first', 2);
  for (let i = 2; i < 16; i += 4) point(i, 112, 11, 'second', 4);
  for (let i = 1; i < 16; i += 2) {
    const a = (i * Math.PI) / 8 - Math.PI / 2,
      P = (r) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    pen('gold', swell(7, 0.35), curve(P(30), P(44), P(66), P(87 + 3 * vary(i))), 'turned', 9);
    dot('gold', ...P(98), 3, 9);
  }
  for (let i = 0; i < 16; i += 2) {
    const a = (i * Math.PI) / 8 - Math.PI / 2,
      r = i % 4 ? 122 : 154;
    dot('gold', cx + r * Math.cos(a), cy + r * Math.sin(a), i % 4 ? 2.6 : 3.6, 9);
  }
  dot('gold', cx, cy, 6, 9);
}
