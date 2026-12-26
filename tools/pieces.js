// Writes every set piece out as a document, into pieces/, with some measurements of how each is drawn.
//   npm run pieces
// If any of them is drawn differently from last time, the number in src/drawing.js goes up by one.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { format } from 'prettier';
import { CARDS } from '../src/cards.js';
import { DRAWING } from '../src/drawing.js';
import { fromCard } from '../src/piece.js';
import { measure, same } from './measure.js';

const at = (file) => new URL(`../pieces/${file}`, import.meta.url),
  neat = (o) => format(JSON.stringify(o), { parser: 'json', printWidth: 120 });
const was = (key) => JSON.parse(readFileSync(at(`${key}.json`)));
mkdirSync(at(''), { recursive: true });
let before = {};
try {
  before = JSON.parse(readFileSync(at('drawn.json'))).pieces;
} catch {
  /* the first time */
}
const drawn = {},
  changed = [];
for (const [key, card] of Object.entries(CARDS)) {
  drawn[key] = measure(fromCard(card));
  // a set piece that asks for something else now is bound to look different, and says nothing about the drawing
  const asked = (piece) => JSON.stringify({ ...piece, drawing: 0 });
  if (before[key] && asked(fromCard(card)) === asked(was(key)) && !same(before[key], drawn[key])) changed.push(key);
}
const drawing = DRAWING + (changed.length ? 1 : 0);
if (changed.length) {
  const file = new URL('../src/drawing.js', import.meta.url);
  writeFileSync(file, readFileSync(file, 'utf8').replace(/DRAWING = \d+/, `DRAWING = ${drawing}`));
  console.log(`Drawn differently: ${changed.join(', ')}. This is now drawing no. ${drawing}.`);
} else console.log(`Everything is drawn as before. Still drawing no. ${drawing}.`);
for (const file of readdirSync(at('')))
  if (file.endsWith('.json') && !Object.hasOwn(CARDS, file.slice(0, -5))) rmSync(at(file));
for (const [key, card] of Object.entries(CARDS))
  writeFileSync(at(`${key}.json`), await neat({ ...fromCard(card), drawing }));
writeFileSync(at('drawn.json'), await neat({ drawing, pieces: drawn }));
