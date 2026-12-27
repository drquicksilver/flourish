// Layout: letters into words, words into lines.
import * as black from './black.js';
import { book, chancery } from './book.js';
import * as deco from './deco.js';
import { isPoint, isSign, roomBeside, setMixed } from './figures.js';
import { joined } from './carry.js';
import { cypher } from './emblem.js';
import { flourish } from './flourish.js';
import { radians, wander } from './geometry.js';
import { scribe } from './letters.js';
import { mark, plan } from './marks.js';
import { growsFrom } from './offhand.js';
import { setMusic } from './music.js';
import { ornament } from './ornament.js';
import * as roman from './roman.js';
import * as script from './script.js';
import { SECOND, THEME_INK, goldOf, palette } from './settings.js';
import { BARS, pairGap } from './spacing.js';
import { swash } from './swash.js';
import { adorn } from './swashes.js';
import { dice, shapeOf } from './shapes.js';
import * as uncial from './uncial.js';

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
  const bodies = [];
  [...text].forEach((ch, i, all) => {
    const from = pen.x,
      w = pen.write(ch, around[i]),
      own = pen.strokes.filter((s) => s.L === first + i).flatMap((s) => s.pts),
      high = Math.max(...own.map((q) => q[1]));
    // joining strokes reach out of a letter, so its body is from where it starts to where the next one could
    bodies.push([0, 0.5, 1].flatMap((f) => [0, w].map((a) => [from + a, f * high])).concat(own.filter((q) => q[0] >= from - 0.1 && q[0] <= from + w + 0.1))); // prettier-ignore
    if (i + 1 < all.length)
      pen.advance(
        pairGap(p, ch, all[i + 1], around[i], around[i + 1]) +
          p.width * p.xh * p.space * 0.1 * p.drift * wander(first + i, 2),
      );
  });
  pen.finish();
  return { strokes: pen.strokes, w: pen.x, text, first, bodies };
}

// The space between words is measured like the space between letters, then opened up,
// so it looks the same after an r as after an n
export function wordGap(p, before, after) {
  const pair = before.at(-1) + after[0],
    left = contexts(before, p.join).at(-1),
    [right] = contexts(after, p.join);
  return pairGap(p, pair[0], pair[1], left, right) + 0.85 * p.width * p.xh * p.space;
}

// What sets one hand apart from another, once its letters are drawn
const HANDS = {
  italic: {
    setWord,
    wordGap,
    flourish,
    lean: (p) => p.slant,
    pitch: (p) => p.xh * (1 + 2 * p.asc) + 0.8,
  },
  script: {
    setWord: script.setWord,
    wordGap: script.wordGap,
    flourish: swash,
    lean: (p) => p.slope,
    pitch: (p) => p.xh * (1.3 + 1.9 * p.asc),
    centred: true,
    nest: (p) => ({ least: 2.05 * p.xh, clear: 0.28 * p.xh, slide: 1.1 * p.xh }),
    // pressure depends on the finished path, so it comes last
    finish: (s, p) => {
      s.upright = script.press(s.upright, p.shade, s.dot);
      s.pts = s.upright.map((q) => s.put(q));
    },
  },
};
HANDS.deco = {
  setWord: deco.setWord,
  wordGap: deco.wordGap,
  flourish: () => [],
  lean: () => 0,
  pitch: (p) => p.xh * (p.cap * 0.96 + 0.34),
  centred: true,
  inkByLine: true,
  level: true,
  // a drop line is gold, except that the first ink's later lines take the second ink's
  trim: (p, strokes, pitch) =>
    deco.dropLines(p, strokes, pitch).map((s) => ({
      ...s,
      ink: s.row && s.row % 2 === 0 && p.ink2 && p.ink2 !== 'none' ? 'second' : 'gold',
    })),
};
HANDS.uncial = {
  setWord: uncial.setWord,
  wordGap: uncial.wordGap,
  flourish: () => [],
  lean: () => 0,
  pitch: (p) => p.xh * (1.32 + 0.6 * p.asc),
  centred: true,
  nest: (p) => ({ least: 1.8 * p.xh, clear: 0.3 * p.xh, slide: 0 }),
  // the second ink is for capitals
  slot: (ch) => ((ch >= 'A' && ch <= 'Z') || ch === '&' || ch === '⁊' ? 1 : 0),
};
HANDS.black = {
  setWord: black.setWord,
  wordGap: black.wordGap,
  flourish: () => [],
  lean: () => 0,
  pitch: (p) => p.xh * (1.1 + 0.8 * p.asc),
  centred: true,
  nest: (p) => ({ least: 1.62 * p.xh, clear: 0.3 * p.xh, slide: 0.5 * p.xh }),
};
// in chancery, the crossbar of an e that ends the piece runs on and turns up
function runOut(p, strokes) {
  if (!(p.flourish > 0)) return [];
  const end = strokes.filter((s) => s.lineEnd === s.L && s.L === Math.max(...strokes.map((q) => q.L)));
  if (!end.length || !end[0].bare) return [];
  const [x, y] = [Math.max(...end.flatMap((s) => s.upright.map((q) => q[0]))), 0.42 * p.xh],
    X = p.xh,
    turn = end[0].upright[0][2] + 4,
    upright = script
      .smooth([
        [x - 0.42 * X, y],
        [x, y - 0.02 * X],
        [x + 0.5 * X, y - 0.05 * X],
        [x + 0.86 * X, y + 0.1 * X],
        [x + 0.92 * X, y + 0.38 * X],
      ])
      .map(([a, b]) => [a, b, turn, 0, 0, end[0].upright[0][5]]);
  strokes.splice(strokes.lastIndexOf(end.at(-1)) + 1, 0, {
    ...end[0],
    upright,
    pts: upright.map(end[0].put),
    flick: true,
  });
  return [];
}
HANDS.book = {
  ...book,
  flourish: () => [],
  lean: () => 0,
  pitch: (p) => p.xh * (1.3 + 0.8 * p.asc),
  centred: true,
};
HANDS.chancery = {
  ...chancery,
  flourish: runOut,
  lean: (p) => p.slant + 2,
  pitch: (p) => p.xh * (1.24 + 0.8 * p.asc),
  centred: true,
  inkByLine: true, // each line has an ink of its own
};
HANDS.roman = {
  setWord: roman.setWord,
  wordGap: roman.wordGap,
  flourish: () => [],
  lean: () => 0,
  pitch: (p) => p.xh * (1.36 + 0.4 * (p.cap - 1)),
  centred: true,
  level: true,
};
export const handOf = (p) => HANDS[p.hand] || HANDS.italic;

