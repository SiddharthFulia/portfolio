// Sound as plain numbers: a list of channels, each a Float32Array from -1 to 1.
// Nothing here needs a browser, so all of it is tested in node.

export const db = (k) => 10 ** (k / 20);
export const toDb = (x) => (x > 0 ? 20 * Math.log10(x) : -Infinity);
export const peakOf = (chs) => { let m = 0; for (const c of chs) for (let i = 0; i < c.length; i++) { const v = c[i] < 0 ? -c[i] : c[i]; if (v > m) m = v; } return m; };
export const map = (chs, f) => chs.map((c) => { const o = new Float32Array(c.length); for (let i = 0; i < c.length; i++) o[i] = f(c[i], i, c.length); return o; });
export const gain = (chs, k) => map(chs, (v) => v * k);
export const reverse = (chs) => chs.map((c) => Float32Array.from(c).reverse());
export const slice = (chs, a, b) => chs.map((c) => c.slice(a, b));

export function join(...parts) {
  const n = Math.max(...parts.map((p) => p.length));
  return Array.from({ length: n }, (_, k) => {
    const out = new Float32Array(parts.reduce((s, p) => s + p[0].length, 0));
    let at = 0;
    for (const p of parts) { out.set(p[k] ?? p[0], at); at += p[0].length; }
    return out;
  });
}
/** Joins with the end of one part fading into the start of the next, `over` samples long. The loudness stays even. */
export function blend(a, b, over) {
  const n = Math.min(over, a[0].length, b[0].length);
  if (!n) return join(a, b);
  const A = a[0].length, mixed = Array.from({ length: Math.max(a.length, b.length) }, (_, k) => { const x = a[k] ?? a[0], y = b[k] ?? b[0], o = new Float32Array(n); for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * (Math.PI / 2); o[i] = x[A - n + i] * Math.cos(t) + y[i] * Math.sin(t); } return o; });
  return join(slice(a, 0, A - n), mixed, slice(b, n));
}
/** Fades from sample a to b: up or down. The curve is soft at both ends. */
export function fade(chs, a, b, up) {
  const n = Math.max(1, b - a);
  return map(chs, (v, i) => { if (i < a) return up ? 0 : v; if (i >= b) return up ? v : 0; const t = (i - a + 0.5) / n; return v * Math.sin(((up ? t : 1 - t) * Math.PI) / 2) ** 2; });
}
/** Fades only the samples a to b and leaves the rest as it is. */
export function fadePart(chs, a, b, up) {
  const n = Math.max(1, b - a);
  return map(chs, (v, i) => { if (i < a || i >= b) return v; const t = (i - a + 0.5) / n; return v * Math.sin(((up ? t : 1 - t) * Math.PI) / 2) ** 2; });
}
/** One channel, two, or only one side of them. */
export function channels(chs, how) {
  if (how === "keep") return chs;
  if (how === "left") return [chs[0]];
  if (how === "right") return [chs[1] ?? chs[0]];
  if (how === "stereo") return [chs[0], chs[1] ?? chs[0].slice()];
  if (how === "swap") return chs.length > 1 ? [chs[1], chs[0]] : chs;
  if (chs.length === 1) return chs;
  return [map([chs[0]], (_, i) => chs.reduce((s, c) => s + c[i], 0) / chs.length)[0]];
}

/** Lowest and highest value in each of n columns, as [min0, max0, min1, …]; the loudest channel counts. */
export function peaks(chs, a, b, n) {
  const out = new Float32Array(n * 2), step = (b - a) / n;
  for (let i = 0; i < n; i++) {
    const s = Math.floor(a + i * step), e = Math.max(s + 1, Math.floor(a + (i + 1) * step));
    let lo = 1, hi = -1;
    for (const c of chs) for (let k = Math.max(0, s); k < e && k < c.length; k++) { const v = c[k]; if (v < lo) lo = v; if (v > hi) hi = v; }
    out[i * 2] = Math.min(lo, hi); out[i * 2 + 1] = Math.max(lo, hi);
    if (lo > hi) out[i * 2] = out[i * 2 + 1] = 0;
  }
  return out;
}

