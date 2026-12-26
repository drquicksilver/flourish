// Roman capitals with a broad nib, a little narrow, with fine serifs. There are no small letters: anything typed small
// is written as a slightly smaller capital. The nib is held flat, so that stems are broad and crossbars fine, and is
// turned for the strokes that would come out wrong: up on its corner for the thin legs of A, M, N, U and V, and almost
// level for the serifs. Coordinates are upright, in nib widths, with the baseline at 0.
import { nibAngle, wander } from './geometry.js';
import { smooth } from './script.js';
import { spacer } from './uncial.js';

const HELD = 22; // the angle of the nib, in degrees, when the slider is at its usual 45
const BAR = 17, // for crossbars
  LEVEL = 14, // for stems and their serifs, which then share an edge
  BEAK = 76, // for the short upright ends of arms and curves
  THIN = 50, // for thin slopes
  LIGHT = 62; // and thin uprights

const at = (angle, ...points) => Object.assign(points, { angle });
const round = (...points) => Object.assign(points, { round: true });
const line = (...points) => at(LEVEL, ...points);
// a curve during which the nib turns from one angle to another
const turning = (from, to, ...points) => Object.assign(points, { round: true, angle: from, to });

// x is in heights of the letter, and y runs from 0 on the line to 1 at the top
const stem = (x, top = 1, bottom = 0) => line([x, top], [x, bottom]),
  // the nib is as wide as the stem already, so it only has to move a little
  serif = (x, y, left = 0.065, right = 0.065) => at(LEVEL, [x - left, y], [x + right, y]),
  post = (x) => [stem(x), serif(x, 1), serif(x, 0)],
  bar = (y, x0, x1) => at(BAR, [x0, y], [x1, y]),
  // a short press with the nib almost upright, moving in towards the letter so that it has some body and meets the arm.
  // `side` is -1 at the left end of a bar, and `way` -1 for one that stands up from the line
  beak = (x, y, way = 1, more = 0.02, side = 1) => at(BEAK, [x - 0.012 * side, y], [x - 0.06 * side, y - way * more]);

