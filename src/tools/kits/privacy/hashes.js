// Checksums that can be fed piece by piece, so that a file of any size fits.
// Web Crypto only takes a whole file at once and knows neither MD5, SHA-3 nor
// CRC32. These are the plain rules of RFC 1321 (MD5), FIPS 180-4 (SHA-1 and
// SHA-2), FIPS 202 (SHA-3) and the CRC32 of ZIP, checked against node and python.
// They are for comparing files. Everything that keeps a secret uses Web Crypto.

export const hex = (bytes) => { let s = ""; for (const b of bytes) s += (b < 16 ? "0" : "") + b.toString(16); return s; };

const CRC = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
class Crc32 {
  c = -1;
  update(b) { let c = this.c; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); this.c = c; return this; }
  digest() { const c = ~this.c; return Uint8Array.of(c >>> 24, c >>> 16, c >>> 8, c); }
}

/** Collects blocks and writes the length at the end, as MD5, SHA-1 and SHA-2 all do. */
class Blocks {
  constructor(size, little) { this.size = size; this.little = little; this.buf = new Uint8Array(size); this.view = new DataView(this.buf.buffer); this.at = 0; this.total = 0; }
  update(b) {
    this.total += b.length;
    let i = 0;
    if (this.at) { i = Math.min(this.size - this.at, b.length); this.buf.set(b.subarray(0, i), this.at); this.at += i; if (this.at < this.size) return this; this.block(this.view, 0); this.at = 0; }
    const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
    for (; i + this.size <= b.length; i += this.size) this.block(view, i);
    this.buf.set(b.subarray(i)); this.at = b.length - i;
    return this;
  }
  end() {
    const { buf, view, size, little, total } = this, room = size === 128 ? 16 : 8;
    buf[this.at++] = 0x80;
    if (this.at > size - room) { buf.fill(0, this.at); this.block(view, 0); this.at = 0; }
    buf.fill(0, this.at);
    const low = (total * 8) >>> 0, high = Math.floor(total / 0x20000000);
    view.setUint32(size - 8, little ? low : high, little); view.setUint32(size - 4, little ? high : low, little);
    this.block(view, 0);
  }
}

const S5 = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21], T5 = Int32Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32));
class Md5 extends Blocks {
  constructor() { super(64, true); this.h = Int32Array.of(0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476); this.w = new Int32Array(16); }
  block(v, o) {
    const { h, w } = this;
    for (let i = 0; i < 16; i++) w[i] = v.getInt32(o + i * 4, true);
    let [a, b, c, d] = h;
    for (let i = 0; i < 64; i++) {
      let f, g;
      if (i < 16) { f = (b & c) | (~b & d); g = i; } else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) & 15; } else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) & 15; } else { f = c ^ (b | ~d); g = (7 * i) & 15; }
      const x = (a + f + T5[i] + w[g]) | 0, s = S5[(i >> 4) * 4 + (i & 3)];
      a = d; d = c; c = b; b = (b + ((x << s) | (x >>> (32 - s)))) | 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d;
  }
  digest() { this.end(); const o = new Uint8Array(16), v = new DataView(o.buffer); this.h.forEach((x, i) => v.setInt32(i * 4, x, true)); return o; }
}

class Sha1 extends Blocks {
  constructor() { super(64, false); this.h = Int32Array.of(0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0); this.w = new Int32Array(80); }
  block(v, o) {
    const { h, w } = this;
    for (let i = 0; i < 16; i++) w[i] = v.getInt32(o + i * 4);
    for (let i = 16; i < 80; i++) { const x = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]; w[i] = (x << 1) | (x >>> 31); }
    let [a, b, c, d, e] = h;
    for (let i = 0; i < 80; i++) {
      const f = i < 20 ? ((b & c) | (~b & d)) + 0x5a827999 : i < 40 ? (b ^ c ^ d) + 0x6ed9eba1 : i < 60 ? ((b & c) | (b & d) | (c & d)) + 0x8f1bbcdc : (b ^ c ^ d) + 0xca62c1d6;
      const t = (((a << 5) | (a >>> 27)) + f + e + w[i]) | 0;
      e = d; d = c; c = (b << 30) | (b >>> 2); b = a; a = t;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e;
  }
  digest() { this.end(); const o = new Uint8Array(20), v = new DataView(o.buffer); this.h.forEach((x, i) => v.setInt32(i * 4, x)); return o; }
}

