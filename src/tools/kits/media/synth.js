// Sounds made out of numbers: noise, weather, drums, effects and a piano.
// Everything gives back a Float32Array for one ear.
/** Random numbers from -1 to 1 that are the same every time. */
export function dice(seed = 1) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1; };
}
const TAU = 2 * Math.PI;
const make = (n, f) => { const out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = f(i); return out; };
/** Brings a sound to a loudness (root mean square), without going over the top. */
function level(x, want) { let s = 0, top = 0; for (const v of x) { s += v * v; top = Math.max(top, Math.abs(v)); } const k = Math.min(want / Math.sqrt(s / x.length || 1), 0.97 / (top || 1)); for (let i = 0; i < x.length; i++) x[i] *= k; return x; }
/** The end is laid over the start, so that it can run round and round. */
export function ring(x, over) { const n = x.length - over; return make(n, (i) => (i < over ? x[i] * Math.sin((Math.PI / 2) * (i / over)) + x[n + i] * Math.cos((Math.PI / 2) * (i / over)) : x[i])); }
/** A filter with two poles (the well known cookbook of Robert Bristow-Johnson). hz may change with i. */
function biquad(kind, rate, hz, q = 0.707) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, c = null, last = 0;
  const set = (f) => { const w = (TAU * Math.min(f, rate * 0.45)) / rate, cs = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al, b = { low: [(1 - cs) / 2, 1 - cs, (1 - cs) / 2], high: [(1 + cs) / 2, -(1 + cs), (1 + cs) / 2], band: [al, 0, -al] }[kind]; c = [b[0] / a0, b[1] / a0, b[2] / a0, (-2 * cs) / a0, (1 - al) / a0]; };
  return (x, i = 0) => { const f = typeof hz === "function" ? hz(i) : hz; if (!c || Math.abs(f - last) > last * 0.002) { set(f); last = f; } const y = c[0] * x + c[1] * x1 + c[2] * x2 - c[3] * y1 - c[4] * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}
/** Slow waves without a beat that can be heard, from 0 to 1. */
const drift = (rate, seconds, seed) => { const r = dice(seed), p = [r() * 3, r() * 3, r() * 3]; return (i) => { const t = (TAU * i) / rate / seconds; return 0.5 + (Math.sin(t + p[0]) * 0.5 + Math.sin(t * 1.62 + p[1]) * 0.3 + Math.sin(t * 2.73 + p[2]) * 0.2) / 2; }; };