// prettier-ignore
const LETTERS = {
  A: [at(THIN, [0.36, 1], [0.05, 0]), line([0.33, 1], [0.64, 0]), bar(0.33, 0.2, 0.52), serif(0.05, 0), serif(0.64, 0)],
  B: [...post(0.12), round([0.12, 1], [0.32, 1], [0.49, 0.9], [0.49, 0.68], [0.34, 0.55], [0.14, 0.53]), round([0.2, 0.53], [0.42, 0.52], [0.57, 0.4], [0.57, 0.15], [0.4, 0.01], [0.12, 0])],
  C: [round([0.42, 1], [0.21, 0.92], [0.07, 0.5], [0.21, 0.08], [0.42, 0], [0.62, 0.13]), round([0.38, 1], [0.5, 0.99], [0.61, 0.88])],
  D: [...post(0.12), round([0.12, 1], [0.38, 1], [0.62, 0.83], [0.68, 0.5], [0.62, 0.17], [0.38, 0], [0.12, 0])],
  E: [...post(0.12), bar(1, 0.12, 0.5), bar(0.53, 0.12, 0.41), bar(0, 0.12, 0.53), beak(0.555, 1), beak(0.59, 0, -1, 0.05)],
  F: [...post(0.12), bar(1, 0.12, 0.5), bar(0.51, 0.12, 0.41), beak(0.555, 1)],
  G: [round([0.42, 1], [0.21, 0.92], [0.07, 0.5], [0.21, 0.08], [0.42, 0], [0.62, 0.08]), round([0.38, 1], [0.5, 0.99], [0.61, 0.88]), stem(0.6, 0.42, 0.07), serif(0.58, 0.44, 0.08, 0.06)],
  H: [...post(0.12), ...post(0.6), bar(0.52, 0.14, 0.58)],
  I: post(0.12),
  J: [serif(0.2, 1), round([0.2, 1], [0.2, 0.5], [0.19, 0.08], [0.1, -0.12], [-0.06, -0.16])],
  K: [...post(0.12), at(THIN, [0.53, 1], [0.14, 0.43]), line([0.25, 0.58], [0.6, 0]), serif(0.54, 1), serif(0.6, 0)],
  L: [...post(0.12), bar(0, 0.12, 0.5), beak(0.56, 0, -1, 0.05)],
  M: [at(LIGHT, [0.12, 1], [0.08, 0]), line([0.12, 1], [0.43, 0.02]), at(THIN, [0.74, 1], [0.48, 0.12]), line([0.74, 1], [0.78, 0]), serif(0.1, 1), serif(0.76, 1), serif(0.08, 0), serif(0.78, 0)],
  N: [at(LIGHT, [0.1, 1], [0.1, 0]), line([0.1, 1], [0.58, 0]), at(LIGHT, [0.62, 1], [0.62, 0.05]), serif(0.08, 1), serif(0.1, 0), serif(0.6, 1)],
  O: [round([0.4, 1], [0.2, 0.92], [0.07, 0.5], [0.2, 0.08], [0.4, 0]), round([0.36, 1], [0.6, 0.92], [0.73, 0.5], [0.6, 0.08], [0.37, 0])],
  P: [...post(0.12), round([0.12, 1], [0.34, 1], [0.53, 0.89], [0.53, 0.59], [0.36, 0.46], [0.14, 0.45])],
  Q: [round([0.4, 1], [0.2, 0.92], [0.07, 0.5], [0.2, 0.08], [0.4, 0]), round([0.36, 1], [0.6, 0.92], [0.73, 0.5], [0.6, 0.08], [0.37, 0]), round([0.4, 0.06], [0.58, -0.08], [0.78, -0.2], [0.96, -0.17])],
  R: [...post(0.12), round([0.12, 1], [0.34, 1], [0.51, 0.9], [0.51, 0.64], [0.36, 0.51], [0.14, 0.5]), line([0.31, 0.52], [0.62, 0]), serif(0.62, 0)],
  S: [round([0.32, 1], [0.15, 0.95], [0.08, 0.77], [0.2, 0.6], [0.38, 0.47], [0.48, 0.28], [0.42, 0.07], [0.25, 0], [0.07, 0.09]), round([0.28, 1], [0.38, 0.99], [0.46, 0.91])],
  T: [stem(0.32), serif(0.32, 0), bar(1, 0.02, 0.62), beak(-0.045, 1, 1, 0.02, -1), beak(0.68, 1)],
  U: [serif(0.12, 1), turning(LEVEL, LIGHT, [0.12, 1], [0.12, 0.6], [0.13, 0.24], [0.23, 0.04], [0.37, 0], [0.52, 0.08], [0.59, 0.28], [0.6, 0.6], [0.6, 0.9]), serif(0.6, 1)],
  V: [line([0.06, 1], [0.36, 0]), at(THIN, [0.62, 1], [0.39, 0.08]), serif(0.06, 1), serif(0.62, 1)],
  W: [line([0.06, 1], [0.3, 0]), at(THIN, [0.52, 1], [0.33, 0.08]), line([0.48, 1], [0.72, 0]), at(THIN, [0.96, 1], [0.75, 0.08]), serif(0.06, 1), serif(0.5, 1), serif(0.96, 1)],
  X: [line([0.08, 1], [0.58, 0]), at(THIN, [0.55, 1], [0.06, 0]), serif(0.08, 1), serif(0.55, 1), serif(0.06, 0), serif(0.58, 0)],
  Y: [line([0.05, 1], [0.33, 0.45]), at(THIN, [0.61, 1], [0.33, 0.45]), stem(0.33, 0.5), serif(0.05, 1), serif(0.61, 1), serif(0.33, 0)],
  Z: [bar(1, 0.05, 0.54), at(4, [0.52, 1], [0.08, 0]), bar(0, 0.06, 0.56), beak(-0.015, 1, 1, 0.02, -1), beak(0.62, 0, -1, 0.05)],
  "'": [line([0.1, 1.04], [0.06, 0.78])],
};
export const ROMAN_LETTERS = Object.keys(LETTERS).join('');

const between = ([ax, ay], [bx, by]) =>
  Array.from({ length: 24 }, (_, i) => [ax + ((bx - ax) * i) / 23, ay + ((by - ay) * i) / 23]);

function letter(p, ch, seed) {
  const X = p.xh,
    big = ch === ch.toUpperCase() && ch !== "'",
    high = X * (big ? 1 + 0.4 * (p.cap - 1) : 1),
    wide = high * (p.width / 0.54);
  return LETTERS[ch.toUpperCase()].map((s, n) => {
    const turn = (s.angle ?? HELD) - 45,
      rest = Math.sin(nibAngle(p, turn)) / 2, // from the middle of the nib to its lowest corner
      path = s.map(([x, y]) => [x * wide, rest + y * (high - 2 * rest)]),
      pts = s.round ? [path[0], ...smooth(path)] : between(path[0], path[1]);
    // the ink gathers towards the foot of a stem, from a height of its own, as in the book hand
    const turnTo = (s.to ?? s.angle ?? HELD) - 45;
    const mark = X * (0.32 + 0.3 * wander(seed * 7 + n, 34)),
      tone = 0.12 * wander(seed * 5 + n, 35);
    return pts.map(([x, y], i) => {
      const f = Math.min(1, Math.max(0, (i / pts.length - 0.35) / 0.4)); // most of the turn is in the bend
      const low = Math.min(1, Math.max(0, (mark - y) / (0.3 * X) + 0.5));
      return [x, y, turn + (turnTo - turn) * f * f * (3 - 2 * f), 0, 0, p.wash * (tone - 0.36 + 0.7 * low)];
    });
  });
}

const spacing = spacer(letter, { white: 0.2, near: 0.07 });
export const { advance, setWord } = spacing;
export const wordGap = (p) => 0.4 * p.xh * p.space;