// The constants of SHA-2 are the first bits of the roots of the first primes.
const PRIMES = []; for (let n = 2; PRIMES.length < 80; n++) if (PRIMES.every((p) => n % p)) PRIMES.push(n);
/** The first 64 bits behind the point of the square or cube root, exactly. */
const rootBits = (p, k) => { const x = BigInt(p) << BigInt(64 * k); let r = BigInt(Math.floor(p ** (1 / k) * 2 ** 40)) << 24n; const root = (y) => (k === 2 ? y * y : y * y * y); let step = 1n << 30n; while (step) { while (root(r + step) <= x) r += step; while (root(r) > x) r -= step; step >>= 1n; } return r & 0xffffffffffffffffn; };
const K64 = PRIMES.map((p) => rootBits(p, 3)), KH = Int32Array.from(K64, (k) => Number(k >> 32n)), KL = Int32Array.from(K64, (k) => Number(k & 0xffffffffn));
const START = { 512: PRIMES.slice(0, 8).map((p) => rootBits(p, 2)), 384: PRIMES.slice(8, 16).map((p) => rootBits(p, 2)) };
const start32 = { 256: START[512].map((h) => Number(h >> 32n)), 224: START[384].map((h) => Number(h & 0xffffffffn)) };

class Sha256 extends Blocks {
  constructor(bits = 256) { super(64, false); this.bits = bits; this.h = Int32Array.from(start32[bits]); this.w = new Int32Array(64); }
  block(v, o) {
    const { h, w } = this;
    for (let i = 0; i < 16; i++) w[i] = v.getInt32(o + i * 4);
    for (let i = 16; i < 64; i++) { const x = w[i - 15], y = w[i - 2]; w[i] = (w[i - 16] + w[i - 7] + (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10))) | 0; }
    let a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], k = h[7];
    for (let i = 0; i < 64; i++) {
      const t = (k + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + KH[i] + w[i]) | 0;
      const u = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      k = g; g = f; f = e; e = (d + t) | 0; d = c; c = b; b = a; a = (t + u) | 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += k;
  }
  digest() { this.end(); const o = new Uint8Array(32), v = new DataView(o.buffer); this.h.forEach((x, i) => v.setInt32(i * 4, x)); return o.slice(0, this.bits / 8); }
}