const plain = {
  white: (n, _, r) => make(n, r),
  // Paul Kellet's filter: 3 dB less with every octave, right to a twentieth of a dB
  pink: (n, _, r) => { const b = new Float64Array(7); return make(n, () => { const w = r(); b[0] = 0.99886 * b[0] + w * 0.0555179; b[1] = 0.99332 * b[1] + w * 0.0750759; b[2] = 0.969 * b[2] + w * 0.153852; b[3] = 0.8665 * b[3] + w * 0.3104856; b[4] = 0.55 * b[4] + w * 0.5329522; b[5] = -0.7616 * b[5] - w * 0.016898; const v = b[0] + b[1] + b[2] + b[3] + b[4] + b[5] + b[6] + w * 0.5362; b[6] = w * 0.115926; return v; }); },
  brown: (n, rate, r) => { const k = Math.exp((-TAU * 12) / rate); let y = 0; return make(n, () => { y = y * k + r(); return y; }); },
};
export const NOISES = {
  white: { name: "White noise", about: "Every pitch at once, like an old television", seconds: 11 }, pink: { name: "Pink noise", about: "Softer, like a waterfall far away", seconds: 13 }, brown: { name: "Brown noise", about: "Deep, like the cabin of a plane", seconds: 17 },
  rain: { name: "Rain", about: "On leaves and a roof", seconds: 19 }, sea: { name: "Sea", about: "Waves that come and go", seconds: 36 }, wind: { name: "Wind", about: "Around a house", seconds: 31 }, fire: { name: "Fire", about: "Logs that crackle", seconds: 23 }, crickets: { name: "Crickets", about: "A field in a warm night", seconds: 14 },
};
/** A noise that can be repeated without a gap. */
export function noise(kind, rate = 44100, seconds = NOISES[kind].seconds, seed = 7) {
  const over = Math.round(rate * Math.min(1.5, seconds / 4)), n = Math.round(rate * seconds) + over, r = dice(seed);
  let x;
  if (plain[kind]) x = plain[kind](n, rate, r);
  if (kind === "rain") {
    const lo = biquad("low", rate, 7000), hi = biquad("high", rate, 500), p = plain.pink(n, rate, r), gust = drift(rate, 9, seed);
    x = make(n, (i) => lo(hi(p[i] * 0.75 + r() * 0.12), i) * (0.75 + 0.35 * gust(i)));
    for (let k = 0; k < seconds * 26; k++) { const at = Math.floor(((r() + 1) / 2) * n), f = 1500 + 2200 * (r() + 1), a = 0.12 * ((r() + 1) / 2) ** 3 + 0.01; for (let i = 0; i < rate * 0.012 && at + i < n; i++) x[at + i] += a * Math.exp((-i / rate) * 420) * Math.sin((TAU * f * i) / rate); }
  }
  if (kind === "sea") { // two rows of waves; each rises quickly and runs out slowly
    const p = plain.pink(n, rate, r), b = plain.brown(n, rate, r), wave = (t, long, off) => { const s = ((t / long + off) % 1 + 1) % 1; return s < 0.3 ? Math.sin((Math.PI / 2) * (s / 0.3)) ** 2 : Math.cos((Math.PI / 2) * ((s - 0.3) / 0.7)) ** 2; }, up = (i) => Math.max(wave(i / rate, 9, 0.1), 0.7 * wave(i / rate, 12, 0.55)), lo = biquad("low", rate, (i) => 500 + 4500 * up(i) ** 1.5);
    x = make(n, (i) => lo(p[i], i) * (0.12 + 0.9 * up(i)) + b[i] * 0.006 * (0.5 + up(i)));
  }
  if (kind === "wind") { const p = plain.pink(n, rate, r), g = drift(rate, 13, seed), h = drift(rate, 7, seed + 1), a = biquad("band", rate, (i) => 260 + 520 * g(i), 3.2), b = biquad("band", rate, (i) => 700 + 700 * h(i), 6), lo = biquad("low", rate, 320); x = make(n, (i) => (a(p[i], i) * 1.5 + b(p[i], i) * 0.5 * h(i) + lo(p[i], i) * 0.35) * (0.25 + 0.95 * g(i) ** 1.4)); }
  if (kind === "fire") {
    const b = plain.brown(n, rate, r), hi = biquad("high", rate, 60), g = drift(rate, 3.1, seed);
    x = make(n, (i) => hi(b[i], i) * 0.022 * (0.6 + 0.6 * g(i)) + r() * 0.006);
    for (let t = 0; t < seconds; t += 0.02 + 0.22 * ((r() + 1) / 2) ** 2) { const at = Math.floor(t * rate), big = ((r() + 1) / 2) ** 5, long = rate * (0.002 + 0.02 * big), f = biquad("band", rate, 900 + 2600 * ((r() + 1) / 2), 1.6); for (let i = 0; i < long * 5 && at + i < n; i++) x[at + i] += f(r(), i) * (0.12 + 1.2 * big) * Math.exp(-i / long); }
  }
  if (kind === "crickets") { // three of them, each with its own pitch and pace
    const p = plain.pink(n, rate, r); x = make(n, (i) => p[i] * 0.012);
    for (const [f, pace, k, off] of [[4300, 0.72, 0.3, 0], [4850, 0.93, 0.18, 0.4], [3900, 1.24, 0.12, 0.2]]) for (let t = off; t < seconds + 1; t += pace * (1 + r() * 0.06)) for (let c = 0; c < 4; c++) { const at = Math.floor((t + c * 0.042) * rate), long = Math.floor(rate * 0.028); for (let i = 0; i < long && at + i < n; i++) x[at + i] += k * Math.sin(Math.PI * (i / long)) ** 2 * Math.sin((TAU * f * i) / rate); }
  }
  return level(ring(x, over), kind === "crickets" ? 0.05 : 0.12);
}

