// Offhand creatures, for offhand.js.
// Each drawing is laid out around a box for the words, on a page measured in pixels with y downwards.
// `pen` draws a stroke, and `go` carries on from where the last letter leaves off
import { along, always, curve, fan, mix, swell } from './strokes.js';

export function swan({ pen, dot, go, vary, few, bare }) {
  // the last letter's exit falls into the hollow of her back, climbs the neck and goes over the head
  pen('first', always(6), [
    ...go([616, 204], [630, 258]),
    ...curve(
      [630, 258],
      [645, 318],
      [698, 330],
      [728, 284],
      [770, 220],
      [628, 150],
      [708, 82],
      [750, 48],
      [806, 80],
      [800, 116],
    ),
  ]);
  // under the beak, down the front of the neck, round the breast and along the water to the tail
  pen(
    'first',
    always(12.5),
    curve(
      [844, 152],
      [778, 106],
      [733, 144],
      [762, 206],
      [812, 314],
      [706, 388],
      [491, 362],
      [412, 352],
      [350, 312],
      [276, 306],
    ),
  );
  // the wing: each feather is pulled from the shoulder out to its tip, and none of them meet
  const at = along(curve([592, 250], [618, 272], [616, 304], [574, 326])),
    n = few(10);
  for (let j = 0; j < n; j++) {
    const t = j / (n - 1),
      [rx, ry] = at(t),
      [tx, ty] = [296 + 140 * t, 224 + 104 * t],
      l = rx - tx;
    pen(
      'second',
      swell(5 - 1.6 * t, 0.62),
      curve([rx, ry], [rx - 0.3 * l, ry + 24 - 8 * t], [tx + 0.36 * l, ty + 34 - 14 * t + 2 * vary(j)], [tx, ty]),
      'turned',
    );
  }
  // the water
  for (let j = 0; j < 3 && !bare; j++)
    pen(
      j === 1 ? 'gold' : 'second',
      swell(1.6),
      curve(
        [112 + 26 * j, 362 + j * 13],
        [250, 324 + j * 15],
        [560, 426 + j * 9],
        [780, 378 + j * 11],
        [872 - 8 * j, 356 + j * 12],
        [812, 328 + j * 11],
        [770 - 6 * j, 350 + j * 8],
      ),
      j === 1 ? null : 'turned',
      j === 1 ? 9 : 5,
    );
  pen('gold', swell(9, 0.35), curve([803, 118], [820, 118], [838, 136], [849, 152]), 'turned', 9);
  dot('first', 781, 102, 4.6, 6);
}

export function swift({ pen, dot, go, vary, few, bare }) {
  // one line from the last letter: the belly, out to one fork of the tail, back for the other, and over the head
  pen('first', always(5.5), [
    ...go([806, 168], [690, 156]),
    ...curve(
      [690, 156],
      [520, 138],
      [300, 40],
      [66, 128],
      [66, 128],
      [190, 74],
      [250, 88],
      [400, 124],
      [470, 172],
      [612, 142],
      [706, 118],
      [730, 66],
      [790, 94],
    ),
  ]);
  pen('first', always(5), curve([818, 90], [784, 104], [800, 146], [700, 154]));
  pen('first', swell(7.5, 0.4), curve([789, 93], [800, 90], [818, 86], [832, 82]), 'turned');
  // the front edge of the wing, pulled from the shoulder to the tip
  const edge = curve([668, 116], [606, 0], [462, 46], [306, -40]);
  pen('first', swell(6, 0.6), edge, 'turned');
  const at = along(edge),
    end = along(curve([330, -10], [376, 84], [470, 126], [600, 134])),
    n = few(13);
  for (let j = 0; j < n; j++) {
    const t = j / (n - 1),
      [rx, ry] = at(0.72 - 0.66 * t),
      [tx, ty] = end(0.1 + 0.84 * t),
      [mx, my] = at(0.83 - 0.66 * t);
    pen(
      'second',
      swell(5.5 - 1.6 * t, 0.6),
      curve([rx, ry + 7], [mx, my + 8 + 6 * t], [tx + 24, ty - 14 - 12 * t + 2 * vary(j)], [tx, ty]),
      'turned',
    );
  }
  if (!bare)
    pen(
      'gold',
      always(3),
      curve(
        [560, 176],
        [420, 200],
        [220, 70],
        [100, 92],
        [22, 108],
        [70, 176],
        [150, 160],
        [236, 140],
        [214, 66],
        [164, 92],
        [132, 112],
        [156, 142],
        [188, 130],
      ),
    );
  dot('first', 776, 103, 3.6);
}

