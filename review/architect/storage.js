// Lossless same-engine comparisons. Raw packed buffers omit framing, camera and rules.
import { gzipSync } from 'node:zlib';
import { serialize, deserialize } from 'node:v8';
import assert from 'node:assert/strict';
import { CARDS } from '../../src/state.js';
import { defaults } from '../../src/settings.js';
import { makePiece, preparePiece } from '../../src/piece.js';
const size = (b) => [b.length, gzipSync(b).length];
for (const [name, { text, set }] of Object.entries(CARDS).filter(([, card]) => card.set.ornament === 'composed')) {
  const piece = makePiece(text, { ...defaults(), ...set }, 1.4, 'bounded-ink-v1');
  const { model } = preparePiece(piece);
  const { lay, ...rest } = model;
  // Keep every field needed by Sheet.draw, frame, trace and playback. Exclude authoring geometry and closures.
  const scene = serialize({ ...rest, lay: { rows: lay.rows, pitch: lay.pitch, hi: lay.hi, lo: lay.lo }, piece });
  const clone = deserialize(scene);
  const packed = Buffer.concat(
    ['verts', 'times', 'slots', 'tints'].map((key) => {
      assert.deepEqual(clone[key], model[key]);
      return Buffer.from(model[key].buffer);
    }),
  );
  assert.deepEqual(clone.path, model.path);
  console.log(
    JSON.stringify({
      name,
      recipe: size(Buffer.from(JSON.stringify(piece))),
      packed: size(packed),
      v8Scene: size(scene),
    }),
  );
}
