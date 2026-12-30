// The steps of the sound editor. Every step is plain data, so that a piece of
// work can be opened again: { do: "cut", a, b } with a and b in seconds.
import { db, fadePart, gain, join, map, peakOf, reverse, slice, wavOf } from "./wave.js";

export const STEPS = { cut: "Cut out", keep: "Kept only the part", quiet: "Silence", in: "Faded in", out: "Faded out", gain: "Volume", full: "As loud as it goes", back: "Reversed", twice: "Repeated", mono: "Made mono" };
/** One step done to a sound. It gives back a new one and leaves the old one as it is. */
export function doStep({ rate, chs }, s) {
  const n = chs[0].length, a = Math.max(0, Math.min(n, Math.round((s.a ?? 0) * rate))), b = Math.max(a, Math.min(n, Math.round((s.b ?? n / rate) * rate))), soft = Math.min(Math.round(rate * 0.003), (b - a) >> 1);
  const swap = (f) => join(slice(chs, 0, a), f(slice(chs, a, b)), slice(chs, b));
  const out = {
    cut: () => (b - a >= n ? chs : join(slice(chs, 0, a), slice(chs, b))), keep: () => (b > a ? slice(chs, a, b) : chs),
    // a very short fade at both ends, so that there is no click
    quiet: () => map(chs, (v, i) => (i < a - soft || i >= b + soft ? v : i >= a && i < b ? 0 : v * (i < a ? (a - i) / soft : (i - b + 1) / soft))),
    in: () => fadePart(chs, a, b, true), out: () => fadePart(chs, a, b, false), gain: () => swap((p) => gain(p, db(s.db))), full: () => { const p = peakOf(chs); return p > 1e-6 ? gain(chs, db(-0.3) / p) : chs; },
    back: () => swap(reverse), twice: () => join(slice(chs, 0, b), slice(chs, a, b), slice(chs, b)), mono: () => (chs.length < 2 ? chs : [map([chs[0]], (_, i) => (chs[0][i] + chs[1][i]) / 2)[0]]),
  }[s.do];
  return { rate, chs: out ? out() : chs };
}

/** Lowest and highest value of every 256 samples, for drawing long sounds quickly. */
export const BLOCK = 256;
export function pyramid(chs) {
  return chs.map((c) => { const n = Math.ceil(c.length / BLOCK), out = new Float32Array(n * 2); for (let i = 0; i < n; i++) { let lo = 1, hi = -1; for (let k = i * BLOCK, e = Math.min(c.length, k + BLOCK); k < e; k++) { const v = c[k]; if (v < lo) lo = v; if (v > hi) hi = v; } out[i * 2] = lo; out[i * 2 + 1] = hi; } return out; });
}
/** Lowest and highest value of n columns between the samples a and b of one channel. */
export function columns(c, pyr, a, b, n) {
  const out = new Float32Array(n * 2), step = (b - a) / n, far = step > BLOCK * 2;
  for (let i = 0; i < n; i++) {
    let lo = 1, hi = -1;
    if (far) for (let k = Math.max(0, Math.floor((a + i * step) / BLOCK)), e = Math.min(pyr.length / 2, Math.ceil((a + (i + 1) * step) / BLOCK)); k < e; k++) { if (pyr[k * 2] < lo) lo = pyr[k * 2]; if (pyr[k * 2 + 1] > hi) hi = pyr[k * 2 + 1]; }
    else { const s = Math.floor(a + i * step); for (let k = Math.max(0, s), e = Math.min(c.length, Math.max(s + 1, Math.floor(a + (i + 1) * step) + 1)); k < e; k++) { const v = c[k]; if (v < lo) lo = v; if (v > hi) hi = v; } }
    if (lo <= hi) { out[i * 2] = lo; out[i * 2 + 1] = hi; }
  }
  return out;
}

/** The same as a file, for the tools that open one. */
export const sampleFile = () => { const s = sampleSound(); return new File([wavOf(s.chs, s.rate)], "example.wav", { type: "audio/wav" }); };

/** Seven seconds of a small tune with two pauses, to try things out. */
export function sampleSound(rate = 44100) {
  const n = rate * 7, l = new Float32Array(n), r = new Float32Array(n);
  const notes = [[0.2, 60], [0.55, 64], [0.9, 67], [1.25, 72], [2.9, 69], [3.25, 65], [3.6, 60], [3.95, 65], [4.3, 67], [5.6, 72], [5.6, 64], [5.6, 67]];
  notes.forEach(([t, m], i) => { const f = 440 * 2 ** ((m - 69) / 12), side = 0.35 + 0.3 * ((i % 3) / 2); for (let k = 0, s = Math.round(t * rate); k < rate * 1.3 && s + k < n; k++) { const x = k / rate, v = 0.32 * Math.exp(-x * 4) * Math.min(1, x * 300) * (Math.sin(2 * Math.PI * f * x) + 0.4 * Math.sin(4 * Math.PI * f * x) * Math.exp(-x * 5) + 0.15 * Math.sin(6 * Math.PI * f * x) * Math.exp(-x * 9)); l[s + k] += v * (1 - side); r[s + k] += v * side; } });
  return { rate, chs: [l, r] };
}
