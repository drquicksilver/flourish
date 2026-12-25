// Offhand plants, for offhand.js.
// Each drawing is laid out around a box for the words, on a page measured in pixels with y downwards.
// `pen` draws a stroke, and `go` carries on from where the last letter leaves off
import { along, always, curve, leaf, mix, swell } from './strokes.js';

export function fern({ pen, dot, go, vary, few }) {
  // the stem runs back under the words and curls over at the end
  const stem = [
    ...go([846, 318], [670, 324]),
    ...curve(
      [670, 324],
      [470, 330],
      [292, 246],
      [110, 322],
      [30, 358],
      [24, 268],
      [84, 268],
      [130, 270],
      [122, 318],
      [88, 306],
    ),
  ];
  pen('first', always(5.5), stem);
  const back = curve([716, 320], [676, 324], [676, 324], [670, 324], [470, 330], [292, 246], [118, 319]),
    at = along(back),
    n = few(24);
  const fronds = [];
  for (let j = 0; j < n; j++)
    for (const side of [-1, 1]) {
      const t = (j + (side > 0 ? 0.5 : 0)) / n,
        [x, y, heading] = at(0.01 + 0.95 * t),
        l = (22 + 46 * Math.sin(Math.PI * Math.min(1, 0.12 + t)) ** 0.8) * (1 + 0.07 * vary(j * 2 + side)),
        a = heading + side * (1.12 - 0.42 * t),
        P = (u, v) => [x + u * Math.cos(a) - side * v * Math.sin(a), y + u * Math.sin(a) + side * v * Math.cos(a)];
      fronds.push({ side, P, l, j });
    }
  // one press to a frond, down one side and then the other
  for (const side of [1, -1])
    for (const { P, l } of fronds.filter((f) => f.side === side))
      pen(
        side < 0 ? 'first' : 'second',
        swell(6.4, 0.42),
        curve(P(2, 0), P(l * 0.3, l * 0.17), P(l * 0.68, l * 0.1), P(l, -l * 0.16)),
        'turned',
        side < 0 ? 4 : 5,
      );
  for (const { side, P, l, j } of fronds) if (side > 0 && j % 3 === 1) dot('gold', ...P(l + 9, -l * 0.2), 2.9, 9);
}

export function blossom({ pen, dot, go, vary }) {
  // a stem climbs from the last letter, runs back over the words and curls up at its end
  const stem = [
    ...go([880, 54], [596, 78]),
    ...curve(
      [596, 78],
      [420, 90],
      [154, 206],
      [98, 118],
      [59, 57],
      [182, 39],
      [176, 98],
      [173, 128],
      [129, 106],
      [151, 85],
    ),
  ];
  pen('first', always(5), stem);
  const at = along(stem),
    flowers = [
      [0.27, 27],
      [0.345, 17],
      [0.49, 34],
      [0.565, 19],
      [0.71, 24],
    ];
  for (let j = 0; j < 22; j++) {
    const t = 0.1 + 0.031 * j;
    if (flowers.some(([f, r]) => Math.abs(f - t) < 0.0016 * r)) continue;
    leaf(pen, at, t, 0.85, 34 + 5 * vary(j), 7.5, j % 2 ? 1 : -1, 4);
  }
  for (const [t, r] of flowers) {
    const [x, y] = at(t),
      turn = vary(Math.round(t * 100)) * 2;
    // each petal is pulled out from the middle in two presses, side by side
    for (let k = 0; k < 5; k++)
      for (const side of [-1, 1]) {
        const a = turn + (k * 2 * Math.PI) / 5,
          P = (u, v) => [
            x + r * (u * Math.cos(a) - side * v * Math.sin(a)),
            y + r * (u * Math.sin(a) + side * v * Math.cos(a)),
          ];
        pen('gold', swell(r * 0.36, 0.62), curve(P(0.26, 0.02), P(0.5, 0.14), P(0.95, 0.3), P(1.2, 0.13)), 'turned', 9);
      }
    dot('first', x, y, r * 0.15, 10);
  }
}

