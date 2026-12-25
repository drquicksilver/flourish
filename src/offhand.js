// Offhand flourishing: birds and ferns drawn with a pointed pen, growing out of the last letter written.
// A pointed nib only opens when it is pulled, so every swell here is a pull: towards the writer, or along the
// stroke itself where the writer would have turned the page to make it.
import { chain, corners, lace, seal } from './borders.js';
import { butterfly, hummingbird, koi, peacock, swan, swift } from './creatures.js';
import { heart, nautilus, windrose } from './curios.js';
import { wander } from './geometry.js';
import { barley, blossom, fern, grapes, olive, roses } from './plants.js';
import { curve } from './strokes.js';

const FINE = 0.075; // the thinnest line, in nib widths. Gold is thicker, and breaks up if it is any finer than this
const FINEGOLD = 0.115;
const OPENING = 0.5; // how far the pen travels while the tines open or close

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

// the box each drawing leaves for the words, and which edge of it they sit against
const DRAWINGS = {
  swan: { draw: swan, box: [87, 80, 553, 213], below: true },
  swift: { draw: swift, box: [124, 206, 656, 344], below: false },
  peacock: { draw: peacock, box: [94, 66, 580, 202], below: true },
  fern: { draw: fern, box: [112, 61, 688, 213], below: true },
  blossom: { draw: blossom, box: [190, 192, 700, 340], below: false },
  butterfly: { draw: butterfly, box: [90, 160, 540, 312], below: true },
  barley: { draw: barley, box: [112, 61, 688, 213], below: true },
  koi: { draw: koi, box: [130, 61, 706, 200], below: true },
  roses: { draw: roses, box: [112, 61, 688, 213], below: true },
  grapes: { draw: grapes, box: [60, 180, 560, 330], below: true },
  heart: { draw: heart, box: [112, 50, 688, 204], below: true },
  windrose: { draw: windrose, box: [60, 180, 540, 330], below: true },
  hummingbird: { draw: hummingbird, box: [60, 190, 530, 340], below: true },
  nautilus: { draw: nautilus, box: [60, 180, 540, 330], below: true },
  olive: { draw: olive, box: [250, 130, 650, 262], centred: true }, // round the words, not out of them
};
// borders go round the words or beside them, and take their measure from them
const BORDERS = { chain, seal, corners, lace };
export const joins = (kind) => growsFrom(kind) && !BORDERS[kind] && !DRAWINGS[kind].centred;
export const growsFrom = (kind) => Object.hasOwn(DRAWINGS, kind) || Object.hasOwn(BORDERS, kind);

// Where the pen leaves the last letter and which way it is going: the end of its exit stroke if it has one,
// or else the point furthest to the right
export function exit(strokes) {
  const end = Math.max(...strokes.map((s) => s.L)),
    // script runs many letters into one stroke, and goes back for dots and bars, but marks where the word ran out
    ran = strokes.filter((s) => s.sites?.some((site) => site.kind === 'end' && site.letter >= end)),
    last = ran.length ? ran : strokes.filter((s) => s.L === end),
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
  const border = BORDERS[p.ornament],
    { draw, box, below, centred } = border ? { draw: border, box: [0, 0, 0, 0], centred: true } : DRAWINGS[p.ornament],
    all = letters.flatMap((s) => s.pts),
    xs = all.map((q) => q[0]),
    ys = all.map((q) => q[1]),
    [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
    // big enough for the words. A second line needn't double the drawing, unless it goes all the way round them
    rows = 1 + Math.max(...letters.map((q) => q.row || 0)),
    k = border
      ? p.xh / 70
      : Math.max((x1 - x0) / (box[2] - box[0]), (y1 - y0) / (centred ? 1 : rows ** 0.7) / (box[3] - box[1])),
    // where the words' box and the words themselves are held together
    [bx, by, wx, wy] = centred
      ? [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2, (x0 + x1) / 2, (y0 + y1) / 2]
      : [box[2], below ? box[3] : box[1], x1, below ? y0 : y1],
    put = ([x, y]) => [wx + (x - bx) * k, wy - (y - by) * k],
    off = exit(letters),
    from = [bx + (off.x - wx) / k, by - (off.y - wy) / k],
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
  draw({ pen, dot, go, w: (x1 - x0) / k, h: (y1 - y0) / k, vary: (i) => wander(i, p.arrange + 90) });
  strokes.sort((a, b) => a.stage - b.stage);
  return { strokes, placed: [{ name: p.ornament, x: strokes[0].pts[0][0], y: strokes[0].pts[0][1] }] };
}