class Sha512 extends Blocks {
  constructor(bits = 512) { super(128, false); this.bits = bits; this.hh = Int32Array.from(START[bits], (h) => Number(h >> 32n)); this.hl = Int32Array.from(START[bits], (h) => Number(h & 0xffffffffn)); this.wh = new Int32Array(80); this.wl = new Int32Array(80); }
  block(v, o) {
    const { hh, hl, wh, wl } = this;
    for (let i = 0; i < 16; i++) { wh[i] = v.getInt32(o + i * 8); wl[i] = v.getInt32(o + i * 8 + 4); }
    for (let i = 16; i < 80; i++) {
      const xh = wh[i - 15], xl = wl[i - 15], yh = wh[i - 2], yl = wl[i - 2];
      const ah = ((xh >>> 1) | (xl << 31)) ^ ((xh >>> 8) | (xl << 24)) ^ (xh >>> 7), al = ((xl >>> 1) | (xh << 31)) ^ ((xl >>> 8) | (xh << 24)) ^ ((xl >>> 7) | (xh << 25));
      const bh = ((yh >>> 19) | (yl << 13)) ^ ((yl >>> 29) | (yh << 3)) ^ (yh >>> 6), bl = ((yl >>> 19) | (yh << 13)) ^ ((yh >>> 29) | (yl << 3)) ^ ((yl >>> 6) | (yh << 26));
      const lo = (wl[i - 16] >>> 0) + (al >>> 0) + (wl[i - 7] >>> 0) + (bl >>> 0);
      wl[i] = lo; wh[i] = wh[i - 16] + ah + wh[i - 7] + bh + Math.floor(lo / 4294967296);
    }
    let [ah, bh, ch, dh, eh, fh, gh, kh] = hh, [al, bl, cl, dl, el, fl, gl, kl] = hl;
    for (let i = 0; i < 80; i++) {
      const sh = ((eh >>> 14) | (el << 18)) ^ ((eh >>> 18) | (el << 14)) ^ ((el >>> 9) | (eh << 23)), sl = ((el >>> 14) | (eh << 18)) ^ ((el >>> 18) | (eh << 14)) ^ ((eh >>> 9) | (el << 23));
      const lo = (kl >>> 0) + (sl >>> 0) + (((el & fl) ^ (~el & gl)) >>> 0) + (KL[i] >>> 0) + (wl[i] >>> 0), th = (kh + sh + ((eh & fh) ^ (~eh & gh)) + KH[i] + wh[i] + Math.floor(lo / 4294967296)) | 0, tl = lo | 0;
      const uh = ((ah >>> 28) | (al << 4)) ^ ((al >>> 2) | (ah << 30)) ^ ((al >>> 7) | (ah << 25)), ul = ((al >>> 28) | (ah << 4)) ^ ((ah >>> 2) | (al << 30)) ^ ((ah >>> 7) | (al << 25));
      const l2 = (ul >>> 0) + (((al & bl) ^ (al & cl) ^ (bl & cl)) >>> 0), vh = (uh + ((ah & bh) ^ (ah & ch) ^ (bh & ch)) + Math.floor(l2 / 4294967296)) | 0, vl = l2 | 0;
      kh = gh; kl = gl; gh = fh; gl = fl; fh = eh; fl = el;
      const l3 = (dl >>> 0) + (tl >>> 0); eh = (dh + th + Math.floor(l3 / 4294967296)) | 0; el = l3 | 0;
      dh = ch; dl = cl; ch = bh; cl = bl; bh = ah; bl = al;
      const l4 = (tl >>> 0) + (vl >>> 0); ah = (th + vh + Math.floor(l4 / 4294967296)) | 0; al = l4 | 0;
    }
    const H = [ah, bh, ch, dh, eh, fh, gh, kh], L = [al, bl, cl, dl, el, fl, gl, kl];
    for (let i = 0; i < 8; i++) { const lo = (hl[i] >>> 0) + (L[i] >>> 0); hl[i] = lo; hh[i] = hh[i] + H[i] + Math.floor(lo / 4294967296); }
  }
  digest() { this.end(); const o = new Uint8Array(64), v = new DataView(o.buffer); for (let i = 0; i < 8; i++) { v.setInt32(i * 8, this.hh[i]); v.setInt32(i * 8 + 4, this.hl[i]); } return o.slice(0, this.bits / 8); }
}

