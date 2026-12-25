// Offhand borders, for offhand.js: running loops made with the pen hardly leaving the paper.
// These are measured from the words, which are `w` by `h` around the middle of the page, so a longer phrase
// gets more loops and not bigger ones. y runs downwards, and an x-height is 70
import { along, always, curve, swell } from './strokes.js';

const TURN = 2 * Math.PI;
// two strands that cross and cross again, `n` times, along whatever line `at` describes
const strand = (at, n, across, along = 0, start = 0) =>
  Array.from({ length: n * 44 + 1 }, (_, i) => {
    const t = i / (n * 44),
      a = TURN * (n * t + start),
      [x, y, h] = at(t),
      [u, v] = [along * Math.sin(a), across(t) * Math.cos(a)];
    return [x + u * Math.cos(h) - v * Math.sin(h), y + u * Math.sin(h) + v * Math.cos(h)];
  });

// a curl to finish the end of a row, drawn away from it
const curl = (x, y, m, z) =>
  curve(
    [x, y],
    [x + 40 * m * z, y - 34 * z],
    [x + 96 * m * z, y - 30 * z],
    [x + 96 * m * z, y + 2 * z],
    [x + 96 * m * z, y + 30 * z],
    [x + 52 * m * z, y + 26 * z],
    [x + 56 * m * z, y + 2 * z],
  );

export function chain({ pen, dot, w, h }) {
  // a coil of ovals under the words, and the same coil back again the other way up
  const n = Math.max(5, Math.round((w + 40) / 46)),
    l = n * 23,
    y = h / 2 + 62,
    at = (t) => [-l + 2 * l * t, y, 0];
  pen(
    'first',
    always(7),
    strand(at, n, () => 27, 28),
  );
  pen(
    'second',
    always(7),
    strand(at, n, () => -27, 28),
  );
  for (const m of [1, -1]) {
    pen('second', always(5), curl(m * l, y - 27, m, 0.9), null, 4);
    pen(
      'first',
      always(5),
      curl(m * l, y - 27, m, 0.9).map(([a, b]) => [a, 2 * y - b]),
      null,
      3,
    );
  }
  for (let j = 0; j < n; j++) dot('gold', -l + 46 * (j + 0.5), y, 4, 9);
  for (const m of [1, -1]) dot('gold', m * (l + 74), y, 5, 9);
}

export function seal({ pen, dot, w, h }) {
  // an oval wreath of loops, with a thin gold line inside it. It starts at the left, where the pen is going up
  // and the line is at its finest, so that the ends meet without showing
  const [rx, ry] = [w * 0.6 + 78, h * 0.68 + 74],
    round = (x, y) =>
      Array.from({ length: 721 }, (_, i) => [-x * Math.cos((TURN * i) / 720), -y * Math.sin((TURN * i) / 720)]),
    path = round(rx, ry),
    at = along(path);
  let length = 0;
  for (let i = 1; i < path.length; i++) length += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  const n = 2 * Math.round(length / 92);
  pen(
    'first',
    always(6),
    strand(at, n, () => 18, 17),
  );
  pen(
    'second',
    always(6),
    strand(at, n, () => -18, 17),
  );
  for (let j = 0; j < n; j++) dot('gold', ...at((j + 0.5) / n), 3.2, 9);
  pen('gold', always(1.6), round(rx - 32, ry - 32), null, 9);
}

export function corners({ pen, dot, w, h }) {
  // twisted sides, each corner tied in a loop
  const [X, Y] = [Math.max(150, w / 2 + 62), Math.max(120, h / 2 + 60)],
    tie = 84;
  const side = (x0, y0, x1, y1) => {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 44)),
      a = Math.atan2(y1 - y0, x1 - x0),
      at = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, a],
      narrow = (m) => (t) => m * 13 * Math.min(1, 5 * t, 5 * (1 - t)) ** 0.7;
    // a quarter turn in, so that both strands start and end together
    pen('first', always(6), strand(at, n, narrow(1), 0, 0.25), null, 1);
    pen('second', always(6), strand(at, n, narrow(-1), 0, 0.25), null, 4);
    for (let j = 0; j < 2 * n - 1; j++)
      if (j % 2 === 0) dot('gold', ...at((j + 1.5) / (2 * n) - 0.25 / n).slice(0, 2), 2.8, 9);
  };
  side(-X + tie, -Y, X - tie, -Y);
  side(X, -Y + tie, X, Y - tie);
  side(-X + tie, Y, X - tie, Y);
  side(-X, -Y + tie, -X, Y - tie);
  for (const m of [1, -1])
    for (const n of [1, -1]) {
      const P = (x, y) => [m * (X + x), n * (Y + y)],
        knot = [
          [-tie, 0],
          [-34, 0],
          [44, -6],
          [44, 28],
          [44, 56],
          [2, 56],
          [2, 24],
          [2, -6],
          [0, -40],
          [0, -tie],
        ];
      pen('first', always(7), curve(...knot.map(([x, y]) => P(x, y))), null, 2);
      pen('second', always(7), curve(...knot.map(([x, y]) => P(y, x))), null, 4);
      dot('gold', ...P(24, 24), 5, 9);
    }
  const [gx, gy] = [X - 30, Y - 30];
  for (const n of [1, -1])
    pen(
      'gold',
      swell(2.4),
      curve([-gx + 40, n * gy], [-gx * 0.4, n * gy], [gx * 0.4, n * gy], [gx - 40, n * gy]),
      'turned',
      9,
    );
}

export function lace({ pen, dot, w, h }) {
  // two bands of lace, widest in the middle, above the words and below them
  const n = 2 * Math.max(3, Math.round((w + 60) / 108)),
    l = n * 27,
    y = h / 2 + 66;
  for (const m of [-1, 1]) {
    const at = (t) => [-l + 2 * l * t, m * y, 0],
      open = (t) => 0.4 + 0.6 * Math.sin(Math.PI * t);
    for (const s of [1, -1]) {
      for (let j = 1; j >= 0; j--)
        pen(
          j ? 'second' : 'first',
          always(j ? 1.6 : 6),
          strand(at, n / 2, (t) => s * (24 + 7 * j) * open(t), 6, 0.25),
          null,
          j ? 4 : 1,
        );
      pen(
        'gold',
        always(2.6),
        strand(at, n / 4, (t) => s * 13 * open(t), 0, 0.25),
        null,
        9,
      );
      pen(
        'first',
        always(5),
        curl(s * l, m * y, s * 1, 0.62).map(([a, b]) => [a, m * y + m * (b - m * y)]),
        null,
        2,
      );
    }
    dot('gold', 0, m * (y + 48), 5, 9);
    for (const s of [1, -1]) dot('gold', s * 20, m * (y + 45), 3, 9);
  }
}
