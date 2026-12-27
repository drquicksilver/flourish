// Star patterns, constructed as they were in Persia and Moorish Spain: lay down polygons side by side, and from the middle
// of every edge send two lines inwards at one angle until they meet their neighbours. The lines run straight on from one
// polygon to the next, and the polygons are rubbed out. (After E. H. Hankin, "The Drawing of Geometric Patterns in
// Saracenic Art", 1925.)
//
// Here the polygons are octagons in a grid of squares, with a small square wherever four of them meet. A region is a list
// of cells [column, row], so a pattern can turn corners, and where it ends, its lines turn back in points.
const id = (x, y) => `${Math.round(x * 1e4)},${Math.round(y * 1e4)}`;
const SMALL = (Math.SQRT2 - 1) / 2; // from the middle of the small square to its sides, for cells of 1

// Returns closed loops for weaving, the middles of the stars and the middles of the small squares.
// `inner` is how far in the lines meet, as a share of the way from the middle to the edge
export function girih(region, inner = 0.5) {
  const cells = new Set(region.map(([c, r]) => id(c, r))),
    pieces = []; // from one edge to the next, with the point between them
  const eighth = Math.PI / 4,
    polar = (cx, cy, r, k) => [cx + r * Math.cos(k * eighth), cy + r * Math.sin(k * eighth)];
  for (const [c, r] of region)
    for (let k = 0; k < 8; k++)
      pieces.push([polar(c, r, 0.5, k), polar(c, r, 0.5 * inner, k + 0.5), polar(c, r, 0.5, k + 1)]);
  // the lines keep their angle in the small squares, which settles where they meet
  const [vx, vy] = polar(0, 0, 0.5 * inner, 0.5),
    angle = Math.atan2(vy, 0.5 - vx),
    long = SMALL / (Math.cos(angle) + Math.sin(angle)),
    near = SMALL - long * Math.cos(angle);
  const squares = [];
  for (const [c, r] of region)
    if ([[1, 0], [0, 1], [1, 1]].every(([a, b]) => cells.has(id(c + a, r + b)))) {
      const [x, y] = [c + 0.5, r + 0.5];
      squares.push([x, y]);
      for (let k = 0; k < 4; k++) pieces.push([polar(x, y, SMALL, 2 * k + 1), polar(x, y, near * Math.SQRT2, 2 * k + 2), polar(x, y, SMALL, 2 * k + 3)]); // prettier-ignore
    } // prettier-ignore
  const ends = new Map();
  pieces.forEach((q, i) => {
    for (const e of [0, 2]) {
      const k = id(...q[e]);
      if (!ends.has(k)) ends.set(k, []);
      ends.get(k).push([i, e]);
    }
  });
  const used = new Set(),
    loops = [];
  pieces.forEach((_, start) => {
    if (used.has(start)) return;
    const loop = [];
    let [i, from] = [start, 0];
    while (!used.has(i)) {
      used.add(i);
      const q = pieces[i],
        end = q[2 - from],
        all = ends.get(id(...end)).filter(([j]) => j !== i);
      loop.push(q[1]);
      if (all.length === 1) loop.push(end); // the edge of the pattern
      // straight on, or as nearly as there is
      const towards = ([j]) => (pieces[j][1][0] - end[0]) * (end[0] - q[1][0]) + (pieces[j][1][1] - end[1]) * (end[1] - q[1][1]); // prettier-ignore
      const next = all.reduce((a, b) => (towards(b) > towards(a) ? b : a));
      [i, from] = next;
    }
    loops.push(loop);
  });
  return { loops, stars: region, squares };
}

// a solid star of eight points, two squares laid one on the other, in one press of the pen
export const khatam = (ink, x, y, R) => {
  const flat = R * Math.SQRT1_2,
    ys = [...Array.from({ length: 25 }, (_, i) => 0.985 - (1.97 * i) / 24), 0.709, 0.705, -0.705, -0.709].sort((a, b) => b - a); // prettier-ignore
  return {
    ink,
    pts: ys.map((v) => [x, y + v * R, Math.max(0.012, 2 * R * (1 - Math.abs(v)), Math.abs(v) < 0.707 ? 2 * flat : 0)]),
  };
};
