// The colour an ink comes to on a paper once it is dry and seen from too far off to make out its flakes.
// The shader works this out for every point, with the light; this is for pictures that have no simulation behind them.
import { PAPERS, paperOf } from './settings.js';

// averages over a patch of paper, found by measuring what the shader draws
const PITS = 0.13,
  FIBRES = 0.1,
  LEAN = 0.14,
  TILT = 0.12;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// as light, not as numbers for the screen. `feel` is how thirsty and rough the paper is, if that has been changed
export function tint(ink, paper, dark, { soak, tooth } = PAPERS[paper].feel) {
  const q = 1.1 * dark,
    { finish, shed, colour } = paperOf(paper),
    // how much of the stroke is bare, in the pits and along the fibres, and how dull the paper leaves the rest
    bare = Math.min(0.74, PITS * tooth * 1.25 * (1 - finish) + shed * FIBRES) * Math.exp(-q * 0.45),
    dull = Math.min(0.72, soak * 0.42) * (1 - 0.4 * finish),
    through = colour.map((v, i) => v * Math.exp(-ink.absorb[i] * q)),
    cover = (1 - Math.exp(-3.4 * q * (ink.opaque || 0) * (1 - 0.35 * dull))) * (1 - bare),
    laid = cover ? mix(through, ink.body, cover) : through;
  if (!ink.sheen) return laid;
  const hue = ink.turn ? mix(ink.glint, ink.turn, 0.4) : ink.glint,
    much = (1 - Math.exp(-4 * q)) * (1 - bare) * (1 - dull),
    [glow, flash, tightness] = ink.sheen,
    // how far from the light the flakes lean, squared: some of it is theirs and some is the sheet's
    lean = LEAN * ink.scatter ** 2 * (1.25 - 0.4 * finish) ** 2 + TILT * ((0.25 + tooth) * (1.3 - finish)) ** 2 + 0.05,
    lit = (tight) => 1 / (1 + tight * lean);
  const shine = glow * lit(1.7) + flash * lit(tightness * (0.45 + 0.9 * finish));
  return laid.map((v, i) => {
    const kept = v * (1 - (ink.turn ? 0.3 : 0) * much * hue[i]);
    return 1 - (1 - kept) * Math.exp(-much * hue[i] * shine);
  });
}
export const css = (c) => `rgb(${c.map((v) => Math.round(255 * Math.min(1, Math.max(0, v)) ** (1 / 2.2))).join()})`;

// how plainly it stands out, as the ratio used for legible text: 1 is not at all, and under 2 is hard to read
export function contrast(ink, paper, dark, feel) {
  const bright = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] + 0.05,
    [a, b] = [bright(tint(ink, paper, dark, feel)), bright(PAPERS[paper].colour)];
  return Math.max(a, b) / Math.min(a, b);
}