// ── Drums and effects ─────────────────────────────────────────
const env = (i, rate, k) => Math.exp((-i / rate) * k);
const swept = (rate, from, to, k) => { let p = 0; return (i) => { p += (to + (from - to) * env(i, rate, k)) / rate; return Math.sin(TAU * p); }; };
const HITS = {
  kick: [0.5, (rate) => { const s = swept(rate, 170, 47, 32), r = dice(3); return (i) => s(i) * env(i, rate, 7.5) * 0.95 + r() * env(i, rate, 400) * 0.18; }],
  snare: [0.32, (rate) => { const s = swept(rate, 260, 180, 40), r = dice(5), h = biquad("high", rate, 1400); return (i) => s(i) * env(i, rate, 22) * 0.42 + h(r(), i) * env(i, rate, 15) * 0.6; }],
  clap: [0.32, (rate) => { const r = dice(9), b = biquad("band", rate, 1300, 1.1); return (i) => { const t = i / rate, e = t < 0.034 ? env((t % 0.0115) * rate, rate, 230) : env(i - 0.034 * rate, rate, 19); return b(r(), i) * e * 1.7; }; }],
  hat: [0.09, (rate) => { const r = dice(11), h = biquad("high", rate, 7500); return (i) => h(r(), i) * env(i, rate, 62) * 0.6; }],
  open: [0.45, (rate) => { const r = dice(12), h = biquad("high", rate, 7000); return (i) => h(r(), i) * env(i, rate, 9) * 0.5; }],
  tom: [0.45, (rate) => { const s = swept(rate, 190, 105, 16); return (i) => s(i) * env(i, rate, 8) * 0.8; }],
  bell: [0.35, (rate) => { const b = biquad("band", rate, 850, 0.9), sq = (f, i) => (((f * i) / rate) % 1 < 0.5 ? 1 : -1); return (i) => b(sq(562, i) + sq(845, i), i) * env(i, rate, 13) * 0.42; }],
  shaker: [0.12, (rate) => { const r = dice(21), b = biquad("band", rate, 6200, 1.2); return (i) => b(r(), i) * Math.min(1, i / (rate * 0.022)) * env(Math.max(0, i - rate * 0.022), rate, 40) * 0.9; }],
};
export const DRUMS = { kick: "Kick", snare: "Snare", clap: "Clap", hat: "Hi-hat", open: "Open hat", tom: "Tom", bell: "Cowbell", shaker: "Shaker" };
const kept = new Map();
export function drum(kind, rate = 44100) {
  const key = `${kind}${rate}`;
  if (!kept.has(key)) { const [s, f] = HITS[kind], n = Math.round(s * rate), g = f(rate), end = Math.round(rate * 0.005); kept.set(key, make(n, (i) => g(i) * Math.min(1, (n - i) / end))); }
  return kept.get(key);
}
/** Every time a pattern hits: [{ at, drum, loud }] in seconds. Steps are sixteenths; swing moves every second one back. */
export function hitsOf({ bpm, swing = 0, rows }, bars = 1) {
  const step = 60 / bpm / 4, out = [];
  for (const [kind, line] of Object.entries(rows)) for (let k = 0; k < 16 * bars; k++) { const c = line[k % 16]; if (c === "x" || c === "X") out.push({ at: (k + (k % 2 ? swing / 100 : 0)) * step, drum: kind, loud: c === "X" ? 1 : 0.62 }); }
  return out.sort((a, b) => a.at - b.at);
}
/** A pattern as sound. What still rings at the end goes over the start, so it loops cleanly. */
export function beat(pattern, bars = 1, rate = 44100, volumes = {}) {
  const n = Math.round((60 / pattern.bpm) * 4 * bars * rate), out = new Float32Array(n);
  for (const h of hitsOf(pattern, bars)) { const d = drum(h.drum, rate), at = Math.round(h.at * rate), k = h.loud * (volumes[h.drum] ?? 1) * 0.8; for (let i = 0; i < d.length; i++) out[(at + i) % n] += d[i] * k; }
  let top = 0; for (const v of out) top = Math.max(top, Math.abs(v));
  if (top > 0.97) for (let i = 0; i < n; i++) out[i] *= 0.97 / top;
  return out;
}

/** One key of a piano. The strings of a real one are stiff, so the overtones sit a little higher than whole multiples. */
export function pianoNote(midi, rate = 44100) {
  const f = 440 * 2 ** ((midi - 69) / 12), stiff = 0.00018 * 2 ** ((midi - 48) / 9), slow = 0.45 * 2 ** ((midi - 60) / 17), n = Math.round(rate * Math.min(5.5, 4.2 / slow)), out = new Float32Array(n), r = dice(midi);
  for (let k = 1; k <= 18; k++) {
    const fk = k * f * Math.sqrt((1 + stiff * k * k) / (1 + stiff));
    if (fk > rate * 0.42 || fk > 12000) break;
    const a = (Math.abs(Math.sin((Math.PI * k) / 7.8)) + 0.05) / k ** (1.05 + Math.max(0, midi - 60) / 55), fast = slow * (1 + 0.32 * (k - 1)), p = r() * 3;
    for (const off of [0.99975, 1.0003]) { const w = (TAU * fk * off) / rate, c = 2 * Math.cos(w); let y1 = Math.sin(p - w), y2 = Math.sin(p - 2 * w), e = 1, e2 = 1; const d = Math.exp((-fast * 2.6) / rate), d2 = Math.exp((-fast * 0.75) / rate); for (let i = 0; i < n; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; out[i] += y * a * (0.7 * e + 0.3 * e2); e *= d; e2 *= d2; } }
  }
  const low = biquad("low", rate, 500);
  for (let i = 0; i < rate * 0.03; i++) out[i] += low(r(), i) * env(i, rate, 140) * 0.9; // the hammer
  const rise = rate * 0.002, end = rate * 0.05;
  for (let i = 0; i < n; i++) out[i] *= Math.min(1, i / rise, (n - i) / end);
  return level(out, 0.05 + 0.02 * (midi < 60));
}

