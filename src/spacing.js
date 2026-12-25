// Spacing: every pair is measured from the drawn shapes, so it follows the letter sliders.
import { nibAngle, radians } from './geometry.js';
import { scribe } from './letters.js';

// f and t have crossbars, and two in a row share one
export const BARS = 'ft';

let cacheKey = '',
  shapes = {},
  gaps = {};
const variant = (ch, c) => ch + (c.tuck ? 'h' : '') + (c.short ? 't' : '');
function shape(p, ch, context) {
  const id = variant(ch, context);
  if (shapes[id]) return shapes[id];
  const pen = scribe({ ...p, drift: 0 }),
    w = pen.write(ch, { tuck: context.tuck, short: context.short });
  pen.finish();
  const k = Math.tan(radians(p.slant)),
    R = 0.1,
    lo = -p.xh * p.asc - 2,
    n = Math.ceil((p.xh * (1 + 2 * p.asc) + 4) / R);
  const left = new Float32Array(n).fill(1e3),
    right = new Float32Array(n).fill(-1e3),
    nl = left.slice(),
    nr = right.slice(); // n = near edges, crossbars included
  for (const s of pen.strokes) {
    const an = nibAngle(p, s.turn),
      c = Math.cos(an),
      sn = Math.sin(an),
      a = (c - sn * k) / 2,
      b = sn / 2;
    for (let i = 1; i < s.pts.length; i++) {
      const [x0, y0] = s.pts[i - 1],
        [x1, y1] = s.pts[i],
        dx = x1 - x0 + (y1 - y0) * k,
        dy = y1 - y0,
        l = Math.hypot(dx, dy);
      if (!l || Math.abs(dx * sn - dy * c) / l < 0.15) continue; // hairlines don't hold space open
      const m = Math.ceil(l / 0.08);
      for (let q = 0; q <= m; q++) {
        const x = x0 + ((x1 - x0) * q) / m,
          y = y0 + (dy * q) / m;
        for (let u = -1; u <= 1.01; u += 0.2) {
          const z = Math.round((y + u * b - lo) / R);
          if (z >= 0 && z < n) {
            const e = x + u * a;
            nl[z] = Math.min(nl[z], e);
            nr[z] = Math.max(nr[z], e);
            if (!s.bar) {
              left[z] = Math.min(left[z], e);
              right[z] = Math.max(right[z], e);
            }
          }
        }
      }
    }
  }
  return (shapes[id] = {
    left,
    right,
    nl,
    nr,
    w,
    z0: Math.round(-lo / R) + 2,
    z1: Math.round((p.xh - lo) / R) - 2,
    z2: Math.round((p.xh * p.cap - lo) / R) - 2,
    n,
  });
}
// distance from one letter's right-hand edge to the next letter's origin
export function pairGap(p, a, b, ca = {}, cb = {}) {
  if (a === "'" || b === "'") return 0.12 * p.xh; // it hangs above the line, so there is no white to compare
  const key = [p.angle, p.slant, p.xh, p.width, p.arch, p.asc, p.cap, p.space].join();
  if (key !== cacheKey) {
    cacheKey = key;
    shapes = {};
    gaps = {};
  }
  const id = variant(a, ca) + ' ' + variant(b, cb);
  if (id in gaps) return gaps[id];
  const A = shape(p, a, ca),
    B = shape(p, b, cb),
    stem = Math.cos(radians(p.angle)) - Math.sin(radians(p.angle)) * Math.tan(radians(p.slant)),
    capA = a < 'a',
    capB = b < 'a',
    both = capA && capB,
    want = (p.width * p.xh * p.space - stem) * (both ? 1.42 : capA ? 1.08 : 1),
    deep = 0.3 * p.xh * (both ? 1.15 : 1),
    z1 = both ? A.z2 : A.z1;
  // 1. between baseline and x-height, hold the same average white as between two n's; hollows only count to a certain depth
  // two capitals are compared over their full height
  let rm = -1e3,
    lm = 1e3;
  for (let z = A.z0; z <= z1; z++) {
    rm = Math.max(rm, A.right[z]);
    lm = Math.min(lm, B.left[z]);
  }
  let sum = 0;
  for (let z = A.z0; z <= z1; z++) sum += Math.min(B.left[z], lm + deep) - Math.max(A.right[z], rm - deep);
  let adv = want - sum / (z1 - A.z0 + 1);
  // beside a capital, a small letter may slip under an arm (To, Va), but only part of the way
  if (capA && !capB) {
    let arm = -1e3;
    for (let z = A.z1; z <= A.z2; z++) arm = Math.max(arm, A.right[z]);
    adv += 0.38 * Math.max(0, arm - rm);
  }
  // a crossbar darkens the gap it reaches into, so those letters sit a little closer, and doubled ones closer still
  const tied = BARS.includes(a) && BARS.includes(b);
  adv -= tied ? 0.2 * want : (BARS.includes(a) ? 0.12 * want : 0) + (BARS.includes(b) ? 0.06 * want : 0);
  // 2. but never let two bodies come too close, at any height
  let need = -1e3;
  for (let z = 0; z < A.n; z++)
    for (let d = -3; d <= 3; d++) {
      const y = z + d;
      if (y < 0 || y >= A.n) continue;
      const mid = z >= A.z0 && z <= z1;
      if (tied && Math.abs(z - A.z1) < 9) continue;
      // the floor matters at the tightest settings, where the wanted white can fall below nothing
      const clear = Math.max(0.3, both ? (0.4 * want) / 1.42 : mid ? 0.3 * want : 0.22 * want);
      need = Math.max(need, A.nr[z] - B.nl[y] + clear);
    }
  return (gaps[id] = Math.max(adv, need) - A.w);
}