// SHA-3: 25 lanes of 64 bits, each as two halves
const RC = (() => { const out = []; let r = 1; for (let i = 0; i < 24; i++) { let c = 0n; for (let j = 0; j < 7; j++) { if (r & 1) c ^= 1n << BigInt((1 << j) - 1); r = r & 0x80 ? ((r << 1) ^ 0x171) : r << 1; } out.push(c); } return out; })();
const RCL = Int32Array.from(RC, (c) => Number(c & 0xffffffffn)), RCH = Int32Array.from(RC, (c) => Number(c >> 32n));
const [ROT, TO] = (() => { const rot = new Int32Array(25), to = new Int32Array(25); let x = 1, y = 0; for (let t = 0; t < 24; t++) { rot[x + 5 * y] = (((t + 1) * (t + 2)) / 2) % 64; [x, y] = [y, (2 * x + 3 * y) % 5]; } for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) to[a + 5 * b] = b + 5 * ((2 * a + 3 * b) % 5); return [rot, to]; })();
class Sha3 {
  constructor(bits) { this.out = bits / 8; this.rate = 200 - bits / 4; this.s = new Uint8Array(200); this.w = new Int32Array(this.s.buffer); this.at = 0; this.t = new Int32Array(50); this.c = new Int32Array(10); }
  update(b) { let { at } = this; const { s, rate } = this; for (let i = 0; i < b.length; i++) { s[at++] ^= b[i]; if (at === rate) { this.mix(); at = 0; } } this.at = at; return this; }
  mix() {
    const { w, t, c } = this;
    for (let n = 0; n < 24; n++) {
      for (let x = 0; x < 10; x++) c[x] = w[x] ^ w[x + 10] ^ w[x + 20] ^ w[x + 30] ^ w[x + 40];
      for (let x = 0; x < 5; x++) { const p = ((x + 4) % 5) * 2, q = ((x + 1) % 5) * 2, l = c[p] ^ ((c[q] << 1) | (c[q + 1] >>> 31)), h = c[p + 1] ^ ((c[q + 1] << 1) | (c[q] >>> 31)); for (let y = 0; y < 50; y += 10) { w[y + x * 2] ^= l; w[y + x * 2 + 1] ^= h; } }
      for (let i = 0; i < 25; i++) { const r = ROT[i], k = TO[i] * 2; let l = w[i * 2], h = w[i * 2 + 1]; if (r >= 32) [l, h] = [h, l]; const m = r & 31; if (m) { t[k] = (l << m) | (h >>> (32 - m)); t[k + 1] = (h << m) | (l >>> (32 - m)); } else { t[k] = l; t[k + 1] = h; } }
      for (let y = 0; y < 50; y += 10) for (let x = 0; x < 10; x++) w[y + x] = t[y + x] ^ (~t[y + ((x + 2) % 10)] & t[y + ((x + 4) % 10)]);
      w[0] ^= RCL[n]; w[1] ^= RCH[n];
    }
  }
  digest() { this.s[this.at] ^= 6; this.s[this.rate - 1] ^= 0x80; this.mix(); return this.s.slice(0, this.out); }
}

/** id: [name, how to start one, the name in Web Crypto]. */
export const HASHES = {
  md5: ["MD5", () => new Md5()],
  sha1: ["SHA-1", () => new Sha1(), "SHA-1"],
  sha224: ["SHA-224", () => new Sha256(224)],
  sha256: ["SHA-256", () => new Sha256(), "SHA-256"],
  sha384: ["SHA-384", () => new Sha512(384), "SHA-384"],
  sha512: ["SHA-512", () => new Sha512(), "SHA-512"],
  sha3_256: ["SHA3-256", () => new Sha3(256)],
  sha3_512: ["SHA3-512", () => new Sha3(512)],
  crc32: ["CRC32", () => new Crc32()],
};
export const hashOf = (id, bytes) => HASHES[id][1]().update(bytes).digest();

/** Every asked checksum of a file, read in slices: { md5: Uint8Array, … }. */
export async function hashFile(file, ids, progress = () => {}, stopped = () => false) {
  const list = ids.map((id) => HASHES[id][1]()), step = 4 << 20;
  for (let at = 0; at < file.size && !stopped(); at += step) { const b = new Uint8Array(await file.slice(at, at + step).arrayBuffer()); for (const h of list) h.update(b); progress(Math.min(1, (at + step) / file.size)); }
  return Object.fromEntries(ids.map((id, i) => [id, list[i].digest()]));
}