export function peacock({ pen, dot, go, vary, few }) {
  pen('first', always(5), [
    ...go([676, 196], [690, 256]),
    ...curve(
      [690, 256],
      [702, 308],
      [752, 304],
      [778, 248],
      [806, 188],
      [726, 118],
      [770, 82],
      [800, 62],
      [828, 78],
      [830, 104],
    ),
  ]);
  pen('first', swell(7, 0.4), curve([830, 100], [838, 101], [846, 107], [852, 115]), 'turned');
  pen('first', always(12), curve([846, 114], [786, 100], [840, 200], [806, 262], [778, 312], [716, 326], [668, 306]));
  // the train fans out from the back: long feathers first, then a shorter one in each gap between them
  const ends = along(curve([84, 254], [84, 352], [270, 424], [530, 412])),
    root = along(curve([680, 236], [672, 262], [674, 284], [690, 304])),
    long = few(7),
    eyes = [];
  // a feather leaves the back and droops a little, but every one keeps to its own spoke of the fan
  const feather = (t, [x, y], r, lift, j) => {
    const [rx, ry] = root(t),
      [u, v] = [x - rx, y - ry],
      droop = 0.07 + 0.008 * vary(j),
      quill = curve(
        [rx, ry],
        [rx + 0.34 * u + droop * v, ry + 0.34 * v - droop * u],
        [rx + 0.7 * u + droop * v, ry + 0.7 * v - droop * u],
        [x, y],
      ),
      l = Math.hypot(u, v),
      from = Math.round(lift * quill.length),
      to = Math.round((1 - (1.6 * r) / l) * quill.length), // the quill stops where the eye begins
      [a, b] = [quill.at(-4), quill.at(-1)];
    pen('second', swell(2.4, 0.75), quill.slice(from, to), 'turned');
    eyes.push({ x, y, r, heading: Math.atan2(b[1] - a[1], b[0] - a[0]) });
    return along(quill);
  };
  const stems = Array.from({ length: long }, (_, i) =>
    feather((i + 0.5) / long, ends(i / (long - 1)), 14, i % 2 ? 0.1 : 0, i),
  );
  for (let i = 1; i < long - 1; i++) {
    const [a, b] = [stems[i - 1](0.68), stems[i](0.68)];
    feather(i / long, mix(a.slice(0, 2), b.slice(0, 2), 0.5), 8, 0.3, long + i);
  }
  // The end of each feather is a teardrop, narrow at the quill and round at the tip, with barbs either side of the quill
  const place = ({ x, y, heading }) => {
    const [c, s] = [Math.cos(heading), Math.sin(heading)];
    return (u, v) => [x + u * c - v * s, y + u * s + v * c];
  };
  eyes.forEach((eye, n) => {
    const { r } = eye,
      P = place(eye),
      Q = (u, v) => P(u * r, v * r);
    for (const side of [-1, 1])
      pen(
        'second',
        swell(r * 0.3, 0.6),
        curve(
          Q(-1.6, side * 0.04),
          Q(-0.9, side * 0.2),
          Q(-0.55, side * 1.02),
          Q(0.25, side * 1.02),
          Q(0.85, side * 1.02),
          Q(1.25, side * 0.6),
          Q(1.25, side * 0.08),
        ),
        'turned',
      );
    // barbs leave the quill in pairs and sweep forward beside the drop, longest next to it
    const pairs = r > 10 ? 5 : 3;
    for (let j = 0; j < pairs; j++)
      for (const side of [-1, 1]) {
        const u = -1.75 - 0.42 * j,
          l = (1.75 - 0.2 * j) * (1 + 0.08 * vary(n * 11 + j * 2 + side)),
          out = 1.36 - 0.17 * j;
        pen(
          'second',
          swell(1.5, 0.6),
          curve(
            Q(u, side * 0.06),
            Q(u + 0.22 * l, side * 0.5 * out),
            Q(u + 0.5 * l, side * out),
            Q(u + l, side * (out + 0.08)),
          ),
          'turned',
        );
      }
  });
  // the dark heart sits towards the tip, and gold cups the far side of it
  for (const eye of eyes) {
    const P = place(eye),
      { r } = eye,
      Q = (u, v) => P(u * r, v * r);
    pen('first', swell(r * 0.78, 0.66), curve(Q(-0.75, 0), Q(-0.3, 0), Q(0.2, 0), Q(0.62, 0)), 'turned', 8);
    pen('gold', swell(r * 0.3), curve(Q(0.15, -0.72), Q(1.15, -0.62), Q(1.15, 0.62), Q(0.15, 0.72)), 'turned', 9);
  }
  // the crest
  for (let j = -2; j <= 2; j++) {
    const a = -1.95 + j * 0.3,
      tip = [786 + 44 * Math.cos(a), 72 + 40 * Math.sin(a)];
    pen(
      'second',
      swell(2),
      curve([786 + 5 * j, 70 + Math.abs(j)], mix([786, 72], tip, 0.4), mix([786, 72], tip, 0.7), tip),
      'turned',
      6,
    );
    dot('gold', ...tip, 4.2, 9);
  }
  dot('first', 802, 92, 3.8, 8);
}

