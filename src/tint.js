// The colour an ink comes to on a paper once it is dry and seen from too far off to make out its flakes.
// The shader works this out for every point, with the light; this is for pictures that have no simulation behind them.
import { PAPERS } from './settings.js';

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// as light, not as numbers for the screen
export function tint(ink, paper, dark, load = 1.1) {
  const q = load * dark,
    through = PAPERS[paper].colour.map((v, i) => v * Math.exp(-ink.absorb[i] * q)),
    laid = ink.opaque ? mix(through, ink.body, 1 - Math.exp(-3.4 * q * ink.opaque)) : through;
  if (!ink.sheen) return laid;
  const colour = ink.turn ? mix(ink.glint, ink.turn, 0.4) : ink.glint,
    much = 1 - Math.exp(-4 * q),
    [glow, flash] = ink.sheen;
  return laid.map((v, i) => {
    const kept = v * (1 - (ink.turn ? 0.3 : 0) * much * colour[i]);
    return 1 - (1 - kept) * Math.exp(-much * colour[i] * (glow * 0.8 + flash * 0.35));
  });
}
export const css = (c) => `rgb(${c.map((v) => Math.round(255 * Math.min(1, Math.max(0, v)) ** (1 / 2.2))).join()})`;

// how plainly it stands out, as the ratio used for legible text: 1 is not at all, and under 2 is hard to read
export function contrast(ink, paper, dark) {
  const bright = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] + 0.05,
    [a, b] = [bright(tint(ink, paper, dark)), bright(PAPERS[paper].colour)];
  return Math.max(a, b) / Math.min(a, b);
}
