// Paper: one repeating tile. R tooth height, G fibres, B cloudiness of the pulp.
export const TILE = 512,
  TILE_NIBS = 11;
let tile = null;

export function paperTile() {
  if (tile) return tile;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cv = document.createElement('canvas');
  cv.width = cv.height = TILE;
  const x = cv.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#000';
  x.fillRect(0, 0, TILE, TILE);
  x.lineCap = 'round';
  for (let i = 0; i < 1500; i++) {
    const a = rnd() * TILE,
      b = rnd() * TILE,
      q = rnd() * 6.283,
      l = 14 + rnd() * 46,
      c = (rnd() - 0.5) * 26;
    x.strokeStyle = `rgba(255,255,255,${0.12 + rnd() * 0.3})`;
    x.lineWidth = 0.8 + rnd() * 1.7;
    for (const ox of [-TILE, 0, TILE])
      for (const oy of [-TILE, 0, TILE]) {
        const u = a + ox,
          v = b + oy;
        if (u < -70 || v < -70 || u > TILE + 70 || v > TILE + 70) continue;
        x.beginPath();
        x.moveTo(u, v);
        x.quadraticCurveTo(
          u + (Math.cos(q) * l) / 2 - Math.sin(q) * c,
          v + (Math.sin(q) * l) / 2 + Math.cos(q) * c,
          u + Math.cos(q) * l,
          v + Math.sin(q) * l,
        );
        x.stroke();
      }
  }
  const fib = x.getImageData(0, 0, TILE, TILE).data,
    out = new Uint8Array(TILE * TILE * 4);
  const noise = (n) => {
    const g = Float32Array.from({ length: n * n }, rnd),
      r = new Float32Array(TILE * TILE);
    for (let j = 0; j < TILE; j++)
      for (let i = 0; i < TILE; i++) {
        const u = (i / TILE) * n,
          v = (j / TILE) * n,
          a = u | 0,
          b = v | 0,
          f = u - a,
          h = v - b,
          s = f * f * (3 - 2 * f),
          t = h * h * (3 - 2 * h),
          A = (a + 1) % n,
          B = (b + 1) % n;
        r[j * TILE + i] =
          (g[b * n + a] * (1 - s) + g[b * n + A] * s) * (1 - t) + (g[B * n + a] * (1 - s) + g[B * n + A] * s) * t;
      }
    return r;
  };
  const n1 = noise(48),
    n2 = noise(110),
    n3 = noise(230),
    c1 = noise(7),
    c2 = noise(17);
  for (let i = 0; i < TILE * TILE; i++) {
    const f = fib[i * 4] / 255;
    out[i * 4] =
      255 * Math.min(1, Math.max(0, (n1[i] * 0.34 + n2[i] * 0.36 + n3[i] * 0.2 + f * 0.22 - 0.5) * 1.7 + 0.5));
    out[i * 4 + 1] = 255 * f;
    out[i * 4 + 2] = 255 * (c1[i] * 0.6 + c2[i] * 0.4);
    out[i * 4 + 3] = 255;
  }
  return (tile = out);
}
