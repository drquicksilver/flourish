// Accents, and the other marks that European languages add to the alphabet. A word is written without them first, and
// they go on afterwards, as they would with a real pen. Each hand makes them with the pen it has: the broad nib turns to
// run from thick to thin, a pointed nib is pressed, and the deco capitals have marks as heavy as their crossbars.
// All of this is upright and measured from the line, as the letters are. The slant comes later.
import { isSign } from './figures.js';
import { smooth } from './script.js';

const NAMES = {
  '\u0300': 'grave',
  '\u0301': 'acute',
  '\u0302': 'circumflex',
  '\u0303': 'tilde',
  '\u0304': 'macron',
  '\u0306': 'breve',
  '\u0307': 'dot',
  '\u0308': 'diaeresis',
  '\u030a': 'ring',
  '\u030b': 'double',
  '\u030c': 'caron',
  '\u0326': 'comma',
  '\u0327': 'cedilla',
  '\u0328': 'ogonek',
};
// letters that don't come apart into a letter and a mark
const OTHERS = {
  ø: ['o', 'slash'],
  Ø: ['O', 'slash'],
  ł: ['l', 'stroke'],
  Ł: ['L', 'stroke'],
  đ: ['d', 'bar'],
  Đ: ['D', 'bar'],
  ħ: ['h', 'bar'],
  Ħ: ['H', 'bar'],
  ı: ['i', 'dotless'],
  ŀ: ['l', 'middot'],
  Ŀ: ['L', 'middot'],
};
const PAIRS = { æ: 'ae', Æ: 'AE', œ: 'oe', Œ: 'OE' };
const ALL_CAPITALS = ['deco', 'roman']; // hands without small letters
const SHARP = ['book', 'chancery', 'italic', 'black']; // hands with a long s to begin a ß with. The rest write ss

// One character, as the letters and marks it is made of, or nothing if the pen can't write it
function split(ch, hand) {
  if (/^[a-zA-Z']$/.test(ch) || isSign(ch)) return { base: ch, marks: [] };
  if (ch === 'ß') return SHARP.includes(hand) ? { base: 'fs', marks: [], sharp: true } : { base: 'ss', marks: [] };
  if (ch === 'ẞ') return { base: 'SS', marks: [] };
  const [first, ...rest] = ch.normalize('NFD');
  const marks = rest.map((m) => NAMES[m]);
  if (marks.length > 1 || marks.includes(undefined)) return null; // two marks on one letter is for Vietnamese
  if (Object.hasOwn(PAIRS, first)) return { base: PAIRS[first], marks, pair: true };
  if (Object.hasOwn(OTHERS, first)) return { base: OTHERS[first][0], marks: [OTHERS[first][1], ...marks] };
  if (!/^[a-zA-Z]$/.test(first)) return null;
  // Latvian letters are said to have a cedilla, but it has always been a comma. That goes over a small g, turned round
  const capitals = ALL_CAPITALS.includes(hand);
  if (marks[0] === 'cedilla' && /[gklnrGKLNR]/.test(first)) marks[0] = first === 'g' && !capitals ? 'turned' : 'comma';
  // a caron on a tall letter becomes a stroke beside it
  if (marks[0] === 'caron' && (capitals ? /[lL]/ : /[dtlL]/).test(first)) marks[0] = 'beside';
  return { base: first, marks };
}
// Catalan writes l·l with the dot on the middle of the line
export const compose = (text) => String(text).normalize('NFC').replace(/l·/g, 'ŀ').replace(/L·/g, 'Ŀ');
export const canWrite = (ch) => ch === '"' || !!split(ch, 'book');

// a word as plain letters for a hand to write, and what to do to them afterwards. `at` counts plain letters
export function plan(word, hand) {
  let plain = '';
  const extras = [];
  // straight quotation marks open before a word, and close after it
  const curled = compose(word).replace(/"/g, (_, i, all) => (/^[“„(¡¿"]*$/.test(all.slice(0, i)) ? '“' : '”'));
  for (const ch of curled) {
    const one = split(ch, hand);
    if (!one) continue;
    const at = plain.length;
    plain += one.base;
    for (const mark of one.marks)
      extras.push({
        at,
        mark,
        ch: ALL_CAPITALS.includes(hand) ? one.base[0].toUpperCase() : one.base[0],
        polish: /[ćńśźĆŃŚŹ]/.test(ch),
        of: one.base,
      });
    if (one.pair) extras.push({ at, mark: 'pair' });
    if (one.sharp) extras.push({ at, mark: 'sharp' });
  }
  return { plain, extras };
}

