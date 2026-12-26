// Figures, punctuation and the ampersand. The hands draw their own letters; this module writes everything else between
// them, with the pen each hand holds: a broad nib at the hand's own angle, a pointed one that is pressed, or the even
// weights of deco. Small-letter hands have old-style figures, which rise and hang like letters do. The two hands that
// are all capitals have figures as tall as their capitals.
import { nibAngle, nibCorners, wander } from './geometry.js';
import { smooth } from './script.js';

export const SIGNS = '0123456789&⁊.,:;!?¡¿…-–—()“”„«»+=×%°*£€$';
export const isSign = (ch) => !!ch && SIGNS.includes(ch);
// signs that stand before a word without being its first letter
export const isPoint = (ch) => isSign(ch) && !/[0-9&⁊£€$]/.test(ch);

// ---- The pens

const PENS = {
  italic: { turn: 0, wide: 0.92, amp: 1.32, mark: 1.4 },
  chancery: { turn: -8, wide: 0.9, amp: 1.34, mark: 1.4 },
  book: { turn: -13, wide: 1, amp: 1.32, mark: 1.4 },
  uncial: { turn: -20, wide: 1.05, amp: 1.24, mark: 1.25 },
  black: { turn: -3, wide: 0.92, amp: 1.34, mark: 1.42 },
  roman: { turn: -21, wide: 1, lining: true },
  deco: { wide: 0.74, lining: true, weights: true },
  script: { wide: 1, lining: 1.55, pressed: true, amp: 1.6, mark: 1.6 },
};
const penOf = (p) => PENS[p.hand] || PENS.italic;

// ---- The shapes. x is in heights of a small letter (or of the figure, where all are one height), y from 0 at the foot
// of the shape to 1 at its top

const r = (...path) => ({ path, round: true });
const l = (...path) => ({ path });
const bar = (...path) => ({ path, bar: true });
const taper = (...path) => ({ path, taper: true }); // to a hairline
// a small ring, too small for the whole width of the nib
const ring = (x, y, rx, ry) => ({ ...r(...Array.from({ length: 13 }, (_, i) => [x + rx * Math.cos(2 + (i / 12) * 2 * Math.PI), y + ry * Math.sin(2 + (i / 12) * 2 * Math.PI)])), fine: true }); // prettier-ignore
const dot = (x, y) => ({ dot: [x, y] }); // y is in nibs from the line
const comma = (x, y, flip) => ({ comma: [x, y], flip });

// where each figure sits: x-height, hanging below the line, or rising above it
const SITS = { 0: 'low', 1: 'low', 2: 'low', 3: 'hangs', 4: 'hangs', 5: 'hangs', 6: 'rises', 7: 'hangs', 8: 'rises', 9: 'hangs' }; // prettier-ignore