// How far apart lines must be for each to sit in the gaps of the one above, when every line may slide a little
// to either side. All the lines share one spacing, so the ruling stays even.
// rows are lists of points, each measured from its own baseline
export function nest(rows, { least, clear, slide }) {
  const BIN = 0.25,
    reach = Math.ceil(clear / BIN),
    bin = (x) => Math.round(x / BIN);
  // the outline of a line from below or above, widened by the clearance
  const outline = (points, side) => {
    const far = new Map();
    for (const [x, y] of points)
      for (let i = bin(x) - reach; i <= bin(x) + reach; i++)
        if (!far.has(i) || (y - far.get(i)) * side > 0) far.set(i, y);
    return far;
  };
  const steps = [0];
  for (let i = 1; i * BIN * 2 <= slide; i++) steps.push(2 * i, -2 * i);
  const pairs = rows.slice(1).map((row, i) => {
    const above = outline(rows[i], -1),
      below = outline(row, 1);
    return steps.map((step) => {
      let need = least;
      for (const [x, y] of below) if (above.has(x + step)) need = Math.max(need, y - above.get(x + step) + clear);
      return { step, need };
    });
  });
  const pitch = Math.max(least, ...pairs.map((all) => Math.min(...all.map((o) => o.need))));
  // of the places that allow this spacing, take the one nearest the middle
  const slides = [0];
  for (const all of pairs) slides.push(slides.at(-1) + BIN * all.find((o) => o.need <= pitch + 1e-9).step);
  const middle = (Math.min(...slides) + Math.max(...slides)) / 2;
  return { pitch, slides: slides.map((x) => x - middle) };
}

