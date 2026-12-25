import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { setLines } from '../src/layout.js';
import { defaults } from '../src/settings.js';
import { PLANS, THEMES } from '../src/compose.js';
const base = await import(pathToFileURL(process.argv[2] + '/src/layout.js'));
let cases = 0,
  snails = 0;
for (const plan of Object.keys(PLANS))
  for (const theme of Object.keys(THEMES)) {
    const hand = ['script', 'italic', 'book', 'uncial'][cases % 4],
      p = { ...defaults(), hand, plan, theme, ornament: 'composed', arrange: cases % 2 === 0 ? 1 : 4 };
    const sample = (layout) => {
      const m = layout(p, 'With love', 1.6);
      return [m.ornaments, m.strokes.map((s) => [s.slot, s.pts])];
    };
    const got = sample(setLines);
    assert.deepStrictEqual(got, sample(base.setLines));
    snails += Number(got[0].some((o) => o.name === 'snail'));
    cases++;
  }
console.log({ cases, snails });
