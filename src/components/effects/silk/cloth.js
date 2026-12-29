// The silk itself: a grid of points held together by threads, moved with
// Verlet steps on the processor. Units are CSS px; x and y as on the page,
// z towards the visitor. The top row is sewn to the bar above it.
export const STEP = 1 / 120;
const GRAVITY = 1900;
const PASSES = 3;        // rounds over all threads per step

// How the sheet hangs when nothing touches it: uneven folds, some leaning left
// and some right, that deepen towards the hem.
function foldAt(x, v, wide) {
  const u = x / wide;
  const lean = v * (1.5 * Math.sin(u * 0.83 + 0.6) + 0.9 * Math.sin(u * 2.1 + 2.2)) + 0.35 * Math.sin(v * 5 + u * 1.7);
  const p = u * 6.28 + 1.1 * Math.sin(u * 1.9 + 1.3) + 0.6 * Math.sin(u * 4.4 + 4) + lean;
  const deep = 0.68 + 0.32 * Math.sin(u * 2.7 + 0.4 + v);
  const slow = Math.sin(u * 2.7 - v * 2.1 + 2) + 0.35 * Math.sin(u * 1.3 + v * 3.6);
  return wide * (0.1 + 0.075 * v) * (Math.sin(p + 0.5 * Math.sin(p)) * deep + slow * 0.6);
}

