// A design study. Recompose finished pen paths before ornament, travel and ink.
import { sketch } from './pointed.js';
import { curve, always, along } from './strokes.js';
export const studies = { jewel: 'Jewel', folio: 'Folio', briar: 'Briar', fiesta: 'Fiesta' };
const bounds = (ss) => {
  let l = Infinity,
    r = -Infinity,
    t = -Infinity,
    b = Infinity;
  for (const s of ss)
    for (const [x, y] of s.pts) {
      l = Math.min(l, x);
      r = Math.max(r, x);
      t = Math.max(t, y);
      b = Math.min(b, y);
    }
  return { l, r, b, t, x: (l + r) / 2, y: (b + t) / 2, w: r - l, h: t - b };
};
export const quiet = (p) => p.ornament === 'composed' && p.quiet === 1;
const move = (ss, d, x, y, k = 1) => {
  for (const s of ss) {
    s.nibScale = k;
    s.pts = s.pts.map(([u, v, ...rest]) => {
      if (s.pointed && rest.length > 2) rest[2] *= k;
      return [x + (u - d.x) * k, y + (v - d.y) * k, ...rest];
    });
    const { b, t } = bounds([s]);
    s.lo = b;
    s.hi = t;
  }
};
const initial = (s) => s.L === 0;
export function dedicate(p, out) {
  const mode = p.ornament;
  if (!out.length || !(quiet(p) || Object.hasOwn(studies, mode))) return;
  if (mode === 'briar' && p.ink2 !== 'none') for (const s of out) s.slot = 0;
  const rows = [...new Set(out.map((s) => s.row))].map((i) => out.filter((s) => s.row === i));
  const H = p.xh;
  if (mode === 'jewel' && !p.join) {
    const cap = out.filter(initial),
      rest = out.filter((s) => !initial(s));
    if (!cap.length) return;
    const a = bounds(cap),
      z = rest.length ? bounds(rest) : a;
    const k = Math.max(1.65, Math.min(2.5, (2.9 * H) / a.h));
    move(cap, a, z.l - H * 0.48 - (a.w * k) / 2, z.y + H * 0.23, k);
    return;
  }
  let top = bounds(out).t;
  for (const [i, row] of rows.entries()) {
    const d = bounds(row);
    const hero = i === rows.length - 1;
    const k = mode === 'folio' && !hero ? 0.55 : 1;
    move(row, d, 0, top - (d.h * k) / 2, k);
    if (mode === 'folio' && p.ink2 !== 'none' && !row.some((s) => s.merged)) for (const s of row) s.slot = hero ? 0 : 1;
    top -= d.h * k + H * (mode === 'folio' ? 0.53 : 0.39);
  }
}
export function study(p, out) {
  const mode = p.ornament;
  const cap = out.filter(initial);
  const d = bounds(mode === 'jewel' && !p.join && cap.length ? cap : out);
  const k = p.xh / 70,
    w = d.w / 2 / k,
    h = d.h / 2 / k;
  const { pen, dot, done } = sketch(([x, y]) => [d.x + x * k, d.y + y * k], k, 1.25);
  const line = (c, n, a, b) => pen(c, always(n), curve(a, a, b, b), true);
  const swell = (c, n, ...q) => pen(c, (u) => n * Math.sin(Math.PI * u) ** 0.8, curve(...q), true);
  const star = (c, x, y, r) => {
    for (const [a, b] of [
      [r, 0],
      [0, r * 1.35],
    ])
      swell(c, r * 0.65, [x - a, y - b], [x, y], [x, y], [x + a, y + b]);
  };
  if (mode === 'jewel') {
    const W = w + 29,
      H = h + 27;
    for (const m of [-1, 1]) {
      line('gold', 7, [-W, m * H], [W, m * H]);
      if (m === -1) line('gold', 7, [m * W, -H], [m * W, H]);
      for (const n of [-1, 1]) {
        star('first', m * W, n * H, 13);
        dot('second', m * (W - 12), n * (H - 12), 5);
      }
      if (m === -1) dot('first', m * W, 0, 6);
    }
  } else if (mode === 'folio') {
    const head = bounds(out.filter((s) => s.row === 0));
    const inset = head.w / 2 / k + 22;
    if (w > inset + 26)
      for (const m of [-1, 1]) line('gold', 3, [m * inset, (head.y - d.y) / k], [m * w, (head.y - d.y) / k]);
    line('second', 5, [-24, -h - 30], [24, -h - 30]);
  } else if (mode === 'briar') {
    const stem = curve([-w - 51, h + 42], [-w - 258, -h - 108], [-w, -h - 145], [w - 14, -h - 45]);
    pen('first', (u) => 6 * Math.sin(Math.PI * u), stem, true);
    const node = along(stem);
    for (let i = 1; i <= 13; i++) {
      const [x, y, a] = node(i / 15);
      const angle = a + Math.PI + (i % 2 ? 0.88 : -0.82);
      const tip = (r, s) => [
        x + r * Math.cos(angle) - s * Math.sin(angle),
        y + r * Math.sin(angle) + s * Math.cos(angle),
      ];
      swell('first', 18, [x, y], tip(17, 16), tip(37, 0), tip(56, 0));
    }
    for (const [x, y, r] of [
      [-w - 54, h + 45, 37],
      [w - 14, -h - 45, 28],
      [w + 24, -h - 78, 15],
    ]) {
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4;
        const at = (u, v) => [x + r * (u * Math.cos(a) - v * Math.sin(a)), y + r * (u * Math.sin(a) + v * Math.cos(a))];
        swell('second', r * 0.54, at(0.17, 0), at(0.4, 0.1), at(0.8, 0.34), at(1, 0.16));
      }
      dot('gold', x, y, 0.21 * r);
    }
  } else {
    const W = w + 44;
    const rope = curve([-W, h + 108], [-W * 0.4, h + 38], [W * 0.5, h + 38], [W, h + 108]);
    pen('first', always(3), rope, true);
    const node = along(rope);
    for (let i = 1; i <= 9; i++) {
      const [x, y, a] = node(i / 10),
        r = Math.min(22, W / 13);
      const at = (u, v) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)];
      pen(
        ['second', 'gold', 'first'][i % 3],
        (t) => r * 1.55 * (1 - t),
        curve(at(0, 0), at(0, -6), at(1, -20), at(3, -29)),
        true,
      );
    }
    for (const m of [-1, 1]) {
      star('second', m * (w + 49), -h * 0.32, 23);
      star('gold', m * (w + 83), -h * 0.32 + 29, 11);
      dot('first', m * (w + 73), -h * 0.32 - 28, 5);
    }
  }
  return { strokes: done().sort((a, b) => a.ink.localeCompare(b.ink)), placed: [{ name: mode, x: d.x, y: d.y }] };
}
