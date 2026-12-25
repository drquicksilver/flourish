// Camera: which part of the sheet to show. Pure, so it can be tested without a screen.
import { penAt } from './performance.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// mode is 'whole', 'follow' or 'macro'; w and h are the sheet's size in pixels.
// Returns the centre in nib widths and the scale in pixels per nib width
export function frame(m, t, mode, w, h) {
  const midX = (m.x0 + m.x1) / 2,
    midY = (m.y0 + m.y1) / 2,
    whole = (m.fit ?? 1) * Math.min(w / (m.x1 - m.x0), h / (m.y1 - m.y0 + 1.6));
  if (mode === 'whole') return { x: midX, y: midY, scale: whole };
  const macro = mode === 'macro',
    { lay } = m,
    near = Math.max(whole, h / (lay.hi - lay.lo + 1.2)) * (macro ? 1.9 : 1);
  // once the writing ends, ease back out to the whole sheet
  let e = clamp((t - m.dur - (macro ? 0.9 : 0)) / 1.5, 0, 1);
  e = e * e * (3 - 2 * e);
  // follow the pen's average position over the last and next second or so
  let sx = 0,
    sy = 0,
    line = 0;
  for (let i = -6; i <= 6; i++) {
    const q = penAt(m, clamp(t + i * (macro ? 0.1 : 0.16), 0, m.dur), m.cam);
    sx += q[0];
    sy += q[1];
    line += clamp(Math.round((m.xh / 2 - q[1]) / lay.pitch), 0, lay.rows - 1);
  }
  const halfW = w / near / 2,
    halfH = h / near / 2,
    [px, py] = penAt(m, clamp(t, 0, m.dur), m.cam);
  // the average trails behind on the way to a new line, so never let the nib nearer than a tenth to the edge
  const hold = (v, pen, half) => clamp(v, pen - half * 0.9, pen + half * 0.9);
  const fx = hold(Math.min(Math.max(sx / 13, m.x0 + halfW), Math.max(m.x0 + halfW, m.x1 - halfW)), px, halfW);
  const fy = hold(macro ? sy / 13 : (lay.lo + lay.hi) / 2 - (line / 13) * lay.pitch, py, halfH);
  const scale = near * (whole / near) ** e,
    k = near === whole ? e : (1 / scale - 1 / near) / (1 / whole - 1 / near);
  return { x: fx + (midX - fx) * k, y: fy + (midY - fy) * k, scale };
}
