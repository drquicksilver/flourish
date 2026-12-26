// Swashes for the broad-pen hands and for script: strokes of the letters themselves that carry on further than they
// need to. A T whose bar runs up into the loop of the h after it, an ascender that starts far back over the word, a t
// whose crossbar runs on, a tail that sweeps back underneath. Each must keep clear of every other letter, or it isn't made.
import { wander } from './geometry.js';
import { smooth } from './script.js';

export const SWASHES = { none: 'Plain', some: 'A few', many: 'Many' };

const CLEAR = 0.95; // how near another stroke may come, in nib widths, from the middle of one to the middle of the other
const TALL = {
  book: 'bdhkl',
  chancery: 'bdhkl',
  italic: 'bdhkl',
  black: 'bhkl', // its d leans back over itself, as an uncial one does
  uncial: 'bhkl',
  script: 'bhkl',
};

// what every letter has already drawn, sorted into squares
function sorted(strokes) {
  const squares = new Map(),
    key = (x, y) => Math.floor(x / CLEAR) * 4096 + Math.floor(y / CLEAR);
  const add = (s) => {
    for (const [x, y] of s.pts) {
      const k = key(x, y);
      squares.has(k) ? squares.get(k).push([x, y, s]) : squares.set(k, [[x, y, s]]);
    }
  };
  strokes.forEach(add);
  return {
    add,
    clear: (pts, own) =>
      pts.every(([x, y]) => {
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++)
            for (const [a, b, s] of squares.get(key(x + i * CLEAR, y + j * CLEAR)) || [])
              if (!own.includes(s) && Math.hypot(a - x, b - y) < CLEAR) return false;
        return true;
      }),
  };
}

// Where the stem of a tall letter begins in earnest, below its head: the stroke, and which of its points
function stemOf(letter, X) {
  let best = null;
  for (const s of letter) {
    const ys = s.upright.map((q) => q[1]);
    let i = ys.findIndex((y) => y > 1.4 * X);
    if (i < 0) continue;
    while (i < ys.length - 1 && !(ys[i] < 1.2 * X)) i++;
    if (ys[i] >= 1.2 * X || Math.min(...ys.slice(i)) > 0.4 * X) continue;
    best = { s, i };
  }
  return best;
}

