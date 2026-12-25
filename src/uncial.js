// Uncial: a round insular book hand, written with a broad nib held nearly flat.
// One set of letters does for both sizes: a capital is the same letter written larger with the same nib.
// Coordinates are upright, in nib widths, with the baseline at 0.
import { nibAngle, nibCorners, wander } from './geometry.js';
import { smooth } from './script.js';

export const FLAT = -20; // how much flatter the nib is held than for italic, in degrees
const LARGE = 1.36;

// Each letter is a list of strokes, and each stroke a list of points for a curve to pass through.
// x is in letter heights; y runs from 0, with the nib resting on the line, to 1, just under the top.
// A null starts a corner: the curve before it and the curve after it meet there at an angle
// prettier-ignore
const stem = (x, top, foot = 0) => [[x - 0.17, top - 0.09], [x - 0.05, top - 0.03], [x, top], null, [x + 0.01, (top + foot) / 2], [x, foot]];
// a stem that turns along the line at its foot
// prettier-ignore
const hook = (x, top) => [[x - 0.17, top - 0.09], [x - 0.05, top - 0.03], [x, top], null, [x + 0.01, 0.55], [x + 0.02, 0.2], [x + 0.12, 0], [x + 0.29, 0.09]];
// the arch of h, m and n: its last leg draws inwards, then steps off to the right
// prettier-ignore
const arch = (x, w) => [[x, 0.66], [x + 0.12, 0.88], [x + w * 0.52, 1], [x + w, 0.7], [x + w * 0.96, 0.3], [x + w * 0.8, 0.02], null, [x + w * 0.98, 0.0], [x + w * 1.2, 0.05]];
const LEFT = [[0.5, 1], [0.22, 0.86], [0.1, 0.5], [0.2, 0.13], [0.44, 0], [0.76, 0.2]]; // prettier-ignore
const HOOKED = [[0.32, 0.94], [0.54, 1], [0.7, 0.86], [0.6, 0.66]]; // prettier-ignore