export function butterfly({ pen, dot, go, vary, few, bare }) {
  const [x, y, a, z] = [790, 160, 0.3, 0.86],
    P = (u, v) => [x + z * (u * Math.cos(a) - v * Math.sin(a)), y + z * (u * Math.sin(a) + v * Math.cos(a))],
    C = (...q) => curve(...q.map((v) => P(...v)));
  // she has flown up from the last letter, and the line of her flight ends in her tail
  const tail = P(0, 66);
  if (!bare)
    pen('first', always(4), [
      ...go([600, 384], [650, 374]),
      ...curve(
        [650, 374],
        [692, 366],
        [686, 318],
        [652, 322],
        [616, 326],
        [626, 388],
        [700, 376],
        [766, 364],
        P(0, 130),
        tail,
      ),
    ]);
  pen('first', swell(15, 0.4), C([0, -36], [2, -10], [1, 30], [0, 66]));
  dot('first', ...P(0, -44), 6.5);
  for (const m of [1, -1]) {
    const S = (...q) => C(...q.map(([u, v]) => [m * u, v]));
    pen('first', swell(3), S([3, -50], [5, -104], [16, -146], [42, -152]), 'turned');
    // the front edge of each wing, then round its outside
    pen('first', swell(9, 0.6), S([6, -24], [52, -112], [140, -186], [204, -156]), 'turned');
    pen('first', swell(8, 0.4), S([204, -156], [226, -140], [188, -34], [128, -4]), 'turned');
    pen('first', swell(2.5), S([128, -4], [88, 6], [44, 2], [10, -8]), 'turned');
    pen('first', swell(8, 0.55), S([8, 8], [80, 0], [158, 44], [128, 92]), 'turned');
    pen(
      'first',
      swell(8, 0.5),
      S([128, 92], [108, 120], [84, 104], [80, 118], [76, 140], [92, 160], [98, 176]),
      'turned',
    );
    pen('first', swell(3), S([98, 176], [66, 168], [24, 100], [6, 34]), 'turned');
  }
  for (const m of [1, -1]) {
    // the veins are pulled out from the body, and start apart so that they don't run together
    const fan = (root, edge, count, from) => {
      const at = along(edge),
        n = few(count);
      for (let j = 0; j < n; j++) {
        const [u, v] = at((j + 0.5) / n),
          lift = from + (j % 2) * 0.12,
          [p, q] = mix(root, [u, v], lift),
          bend = 0.1 + 0.02 * vary(j);
        pen(
          'second',
          swell(5.2, 0.68),
          curve(
            P(m * p, q),
            P(m * (p + (u - p) * 0.35 + (v - q) * bend), q + (v - q) * 0.35 - (u - p) * bend),
            P(m * (p + (u - p) * 0.7 + (v - q) * bend), q + (v - q) * 0.7 - (u - p) * bend),
            P(m * u, v),
          ),
          'turned',
          4,
        );
      }
    };
    fan([10, -16], curve([176, -148], [196, -132], [164, -40], [104, -10]), 8, 0.4);
    fan([12, 14], curve([112, 34], [128, 60], [112, 96], [78, 92], [70, 100], [66, 116], [70, 130]), 6, 0.42);
    for (let j = 0; j < 5; j++) dot('gold', ...P(m * (199 - 14 * j), -118 + 24 * j - j * j), 3.6 - 0.3 * j, 9);
    dot('gold', ...P(m * 84, 146), 3.4, 9);
    dot('gold', ...P(m * 46, -153), 3.4, 9);
  }
}

