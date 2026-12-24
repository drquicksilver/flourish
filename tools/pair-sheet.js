// Draws words in flat black to an SVG, for judging letter shapes and spacing.
//   node tools/pair-sheet.js "AV To Ty Qu/ra ro sz ff" sheet.svg
// Slashes start a new row. Hand drift and flourishes are off, so two runs are comparable.
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { perform } from '../src/performance.js';
import { defaults } from '../src/settings.js';

export function pairSheet(text, scale = 14) {
  const p = { ...defaults(), drift: 0, flourish: 0 };
  const rowHeight = 13;
  let widest = 0;
  const shapes = text.split('/').flatMap((row, r) => {
    let x = 0.6;
    const words = row.split(' ').filter(Boolean);
    const drawn = words.map((word) => {
      const m = perform(p, word, 50);
      const at = (i) => `${(x + m.verts[i] - m.x0).toFixed(3)} ${(r * rowHeight + 9 - m.verts[i + 1]).toFixed(3)}`;
      let d = '';
      for (let i = 0; i < m.verts.length; i += 12) d += `M${at(i)}L${at(i + 4)}L${at(i + 8)}Z`;
      x += m.x1 - m.x0 + 0.6;
      // the thin outline closes the hairline gaps between triangles
      return `<path d="${d}" stroke="#111" stroke-width=".02"/>`;
    });
    widest = Math.max(widest, x);
    return drawn;
  });
  const height = text.split('/').length * rowHeight;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(widest * scale)}" height="${height * scale}" ` +
    `viewBox="0 0 ${widest.toFixed(2)} ${height}"><rect width="100%" height="100%" fill="#fff"/>` +
    `<g fill="#111">${shapes.join('')}</g></svg>`
  );
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [text, out] = process.argv.slice(2);
  if (!text || !out) {
    console.error('Usage: node tools/pair-sheet.js "AV To/ra ro" sheet.svg');
    process.exit(1);
  }
  await writeFile(out, pairSheet(text));
  console.log(out);
}
