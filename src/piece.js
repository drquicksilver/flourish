// A single printable composition, independent of editor state and viewport.
// Schema covers JSON structure. Engine covers geometry, palette tables and text rules.
import { composePlan } from './compose.js';
import { perform } from './performance.js';
import { defaults, palette, SLIDERS } from './settings.js';
import { initial, merge, SPECIMENS } from './state.js';

function requireField(ok, name) {
  if (!ok) throw new TypeError('Invalid or unsupported piece field: ' + name);
}

// Keep the exact draft. Only translate explicit line breaks and typographic apostrophes for the pen.
function penText(text) {
  requireField(typeof text === 'string' && text.length <= 60 && !/[^A-Za-z '‘’/\n]/u.test(text), 'text');
  const lines = text.split(/[/\n]/);
  requireField(
    lines.every((line) => /[a-z]/i.test(line)),
    'empty line',
  );
  return lines.join('/').replace(/[‘’]/g, "'");
}

function checked(piece) {
  requireField(piece?.version === 1 && piece.engine === 'flourish-1', 'version or engine');
  const { text, settings: p, aspect, finish } = piece;
  penText(text);
  requireField(Number.isFinite(aspect) && aspect > 0, 'aspect');
  requireField(['bounded-ink-v1', 'verified-dry-v1', 'flat-v1'].includes(finish), 'finish');
  requireField(p && typeof p === 'object' && !Array.isArray(p), 'settings');
  const keys = Object.keys(defaultsShape);
  requireField(Object.keys(p).length === keys.length, 'settings count');
  // Reuse the editor's domain checks, but never accept a repaired, defaulted or clamped value.
  const normalized = merge(initial(false), { A: p }).A;
  for (const key of keys)
    requireField(
      Object.hasOwn(p, key) && typeof p[key] === typeof defaultsShape[key] && normalized[key] === p[key],
      key,
    );
  requireField(Number.isInteger(p.arrange), 'arrange');
  requireField(p.ornament !== 'composed' || p.plan !== 'surprise', 'resolved plan');
  requireField(Object.keys(piece).length === 6, 'unexpected field');
  return Object.freeze({ ...piece, settings: Object.freeze({ ...p }) });
}
const defaultsShape = defaults();

export function makePiece(text, settings, aspect, finish) {
  const p = { ...settings };
  if (p.ornament === 'composed' && p.plan === 'surprise') p.plan = composePlan(p);
  return checked({ version: 1, engine: 'flourish-1', text, settings: p, aspect, finish });
}

export const readPiece = (json) => checked(JSON.parse(json));

export function preparePiece(piece) {
  const { text, settings, aspect, finish } = checked(piece);
  const words = penText(text);
  const p = SPECIMENS.includes(words) ? { ...settings, flourish: 0, ornament: 'none' } : settings;
  // perform's fourth argument switches to constant pen speed, not flat rendering.
  return { model: perform(p, words, aspect), settings: p, palette: palette(p), aspect, finish };
}

// Presentation only. The caller centres this rectangle in its viewport.
export function fitPiece({ aspect }, width, height) {
  const w = Math.min(width, height * aspect);
  return { width: w, height: w / aspect };
}

// Design provenance lives in the editor. The persisted settings are authoritative.
// Select the slot explicitly even for older clipboard payloads, which omit it.
// Never infer original wording from a bench record that may already have stripped glyphs.
export function fromBench(bench, slot, raw, aspect, finish) {
  requireField(slot === 'A' || slot === 'B', 'slot');
  return makePiece(raw, bench?.[slot], aspect, finish);
}

// Variation is an absolute offset from a saved base. Resolving "Any" on capture
// keeps the same plan when varying its seed, even across template catalogue edits.
export function variation(base, delta) {
  const { settings, text, aspect, finish } = checked(base);
  requireField(Number.isSafeInteger(delta), 'variation');
  const { min, max } = SLIDERS.arrange;
  const n = max - min + 1;
  const arrange = min + ((settings.arrange - min + (delta % n) + n) % n);
  return makePiece(text, { ...settings, arrange }, aspect, finish);
}