export function olive({ pen, dot, vary }) {
  // two branches rise from the middle, one on each side of the words
  const mirror = (points, m) => (m > 0 ? points : points.map(([x, y]) => [900 - x, y]));
  const branch = curve([452, 356], [640, 356], [850, 250], [742, 96]);
  for (const m of [1, -1]) pen('first', swell(5, 0.4), mirror(branch, m), 'turned');
  for (const m of [1, -1]) {
    const at = along(mirror(branch, m)),
      n = 13;
    for (let j = 0; j < n; j++) {
      const t = 0.09 + (0.86 * j) / (n - 1),
        shrink = 1 - 0.3 * t;
      // here and there an olive hangs where a leaf would be
      if (j % 4 === 2) {
        const [x, y, h] = at(t),
          P = (u, v) => [x + u * Math.cos(h) - m * v * Math.sin(h), y + u * Math.sin(h) + m * v * Math.cos(h)];
        pen('second', always(0.5), curve(P(0, 1), P(8, 2), P(16, 8), P(20, 15)), 'turned', 4);
        dot('gold', ...P(22, 21), 6.4, 9);
      } else leaf(pen, at, t, 0.62, (58 + 4 * vary(j)) * shrink, 8.5 * shrink, m, 4);
      leaf(pen, at, t + 0.03, 0.66, (46 + 4 * vary(j + 40)) * shrink, 7.5 * shrink, -m, 4);
    }
    leaf(pen, at, 0.995, 0.05, 34, 6, m, 4);
  }
  // tied with a bow
  for (const m of [1, -1]) {
    pen(
      'gold',
      swell(4),
      mirror(curve([452, 357], [480, 322], [526, 330], [512, 354], [500, 374], [470, 366], [452, 358]), m),
      null,
      9,
    );
    pen('gold', swell(4), mirror(curve([452, 358], [474, 378], [470, 398], [500, 406]), m), 'turned', 9);
  }
}

export function barley({ pen, go, vary }) {
  // the longest stalk bends down from the last letter and back under the words; the others spring from it
  const main = [
    ...go([850, 316], [676, 324]),
    ...curve([676, 324], [540, 332], [430, 268], [330, 284], [250, 298], [176, 316], [110, 346]),
  ];
  pen('first', always(5.5), main);
  const second = curve([700, 322], [600, 330], [470, 330], [400, 372], [360, 394], [320, 412], [270, 420]),
    third = curve([724, 319], [680, 330], [640, 352], [610, 392], [590, 420], [560, 444], [520, 456]);
  for (const s of [second, third]) pen('first', swell(3), s, 'turned');
  const ears = [
    [along(main), 0.74, 0.985],
    [along(second), 0.46, 0.98],
    [along(third), 0.34, 0.97],
  ];
  const place = (at, t, side, lean) => {
    const [x, y, h] = at(t),
      a = h + side * lean;
    return (u, v) => [x + u * Math.cos(a) - side * v * Math.sin(a), y + u * Math.sin(a) + side * v * Math.cos(a)];
  };
  ears.forEach(([at, from, to], e) => {
    const n = 8;
    for (let j = 0; j <= n; j++)
      for (const side of [-1, 1]) {
        const t = from + ((to - from) * (j + (side > 0 ? 0.5 : 0))) / n;
        if (t > to) continue;
        const size = 1 - 0.35 * Math.abs(j / n - 0.4),
          grain = place(at, t, side, 0.5),
          l = 31 * size;
        // a grain is one fat press, and the long hair on it is a line flicked out past its tip
        pen(
          side > 0 ? 'gold' : 'second',
          swell(9 * size, 0.45),
          curve(grain(2, 1), grain(l * 0.3, 5), grain(l * 0.7, 5), grain(l, 0)),
          'turned',
          side > 0 ? 9 : 4,
        );
        if (j % 2 && j < n - 1) continue; // every other grain, or the hairs turn into a thicket
        const hair = 54 + 8 * vary(e * 20 + j * 2 + side);
        pen(
          'first',
          swell(0.8),
          curve(grain(l + 3, 0), grain(l + hair * 0.3, -2), grain(l + hair * 0.7, -7), grain(l + hair, -14)),
          'turned',
          6,
        );
      }
  });
}

