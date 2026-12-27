// Camera: which part of the sheet to show. Pure, so it can be tested without a screen.
//
// Following is planned ahead. First, what ought to be in view at each moment: the letter being written and its
// neighbours, or the whole of the ornament being drawn. Then every view takes in what is wanted a little before and
// after it, and the views are averaged over the same stretch of time. An average of views that all contain the nib
// contains it too, so the camera can move as gently as it likes and never has to chase

const RATE = 30, // views planned a second
  MODES = {
    // near: the scale, where 1 fills the height of the sheet with one line of writing
    // calm: how far ahead and behind it looks, in seconds
    // brief: how long it must be able to stay close to be worth coming in, in seconds
    // stay: how long it stays with ornaments before it moves on to others
    follow: { near: 0.7, calm: 1.6, stay: 5, brief: 7, wait: 0 },
    macro: { near: 1.9, calm: 0.9, stay: 0, brief: 2, wait: 0.9 },
  },
  JOIN = 1.5, // ornament strokes nearer than about this, in nib widths, are parts of one thing
  GROW = 1.25, // it may take in one more thing if that hardly makes the view larger
  WORTH = 1.25; // nearly the whole sheet might as well be the whole sheet

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const union = (a, b) => ({
  x0: Math.min(a.x0, b.x0),
  x1: Math.max(a.x1, b.x1),
  y0: Math.min(a.y0, b.y0),
  y1: Math.max(a.y1, b.y1),
});

// The things that ornament strokes make up: strokes that touch, or nearly, belong to one thing whatever ink they are in.
// Returns the area of the whole thing for each stroke
function things(spans) {
  const parent = spans.map((_, i) => i),
    root = (i) => {
      while (parent[i] !== i) i = parent[i] = parent[parent[i]];
      return i;
    },
    cells = new Map(),
    key = (x, y) => `${x},${y}`;
  spans.forEach(({ pts }, i) => {
    for (const [x, y] of pts) {
      const a = Math.round(x / JOIN),
        b = Math.round(y / JOIN);
      if (cells.has(key(a, b))) parent[root(i)] = root(cells.get(key(a, b)));
      else cells.set(key(a, b), i);
    }
  });
  for (const [cell, i] of cells) {
    const [a, b] = cell.split(',').map(Number);
    for (const [u, v] of [
      [1, 0],
      [0, 1],
      [1, 1],
      [1, -1],
    ])
      // prettier-ignore
      if (cells.has(key(a + u, b + v))) parent[root(i)] = root(cells.get(key(a + u, b + v)));
  }
  const area = {};
  spans.forEach((s, i) => (area[root(i)] = area[root(i)] ? union(area[root(i)], s) : union(s, s)));
  return spans.map((_, i) => area[root(i)]);
}

// Views of ornaments that don't say what their parts are: each thing whole, and several together if they are quickly done
function gathered(late, stay, size) {
  const whole = things(late),
    added = [];
  let shot;
  late.forEach((s, i) => {
    const both = shot && union(shot, whole[i]);
    if (shot && (shot.to - shot.from < stay || size(both) <= size(shot) * GROW))
      Object.assign(shot, both, { to: s.to });
    else added.push((shot = { ...whole[i], from: s.from, to: s.to }));
  });
  // nor does it move for the sake of a last moment
  if (added.length > 1 && added.at(-1).to - added.at(-1).from < stay) {
    const last = added.pop();
    Object.assign(added.at(-1), union(added.at(-1), last), { to: last.to });
  }
  return added;
}

// Views of ornaments that do. It stays wide, which shows how they stand together, and moves in on one of them only for a
// long stretch of work on it alone. Of several of a kind only one gets that: the first that takes about as long as any
const LONG = 5; // seconds
function directed(late, m, size) {
  const areas = new Map(),
    name = (s) => s.part && `${s.part.kind} ${s.part.which}`,
    page = { x0: m.x0, x1: m.x1, y0: m.y0, y1: m.y1 },
    runs = [];
  for (const s of late) {
    const n = name(s);
    if (n) areas.set(n, areas.has(n) ? union(areas.get(n), s) : s);
    if (n && runs.at(-1)?.name === n) runs.at(-1).to = s.to;
    else runs.push({ name: n, kind: s.part?.kind, from: s.from, to: s.to });
  }
  const fits = ({ name, from, to }) => name && to - from >= LONG && size(areas.get(name)) * 1.3 < size(page),
    chosen = {};
  for (const { kind } of runs) {
    const alike = runs.filter((r) => r.kind === kind && fits(r)),
      longest = Math.max(...alike.map((r) => r.to - r.from));
    chosen[kind] = alike.find((r) => r.to - r.from > 0.75 * longest)?.name;
  }
  return runs.map((run) => {
    const { x0, x1, y0, y1 } = fits(run) && chosen[run.kind] === run.name ? areas.get(run.name) : page;
    return { x0, x1, y0, y1, from: run.from, to: run.to };
  });
}