// Touches of the second ink, dropped into a stroke the moment it is written, while it is still wet.
// They go into the broadest downstrokes, where there is most ink for them to bloom in
function dropIn(p, strokes, n) {
  const X = p.xh,
    out = [];
  // the longest stretch of each stroke where the pen comes down broadly, without a break
  const falls = strokes.map((s) => {
    const runs = [[]];
    s.pts.slice(1).forEach((a, i) => {
      const b = s.pts[i],
        falling = b[1] - a[1] > 0.8 * Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (falling && (s.pointed ? a[4] > 0.4 : (a[4] || 1) > 0.6)) runs.at(-1).push(a);
      else if (runs.at(-1).length) runs.push([]);
    });
    const height = (run) => (run.length ? run[0][1] - run.at(-1)[1] : 0);
    return runs.reduce((a, b) => (height(b) > height(a) ? b : a));
  });
  const drop = falls.map((f) => (f.length ? f[0][1] - f.at(-1)[1] : 0));
  strokes.forEach((s, i) => {
    out.push(s);
    if (s.L >= n || drop[i] < 0.35 * X) return;
    const chance = (c) => wander(i * 5, 70 + c) * 0.5 + 0.5;
    if (chance(3) < 0.3) return; // not into every one
    const f = falls[i],
      from = Math.floor((0.2 + 0.4 * chance(0)) * f.length),
      top = f[from],
      // how broad the stroke is here: a nib turned to run along its own edge leaves only a hairline
      broad = s.pointed
        ? top[4]
        : (top[4] || 1) * Math.abs(Math.cos(((p.angle + (top[2] ?? s.turn ?? 0)) * Math.PI) / 180));
    if (broad < 0.5) return;
    const long = Math.min(0.5 * drop[i], X * (0.2 + 0.35 * chance(1)), top[1] - f.at(-1)[1]),
      wide = broad * (0.42 + 0.2 * chance(2));
    // the drop runs down the middle of the stroke it fell on, wherever that goes
    const across = (y) => {
      const k = f.findIndex((q) => q[1] <= y);
      if (k < 0) return f.at(-1)[0]; // rounding can put the last point a hair below the stretch
      if (k === 0) return f[0][0];
      const [a, b] = [f[k - 1], f[k]];
      return a[0] + ((b[0] - a[0]) * (a[1] - y)) / (a[1] - b[1]);
    };
    out.push({
      ...s,
      sites: [],
      pointed: true,
      level: false,
      flick: false,
      merged: false,
      dab: true,
      slot: 1,
      // a round bead that trails off downwards
      pts: Array.from({ length: 13 }, (_, j) => {
        const t = j / 12,
          bead = Math.sqrt(1 - (1 - Math.min(1, 0.08 + t * 3)) ** 2);
        return [across(top[1] - long * t), top[1] - long * t, 0, 0, wide * bead * (1 - 0.75 * t), 0.75 * (1 - 0.9 * t)];
      }),
    });
  });
  return out;
}

// The first letter of a word, whatever stands before it, and any other capital that stands among small letters
const isInitial = (text, i) =>
  (!isPoint(text[i]) && [...text.slice(0, i)].every(isPoint)) || (/\p{Lu}/u.test(text[i]) && /\p{Ll}/u.test(text));

