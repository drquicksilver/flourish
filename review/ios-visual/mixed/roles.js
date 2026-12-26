import { perform } from '/src/performance.js';
import { defaults } from '/src/settings.js';
import { grow, HEADS, blade } from '/src/sprigs.js';
const cache = new Map();
function shape(text, hand) {
  const key = JSON.stringify([text, hand]);
  if (cache.has(key)) return cache.get(key);
  const { verts: v, lay } = perform({ ...defaults(), hand, flourish: 0 }, text + '/', 4, true);
  if (lay.lines[0] !== text) throw Error(text + ' ≠ ' + lay.lines);
  let x = Infinity,
    y = Infinity,
    r = -Infinity,
    b = -Infinity,
    path = new Path2D();
  for (let i = 0; i < v.length; i += 4) {
    let X = v[i],
      Y = -v[i + 1];
    x = Math.min(x, X);
    r = Math.max(r, X);
    y = Math.min(y, Y);
    b = Math.max(b, Y);
    if (i % 12 === 0) path.moveTo(X, Y);
    else path.lineTo(X, Y);
    if (i % 12 === 8) path.closePath();
  }
  const s = { path, x, y, w: r - x, h: b - y };
  cache.set(key, s);
  return s;
}
import { swan } from '/src/creatures.js';
import { curve, swell } from '/src/strokes.js';
const navy = '#153353',
  rust = '#af401d',
  teal = '#006969',
  gold = '#bf8327',
  accent = rust;
function sketch(g, inks) {
  function pen(c, width, pts) {
    g.fillStyle = inks[c] || accent;
    g.beginPath();
    for (let side of [1, -1])
      for (let n = 0; n < pts.length; n++) {
        let j = side === 1 ? n : pts.length - n - 1,
          [x, y] = pts[j],
          a = pts[Math.max(0, j - 1)],
          b = pts[Math.min(pts.length - 1, j + 1)],
          t = Math.atan2(b[1] - a[1], b[0] - a[0]),
          w = side * width(j / (pts.length - 1)) * 0.5;
        g.lineTo(x - Math.sin(t) * w, y + Math.cos(t) * w);
      }
    g.closePath();
    g.fill();
  }
  const tools = {
    pen,
    dot(c, x, y, r) {
      g.fillStyle = inks[c];
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    },
    vary: (i) => Math.sin(i * 3.75),
    few: (i) => i,
  };
  return tools;
}
export function render(id) {
  const tall = id === 'E',
    tilt = id === 'C',
    initial = id === 'D',
    W = tall ? 715 : 1001,
    H = tall ? 1001 : 715;
  function surface() {
    const c = document.createElement('canvas');
    c.width = W * 2;
    c.height = H * 2;
    return c;
  }
  const c = surface(),
    ctx = c.getContext('2d'),
    roles = {},
    masks = {};
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(0, 0, c.width, c.height);
  function layer(key, spec, draw) {
    const a = surface(),
      g = a.getContext('2d');
    g.scale(2, 2);
    draw(g);
    const pixels = g.getImageData(0, 0, a.width, a.height).data;
    let x0 = a.width,
      y0 = a.height,
      x1 = 0,
      y1 = 0;
    for (let i = 3; i < pixels.length; i += 4)
      if (pixels[i]) {
        let x = ((i - 3) / 4) % a.width,
          y = Math.floor(i / 4 / a.width);
        x0 = Math.min(x, x0);
        x1 = Math.max(x, x1);
        y0 = Math.min(y, y0);
        y1 = Math.max(y, y1);
      }
    if (!x1) throw Error(key);
    roles[key] = { ...spec, box: [x0, y0, x1 + 1, y1 + 1].map((v) => v / 2) };
    masks[key] = a.toDataURL().split(',')[1];
    ctx.drawImage(a, 0, 0);
  }
  function word(g, text, hand, x, y, w, h, color, angle = 0) {
    const s = shape(text, hand),
      k = Math.min(w / s.w, h / s.h);
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(k, k);
    g.translate(-s.x - s.w / 2, -s.y - s.h / 2);
    g.fillStyle = g.strokeStyle = color;
    g.lineWidth = 0.45 / k;
    g.fill(s.path);
    g.stroke(s.path);
    g.restore();
  }
  const name = tall ? [468, 571, 395, 314] : tilt ? [601, 366, 560, 288, -0.31] : [615, 404, 523, 268];
  layer('name', { text: 'Zoë', ink: navy, hand: 'chancery' }, (g) => {
    if (initial) {
      word(g, 'Z', 'chancery', 446, 369, 237, 423, navy);
      word(g, 'oë', 'chancery', 709, 425, 267, 190, navy);
    } else word(g, 'Zoë', 'chancery', ...name.slice(0, 4), navy, name[4]);
  });
  const greeting = tall
    ? [298, 302, 202, 115]
    : tilt
      ? [281, 200, 276, 123, -0.31]
      : initial
        ? [433, 126, 178, 90]
        : [527, 141, 207, 106];
  layer('greeting', { text: 'For', ink: rust }, (g) =>
    word(g, 'For', 'chancery', ...greeting.slice(0, 4), rust, greeting[4]),
  );
  const b = roles.name.box;
  layer('visitor', { species: 'swan', anchor: 'left of name', ink: teal }, (g) => {
    const w = b[0] - (tall ? 60 : 82),
      k = w / 750;
    g.translate(b[0] - 28 - 850 * k, (b[1] + b[3]) / 2 - 195 * k + (tilt ? 121 : initial ? 55 : 17));
    g.scale(k, k);
    swan({ ...sketch(g, { first: teal, second: navy, gold }), go: (a, b) => curve([403, 178], [477, 229], a, b) });
  });
  const kind = id === 'B' ? 'fern' : initial ? 'blossom' : 'daisy';
  layer('sprig', { kind, anchor: 'upper right', ink: rust }, (g) => {
    g.translate(tall ? 485 : tilt ? 696 : initial ? 805 : 761, tall ? 319 : tilt ? 90 : initial ? 257 : 194);
    g.rotate(tall ? 0.39 : tilt ? 1.32 : initial ? 0.45 : 0.82);
    if (tall) g.scale(1.45, 1.45);
    grow(sketch(g, { first: rust, second: rust, leaf: '#bb501f', gold }), kind, 0, 0, 170, 0.18, 2);
  });
  if (!tilt)
    layer('divider', { anchor: initial ? 'below initial' : 'below greeting', ink: gold }, (g) => {
      const [x, y] = initial ? [443, 582] : [greeting[0], greeting[1] + (tall ? 94 : 81)];
      const t = sketch(g, { gold, first: teal });
      g.translate(x, y);
      for (let s of [-1, 1]) {
        t.pen('gold', swell(3), curve([12 * s, 0], [28 * s, 0], [73 * s, 0], [114 * s, 0]));
        blade(t, 19 * s, 0, s === 1 ? -0.48 : Math.PI + 0.48, 29, 6, s, 'first');
      }
      t.dot('gold', 0, 0, 5);
    });
  return { W, H, roles, masks, png: c.toDataURL().split(',')[1] };
}
