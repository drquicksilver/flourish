// Blackletter: textura, written with a broad nib held at the diagonal.
// Every stem is a lozenge, a straight stroke and another lozenge, and joins are hairlines, where the nib slides along
// its own edge. Strokes are upright, in nib widths, with the baseline at 0.
import { nibAngle, wander } from './geometry.js';
import { smooth } from './script.js';
import { spacer } from './uncial.js';

const TURN = -3; // the nib, against the italic's angle
const FLATTER = -24; // for crossbars, which would otherwise be as thick as stems
const HAIR = 45; // on edge, for upright hairlines

// Small letters. S is from one stem to the next; T and B are the nib's highest and lowest places within the letter,
// M is halfway, A the top of tall letters and D the bottom of tails. Lists of points are straight strokes with corners;
// c(...) rounds one off
function small(S, T, B, A, D) {
  const M = (T + B) / 2;
  const top = (x) => [[x - 0.28, T + 0.02], [x, T - 0.26]]; // prettier-ignore
  const foot = (x) => [[x, B + 0.28], [x + 0.3, B - 0.02]]; // prettier-ignore
  const tick = (x) => [...foot(x), [x + 0.62, B + 0.3]];
  const stem = (x) => [...top(x), ...foot(x)];
  const last = (x) => [...top(x), ...tick(x)];
  // tall stems are forked at the top
  const tall = (x, end) => [[[x - 0.2, A + 0.02], [x, A - 0.42], ...end], c([x + 0.36, A + 0.3], [x + 0.12, A + 0.02], [x + 0.03, A - 0.6])]; // prettier-ignore
  // from a stem, up a hairline and over into the next
  const over = (x, to, end) => [[x + 0.08, T - 0.62], [to - 0.62, T + 0.05], [to, T - 0.42], ...end];
  const left = [[0, T - 0.42], [0, B + 0.34], [0.42, B - 0.04]]; // prettier-ignore
  const O = S * 0.95;
  const cap = (to) => [[0, T - 0.42], [0.5, T + 0.05], ...to]; // the roof of a round letter
  const dot = (x) => [[x - 0.2, T + 1.32], [x + 0.18, T + 0.94]]; // prettier-ignore
  return {
    a: [
      [[0.52, T + 0.02], [O, T - 0.42], ...tick(O)],
      hair([0.56, T + 0.02], [-0.02, T - 0.42], [0.1, M + 0.42], [O, M + 0.22]),
      [
        [0.42, M + 0.22],
        [0, M - 0.12],
        [0, B + 0.3],
        [0.38, B - 0.04],
        [O, B + 0.52],
      ],
    ],
    b: [
      ...tall(0, [
        [0, B + 0.34],
        [0.42, B - 0.04],
      ]),
      over(0, O, [
        [O, B + 0.4],
        [0.42, B - 0.04],
      ]),
    ],
    c: [[...left, [1.05, B + 0.5]], cap([[0.98, T - 0.4]])],
    d: [
      left,
      c([0.3, A - 0.05], [-0.02, A - 0.5], [0.35, T + 0.42], [O - 0.1, T - 0.35], [O, T - 0.7]),
      [
        [0, T - 0.42],
        [0.42, T - 0.02],
      ],
      [
        [O, T - 0.65],
        [O, B + 0.4],
        [0.42, B - 0.04],
      ],
    ],
    e: [
      [...left, [1.1, B + 0.56]],
      cap([
        [1.06, T - 0.52],
        [0.06, M - 0.2],
      ]),
    ],
    f: [
      [
        [0, A - 0.55],
        [0, B + 0.28],
        [0.28, B - 0.02],
      ],
      [
        [0, A - 0.75],
        [0.5, A - 0.05],
        [0.98, A - 0.45],
      ],
      bar([-0.5, T - 0.16], [0.82, T - 0.1]),
    ],
    g: [
      left,
      cap([
        [O, T - 0.42],
        [O, B - 0.1],
        [O - 0.35, D + 0.1],
      ]),
      [
        [0.42, B - 0.04],
        [O, B + 0.46],
      ],
      c([-0.42, D + 0.12], [0, D + 0.5], [0.5, D + 0.38], [O - 0.35, D + 0.02]),
    ],
    h: [
      ...tall(0, foot(0)),
      over(0, S, [
        [S, B - 0.1],
        [S - 0.42, D + 0.45],
      ]),
    ],
    i: [last(0), dot(0)],
    j: [[...top(0), [0, B - 0.15], [-0.4, D + 0.25]], c([-0.4, D + 0.25], [-0.75, D + 0.3], [-1, D + 0.62]), dot(0)],
    k: [
      ...tall(0, foot(0)),
      [
        [0.08, T - 0.72],
        [0.72, T + 0.05],
        [1.2, T - 0.4],
      ],
      hair([1.2, T - 0.4], [0.75, M + 0.25], [0.1, M]),
      [
        [0.62, M + 0.05],
        [1.2, M - 0.45],
        [1.2, B + 0.28],
        [1.5, B - 0.02],
        [1.82, B + 0.3],
      ],
    ],
    l: tall(0, tick(0)),
    m: [stem(0), over(0, S, foot(S)), over(S, 2 * S, tick(2 * S))],
    n: [stem(0), over(0, S, tick(S))],
    o: [
      left,
      cap([
        [O, T - 0.42],
        [O, B + 0.4],
        [0.42, B - 0.04],
      ]),
    ],
    p: [
      [...top(0), [0, D + 0.1]],
      over(0, O, [
        [O, B + 0.4],
        [0.5, B - 0.02],
        [-0.3, B + 0.42],
      ]),
    ],
    q: [
      left,
      cap([
        [O, T - 0.42],
        [O, D + 0.1],
      ]),
      [
        [0.42, B - 0.04],
        [O, B + 0.46],
      ],
    ],
    r: [
      last(0),
      [
        [0.08, T - 0.62],
        [0.62, T + 0.05],
        [1.02, T - 0.34],
      ],
    ],
    s: [
      cap([[1.02, T - 0.4]]),
      [
        [0, T - 0.42],
        [0, M + 0.42],
        [1, M - 0.38],
        [1, B + 0.42],
        [0.42, B - 0.02],
      ],
      [
        [-0.12, B + 0.42],
        [0.42, B - 0.04],
      ],
    ],
    t: [[[-0.02, T + 0.62], [0, T + 0.3], ...tick(0)], bar([-0.48, T - 0.14], [0.78, T - 0.08])],
    u: [[...top(0), [0, B + 0.3], [0.38, B - 0.04], [S, B + 0.56]], last(S)],
    v: [
      [...top(0), [0, B + 0.42], [0.46, B - 0.04]],
      [
        [O - 0.34, T + 0.05],
        [O, T - 0.28],
        [O, B + 0.46],
        [0.46, B - 0.04],
      ],
    ],
    w: [
      [...top(0), [0, B + 0.3], [0.38, B - 0.04], [S, B + 0.56]],
      [...top(S), [S, B + 0.42], [S + 0.46, B - 0.04]],
      [
        [2 * S - 0.4, T + 0.05],
        [2 * S - 0.06, T - 0.28],
        [2 * S - 0.06, B + 0.46],
        [S + 0.46, B - 0.04],
      ],
    ],
    x: [
      last(0.3),
      [
        [0.38, T - 0.62],
        [0.9, T + 0.05],
        [1.3, T - 0.34],
      ],
      bar([-0.2, M], [0.95, M + 0.05]),
      c([0.3, B + 0.45], [0.05, B + 0.1], [-0.35, B - 0.1]),
    ],
    y: [
      [...top(0), [0, B + 0.42], [0.46, B - 0.04]],
      [
        [O - 0.34, T + 0.05],
        [O, T - 0.28],
        [O, B + 0.1],
        [O - 0.5, D + 0.4],
      ],
      c([O - 0.5, D + 0.4], [0.1, D + 0.02], [-0.5, D + 0.28]),
    ],
    z: [
      [
        [0, T - 0.38],
        [0.4, T + 0.02],
        [0.72, T - 0.2],
        [1.15, T + 0.02],
        [0.08, B + 0.3],
      ],
      [
        [0.08, B + 0.3],
        [0.42, B - 0.02],
        [0.75, B + 0.18],
        [1.2, B + 0.1],
      ],
      bar([0.05, M], [1.02, M + 0.05]),
    ],
    "'": [c([-0.05, A - 0.1], [0.12, A - 0.42], [-0.12, A - 0.95])],
  };
}
const c = (...points) => Object.assign(points, { round: true });
const hair = (...points) => Object.assign(points, { round: true, turn: 0 });
const bar = (...points) => Object.assign(points, { turn: FLATTER });
const rod = (x, y1, y0) => Object.assign([[x, y1], [x, y0]], { turn: HAIR }); // prettier-ignore

