// Letters that go on growing. The ornament is the rest of a letter's own stroke: a tail becomes the border, a capital puts
// out a flower, and ends of lines reach into the space beside them. Distances are in x-heights from the middle of the words
import { leaves as places, steer } from './carry.js';
import { pearl } from './engraving.js';
import { FLOWERS, beside, bump, flow, leaf, part, spot, stroke } from './whiplash.js';

const NEAR = 0.6; // it takes this long to get away from its own letter

// `letters` are strokes in x-heights, each { L, row, base, pointed, sites, pts: [x, y, turn, ease, width] }, where `base`
// is the height of its line; `rows` are how far each line reaches, and `clear` is how far a point is from the nearest
// letter. Returns null if there is no room, or the strokes to carry on: { stroke, from, path, width }
export function grown({ add, w, h, letters, rows, clear, roll, lavish, placed, flower }) {
  const [W, H] = [w + 0.42, h + 0.36],
    R = 0.8 + 0.35 * lavish,
    list = [],
    carry = [],
    put = (...more) => list.push(...more.flat());
  const lastRow = Math.max(...letters.map((s) => s.row)),
    names = [...new Set(letters.map((s) => s.L))],
    ends = letters.flatMap((s) => [true, false].flatMap((start) => places(s, start, 1)));

  // How well each place and each route from it would do: little bending, and none of it tight, with nothing in the way
  const tryAll = (from, routes, liking, least = 0) => {
    const found = [];
    for (const e of from)
      for (const { name, route, curl } of routes(e)) {
        const way = steer(e, route, { curl });
        if (!way) continue;
        const far = 0.03 * way.pts.length;
        found.push({ ...e, name, path: way.pts, heading: way.heading, score: liking(e) - 0.05 * way.work - 0.07 * way.sway - 0.5 * Math.max(0, way.worst - 2) - 1.2 * Math.max(0, Math.abs(e.bend) - 2) - 0.9 * e.cut - 14 * Math.max(0, e.thinner - 0.004) - 0.9 * Math.max(0, least - far) }); // prettier-ignore
      }
    // the best of each kind that has nothing in its way. Looking is slow, so the likeliest are looked at first
    found.sort((a, b) => b.score - a.score);
    // A letter that curls round its own beginning may need longer to get away from
    const best = {};
    for (const near of [NEAR, 2 * NEAR])
      for (const way of found)
        if (!best[way.name] && way.path.every((q, i) => i * 0.03 < near || i % 4 || clear(...q) > 0.27))
          best[way.name] = way;
    return best;
  };

  // ---- The tail. A stroke that hangs below the line if there is one, and otherwise the end of the last letter
  const hangs = (e) => e.y < e.s.base - 0.25,
    lengthOf = (s) =>
      s.pts.reduce((d, q, i) => (i ? d + Math.hypot(q[0] - s.pts[i - 1][0], q[1] - s.pts[i - 1][1]) : 0), 0),
    // script goes back for its dots and bars, so the last stroke to be written is not always where the word ended
    furthest = letters
      .filter((s) => s.row === lastRow && lengthOf(s) > 0.7)
      .reduce((a, b) => (b.pts.at(-1)[0] > a.pts.at(-1)[0] ? b : a)),
    // some letters end on the left, and there the ornament leads into them
    closing = (e) =>
      (e.s === furthest || e.s.L === names.at(-1)) &&
      lengthOf(e.s) > 0.7 &&
      Math.cos(e.heading) > (e.start ? 0.2 : -0.3);
  const over = (s) => [[s * (W + 0.12), H + 0.3], [s * 0.76 * W, H + 0.8], [s * 0.4 * W, H + 0.86]], // prettier-ignore
    beyond = (s) => [[s * (W + 0.42), 0.6 * H]]; // prettier-ignore
  const tails = tryAll(
    ends.filter((e) => e.s.row === lastRow && (hangs(e) || closing(e))),
    (e) =>
      [1, -1].flatMap((s) => {
        const ahead = ([x]) => s * x > s * e.x + 0.4,
          round = [[s * (W + 0.32), -0.66 * H], [s * (W + 0.42), 0.05 * H]]; // prettier-ignore
        // under the words, near them or further off, dropping at once or by degrees
        const under = [Math.min(-H - 0.3, e.y - 0.3), Math.min(-H - 0.1, e.y - 0.08), e.y - 0.04].flatMap((low) => [
            [...[[e.x + s * Math.max(0.75, 0.4 * Math.abs(s * W - e.x)), low], [s * 0.8 * W, low - 0.04]].filter(ahead), ...round], // prettier-ignore
            [...[[s * 0.78 * W, low - 0.14]].filter(ahead), ...round],
          ]),
          beside = [[s * (W + 0.34), Math.max(-0.4 * H, e.y + 0.4)], [s * (W + 0.42), Math.max(0.1 * H, e.y + 0.8)]]; // prettier-ignore
        // the end of the last letter doesn't go below the line, which would make another letter of it
        const first = [...(hangs(e) ? under : []), ...(s * e.x > (hangs(e) ? 0.75 : 0.4) * w ? [beside] : [])];
        return first.flatMap((route) => [
          ...(s > 0 ? [{ name: 'over', route: [...route, ...over(s)], curl: s }] : []),
          { name: s > 0 ? 'right' : 'left', route: [...route, ...beyond(s)], curl: -s },
        ]);
      }),
    (e) => (hangs(e) ? 2 : 0) + (closing(e) ? (e.start ? 0 : 0.6) : 0),
    7,
  );

  // ---- The capital. It goes up and out to one side, or right over the top to the other
  const opening = ends.filter((e) => e.s.L === names[0]),
    top = Math.max(...opening.map((e) => e.y));
  const crests = tryAll(
    opening.filter((e) => e.y > top - 0.7),
    (e) => [
      { name: 'aside', route: [[Math.min(e.x - 0.2, -W - 0.05), Math.max(e.y + 0.2, 0.86 * H)], [-W - 0.3, H + 0.34], [-W + 0.05, H + 0.88], [-0.7 * W, H + 0.94]] }, // prettier-ignore
      { name: 'across', route: [[e.x - 0.22, H + 0.1], [Math.max(e.x, -0.62 * W), H + 0.52], [0, H + 0.42], [0.45 * W, H + 0.4], [0.8 * W, H + 0.66]].filter(([x], i) => i < 2 || x > e.x + 0.5) }, // prettier-ignore
    ],
    (e) => 0.5 * (e.y - top) + 0.2 * +e.start,
  );
  // the two share out the space between them
  const pairs = [['over', 'aside'], ['left', 'across'], ['right', 'across'], ['left', 'aside'], ['right', 'aside']] // prettier-ignore
    .map(([a, b], i) => ({
      tail: tails[a],
      crest: crests[b],
      high: a === 'over',
      side: a === 'left' ? -1 : 1,
      liking: [0.7, 0.7, 0, -0.5, -0.4][i] + 2 * roll(33 + 7 * i),
    })) // prettier-ignore
    .filter(({ tail, crest }) => tail && crest && (tail.s !== crest.s || tail.start !== crest.start));
  if (!pairs.length) return null;
  const {
    tail,
    crest,
    high,
    side: s,
  } = pairs.reduce((a, b) =>
    b.tail.score + b.crest.score + b.liking > a.tail.score + a.crest.score + a.liking ? b : a,
  );
  const stem = tail.path,
    branch = crest.path;
  // a hairline, but for a slow swell or two
  carry.push({ from: tail, path: stem, width: (t) => 0.026 + 0.17 * bump(t, 0.4, 0.13) + 0.1 * bump(t, 0.7, 0.07) });
  carry.push({ from: crest, path: branch, width: (t) => 0.026 + 0.1 * bump(t, 0.55, 0.16) });
  const [fx, fy] = branch.at(-1),
    fa = crest.heading,
    level = Math.atan2(Math.sin(fa), Math.cos(fa));
  const head = { lily: level * 0.7 + 0.15, poppy: level * 0.8 + 0.1, bells: fa }[flower];
  FLOWERS[flower](fx, fy, head, R, put);
  placed.push({ name: flower, x: fx, y: fy }, { name: 'tail', x: tail.x, y: tail.y }, { name: 'crest', x: crest.x, y: crest.y }); // prettier-ignore

  // ---- Lines that go with them
  put(stroke('gold', beside(part(stem, 0.12, high ? 0.76 : 0.66), (t) => -s * (0.1 + 0.17 * Math.sin(Math.PI * t) ** 2 + 0.2 * Math.max(0, t - 0.85))), (t) => 0.018 + 0.03 * Math.sin(Math.PI * t))); // prettier-ignore
  put(stroke('gold', beside(part(branch, 0.12, 0.8), (t) => 0.07 + 0.1 * Math.sin(Math.PI * t) ** 2), (t) => 0.018 + 0.022 * Math.sin(Math.PI * t))); // prettier-ignore
  for (let k = 1; k <= Math.round(2.4 * lavish); k++)
    put(stroke('first', beside(part(stem, 0.14 + 0.03 * k, 0.5 + 0.03 * k), (t) => s * 0.1 * k * Math.sin(Math.PI * t) ** 1.5), (t) => 0.018 + 0.018 * Math.sin(Math.PI * t))); // prettier-ignore

  // ---- Leaves, on the outside of both
  const leaves = [[stem, 0.3, -s, 0.72], [stem, 0.52, -s, 0.8], [branch, 0.42, 1, 0.55], [stem, 0.42, -s, 0.62], [stem, 0.66, -s, 0.62]]; // prettier-ignore
  leaves.slice(0, 2 + Math.round(3 * lavish)).forEach(([on, at, side, size]) => {
    const [x, y, a] = spot(on, at);
    put(leaf(x, y, a + side * 0.2, size, side, 0.14));
  });

  // ---- A short line leaves room beside it, and its last letter puts a bud there
  const widest = Math.max(...rows.map((r) => r.x[1]));
  rows.forEach((row, r) => {
    const room = widest - row.x[1];
    if (rows.length < 2 || room < 1.1) return;
    const L = Math.max(...letters.filter((q) => q.row === r).map((q) => q.L)),
      long = Math.min(1.9, room * 0.8);
    const { twig } = tryAll(
      ends.filter((e) => e.s.L === L && !e.start && e.s !== tail.s && e.s !== crest.s),
      (e) => [1, -1].map((up) => ({ name: 'twig', route: [[row.x[1] + 0.5 * long, e.y + 0.4 * up], [row.x[1] + long, e.y + 0.3 * up]] })), // prettier-ignore
      (e) => e.x,
    );
    if (!twig) return;
    carry.push({ from: twig, path: twig.path, width: () => 0.026 });
    const [[x, y], a] = [twig.path.at(-1), twig.heading];
    put(stroke('second', flow([[x, y], [x + 0.17 * Math.cos(a + 0.3), y + 0.17 * Math.sin(a + 0.3)], [x + 0.38 * Math.cos(a + 0.1), y + 0.38 * Math.sin(a + 0.1)]]), (t) => 0.018 + 0.17 * Math.sin(Math.PI * t ** 0.75) ** 1.3)); // prettier-ignore
    const [u, v, b] = spot(twig.path, 0.55);
    if (lavish > 0.4) put(leaf(u, v, b - 0.5, 0.42, -1, 0.09));
    if (lavish > 0.7) put(pearl('gold', x + 0.5 * Math.cos(a), y + 0.5 * Math.sin(a), 0.04));
  });
  if (!list.every((q) => q.pts.every(([x, y, c]) => clear(x, y) > 0.1 + c / 2))) return null;
  add(list);
  return carry;
}
