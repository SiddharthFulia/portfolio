// Listening to a sound with numbers: frequencies, loudness, the note it has.

/** In place: re and im become the spectrum. Their length is a power of two. */
export function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len, wr = Math.cos(a), wi = Math.sin(a), h = len >> 1;
    for (let i = 0; i < n; i += len) for (let k = 0, cr = 1, ci = 0; k < h; k++) {
      const p = i + k, q = p + h, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr;
      re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
      const c = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = c;
    }
  }
}
export const hann = (n) => Float32Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
/** How strong each frequency is around sample `at`, as numbers from 0 to 1 for a full sine. */
export function spectrumAt(x, at, win, out = new Float32Array(win.length / 2)) {
  const n = win.length, re = new Float64Array(n), im = new Float64Array(n), from = Math.round(at - n / 2);
  for (let i = 0; i < n; i++) { const k = from + i; re[i] = k >= 0 && k < x.length ? x[k] * win[i] : 0; }
  fft(re, im);
  for (let i = 0; i < n / 2; i++) out[i] = (Math.hypot(re[i], im[i]) * 4) / n;
  return out;
}

/** Loudness in LUFS as ITU-R BS.1770-4 measures it: ears hear some pitches louder, and pauses don't count. */
export function loudness(chs, rate) {
  // two filters, worked out for this rate from the values the standard gives for 48 kHz
  const shelf = (() => { const f = 1681.974450955533, g = 3.999843853973347, q = 0.7071752369554196, k = Math.tan((Math.PI * f) / rate), vh = 10 ** (g / 20), vb = vh ** 0.4996667741545416, a0 = 1 + k / q + k * k; return [(vh + (vb * k) / q + k * k) / a0, (2 * (k * k - vh)) / a0, (vh - (vb * k) / q + k * k) / a0, (2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0]; })();
  const pass = (() => { const f = 38.13547087602444, q = 0.5003270373238773, k = Math.tan((Math.PI * f) / rate), a0 = 1 + k / q + k * k; return [1, -2, 1, (2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0]; })();
  const n = chs[0].length, step = Math.round(rate * 0.1), parts = Math.floor(n / step), power = new Float64Array(parts);
  for (const c of chs.slice(0, 2)) {
    const z = [0, 0, 0, 0];
    for (let p = 0, i = 0; p < parts; p++) {
      let s = 0;
      for (const e = (p + 1) * step; i < e; i++) {
        const x = c[i], y = shelf[0] * x + z[0]; z[0] = shelf[1] * x - shelf[3] * y + z[1]; z[1] = shelf[2] * x - shelf[4] * y;
        const w = pass[0] * y + z[2]; z[2] = pass[1] * y - pass[3] * w + z[3]; z[3] = pass[2] * y - pass[4] * w;
        s += w * w;
      }
      power[p] += s / step;
    }
  }
  const blocks = [];
  for (let p = 0; p + 4 <= parts; p++) blocks.push((power[p] + power[p + 1] + power[p + 2] + power[p + 3]) / 4);
  const lufs = (e) => -0.691 + 10 * Math.log10(e), mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  const loud = blocks.filter((e) => e > 0 && lufs(e) > -70);
  if (!loud.length) return -Infinity;
  const gate = lufs(mean(loud)) - 10;
  return lufs(mean(loud.filter((e) => lufs(e) > gate)));
}

/** The pitch of a voice or an instrument in Hz (YIN), with how sure it is from 0 to 1. null in silence. */
export function pitchOf(x, rate, { low = 27, high = 4500 } = {}) {
  const n = x.length, half = n >> 1, most = Math.min(half - 1, Math.ceil(rate / low)), least = Math.max(2, Math.floor(rate / high));
  let energy = 0;
  for (let i = 0; i < n; i++) energy += x[i] * x[i];
  if (Math.sqrt(energy / n) < 0.004) return null;
  const d = new Float32Array(most + 1);
  d[0] = 1;
  let sum = 0;
  for (let t = 1; t <= most; t++) { let s = 0; for (let i = 0; i < half; i++) { const v = x[i] - x[i + t]; s += v * v; } sum += s; d[t] = sum ? (s * t) / sum : 1; }
  let t = least;
  while (t < most && d[t] > 0.12) t += 1;
  if (t >= most) { t = least; for (let i = least; i < most; i++) if (d[i] < d[t]) t = i; if (d[t] > 0.35) return null; }
  while (t + 1 < most && d[t + 1] < d[t]) t += 1;
  const a = d[t - 1], b = d[t], c = d[t + 1] ?? b, off = a + c - 2 * b ? (a - c) / (2 * (a + c - 2 * b)) : 0;
  return { hz: rate / (t + off), sure: 1 - b };
}

export const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
/** 440 -> { name: "A", octave: 4, midi: 69, cents: 0 } */
export function noteOf(hz, a4 = 440) {
  const m = 69 + 12 * Math.log2(hz / a4), midi = Math.round(m);
  return { name: NOTES[((midi % 12) + 12) % 12], octave: Math.floor(midi / 12) - 1, midi, cents: (m - midi) * 100 };
}
export const hzOf = (midi, a4 = 440) => a4 * 2 ** ((midi - 69) / 12);
