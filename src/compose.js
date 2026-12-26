// Arrangements: several ornaments that belong together. A plan says how they are laid out, a theme says what they are,
// and the arrangement number decides everything that is left to chance. The same choices always give the same piece.
import { butterfly, hummingbird, koi, peacock, swan, swift } from './creatures.js';
import { heart, nautilus, windrose } from './curios.js';
import { filigree, looped, panel, ruled } from './frames.js';
import { wander } from './geometry.js';
import { strands } from './knotwork.js';
import { arrows, briar, plumes, tucked } from './nooks.js';
import { DRAWINGS, exit } from './offhand.js';
import { barley, blossom, fern, grapes } from './plants.js';
import { sketch } from './pointed.js';
import { HEADS, VISITORS, blade, grow, vine } from './sprigs.js';
import { always, curve, swell } from './strokes.js';

export const PLANS = {
  surprise: 'Any',
  border: 'Vine border',
  crest: 'Crest and scrolls',
  pair: 'A pair',
  meadow: 'Meadow',
  sprout: 'From the words',
  panel: 'Knotwork and vine',
  ruled: 'Ruled frame',
  looped: 'Looped wreath',
  filigree: 'Filigree',
  tucked: 'Tucked-in leaves',
  arrows: 'Arrow rules',
  briar: 'Briar',
  plumes: 'Plumes',
};
export const THEMES = {
  garden: 'Garden',
  water: 'Water',
  harvest: 'Harvest',
  sky: 'Sky',
  autumn: 'Autumn',
};
// the creatures, plants and flowers of each theme. The small ones still read when they are tiny, and `flying` are
// the ones that belong in the air
const KITS = {
  garden: {
    animals: ['butterfly', 'hummingbird', 'peacock'],
    small: ['butterfly', 'hummingbird'],
    stands: 'peacock',
    plants: ['roses', 'blossom', 'fern'],
    heads: ['rose', 'daisy', 'blossom', 'bud'],
    stalks: ['rose', 'daisy', 'blossom', 'bud', 'fern', 'clock'],
    crest: ['peacock', 'heart', 'butterfly'],
    visitors: ['bee', 'snail'],
  },
  water: {
    animals: ['koi', 'swan'],
    small: ['koi', 'swan'],
    flying: ['butterfly', 'swift'],
    stands: 'swan',
    plants: ['nautilus', 'fern'],
    heads: ['daisy', 'berries', 'bud'],
    stalks: ['fern', 'daisy', 'bud', 'grass'],
    crest: ['nautilus', 'swan', 'koi'],
    visitors: ['snail'],
  },
  harvest: {
    animals: ['swift', 'hummingbird'],
    small: ['hummingbird', 'butterfly'],
    flying: ['swift', 'hummingbird', 'butterfly'],
    plants: ['grapes', 'barley'],
    heads: ['berries', 'blossom', 'berries', 'bud'],
    stalks: ['wheat', 'wheat', 'berries', 'clock'],
    crest: ['grapes', 'swift'],
    visitors: ['bee', 'snail'],
  },
  sky: {
    animals: ['swift', 'butterfly', 'hummingbird'],
    small: ['butterfly', 'hummingbird'],
    flying: ['swift', 'butterfly', 'hummingbird'],
    plants: ['blossom', 'fern'],
    heads: ['blossom', 'daisy', 'berries'],
    stalks: ['clock', 'daisy', 'fern', 'clock'],
    crest: ['windrose', 'swift', 'butterfly'],
    visitors: ['bee'],
  },
  autumn: {
    animals: ['swift', 'hummingbird', 'butterfly'],
    small: ['butterfly', 'hummingbird'],
    flying: ['swift', 'butterfly'],
    plants: ['fern', 'grapes', 'barley'],
    heads: ['berries', 'daisy', 'berries', 'bud'],
    stalks: ['wheat', 'clock', 'berries', 'fern'],
    crest: ['swift', 'grapes', 'windrose'],
    visitors: ['snail'],
  },
};

