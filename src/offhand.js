// Offhand flourishing: birds and ferns drawn with a pointed pen, growing out of the last letter written.
// A pointed nib only opens when it is pulled, so every swell here is a pull: towards the writer, or along the
// stroke itself where the writer would have turned the page to make it.
import { wander } from './geometry.js';

const FINE = 0.075; // the thinnest line, in nib widths. Gold is thicker, and breaks up if it is any finer than this
const FINEGOLD = 0.115;
const OPENING = 0.5; // how far the pen travels while the tines open or close

// a run of cubic curves: a start, then two handles and an end for each
export function curve([x, y], ...rest) {
  const out = [[x, y]];
  for (let i = 0; i < rest.length; i += 3) {
    const [a, b, c, d] = [out.at(-1), rest[i], rest[i + 1], rest[i + 2]],
      n = Math.max(30, Math.ceil((Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(d[0] - b[0], d[1] - b[1])) / 5));
    for (let j = 1; j <= n; j++) {
      const t = j / n,
        s = 1 - t;
      out.push([0, 1].map((k) => a[k] * s ** 3 + 3 * b[k] * s * s * t + 3 * c[k] * s * t * t + d[k] * t ** 3));
    }
  }
  return out;
}
// a point part of the way along some points, and which way they are heading there
function along(points) {
  const far = [0];
  for (let i = 1; i < points.length; i++)
    far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return (t) => {
    const want = t * far.at(-1),
      i = Math.max(
        1,
        far.findIndex((d) => d >= want - 1e-9),
      ),
      [a, b] = [points[i - 1], points[i]],
      f = (want - far[i - 1]) / (far[i] - far[i - 1] || 1);
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[1] - a[1], b[0] - a[0])];
  };
}
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// How wide the line is at each point: open where the pen is pulled, fine where it is pushed or runs across.
// Both ends of every swell taper, because the tines take a little distance to open and to close
export function pulled(points, weight, fine, pull = [0, -1]) {
  const n = points.length,
    far = [0];
  for (let i = 1; i < n; i++)
    far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const want = points.map((_, i) => {
    const a = points[Math.max(0, i - 1)],
      b = points[Math.min(n - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      c = ((b[0] - a[0]) * pull[0] + (b[1] - a[1]) * pull[1]) / l,
      f = Math.min(1, Math.max(0, (c - 0.1) / 0.75));
    return f * f * (3 - 2 * f) * weight(far[i] / (far[n - 1] || 1));
  });
  // no swell grows or fades faster than the tines can move
  const steep = Math.max(...want) / Math.min(OPENING, 0.2 * far[n - 1]);
  want[0] = 0;
  for (let i = 1; i < n; i++) want[i] = Math.min(want[i], want[i - 1] + steep * (far[i] - far[i - 1]));
  want[n - 1] = 0;
  for (let i = n - 2; i >= 0; i--) want[i] = Math.min(want[i], want[i + 1] + steep * (far[i + 1] - far[i]));
  return want.map((w) => fine + w);
}

// ---- The drawings. Each is laid out around a box for the words, on a page measured in pixels with y downwards.
// `pen` draws a stroke; `from` is where the last letter leaves off, and `go` carries on from there

const always = (w) => () => w;
const swell = (w, peak = 0.5) => {
  const k = Math.log(0.5) / Math.log(peak);
  return (t) => w * Math.sin(Math.PI * t ** k) ** 1.3;
};

function swan({ pen, dot, go, vary }) {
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
    n = 10;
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
  for (let j = 0; j < 3; j++)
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

function swift({ pen, dot, go, vary }) {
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
    n = 13;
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

function peacock({ pen, dot, go, vary }) {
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
    long = 7,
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

function fern({ pen, dot, go, vary }) {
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
    n = 24;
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

// the box each drawing leaves for the words, and which edge of it they sit against
const DRAWINGS = {
  swan: { draw: swan, box: [87, 80, 553, 213], below: true },
  swift: { draw: swift, box: [124, 206, 656, 344], below: false },
  peacock: { draw: peacock, box: [94, 66, 580, 202], below: true },
  fern: { draw: fern, box: [112, 61, 688, 213], below: true },
};
export const growsFrom = (kind) => Object.hasOwn(DRAWINGS, kind);

// Where the pen leaves the last letter and which way it is going: the end of its exit stroke if it has one,
// or else the point furthest to the right
export function exit(strokes) {
  const end = Math.max(...strokes.map((s) => s.L)),
    last = strokes.filter((s) => s.L === end),
    out = last.filter((s) => s.flick).sort((a, b) => b.pts.at(-1)[0] - a.pts.at(-1)[0])[0];
  if (out) {
    const [a, b] = [out.pts.at(-6) || out.pts[0], out.pts.at(-1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (b[0] > a[0]) return { x: b[0], y: b[1], dx: (b[0] - a[0]) / l, dy: (b[1] - a[1]) / l };
  }
  const [x, y] = last.flatMap((s) => s.pts).reduce((a, b) => (b[0] > a[0] ? b : a));
  return { x, y, dx: 0.98, dy: 0.2 };
}

// The drawing for a sheet of lettering, in the order it would be drawn
export function offhand(p, letters) {
  const { draw, box, below } = DRAWINGS[p.ornament],
    all = letters.flatMap((s) => s.pts),
    xs = all.map((q) => q[0]),
    ys = all.map((q) => q[1]),
    [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
    // big enough that the words fit its box, with their last letter where the drawing starts
    k = Math.max((x1 - x0) / (box[2] - box[0]), (y1 - y0) / (box[3] - box[1])),
    put = ([x, y]) => [x1 + (x - box[2]) * k, below ? y0 - (y - box[3]) * k : y1 - (y - box[1]) * k],
    off = exit(letters),
    from = [box[2] + (off.x - x1) / k, below ? box[3] - (off.y - y0) / k : box[1] - (off.y - y1) / k],
    bold = Math.max(1, k / 0.06) ** 0.8, // a bigger drawing has a bolder line
    strokes = [];
  const add = (ink, stage, pts, extra) =>
    strokes.push({ ink, stage, pts, pointed: true, flick: true, sites: [], inOrder: true, ...extra });
  let stage = 1;
  const pen = (ink, weight, points, turned = null, when = stage) => {
    stage = when;
    const pts = points.filter((q, i) => !i || q[0] !== points[i - 1][0] || q[1] !== points[i - 1][1]).map(put),
      [a, b] = [pts[0], pts.at(-1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      pull = turned ? [(b[0] - a[0]) / l, (b[1] - a[1]) / l] : [-0.17, -0.985],
      wide = pulled(pts, (t) => weight(t) * k, (ink === 'gold' ? FINEGOLD : FINE) * bold, pull);
    add(
      ink,
      when,
      pts.map(([x, y], i) => [x, y, 0, 0.4, wide[i]]),
      { pull },
    );
  };
  const dot = (ink, x, y, r, when = stage) => {
    const [a, b] = put([x, y]),
      R = Math.max(r * k, 0.13);
    add(
      ink,
      when,
      Array.from({ length: 25 }, (_, i) => {
        const t = i / 24;
        return [a, b + R * (1 - 2 * t), 0, 0, 2 * R * Math.sqrt(Math.max(0.02, 1 - (2 * t - 1) ** 2))];
      }),
      { dot: true, flick: false },
    );
  };
  // carry on from the letter in the direction its last stroke was going
  const go = (handle, to) => {
    const reach = 0.3 * Math.hypot(to[0] - from[0], to[1] - from[1]);
    return curve(from, [from[0] + off.dx * reach, from[1] - off.dy * reach], handle, to);
  };
  draw({ pen, dot, go, vary: (i) => wander(i, p.arrange + 90) });
  strokes.sort((a, b) => a.stage - b.stage);
  return { strokes, placed: [{ name: p.ornament, x: strokes[0].pts[0][0], y: strokes[0].pts[0][1] }] };
}