// prettier-ignore
const FIGURES = {
  0: [r([0.44, 1], [0.2, 0.9], [0.07, 0.5], [0.18, 0.1], [0.42, 0]), r([0.4, 1], [0.66, 0.92], [0.78, 0.52], [0.66, 0.1], [0.4, 0])],
  1: [l([0.02, 0.8], [0.22, 1]), l([0.22, 1], [0.22, 0])],
  2: [r([0.06, 0.74], [0.18, 0.95], [0.38, 1], [0.56, 0.88], [0.56, 0.64], [0.36, 0.32], [0.06, 0.03]), bar([0.06, 0.02], [0.68, 0.02])],
  3: [r([0.06, 0.85], [0.2, 0.98], [0.38, 1], [0.54, 0.88], [0.5, 0.7], [0.34, 0.59], [0.2, 0.56]), r([0.24, 0.57], [0.48, 0.54], [0.64, 0.38], [0.6, 0.16], [0.38, 0.01], [0.02, 0.04])],
  4: [l([0.54, 1], [0.02, 0.36]), bar([0.02, 0.36], [0.84, 0.36]), l([0.55, 0.72], [0.55, 0])],
  5: [l([0.16, 0.98], [0.12, 0.6]), r([0.12, 0.58], [0.34, 0.63], [0.56, 0.52], [0.62, 0.3], [0.48, 0.09], [0.26, 0], [0.0, 0.03]), bar([0.16, 0.98], [0.6, 0.98])],
  6: [r([0.62, 1], [0.36, 0.87], [0.14, 0.6], [0.07, 0.3], [0.17, 0.06], [0.4, 0]), r([0.13, 0.46], [0.36, 0.63], [0.6, 0.55], [0.7, 0.32], [0.62, 0.09], [0.38, 0])],
  7: [bar([0.04, 0.98], [0.68, 0.98]), r([0.68, 0.98], [0.48, 0.62], [0.32, 0.3], [0.25, 0])],
  8: [r([0.6, 0.88], [0.4, 1], [0.17, 0.9], [0.15, 0.73], [0.36, 0.57], [0.6, 0.41], [0.68, 0.2], [0.56, 0.04], [0.38, 0]), r([0.4, 0], [0.16, 0.05], [0.07, 0.22], [0.2, 0.42], [0.42, 0.57], [0.6, 0.74], [0.6, 0.88])],
  9: [r([0.4, 1], [0.16, 0.92], [0.07, 0.7], [0.16, 0.46], [0.38, 0.4], [0.62, 0.54]), r([0.36, 1], [0.6, 0.92], [0.7, 0.68], [0.62, 0.38], [0.42, 0.13], [0.14, 0])],
};
// written without lifting, so that the pen comes down heavily on one side and goes up lightly on the other
// prettier-ignore
const RUNNING = {
  0: [r([0.42, 1], [0.18, 0.88], [0.07, 0.46], [0.2, 0.06], [0.36, 0], [0.54, 0.12], [0.66, 0.54], [0.58, 0.9], [0.4, 1])],
  1: [r([0.02, 0.72], [0.14, 0.84], [0.25, 1]), l([0.25, 1], [0.25, 0])],
  2: [r([0.1, 0.76], [0.14, 0.92], [0.34, 1], [0.54, 0.88], [0.52, 0.62], [0.3, 0.28], [0.06, 0.03], [0.16, 0.12], [0.32, 0.06], [0.5, 0], [0.66, 0.12])],
  3: [r([0.1, 0.84], [0.2, 0.97], [0.36, 1], [0.52, 0.87], [0.48, 0.66], [0.28, 0.55], [0.5, 0.48], [0.58, 0.26], [0.46, 0.05], [0.24, 0], [0.06, 0.1], [0.08, 0.2])],
  4: [{ ...r([0.36, 1], [0.26, 0.7], [0.06, 0.34], [0.3, 0.38], [0.68, 0.34]), fine: true }, l([0.58, 0.68], [0.52, 0])],
  5: [r([0.2, 0.96], [0.17, 0.74], [0.13, 0.54], [0.3, 0.62], [0.5, 0.52], [0.56, 0.28], [0.44, 0.06], [0.22, 0], [0.05, 0.1], [0.07, 0.2]), r([0.2, 0.96], [0.36, 0.92], [0.5, 0.96], [0.62, 1.04])],
  6: [r([0.6, 0.9], [0.46, 1], [0.24, 0.82], [0.09, 0.42], [0.16, 0.06], [0.34, 0], [0.54, 0.14], [0.58, 0.38], [0.44, 0.52], [0.26, 0.46], [0.13, 0.28])],
  7: [r([0.1, 0.8], [0.14, 0.95], [0.3, 0.98], [0.46, 0.92], [0.64, 1]), r([0.64, 1], [0.46, 0.66], [0.3, 0.32], [0.26, 0])],
  8: [r([0.58, 0.86], [0.42, 1], [0.2, 0.9], [0.2, 0.7], [0.4, 0.52], [0.56, 0.3], [0.48, 0.05], [0.28, 0], [0.1, 0.14], [0.16, 0.38], [0.38, 0.56], [0.56, 0.74], [0.58, 0.86])],
  9: [r([0.56, 0.86], [0.42, 1], [0.18, 0.88], [0.12, 0.62], [0.26, 0.5], [0.46, 0.6], [0.6, 0.88], [0.62, 0.98]), r([0.62, 0.98], [0.56, 0.6], [0.44, 0.2], [0.24, 0], [0.08, 0.08])],
};
// textura has corners where other hands have curves
// prettier-ignore
const BROKEN = {
  0: [l([0.4, 1.02], [0.08, 0.8], [0.08, 0.2], [0.4, -0.02]), l([0.36, 1.02], [0.72, 0.8], [0.72, 0.2], [0.4, -0.02])],
  2: [l([0.04, 0.76], [0.28, 1.02], [0.58, 0.82], [0.58, 0.6], [0.06, 0.04]), r([0.06, 0.04], [0.26, 0.12], [0.46, 0.0], [0.72, 0.12])],
  3: [l([0.04, 0.86], [0.28, 1.01], [0.56, 0.88], [0.56, 0.72], [0.24, 0.57]), l([0.24, 0.57], [0.64, 0.45], [0.64, 0.17], [0.3, 0], [0.02, 0.08])],
  6: [r([0.66, 1], [0.32, 0.86], [0.1, 0.6]), l([0.1, 0.62], [0.08, 0.14], [0.38, -0.01]), l([0.12, 0.48], [0.4, 0.64], [0.7, 0.5], [0.7, 0.15], [0.38, -0.01])],
  8: [l([0.62, 0.86], [0.38, 1.01], [0.14, 0.86], [0.14, 0.72], [0.68, 0.38], [0.68, 0.14], [0.38, -0.01]), l([0.4, -0.01], [0.08, 0.14], [0.08, 0.36], [0.62, 0.72], [0.62, 0.86])],
  9: [l([0.38, 1.01], [0.08, 0.86], [0.08, 0.54], [0.36, 0.4], [0.64, 0.54]), l([0.36, 1.01], [0.7, 0.85], [0.7, 0.42]), r([0.7, 0.44], [0.48, 0.14], [0.12, 0])],
};

