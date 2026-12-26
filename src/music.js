// Music, written as a copyist would. The staves are ruled first, with a rastrum, a pen with five nibs side by side.
// Then a flexible pointed pen writes the clefs and the notes from left to right: each head and its stem, then the beam
// that joins them, and slurs and ties once the bar is full.
// Lengths here are in spaces, the distance between two lines of the stave, and a stave runs from 0 to 4.
import { drawSign } from './figures.js';
import { wander } from './geometry.js';
import { smooth } from './script.js';
import { palette } from './settings.js';
import { readTune } from './tune.js';

const SPACE = 0.42; // one space, against the height of a small letter
const LINE = 0.1,
  STEM = 0.125,
  BEAM = 0.46,
  BEAM_STEP = 0.72,
  HEAD = 0.62; // half the length of a note's head
const APART = 9.4; // from the foot of one stave to the foot of the next, when two are played together
const FOOT = { treble: 30, bass: 18 }; // the note on the lowest line, counting up from the C below everything

const lerp = (list, f) => {
  const k = f * (list.length - 1),
    i = Math.min(list.length - 2, Math.floor(k));
  return list[i] + (list[i + 1] - list[i]) * (k - i);
};
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));

// ---- Shapes: each is a list of strokes, and a stroke is a list of [x, y, width]

const stroke = (points, widths) => {
  const path = points.length > 2 ? [points[0], ...smooth(points)] : times(12, (f) => [0, 1].map((k) => points[0][k] + (points[1][k] - points[0][k]) * f)); // prettier-ignore
  return path.map(([x, y], i) => [x, y, lerp(widths, i / (path.length - 1))]);
};
// a filled oval, made with one press
const oval = (x, y, long, wide, tilt = 0) =>
  times(21, (f) => {
    const u = (2 * f - 1) * 0.985;
    return [x + long * u * Math.cos(tilt), y + long * u * Math.sin(tilt), 2 * wide * Math.sqrt(1 - u * u)];
  });
const spot = (x, y, r) => oval(x, y, r, r, -Math.PI / 2);
// and an open one
const loop = (x, y, a, b, tilt, width) =>
  times(49, (f) => {
    const t = 2.3 + f * 2 * Math.PI,
      [u, v] = [a * Math.cos(t), b * Math.sin(t)];
    return [x + u * Math.cos(tilt) - v * Math.sin(tilt), y + u * Math.sin(tilt) + v * Math.cos(tilt), width(t)];
  });
const line = (x0, y0, x1, y1, w) => stroke([[x0, y0], [x1, y1]], [w, w]); // prettier-ignore

// prettier-ignore
const CLEFS = {
  // it winds out from the line it names, the G
  treble: [
    stroke([[0.12, 0.62], [-0.32, 0.72], [-0.48, 1.14], [-0.2, 1.58], [0.34, 1.62], [0.78, 1.16], [0.72, 0.4], [0.2, -0.08], [-0.52, -0.04], [-1.12, 0.52], [-1.18, 1.4], [-0.72, 2.32], [0.0, 3.1], [0.46, 3.9], [0.5, 4.75], [0.24, 5.4]],
      [0.08, 0.1, 0.16, 0.2, 0.28, 0.4, 0.34, 0.16, 0.14, 0.32, 0.5, 0.42, 0.26, 0.14, 0.12, 0.1]),
    stroke([[0.24, 5.4], [-0.12, 4.98], [-0.26, 4.1], [-0.12, 2.9], [0.12, 1.4], [0.32, 0.0], [0.36, -0.9], [0.1, -1.5], [-0.34, -1.62], [-0.66, -1.3]],
      [0.1, 0.34, 0.36, 0.22, 0.14, 0.13, 0.14, 0.14, 0.12, 0.16]),
    spot(-0.5, -1.12, 0.3),
  ],
  // and this from the F, between its two dots
  bass: [
    spot(-0.82, 2.92, 0.32),
    stroke([[-1.08, 3.02], [-0.98, 3.56], [-0.5, 3.96], [0.08, 3.98], [0.62, 3.6], [0.78, 2.84], [0.52, 1.9], [-0.1, 1.02], [-1.16, 0.34]],
      [0.14, 0.16, 0.16, 0.24, 0.46, 0.54, 0.42, 0.2, 0.06]),
    spot(1.32, 3.5, 0.19),
    spot(1.32, 2.5, 0.19),
  ],
};
// prettier-ignore
const SIGNS = {
  sharp: (y) => [line(-0.16, y + 1.32, -0.16, y - 1.42, 0.09), line(0.18, y + 1.44, 0.18, y - 1.3, 0.09), line(-0.44, y + 0.3, 0.46, y + 0.54, 0.25), line(-0.46, y - 0.56, 0.44, y - 0.32, 0.25)],
  flat: (y) => [line(-0.28, y + 1.75, -0.28, y - 0.62, 0.1), stroke([[-0.28, y + 0.2], [0.04, y + 0.46], [0.36, y + 0.24], [0.2, y - 0.2], [-0.28, y - 0.62]], [0.1, 0.18, 0.32, 0.2, 0.08])],
  natural: (y) => [line(-0.24, y + 1.4, -0.24, y - 0.56, 0.09), line(-0.24, y - 0.44, 0.24, y - 0.24, 0.24), line(-0.24, y + 0.24, 0.24, y + 0.44, 0.24), line(0.24, y + 0.56, 0.24, y - 1.4, 0.09)],
  double: (y) => [line(-0.36, y + 0.36, 0.36, y - 0.36, 0.2), line(0.36, y + 0.36, -0.36, y - 0.36, 0.2)],
  flats: (y) => [...shift(SIGNS.flat(y), -0.32, 0), ...shift(SIGNS.flat(y), 0.36, 0)],
};
const shift = (strokes, dx, dy) => strokes.map((s) => s.map(([x, y, w]) => [x + dx, y + dy, w]));
const SIGN_WIDTH = { sharp: 1.12, flat: 0.96, natural: 0.86, double: 1.05, flats: 1.6 };

