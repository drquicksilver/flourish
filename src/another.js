// The next arrangement that can be told from this one. Some ornaments leave little to chance, and there several numbers
// in a row give the same drawing
import { setLines } from './layout.js';

const CELL = 0.5; // nib widths

// where there is ink, and which: enough to tell drawings apart, but not to notice a hair's breadth
function trace(p, text, aspect) {
  const cells = new Set();
  for (const { pts, slot } of setLines(p, text, aspect).strokes)
    for (const [x, y] of pts) cells.add(`${slot},${Math.round(x / CELL)},${Math.round(y / CELL)}`);
  return cells;
}
// how much of either drawing is not in the other, from 0 to 1
export function difference(p, q, text, aspect) {
  const [a, b] = [trace(p, text, aspect), trace(q, text, aspect)];
  let both = 0;
  for (const cell of a) if (b.has(cell)) both++;
  return 1 - both / (a.size + b.size - both || 1);
}

export const SEEN = 0.04; // the least that anyone would notice

// Returns a number from `min` to `max`, or null if the next `tries` are all the same
export function another(p, text, aspect, { min, max }, tries = 12) {
  let arrange = p.arrange;
  for (let i = 0; i < tries; i++) {
    arrange = arrange < max ? arrange + 1 : min;
    if (difference(p, { ...p, arrange }, text, aspect) > SEEN) return arrange;
  }
  return null;
}
