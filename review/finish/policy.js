// Use only on a private sheet. A projected sheet must not be resumed.
export function schedule(m, p) {
  const end = Math.ceil(30 * m.dur);
  const stop = end + Math.ceil(30 * Math.min(9, 2.5 + 1.4 * p.dry));
  if (!Number.isSafeInteger(stop) || stop < 1 || stop > 12000) throw Error('Unsupported duration');
  return { end, stop };
}
export function advanceTo(sheet, tick, batch = 24) {
  if (!Number.isInteger(batch) || batch < 1 || !Number.isInteger(tick) || tick < 1 || tick > 12000)
    throw Error('Invalid work limit');
  const t = tick / 30;
  if (!sheet.canSim || sheet.simT > t + 1e-6) throw Error('Need fresh float-capable sheet');
  const lag = sheet.advance(t, Math.min(batch, tick));
  if (!sheet.canSim || sheet.g.isContextLost()) throw Error('Simulation unavailable');
  return lag < 0.002;
}
export function evaporate(s) {
  const g = s.g;
  g.bindFramebuffer(g.FRAMEBUFFER, s.T[s.k].f);
  g.disable(g.SCISSOR_TEST);
  // Leave pigment in its original layer, and leave coverage and all ink slots untouched.
  g.colorMask(true, false, true, false);
  g.clearBufferfv(g.COLOR, 0, new Float32Array(4));
  g.colorMask(true, true, true, true);
  if (g.getError() !== g.NO_ERROR || g.isContextLost()) throw Error('Dry projection failed');
}