// an open rose: five ruffled petals, each drawn down both its sides, with a crowd of stamens in the middle
export function rose({ pen, dot, vary, few }, cx, cy, r, turn, seed) {
  for (let k = 0; k < 5; k++) {
    const a = turn + (k * 2 * Math.PI) / 5,
      P = (u, v) => [cx + r * (u * Math.cos(a) - v * Math.sin(a)), cy + r * (u * Math.sin(a) + v * Math.cos(a))],
      ruffle = 0.05 * vary(seed + k);
    for (const m of [1, -1])
      pen(
        'second',
        swell(r * 0.085, 0.66),
        curve(
          P(0.2, 0.03 * m),
          P(0.3, 0.3 * m),
          P(0.52, 0.6 * m),
          P(0.8, 0.52 * m),
          P(0.98 + ruffle, 0.47 * m),
          P(0.86, 0.26 * m),
          P(1 + ruffle, 0.22 * m),
          P(1.1, 0.18 * m),
          P(0.98, 0.06 * m),
          P(0.9, 0),
        ),
        'turned',
        4,
      );
    for (let j = -2; j <= 2; j++)
      pen(
        'second',
        swell(0.7),
        curve(P(0.34, 0.06 * j), P(0.44, 0.08 * j), P(0.52, 0.1 * j), P(0.72 - 0.05 * Math.abs(j), 0.14 * j)),
        'turned',
        4,
      );
  }
  const n = 2 * few(7);
  for (let j = 0; j < n; j++) {
    const a = (j * 2 * Math.PI) / n,
      far = r * (j % 2 ? 0.2 : 0.29),
      P = (d, bend) => [cx + d * Math.cos(a + bend), cy + d * Math.sin(a + bend)];
    if (r > 50)
      pen('gold', swell(0.5), curve(P(r * 0.09, 0), P(far * 0.5, 0.1), P(far * 0.8, 0.1), P(far, 0)), 'turned', 9);
    dot('gold', ...P(far, 0), r * 0.032, 9);
  }
  dot('first', cx, cy, r * 0.07, 10);
}

// a broad leaf with a rib and veins, drawn down one side and then the other
export function broadLeaf({ pen }, x, y, a, l, w) {
  const P = (u, v) => [x + l * u * Math.cos(a) - w * v * Math.sin(a), y + l * u * Math.sin(a) + w * v * Math.cos(a)];
  for (const m of [1, -1])
    pen('green', swell(5, 0.45), curve(P(0, 0), P(0.12, 0.62 * m), P(0.55, 0.72 * m), P(1, 0)), 'turned', 3);
  pen('green', swell(2, 0.3), curve(P(0.02, 0), P(0.3, 0.04), P(0.6, 0.04), P(0.9, 0)), 'turned', 3);
  for (let j = 0; j < 4; j++)
    for (const m of [1, -1]) {
      const u = 0.16 + 0.17 * j,
        reach = 0.38 * Math.sin(Math.PI * (0.18 + 0.2 * j)) + 0.04;
      pen(
        'green',
        swell(0.9),
        curve(P(u, 0.03 * m), P(u + 0.05, reach * 0.4 * m), P(u + 0.1, reach * 0.8 * m), P(u + 0.17, reach * m)),
        'turned',
        3,
      );
    }
}

export function roses(tools) {
  const { pen, go } = tools;
  // the stem comes round under the words, as far as the big rose, and goes on from its other side
  pen('first', always(5.5), [...go([856, 330], [690, 340]), ...curve([690, 340], [610, 345], [540, 318], [462, 330])]);
  pen('first', swell(4), curve([298, 338], [262, 348], [240, 350], [214, 344]), 'turned');
  pen(
    'first',
    always(4),
    curve(
      [116, 330],
      [86, 322],
      [40, 330],
      [38, 292],
      [36, 262],
      [78, 258],
      [80, 286],
      [80, 300],
      [62, 304],
      [58, 290],
    ),
  );
  broadLeaf(tools, 640, 343, 2.55, 92, 46);
  broadLeaf(tools, 560, 331, -2.62, 80, 40);
  broadLeaf(tools, 246, 349, 2.2, 66, 34);
  broadLeaf(tools, 262, 347, -2.2, 54, 27);
  rose(tools, 380, 334, 84, -0.3, 3);
  rose(tools, 164, 334, 50, 0.4, 11);
}