const ART = {
  butterfly,
  hummingbird,
  koi,
  peacock,
  swan,
  swift,
  heart,
  nautilus,
  windrose,
  barley,
  blossom,
  fern,
  grapes,
};
ART.roses = DRAWINGS.roses.draw;
const FACES = { koi: -1 }; // the rest look to the right
const LEAFY = ['fern', 'blossom', 'barley']; // their second ink is for leaves

const alone = (handle, to) => [to]; // a drawing that doesn't grow from anything starts where it would have joined

// how much room each drawing takes when it stands on its own, in its own units
const rooms = new Map();
function roomOf(name) {
  if (!rooms.has(name)) {
    const { pen, dot, done } = sketch((q) => q, 1);
    ART[name]({ pen, dot, go: alone, vary: () => 0, few: (n) => n, bare: true });
    const pts = done().flatMap((s) => s.pts),
      xs = pts.map((q) => q[0]),
      ys = pts.map((q) => q[1]),
      [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    rooms.set(name, { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 });
  }
  return rooms.get(name);
}

// What each hand was used to having around it. Left to chance, about half of its pieces are like that
const USUAL = {
  uncial: ['panel'],
  black: ['filigree', 'briar'],
  book: ['tucked', 'panel'],
  chancery: ['filigree', 'tucked'],
  italic: ['border', 'crest'],
  script: ['looped', 'plumes'],
  deco: ['ruled', 'arrows'],
  roman: ['arrows', 'looped'],
};
// `chance` gives a number from 0 to 1 each time it is called
export function suggest(hand, chance) {
  const all = Object.keys(PLANS).filter((k) => k !== 'surprise'),
    usual = Object.hasOwn(USUAL, hand) && chance() < 0.42 ? USUAL[hand] : all;
  return usual[Math.min(usual.length - 1, Math.floor(chance() * usual.length))];
}
// a run of chance that is always the same for the same arrangement
const dice = (arrange) => (i) => {
  let q = Math.imul((i + 1) ^ (arrange * 0x9e3779b1), 0x85ebca6b);
  q = Math.imul(q ^ (q >>> 13), 0xc2b2ae35);
  return ((q ^ (q >>> 16)) >>> 0) / 2 ** 32;
};
export function composePlan(p) {
  if (p.plan !== 'surprise' && Object.hasOwn(PLANS, p.plan)) return p.plan;
  const roll = dice(p.arrange);
  let n = 900;
  return suggest(p.hand, () => roll(n++));
}

export function compose(p, letters) {
  const kit = KITS[p.theme] || KITS.garden,
    plan = composePlan(p),
    lavish = p.lavish,
    K = p.xh / 70, // nib widths to a unit
    seed = p.arrange * 31;
  const roll = dice(p.arrange),
    pick = (list, i) => list[Math.min(list.length - 1, Math.floor(roll(i) * list.length))],
    vary = (i) => wander(i, seed + 90);
  // the words, in units measured from their middle, with y downwards
  const all = letters.flatMap((s) => s.pts),
    span = (list, k) => [Math.min(...list.map((q) => q[k])), Math.max(...list.map((q) => q[k]))],
    [x0, x1] = span(all, 0),
    [y0, y1] = span(all, 1),
    [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2],
    [w, h] = [(x1 - x0) / 2 / K, (y1 - y0) / 2 / K],
    unit = ([x, y]) => [(x - mx) / K, (my - y) / K];
  const strokes = [],
    placed = [];

  // ---- What is taken. Every mark is entered in a grid, so that nothing is drawn over anything else
  const CELL = 6,
    taken = new Set(),
    key = (x, y) => `${Math.round(x / CELL)},${Math.round(y / CELL)}`;
  const claim = (pts, room) => {
    const n = Math.ceil(room / CELL);
    for (const [x, y] of pts)
      for (let i = -n; i <= n; i++)
        for (let j = -n; j <= n; j++) if (i * i + j * j <= n * n + 1) taken.add(key(x + i * CELL, y + j * CELL));
  };
  const free = (pts) => pts.every(([x, y]) => !taken.has(key(x, y)));
  claim(all.map(unit), 16);
  const letterCells = new Set(taken),
    solid = new Set(); // where plants may not grow at all

  // ---- Drawing. `tools` draws in units; a motif is a finished drawing at a place, a size and a tilt
  const toSheet = ([x, y]) => [mx + x * K, my - y * K];
  const tools = (put = (q) => q, k = 1, extra = {}) => {
    // leaves share an ink of their own when there is one
    const s = sketch((q) => toSheet(put(q)), K * k, 1.25),
      ink = (name) => (extra.leafy && name === 'second' ? 'leaf' : name);
    return {
      pen: (name, ...rest) => s.pen(ink(name), ...rest),
      dot: (name, ...rest) => s.dot(ink(name), ...rest),
      // a stroke whose width at each point is already decided, like a ruled line
      mark: (name, pts, stage = 1) =>
        s.pen.raw(
          ink(name),
          pts.map(([x, y]) => [x, y]),
          pts.map((q) => q[2]),
          stage,
        ),
      done: s.done,
      vary,
      few: (n) => (k > 0.8 ? n : Math.max(3, Math.round(n * Math.max(0.5, k ** 0.6)))), // small ones have less in them
      go: alone,
      bare: true,
      ...extra,
    };
  };
  const keep = (list, name, at, room = 10) => {
    strokes.push(...list);
    claim(
      list.flatMap((s) => s.pts.map(unit)),
      room,
    );
    placed.push({ name, x: at[0], y: at[1] });
  };
  // a motif to fit a box `bw` by `bh` around a point, facing left or right
  const motif = (name, x, y, bw, bh, face = 1, tilt = 0) => {
    const room = roomOf(name),
      k = Math.min(bw / room.w, bh / room.h),
      m = face * (FACES[name] || 1),
      [c, s] = [Math.cos(tilt), Math.sin(tilt)],
      put = ([a, b]) => {
        const [u, v] = [m * (a - room.x) * k, (b - room.y) * k];
        return [x + u * c - v * s, y + u * s + v * c];
      },
      t = tools(put, k, { leafy: LEAFY.includes(name) });
    ART[name](t);
    return { list: t.done(), w: room.w * k, h: room.h * k };
  };
  // the first of some tries that lands on nothing
  const tryEach = (options) => {
    for (const { name, x, y, bw, bh, face, tilt } of options) {
      const { list } = motif(name, x, y, bw, bh, face, tilt);
      if (free(list.flatMap((s) => s.pts.map(unit)))) {
        keep(list, name, [x, y]);
        return true;
      }
    }
    return false;
  };
  const head = (kind, x, y, r, turn) => {
    const t = tools();
    HEADS[kind](t, x, y, r, turn);
    keep(t.done(), kind, [x, y], 6);
  };
  // what goes in the hollows of a vine: flowers for the most part, and now and then a creature
  const filler = (m, first, wild) => {
    const heads = [pick(kit.heads, 1), pick(kit.heads, 2), pick(kit.heads, 1)],
      guest = Math.floor(roll(3) * 3);
    return (j, { x, y, r }) => {
      if (wild > 0 && j % 3 === guest && r > 34) {
        const name = kit.small[(Math.floor(j / 3) + first + Math.floor(roll(4) * 2)) % kit.small.length],
          { list } = motif(name, x, y, 1.72 * r, 1.42 * r, m);
        keep(list, name, [x, y], 4);
        return 'room';
      }
      head(heads[j % 3], x, y, r * 0.4, roll(j + 9) * 6);
      return 'flower';
    };
  };
  const mirror =
    (m) =>
    ([x, y]) => [m * x, y];
  const vineOn = (path, options, m, i, wild) => {
    const t = tools();
    vine(t, path, { ...options, fill: filler(m, i, wild) });
    keep(t.done(), 'vine', path[0], 6);
  };
  // loops woven over and under each other. `put` says where they go
  const weave = (loops, width, gap, put) => {
    const list = [];
    strands(1, list, loops, width, gap, put);
    return list.map((s) => ({
      ...s,
      pts: s.pts.map(([x, y, turn, ease, wide]) => [...toSheet([x, y]), turn, ease, wide * K]),
      stage: s.ink === 'gold' ? 9 : 5,
      inOrder: true,
      flick: false,
    }));
  };
  // nothing may go in this box from now on, or only on the outline of it
  const block = (x, y, bw, bh, outline = false) => {
    for (let a = -bw; a <= bw; a += CELL)
      for (let b = -bh; b <= bh; b += CELL)
        if (!outline || Math.abs(a) > bw - CELL || Math.abs(b) > bh - CELL) taken.add(key(x + a, y + b));
  };
  // the same vine on both sides, but for whatever has settled in it
  const vines = (path, options, wild) => {
    for (const [i, m] of [1, -1].entries())
      vineOn(path.map(mirror(m)), { ...options, side: m * (options.side || 1) }, m, i, wild);
  };

  const open = kit.heads.filter((k) => k !== 'bud'); // flowers that can stand alone in the middle

  const PLAN = {
    // a frame of vine, which starts below the words and meets itself above them
    border() {
      const gap = 128 - 12 * lavish,
        [W, H, r] = [w + gap + 8, h + gap, 96],
        crest = lavish > 0.3 && roll(5) > 0.35 ? pick(kit.crest, 6) : null,
        top = crest ? Math.min(W * 0.32, 150) : 14;
      const path = [
        ...curve([10, H], [W * 0.3, H], [W * 0.6, H], [W - r, H]),
        ...curve([W - r, H], [W - r * 0.45, H], [W, H - r * 0.45], [W, H - r]).slice(1),
        ...curve([W, H - r], [W, H * 0.3], [W, -H * 0.3], [W, -H + r]).slice(1),
        ...curve([W, -H + r], [W, -H + r * 0.45], [W - r * 0.45, -H], [W - r, -H]).slice(1),
        ...curve([W - r, -H], [W - r - (W - r - top) / 3, -H], [W - r - (2 * (W - r - top)) / 3, -H], [top, -H]).slice(
          1,
        ),
      ];
      let long = 0;
      for (let i = 1; i < path.length; i++)
        long += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
      const waves = Math.max(5, Math.round(long / (168 - 18 * lavish)));
      vines(path, { waves, leafy: lavish, side: -1, taper: 0.06, curls: false }, lavish > 0.25);
      if (crest) {
        const { list } = motif(crest, 0, -H - 6, 2 * top - 30, 150, roll(7) > 0.5 ? 1 : -1);
        keep(list, crest, [0, -H]);
      }
      const t = tools();
      t.dot('gold', 0, H, 7, 9);
      keep(t.done(), 'dot', [0, H], 4);
    },

    // one thing in the middle above the words, with scrolls running out on both sides, and a smaller echo below
    crest() {
      const name = pick(kit.crest, 6),
        tall = 150 + 70 * lavish,
        { list, w: cw, h: ch } = motif(name, 0, -h - 40 - tall / 2, 300, tall, roll(7) > 0.5 ? 1 : -1);
      keep(list, name, [0, -h - 40 - tall / 2]);
      const reach = Math.max(w + 50, cw / 2 + 260),
        y = -h - 40 - Math.min(ch * 0.4, 72),
        from = cw / 2 + 26;
      vines(
        curve(
          [from, y + 4],
          [from + 0.3 * (reach - from), y - 26],
          [from + 0.7 * (reach - from), y - 10],
          [reach, y + 26],
        ),
        {
          waves: Math.max(2, Math.round((reach - from) / 150)),
          size: (t) => 1.02 - 0.34 * t,
          leafy: lavish,
          side: 1,
          taper: 0.2,
        },
        lavish > 0.6,
      );
      if (lavish < 0.2) return;
      const under = h + 92;
      head(pick(open, 11), 0, under, 30, 0.3);
      const far = Math.max(230, 0.72 * reach);
      vines(
        curve([42, under], [0.4 * far, under + 22], [0.7 * far, under + 10], [far, under - 16]),
        { waves: Math.max(2, Math.round(far / 165)), size: (t) => 0.86 - 0.3 * t, leafy: lavish, side: -1, taper: 0.2 },
        false,
      );
    },

    // two creatures that face each other across the words, on a spray that runs underneath
    pair() {
      const name = pick(kit.animals, 6),
        room = roomOf(name),
        tall = Math.min(420, Math.max(210, 2 * h * (0.9 + 0.35 * lavish))),
        wide = Math.min((tall * room.w) / room.h, 210 + 0.5 * w),
        real = Math.min(wide / room.w, tall / room.h);
      const [bw, bh] = [room.w * real, room.h * real],
        x = w + 44 + bw / 2,
        lift = h * 0.1 - 0.12 * bh;
      // they look inwards, or now and then away from each other
      const inward = roll(8) > 0.2 ? -1 : 1;
      for (const m of [1, -1]) {
        const { list } = motif(name, m * x, lift, bw, bh, m * inward);
        keep(list, name, [m * x, lift]);
      }
      const y = Math.max(h, lift + bh / 2) + 78,
        far = Math.max(260, (w + bw) * (0.7 + 0.2 * lavish));
      head(pick(open, 11), 0, y - 4, 34, 0.3);
      vines(
        curve([46, y], [0.35 * far, y + 24], [0.7 * far, y + 14], [far, y - 26]),
        {
          waves: Math.max(2, Math.round(far / 160)),
          size: (t) => 0.95 - 0.35 * t,
          leafy: lavish,
          side: -1,
          taper: 0.2,
        },
        lavish > 0.75,
      );
      if (lavish > 0.45) {
        const over = pick(
          [...kit.crest, ...kit.animals].filter((k) => k !== name),
          13,
        );
        tryEach(
          [1, 0.8, 0.6].map((z) => ({ name: over, x: 0, y: -h - 84 * z - 14, bw: 220 * z, bh: 150 * z, face: 1 })),
        );
      }
    },

    // plants that come up from the ground, low under the words and tall at either side of them
    meadow() {
      const ground = h + 118,
        side = 150 + 120 * lavish,
        W = w + side,
        t = tools();
      const lie = (x) => ground + 9 * Math.sin(x / 130 + seed) + 0.00004 * x * x;
      t.pen(
        'first',
        swell(3),
        Array.from({ length: 160 }, (_, i) => -W - 30 + (i * (2 * W + 60)) / 159).map((x) => [x, lie(x)]),
        'turned',
        1,
      );
      const step = 22 - 9 * lavish;
      // they come up in clumps: tallest in the middle, falling outwards at the edges, with grass in between
      const clumps = [];
      for (let x = -W + 20 + 50 * roll(33); x < W; x += (120 + 110 * roll(clumps.length + 34)) * (1.15 - 0.3 * lavish))
        clumps.push({
          x,
          wide: 42 + 46 * roll(clumps.length + 50),
          tall: 0.74 + 0.26 * roll(clumps.length + 66),
          kind: pick(kit.stalks, clumps.length + 120),
          other: pick(kit.stalks, clumps.length + 150),
        });
      // a bird that stands among them, where there is a theme for one
      if (kit.stands && lavish > 0.5 && roll(31) > 0.35) {
        const m = roll(32) > 0.5 ? 1 : -1,
          bh = Math.min(2 * h + 60, 230),
          room = roomOf(kit.stands),
          bw = (bh * room.w) / room.h,
          x = m * (w + 40 + Math.min(bw, side + 60) / 2),
          size = motif(kit.stands, x, 0, side + 60, bh, -m);
        const { list } = motif(kit.stands, x, lie(x) - size.h / 2 - 4, side + 60, bh, -m);
        if (free(list.flatMap((q) => q.pts.map(unit)))) {
          keep(list, kit.stands, [x, ground], 14);
          for (const [a, b] of list.flatMap((q) => q.pts.map(unit)))
            for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) solid.add(key(a + i * CELL, b + j * CELL));
        }
      }
      let n = 0;
      for (let x = -W + 10; x <= W - 10; n++, x += step * (0.5 + roll(n + 240))) {
        const out = Math.abs(x) - w - 34, // how far clear of the words
          most = out > 0 ? Math.min(2 * h + 120, 150 + 2.1 * out) : 74,
          near = clumps.reduce((a, b) => (Math.abs(b.x - x) / b.wide < Math.abs(a.x - x) / a.wide ? b : a)),
          off = (x - near.x) / near.wide,
          thick = Math.exp(-0.7 * off * off), // 1 in the middle of a clump, and nothing far from one
          tall = most * near.tall * (0.42 + 0.58 * thick) * (0.72 + 0.28 * roll(n + 80)),
          choice = roll(n + 180) > 0.24 ? near.kind : near.other,
          stray = roll(n + 210) > 0.93, // the odd one comes up by itself
          kind =
            roll(n + 270) < 0.2 || tall < 34 || (thick < 0.34 && !stray)
              ? 'grass'
              : choice === 'fern' && tall < 80
                ? 'daisy'
                : choice,
          lean = 0.13 * vary(n + 30) + 0.13 * Math.max(-1.3, Math.min(1.3, off)) + (out > 0 ? 0.05 * Math.sign(x) : 0),
          s = tools();
        grow(s, kind, x, lie(x), kind === 'grass' ? Math.max(24, tall * (0.45 + 0.4 * roll(n + 300))) : tall, lean, n);
        const list = s.done();
        if (list.some((q) => q.pts.map(unit).some(([a, b]) => solid.has(key(a, b))))) continue;
        // the feet are close together and grass goes anywhere, but the flowers need a space of their own
        const tops = kind === 'grass' ? 0.96 : 0.62;
        if (!free(list.flatMap((q) => q.pts.map(unit)).filter(([, y]) => y < lie(x) - tops * tall))) continue;
        claim(
          list.flatMap((q) => q.pts.map(unit)).filter(([, y]) => y < lie(x) - 0.62 * tall),
          kind === 'grass' ? 2 : 6,
        );
        strokes.push(...list);
        if (kind !== 'grass') placed.push({ name: kind, x, y: ground });
      }
      strokes.push(...t.done());
      // and creatures over them
      const many = 1 + Math.round(2 * lavish),
        flying = kit.flying || kit.small;
      for (let i = 0; i < many; i++) {
        const z = 1 - 0.28 * i,
          options = [];
        for (let j = 0; j < 14; j++) {
          const x = (roll(i * 40 + j + 300) * 2 - 1) * (W - 60);
          options.push({
            name: flying[(i + Math.floor(roll(6) * 3)) % flying.length],
            x,
            y: -h - 70 - 90 * roll(i * 40 + j + 340),
            bw: 250 * z,
            bh: 170 * z,
            face: x > 0 ? -1 : 1,
            tilt: 0.12 * vary(i + j),
          });
        }
        tryEach(options);
      }
    },

    // drawings of different sizes that grow out of the words themselves, from the ends of lines and the beginnings
    sprout() {
      const rows = [];
      for (const s of letters) (rows[s.row || 0] ||= []).push(s);
      const ends = [];
      rows.forEach((row, r) => {
        const e = exit(row),
          [x, y] = row.flatMap((s) => s.pts).reduce((a, b) => (b[0] < a[0] ? b : a));
        ends.push({ m: 1, from: unit([e.x, e.y]), way: [e.dx, -e.dy], row: r });
        ends.push({ m: -1, from: unit([x, y]), way: [-0.95, r ? 0.3 : -0.3], row: r });
      });
      // the biggest grows from the end of the last line, and the next from the start of the first
      const order = [...ends].sort(
          (a, b) =>
            (b.m > 0) * b.row * 9 +
            (b.m < 0) * (rows.length - b.row) * 2 -
            ((a.m > 0) * a.row * 9 + (a.m < 0) * (rows.length - a.row) * 2),
        ),
        kinds = [...kit.animals, ...kit.plants].filter((k) => DRAWINGS[k]);
      const most = 1 + Math.round(1 + 2.4 * lavish),
        used = [];
      for (const [i, { m, from, way }] of order.entries()) {
        if (used.length >= most) break;
        const base = used.length ? 0.72 : 1;
        search: for (const z of [1, 0.78, 0.6, 0.46, 0.35, 0.26])
          for (let j = 0; j < kinds.length; j++) {
            const name = kinds[(j + Math.floor(roll(i + 60) * kinds.length)) % kinds.length],
              { box, below } = DRAWINGS[name],
              k = base * z * Math.max(0.55, Math.min(1.15, (2 * w) / 520));
            if (used.includes(name) && z > 0.6) continue; // the same thing again only if it is much smaller
            const corner = [box[2], below ? box[3] : box[1]],
              edge = [m * w, below ? Math.max(from[1], h - 14) : Math.min(from[1], -h + 14)],
              put = ([a, b]) => [edge[0] + m * (a - corner[0]) * k, edge[1] + (b - corner[1]) * k],
              back = ([a, b]) => [corner[0] + (m * (a - edge[0])) / k, corner[1] + (b - edge[1]) / k],
              start = back(from);
            const t = tools(put, k, {
              leafy: LEAFY.includes(name),
              bare: false,
              go: (handle, to) => {
                const reach = 0.3 * Math.hypot(to[0] - start[0], to[1] - start[1]);
                return curve(start, [start[0] + m * way[0] * reach, start[1] + way[1] * reach], handle, to);
              },
            });
            ART[name](t);
            const list = t.done(),
              [stem, ...rest] = list,
              clear = stem.pts.map(unit).filter(([a, b]) => Math.hypot(a - from[0], b - from[1]) > 24);
            if (!free(clear) || !free(rest.flatMap((s) => s.pts.map(unit)))) continue;
            keep(list, name, from);
            used.push(name);
            break search;
          }
      }
      // more was wanted than the words have ends for, so a few small things keep them company
      for (let i = used.length; i < most + Math.round(lavish); i++)
        tryEach(
          Array.from({ length: 40 }, (_, j) => {
            const x = (roll(i * 50 + j + 700) * 2 - 1) * (w + 130),
              y = (roll(i * 50 + j + 740) * 2 - 1) * (h + 90),
              z = 0.8 + 0.4 * roll(i * 50 + j + 780);
            return { name: kit.small[i % kit.small.length], x, y, bw: 130 * z, bh: 88 * z, face: x > 0 ? -1 : 1 };
          }),
        );
    },
  };
  // ---- What the arrangements that follow the outline of the words need as well
  const sheetPoints = (list) => list.flatMap((s) => s.pts.map(unit)),
    freeOfWords = (pts) => pts.every(([x, y]) => !letterCells.has(key(x, y)));
  // how far each line of the words reaches. The top and foot are those of its small letters or thereabouts
  const lines = [];
  for (const s of letters) (lines[s.row || 0] ||= []).push(s);
  const rows = lines.filter(Boolean).map((row) => {
    const pts = row.flatMap((s) => s.pts.map(unit)),
      ys = pts.map((q) => q[1]).sort((a, b) => a - b),
      at = (f) => ys[Math.floor(f * (ys.length - 1))];
    // the middle of the small letters. The top of each letter, from the shortest to the tallest
    const tops = new Map();
    for (const s of row) tops.set(s.L, Math.min(tops.get(s.L) ?? Infinity, ...s.pts.map((q) => unit(q)[1])));
    const sizes = [...tops.values()].sort((a, b) => b - a),
      foot = at(0.94);
    return {
      x0: Math.min(...pts.map((q) => q[0])),
      x1: Math.max(...pts.map((q) => q[0])),
      y0: ys[0],
      y1: ys.at(-1),
      top: at(0.06),
      foot,
      middle: (sizes[sizes.length >> 1] + foot) / 2,
      // how far to either side the letters reach at one height
      at: (y, about) => {
        const near = pts.filter((q) => Math.abs(q[1] - y) < about).map((q) => q[0]);
        return near.length ? [Math.min(...near), Math.max(...near)] : [0, 0];
      },
    };
  });
  // the biggest of a drawing that fits at one of some places. It starts at the place and heads outwards, and may not
  // go further from the words than `reach`
  const fit = (name, drawing, spots, { face = 1, flip = 1, scales, angles, reach, apart = 10 }) => {
    for (const z of scales)
      for (const [x, y] of spots)
        for (const a of angles) {
          const [cos, sin] = [Math.cos(a), Math.sin(a)],
            t = tools(([u, v]) => [x + face * z * (u * cos - v * sin), y + flip * z * (u * sin + v * cos)], z);
          drawing(t, z);
          const list = t.done(),
            pts = sheetPoints(list);
          if (pts.some(([u, v]) => Math.abs(u) > w + reach || Math.abs(v) > h + reach) || !free(pts)) continue;
          keep(list, name, [x, y], apart);
          return true;
        }
    return false;
  };
  // whether a pair of rules could run from one place to another at this height
  const clearLine = (from, to, y) =>
    Array.from({ length: 80 }, (_, i) => from + ((to - from) * i) / 79).every(
      (x) => Math.abs(x - from) < 20 || freeOfWords([[x, y - 7], [x, y + 7]]), // prettier-ignore
    );
  const formal = { panel, ruled, looped, filigree, tucked, arrows, briar, plumes }[plan];
  // prettier-ignore
  if (formal)
    formal({ w, h, kit, open, lavish, arrange: p.arrange, roll, pick, vary, tools, keep, motif, tryEach, head, vineOn, weave, block, free, claim, rows, fit, clearLine, freeOfWords, sheetPoints, heads: HEADS });
  else PLAN[plan]();

  // Now and then somebody turns up. They keep to the open places near the words
  if (roll(21) > 0.62) {
    const who = pick(kit.visitors, 22),
      ink = who === 'snail' ? all.map(unit).sort((a, b) => a[0] - b[0]) : [];
    // Only the snail can sit inside a letter's margin. Search its horizontal strip,
    // retaining the original distance and strictness at the strip boundaries.
    const first = (x, d, r) => {
      let lo = 0,
        hi = ink.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (ink[mid][0] - x - d < -r) lo = mid + 1;
        else hi = mid;
      }
      return lo;
    };
    const clearOfLetters = (a, b) => {
      for (let i = first(a, 0, 11); i < ink.length && ink[i][0] - a <= 11; i++) {
        if (Math.hypot(ink[i][0] - a, ink[i][1] - b) <= 11) return false;
      }
      return true;
    };
    let best = null;
    for (let j = 0; j < 60; j++) {
      const m = roll(600 + j) > 0.5 ? 1 : -1;
      let x = (roll(400 + j) * 2 - 1) * (who === 'snail' ? w - 30 : w + 60),
        y = (roll(500 + j) * 2 - 1) * (h + 60),
        rough = 0;
      if (who === 'snail') {
        // a snail needs something to sit on, and the flatter the better
        const tops = [-30, -15, 0, 15, 30].map((d) => {
          let top = h;
          for (let i = first(x, d, 9); i < ink.length; i++) {
            const dx = ink[i][0] - x - d;
            if (dx >= 9) break;
            if (dx > -9) top = Math.min(top, ink[i][1]);
          }
          return top;
        });
        y = Math.min(...tops) - 18;
        rough = Math.max(...tops) - Math.min(...tops);
      }
      const t = tools(([a, b]) => [x + m * a * 0.92, y + b * 0.92], 0.92);
      VISITORS[who](t);
      const list = t.done(),
        clear = list
          .flatMap((s) => s.pts.map(unit))
          .every(
            ([a, b]) =>
              !taken.has(key(a, b)) || (who === 'snail' && letterCells.has(key(a, b)) && clearOfLetters(a, b)),
          );
      if (clear && (!best || rough < best.rough)) best = { list, x, y, rough };
      if (best && who !== 'snail') break;
    }
    if (best && best.rough < 45) keep(best.list, who, [best.x, best.y]);
  }
  // all of one ink before the next, as anyone would who had to wash the pen in between. Whatever goes on top of the
  // gold has to wait for it
  const INK_ORDER = ['first', 'leaf', 'green', 'second', 'gold'],
    turn = (s) => (s.ink === 'first' && s.stage >= 8 ? 9 : INK_ORDER.indexOf(s.ink));
  strokes.sort((a, b) => turn(a) - turn(b) || a.stage - b.stage);
  return { strokes, placed: placed.map((o) => ({ ...o, x: mx + o.x * K, y: my - o.y * K })) };
}