// and deco likes whole stems
// prettier-ignore
const BUILT = {
  1: [l([0.0, 0.84], [0.21, 0.985]), l([0.24, 1], [0.24, 0])],
  4: [l([0.5, 0.99], [0.03, 0.31]), bar([0.0, 0.31], [0.8, 0.31]), l([0.56, 1], [0.56, 0])],
  5: [l([0.14, 1], [0.14, 0.55]), bar([0.14, 1], [0.6, 1]), r([0.12, 0.55], [0.34, 0.62], [0.56, 0.53], [0.64, 0.32], [0.54, 0.1], [0.32, 0], [0.08, 0.08], [0.02, 0.2])],
};

// prettier-ignore
const AMPERSANDS = {
  // the letters of `et`, still nearly readable: an e that runs up into a t
  et: [r([0.6, 0.85], [0.44, 0.99], [0.2, 0.94], [0.16, 0.74], [0.42, 0.56]), r([0.4, 0.57], [0.14, 0.45], [0.05, 0.2], [0.2, 0.01], [0.46, 0.04], [0.72, 0.34], [0.94, 0.84]), r([0.94, 0.84], [0.9, 0.4], [0.94, 0.08], [1.06, 0], [1.24, 0.13]), bar([0.72, 0.6], [1.24, 0.6])],
  // and the form that grew from it
  round: [r([0.92, 0], [0.66, 0.26], [0.36, 0.6], [0.24, 0.84], [0.36, 1], [0.52, 0.95], [0.56, 0.8], [0.42, 0.62], [0.18, 0.44], [0.07, 0.24], [0.16, 0.05], [0.36, 0], [0.6, 0.1], [0.76, 0.3], [0.84, 0.5]), bar([0.7, 0.5], [0.96, 0.5])],
  running: [r([0.98, 0.1], [0.82, 0], [0.62, 0.14], [0.36, 0.56], [0.28, 0.84], [0.42, 1], [0.56, 0.9], [0.48, 0.7], [0.22, 0.5], [0.06, 0.24], [0.18, 0.02], [0.42, 0.02], [0.68, 0.24], [0.8, 0.48], [0.96, 0.52])],
};