// prettier-ignore
const FORMS = {
  a: [[[0.04, 0.8], [0.12, 0.94], [0.28, 1], [0.44, 0.78], [0.58, 0.32], [0.7, 0.02], [0.86, 0.08]], [[0.5, 0.6], [0.24, 0.5], [0.1, 0.22], [0.24, 0], [0.46, 0.12], [0.58, 0.32]]],
  b: [[[-0.03, 1.4], [0.09, 1.46], [0.14, 1.49], null, [0.14, 0.9], [0.14, 0.3], [0.24, 0.05], [0.42, 0]], [[0.15, 0.68], [0.26, 0.9], [0.44, 1], [0.7, 0.6], [0.6, 0.14], [0.36, 0]]],
  c: [LEFT, HOOKED],
  d: [[[0.52, 0.94], [0.24, 0.84], [0.1, 0.44], [0.2, 0.1], [0.4, 0]], [[0.0, 1.34], [0.16, 1.42], [0.44, 1.16], [0.7, 0.62], [0.62, 0.16], [0.38, 0]]],
  e: [LEFT, HOOKED, [[0.14, 0.52], [0.45, 0.53], [0.78, 0.56]]],
  f: [[[0.0, 0.92], [0.12, 0.97], [0.17, 1], null, [0.18, 0.3], [0.16, -0.4]], [[0.17, 0.74], [0.3, 0.94], [0.48, 1], [0.7, 0.9]], [[0.04, 0.46], [0.35, 0.47], [0.64, 0.5]]],
  g: [[[0.5, 1], [0.22, 0.86], [0.1, 0.5], [0.2, 0.13], [0.42, 0], [0.7, 0.16]], HOOKED, [[0.42, 0.44], [0.56, 0.47], [0.73, 0.5], null, [0.74, 0.1], [0.66, -0.22], [0.42, -0.4], [0.16, -0.34]]],
  h: [stem(0.14, 1.49), arch(0.15, 0.58)],
  i: [hook(0.17, 1), 'dot'],
  j: [[[0.02, 0.91], [0.14, 0.97], [0.19, 1], null, [0.2, 0.5], [0.2, 0], [0.08, -0.32], [-0.16, -0.36]], 'dot'],
  k: [stem(0.14, 1.49), [[0.66, 0.98], [0.44, 0.76], [0.18, 0.5]], [[0.28, 0.58], [0.46, 0.28], [0.62, 0.04], [0.84, 0.08]]],
  l: [hook(0.17, 1.49)],
  m: [[[0.6, 0.88], [0.44, 1], [0.18, 0.78], [0.1, 0.38], [0.24, 0]], [[0.6, 1], null, [0.61, 0.5], [0.6, 0]], arch(0.61, 0.5)],
  n: [stem(0.14, 1), arch(0.15, 0.58)],
  o: [[[0.48, 1], [0.22, 0.88], [0.1, 0.48], [0.2, 0.12], [0.42, 0]], [[0.38, 0.98], [0.6, 0.92], [0.76, 0.54], [0.66, 0.13], [0.38, 0]]],
  p: [stem(0.14, 1, -0.42), [[0.15, 0.68], [0.26, 0.9], [0.44, 1], [0.7, 0.6], [0.6, 0.14], [0.36, 0], [0.16, 0.08]]],
  q: [[[0.7, 0.9], [0.44, 1], [0.2, 0.84], [0.1, 0.44], [0.22, 0.06], [0.42, 0.02], [0.68, 0.26]], [[0.7, 0.98], null, [0.71, 0.3], [0.7, -0.42]]],
  r: [stem(0.14, 1), [[0.15, 0.78], [0.28, 0.95], [0.46, 1], [0.66, 0.78], [0.5, 0.53], [0.2, 0.46]], [[0.34, 0.5], [0.5, 0.26], [0.66, 0.03], [0.88, 0.08]]],
  s: [[[0.36, 0.94], [0.54, 1], [0.64, 0.92], [0.62, 0.76]], [[0.48, 0.99], [0.26, 0.92], [0.17, 0.74], [0.36, 0.55], [0.6, 0.36], [0.6, 0.1], [0.36, 0], [0.12, 0.05], [0.0, 0.22]]],
  t: [[[0.0, 0.84], [0.1, 0.96], [0.24, 0.98], [0.56, 0.95], [0.9, 1.02], 'steep'], [[0.44, 0.94], [0.26, 0.74], [0.17, 0.4], [0.28, 0.1], [0.5, 0], [0.82, 0.21]]],
  u: [[[-0.03, 0.91], [0.09, 0.97], [0.14, 1], null, [0.13, 0.6], [0.16, 0.2], [0.34, 0], [0.54, 0.1], [0.7, 0.32]], hook(0.7, 1)],
  v: [[[-0.05, 0.9], [0.06, 0.97], [0.12, 1], null, [0.22, 0.6], [0.4, 0]], [[0.58, 0.97], [0.72, 1], [0.7, 0.62], [0.42, 0]]],
  w: [[[-0.04, 0.84], [0.05, 0.98], [0.32, 1], null, [0.18, 0.74], [0.12, 0.4], [0.24, 0.06], [0.46, 0], [0.7, 0.2], [0.78, 0.36]], [[0.62, 0.97], [0.8, 1], null, [0.76, 0.66], [0.8, 0.26], [0.96, 0.02], [1.12, 0]], [[1.1, 0.88], [1.22, 1], [1.38, 0.94], [1.5, 0.62], [1.38, 0.2], [1.06, 0]]],
  x: [[[-0.02, 0.88], [0.1, 0.99], [0.24, 0.84], [0.5, 0.2], [0.64, 0.01], [0.78, 0.1]], [[0.74, 1], [0.38, 0.48], [0.02, 0]]],
  y: [[[-0.05, 0.9], [0.06, 0.97], [0.12, 1], null, [0.24, 0.56], [0.42, 0.06]], [[0.62, 0.97], [0.76, 1], [0.7, 0.56], [0.42, -0.02], [0.18, -0.38], [-0.04, -0.4]]],
  z: [[[0.02, 0.84], [0.12, 0.97], [0.4, 0.95], [0.72, 1]], [[0.68, 0.96], [0.36, 0.5], [0.04, 0.04]], [[0.02, 0.02], [0.3, 0.05], [0.54, 0], [0.76, 0.12]]],
  "'": [[[0.04, 1.3], [0.12, 1.27], [0.14, 1.12], [0.02, 0.92]]],
};
export const UNCIAL_LETTERS = Object.keys(FORMS).join('') + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// the strokes of one letter: points with a nib turn, and in the last place how much more or less ink they get
function letter(p, ch, seed) {
  const large = ch >= 'A' && ch <= 'Z',
    form = FORMS[ch.toLowerCase()],
    X = p.xh,
    rest = Math.sin(nibAngle(p, FLAT)) / 2, // from the middle of the nib to its lowest corner
    tallest = Math.max(...form.flat().map((q) => (Array.isArray(q) ? q[1] : 0))),
    grow = large ? (tallest > 1.1 ? 1.14 : LARGE * (p.cap / 1.42)) : 1,
    H = X * grow - 2 * rest,
    wide = X * (p.width / 0.54) * (1 + (grow - 1) * 0.75);
  const place = ([x, y]) => [x * wide, rest + (y > 1 && !large ? H + (y - 1) * X * (p.asc / 0.78) : y * H)];
  return form
    .filter((stroke) => stroke !== 'dot' || !large) // a capital I has no dot
    .map((stroke, n) => {
      let pts,
        turn = FLAT;
      if (stroke === 'dot') {
        // a diamond: the nib turned to the diagonal and drawn its own width
        const [x, y] = place([ch === 'j' ? 0.2 : 0.17, 1.34]);
        turn = 0;
        pts = Array.from({ length: 13 }, (_, i) => [x - 0.33 + (0.66 * i) / 12, y + 0.33 - (0.66 * i) / 12]);
      } else {
        if (stroke.includes('steep')) turn = FLAT + 14;
        const runs = [[]];
        for (const q of stroke) {
          if (q === null) runs.push([runs.at(-1).at(-1)]);
          else if (q !== 'steep') runs.at(-1).push(place(q));
        }
        pts = runs.flatMap((run, i) => (i ? smooth(run) : run.length > 1 ? [run[0], ...smooth(run)] : run));
      }
      // a wash is never even: each stroke starts paler, and somewhere on the way down the ink gathers
      const line = X * (0.42 + 0.25 * wander(seed * 7 + n, 21)),
        tone = 0.16 * wander(seed * 5 + n, 22);
      return pts.map(([x, y]) => {
        const low = Math.min(1, Math.max(0, (line - y) / 0.25 + 0.5));
        return [x, y, turn, 0, 0, p.wash * (tone - 0.28 + 0.75 * low)];
      });
    });
}

