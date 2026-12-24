import { nibAngle, nibCorners } from '../../src/geometry.js';
import { defaults } from '../../src/settings.js';

// settings with hand drift and flourishes off, so results depend only on the letters
export const steady = (changes = {}) => ({ ...defaults(), drift: 0, flourish: 0, ...changes });

// the corners of the letter sliders, where shapes are most likely to break
export const EXTREMES = {
  defaults: {},
  'small and tight': { xh: 3.5, width: 0.35, arch: 0.15, cap: 1.1, asc: 0.4, space: 0.7, slant: 0, angle: 15 },
  'large and loose': { xh: 8, width: 0.9, arch: 0.85, cap: 1.75, asc: 1.4, space: 1.6, slant: 20, angle: 70 },
};

// the squares of a fine grid that a set of strokes covers, leaving out hairlines
export function inked(strokes, p, cell = 0.1) {
  const cells = new Set(),
    k = Math.tan((p.slant * Math.PI) / 180);
  for (const s of strokes) {
    const angle = nibAngle(p, s.turn),
      [[ax, ay]] = nibCorners(angle, 1, 0);
    for (let i = 1; i < s.pts.length; i++) {
      const [x0, y0] = s.pts[i - 1],
        [x1, y1] = s.pts[i];
      const dx = x1 - x0 + (y1 - y0) * k,
        dy = y1 - y0,
        length = Math.hypot(dx, dy);
      if (!length || Math.abs(dx * Math.sin(angle) - dy * Math.cos(angle)) / length < 0.15) continue;
      const steps = Math.ceil(length / (cell / 2));
      for (let j = 0; j <= steps; j++)
        for (let u = -1; u <= 1; u += 0.1) {
          const y = y0 + (dy * j) / steps + u * ay;
          const x = x0 + y0 * k + (dx * j) / steps + u * ax;
          cells.add(`${Math.round(x / cell)},${Math.round(y / cell)}`);
        }
    }
  }
  return cells;
}