// ---- The shapes. x runs from the middle of the mark, y up from the bottom of it, and `w` is the width at each end or
// along the way. All are in fifths of the height of a small letter, which is about a nib
const line = (from, to, w) => ({ path: [from, to], w });
const curve = (points, w) => ({ path: points, w, round: true });
// `corner` is for shapes too small for the whole width of the nib, which are made with its corner
const SHAPES = {
  acute: ({ hand, polish, big }) =>
    hand === 'uncial'
      ? [line([0.85, 1.75], [-0.35, 0], [0.62, 0.12])] // long and fine, as in an Irish manuscript
      : polish
        ? [line([0.52, big ? 1.2 : 1.45], [0.02, 0], [0.78, 0.2])] // steeper, and a little to the right
        : [line([0.72, big ? 1.1 : 1.3], [-0.42, 0], [0.78, 0.18])],
  grave: ({ big }) => [line([-0.72, big ? 1.1 : 1.3], [0.42, 0], [0.78, 0.18])],
  double: () => [line([0.05, 1.3], [-0.75, 0], [0.6, 0.15]), line([1.05, 1.3], [0.25, 0], [0.6, 0.15])],
  // the nib is so wide for its size that a thin line reaches half a nib past both its ends
  circumflex: ({ narrow, pressed }) => {
    const x = narrow ? 0.78 : 0.95;
    if (pressed) return [line([-x, 0], [0.04, 1.15], [0.22, 0.4]), line([0, 1.15], [x, 0], [0.62, 0.42])];
    return [line([-0.74 * x, 0.28], [-0.34, 0.74], [0.3, 0.26]), line([-0.02, 1.02], [0.86 * x, 0.12], [0.55, 0.45])];
  },
  caron: ({ narrow, pressed }) => {
    const x = narrow ? 0.78 : 0.95;
    if (pressed) return [line([-x, 1.15], [0.02, 0], [0.62, 0.45]), line([-0.02, 0], [x, 1.15], [0.38, 0.22])];
    return [line([-0.86 * x, 1.1], [-0.02, 0.18], [0.55, 0.45]), line([0.3, 0.46], [0.72 * x, 0.92], [0.26, 0.3])];
  },
  tilde: ({ narrow }) => {
    const x = narrow ? 0.8 : 1.1;
    return [{ ...curve([[-x, 0.2], [-0.55 * x, 0.8], [0.45 * x, 0.34], [x, 0.95]], [0.12, 0.5, 0.5, 0.12]), corner: true }]; // prettier-ignore
  },
  macron: ({ narrow }) => [line([narrow ? -0.75 : -1, 0.45], [narrow ? 0.75 : 1, 0.45], [0.42, 0.42])],
  breve: ({ narrow }) => {
    const x = narrow ? 0.7 : 0.85;
    return [{ ...curve([[-x, 1.05], [-0.6 * x, 0.3], [0, 0.08], [0.6 * x, 0.3], [x, 1.05]], [0.14, 0.4, 0.58, 0.4, 0.14]), corner: true }]; // prettier-ignore
  },
  ring: () => {
    const [r, y] = [0.62, 0.72],
      round = Array.from({ length: 9 }, (_, i) => {
        const a = 2.4 + (i / 8) * 2 * Math.PI;
        return [r * Math.cos(a), y + r * Math.sin(a)];
      });
    return [{ ...curve(round, [0.24, 0.4, 0.42, 0.26, 0.24, 0.38, 0.42, 0.28, 0.24]), corner: true }];
  },
  dot: () => [{ dot: [0, 0.42] }],
  middot: () => [{ dot: [0, 0] }],
  // in German handwriting the two dots were once two short strokes, and before that a small e
  diaeresis: ({ hand, narrow }) => {
    const x = narrow ? 0.66 : 0.82;
    return hand === 'black'
      ? [-1, 1].map((m) => line([0.62 * m + 0.12, 1.15], [0.62 * m - 0.12, 0], [0.62, 0.3]))
      : [{ dot: [-x, 0.42] }, { dot: [x, 0.42] }];
  },
  beside: () => [line([0.12, 0], [-0.22, -1.25], [0.68, 0.14])],
  turned: () => [line([-0.2, 0.1], [0.22, 1.25], [0.75, 0.16])],
  comma: () => [line([0.18, 0], [-0.26, -1.15], [0.75, 0.14])],
  // these two hang from the ink itself, starting `inside` it
  cedilla: ({ inside = 0.15 }) => [
    { ...curve([[0.04, inside], [0, -0.2], [0.26, -0.44], [0.42, -0.78], [0.1, -1.1], [-0.48, -0.98]], [0.26, 0.26, 0.36, 0.5, 0.38, 0.12]), corner: true }, // prettier-ignore
  ],
  ogonek: ({ inside = 0.15 }) => [
    { ...curve([[0.06, inside], [-0.24, -0.26], [-0.4, -0.7], [-0.12, -1.08], [0.42, -0.98]], [0.24, 0.32, 0.46, 0.38, 0.12]), corner: true }, // prettier-ignore
  ],
};
const BELOW = ['comma', 'cedilla', 'ogonek'];