// Capitals: great curves round an upright stem, with hairlines inside. y runs from 0 on the line to 1 at the top
// prettier-ignore
const CAPITALS = (() => {
  // the great curve on the left of C, E, G, O, Q and T, ending in a hairline
  const moon = c([1.35, 1.0], [0.55, 0.86], [0.08, 0.5], [0.5, 0.13], [1.5, 0], [2.5, 0.1], [3.0, 0.27]);
  const inner = [[1.2, 0.9], [1.48, 0.83], [1.48, 0.3], [1.12, 0.14]]; // the stem within it
  const flag = [[1.32, 0.8], [2.02, 1.03], [2.35, 0.96]]; // and the roof
  const plume = c([2.02, 1.03], [2.5, 0.9], [2.95, 0.93], [3.3, 1.07], [3.2, 1.16]);
  // a stem with a curling banner to its left
  const banner = (x) => c([x - 1.25, 0.42], [x - 1.0, 0.56], [x - 1.35, 0.78], [x - 0.85, 1.0], [x - 0.1, 0.92], [x + 0.25, 1.02]);
  const post = (x, foot = 0.04) => [[x - 0.28, 0.92], [x, 0.85], [x, foot + 0.05], [x + 0.28, foot - 0.03]];
  const wave = (x0, x1) => c([x0 - 0.1, 0.02], [x0 + 0.25, 0.13], [x0 + (x1 - x0) * 0.5, 0.08], [x1, 0.0]);
  return {
    A: [
      c([1.15, 0.5], [0.45, 0.56], [0.35, 0.82], [1.15, 1.04], [1.95, 0.86], [2.35, 0.45], [2.7, 0.1], [2.98, 0.0], [3.45, 0.1]),
      [[2.02, 0.8], [0.92, 0.12]],
      c([-0.1, -0.14], [-0.3, 0.02], [0.25, 0.13], [0.95, 0.09], [1.55, -0.01], [1.95, 0.09]),
      bar([1.2, 0.37], [2.35, 0.37]),
      c([2.1, 0.84], [2.4, 1.02], [2.75, 1.1]),
      rod(1.72, 0.72, 0.03),
    ],
    B: [banner(1.35), post(1.35), [[1.43, 0.8], [2.1, 1.02], [2.75, 0.88], [2.75, 0.64], [1.5, 0.5]], [[2.0, 0.56], [2.95, 0.42], [2.95, 0.12], [2.3, 0.0], [1.4, 0.12]], wave(0.1, 2.3), rod(2.05, 0.9, 0.1)],
    C: [moon, inner, flag, plume, rod(2.05, 0.92, 0.08)],
    D: [banner(1.35), post(1.35), c([1.4, 0.84], [2.1, 1.0], [2.9, 0.82], [3.1, 0.48], [2.8, 0.14], [2.1, 0.0]), wave(0.2, 2.2), rod(2.1, 0.9, 0.1)],
    E: [moon, inner, flag, plume, hair([2.95, 0.9], [2.4, 0.72], [1.75, 0.5]), bar([1.75, 0.5], [2.2, 0.55], [2.9, 0.52])],
    F: [banner(1.35), [[1.07, 0.92], [1.35, 0.85], [1.35, 0.05], [1.0, -0.12]], [[1.43, 0.8], [1.95, 1.02]], c([1.95, 1.02], [2.4, 0.9], [2.85, 0.94], [3.15, 1.08]), bar([0.7, 0.5], [1.6, 0.52], [2.5, 0.55])],
    G: [moon, inner, flag, plume, [[2.2, 0.52], [2.62, 0.62], [3.0, 0.5], [3.0, 0.24]], rod(2.1, 0.92, 0.08)],
    H: [banner(1.35), post(1.35), [[1.43, 0.56], [2.1, 0.74], [2.75, 0.6], [2.75, 0.1], [2.35, -0.14]], c([1.35, 0.9], [1.7, 1.06], [2.2, 1.0], [2.5, 1.08]), rod(1.95, 0.62, 0.06)],
    I: [banner(1.35), post(1.35), wave(0.2, 1.6), c([1.35, 0.9], [1.65, 1.0], [2.05, 1.08])],
    J: [banner(1.35), [[1.07, 0.92], [1.35, 0.85], [1.35, 0.02], [0.95, -0.15]], c([0.95, -0.15], [0.4, -0.2], [0.05, -0.02]), c([1.35, 0.9], [1.65, 1.0], [2.05, 1.08])],
    K: [banner(1.35), post(1.35), [[1.43, 0.56], [2.2, 0.96], [2.7, 0.82]], [[1.9, 0.68], [2.5, 0.5], [2.5, 0.08], [2.8, 0.0], [3.15, 0.09]], c([2.7, 0.82], [2.95, 0.92], [2.9, 1.04])],
    L: [banner(1.35), [[1.07, 0.92], [1.35, 0.85], [1.35, 0.14]], c([0.2, 0.0], [0.6, 0.13], [1.4, 0.1], [2.3, -0.01], [2.95, 0.16]), rod(1.95, 0.8, 0.12)],
    M: [banner(1.2), [[0.95, 0.92], [1.2, 0.85], [1.2, 0.1], [0.75, -0.06]], [[1.28, 0.74], [2.0, 0.98], [2.55, 0.84], [2.55, 0.06], [2.82, -0.02]], [[2.63, 0.74], [3.3, 0.98], [3.85, 0.84], [3.85, 0.06], [4.12, -0.02], [4.45, 0.08]], rod(1.85, 0.84, 0.05), rod(3.2, 0.84, 0.05)],
    N: [banner(1.35), [[1.07, 0.92], [1.35, 0.85], [1.35, 0.1], [0.9, -0.06]], [[1.43, 0.74], [2.2, 0.98], [2.85, 0.84], [2.85, 0.06], [3.12, -0.02], [3.45, 0.08]], rod(2.05, 0.84, 0.05)],
    O: [c(...moon.slice(0, 5)), c([1.3, 0.98], [2.2, 0.98], [3.0, 0.72], [3.05, 0.36], [2.5, 0.08], [1.5, 0]), rod(1.45, 0.88, 0.1), rod(1.95, 0.9, 0.08)],
    P: [banner(1.35), [[1.07, 0.92], [1.35, 0.85], [1.35, -0.12], [1.0, -0.3]], [[1.43, 0.8], [2.15, 1.02], [2.85, 0.86], [2.85, 0.26], [2.05, 0.05]], c([0.15, -0.04], [0.2, 0.12], [0.8, 0.18], [1.5, 0.12], [2.05, 0.05]), rod(2.05, 0.9, 0.14)],
    Q: [c(...moon.slice(0, 5)), c([1.3, 0.98], [2.2, 0.98], [3.0, 0.72], [3.05, 0.36], [2.5, 0.08], [1.5, 0]), rod(1.45, 0.88, 0.1), rod(1.95, 0.9, 0.08), c([1.9, 0.14], [2.5, 0.0], [3.0, -0.14], [3.6, -0.06])],
    R: [banner(1.35), post(1.35), [[1.43, 0.8], [2.1, 1.02], [2.75, 0.88], [2.75, 0.62], [1.5, 0.48]], [[2.1, 0.54], [2.75, 0.36], [2.75, 0.08], [3.05, -0.02], [3.4, 0.08]], rod(2.05, 0.9, 0.58)],
    S: [c([2.9, 0.94], [2.2, 0.9], [1.4, 1.03], [0.5, 0.88], [0.55, 0.64], [1.5, 0.52], [2.6, 0.4], [2.75, 0.14], [1.8, 0.0], [0.7, 0.09], [0.15, 0.0]), rod(1.3, 0.88, 0.62), rod(1.85, 0.4, 0.1), c([2.9, 0.94], [3.1, 1.04], [2.95, 1.12])],
    T: [moon, inner, c([0.0, 0.8], [0.45, 1.0], [1.3, 0.96], [2.2, 0.9], [2.95, 1.04]), rod(2.05, 0.86, 0.08)],
    U: [c([0.1, 0.8], [0.5, 1.0], [0.95, 0.9]), [[0.72, 0.94], [1.0, 0.84], [1.0, 0.1], [1.45, -0.01], [2.6, 0.17]], [[2.32, 0.95], [2.6, 0.84], [2.6, 0.06], [2.88, -0.02], [3.2, 0.08]], rod(1.65, 0.86, 0.14)],
    V: [c([0.1, 0.8], [0.5, 1.0], [0.95, 0.9]), [[0.72, 0.94], [1.0, 0.84], [1.0, 0.12], [1.6, -0.01]], c([2.1, 1.02], [2.6, 0.86], [2.75, 0.5], [2.4, 0.16], [1.6, -0.01]), rod(1.65, 0.86, 0.14)],
    W: [c([0.1, 0.8], [0.5, 1.0], [0.95, 0.9]), [[0.72, 0.94], [1.0, 0.84], [1.0, 0.12], [1.5, -0.01], [2.3, 0.16]], [[2.02, 0.95], [2.3, 0.84], [2.3, 0.12], [2.9, -0.01]], c([3.35, 1.02], [3.85, 0.86], [4.0, 0.5], [3.65, 0.16], [2.9, -0.01]), rod(1.6, 0.86, 0.14), rod(2.95, 0.86, 0.14)],
    X: [c([0.1, 0.8], [0.5, 1.0], [1.0, 0.82], [2.1, 0.18], [2.5, 0.0], [3.0, 0.12]), [[2.75, 0.94], [0.5, 0.08]], c([2.3, 0.9], [2.75, 0.94], [3.05, 1.06]), bar([0.9, 0.5], [2.2, 0.5])],
    Y: [c([0.1, 0.8], [0.5, 1.0], [0.95, 0.9]), [[0.72, 0.94], [1.0, 0.84], [1.0, 0.42], [1.5, 0.32], [2.5, 0.5]], [[2.22, 0.95], [2.5, 0.84], [2.5, 0.1], [1.9, -0.14]], c([1.9, -0.14], [1.1, -0.2], [0.5, 0.0]), rod(1.6, 0.86, 0.44)],
    Z: [c([0.1, 0.78], [0.5, 1.0], [1.3, 0.92], [2.0, 0.92], [2.7, 1.02]), [[2.7, 1.02], [0.5, 0.06]], c([0.1, 0.0], [0.6, 0.12], [1.4, 0.02], [2.2, 0.02], [2.9, 0.16]), bar([0.8, 0.5], [2.2, 0.5])],
  };
})();
export const BLACK_LETTERS = 'abcdefghijklmnopqrstuvwxyz' + Object.keys(CAPITALS).join('');