/** Quiet places: [[from, to], …] in samples, where it stays below `level` (0 to 1) for at least `least` samples. */
export function quietParts(chs, rate, level, least) {
  const step = Math.max(1, Math.round(rate / 100)), n = chs[0].length, out = [];
  let from = -1;
  for (let i = 0; i < n; i += step) {
    let loud = 0;
    for (const c of chs) { let s = 0; const e = Math.min(n, i + step); for (let k = i; k < e; k++) s += c[k] * c[k]; loud = Math.max(loud, Math.sqrt(s / (e - i))); }
    if (loud < level) { if (from < 0) from = i; } else if (from >= 0) { if (i - from >= least) out.push([from, i]); from = -1; }
  }
  if (from >= 0 && n - from >= least) out.push([from, n]);
  return out;
}

// ── WAV ───────────────────────────────────────────────────────
/** A WAV file: 16 or 24 bit whole numbers, or 32 bit with a point. */
export function wavOf(chs, rate, bits = 16) {
  const n = chs[0].length, c = chs.length, size = bits / 8, data = n * c * size, b = new DataView(new ArrayBuffer(44 + data + (data % 2)));
  const word = (at, s) => { for (let i = 0; i < s.length; i++) b.setUint8(at + i, s.charCodeAt(i)); };
  word(0, "RIFF"); b.setUint32(4, 36 + data + (data % 2), true); word(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, bits === 32 ? 3 : 1, true); b.setUint16(22, c, true); b.setUint32(24, rate, true); b.setUint32(28, rate * c * size, true); b.setUint16(32, c * size, true); b.setUint16(34, bits, true); word(36, "data"); b.setUint32(40, data, true);
  let at = 44;
  const top = 2 ** (bits - 1);
  for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) {
    const v = chs[k][i];
    if (bits === 32) b.setFloat32(at, v, true);
    else { const s = Math.max(-top, Math.min(top - 1, Math.round(v * top))); if (bits === 16) b.setInt16(at, s, true); else { b.setUint8(at, s & 255); b.setInt16(at + 1, s >> 8, true); } }
    at += size;
  }
  return new Uint8Array(b.buffer);
}
/** The number of samples a second a file was made with. null when it can't be seen. */
export function rateOf(u8) {
  const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), text = (a, n) => String.fromCharCode(...u8.subarray(a, a + n)), good = (r) => (r >= 3000 && r <= 384000 ? r : null);
  if (u8.length < 64) return null;
  if (text(0, 4) === "RIFF" && text(8, 4) === "WAVE") { for (let at = 12; at + 16 < u8.length;) { if (text(at, 4) === "fmt ") return good(v.getUint32(at + 12, true)); at += 8 + v.getUint32(at + 4, true) + (v.getUint32(at + 4, true) % 2); } return null; }
  if (text(0, 4) === "fLaC") return good((u8[18] << 12) | (u8[19] << 4) | (u8[20] >> 4));
  if (text(0, 4) === "OggS") return text(28, 8) === "OpusHead" ? 48000 : u8[28] === 1 && text(29, 6) === "vorbis" ? good(v.getUint32(40, true)) : null;
  if (text(4, 4) === "ftyp") { // the sound box of an MP4: its table is at the start or at the end
    const look = (a, b) => { for (let i = a; i < b - 32; i++) if (u8[i] === 0x6d && u8[i + 1] === 0x70 && u8[i + 2] === 0x34 && u8[i + 3] === 0x61) { const r = good(v.getUint16(i + 28)); if (r) return r; } return null; }, m = 2 ** 21;
    return look(0, Math.min(u8.length, m)) ?? look(Math.max(0, u8.length - m), u8.length);
  }
  let at = 0;
  if (text(0, 3) === "ID3") at = 10 + ((u8[6] & 127) << 21 | (u8[7] & 127) << 14 | (u8[8] & 127) << 7 | (u8[9] & 127));
  for (const end = Math.min(u8.length - 4, at + 8192); at < end; at++) if (u8[at] === 255 && (u8[at + 1] & 0xe6) === 0xe2 && (u8[at + 2] >> 4) % 15 && ((u8[at + 2] >> 2) & 3) < 3) return [44100, 48000, 32000][(u8[at + 2] >> 2) & 3] / { 3: 1, 2: 2, 0: 4 }[(u8[at + 1] >> 3) & 3] || null;
  return null;
}