// The underside of some ink: for each narrow column, how low it goes and how thick it is there.
// Each stroke is a list of points, made by a nib held at an angle or, if `pointed`, by one that follows the line
const COLUMN = 0.1;
export function underside(strokes, angle) {
  const columns = new Map();
  for (const { pts, pointed, turn } of strokes)
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]],
        long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (!long) continue;
      const n = Math.ceil(long / 0.06);
      for (let k = 0; k <= n; k++) {
        const f = k / n,
          mix = (j, other) => (a[j] ?? other) + ((b[j] ?? other) - (a[j] ?? other)) * f,
          at = ((angle + mix(2, turn || 0)) * Math.PI) / 180,
          [dx, dy] = pointed ? [(a[1] - b[1]) / long, (b[0] - a[0]) / long] : [Math.cos(at), Math.sin(at)],
          half = (mix(4, 1) || 1) / 2;
        for (let t = -1; t <= 1; t += 0.1) {
          const key = Math.round((mix(0) + dx * half * t) / COLUMN);
          if (!columns.has(key)) columns.set(key, []);
          columns.get(key).push(mix(1) + dy * half * t);
        }
      }
    }
  return [...columns]
    .map(([key, ys]) => {
      ys.sort((a, b) => a - b);
      const gap = ys.findIndex((y, i) => i && y - ys[i - 1] > 0.15);
      return { x: key * COLUMN, low: ys[0], thick: (gap < 0 ? ys.at(-1) : ys[gap - 1]) - ys[0] };
    })
    .sort((a, b) => a.x - b.x);
}

const along = (list, f) => {
  const k = f * (list.length - 1),
    i = Math.min(list.length - 2, Math.floor(k));
  return list[i] + (list[i + 1] - list[i]) * (k - i);
};
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));