// ---- Spacing: the same white between any two letters, however round they are
const BINS = 24, // from the line to the top of a small letter
  TALL = 42; // and on up past the ascenders
// Works for any broad-nib hand: letter(p, character, seed) gives its strokes. white is how much to leave between
// letters on average, and near the least anywhere, in letter heights
export function spacer(letter, { white: want, near: least }) {
  function profile(p, ch) {
    const strokes = letter(p, ch, 1),
      left = Array(TALL).fill(1e3),
      right = Array(TALL).fill(-1e3);
    for (const s of strokes) {
      const nib = nibCorners(nibAngle(p, s[0][2]));
      for (const [x, y] of s)
        for (const [a, b] of nib) {
          const bin = Math.floor(((y + b) / p.xh) * BINS);
          if (bin < 0 || bin >= TALL) continue;
          const k = bin;
          left[k] = Math.min(left[k], x + a);
          right[k] = Math.max(right[k], x + a);
        }
    }
    return { left, right };
  }

  let cache = {},
    cacheKey = '';
  // from one letter's origin to the next
  function advance(p, a, b) {
    const key = [p.angle, p.xh, p.width, p.asc, p.cap, p.space].join();
    if (key !== cacheKey) [cache, cacheKey] = [{}, key];
    if (cache[a + b]) return cache[a + b];
    const X = p.xh,
      A = profile(p, a),
      B = profile(p, b),
      // an apostrophe has only its own height to go by
      bins = [...Array(BINS).keys()],
      reach = Math.max(...A.right.slice(0, BINS + 6)),
      from = Math.min(...B.left.slice(0, BINS + 6));
    const white = (adv) =>
      bins.reduce(
        (sum, k) =>
          sum + Math.min(0.4 * X, Math.min(B.left[k], from + 0.4 * X) + adv - Math.max(A.right[k], reach - 0.4 * X)),
        0,
      ) / BINS;
    let near = -1e3;
    for (let k = 0; k < TALL; k++)
      for (const d of [-1, 0, 1]) if (k + d >= 0 && k + d < TALL) near = Math.max(near, A.right[k] - B.left[k + d]);
    let adv = Math.max(near + least * X, reach - from - 0.42 * X);
    while (white(adv) < want * X * p.space) adv += 0.005 * X;
    return (cache[a + b] = adv);
  }

  function setWord(p, text, first = 0) {
    const strokes = [];
    let x = -Math.min(...profile(p, text[0]).left);
    [...text].forEach((ch, i, all) => {
      for (const s of letter(p, ch, first + i))
        strokes.push({ pts: s.map(([a, ...rest]) => [x + a, ...rest]), L: first + i, sites: [] });
      if (i + 1 < all.length) x += advance(p, ch, all[i + 1]);
    });
    return { strokes, w: x + Math.max(...profile(p, text.at(-1)).right), text, first };
  }
  return { advance, setWord };
}
const spacing = spacer(letter, { white: 0.215, near: 0.06 });
export const { advance, setWord } = spacing;

export const wordGap = (p) => 0.42 * p.xh * p.space;
