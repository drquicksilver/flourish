import { countUpTo } from './geometry.js';

// Paper units -> simulation cells. Keep cells square up to rounding:
// diffusion uses a single density, while rasterisation uses the actual viewport.
// Damp crosses a cell at a time, so it gets further in coarser ones, which paper with failed size needs. This is how many fewer cells there are to a nib
export const coarser = ({ weak }) => 18 * weak;
export function inkGrid([width, height], bleed, budget, limit, fewer = 0) {
  const dens = Math.min(64 - 32 * bleed - fewer, Math.sqrt(budget / (width * height)), limit / width, limit / height);
  return { dens, W: Math.max(1, Math.round(width * dens)), H: Math.max(1, Math.round(height * dens)) };
}

// How long the next step of the ink should be, going from `now` towards `until`. It is `longest` at most,
// and less if the pen is quick: ink that goes down more than about a quarter of a nib at a time dries in bands across the stroke.
// `times` says when each piece of the line was drawn, and they are all `long` nib widths long. `quick` marks the pieces
// of hairlines drawn at speed, which are too fine to show bands
export const FURTHEST = 0.25,
  FURTHEST_FINE = 1.25;
export function stepOf(times, now, until, long, quick = [], longest = 1 / 30) {
  const dt = Math.min(longest, until - now);
  let i = countUpTo(times.length, (i) => times[i], now),
    last = now;
  const most = Math.max(1, Math.round((quick[i] ? FURTHEST_FINE : FURTHEST) / long));
  // pieces drawn at the same moment, by a pen with several nibs, count once
  for (let n = 0; n < most; n++) {
    if (i >= times.length) return dt;
    last = times[i];
    while (times[i] === last) i++;
  }
  if (i >= times.length || times[i] > now + dt) return dt;
  return Math.max(0.0005, last - now + 1e-5);
}