// ---- How each sign is made: [bottom, top, strokes], in heights of a small letter
function form(p, ch) {
  const pen = penOf(p),
    high = pen.lining === true ? (p.hand === 'deco' ? 0.96 * p.cap : 1 + 0.4 * (p.cap - 1)) : pen.lining || 1,
    tall = pen.mark || high,
    X = p.xh,
    own = p.hand === 'black' ? BROKEN[ch] : p.hand === 'script' ? RUNNING[ch] : p.hand === 'deco' ? BUILT[ch] : null;
  // figures of one height are as wide as they are tall, near enough
  if (/[0-9]/.test(ch)) {
    const shape = own || FIGURES[ch];
    if (pen.lining) return [0, high, shape, 0.8 * high];
    const rise = 0.5 * (p.asc / 0.78);
    return SITS[ch] === 'low' ? [0, 1, shape] : SITS[ch] === 'rises' ? [0, 1 + rise, shape] : [-rise * 0.92, 1, shape];
  }
  if (ch === '&') {
    const shape = AMPERSANDS[p.hand === 'script' ? 'running' : pen.lining ? 'round' : 'et'],
      h = pen.amp || high;
    return [0, h, shape, pen.lining === true ? high * 0.86 : h * 0.78];
  }
  // the scribes' short `and`, which Irish still uses
  if (ch === '⁊') return pen.lining ? [0, high, [bar([0.04, 0.72], [0.6, 0.72]), r([0.6, 0.72], [0.48, 0.4], [0.4, 0])], 0.8 * high] : [-0.42, 1, [bar([0.02, 0.98], [0.66, 0.98]), r([0.66, 0.98], [0.56, 0.5], [0.44, 0])]]; // prettier-ignore
  const up = (y) => y * (tall * X); // for dots and commas, which are in nibs
  const pair = pen.weights || pen.pressed ? 0.36 : 0.32;
  const S = {
    '.': [dot(0, 0)],
    '…': [dot(0, 0), dot(0.42, 0), dot(0.84, 0)],
    ':': [dot(0, 0.56 * X), dot(0, 0)],
    ',': [comma(0, 0)],
    ';': [dot(0, 0.56 * X), comma(0, 0)],
    '“': [comma(0, up(0.8), true), comma(pair, up(0.8), true)],
    '”': [comma(0, up(0.8)), comma(pair, up(0.8))],
    '„': [comma(0, 0), comma(pair, 0)],
    '!': [taper([0.02, 1], [0, 0.27]), dot(0, 0)],
    '?': [r([-0.24, 0.8], [-0.12, 0.97], [0.08, 1], [0.27, 0.88], [0.24, 0.68], [0.06, 0.5], [0.0, 0.29]), dot(0, 0)],
    '(': [r([0.3, 1.02], [0.1, 0.78], [0.04, 0.45], [0.1, 0.12], [0.3, -0.12])],
    ')': [r([0, 1.02], [0.2, 0.78], [0.26, 0.45], [0.2, 0.12], [0, -0.12])],
  };
  if (S[ch]) return [0, tall, S[ch]];
  if (ch === '¡' || ch === '¿') {
    // the same signs stood on their heads, hanging a little below the line
    const low = pen.lining === true ? 0 : -0.36,
      over = (tall + 2 * low) * X;
    return [low, tall + low, S[ch === '¡' ? '!' : '?'].map((s) => s.dot ? dot(-s.dot[0], over - 2 * low * X + low * X - 1) : { ...s, path: s.path.map(([x, y]) => [-x, 1 - y]) })]; // prettier-ignore
  }
  const mid = pen.lining === true ? 0.5 * high : 0.52;
  const M = {
    '-': [mid, mid + 1, [bar([0, 0], [0.4, 0])]],
    '–': [mid, mid + 1, [bar([0, 0], [0.78, 0])]],
    '—': [mid, mid + 1, [bar([0, 0], [1.3, 0])]],
    '=': [mid, mid + 1, [bar([0, 0.16], [0.62, 0.16]), bar([0, -0.16], [0.62, -0.16])]],
    '+': [mid, mid + 1, [bar([0, 0], [0.7, 0]), l([0.35, 0.35], [0.35, -0.35])]],
    '×': [mid, mid + 1, [l([0.02, 0.26], [0.52, -0.26]), l([0.52, 0.26], [0.02, -0.26])]],
    '«': [mid, mid + 1, [l([0.26, 0.26], [0, 0], [0.26, -0.26]), l([0.58, 0.26], [0.32, 0], [0.58, -0.26])]],
    '»': [mid, mid + 1, [l([0, 0.26], [0.26, 0], [0, -0.26]), l([0.32, 0.26], [0.58, 0], [0.32, -0.26])]],
    '*': [tall * 0.78, tall * 0.78 + 1, [l([0.2, 0.22], [0.2, -0.22]), l([0, 0.12], [0.4, -0.12]), l([0.4, 0.12], [0, -0.12])]], // prettier-ignore
    '°': [tall * 0.8, tall * 0.8 + 1, [ring(0.16, 0, 0.16, 0.16)]],
  };
  if (M[ch]) return M[ch];
  const h = pen.lining === true ? high : pen.lining || 1.3;
  const T = {
    '%': [ring(0.23, 0.76, 0.19, 0.22), { ...l([0.92, 1], [0.18, 0]), thin: true }, ring(0.86, 0.23, 0.19, 0.22)],
    '£': [r([0.66, 0.84], [0.54, 0.98], [0.36, 0.96], [0.24, 0.76], [0.28, 0.4], [0.22, 0.14], [0.06, 0.02]), r([0.06, 0.02], [0.26, 0.09], [0.48, 0], [0.74, 0.12]), bar([0.04, 0.46], [0.54, 0.46])], // prettier-ignore
    '€': [r([0.76, 0.86], [0.52, 1], [0.24, 0.84], [0.14, 0.5], [0.24, 0.14], [0.52, 0], [0.78, 0.13]), bar([0, 0.6], [0.6, 0.6]), bar([0, 0.4], [0.56, 0.4])], // prettier-ignore
    $: [r([0.62, 0.8], [0.42, 0.92], [0.16, 0.84], [0.14, 0.66], [0.38, 0.5], [0.62, 0.34], [0.58, 0.14], [0.34, 0.07], [0.06, 0.2]), { ...l([0.38, 1.06], [0.38, -0.07]), thin: true }], // prettier-ignore
  };
  return [0, h, T[ch], 0.76 * h];
}

