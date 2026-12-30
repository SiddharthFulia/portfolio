// Speed and pitch apart from each other, and another number of samples a second.
// Slices of work with short breaks, so that the page stays alive.

let last = 0;
/** Lets the page breathe every 30 ms, and stops when `signal` says so. */
export async function rest(signal) {
  if (signal?.aborted) throw new DOMException("", "AbortError");
  const now = performance.now();
  if (now - last < 30) return;
  await new Promise((r) => setTimeout(r));
  last = performance.now();
}

const HALF = 24, STEPS = 512;
const bessel = (x) => { let s = 1, t = 1; for (let k = 1; k < 30; k++) { t *= (x / 2 / k) ** 2; s += t; } return s; };
function sincTable(cut) {
  const n = Math.ceil(HALF / cut), t = new Float32Array(n * STEPS + 2), top = bessel(9);
  for (let i = 0; i <= n * STEPS; i++) { const x = i / STEPS, a = Math.PI * x * cut; t[i] = cut * (i ? Math.sin(a) / a : 1) * (bessel(9 * Math.sqrt(Math.max(0, 1 - (x / n) ** 2))) / top); }
  return [t, n];
}
/** Reads a sound at another pace: `ratio` is new samples for each old one. Everything too high for the new rate is filtered out first. */
export async function resample(chs, ratio, { signal, progress } = {}) {
  if (Math.abs(ratio - 1) < 1e-9) return chs;
  const cut = Math.min(1, ratio) * 0.955, [t, half] = sincTable(cut), n = chs[0].length, m = Math.max(1, Math.round(n * ratio)), out = chs.map(() => new Float32Array(m));
  for (let k = 0; k < chs.length; k++) {
    const x = chs[k], y = out[k];
    for (let i = 0; i < m; i++) {
      const p = i / ratio, a = Math.max(0, Math.ceil(p - half)), b = Math.min(n - 1, Math.floor(p + half));
      let s = 0;
      for (let j = a; j <= b; j++) { const d = Math.abs(p - j) * STEPS, q = d | 0; s += x[j] * (t[q] + (t[q + 1] - t[q]) * (d - q)); }
      y[i] = s;
      if ((i & 4095) === 0) { await rest(signal); progress?.((k + i / m) / chs.length); }
    }
  }
  return out;
}

/** Longer or shorter with the pitch kept (WSOLA): pieces of 60 ms are laid over each other where their waves fit best. */
export async function stretch(chs, rate, tempo, { signal, progress } = {}) {
  if (Math.abs(tempo - 1) < 1e-9) return chs;
  const n = chs[0].length, m = Math.max(1, Math.round(n / tempo)), hop = Math.max(16, Math.round(rate * 0.03)), len = hop * 2, reach = Math.round(rate * 0.0125);
  // the search listens to all channels together, so that left and right stay in step
  const one = chs.length === 1 ? chs[0] : Float32Array.from({ length: n }, (_, i) => chs.reduce((s, c) => s + c[i], 0));
  const win = Float32Array.from({ length: len }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / len)), out = chs.map(() => new Float32Array(m + len)), sum = new Float32Array(m + len);
  const at = (i) => (i >= 0 && i < n ? one[i] : 0), like = (a, b, step) => { let s = 0, e = 1e-9; for (let i = 0; i < hop; i += step) { const v = at(a + i); s += v * at(b + i); e += v * v; } return s / Math.sqrt(e); };
  let before = -hop;
  for (let k = -1; k * hop < m; k++) {
    const want = Math.round(k * hop * tempo), next = before + hop;
    let best = want;
    if (k >= 0) {
      let top = -Infinity;
      for (let d = -reach; d <= reach; d += 6) { const v = like(want + d, next, 5); if (v > top) { top = v; best = want + d; } }
      const rough = best;
      for (let d = -5; d <= 5; d++) { const v = like(rough + d, next, 1); if (v > top || d === -5) { top = v; best = rough + d; } }
    }
    for (let c = 0; c < chs.length; c++) { const x = chs[c], y = out[c]; for (let i = Math.max(0, -best, -k * hop); i < len && best + i < n && k * hop + i < m; i++) y[k * hop + i] += x[best + i] * win[i]; }
    for (let i = Math.max(0, -best, -k * hop); i < len && best + i < n && k * hop + i < m; i++) sum[k * hop + i] += win[i];
    before = best;
    if ((k & 7) === 0) { await rest(signal); progress?.(Math.max(0, (k * hop) / m)); }
  }
  return out.map((y) => { const o = y.slice(0, m); for (let i = 0; i < m; i++) if (sum[i] > 1e-3 && sum[i] < 0.999) o[i] /= sum[i]; return o; });
}

/** tempo 2 is twice as fast; semitones 12 is one octave up. Both at once are fine. */
export async function speedAndPitch(chs, rate, tempo, semitones, { signal, progress } = {}) {
  const r = 2 ** (semitones / 12), both = semitones !== 0;
  const long = await stretch(chs, rate, tempo / r, { signal, progress: (p) => progress?.(both ? p * 0.6 : p) });
  return both ? resample(long, 1 / r, { signal, progress: (p) => progress?.(0.6 + p * 0.4) }) : long;
}
