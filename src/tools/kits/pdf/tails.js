// Letters are larger than the room they stand in: the hook of an f, the tail of a
// y, a dot over a capital. A black box that is only as large as the room leaves
// little pieces beside it, enough to guess the letter. This makes the box larger
// where something that begins under it sticks out.

/**
 * g: the drawing of the page. box: [left, top, right, bottom] in pixels. em: the size of the letters in pixels.
 * Gives the box, larger where it has to be. Lines and pictures that go on and on are left alone.
 */
export function withTails(g, box, em) {
  const { width, height } = g.canvas, more = Math.max(3, Math.round(0.42 * em));
  let [l, t, r, b] = box;
  const x0 = Math.max(0, l - more), y0 = Math.max(0, t - more), x1 = Math.min(width, r + more), y1 = Math.min(height, b + more), w = x1 - x0, h = y1 - y0;
  if (w < 3 || h < 3 || w * h > 12e6) return box;
  const { data } = g.getImageData(x0, y0, w, h), outside = (x, y) => x < l - x0 || x >= r - x0 || y < t - y0 || y >= b - y0;

  // the colour of the paper: the most frequent one around the box
  const seen = new Map();
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (outside(x, y)) { const p = (y * w + x) * 4, key = ((data[p] >> 3) << 10) | ((data[p + 1] >> 3) << 5) | (data[p + 2] >> 3), had = seen.get(key); if (had) had.n += 1; else seen.set(key, { n: 1, c: [data[p], data[p + 1], data[p + 2]] }); }
  const paper = [...seen.values()].sort((a, z) => z.n - a.n)[0]?.c;
  if (!paper) return box;
  const ink = (x, y) => { const p = (y * w + x) * 4; return Math.max(Math.abs(data[p] - paper[0]), Math.abs(data[p + 1] - paper[1]), Math.abs(data[p + 2] - paper[2])) > 14; };

  const done = new Uint8Array(w * h), frame = [l - x0, t - y0, r - x0, b - y0];
  for (let sy = 0; sy < h; sy++) for (let sx = 0; sx < w; sx++) {
    if (done[sy * w + sx] || !outside(sx, sy) || !ink(sx, sy)) continue;
    // one piece of ink outside the box
    let touches = false, endless = false, a = sx, z = sx, top = sy, low = sy;
    const todo = [sx, sy]; done[sy * w + sx] = 1;
    while (todo.length) {
      const y = todo.pop(), x = todo.pop();
      a = Math.min(a, x); z = Math.max(z, x); top = Math.min(top, y); low = Math.max(low, y);
      if ((x === 0 && x0 > 0) || (y === 0 && y0 > 0) || (x === w - 1 && x1 < width) || (y === h - 1 && y1 < height)) endless = true;
      for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) {
        const u = x + dx, v = y + dy;
        if (u < 0 || v < 0 || u >= w || v >= h || !ink(u, v)) continue;
        if (!outside(u, v)) { touches = true; continue; }
        if (!done[v * w + u]) { done[v * w + u] = 1; todo.push(u, v); }
      }
    }
    // a dot or an accent that floats just above the box belongs to a letter below it
    const floats = !touches && low < t - y0 && t - y0 - low < 0.12 * em && low - top < 0.25 * em && a >= l - x0 - 0.1 * em && z <= r - x0 + 0.1 * em;
    if (endless || !(touches || floats)) continue;
    frame[0] = Math.min(frame[0], a - 1); frame[1] = Math.min(frame[1], top - 1); frame[2] = Math.max(frame[2], z + 2); frame[3] = Math.max(frame[3], low + 2);
  }
  [l, t, r, b] = frame;
  return [Math.max(0, l + x0), Math.max(0, t + y0), Math.min(width, r + x0), Math.min(height, b + y0)];
}
