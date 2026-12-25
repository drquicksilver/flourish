import { perform } from '../src/performance.js';
import { defaults } from '../src/settings.js';
for (const [text, options] of [
  ['Hi', {}],
  ['Happy / Birthday', { hand: 'script', ornament: 'composed', flourish: 0.8, lines: 0 }],
  ['With love', { hand: 'script', flourish: 1 }],
]) {
  const m = perform({ ...defaults(), ...options }, text, 1.45);
  const tails = m.lay.strokes.map((s) =>
    Math.hypot(
      ...s.pts
        .at(-1)
        .slice(0, 2)
        .map((x, i) => x - s.q.at(-1)[i]),
    ),
  );
  const transitions = [];
  for (let i = 1; i < m.times.length; i++)
    if (m.slots[i] !== m.slots[i - 1]) transitions.push(m.times[i] - m.times[i - 1]);
  console.log({
    text,
    strokes: tails.length,
    noSegment: m.lay.strokes.filter((s) => s.q.length < 2).length,
    maxTail: Math.max(...tails),
    finite: m.verts.every(Number.isFinite) && m.tints.every(Number.isFinite),
    ordered: m.times.every((v, i) => Number.isFinite(v) && (!i || v > m.times[i - 1])),
    changes: transitions.length,
    minGap: transitions.length ? Math.min(...transitions) : null,
  });
}