export function createCloth({ left, width, height, cell, foldWidth }) {
  const cols = Math.round(width / cell) + 1, rows = Math.round(height / cell) + 1, n = cols * rows;
  const home = new Float64Array(n * 3), now = new Float64Array(n * 3), before = new Float64Array(n * 3);

  // Threads as [a, b, rest length, pull, push]. Along and across they do not
  // stretch; on the bias they give, which is what makes silk drape. None of them
  // minds being pushed together much.
  const ends = [], traits = [];
  const thread = (a, b, pull, push) => {
    ends.push(a * 3, b * 3);
    traits.push(0, pull, push); // the rest length comes from cut()
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * cols + c;
      if (r) thread(a - cols, a, 1, 0.04);
      if (r && c) thread(a - 1, a, 1, 0.3);
      if (r && c) thread(a - cols - 1, a, 0.16, 0.05);
      if (r && c < cols - 1) thread(a - cols + 1, a, 0.16, 0.05);
      if (r && c > 1) thread(a - 2, a, 0.12, 0.12);
      if (r > 1) thread(a - 2 * cols, a, 0, 0.05);
    }
  }
  const pairs = Int32Array.from(ends), trait = Float64Array.from(traits);
  // No point gets further from its place on the bar than the sheet is long there.
  const length = new Float32Array(n);

  // Everything that follows from the height of the sheet.
  const apart = (a, b) => Math.hypot(home[a] - home[b], home[a + 1] - home[b + 1], home[a + 2] - home[b + 2]);
  function cut() {
    for (let r = 0, i = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++, i += 3) {
        const x = left + (c / (cols - 1)) * width, v = r / (rows - 1);
        home[i] = x; home[i + 1] = v * height; home[i + 2] = foldAt(x, v, foldWidth);
      }
    }
    for (let k = 0, t = 0; k < pairs.length; k += 2, t += 3) trait[t] = apart(pairs[k], pairs[k + 1]);
    for (let a = cols; a < n; a++) length[a] = length[a - cols] + apart(a * 3, (a - cols) * 3);
  }
  cut();
  now.set(home); before.set(home);

  // finger: { x, y, dx, dy, r, press, grip } for this step, or press 0
  function step(time, finger) {
    const dt2 = STEP * STEP, gustAt = left + (((time - 1.2) % 7.5) / 2.6) * width, ease = STEP * 1.5;
    for (let r = 1, i = cols * 3; r < rows; r++) {
      const v = r / (rows - 1), loose = 0.25 + 0.75 * v;
      for (let c = 0; c < cols; c++, i += 3) {
        const x = now[i], y = now[i + 1], z = now[i + 2];
        const g = (x - gustAt) / (foldWidth * 0.9);
        const wind = loose * (52 * Math.sin(x * 0.0042 - time * 1.05 + v * 1.6) + 30 * Math.sin(x * 0.0097 + time * 1.7 - v * 2.3) + (g * g < 6 ? 170 * Math.exp(-g * g) : 0));
        const vx = (x - before[i]) / STEP, vy = (y - before[i + 1]) / STEP, vz = (z - before[i + 2]) / STEP;
        before[i] = x; before[i + 1] = y; before[i + 2] = z;
        now[i] = x + (vx + (wind * 0.12 - vx) * ease) * STEP + (home[i] - x) * 9 * dt2;
        now[i + 1] = y + vy * (1 - ease * 0.6) * STEP + GRAVITY * dt2;
        now[i + 2] = z + (vz + (wind - vz) * ease) * STEP + (home[i + 2] - z) * 14 * dt2;
      }
    }
    if (finger.press > 0) touch(finger);
    for (let k = 0; k < PASSES; k++) hold();
    for (let a = cols, i = cols * 3; a < n; a++, i += 3) {
      const t = (a % cols) * 3, dx = now[i] - now[t], dy = now[i + 1] - now[t + 1], dz = now[i + 2] - now[t + 2];
      const d2 = dx * dx + dy * dy + dz * dz, most = length[a];
      if (d2 > most * most) { const s = most / Math.sqrt(d2); now[i] = now[t] + dx * s; now[i + 1] = now[t + 1] + dy * s; now[i + 2] = now[t + 2] + dz * s; }
    }
  }

  // A round fingertip leans on the sheet and takes the silk along by friction.
  // The dent moves `before` too: with its speed the hem would fly up.
  function touch({ x, y, dx, dy, r, press, grip }) {
    const deep = r * 0.48 * press, r2 = r * r, whip = Math.hypot(dx, dy) * 0.036 * press;
    for (let i = cols * 3; i < n * 3; i += 3) {
      const ex = now[i] - x, ey = now[i + 1] - y, d2 = ex * ex + ey * ey;
      if (d2 > r2) continue;
      const f = (1 - d2 / r2) ** 2, dent = Math.min(0, r * (d2 / r2) - deep - now[i + 2]) * 0.22 * f;
      const slip = Math.max(0, 1 - Math.abs(now[i] - home[i]) / (r * 0.4)), take = f * grip * press * slip;
      now[i] += dx * take; now[i + 1] += dy * take; now[i + 2] += dent - whip * f;
      before[i] += dx * take * 0.8; before[i + 1] += dy * take * 0.45; before[i + 2] += dent;
    }
  }

  function hold() {
    const top = cols * 3; // points before this one are sewn on
    for (let k = 0, t = 0; k < pairs.length; k += 2, t += 3) {
      const a = pairs[k], b = pairs[k + 1];
      const dx = now[b] - now[a], dy = now[b + 1] - now[a + 1], dz = now[b + 2] - now[a + 2];
      const d2 = dx * dx + dy * dy + dz * dz, rest = trait[t];
      if (d2 > rest * rest && !trait[t + 1]) continue; // it only pushes
      const d = Math.sqrt(d2) || 1e-6, off = d - rest;
      const s = (off * (off > 0 ? trait[t + 1] : trait[t + 2])) / d;
      const wa = a < top ? 0 : 0.5, wb = 1 - wa;
      now[a] += dx * s * wa; now[a + 1] += dy * s * wa; now[a + 2] += dz * s * wa;
      now[b] -= dx * s * wb; now[b + 1] -= dy * s * wb; now[b + 2] -= dz * s * wb;
    }
  }

  return {
    cols, rows, step,
    // Lets the sheet out, or takes it in, while it hangs.
    lengthen(to) {
      const by = to / height;
      height = to;
      cut();
      for (let i = 1; i < n * 3; i += 3) { now[i] *= by; before[i] *= by; }
    },
    // Gathered up under the bar; gravity lets it down.
    gather() {
      for (let i = cols * 3; i < n * 3; i += 3) now[i + 1] = before[i + 1] = home[i + 1] * 0.07;
    },
    // The points between two steps, with a ring of made-up neighbours around them
    // so the curve through them reaches the edges.
    write(out, part) {
      const w = cols + 2, h = rows + 2;
      for (let r = 0, i = 0; r < rows; r++) {
        for (let c = 0, o = ((r + 1) * w + 1) * 4; c < cols; c++, i += 3, o += 4) {
          for (let k = 0; k < 3; k++) out[o + k] = before[i + k] + (now[i + k] - before[i + k]) * part;
        }
      }
      const mirror = (o, inner) => { for (let k = 0; k < 3; k++) out[o * 4 + k] = 2 * out[(o + inner) * 4 + k] - out[(o + 2 * inner) * 4 + k]; };
      for (let r = 1; r <= rows; r++) { mirror(r * w, 1); mirror(r * w + w - 1, -1); }
      for (let c = 0; c < w; c++) { mirror(c, w); mirror((h - 1) * w + c, -w); }
    },
  };
}