// ---- Drawing

const between = (path, step = 0.1) =>
  path.flatMap((q, i) => {
    if (!i) return [q];
    const a = path[i - 1],
      n = Math.max(2, Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / step));
    return Array.from({ length: n }, (_, j) => [a[0] + ((q[0] - a[0]) * (j + 1)) / n, a[1] + ((q[1] - a[1]) * (j + 1)) / n]); // prettier-ignore
  });
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));

export function drawSign(p, ch, seed) {
  const pen = penOf(p),
    X = p.xh,
    pointed = pen.weights || pen.pressed,
    [low, high, strokes, scale = 1] = form(p, ch),
    // a lower case x-height figure is as wide as a letter; `wide` narrows or widens it for the hand
    wide = X * pen.wide * (p.width / 0.54) * scale,
    stem = pen.weights ? p.weight * X * 1.08 : p.shade, // the heaviest a pointed pen gets
    rest = pointed ? 0 : Math.sin(nibAngle(p, pen.turn)) / 2, // from the middle of the nib to its lowest corner
    edge = pen.weights ? (stem * 0.57) / 2 : pen.pressed ? 0.06 : rest;
  const place = ([x, y], bar) => {
    const [a, b] = [low * X + edge, high * X - edge];
    // signs that hang about the middle of the line are measured from there
    return high - low === 1 && low > 0 ? [x * wide, low * X + y * X] : [x * wide, a + y * (b - a) + (bar && pen.weights ? 0 : 0)]; // prettier-ignore
  };
  const line = X * (0.36 + 0.28 * wander(seed * 7, 36)),
    tone = 0.12 * wander(seed * 5, 37);
  const wash = (y) => {
    if (p.hand === 'italic' || pointed) return 0;
    const f = Math.min(1, Math.max(0, (line - y) / (0.25 * X) + 0.5));
    return p.wash * (tone - 0.36 + 0.72 * f);
  };
  const out = [];
  for (const s of strokes) {
    if (s.dot || s.comma) {
      const [u, y] = s.dot || s.comma,
        x = u * X * (p.width / 0.54);
      if (pen.pressed || pen.weights) {
        const wideDot = pen.weights ? stem * 1.05 : Math.max(0.75, p.shade * 1.1),
          half = pen.weights ? stem * 0.5 : 0.42;
        if (s.dot) {
          out.push({ dot: true, pts: pen.weights ? range(9, (f) => [x, y + 2 * half * (1 - f), 0, 0, wideDot]) : range(13, (f) => [x, y + 0.06 + 2 * half * (1 - f), 0, 0, 1]) }); // prettier-ignore
        } else {
          const k = pen.weights ? stem : 1,
            path = [[-0.05, 0.98], [0.16, 0.5], [0.08, 0.02], [-0.42, -0.55]].map(([a, b]) => s.flip ? [x - a * k, y + (0.45 - b) * k] : [x + a * k, y + b * k]); // prettier-ignore
          const pts = [path[0], ...smooth(path)];
          // its weight is in its head, wherever that is
          out.push({ pts: pts.map(([a, b], i) => [a, b, 0, 0, Math.max(0.12, wideDot * (1 - (0.92 * i) / pts.length) * Math.min(1, 0.45 + (6 * i) / pts.length))]), done: true }); // prettier-ignore
        }
      } else if (s.dot)
        out.push({ pts: range(13, (f) => [x - 0.17 + 0.34 * f, y + 0.5 + 0.17 - 0.34 * f, 0, 0, 0, wash(y)]) }); // prettier-ignore
      else {
        const path = [[-0.17, 0.67], [0.17, 0.33], [0.1, -0.2], [-0.34, -0.8]].map(([a, b]) => s.flip ? [x - a, y + 0.35 - b] : [x + a, y + b]); // prettier-ignore
        out.push({ pts: [path[0], ...smooth(path)].map(([a, b]) => [a, b, 0, 0, 0, wash(y)]), flick: true });
      }
      continue;
    }
    const path = s.path.map((q) => place(q, s.bar)),
      pts = s.round ? [path[0], ...smooth(path)] : between(path);
    if (pen.pressed) {
      const light = s.thin || s.fine ? 0.25 : 1;
      out.push({ pts: pts.map(([x, y]) => [x, y, 0, 0, light]) });
    } else if (pen.weights) {
      const last = pts.length - 1,
        level = !s.round && path.length === 2 && path[0][1] !== path[1][1];
      out.push({
        level,
        pts: pts.map(([x, y], i) => {
          const a = pts[Math.max(0, i - 1)],
            b = pts[Math.min(last, i + 1)],
            way = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
            // thick going down or down to the right, thin going across or up to the right
            down = Math.abs(b[1] - a[1]) / way,
            rising = (b[0] - a[0]) * (b[1] - a[1]) > 0 && !s.round,
            heavy = s.fine ? 0.62 : s.thin || (rising && down < 0.93) ? 0.57 : 0.57 + 0.43 * down ** 1.5,
            thin = s.taper ? 1.1 - 0.62 * (i / last) : 1;
          return [x, y, 0, 0, stem * heavy * thin];
        }),
      });
    } else {
      const n = pts.length - 1,
        flat = s.bar ? (p.hand === 'roman' ? -7 : -12) : 0,
        // small rings are made with the corner of the nib
        fine = s.fine;
      if (fine)
        out.push({ pointed: true, pts: pts.map(([x, y], i) => [x, y, 0, 0, 0.24 + 0.24 * Math.sin((Math.PI * 2 * i) / n) ** 2, wash(y)]) }); // prettier-ignore
      else
        out.push({
          pts: pts.map(([x, y], i) => {
            // the nib turns up on its corner for a tapering stroke, or a line that should be fine
            const turn = s.taper ? pen.turn + (76 - 45 - pen.turn) * (i / n) ** 1.3 : pen.turn + flat;
            return [x, y, turn, 0, 0, wash(y)];
          }),
        });
    }
  }
  return out.map(({ done, ...s }) => ({ sites: [], ...(pointed ? { pointed: true } : {}), ...(done ? { set: true } : {}), ...s })); // prettier-ignore
}

