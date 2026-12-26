import { countUpTo } from './geometry.js';

// Paper units -> simulation cells. Keep cells square up to rounding:
// diffusion uses a single density, while rasterisation uses the actual viewport.
export function inkGrid([width, height], bleed, budget, limit) {
  const dens = Math.min(64 - 32 * bleed, Math.sqrt(budget / (width * height)), limit / width, limit / height);
  return { dens, W: Math.max(1, Math.round(width * dens)), H: Math.max(1, Math.round(height * dens)) };
}

// How long the next step of the ink should be, going from `now` towards `until`. It is a thirtieth of a second at most,
// and less if the pen is quick: ink that goes down more than about a quarter of a nib at a time dries in bands across the stroke.
// `times` says when each piece of the line was drawn, and they are all `long` nib widths long
export const FURTHEST = 0.25;
export function stepOf(times, now, until, long) {
  const dt = Math.min(1 / 30, until - now),
    first = countUpTo(times.length, (i) => times[i], now),
    most = Math.max(1, Math.round(FURTHEST / long));
  if (first + most >= times.length || times[first + most] > now + dt) return dt;
  return Math.max(0.0005, times[first + most - 1] - now + 1e-5);
}