// Turns a shape into the points of a stroke. `put` says where it goes on the sheet
function drawn({ path, w, round, corner, dot }, { p, put, pressed, heavy, model }) {
  if (dot) {
    const [x, y] = put(dot);
    if (pressed) {
      // a round press with a pointed nib, or a disc as heavy as a stem
      const r = p.hand === 'script' ? 0.075 * p.xh : 0.42 * heavy,
        wide = p.hand === 'script' ? p.shade * 1.1 : heavy * 1.05;
      return range(13, (f) => [x, y + r - 2 * r * f, 0, 0, wide * (0.3 + 0.7 * Math.sin(Math.PI * (0.04 + 0.92 * f)) ** 0.5)]); // prettier-ignore
    }
    // the same press as the dot of an i
    return range(8, (f) => [x - 0.17 + 0.34 * f, y + 0.16 - 0.32 * f, model.turn, 0, 0, model.ink]);
  }
  const line = round
    ? [put(path[0]), ...smooth(path.map(put))]
    : range(24, (f) => put([path[0][0] + (path[1][0] - path[0][0]) * f, path[0][1] + (path[1][1] - path[0][1]) * f]));
  const n = line.length - 1;
  if (pressed || corner)
    return line.map(([x, y], i) => [
      x,
      y,
      0,
      0,
      Math.max(0.1, along(w, i / n) * heavy),
      corner && !pressed ? model.ink : 0,
    ]);
  // the nib is turned to whatever angle to the stroke makes it as wide as it should be, starting from the nearest
  let was = p.angle;
  return line.map(([x, y], i) => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(n, i + 1)]],
      way = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
      open = (Math.asin(Math.min(1, along(w, i / n))) * 180) / Math.PI;
    let best = null;
    for (const side of [way - open, way + open]) {
      const angle = side + 180 * Math.round((was - side) / 180);
      if (best === null || Math.abs(angle - was) < Math.abs(best - was)) best = angle;
    }
    was = best;
    return [x, y, best - p.angle, 0, 0, model.ink];
  });
}

// ---- Putting them on

const span = (list) => [Math.min(...list), Math.max(...list)];