/** Short effects for the sound board. */
const tone = (f, k = 5) => (i, rate) => Math.sin((TAU * f * i) / rate) * env(i, rate, k);
const horn = (rate, hz, t0, t1) => (i) => { const t = i / rate; if (t < t0 || t > t1) return 0; const f = typeof hz === "function" ? hz(t - t0) : hz; let s = 0; for (let k = 1; k <= 9; k++) s += Math.sin(TAU * f * k * (t - t0)) / k ** 1.15; return s * Math.min(1, (t - t0) / 0.025, (t1 - t) / 0.06) * 0.26; };
const EFFECTS = {
  ding: [1.8, (rate) => (i) => 0.5 * tone(1318.5, 3)(i, rate) + 0.25 * tone(2637, 5)(i, rate) + 0.12 * tone(3955, 8)(i, rate)],
  tada: [1.7, (rate) => { const v = [[392, 0, 0.14], [523.25, 0.16, 1.7], [659.25, 0.16, 1.7], [783.99, 0.16, 1.7], [392, 0.16, 1.7]].map(([f, a, b]) => horn(rate, f, a, b)); return (i) => v.reduce((s, f) => s + f(i), 0) * 0.55; }],
  buzzer: [0.9, (rate) => (i) => ((((116 * i) / rate) % 1 < 0.5 ? 1 : -1) + (((123 * i) / rate) % 1 < 0.5 ? 1 : -1)) * 0.16 * Math.min(1, (0.9 * rate - i) / (0.02 * rate), i / (0.005 * rate))],
  roll: [2.6, (rate) => { const s = drum("snare", rate), at = []; for (let t = 0; t < 2.05; t += 0.043) at.push([t, 0.18 + 0.5 * (t / 2.05) ** 2]); at.push([2.12, 1]); return (i) => { let v = 0; for (const [t, k] of at) { const j = i - Math.round(t * rate); if (j >= 0 && j < s.length) v += s[j] * k; } return v; }; }],
  joke: [1.5, (rate) => { const hits = [["tom", 0], ["tom", 0.16], ["snare", 0.42], ["kick", 0.42], ["open", 0.42]]; const l = hits.map(([d, t]) => [drum(d, rate), Math.round(t * rate)]); return (i) => l.reduce((v, [d, at]) => v + (d[i - at] ?? 0), 0) * 0.8; }],
  sad: [2.9, (rate) => { const v = [[233.1, 0, 0.45], [220, 0.5, 0.95], [207.7, 1, 1.45]].map(([f, a, b]) => horn(rate, f, a, b)); let p = 0; return (i) => { const t = i / rate - 1.5; let s = 0; if (t > 0) { p += (196 - 6 * t + 5 * Math.sin(TAU * 5.5 * t)) / rate; for (let k = 1; k <= 9; k++) s += Math.sin(TAU * k * p) / k ** 1.15; s *= 0.26 * Math.min(1, t / 0.03, (1.4 - t) / 0.4); } return v.reduce((x, f) => x + f(i), s) * 1.4; }; }],
  whoosh: [0.8, (rate) => { const r = dice(4), b = biquad("band", rate, (i) => 300 + 3200 * Math.sin((Math.PI * i) / (0.8 * rate)) ** 2, 1.4); return (i) => b(r(), i) * Math.sin((Math.PI * i) / (0.8 * rate)) ** 2 * 1.3; }],
  pop: [0.14, (rate) => { const s = swept(rate, 280, 950, -14); return (i) => s(i) * env(i, rate, 34) * 0.8; }],
  laser: [0.45, (rate) => { const s = swept(rate, 2600, 180, 11); return (i) => s(i) * env(i, rate, 6) * 0.55; }],
};
export const EFFECT_NAMES = { ding: "Ding", tada: "Ta-da", buzzer: "Wrong", roll: "Drum roll", joke: "Joke", sad: "Sad horn", whoosh: "Whoosh", pop: "Pop", laser: "Laser" };
export function effect(kind, rate = 44100) {
  const key = `e${kind}${rate}`;
  if (!kept.has(key)) { const [s, f] = EFFECTS[kind], n = Math.round(s * rate), g = f(rate), end = rate * 0.02, x = make(n, (i) => g(i) * Math.min(1, (n - i) / end)); let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); if (top > 0.9) for (let i = 0; i < n; i++) x[i] *= 0.9 / top; kept.set(key, x); }
  return kept.get(key);
}
