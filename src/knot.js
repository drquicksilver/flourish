// Knotwork: closed loops woven through each other and themselves, over and under by turns.
// Paths are lists of points; the last joins back to the first.

// where two segments cross: how far along each, and the sine of the angle between them
function meet([ax, ay], [bx, by], [cx, cy], [dx, dy]) {
  const ux = bx - ax,
    uy = by - ay,
    vx = dx - cx,
    vy = dy - cy,
    det = ux * vy - uy * vx;
  if (Math.abs(det) < 1e-12) return null;
  const s = ((cx - ax) * vy - (cy - ay) * vx) / det,
    t = ((cx - ax) * uy - (cy - ay) * ux) / det;
  return s >= 0 && s < 1 && t >= 0 && t < 1
    ? { s, t, sine: Math.abs(det) / (Math.hypot(ux, uy) * Math.hypot(vx, vy)) }
    : null;
}

export function crossings(paths) {
  // sort the segments into squares, so that only neighbours are compared
  const all = paths.flatMap((P, path) => P.map((a, i) => ({ path, i, a, b: P[(i + 1) % P.length], n: P.length })));
  const size = Math.max(...all.map(({ a, b }) => Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])))) + 1e-9,
    squares = new Map(),
    square = (s) => [Math.floor(s.a[0] / size), Math.floor(s.a[1] / size)];
  all.forEach((s, id) => {
    s.id = id;
    const k = square(s).join();
    squares.has(k) ? squares.get(k).push(s) : squares.set(k, [s]);
  });
  const found = [];
  for (const s of all) {
    const [c, r] = square(s);
    for (let x = c - 2; x <= c + 2; x++)
      for (let y = r - 2; y <= r + 2; y++)
        for (const o of squares.get(`${x},${y}`) || []) {
          if (o.id <= s.id) continue;
          if (s.path === o.path && (o.i - s.i < 2 || (s.i === 0 && o.i === o.n - 1))) continue; // next to each other
          const m = meet(s.a, s.b, o.a, o.b);
          if (m) found.push({ sine: m.sine, at: [{ path: s.path, i: s.i + m.s }, { path: o.path, i: o.i + m.t }] }); // prettier-ignore
        }
  }
  return found;
}

// Decides which strand is on top at every crossing, so that each strand goes over and under in turn.
// This always works out for closed loops. Returns, for each path, its passes in order: { i, over, sine }
export function weave(paths) {
  const all = crossings(paths),
    passes = paths.map(() => []);
  all.forEach((c, id) => c.at.forEach(({ path, i }, k) => passes[path].push({ i, id, k, sine: c.sine })));
  for (const list of passes) list.sort((a, b) => a.i - b.i);
  const top = Array(all.length).fill(null), // which of the two strands is over
    done = new Set();
  const follow = (n) => {
    done.add(n);
    const list = passes[n],
      known = list.findIndex((q) => top[q.id] !== null),
      start = known < 0 ? 0 : known;
    let over = known < 0 ? true : top[list[known]?.id] === list[known]?.k;
    for (let j = 0; j < list.length; j++) {
      const q = list[(start + j) % list.length];
      if (top[q.id] === null) top[q.id] = over ? q.k : 1 - q.k;
      over = !over;
    }
    // then the loops this one meets
    for (const q of list) for (const { path } of all[q.id].at) if (!done.has(path)) follow(path);
  };
  paths.forEach((_, n) => done.has(n) || follow(n));
  return passes.map((list) => list.map(({ i, id, k, sine }) => ({ i, sine, over: top[id] === k })));
}

// Cuts each loop where it passes under, leaving `gap` clear on either side of the strand above.
// Returns open pieces, or a loop closed on itself if it never goes under: { path: which loop, pts }
export function interlace(paths, width, gap) {
  return weave(paths).flatMap((passes, n) => {
    const P = paths[n],
      N = P.length,
      along = [0];
    for (let i = 1; i <= N; i++)
      along.push(along[i - 1] + Math.hypot(P[i % N][0] - P[i - 1][0], P[i % N][1] - P[i - 1][1]));
    const total = along[N],
      spot = (i) => along[Math.floor(i)] + (i % 1) * (along[Math.floor(i) + 1] - along[Math.floor(i)]);
    const cuts = passes
      .filter((q) => !q.over)
      .map((q) => ({ at: spot(q.i), half: (width / 2 + gap) / Math.max(0.45, q.sine) }));
    if (!cuts.length) return [{ path: n, pts: [...P, P[0]] }];
    const at = (d) => {
      const e = ((d % total) + total) % total;
      let i = 0;
      while (along[i + 1] < e) i++;
      const f = (e - along[i]) / (along[i + 1] - along[i] || 1),
        [a, b] = [P[i], P[(i + 1) % N]];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    };
    return cuts.flatMap((c, j) => {
      const next = cuts[(j + 1) % cuts.length],
        from = c.at + c.half,
        to = next.at - next.half + (j + 1 === cuts.length ? total : 0);
      if (to - from < width * 0.4) return [];
      const steps = Math.max(2, Math.ceil((to - from) / (width * 0.25)));
      return [{ path: n, pts: Array.from({ length: steps + 1 }, (_, i) => at(from + ((to - from) * i) / steps)) }];
    });
  });
}

// ---- Loops to weave, about a unit across

export const ring = (cx, cy, r, stretch = 1) =>
  Array.from({ length: 72 }, (_, i) => [
    cx + r * stretch * Math.cos((i * Math.PI) / 36),
    cy + r * Math.sin((i * Math.PI) / 36),
  ]);

// the three-pointed knot: three arcs from tip to tip, each passing the middle on its far side
export function triquetra(size, turn = 0) {
  const r = 1.22,
    out = [];
  for (let k = 0; k < 3; k++) {
    const c = turn + (k * 2 * Math.PI) / 3,
      centre = [Math.cos(c), Math.sin(c)],
      reach = 0.5 + Math.sqrt(r * r - 0.75);
    const tip = (side) => [reach * Math.cos(c + side), reach * Math.sin(c + side)],
      angle = ([x, y]) => Math.atan2(y - centre[1], x - centre[0]);
    const from = angle(tip(-Math.PI / 3));
    let to = angle(tip(Math.PI / 3));
    while (to > from) to -= 2 * Math.PI;
    for (let i = 0; i < 40; i++) {
      const a = from + ((to - from) * i) / 40;
      out.push([size * (centre[0] + r * Math.cos(a)), size * (centre[1] + r * Math.sin(a))]);
    }
  }
  return out;
}

// a band of two strands twisted round each other, pointed at both ends
export function twist(length, height, lobes) {
  const N = 40 * lobes,
    side = (sign) =>
      Array.from({ length: N }, (_, i) => {
        const t = i / N;
        return [length * t, sign * (height / 2) * Math.sin(Math.PI * lobes * t)];
      });
  const back = side(-1).map(([x, y]) => [length - x, lobes % 2 ? y : -y]);
  return [...side(1), ...back];
}
