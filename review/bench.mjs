import { defaults } from '../src/settings.js';
import { perform } from '../src/performance.js';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
const runs = [
  ...(await Promise.all(
    process.argv.slice(2).map(async (dir) => (await import(pathToFileURL(dir + '/src/performance.js'))).perform),
  )),
  perform,
];
for (const [text, params] of [
  ['Hi', {}],
  ['Happy / Birthday', { hand: 'script', ornament: 'composed', flourish: 0.8, lines: 0 }],
  [
    'Happy / Birthday',
    { hand: 'script', ornament: 'composed', flourish: 0.8, lines: 0, theme: 'water', plan: 'pair', arrange: 4 },
  ],
]) {
  const p = { ...defaults(), ...params },
    times = runs.map(() => []);
  const ref = runs[0](p, text, 1.45);
  const data = (m) => ({ ...m, lay: { ornaments: m.lay.ornaments, strokes: m.lay.strokes.map((s) => s.pts) } });
  for (const run of runs) assert.deepStrictEqual(data(run(p, text, 1.45)), data(ref));
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < runs.length; j++) {
      const k = (i + j) % runs.length,
        t = process.cpuUsage();
      runs[k](p, text, 1.45);
      const { user, system } = process.cpuUsage(t);
      times[k].push(Math.round((user + system) / 1000));
    }
  console.log(
    text,
    p.theme,
    ref.times.length,
    ref.dur,
    ref.lay.ornaments?.map((o) => o.name),
    times.map((a) => a.sort((a, b) => a - b)),
  );
}