// the strokes of one letter: points with a nib turn, how much extra ink is left there, and whether it is the second ink
function letter(p, ch, seed) {
  const X = p.xh,
    k = p.width / 0.54,
    rest = Math.sin(nibAngle(p, TURN)) / 2, // from the middle of the nib to its lowest corner
    large = CAPITALS[ch],
    high = X * p.cap;
  const form = large
    ? large.map((s) =>
        Object.assign(
          s.map(([x, y]) => [x * 1.16 * k, rest + y * (high - 2 * rest)]),
          { round: s.round, turn: s.turn },
        ),
      )
    : small(1.84 * k, X - rest, rest, X * (0.72 + p.asc), -X * 0.42)[ch];
  return form.map((s, n) => {
    const pts = s.round ? [s[0], ...smooth(s)] : s.flatMap((q, i) => (i ? between(s[i - 1], q) : [q])),
      turn = TURN + (s.turn || 0);
    // the ink is thinner and browner at the top of a stem, gathers part of the way down, and is black at the foot.
    // Just above where it gathers, a touch of the second ink is dropped in while it's wet, and feathers out
    const chance = (i) => wander(seed * 11 + n * 3 + i, 30) * 0.5 + 0.5,
      line = X * (0.32 + 0.3 * chance(0)),
      drop = chance(1) > 0.42 ? X * (0.1 + 0.2 * chance(2)) : 0,
      crown = large && chance(4) > 0.5 ? high * 0.8 : 1e9,
      soft = 0.09 * X;
    const inside = (y, from, to) =>
      Math.min(1, Math.max(0, (y - from) / soft + 0.5), Math.max(0, (to - y) / soft + 0.5));
    return pts.map(([x, y], i) => {
      const low = Math.min(1, Math.max(0, (line - y) / 0.4 + 0.5)),
        wine = Math.max(drop && inside(y, line, line + drop), inside(y, crown, 1e9)),
        dropped = wine > 0.05 && wander(i * 7 + seed * 13 + n, 33) * 0.5 + 0.5 < 0.1 + 0.62 * wine;
      return [x, y, turn, 0, 0, p.wash * (-0.78 + 1.05 * low + 0.45 * wine), dropped ? 1 : 0];
    });
  });
}
const between = ([ax, ay], [bx, by]) => {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.1));
  return Array.from({ length: n }, (_, i) => [ax + ((bx - ax) * (i + 1)) / n, ay + ((by - ay) * (i + 1)) / n]);
};

const spacing = spacer(letter, { white: 0.23, near: 0.035 });
export const { advance } = spacing;
export const setWord = (p, text, first = 0) => spacing.setWord(p, text, first);
export const wordGap = (p) => 0.42 * p.xh * p.space;
