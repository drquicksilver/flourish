// Paper units -> simulation cells. Keep cells square up to rounding:
// diffusion uses a single density, while rasterisation uses the actual viewport.
export function inkGrid([width, height], bleed, budget, limit) {
  const dens = Math.min(64 - 32 * bleed, Math.sqrt(budget / (width * height)), limit / width, limit / height);
  return { dens, W: Math.max(1, Math.round(width * dens)), H: Math.max(1, Math.round(height * dens)) };
}