// adds the marks to a word that has been written. `bodies`, from the joined hands, says where each letter stands
export function mark(p, word, extras) {
  if (!extras.length) return word;
  const X = p.xh,
    U = X / 5,
    pressed = p.hand === 'script' || p.hand === 'deco',
    heavy = p.hand === 'script' ? p.shade * 0.92 : p.hand === 'deco' ? p.weight * X * 1.05 : 1;
  let { strokes } = word;
  const added = [],
    of = (at) => strokes.filter((s) => s.L === word.first + at),
    move = (from, by) => {
      for (const s of strokes) if (s.L >= word.first + from) s.pts = s.pts.map(([x, ...rest]) => [x + by, ...rest]);
      for (const body of (word.bodies || []).slice(from)) for (const q of body) q[0] += by;
      word.w += by;
    };
  const thick = pressed ? 0.45 * heavy : 0.35; // about half a stem

  for (const { at, mark: name } of extras) {
    if (name === 'pair' && p.hand !== 'script') {
      // the second letter moves up until it stands against the first
      const [, right] = span(of(at).flatMap((s) => s.pts.map((q) => q[0]))),
        [left] = span(of(at + 1).flatMap((s) => s.pts.map((q) => q[0])));
      move(at + 1, right - left - (word.text[at] < 'a' ? 0.25 : 0.1));
    }
    if (name === 'sharp') {
      // a long s is an f without its bar, and the other s tucks in under the hook
      const bar = of(at).filter((s) => {
        const [low, high] = span(s.pts.map((q) => q[1]));
        return high - low < 0.4 * X && low > 0.6 * X && high < 1.25 * X;
      });
      strokes = strokes.filter((s) => !bar.includes(s));
      const stems = of(at).flatMap((s) => s.pts.filter((q) => q[1] > 0.1 * X && q[1] < 0.9 * X).map((q) => q[0])),
        next = of(at + 1).flatMap((s) => s.pts.map((q) => q[0]));
      if (stems.length) move(at + 1, Math.min(0, Math.max(...stems) + 1.15 - Math.min(...next)));
    }
  }

  for (const { at, mark: name, ch, polish, of: base } of extras) {
    if (name === 'pair' || name === 'sharp') continue;
    const big = ch < 'a',
      L = word.first + at,
      above = !BELOW.includes(name) && !['slash', 'stroke', 'bar', 'middot', 'beside', 'dotless'].includes(name);
    // the dot of an i makes way for anything else that goes there
    if ((above || name === 'dotless') && /[ij]/.test(ch))
      strokes = strokes.filter((s) => s.L !== L || Math.min(...s.pts.map((q) => q[1])) < 1.02 * X);
    const mine = of(at),
      pts = word.bodies ? word.bodies[at] : mine.flatMap((s) => s.pts),
      high = Math.max(...pts.map((q) => q[1])),
      // the body of the letter, leaving out sweeps that start or end beyond it
      band = pts.filter((q) => q[1] > 0.25 * Math.min(high, X) && q[1] < 0.8 * (big ? high : Math.min(high, X))),
      [x0, x1] = span((band.length ? band : pts).map((q) => q[0]));
    // an open letter is as wide as its arms, and what hangs from one hangs from its foot
    const foot = pts.filter((q) => q[1] < 0.3 * X),
      whole = /[cegsCGS]/.test(ch) && !word.bodies ? pts : null,
      [w0, w1] = BELOW.includes(name) && foot.length ? span(foot.map((q) => q[0])) : whole ? span(whole.map((q) => q[0])) : [x0, x1]; // prettier-ignore
    let cx = (w0 + w1) / 2;
    if (base.length > 1) cx = (x1 + span(of(at + 1).flatMap((s) => s.pts.map((q) => q[0])))[1]) / 2;
    const near = pts.filter((q) => Math.abs(q[0] - cx) < 0.9 * U).map((q) => q[1]),
      tall = !big && /[bdfhklt]/.test(ch),
      // a capital is as high as it goes anywhere, since a U is open at the top
      over = pts.filter((q) => q[0] > x0 - 0.1 && q[0] < x1 + 0.1).map((q) => q[1]),
      top = big ? Math.max(...over) : tall ? Math.max(...(near.length ? near : [high])) : X - (pressed ? 0 : 0.35),
      narrow = x1 - x0 < 0.24 * X,
      model = { turn: mine[0]?.pts[0]?.[2] || 0, ink: p.hand === 'italic' ? 0 : -0.12 };
    const lay = (shape, [x, y], extra = {}) => {
      const s = {
        pts: drawn(shape, { p, put: ([a, b]) => [x + a * U, y + b * U], pressed, heavy, model }),
        L,
        sites: [],
        flick: !shape.dot,
        mark: name,
        ...extra,
      };
      if (pressed || (shape.corner && !shape.dot)) s.pointed = true;
      return s;
    };

    // the stem of the letter at some height, on its left unless it is a d
    const stemAt = (y) => {
      const level = pts.filter((q) => Math.abs(q[1] - y) < 0.1 * X).map((q) => q[0]);
      return level.length ? (ch === 'd' ? Math.max(...level) : Math.min(...level)) : big ? x0 : cx;
    };
    if (name === 'dotless') continue;
    if (name === 'slash') {
      const out = 0.3 * U;
      added.push(lay({ path: [[x0 - out - cx, -0.5 * U], [x1 + out - cx, (big ? high : X) + 0.5 * U]].map(([a, b]) => [a / U, b / U]), w: [0.24, 0.24] }, [cx, 0])); // prettier-ignore
    } else if (name === 'stroke') {
      // always on a slope. It crosses the stem of an l a little above the middle
      const y = (big ? 0.46 : 0.56) * high;
      added.push(lay(line([-0.72, -0.42], [big ? 1.35 : 0.9, big ? 0.72 : 0.52], [0.34, 0.34]), [stemAt(y), y]));
    } else if (name === 'bar') {
      const y = big ? (ch === 'H' ? 0.76 : 0.5) * high : X + 0.45 * (high - X),
        stem = stemAt(y);
      const to = ch === 'H' ? (x1 - x0) / U + 0.75 : 0.8;
      added.push(
        lay(line([ch === 'd' ? -1.25 : -0.9, 0], [to + (p.hand === 'script' ? 0.6 : 0), 0], [0.34, 0.34]), [stem, y]),
      );
    } else if (name === 'middot') {
      added.push(lay(SHAPES.middot()[0], [x1 + 1.35 * U, 0.5 * (big ? high : X)]));
    } else if (name === 'beside') {
      const up = Math.max(high, X * 1.2) + 0.1 * U,
        edge = Math.max(...pts.filter((q) => q[1] > 0.7 * high && q[1] < 0.9 * high).map((q) => q[0]));
      const right = big ? x0 + 1.5 * U : edge + 1.05 * U;
      added.push(...SHAPES.beside().map((s) => lay(s, [right, up])));
    } else if (BELOW.includes(name)) {
      const hang = Math.min(0, ...pts.filter((q) => Math.abs(q[0] - cx) < 0.6 * U).map((q) => q[1] - 0.4));
      if (name === 'comma') added.push(...SHAPES.comma().map((s) => lay(s, [cx, hang - 0.75 * U])));
      else {
        // joined letters share their strokes, so there it is the ink that lies along this one. It is all hairline at
        // the foot, though how hard the pen is pressed has not been settled yet
        const joined = word.bodies && pressed,
          fine = (s) => ({ ...s, pointed: true, pts: s.pts.map(([x, y]) => [x, y, 0, 0, 0.14]) }),
          along = (c) => pts.some(([x, y]) => Math.abs(x - c.x) < 0.3 && Math.abs(y - c.low) < 0.4),
          ink = joined ? underside(strokes.map(fine), p.angle).filter(along) : underside(mine, p.angle);
        const under = ink.filter((c) => c.x > w0 - 0.6 && c.x < w1 + 0.6 && c.low < 0.3 * X),
          floor = (list) => Math.min(...list.map((c) => c.low));
        let spot;
        if (name === 'ogonek' && /[aAeEiIuU]/.test(ch)) {
          // from the last place where the letter stands on the line
          const right = under.filter((c) => c.x >= (big || /[au]/.test(ch) ? cx : w0)),
            stands = (right.length ? right : under).filter((c, _, all) => c.low < floor(all) + 0.3);
          spot = stands.findLast((c) => c.x <= stands.at(-1).x - 0.3 * U) || stands.at(-1);
        } else if (joined) spot = under.reduce((a, b) => (b.low < a.low ? b : a));
        else spot = under.reduce((a, b) => (Math.abs(b.x - cx) < Math.abs(a.x - cx) ? b : a));
        const inside = Math.min(0.07, (0.25 * spot.thick) / U); // just enough to join, as ink over ink shows dark
        added.push(...SHAPES[name]({ inside }).map((s) => lay(s, [spot.x, spot.low])));
      }
    } else {
      // over the letter, as near as it can go without touching anything next to it
      const others = [...strokes, ...added].filter((s) => s.L !== L).flatMap((s) => s.pts),
        gap = (big || tall ? 0.8 : 0.95) * U + (pressed ? 0.25 * heavy : 0.1),
        shapes = SHAPES[name]({ hand: p.hand, polish, big, narrow, pressed });
      const middle = name === 'dot' || name === 'diaeresis' || name === 'ring' ? 0.1 * U : 0;
      let best = null;
      for (const up of [0, 0.4, 0.8, 1.2, 1.7])
        for (const over of [0, 0.25, -0.25, 0.5, -0.5]) {
          const list = shapes.map((s) => lay(s, [cx + over * U, top + gap + middle + up * U])),
            clear = Math.min(9, ...list.flatMap((s) => s.pts.map(([x, y]) => Math.min(9, ...others.filter((q) => Math.abs(q[0] - x) < 1.1 && Math.abs(q[1] - y) < 1.1).map((q) => Math.hypot(q[0] - x, q[1] - y)))))); // prettier-ignore
          const cost = Math.max(0, 0.95 - clear) * 6 + up + Math.abs(over) * 0.8;
          if (!best || cost < best.cost - 1e-9) best = { cost, list };
        }
      added.push(...best.list);
    }
  }
  return { ...word, strokes: [...strokes, ...added] };
}