// prettier-ignore
const REST = (base) => {
  if (base >= 8) return [line(-0.62, 2.74, 0.62, 2.74, 0.5)]; // hangs from a line
  if (base >= 4) return [line(-0.62, 2.26, 0.62, 2.26, 0.5)]; // and this sits on one
  if (base >= 2) return [
    stroke([[-0.24, 3.5], [0.02, 3.18], [0.3, 2.76], [0.12, 2.46], [-0.14, 2.14], [0.06, 1.8], [0.42, 1.34]], [0.08, 0.2, 0.34, 0.44, 0.34, 0.16, 0.08]),
    stroke([[0.42, 1.34], [0.06, 1.5], [-0.24, 1.36], [-0.24, 1.04], [0.08, 0.64]], [0.08, 0.3, 0.34, 0.2, 0.06]),
  ];
  const n = Math.round(Math.log2(1 / base)) + 1, // one hook for each time a crotchet is halved
    foot = 1.0 - 0.9 * Math.floor((n - 1) / 2),
    top = foot + 2 + 0.9 * (n - 1) - 0.1,
    lean = (y) => 0.46 - (0.5 * (top - y)) / (top - foot);
  return [
    ...Array.from({ length: n }, (_, i) => {
      const y = top - i * 0.92, x = lean(y);
      return [spot(x - 0.72, y - 0.12, 0.2), stroke([[x - 0.84, y - 0.2], [x - 0.5, y - 0.42], [x, y]], [0.14, 0.12, 0.08])];
    }).flat(),
    line(lean(top), top, lean(foot), foot, 0.12),
  ];
};

// ---- Reading across: how wide everything needs to be

const room = (gap) => Math.max(1.75, 2.3 + 1.3 * Math.log2(Math.max(0.2, gap)));
const above = (step, clef) => (step - FOOT[clef]) / 2; // where a note stands on its stave

