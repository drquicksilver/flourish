// Star patterns, constructed as they were in Persia and Moorish Spain: lay down polygons side by side, and from the middle
// of every edge send two lines inwards at one angle until they meet their neighbours. The lines run straight on from one
// polygon to the next, and the polygons are rubbed out. (After E. H. Hankin, "The Drawing of Geometric Patterns in
// Saracenic Art", 1925.)
//
// A region is a list of cells [column, row] in a grid of squares, so a pattern can turn corners, and where it ends, its
// lines turn back in points. Every cell holds one large polygon, and where four of them meet there is room for small ones.
const id = (x, y) => `${Math.round(x * 1e4)},${Math.round(y * 1e4)}`;
const radians = (degrees) => (degrees * Math.PI) / 180;

// polygons are { x, y, n, apothem, turn }, where `turn` is the way from the middle to the middle of one side
const TILES = {
  // octagons, with a square between four
  eight: {
    sides: 8,
    between: (x, y) => [{ x, y, n: 4, apothem: (Math.SQRT2 - 1) / 2, turn: 45 }],
  },
  // dodecagons, with a square between four and a triangle on each side of it
  twelve: {
    sides: 12,
    between(x, y) {
      const side = Math.tan(radians(15)),
        inner = side / 2 / Math.sqrt(3);
      return [
        { x, y, n: 4, apothem: side / 2, turn: 0 },
        ...[0, 90, 180, 270].map((a) => ({
          x: x + (side / 2 + inner) * Math.cos(radians(a)),
          y: y + (side / 2 + inner) * Math.sin(radians(a)),
          n: 3,
          apothem: inner,
          turn: a + 180,
        })),
      ];
    },
  },
};

// Returns closed loops for weaving, the middles of the stars and the middles of the small squares.
// `angle` is between the lines and the way straight in from an edge: small for long sharp points, large for blunt ones
export function girih(region, tiles = 'eight', angle = 19.6) {
  const cells = new Set(region.map(([c, r]) => id(c, r))),
    { sides, between } = TILES[tiles],
    corners = region.filter(([c, r]) => [[1, 0], [0, 1], [1, 1]].every(([a, b]) => cells.has(id(c + a, r + b)))), // prettier-ignore
    small = corners.flatMap(([c, r]) => between(c + 0.5, r + 0.5)),
    pieces = []; // from one edge to the next, with the point between them
  const a = radians(angle);
  for (const { x, y, n, apothem, turn } of [
    ...region.map(([x, y]) => ({ x, y, n: sides, apothem: 0.5, turn: 0 })),
    ...small,
  ]) {
    const step = Math.PI / n,
      out = (r, k) => [x + r * Math.cos(radians(turn) + k * step), y + r * Math.sin(radians(turn) + k * step)],
      long = (apothem * Math.tan(step)) / (Math.sin(a) + Math.cos(a) * Math.tan(step)),
      meet = (apothem - long * Math.cos(a)) / Math.cos(step);
    for (let k = 0; k < n; k++) pieces.push([out(apothem, 2 * k), out(meet, 2 * k + 1), out(apothem, 2 * k + 2)]);
  }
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
      const towards = ([j]) =>
        (pieces[j][1][0] - end[0]) * (end[0] - q[1][0]) + (pieces[j][1][1] - end[1]) * (end[1] - q[1][1]);
      const next = all.reduce((a, b) => (towards(b) / size(pieces[b[0]], end) > towards(a) / size(pieces[a[0]], end) ? b : a)); // prettier-ignore
      [i, from] = next;
    }
    loops.push(loop);
  });
  return { loops, stars: region, squares: small.filter((s) => s.n === 4).map(({ x, y }) => [x, y]) };
}
const size = (piece, end) => Math.hypot(piece[1][0] - end[0], piece[1][1] - end[1]) || 1;

// a solid star, of `points` points, in one press of the pen: as wide at each height as the star is. Six
// points or eight can be done that way, but not five, which has a gap between its feet
export const starOf = (ink, x, y, R, points) => {
  const inner = R * 0.58,
    corners = Array.from({ length: 2 * points }, (_, i) => {
      const a = (Math.PI * i) / points,
        r = i % 2 ? inner : R;
      return [r * Math.sin(a), r * Math.cos(a)];
    });
  // half the width at a height: the furthest the outline reaches there
  const wide = (v) => {
    let far = 0;
    corners.forEach(([ax, ay], i) => {
      const [bx, by] = corners[(i + 1) % corners.length];
      if ((ay - v) * (by - v) <= 0 && Math.abs(ay - by) > 1e-9)
        far = Math.max(far, ax + ((bx - ax) * (v - ay)) / (by - ay));
    });
    return far;
  };
  return {
    ink,
    pts: Array.from({ length: 41 }, (_, i) => 0.985 * R * (1 - i / 20)).map((v) => [
      x,
      y + v,
      Math.max(0.012, 2 * wide(v)),
    ]),
  };
};
export const khatam = (ink, x, y, R) => {
  const flat = R * Math.SQRT1_2,
    ys = [...Array.from({ length: 25 }, (_, i) => 0.985 - (1.97 * i) / 24), 0.709, 0.705, -0.705, -0.709].sort((a, b) => b - a); // prettier-ignore
  return {
    ink,
    pts: ys.map((v) => [x, y + v * R, Math.max(0.012, 2 * R * (1 - Math.abs(v)), Math.abs(v) < 0.707 ? 2 * flat : 0)]),
  };
};