export function adorn(p, strokes) {
  const tall = TALL[p.hand];
  if (!tall || !(p.swash === 'some' || p.swash === 'many')) return [];
  const X = p.xh,
    page = sorted(strokes),
    made = [],
    most = p.swash === 'some' ? 2 : 9;
  // the letters in order, each with its strokes and which word and line it is in
  const letters = [];
  for (const s of strokes.filter((o) => !o.mark))
    (letters[s.L] ||= { ch: s.ch, row: s.row, word: s.word, L: s.L, strokes: [] }).strokes.push(s);
  const all = letters.filter(Boolean),
    used = new Set();

  // puts new points in place of the ones a stroke has now, if there is room for them
  const redraw = (s, before, kept, after, own, name, letter) => {
    const model = kept[0],
      ink = model.length > 5 ? Math.max(-0.25, model[5]) : 0, // thin enough to look light, but not dry
      turn = model[2];
    const dress = ([x, y]) => (model.length > 2 ? [x, y, turn, 0.6, model[4] || 0, ink] : [x, y]);
    const start = before.map(dress),
      end = after.map(dress);
    if (
      !page.clear(
        [...start, ...end].map((q) => s.put(q)),
        own,
      )
    )
      return false;
    const gone = s.upright.length;
    s.upright = [...start, ...kept, ...end];
    s.pts = s.upright.map((q) => s.put(q));
    s.hi = Math.max(s.hi, ...s.upright.map((q) => q[1]));
    s.swashed = before.length ? [0, before.length] : [kept.length, s.upright.length]; // which of its points are new
    // places where a flourish could join move along with the points
    const shift = before.length ? s.upright.length - gone : 0;
    s.sites = s.sites
      .filter((o) => after.length === 0 && o.keep + shift > before.length)
      .map((o) => ({ ...o, keep: o.keep + shift }));
    page.add(s);
    used.add(letter.L);
    made.push({ name, letter: letter.L, row: letter.row });
    return true;
  };
  const line = (points, arrive) => [points[0], ...smooth(points, undefined, arrive)];
  // up to the right of a stem, over the top and down into it
  const loop = (x, y, z) => [
    [x + 0.33 * z * X, y + 0.2 * z * X],
    [x + 0.47 * z * X, y + 0.42 * z * X],
    [x + 0.3 * z * X, y + 0.55 * z * X],
    [x + 0.07 * z * X, y + 0.38 * z * X],
  ];
  // a tall letter sheds its own head for one of these
  const behead = (letter, stem, before, name, others = []) => {
    const heads = letter.strokes.filter((s) => s !== stem.s && Math.min(...s.upright.map((q) => q[1])) > 1.25 * X);
    const done = redraw(stem.s, before, stem.s.upright.slice(stem.i), [], [...letter.strokes, ...others], name, letter);
    if (done) for (const s of heads) strokes.splice(strokes.indexOf(s), 1);
    return done;
  };

  const ligature = (T, h) => {
    const stem = stemOf(h.strokes, X);
    if (!stem) return false;
    const bar = T.strokes.reduce((a, s) => {
      const xs = s.upright.filter((q) => q[1] > 0.7 * p.cap * X).map((q) => q[0]),
        wide = xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
      return !a || wide > a.wide ? { s, wide } : a;
    }, null);
    const from = bar.s.upright,
      sx = stem.s.upright[stem.i][0],
      x0 = Math.min(...from.map((q) => q[0])),
      middle = x0 + 0.5 * bar.wide,
      part = from.slice(0, from.findIndex((q) => q[0] > middle) + 1);
    if (part.length < 4) return false;
    // the bar as it was, as far as its middle, and from there across to the other letter
    const y = part.at(-1)[1],
      [ax, ay] = part[0],
      join = stem.s.upright[stem.i];
    for (const z of [1.1, 0.95, 0.8]) {
      const curl = p.hand === 'script' || p.hand === 'black' ? [] : [[ax + 0.02 * X, ay - 0.34 * X], [ax - 0.2 * X, ay - 0.16 * X]]; // prettier-ignore
      const points = [
        ...curl,
        ...[0.25, 0.6, 1].map((f) => part[Math.round(f * (part.length - 1))]),
        [(middle + sx) / 2, y - 0.03 * X],
        [sx - 0.1 * X, y + 0.03 * X],
        ...loop(sx, y, z),
        join,
      ];
      const before = line(points, [0, -1]).slice(0, -1);
      if (!behead(h, stem, before, 'ligature', T.strokes)) continue;
      strokes.splice(strokes.indexOf(bar.s), 1);
      used.add(T.L);
      return true;
    }
    return false;
  };
  // from far back over the word, on a wave
  const crown = (letter) => {
    const stem = stemOf(letter.strokes, X);
    if (!stem) return false;
    const join = stem.s.upright[stem.i],
      [sx] = join,
      base = (p.hand === 'script' ? 1.72 : 1.5) * X;
    for (const l of [2.9, 2.4, 1.9, 1.5, 1.15])
      for (const up of [0, 0.14]) {
        const y = base + up * X,
          x = sx - l * X;
        const points = [
          [x + 0.24 * X, y - 0.2 * X],
          [x + 0.02 * X, y - 0.06 * X],
          [x + 0.1 * X, y + 0.22 * X],
          [x + 0.24 * l * X, y + 0.33 * X],
          [x + 0.62 * l * X, y + 0.12 * X],
          [sx - 0.1 * X, y + 0.04 * X],
          ...loop(sx, y, 1),
          join,
        ];
        if (behead(letter, stem, line(points, [0, -1]).slice(0, -1), 'crown')) return true;
      }
    return false;
  };
  // the crossbar of a t that ends a word
  const bar = (letter) => {
    const s = letter.strokes.find((o) => {
      const ys = o.upright.map((q) => q[1]),
        xs = o.upright.map((q) => q[0]);
      return (
        Math.max(...ys) - Math.min(...ys) < 0.35 * X && Math.max(...xs) - Math.min(...xs) > 0.35 * X && ys[0] > 0.6 * X
      );
    });
    if (!s || p.hand === 'script') return false;
    const [x, y] = s.upright.at(-1);
    for (const l of [1.5, 1.15, 0.85]) {
      const after = smooth(
        [[x, y], [x + 0.35 * l * X, y + 0.02 * X], [x + 0.75 * l * X, y - 0.02 * X], [x + l * X, y + 0.18 * X], [x + 0.93 * l * X, y + 0.4 * X]], // prettier-ignore
        [1, 0.1],
      );
      if (redraw(s, [], s.upright, after, letter.strokes, 'bar', letter)) return true;
    }
    return false;
  };
  // a tail on its way down, that turns and runs back under the word
  const tail = (letter) => {
    const s = letter.strokes.reduce((a, b) => (b.lo < a.lo ? b : a));
    if (s.lo > -0.25 * X || p.hand === 'script' || s.dot) return false;
    const i = s.upright.findIndex((q, j, u) => q[1] < -0.12 * X && u[j - 1] && u[j - 1][1] > q[1]);
    if (i < 4) return false;
    const kept = s.upright.slice(0, i),
      [x, y] = kept.at(-1),
      [a, b] = kept.at(-4);
    for (const l of [3.4, 2.8, 2.2, 1.7, 1.3]) {
      const after = smooth(
        [[x, y], [x - 0.3 * X, y - 0.38 * X], [x - 0.32 * l * X, y - 0.52 * X], [x - 0.7 * l * X, y - 0.34 * X], [x - l * X, y - 0.5 * X], [x - (l + 0.12) * X, y - 0.28 * X], [x - (l - 0.12) * X, y - 0.18 * X]], // prettier-ignore
        [x - a, y - b],
      );
      if (redraw(s, [], kept, after, letter.strokes, 'tail', letter)) return true;
    }
    return false;
  };

  // a T and the tall letter after it, wherever they come together. This one doesn't count towards the few
  all.forEach((T, i) => {
    const h = all[i + 1];
    if (T.ch === 'T' && h && h.word === T.word && tall.includes(h.ch)) ligature(T, h);
  });
  // then whichever have most reason to: long ascenders on the first line, tails on the last, the ends of words
  const lastRow = Math.max(...all.map((o) => o.row)),
    places = [];
  all.forEach((o, i) => {
    if (used.has(o.L)) return;
    const ends = !all[i + 1] || all[i + 1].word !== o.word,
      luck = 0.5 * wander(o.L * 3 + p.arrange * 17, 91);
    let start = i;
    while (start && all[start - 1].word === o.word) start--;
    if (tall.includes(o.ch) && i - start > 1)
      places.push({ make: () => crown(o), worth: (o.row ? 0.55 : 1.3) + (ends ? 0.5 : 0) + 0.06 * (i - start) + luck });
    if (o.ch === 't' && ends) places.push({ make: () => bar(o), worth: 0.9 + luck });
    if ('yj'.includes(o.ch)) places.push({ make: () => tail(o), worth: (o.row === lastRow ? 1.2 : 0.3) + luck });
  });
  let n = 0;
  for (const { make } of places.sort((a, b) => b.worth - a.worth)) if (n < most && make()) n++;
  return made;
}