// sets out one bar, for all the staves together. Every moment at which something starts is a column
function setBar(parts, n, loose) {
  const bars = parts.map((part) => part.bars[n]),
    length = Math.max(...bars.map((bar) => bar.length)),
    moments = [...new Set(bars.flatMap((bar) => bar.events.map((e) => +e.at.toFixed(4))))].sort((a, b) => a - b);
  let x = bars.some((bar) => bar.opens) ? 2.5 : 1.65;
  const columns = moments.map((at, i) => {
    const here = bars.flatMap((bar) => bar.events.filter((e) => Math.abs(e.at - at) < 1e-3)),
      next = moments[i + 1] ?? length;
    const before = Math.max(0, ...here.map((e) => signs(e).reach)),
      after = Math.max(0, ...here.map((e) => (e.notes.length ? e.dots * 0.45 + (e.base < 2 && !e.beamed && e.up ? 0.55 : 0) + (e.crossed && e.up ? 1 : 0) : e.dots * 0.4))); // prettier-ignore
    const own = room(next - at) * loose + after;
    x += before * (i ? 0.8 : 0.9);
    const column = { at, x, stretch: 0 };
    x += own;
    return column;
  });
  const closing = bars.map((bar) => bar.closes).find((c) => c && c !== '|');
  return { columns, wide: x + (closing === ':|' ? 1.2 : closing ? 0.6 : 0), length };
}
// the signs before a chord, each as near as it can go to the note without running into another
function signs(e) {
  const placed = [];
  for (const n of [...e.notes].reverse()) {
    if (!n.sign) continue;
    const y = n.y;
    let x = 1.0 + SIGN_WIDTH[n.sign] / 2 + (e.crossed && !e.up ? 1 : 0);
    for (const o of placed) if (Math.abs(o.y - y) < 2.4) x = Math.max(x, o.x + (SIGN_WIDTH[o.sign] + SIGN_WIDTH[n.sign]) / 2 + 0.02); // prettier-ignore
    placed.push({ y, x, sign: n.sign });
  }
  return { placed, reach: Math.max(0, ...placed.map((o) => o.x + SIGN_WIDTH[o.sign] / 2 - 0.75)) };
}

// which way the stems go, which notes share a beam, and which heads must step aside for their neighbours
function prepare(part) {
  for (const bar of part.bars) {
    for (const e of bar.events) for (const n of e.notes) n.y = above(n.step, part.clef);
    const groups = new Map();
    for (const e of bar.events)
      if (e.notes.length && e.base < 2) groups.set(e.group, [...(groups.get(e.group) || []), e]);
    bar.beams = [...groups.values()].filter((g) => g.length > 1);
    for (const g of [
      ...bar.beams,
      ...bar.events.filter((e) => e.notes.length && !bar.beams.some((b) => b.includes(e))).map((e) => [e]),
    ]) {
      // prettier-ignore
      const ys = g.flatMap((e) => e.notes.map((n) => n.y)),
        [low, high] = [Math.min(...ys), Math.max(...ys)],
        up = low + high < 4 - 1e-6;
      for (const e of g) {
        e.up = up;
        e.beamed = g.length > 1;
        // the head on the other side of the stem, for two notes that are next to each other
        const order = up ? e.notes : [...e.notes].reverse();
        order.forEach((n, i) => (n.aside = i > 0 && Math.abs(n.y - order[i - 1].y) < 0.75 && !order[i - 1].aside));
        e.crossed = e.notes.some((n) => n.aside);
      }
    }
  }
}

// ---- Breaking the tune into lines, to show the notes as large as the sheet allows

function breakLines(bars, { head, first, aspect, pitch, forced }) {
  const wide = (i, j) => (i ? head : first) + bars.slice(i, j).reduce((a, b) => a + b.wide, 0),
    n = bars.length;
  const fill = (limit) => {
    const lines = [];
    for (let i = 0; i < n;) {
      let j = i + 1;
      while (j < n && !forced[j - 1] && wide(i, j + 1) <= limit) j++;
      lines.push([i, j]);
      i = j;
    }
    return lines;
  };
  let best = null;
  for (let limit = wide(0, n); limit > 6; limit *= 0.96) {
    const lines = fill(limit),
      widest = Math.max(...lines.map(([i, j]) => wide(i, j))),
      size = Math.min(aspect / (widest + 6), 1 / (lines.length * pitch + 1));
    // near-ties go to lines of the same length
    if (!best || size > best.size * 0.99) best = { size: Math.max(size, best?.size || 0), lines, widest };
    if (lines.length === n) break;
  }
  return best;
}

// ---- Writing it down