// ---- Spacing: what matters is the white between two shapes, at the heights where they face each other

const BIN = 0.35;
function outline(p, strokes) {
  const left = new Map(),
    right = new Map();
  for (const s of strokes) {
    const shape = s.pointed ? null : (turn, w) => nibCorners(nibAngle(p, turn ?? s.turn ?? 0), w || 1);
    let last = null,
      corners = null;
    for (const [x, y, turn, , w] of s.pts) {
      if (shape && turn !== last) corners = shape((last = turn));
      const half = s.pointed ? (p.hand === 'script' ? 0.3 : w / 2) : 0;
      for (const [a, b] of corners || [
        [-half, 0],
        [half, 0],
      ]) {
        // prettier-ignore
        const k = Math.floor((y + b) / BIN);
        left.set(k, Math.min(left.get(k) ?? 1e9, x + a));
        right.set(k, Math.max(right.get(k) ?? -1e9, x + a));
      }
    }
  }
  return { left, right, from: Math.min(...left.values()), reach: Math.max(...right.values()) };
}

// how far along the second shape goes, so that it stands clear of the first
function apart(p, one, two, between) {
  const X = p.xh,
    [a, b] = between,
    figures = /[0-9]/.test(a) && /[0-9]/.test(b),
    trails = /[a-z]/.test(a), // script letters end in a hairline, which a point may stand over
    small = /[.,:;…“”„!)*°-]/.test(b) || /[“„(¡¿-]/.test(a),
    least =
      (p.hand === 'script' ? (small ? (trails ? 0.06 : 0.2) : 0.3) : small ? 0.15 : 0.17) * X * p.space +
      (p.hand === 'deco' ? p.drop * X : 0);
  let near = -1e9;
  for (const [k, x] of two.left)
    for (const d of [-1, 0, 1]) if (one.right.has(k + d)) near = Math.max(near, one.right.get(k + d) - x);
  // a shape may tuck under or over the other, but only so far
  const tuck =
    p.hand === 'script' ? (trails ? 0.3 : 0) : figures ? 0.1 : small ? (/[0-9]/.test(a + b) ? 0.08 : 0.24) : 0.16;
  let adv = Math.max(near + least, one.reach - two.from - tuck * X);
  // two upright sides need more room than two round ones
  const white = (by) => {
    let sum = 0;
    const bins = Math.floor(X / BIN);
    for (let k = 0; k < bins; k++)
      sum += Math.min(0.42 * X, (two.left.get(k) ?? 1e9) + by - (one.right.get(k) ?? -1e9));
    return sum / bins;
  };
  if (!small) while (white(adv) < Math.min(0.4, 0.27 * p.space) * X) adv += 0.01 * X;
  return adv;
}