// Shots: stretches of time, each with the area that ought to be in view, one after another without gaps
function shots(m, mode, size) {
  const { lay, spans } = m,
    { stay } = MODES[mode];
  // up close there is no room for more than the nib
  if (mode === 'macro')
    return spans.flatMap(({ from, to, pts }) => {
      const n = Math.max(1, Math.ceil((to - from) * 6));
      return Array.from({ length: n }, (_, i) => {
        const part = pts.slice(Math.floor((i / n) * pts.length), Math.ceil(((i + 1) / n) * pts.length) + 1),
          xs = part.map((q) => q[0]),
          ys = part.map((q) => q[1]);
        return {
          from: from + ((to - from) * i) / n,
          to: from + ((to - from) * (i + 1)) / n,
          x0: Math.min(...xs) - 0.5,
          x1: Math.max(...xs) + 0.5,
          y0: Math.min(...ys) - 0.5,
          y1: Math.max(...ys) + 0.5,
        };
      });
    });
  const letters = new Map();
  for (const s of spans)
    if (s.row !== undefined) letters.set(s.L, letters.has(s.L) ? { ...s, ...union(letters.get(s.L), s) } : s);
  const out = [];
  for (const s of spans) {
    if (s.row === undefined) continue;
    let box = union(s, letters.get(s.L));
    for (const L of [s.L - 1, s.L + 1]) if (letters.get(L)?.row === s.row) box = union(box, letters.get(L));
    // the whole height of the line, whichever letters these are, so the view doesn't bob up and down
    if (s.line !== undefined) box = union(box, { ...box, y0: s.line + lay.lo, y1: s.line + lay.hi });
    out.push({ ...box, from: s.from, to: s.to });
  }
  const late = spans.filter((s) => s.row === undefined),
    added = late.some((s) => s.part) ? directed(late, m, size) : gathered(late, stay, size);
  return [...out, ...added].sort((a, b) => a.from - b.from);
}

// the largest or smallest value within `reach` places of each one
const extreme = (values, reach, pick) =>
  values.map((_, i) => pick(...values.slice(Math.max(0, i - reach), i + reach + 1)));

// The views for the whole performance, RATE of them a second: [centre x, centre y, half the width]
function plan(m, mode, w, h) {
  const { near, calm, brief } = MODES[mode],
    whole = Math.min(w / (m.x1 - m.x0), h / (m.y1 - m.y0)),
    close = Math.max(whole, (near * h) / (m.lay.hi - m.lay.lo + 1.2)),
    full = w / whole / 2,
    least = w / close / 2,
    AIR = 1.06, // a little room round what is in view
    size = (b) => Math.max(least, ((b.x1 - b.x0) / 2) * AIR, (((b.y1 - b.y0) / 2) * AIR * w) / h),
    midX = (m.x0 + m.x1) / 2,
    midY = (m.y0 + m.y1) / 2;
  const view = (box, half) => {
    if (half * WORTH >= full) return [midX, midY, full];
    // it doesn't show what is beyond the edge of the sheet if it can help it
    const within = (v, lo, hi, r, mid) => (hi - lo <= 2 * r ? mid : clamp(v, lo + r, hi - r));
    return [
      within((box.x0 + box.x1) / 2, m.x0, m.x1, half, midX),
      within((box.y0 + box.y1) / 2, m.y0, m.y1, (half * h) / w, midY),
      half,
    ];
  };
  const list = shots(m, mode, size),
    n = Math.ceil((m.dur + calm) * RATE) + 2, // on past the end, until it has come to rest
    reach = Math.round(calm * RATE),
    boxes = [];
  let first = 0;
  for (let i = -reach; i < n + reach; i++) {
    const from = (i - reach - 1) / RATE,
      to = (i + reach + 1) / RATE;
    while (first < list.length - 1 && list[first + 1].from <= from) first++;
    let box = list[first];
    // between one and the next it stays where it was, and it takes the next in as soon as it comes into reach
    for (let j = first + 1; j < list.length && list[j].from <= to; j++) box = union(box, list[j]);
    boxes.push(box);
  }
  // if it would only come in for a moment between two wide views, it stays wide. It may always begin close, though,
  // since even a short word is worth seeing
  const pause = Math.round((brief * RATE) / 2),
    lead = Array(2 * pause).fill(size(boxes[0])),
    sizes = extreme(extreme([...lead, ...boxes.map(size)], pause, Math.max), pause, Math.min).slice(lead.length),
    wanted = boxes.map((box, i) => view(box, sizes[i]));
  const weights = Array.from({ length: 2 * reach + 1 }, (_, i) => 1 + Math.cos(((i - reach) / (reach + 1)) * Math.PI)),
    total = weights.reduce((a, b) => a + b);
  return Array.from({ length: n }, (_, i) =>
    [0, 1, 2].map((k) => weights.reduce((a, weight, j) => a + weight * wanted[i + j][k], 0) / total),
  );
}

const plans = new WeakMap(); // by performance; a sheet has one size and one camera at a time
function planned(m, mode, w, h) {
  const key = [mode, w, h].join();
  let kept = plans.get(m);
  if (kept?.key !== key) plans.set(m, (kept = { key, views: plan(m, mode, w, h) }));
  return kept.views;
}

// mode is 'whole', 'follow' or 'macro'; w and h are the sheet's size in pixels.
// Returns the centre in nib widths and the scale in pixels per nib width
export function frame(m, t, mode, w, h) {
  const midX = (m.x0 + m.x1) / 2,
    midY = (m.y0 + m.y1) / 2,
    whole = Math.min(w / (m.x1 - m.x0), h / (m.y1 - m.y0));
  if (mode === 'whole') return { x: midX, y: midY, scale: whole };
  const views = planned(m, mode, w, h),
    at = clamp(t * RATE, 0, views.length - 1),
    i = Math.min(views.length - 2, Math.floor(at));
  const [x, y, half] = views[i].map((v, k) => v + (views[i + 1][k] - v) * (at - i));
  // once the writing ends, ease back out to the whole sheet
  let e = clamp((t - m.dur - MODES[mode].wait) / 1.5, 0, 1);
  e = e * e * (3 - 2 * e);
  return { x: x + (midX - x) * e, y: y + (midY - y) * e, scale: w / 2 / (half + (w / whole / 2 - half) * e) };
}