export function setMusic(p, text, aspect) {
  const parts = readTune(text),
    S = SPACE * p.xh,
    many = parts.length,
    out = [];
  parts.forEach(prepare);
  const two = p.ink2 !== 'none',
    inks = palette(p);
  const count = parts[0].bars.length,
    bars = Array.from({ length: count }, (_, i) => setBar(parts, i, p.space / 1.02)),
    keyWide = Math.abs(parts[0].key) * 0.95,
    head = 3.75 + (keyWide ? keyWide + 0.45 : 0),
    first = head + (parts[0].time ? 2.7 : 0),
    forced = bars.map((_, i) => parts.some((part) => part.bars[i].breaks)),
    footOf = (k) => -k * APART;

  // how far the notes go above the top stave and below the bottom one, with their stems, and a little for slurs
  let [low, high] = [footOf(many - 1) - 1.9, 5.6];
  parts.forEach((part, k) =>
    part.bars.forEach((bar) =>
      bar.events.forEach((e) => {
        if (!e.notes.length) return;
        const ys = e.notes.map((n) => n.y),
          stem = e.base < 8 ? 3.6 : 0.6;
        high = Math.max(high, footOf(k) + (e.up ? Math.max(Math.max(...ys) + stem, 0) : Math.max(...ys) + 0.6) + (e.pause ? 2 : 0)); // prettier-ignore
        low = Math.min(low, footOf(k) + (e.up ? Math.min(...ys) - 0.6 : Math.min(...ys) - stem));
      }),
    ),
  );
  const pitch = high - low + 1.6;
  const { lines, widest } = breakLines(bars, { head, first, aspect, pitch, forced });
  const rows = lines.length;

  // ---- the pen
  let L = 0,
    row = 0,
    ink = 0;
  const baseline = () => -row * pitch;
  const push = (strokes, y0 = 0, extra = {}) => {
    for (const s of strokes) {
      // five nibs share the ink of one, so the lines they leave are pale
      const less = extra.rake ? -0.45 : 0;
      const pts = s.map(([x, y, w]) => [x * S, (y + y0 + baseline()) * S, 0, 0, Math.max(0.09, w * S), less]);
      out.push({ pts, upright: pts, L, row, word: 0, ch: '', sites: [], pointed: true, slot: ink, flick: false, ...extra }); // prettier-ignore
    }
  };

  // the staves, all of them, before a note is written
  const ruled = two ? 1 : 0,
    linesOf = lines.map(([i, j], r) => (r ? head : first) + bars.slice(i, j).reduce((a, b) => a + b.wide, 0)),
    natural = lines.map(([i, j]) => bars.slice(i, j).reduce((a, b) => a + b.wide, 0)),
    longest = rows > 1 ? widest : linesOf[0],
    // bars are stretched to fill the line, unless there are too few of them
    pulls = lines.map((_, r) => Math.min(1.7, (longest - (r ? head : first)) / natural[r])),
    ends = lines.map((_, r) => (r ? head : first) + natural[r] * pulls[r]);
  ink = ruled;
  lines.forEach((_, r) => {
    row = r;
    const full = ends[r];
    parts.forEach((_, k) => {
      const wave = (x) => 0.035 * p.drift * (Math.sin(x * 0.13 + r * 2 + k) + 0.6 * Math.sin(x * 0.31 + k * 3)),
        n = Math.ceil(full);
      push([times(Math.max(12, n), (f) => [f * full, 2 + wave(f * full), LINE])], footOf(k), { rake: [-2, -1, 0, 1, 2].map((v) => v * S) }); // prettier-ignore
      L++;
    });
  });

  // where a note went, for whatever joins it to another
  const place = new Map();
  lines.forEach(([from, to], r) => {
    row = r;
    ink = 0;
    // a brace and a line hold two staves together
    if (many > 1) {
      const [top, foot] = [4, footOf(many - 1)],
        mid = (top + foot) / 2,
        half = (way) => stroke([[-0.32, mid + way * ((top - foot) / 2)], [-0.86, mid + way * 5.4], [-0.62, mid + way * 2.6], [-0.78, mid + way * 0.9], [-1.32, mid]], [0.06, 0.34, 0.5, 0.26, 0.06]); // prettier-ignore
      push([line(0, top, 0, foot, 0.12), half(1), half(-1).reverse()]);
      L++;
    }
    parts.forEach((part, k) => {
      push(shift(CLEFS[part.clef], part.clef === 'treble' ? 1.75 : 1.85, 0), footOf(k));
      L++;
      const sharps = part.key > 0,
        ladder = sharps ? [4, 2.5, 4.5, 3, 1.5, 3.5, 2] : [2, 3.5, 1.5, 3, 1, 2.5, 0.5];
      for (let i = 0; i < Math.abs(part.key); i++)
        push(shift(SIGNS[sharps ? 'sharp' : 'flat'](ladder[i] - (part.clef === 'bass' ? 1 : 0)), 4.1 + i * 0.95, 0), footOf(k)); // prettier-ignore
      L++;
      if (r === 0 && part.time) {
        const x = head + 0.7;
        if (/^C/.test(part.time)) {
          push([stroke([[x + 0.72, 2.62], [x + 0.36, 3.02], [x - 0.2, 2.92], [x - 0.62, 2.0], [x - 0.2, 1.08], [x + 0.3, 1.0], [x + 0.76, 1.46]], [0.34, 0.12, 0.2, 0.46, 0.22, 0.1, 0.08])], footOf(k)); // prettier-ignore
          if (part.time === 'C|') push([line(x + 0.1, 3.7, x + 0.1, 0.3, 0.12)], footOf(k));
        } else part.time.split('/').forEach((n, i) => figures(n, x, i ? 0.06 : 2.1, 1.84, footOf(k)));
        L++;
      }
    });

    const start = r ? head : first,
      full = ends[r],
      pull = pulls[r];
    let x = start;
    for (let b = from; b < to; b++) {
      const { columns, wide } = bars[b],
        at = (e) => x + columns.find((c) => Math.abs(c.at - e.at) < 1e-3).x * pull;
      parts.forEach((part, k) => {
        const bar = part.bars[b];
        if (bar.opens) repeat(x + (b === from ? 0.1 : 0.3), footOf(k), 1);
        writeBar(bar, (e) => (e.whole ? x + (wide * pull) / 2 : at(e)), footOf(k));
      });
      x += wide * pull;
      const last = b === count - 1,
        marks = parts.map((part) => part.bars[b].closes),
        close = marks.find((c) => c && c !== '|') || (last ? '|]' : '|'),
        [top, foot] = [4, footOf(many - 1)],
        edge = b === to - 1 ? x : x + 0.1;
      if (close === '|]' || close === ':|') {
        if (close === ':|') parts.forEach((_, k) => push([spot(edge - 1.42, 2.5, 0.19), spot(edge - 1.42, 1.5, 0.19)], footOf(k))); // prettier-ignore
        push([line(edge - 0.88, top, edge - 0.88, foot, 0.13), line(edge - 0.25, top, edge - 0.25, foot, 0.5)]);
      } else if (close === '||') push([edge - 0.46, edge].map((q) => line(q, top, q, foot, 0.13)));
      else push([line(edge, top, edge, foot, 0.13)]);
      L++;
    }
    // what joins one note to another waits until both are there
    parts.forEach((part, k) => curves(part, k, from, to, start, full));
  });

  // figures, with the nib they are written with in the Roman hand
  function figures(text, x, y, tall, foot) {
    const q = { ...p, hand: 'roman', xh: tall * S, cap: 1, width: 0.5, wash: 0, angle: 45 },
      each = [...text].map((ch) => drawSign(q, ch, 1)),
      spans = each.map((list) => list.flatMap((s) => s.pts.map(([a]) => a))),
      wides = spans.map((xs) => Math.max(...xs) - Math.min(...xs)),
      gap = 0.95;
    let u = x * S - (wides.reduce((a, w) => a + w, 0) + gap * (each.length - 1)) / 2;
    each.forEach((list, i) => {
      for (const s of list) {
        const pts = s.pts.map(([a, b, ...rest]) => [u + a - Math.min(...spans[i]), b + (y + foot + baseline()) * S, ...rest]); // prettier-ignore
        out.push({ ...s, pts, upright: pts, L, row, word: 0, ch: '', slot: ink, flick: false });
      }
      u += wides[i] + gap;
    });
  }
  function repeat(x, foot) {
    push([line(x + 0.25, 4, x + 0.25, 0, 0.5), line(x + 0.82, 4, x + 0.82, 0, 0.13), spot(x + 1.3, 2.5, 0.19), spot(x + 1.3, 1.5, 0.19)], foot); // prettier-ignore
    L++;
  }

  function writeBar(bar, at, foot) {
    // where each beam lies, before its stems are written up to it
    const beams = new Map();
    for (const g of bar.beams) {
      const { up } = g[0],
        way = up ? 1 : -1,
        xs = g.map((e) => at(e) + way * (HEAD - 0.06)),
        tips = g.map((e) => (up ? Math.max : Math.min)(...e.notes.map((n) => n.y))),
        deep = Math.max(...g.map((e) => Math.round(Math.log2(1 / e.base)) + 1)),
        run = xs.at(-1) - xs[0],
        rise = Math.max(-1.1, Math.min(1.1, 0.5 * (tips.at(-1) - tips[0]))),
        slope = Math.max(-0.2, Math.min(0.2, rise / run)),
        least = 3 + Math.max(0, deep - 2) * 0.6;
      // the line that leaves every stem long enough, and reaches the middle of the stave
      let c = up ? -1e9 : 1e9;
      g.forEach((e, i) => {
        const y = tips[i] + way * least - slope * (xs[i] - xs[0]);
        c = up ? Math.max(c, y) : Math.min(c, y);
      });
      if (up) c = Math.max(c, 2 - Math.min(0, slope * run));
      else c = Math.min(c, 2 - Math.max(0, slope * run));
      for (const e of g) beams.set(e, { g, xs, slope, c, way, deep });
    }
    for (const e of bar.events) {
      const x = at(e);
      if (!e.notes.length) {
        push(shift(REST(e.base), x, 0), foot);
        if (e.dots) push([spot(x + 0.95, 2.5, 0.17)], foot);
        place.set(e, { x, foot, row, top: 4, low: 0, rest: true });
        if (e.pause) pause(x, 5.0, foot);
        L++;
        continue;
      }
      const ys = e.notes.map((n) => n.y),
        [bottom, top] = [Math.min(...ys), Math.max(...ys)],
        way = e.up ? 1 : -1;
      push(
        signs(e).placed.flatMap((o) => shift(SIGNS[o.sign](o.y), x - o.x, 0)),
        foot,
      );
      // short lines for notes off the stave
      const beside = e.crossed ? (e.up ? [0, 1.05] : [-1.05, 0]) : [0, 0];
      for (let y = 5; y <= top + 0.01; y++) push([line(x - 0.94 + beside[0], y, x + 0.94 + beside[1], y, 0.12)], foot);
      for (let y = -1; y >= bottom - 0.01; y--) push([line(x - 0.94 + beside[0], y, x + 0.94 + beside[1], y, 0.12)], foot); // prettier-ignore
      for (const n of e.notes) {
        const u = x + (n.aside ? way * 1.12 : 0),
          v = n.y + 0.04 * p.drift * wander(L * 3 + n.step, 41),
          tilt = 0.36 + 0.12 * p.drift * wander(L, 42);
        if (e.base >= 8) push([loop(u, v, 0.66, 0.34, 0.06, (t) => 0.12 + 0.3 * Math.abs(Math.cos(t)) ** 1.5)], foot);
        else if (e.base >= 4)
          push([loop(u, v, 0.54, 0.31, tilt + 0.12, (t) => 0.12 + 0.16 * Math.abs(Math.sin(t - 0.5)) ** 1.4)], foot); // prettier-ignore
        else push([oval(u, v, HEAD, 0.44, tilt)], foot);
      }
      let tip = e.up ? top : bottom;
      if (e.base < 8) {
        const sx = x + way * (HEAD - 0.06),
          beam = beams.get(e),
          hooks = e.base < 2 ? Math.round(Math.log2(1 / e.base)) + 1 : 0;
        if (beam) tip = beam.c + beam.slope * (sx - beam.xs[0]);
        else {
          tip = tip + way * (3.4 + Math.max(0, hooks - 2) * 0.7);
          tip = e.up ? Math.max(tip, 2) : Math.min(tip, 2); // it reaches at least the middle of the stave
        }
        const base = e.up ? bottom + 0.18 : top - 0.18;
        push([line(sx, e.up ? base : base, sx, tip, STEM)], foot);
        if (!beam)
          for (let h = 0; h < hooks; h++) {
            const y = tip - way * h * 0.82,
              q = (points) => points.map(([a, b]) => [sx + a, y - way * b]);
            push([stroke(q([[0.16, 0.02], [0.2, 0.62], [0.66, 1.2], [0.88, 1.86], [0.62, 2.7 - (h < hooks - 1 ? 0.5 : 0)]]), [0.4, 0.42, 0.26, 0.2, 0.05])], foot); // prettier-ignore
          }
      }
      if (e.dots)
        for (const n of e.notes) {
          const y = Number.isInteger(n.y) ? n.y + 0.5 : n.y;
          for (let d = 0; d < e.dots; d++)
            push([spot(x + 1.08 + d * 0.5 + (e.crossed && e.up ? 1.05 : 0), y, 0.17)], foot);
        }
      if (e.dot) {
        // on the side away from the stem, in a space and not on a line
        let y = e.up ? bottom - 1 : top + 1;
        if (Number.isInteger(y) && y >= 0 && y <= 4) y -= way * 0.5;
        push([spot(x, y, 0.16)], foot);
      }
      if (e.pause) pause(x, Math.max(4.9, (e.up ? tip : top) + 0.9), foot);
      place.set(e, { x, foot, row, tip, top: e.up ? tip : top, low: e.up ? bottom : tip, up: e.up });
      L++;
      // the beam is drawn once the last of its notes has a stem
      const beam = beams.get(e);
      if (beam && beam.g.at(-1) === e) join(beam, foot);
    }
    tuplets(bar, beams, foot);
  }

  function join({ g, xs, slope, c, way, deep }, foot) {
    const y = (x) => c + slope * (x - xs[0]);
    for (let d = 0; d < deep; d++) {
      const has = g.map((e) => Math.round(Math.log2(1 / e.base)) + 1 > d),
        off = -way * (d * BEAM_STEP + BEAM / 2);
      for (let i = 0; i < g.length; i++) {
        if (!has[i]) continue;
        let j = i;
        while (has[j + 1]) j++;
        let [a, b] = [xs[i] - STEM / 2, xs[j] + STEM / 2];
        // a note on its own gets a stub, towards the note it belongs with
        if (i === j) [a, b] = i === 0 ? [a, a + 1.05] : [b - 1.05, b];
        push([line(a, y(a) + off, b, y(b) + off, BEAM)], foot);
        i = j;
      }
    }
    L++;
  }

  // a 3 over a triplet, with a bracket if there is no beam to hold it together
  function tuplets(bar, beams, foot) {
    for (const id of new Set(bar.events.map((e) => e.tuplet).filter(Boolean))) {
      const g = bar.events.filter((e) => e.tuplet === id),
        [a, b] = [place.get(g[0]), place.get(g.at(-1))],
        beam = beams.get(g[0]),
        held = beam && beam.g.length === g.length && beam.g[0] === g[0],
        up = held ? g[0].up : g.filter((e) => e.up).length * 2 >= g.length,
        mid = (a.x + b.x) / 2 + (held ? (up ? 1 : -1) * 0.5 : 0);
      const y = up ? Math.max(held ? 0 : 4.6, ...g.map((e) => place.get(e).top)) + 0.62 : Math.min(held ? 4 : -0.6, ...g.map((e) => place.get(e).low)) - 0.62; // prettier-ignore
      figuresSmall(String(g[0].many), mid, up ? y : y - 1.15, foot);
      if (!held) {
        const v = up ? y + 0.55 : y - 0.55,
          hook = up ? -0.55 : 0.55;
        push([stroke([[a.x - 0.7, v + hook], [a.x - 0.7, v]], [0.1, 0.1]), line(a.x - 0.7, v, mid - 0.75, v, 0.1), line(mid + 0.75, v, b.x + 0.7, v, 0.1), line(b.x + 0.7, v, b.x + 0.7, v + hook, 0.1)], foot); // prettier-ignore
      }
      L++;
    }
  }
  // small figures are pressed with the same pen as the notes
  function figuresSmall(text, x, y, foot) {
    const q = { ...p, hand: 'script', xh: (1.15 * S) / 1.55, width: 0.62, shade: 0.3 * S, slope: 0 },
      all = [...text].flatMap((ch) => drawSign(q, ch, 1)),
      xs = all.flatMap((s) => s.pts.map(([a]) => a)),
      mid = (Math.min(...xs) + Math.max(...xs)) / 2;
    push(
      all.map((s) =>
        s.pts.map(([a, b], i, pts) => {
          const [c, d] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]],
            falls = Math.max(0, (c[1] - d[1]) / (Math.hypot(d[0] - c[0], d[1] - c[1]) || 1)),
            end = Math.min(1, (i + 3) / 14, (pts.length - i + 2) / 14);
          return [x + (a - mid + (b - 0.6 * S) * 0.2) / S, y + b / S, 0.09 + 0.17 * falls ** 1.4 * end];
        }),
      ),
      foot,
    );
  }
  function pause(x, y, foot) {
    push([stroke([[x - 1.05, y], [x - 0.8, y + 0.72], [x, y + 1.12], [x + 0.8, y + 0.72], [x + 1.05, y]], [0.08, 0.2, 0.36, 0.2, 0.08]), spot(x, y + 0.26, 0.18)], foot); // prettier-ignore
  }

  // ties and slurs. One that runs on to the next line is written in two halves
  function curves(part, k, from, to, start, full) {
    const events = part.bars.slice(from, to).flatMap((bar) => bar.events),
      foot = footOf(k);
    const arc = (x0, y0, x1, y1, way, high) => {
      const long = x1 - x0;
      push([stroke([[x0, y0], [x0 + long * 0.2, y0 + (y1 - y0) * 0.2 + way * high * 0.72], [(x0 + x1) / 2, (y0 + y1) / 2 + way * high], [x1 - long * 0.2, y1 - (y1 - y0) * 0.2 + way * high * 0.72], [x1, y1]], [0.06, 0.18, 0.3, 0.18, 0.06])], foot); // prettier-ignore
      L++;
    };
    events.forEach((e, i) => {
      const here = place.get(e),
        after = events[i + 1];
      if (e.tied && i === 0 && from > 0)
        for (const n of e.notes) arc(start - 0.4, n.y + (e.up ? -0.62 : 0.62), here.x - 0.4, n.y + (e.up ? -0.62 : 0.62), e.up ? -1 : 1, 0.4); // prettier-ignore
      if (!e.ties) return;
      for (const [j, n] of e.notes.entries()) {
        // in a chord the upper ties curve up, and the lower ones down
        const way = e.notes.length > 1 ? (j * 2 >= e.notes.length ? 1 : -1) : e.up ? -1 : 1,
          y = n.y + way * 0.62;
        if (!after) arc(here.x + 0.4, y, full - 0.3, y, way, 0.4);
        else if (after.notes.some((o) => o.step === n.step)) {
          const x1 = place.get(after).x;
          arc(here.x + 0.35, y, x1 - 0.35, y, way, Math.min(0.9, 0.35 + 0.05 * (x1 - here.x)));
        }
      }
    });
    for (const [one, two] of part.slurs) {
      const [i, j] = [events.indexOf(one), events.indexOf(two)],
        all = part.bars.flatMap((bar) => bar.events),
        [gi, gj] = [all.indexOf(one), all.indexOf(two)],
        first = all.indexOf(events[0]),
        final = first + events.length - 1;
      if (gi > final || gj < first) continue;
      const within = events.slice(Math.max(0, gi - first), gj - first + 1).filter((e) => e.notes.length);
      if (!within.length) continue;
      const way = within.every((e) => e.up) ? -1 : 1,
        // a sharp or a flat reaches further than the note it belongs to
        side = (e) => {
          const marked = e !== within[0] && e.notes.some((n) => n.sign);
          return way > 0
            ? Math.max(place.get(e).top, marked ? Math.max(...e.notes.map((n) => n.y)) + 1.2 : -9)
            : Math.min(place.get(e).low, marked ? Math.min(...e.notes.map((n) => n.y)) - 1.2 : 9);
        },
        x0 = i < 0 ? start - 0.4 : place.get(one).x + (way > 0 && one.up ? 0.3 : 0),
        x1 = j < 0 ? full - 0.3 : place.get(two).x + (way > 0 && two.up ? 0.3 : 0),
        gap = (e) => (e.dot ? 1.35 : 0.72),
        y0 = side(within[0]) + way * gap(within[0]),
        y1 = side(within.at(-1)) + way * gap(within.at(-1));
      // high enough to clear everything beneath it
      let high = Math.min(2, 0.55 + 0.06 * (x1 - x0));
      for (const e of within.slice(1, -1)) {
        const f = (place.get(e).x - x0) / (x1 - x0),
          chord = y0 + (y1 - y0) * f,
          need = (side(e) + way * 0.6 - chord) * way,
          share = Math.max(0.35, 1 - (2 * f - 1) ** 2);
        high = Math.max(high, need / share);
      }
      arc(x0, y0, x1, y1, way, high);
    }
  }

  // ---- how much of the sheet it covers
  const ys = out.flatMap((s) => (s.rake ? [s.pts[0][1] - 2 * S, s.pts[0][1] + 2 * S] : s.pts.map(([, y]) => y)));
  for (const s of out) {
    const own = s.pts.map(([, y]) => y);
    s.lo = Math.min(...own);
    s.hi = Math.max(...own);
  }
  return {
    strokes: out,
    flourishes: [],
    ornaments: [],
    inks,
    rows,
    lines: [text],
    pitch: pitch * S,
    lo: low * S,
    hi: high * S,
    bottom: Math.min(...ys) - 0.5,
    top: Math.max(...ys) + 0.5,
    unruled: true, // it has lines of its own
  };
}