// Writes a word that may have signs in it. `setLetters` is the hand's own way of writing letters
export function setMixed(p, text, first, setLetters) {
  if (![...text].some(isSign)) return setLetters(p, text, first);
  // letters stay together, so that they join, and every sign stands alone
  const runs = [];
  [...text].forEach((ch, i) => {
    if (isSign(ch) || !runs.length || isSign(runs.at(-1).text)) runs.push({ text: ch, at: i });
    else runs.at(-1).text += ch;
  });
  const strokes = [],
    bodies = [];
  let before = null,
    x = 0,
    joined = false;
  runs.forEach(({ text: run, at }) => {
    const sign = isSign(run),
      one = sign
        ? { strokes: drawSign(p, run, first + at).map((s) => ({ ...s, L: first + at })) }
        : setLetters(p, run, first + at),
      shape = outline(p, one.strokes);
    x = before ? x + apart(p, before.shape, shape, [before.run.at(-1), run[0]]) : sign ? -shape.from : 0;
    for (const s of one.strokes) strokes.push({ ...s, pts: s.pts.map(([a, ...rest]) => [x + a, ...rest]) });
    joined ||= !!one.bodies;
    (one.bodies || [...run].map(() => one.strokes.flatMap((s) => s.pts))).forEach((b) =>
      bodies.push(b.map(([a, ...rest]) => [x + a, ...rest])),
    );
    before = { shape, run };
  });
  return { strokes, w: x + before.shape.reach, text, first, ...(joined ? { bodies } : {}) };
}

// a little more room between words where one of them ends or begins with a point
export const roomBeside = (p, before, after) =>
  (isPoint(before.at(-1)) || isPoint(after[0]) || (p.hand === 'script' && (isSign(before.at(-1)) || isSign(after[0]))) ? 1 : 0) * p.xh * p.space * (p.hand === 'script' ? 0.35 : 0.12); // prettier-ignore
