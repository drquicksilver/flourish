// Three studies for the wide card. Coordinates in seventieths of an x-height, y up.
import { sketch } from './pointed.js';
import { curve, always, along } from './strokes.js';
export const editions = { orchard: 'Orchard', marquee: 'Marquee', fizz: 'Fizz' };
export function edition(p, letters) {
  const pts = letters.flatMap((s) => s.pts),
    bounds = (i) => {
      const a = pts.map((q) => q[i]);
      return [Math.min(...a), Math.max(...a)];
    };
  const [l, r] = bounds(0),
    [b, t] = bounds(1),
    k = p.xh / 70,
    w = (r - l) / 2 / k,
    h = (t - b) / 2 / k;
  const map = ([x, y]) => [(l + r) / 2 + x * k, (b + t) / 2 + y * k];
  const { pen, dot, done } = sketch(map, k, 1.3);
  const stroke = (ink, d, ...q) => pen(ink, (u) => d * Math.sin(Math.PI * u) ** 0.75, curve(...q), true);
  const rule = (ink, d, a, b) => pen(ink, always(d), curve(a, a, b, b), true);
  const placed = [];
  for (const m of [-1, 1]) {
    const X = w + 38;
    const anchor = map([m * X, 0]);
    placed.push({ name: p.ornament, x: anchor[0], y: anchor[1] });
    if (p.ornament === 'orchard') {
      // A pair of fruiting boughs growing outwards from below the baseline
      const at = (x, y) => [m * (X + x), y];
      const stem = curve(at(-112, -h - 26), at(18, -h - 38), at(67, -28), at(74, h + 19));
      pen('first', (u) => 4 * Math.sin(Math.PI * u), stem, true);
      // Anchor leaves to arc length, even when the message is taller.
      const node = along(stem);
      for (const [u, a, c] of [
        [0.18, 60, -27],
        [0.31, 19, 45],
        [0.43, 66, 2],
        [0.57, -26, 53],
        [0.7, 49, 34],
        [0.83, -22, 49],
      ]) {
        const [x, y] = node(u);
        const leaf = (dx, dy) => [x + m * dx, y + dy];
        stroke('first', 18, [x, y], leaf(a * 0.4 - c * 0.26, c * 0.4 + a * 0.26), leaf(a * 0.6, c * 0.6), leaf(a, c));
      }
      for (const [x, y, d] of [
        [89, 5, 10],
        [112, 13, 7],
        [99, -13, 6],
        [31, 57, 7],
        [18, 44, 5],
      ])
        dot('second', ...at(x, y), d);
      dot('gold', ...at(82, h + 30), 7);
    } else if (p.ornament === 'marquee') {
      for (const sign of [-1, 1]) {
        const Y = sign * (h + 33);
        rule('first', 3, [m * 11, Y], [m * (X + 55), Y]);
        for (let i = 0; i < 3; i++) {
          let x = m * (X + 55 - i * 15);
          rule(i === 1 ? 'gold' : 'first', i === 1 ? 9 : 4, [x, Y - sign * 10], [x, sign * (9 + i * 14)]);
        }
      }
      dot('gold', 0, m * (h + 33), 6);
    } else {
      // Two unequal firework bursts
      const cx = m * (X + 91),
        cy = m * h * 0.56;
      for (let i = 0; i < 13; i++) {
        const angle = (i * 2 * Math.PI) / 13 + 0.21 * m;
        const ray = (r) => [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
        const R = 52 + ((7 * i + 3 * m + 13) % 13) * 3;
        stroke(
          i % 3 === 0 ? 'gold' : i % 2 ? 'second' : 'first',
          i % 2 ? 9 : 6,
          ray(13),
          ray(18),
          ray(R * 0.7),
          ray(R),
        );
        if (i % 3 === 1) dot('second', ...ray(R + 11), 6);
      }
      dot('gold', cx, cy, 8);
    }
  }
  return { strokes: done(), placed };
}
