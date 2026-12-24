// Layout: letters into words, words into lines.
import { radians, wander } from './geometry.js';
import { scribe } from './letters.js';
import { BARS, pairGap } from './spacing.js';

const TALL = 'bdfhijklt'; // letters an f must duck under
const HANGS = 'fgjpqy'; // letters with something below the line
const JOINS_FROM = 'acdehiklmntu',
  JOINS_TO = 'ijmnpruvwy'; // which letters can give, and take, a joining stroke

// what each letter needs to know about its neighbours
export function contexts(text, join, first = 0) {
  const has = (set, ch) => !!ch && set.includes(ch);
  return [...text].map((ch, i, all) => {
    const prev = all[i - 1],
      next = all[i + 1];
    return {
      index: first + i,
      join: !!join && has(JOINS_FROM, ch) && has(JOINS_TO, next),
      tieNext: has(BARS, ch) && has(BARS, next),
      tuck: ch === 'f' && has(TALL, next),
      short: has('fj', ch) && has(HANGS, prev),
    };
  });
}

export function setWord(p, text, first = 0) {
  const pen = scribe(p),
    around = contexts(text, p.join, first);
  [...text].forEach((ch, i, all) => {
    pen.write(ch, around[i]);
    if (i + 1 < all.length)
      pen.advance(
        pairGap(p, ch, all[i + 1], around[i], around[i + 1]) +
          p.width * p.xh * p.space * 0.1 * p.drift * wander(first + i, 2),
      );
  });
  pen.finish();
  return { strokes: pen.strokes, w: pen.x, text };
}

// The space between words is measured like the space between letters, then opened up,
// so it looks the same after an r as after an n
export function wordGap(p, before, after) {
  const pair = before.at(-1) + after[0],
    left = contexts(before, p.join).at(-1),
    [right] = contexts(after, p.join);
  return pairGap(p, pair[0], pair[1], left, right) + 0.85 * p.width * p.xh * p.space;
}

// aspect is the sheet's width over its height
export function setLines(p, text, aspect) {
  let n = 0;
  const words = text
    .split(' ')
    .filter(Boolean)
    .map((t) => {
      const o = setWord(p, t, n);
      n += t.length;
      return o;
    });
  words.forEach((o, i) => (o.space = i + 1 < words.length ? wordGap(p, o.text, words[i + 1].text) : 0));
  const reach = p.xh * (1 + 2 * p.asc),
    pitch = reach + 0.8;
  // try every sensible line break and keep the one that shows the letters largest
  let best = null;
  const wide = words.reduce((a, o) => a + o.w + o.space, 0);
  for (let lim = wide; lim > wide / 8; lim *= 0.96) {
    const rows = [[]];
    let w = 0,
      mx = 0;
    for (const o of words) {
      if (rows.at(-1).length && w + o.w > lim) {
        rows.push([]);
        w = 0;
      }
      rows.at(-1).push(o);
      mx = Math.max(mx, w + o.w);
      w += o.w + o.space;
    }
    const s = Math.min(aspect / (mx + 4), 1 / (rows.length * pitch));
    if (!best || s > best.top * 0.985) best = { top: Math.max(s, best ? best.top : 0), rows }; // near-ties go to the more even lines
  }
  const k = Math.tan(radians(p.slant)),
    out = [];
  best.rows.forEach((row, r) => {
    let ox = 0;
    for (const o of row) {
      for (const s of o.strokes) {
        const kk = k + Math.tan(0.035 * p.drift * wander(s.L, 4)),
          by = 0.22 * p.drift * wander(s.L, 5);
        let lo = 1e9,
          hi = -1e9;
        const q = s.pts.map(([a, b]) => {
          lo = Math.min(lo, b);
          hi = Math.max(hi, b);
          return [ox + a + b * k + (b - p.xh / 2) * (kk - k), b + by - r * pitch];
        });
        out.push({ ...s, pts: q, lo, hi });
      }
      ox += o.w + o.space;
    }
  });
  return {
    strokes: out,
    rows: best.rows.length,
    pitch,
    lo: Math.min(...out.map((s) => s.lo)) - 0.5,
    hi: Math.max(...out.map((s) => s.hi)) + 0.5,
  };
}
