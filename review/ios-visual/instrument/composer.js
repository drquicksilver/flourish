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
export const base = {
  name: 'Alice',
  flow: 'Stack',
  hand: 'chancery',
  lead: 'chancery',
  focus: 1.55,
  align: 0,
  space: 0.85,
  gap: 40,
  colour: 'Name',
  palette: 0,
  site: 'Corners',
  density: 3,
  flower: 'daisy',
};
export const palettes = [
  ['#183856', '#982f40', '#27695b', '#c08a32'],
  ['#204941', '#ac431b', '#607037', '#c58a26'],
  ['#392943', '#175789', '#177477', '#ae6936'],
  ['#442a29', '#7e2638', '#486b53', '#bf8133'],
];
export function draw(canvas, changes) {
  const o = { ...base, ...changes },
    g = canvas.getContext('2d');
  const [ink, accent, leaf, gold] = palettes[o.palette],
    inks = { first: leaf, leaf, second: accent, gold };
  canvas.width = 1400;
  canvas.height = 1000;
  g.scale(1.4, 1.4);
  g.fillStyle = '#fffcf4';
  g.fillRect(0, 0, 1000, 715);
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
  const plant = (x, y, angle, h, n) => {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(h / 170, h / 170);
    grow(tools, o.flower, 0, 0, 170, 0.12 * Math.sin(n), n);
    g.restore();
  };
  const d = o.density;
  if (o.site === 'Corners' || o.site === 'Border') {
    for (let side = 0; side < 2; side++) {
      g.save();
      if (side) {
        g.translate(1000, 714);
        g.rotate(Math.PI);
      }
      for (let j = 0; j < d; j++) {
        const i = j * Math.min(1, 2 / (d - 1));
        plant(53 + i * 34, 654 - i * 5, -0.03 + 0.36 * i, 170 - i * 23, i);
      }
      g.restore();
    }
    if (o.site === 'Border') {
      g.strokeStyle = gold;
      g.lineWidth = 2;
      g.strokeRect(29, 29, 942, 656);
      for (let i = 0; i <= d * 2; i++)
        for (let y of [48, 666]) HEADS[o.flower](tools, 220 + (i * 560) / (d * 2), y, 16, i);
    }
  }
  if (o.site === 'Foot' || o.site === 'Crown' || o.site === 'Garden') {
    let y = o.site === 'Crown' ? 182 : 680;
    for (let i = -d; i <= d; i++)
      plant(
        500 + (i * (o.site === 'Garden' ? 410 : 160)) / d,
        y,
        (0.45 * i) / d,
        (o.site === 'Garden' ? 90 : 111) + 24 * Math.cos(i * 2),
        i,
      );
  }
  if (o.site === 'Margin' || o.site === 'Sides') {
    for (let x of o.site === 'Sides' ? [83, 917] : [87]) {
      g.strokeStyle = gold;
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(x, 70);
      g.lineTo(x, 644);
      g.stroke();
      for (let i = 0; i < d * 2 + 1; i++) {
        let y = 99 + (516 * i) / (2 * d);
        HEADS[o.flower](tools, x, y, 29, i * 0.72);
        if (i < 2 * d) for (let side of [-1, 1]) blade(tools, x, y + 258 / d, side > 0 ? -0.65 : -2.49, 42, 10, side);
      }
    }
  }
  let rows = (
    o.flow === 'Split' ? ['Thank', 'you', o.name] : o.flow === 'Inline' ? ['Thank you', o.name] : ['Thank you', o.name]
  ).map((t, i, a) => {
    const name = i === a.length - 1,
      sh = shape(t, name ? o.hand : o.lead);
    return { ...sh, name, target: name ? o.focus : 1, t };
  });
  let left = o.site === 'Margin' ? 168 : o.site === 'Sides' ? 145 : 50,
    right = o.site === 'Sides' ? 855 : 950,
    top = o.site === 'Crown' ? 207 : 55,
    bottom = ['Foot', 'Garden'].includes(o.site) ? 497 : 659;
  let W = right - left,
    H = bottom - top,
    inline = o.flow === 'Inline',
    gap = o.gap;
  let safe = ['Corners', 'Border'].includes(o.site);
  if (safe) {
    left = 198;
    W = 604;
    top = 90;
    H = 534;
  }
  let width = rows.map((r) => (r.w / r.h) * r.target),
    height = rows.map((r) => r.target),
    sum = (a) => a.reduce((s, n) => s + n, 0);
  let size = Math.min(
    (W * o.space - (inline ? gap : 0)) / (inline ? sum(width) : Math.max(...width)),
    (H * o.space - (inline ? 0 : (rows.length - 1) * gap)) / (inline ? Math.max(...height) : sum(height)),
  );
  let x = left + (W - size * sum(width) - gap) / 2,
    y = top + (H - size * sum(height) - gap * (rows.length - 1)) / 2;
  const boxes = [];
  for (let [i, r] of rows.entries()) {
    let k = (size * r.target) / r.h,
      w = r.w * k,
      h = r.h * k;
    let X = inline ? x : left + (W - w) * (0.5 + o.align * 0.5 * (o.flow === 'Stair' && !r.name ? -1 : 1)),
      Y = inline ? top + (H - h) / 2 : y;
    const c = o.colour === (r.name ? 'Name' : 'Greeting') ? accent : ink;
    g.save();
    g.translate(X, Y);
    g.scale(k, k);
    g.translate(-r.x, -r.y);
    g.fillStyle = g.strokeStyle = c;
    g.lineWidth = 0.52 / k;
    g.fill(r.path);
    g.stroke(r.path);
    g.restore();
    boxes.push({ text: r.t, X, Y, w, h, c });
    x += w + gap;
    y += h + gap;
  }
  return { boxes, warning: boxes.some((b) => b.h < 70) ? 'Small lettering. Try stacking or reduce emphasis.' : '' };
}