// aspect is the sheet's width over its height
export function setLines(p, text, aspect) {
  if (p.hand === 'music') return setMusic(p, text, aspect);
  const hand = handOf(p);
  let n = 0;
  // a stroke, /, starts a new line, and one at the end keeps a single line whole. Without any, the best breaks are
  // worked out below
  const asked = text
    .split('/')
    .map((line) =>
      line
        .split(' ')
        .filter(Boolean)
        .map((t) => {
          const { plain, extras } = plan(t, p.hand),
            o = mark(p, setMixed(p, plain, n, hand.setWord), extras);
          n += plain.length;
          return { ...o, shown: t };
        }),
    )
    .map((line) => line.filter((o) => o.text))
    .filter((line) => line.length);
  const words = asked.flat(),
    two = p.ink2 && p.ink2 !== 'none',
    three = two && p.ink3 && p.ink3 !== 'none',
    merged = two && p.blend !== 'apart';
  // the hands know only letters, so beside anything else the space is what it would be beside an n
  const known = (text) => [...text].map((ch) => (isSign(ch) ? 'n' : ch)).join('');
  words.forEach((o, i) => {
    const next = words[i + 1];
    o.space = next ? hand.wordGap(p, known(o.text), known(next.text)) + roomBeside(p, o.text, next.text) : 0;
  });
  let pitch = hand.pitch(p);
  // try every sensible line break and keep the one that shows the letters largest
  const fixed = asked.length > 1 || /\/\s*$/.test(text);
  let best = fixed ? { rows: asked } : null;
  const wide = words.reduce((a, o) => a + o.w + o.space, 1); // never nothing, though a lone i has no width
  for (let lim = wide; !fixed && lim > wide / 8; lim *= 0.96) {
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
  const k = Math.tan(radians(hand.lean(p))),
    out = [];
  const length = (row) => row.reduce((a, o, i) => a + o.w + (i + 1 < row.length ? o.space : 0), 0),
    longest = Math.max(...best.rows.map(length));
  let turn = 0;
  best.rows.forEach((row, r) =>
    row.forEach((o) => (o.slot = two ? (hand.inkByLine ? r : turn++) % (three ? 3 : 2) : 0)),
  );
  const slides = best.rows.map(() => 0),
    lifts = best.rows.map(() => 0);
  // A line of small capitals alone is shorter than the rest, so it moves up, and so does everything after it, to keep
  // the same space between all the lines
  if (hand.level) {
    const high = best.rows.map((row) =>
      Math.max(...row.flatMap((o) => o.strokes.flatMap((s) => s.pts.map((q) => q[1])))),
    );
    for (let r = 1; r < high.length; r++) lifts[r] = lifts[r - 1] + Math.max(...high) - high[r];
  }
  // Lines move apart where a letter would touch one in the line above, or a mark would come near one. Hands that nest see
  // to that themselves, and the loops of script are meant to cross
  if (!hand.nest && out.length === 0) {
    const shape = (row) => {
      let ox = hand.centred ? (longest - length(row)) / 2 : 0;
      return row.flatMap((o) => {
        const list = o.strokes.map((s) => {
          const pts = s.pts.map(([x, y]) => [x + ox + y * k, y]);
          return {
            mark: !!s.mark,
            pts,
            low: Math.min(...pts.map((q) => q[1])),
            high: Math.max(...pts.map((q) => q[1])),
          };
        });
        ox += o.w + o.space;
        return list;
      });
    };
    const shapes = best.rows.map(shape);
    let down = 0;
    for (let r = 1; r < shapes.length; r++) {
      const apart = pitch + lifts[r - 1] + down - lifts[r]; // the baselines, before either line has moved
      let need = 0;
      for (const a of shapes[r - 1])
        for (const b of shapes[r]) {
          const marked = a.mark || b.mark,
            [near, clear] = marked ? [1.1, 1.35] : [0.9, 1.1];
          if ((!marked && p.hand === 'script') || b.high + clear <= a.low + apart + need) continue;
          for (const [x, y] of a.pts)
            for (const [u, v] of b.pts) if (Math.abs(x - u) < near) need = Math.max(need, v + clear - (y + apart));
        }
      down += need;
      lifts[r] -= down;
    }
  }
  best.rows.forEach((row, r) => {
    let ox = hand.centred ? (longest - length(row)) / 2 : 0;
    row.forEach((o, i) => {
      const at = ox,
        first = i === 0 && o.first,
        last = i === row.length - 1 && o.first + o.text.length - 1;
      for (const s of o.strokes) {
        const kk = k + Math.tan(0.035 * p.drift * wander(s.L, 4)),
          by = 0.22 * p.drift * wander(s.L, 5);
        // from upright letter coordinates to the sheet; anything else a point carries is left alone
        const put = ([a, b, ...rest]) => [
          at + a + b * k + (b - p.xh / 2) * (kk - k) + slides[r],
          b + by - r * pitch + lifts[r],
          ...rest,
        ];
        const heights = s.pts.map(([, b]) => b);
        out.push({
          ...s,
          upright: s.pts,
          pts: s.pts.map(put),
          put,
          row: r,
          word: words.indexOf(o),
          ch: o.text[s.L - o.first],
          merged, // both inks go into it
          slot: merged ? 0 : two && hand.slot ? hand.slot(o.text[s.L - o.first]) : o.slot, // which ink it is written in
          initial: isInitial(o.text, s.L - o.first),
          bare: o.text[s.L - o.first] === 'e',
          round: /[CGOQ]/.test(o.text[s.L - o.first]),
          opens: s.L === first,
          closes: s.L === last,
          lineEnd: last, // index of the line's last letter, for strokes that run through several
          lo: Math.min(...heights),
          hi: Math.max(...heights),
        });
      }
      ox += o.w + o.space;
    });
  });
  if (hand.nest && best.rows.length > 1) {
    const lines = best.rows.map((_, r) =>
      out.filter((s) => s.row === r).flatMap((s) => s.pts.map(([x, y]) => [x, y + r * pitch])),
    );
    const centres = lines.map((q) => (Math.min(...q.map(([x]) => x)) + Math.max(...q.map(([x]) => x))) / 2);
    const fit = nest(
      lines.map((q, r) => q.map(([x, y]) => [x - centres[r], y])),
      hand.nest(p),
    );
    pitch = fit.pitch;
    fit.slides.forEach((x, r) => (slides[r] = x + centres[0] - centres[r]));
    for (const s of out) s.pts = s.upright.map((q) => s.put(q));
  }
  // the left-hand edge is straight for writing, but anything arranged round the words needs them in the middle
  if (['composed', 'geometric'].includes(p.ornament) && !hand.centred && !hand.nest && best.rows.length > 1) {
    const middles = best.rows.map((_, r) => {
      const xs = out.filter((s) => s.row === r).flatMap((s) => s.pts.map(([x]) => x));
      return (Math.min(...xs) + Math.max(...xs)) / 2;
    });
    middles.forEach((x, r) => (slides[r] = Math.max(...middles) - x));
    for (const s of out) s.pts = s.upright.map((q) => s.put(q));
  }
  // initials in a shield are laced together, but not a short name or a number
  const laced =
    p.ornament === 'geometric' &&
    shapeOf(p) === 'shield' &&
    words.length === 1 &&
    /^\p{Lu}{2,3}$/u.test(words[0].shown.normalize('NFC'));
  if (laced) out.splice(0, out.length, ...cypher(out, p.xh, Math.floor(dice(p.arrange)(71) * 4)));
  adorn(p, out);
  const flourishes = hand.flourish(
    growsFrom(p.ornament) || ['composed', 'geometric'].includes(p.ornament) ? { ...p, flourish: 0 } : p, // the drawing is the flourish
    out,
    best.rows.length,
    words.length,
  );
  if (hand.finish) for (const s of out) if (!s.mark && !s.set) hand.finish(s, p);
  const lo = Math.min(...out.map((s) => s.lo)) - 0.5,
    hi = Math.max(...out.map((s) => s.hi)) + 0.5;
  // ornaments come last, once everything they must fit around is in place
  const extra = ornament(p, out),
    inks = palette(p);
  // every other letter of a cypher is in gold, to tell them apart
  if (laced && !merged && inks.includes('gold')) for (const s of out) if (s.L % 2) s.slot = inks.indexOf('gold');
  // 'first' and 'second' are whatever inks the words are in
  const slotOf = (name) => {
    if (p.ornament === 'geometric' && name !== 'gold') {
      // the colours that are not gold, in order. With few of them the third is the second again
      const colours = inks.map((_, i) => i).filter((i) => inks[i] !== 'gold' || !i);
      return colours[Math.min(colours.length - 1, { first: 0, second: 1, third: 2 }[name] ?? 0)];
    }
    // leaves are in the third ink if there is one, or green if there is room for it, and otherwise in the second
    const ink = name === 'leaf' ? (three ? 'third' : inks.includes('green') ? 'green' : 'second') : name;
    return ink === 'third'
      ? three
        ? 2
        : Math.max(0, inks.indexOf('olive'))
      : ink === 'first'
        ? 0
        : ink === 'second'
          ? two
            ? 1
            : Math.max(0, inks.indexOf(p.ornament === 'composed' ? THEME_INK[p.theme] : SECOND[p.ornament]))
          : Math.max(0, inks.indexOf(ink !== 'gold' && inks.includes(ink) ? ink : goldOf(p)));
  };
  const late = [
    ...(!laced && hand.trim && !growsFrom(p.ornament) && p.ornament !== 'composed'
      ? hand.trim(p, [...out], pitch)
      : []),
    ...extra.strokes,
  ].map((s) => ({
    pointed: true,
    flick: false,
    sites: [],
    ...s,
    slot: slotOf(s.ink),
  }));
  // some letters carry on into the ornament, in the same stroke
  for (const s of new Set((extra.extend || []).map((e) => e.s))) {
    s.pts = joined(s, extra.extend.filter((e) => e.s === s)); // prettier-ignore
    s.swashed = true;
  }
  // finish with one ink before starting the next, gold first
  const turnOf = (s) =>
    s.inOrder ? 9 : s.last ? 8 : s.ink === 'gold' ? 0 : s.ink === 'second' ? 1 : s.ink === 'first' ? 2 : 3 + s.slot;
  late
    .map((s, i) => [s, i])
    .sort(([a, i], [b, j]) => turnOf(a) - turnOf(b) || i - j)
    .forEach(([s], i) => out.push({ ...s, L: n + i }));
  if (merged && p.blend === 'drop') out.splice(0, n && out.length, ...dropIn(p, out, n));
  let bottom = 1e9,
    top = -1e9;
  for (const s of out)
    for (const [, y] of s.pts) {
      bottom = Math.min(bottom, y);
      top = Math.max(top, y);
    }
  return {
    strokes: out,
    flourishes,
    ornaments: extra.placed,
    rows: best.rows.length,
    lines: best.rows.map((row) => row.map((o) => o.shown).join(' ')), // the words, as they were broken into lines
    pitch,
    // how far the letters of one line reach, flourishes aside
    lo,
    hi,
    // how far everything reaches
    bottom: bottom - 0.5,
    top: top + 0.5,
  };
}
