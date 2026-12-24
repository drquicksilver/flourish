// The speed graph: an SVG path of pen speed over time, with a gap wherever the pen is in the air.
export function speedTrace(path, duration, width, height = 52) {
  const fastest = Math.max(...path.map((row) => row[4])) || 1;
  const skip = Math.ceil(path.length / 1800);
  let d = '',
    down = false,
    lastX = 0,
    n = 0;
  for (const [, , , time, speed] of path) {
    if (down && speed >= 0 && n++ % skip) continue;
    const x = ((time / duration) * width).toFixed(1);
    if (speed < 0) {
      if (down) d += `L${lastX} ${height}Z`;
      down = false;
    } else {
      if (!down) d += `M${x} ${height}`;
      d += `L${x} ${(height - 2 - (speed / fastest) * (height - 20)).toFixed(1)}`;
      down = true;
      lastX = x;
    }
  }
  return d + (down ? `L${lastX} ${height}Z` : '');
}