export function grapes(tools) {
  const { pen, dot, go, vary } = tools;
  // the vine climbs from the last letter and ends in a tendril
  pen('first', always(5), [
    ...go([606, 128], [690, 110]),
    ...curve(
      [690, 110],
      [752, 97],
      [846, 92],
      [874, 134],
      [896, 170],
      [866, 208],
      [838, 192],
      [816, 178],
      [828, 150],
      [848, 160],
    ),
  ]);
  pen('first', always(3), curve([712, 107], [716, 128], [712, 146], [716, 162]));
  // a tendril in the other direction
  pen('gold', always(3), curve([842, 108], [884, 92], [908, 62], [884, 44], [862, 30], [846, 54], [866, 64]), null, 9);
  // each grape is a press down either side
  const rows = [4, 5, 4, 3, 2, 1];
  rows.forEach((n, j) => {
    for (let i = 0; i < n; i++) {
      const x = 716 + 37 * (i - (n - 1) / 2) + 1.2 * vary(j * 7 + i),
        y = 184 + 32 * j,
        r = 16.5;
      pen(
        'second',
        swell(4),
        curve([x - 1, y - r], [x - 1.33 * r, y - r], [x - 1.33 * r, y + r], [x - 1, y + r]),
        null,
        4,
      );
      pen(
        'second',
        swell(8.5, 0.55),
        curve([x + 1, y - r], [x + 1.33 * r, y - r], [x + 1.33 * r, y + r], [x + 1, y + r]),
        null,
        4,
      );
      pen(
        'gold',
        swell(1.6),
        curve([x - 3, y - 0.6 * r], [x - 0.5 * r, y - 0.52 * r], [x - 0.62 * r, y - 0.2 * r], [x - 0.6 * r, y + 1]),
        null,
        9,
      );
    }
  });
  // vine leaves: five points, with the edge hollowed between them
  const vineLeaf = (x, y, a, z) => {
    const P = (u, v) => [x + z * (u * Math.cos(a) - v * Math.sin(a)), y + z * (u * Math.sin(a) + v * Math.cos(a))],
      points = [
        [0, 0],
        [-62, 26],
        [-112, -30],
        [-80, -92],
        [-50, -116],
        [0, -166],
      ],
      inner = [
        [-34, 26],
        [-70, -12],
        [-66, -58],
        [-52, -86],
        [-22, -112],
      ];
    for (const m of [1, -1]) {
      for (let i = 0; i < 5; i++) {
        const [p, q, o] = [points[i], points[i + 1], inner[i]];
        pen(
          'green',
          swell(4, 0.6),
          curve(
            P(m * p[0], p[1]),
            P(m * mix(p, o, 0.75)[0], mix(p, o, 0.75)[1]),
            P(m * mix(o, q, 0.35)[0], mix(o, q, 0.35)[1]),
            P(m * q[0], q[1]),
          ),
          'turned',
          3,
        );
      }
      for (const [u, v] of [
        [-54, 18],
        [-96, -28],
        [-68, -84],
      ])
        pen(
          'green',
          swell(1.8, 0.35),
          curve(P(m * 3, -3), P(m * u * 0.3, v * 0.42), P(m * u * 0.7, v * 0.72), P(m * u, v)),
          'turned',
          3,
        );
    }
    pen('green', swell(2.2, 0.35), curve(P(0, -4), P(3, -50), P(-3, -100), P(0, -146)), 'turned', 3);
  };
  vineLeaf(672, 104, -0.75, 0.5);
  vineLeaf(782, 92, 0.7, 0.56);
  dot('first', 716, 164, 2.4, 1);
}