export function koi(tools) {
  const { pen, dot, go } = tools;
  // the last letter swings out behind her, in through the fork of her tail, over her back and round under her chin
  const K = (x, y) => [930 - x, y + 168];
  pen('first', always(6), [
    ...go([940, 236], [902, 330]),
    ...curve(
      [902, 330],
      [880, 387],
      [764, 392],
      [694, 392],
      [650, 392],
      [612, 352],
      [575, 318],
      [500, 249],
      [387, 211],
      K(651, 155),
      K(678, 184),
      K(650, 222),
      K(606, 244),
    ),
  ]);
  pen(
    'first',
    swell(7, 0.4),
    curve(K(612, 242), K(560, 280), K(500, 290), K(443, 290), K(370, 290), K(326, 262), K(291, 246)),
    'turned',
  );
  // the gill, the eye and the feelers at her mouth
  pen('first', always(7), curve(K(557, 106), K(527, 150), K(524, 210), K(566, 246)));
  dot('first', ...K(607, 150), 9);
  pen('first', swell(2), curve(K(655, 178), K(676, 196), K(690, 190), K(700, 176)), 'turned');
  pen('first', swell(2), curve(K(651, 192), K(664, 214), K(680, 214), K(694, 204)), 'turned');
  // the tail and the fins are pulled out from the body
  fan(
    tools,
    'second',
    curve(K(262, 212), K(256, 215), K(250, 217), K(244, 219)),
    curve(K(62, 58), K(44, 100), K(60, 146), K(112, 190)),
    7,
    0.05,
    6,
  );
  fan(
    tools,
    'second',
    curve(K(262, 236), K(256, 235), K(250, 233), K(244, 231)),
    curve(K(76, 392), K(52, 346), K(64, 296), K(112, 254)),
    7,
    -0.05,
    6,
  );
  fan(
    tools,
    'second',
    curve(K(536, 246), K(526, 252), K(516, 256), K(504, 258)),
    curve(K(478, 372), K(446, 372), K(420, 362), K(404, 344)),
    6,
    -0.12,
    5,
  );
  fan(
    tools,
    'second',
    curve(K(500, 100), K(460, 102), K(424, 118), K(392, 144)),
    curve(K(470, 50), K(420, 42), K(372, 54), K(326, 98)),
    8,
    -0.1,
    4.5,
  );
  // her scales, in rows that follow the back
  for (let j = -2; j <= 2; j++)
    for (let i = 0; i < 8; i++) {
      const x = 334 + 25 * i + (j % 2 ? 12 : 0),
        far = (x - 318) / 238,
        y = 226 - 40 * Math.sin(far * Math.PI * 0.79) + j * (11 + 13 * far);
      if (x > 516) continue;
      pen(
        j === 0 ? 'gold' : 'second',
        swell(3.2),
        curve(K(x + 2, y - 10), K(x - 12, y - 8), K(x - 12, y + 8), K(x + 2, y + 10)),
        'turned',
        j === 0 ? 9 : 5,
      );
    }
  dot('gold', ...K(609, 148), 3.4, 9);
  for (const [x, y, r] of [
    [716, 128, 9],
    [744, 92, 5],
    [722, 66, 7],
  ])
    for (const m of [1, -1]) {
      const [u, v] = K(x, y);
      pen(
        'second',
        swell(1.6),
        curve([u, v - r], [u + m * 1.33 * r, v - r], [u + m * 1.33 * r, v + r], [u, v + r]),
        null,
        7,
      );
    }
}

export function hummingbird(tools) {
  const { pen, dot, go } = tools,
    U = (x, y) => [536 + 0.64 * x, 14 + 0.64 * y],
    C = (...q) => curve(...q.map((v) => U(...v)));
  // the last letter loops up into her belly, and runs on under her throat
  pen('first', always(6), [
    ...go(U(230, 372), U(330, 274)),
    ...C(
      [330, 274],
      [392, 214],
      [470, 108],
      [540, 140],
      [562, 150],
      [566, 164],
      [556, 170],
      [520, 208],
      [506, 236],
      [474, 264],
      [430, 300],
      [376, 312],
      [318, 300],
    ),
  ]);
  pen('first', swell(9, 0.35), C([556, 160], [598, 156], [628, 152], [690, 138]), 'turned');
  pen('first', swell(3), C([560, 170], [600, 164], [632, 158], [688, 141]), 'turned');
  dot('first', ...U(528, 157), 4.2);
  // both wings: a front edge from the shoulder, and feathers pulled back off it
  pen('first', swell(8, 0.6), C([352, 250], [262, 170], [236, 60], [100, 14]), 'turned', 2);
  fan(
    tools,
    'second',
    C([330, 226], [282, 176], [246, 108], [180, 62]),
    C([300, 262], [214, 226], [176, 170], [118, 52]),
    10,
    0.1,
    5,
  );
  pen('first', swell(7, 0.6), C([424, 190], [452, 110], [520, 60], [572, -24]), 'turned', 2);
  fan(
    tools,
    'second',
    C([416, 178], [436, 116], [484, 62], [528, 16]),
    C([376, 200], [372, 130], [420, 50], [516, -14]),
    8,
    0.1,
    4.2,
  );
  // the tail
  fan(
    tools,
    'second',
    C([300, 280], [302, 286], [304, 290], [308, 296]),
    C([88, 262], [84, 300], [96, 344], [128, 384]),
    6,
    0.05,
    5,
  );
  // a gold throat
  for (let j = 0; j < 5; j++) {
    const [x, y] = [522 - 13 * j, 186 + 15 * j];
    pen('gold', swell(4), C([x, y], [x - 8, y + 7], [x - 20, y + 8], [x - 30 - 2 * j, y + 3]), 'turned', 9);
  }
}
