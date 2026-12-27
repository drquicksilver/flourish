// A small flat picture of a finished performance, for the shelf. It is drawn from the strokes and not copied from the
// sheet, so it doesn't depend on where the pen has got to.
import { PAPERS, isDark, paints } from './settings.js';

export function picture(model, p, width = 320, height = 200) {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width, height });
  const g = canvas.getContext('2d'),
    paper = PAPERS[p.paper].colour,
    css = (c) => `rgb(${c.map((v) => Math.round(255 * Math.max(0, v) ** (1 / 2.2))).join()})`,
    inks = paints(p).map((ink) => {
      const { absorb, body, opaque, metal } = ink;
      return css(
        metal || (opaque && isDark(p.paper)) ? body : paper.map((v, i) => v * Math.exp(-absorb[i] * 1.1 * p.dark)),
      );
    });
  g.fillStyle = css(paper);
  g.fillRect(0, 0, width, height);
  const { verts, slots, x0, x1, y0, y1 } = model,
    k = Math.min((width * 0.92) / (x1 - x0), (height * 0.9) / (y1 - y0)),
    X = (x) => width / 2 + (x - (x0 + x1) / 2) * k,
    Y = (y) => height / 2 - (y - (y0 + y1) / 2) * k;
  // each step is 12 corners of 4 numbers, making triangles
  for (let i = 0; i < slots.length;) {
    const slot = slots[i];
    g.fillStyle = g.strokeStyle = inks[slot] || inks[0];
    g.lineWidth = 0.4; // covers the joins between them
    g.beginPath();
    for (let n = 0; i < slots.length && slots[i] === slot && n < 400; i++, n++)
      for (let c = 0; c < 4; c++) {
        const o = i * 48 + c * 12;
        g.moveTo(X(verts[o]), Y(verts[o + 1]));
        g.lineTo(X(verts[o + 4]), Y(verts[o + 5]));
        g.lineTo(X(verts[o + 8]), Y(verts[o + 9]));
        g.closePath();
      }
    g.fill();
    g.stroke();
  }
  return canvas.toDataURL('image/webp', 0.8);
}
