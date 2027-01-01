// The bytes of a Parquet file: its head (Thrift, compact form), the ways its pages are packed, and the ways its values are written.
import { friendly } from '../limits.js'
import { MB, damaged } from './source.js'
import { unpack } from './inflate.js'

const broken = () => damaged('Parquet file')

// ── Thrift: a struct becomes an array by the numbers of its fields ──
export function makeThrift(b, start = 0) {
  let p = start
  const byte = () => { if (p >= b.length) throw new RangeError('end'); return b[p++] }
  const whole = () => { let v = 0, by = 1; for (let i = 0; i < 10; i++) { const c = byte(); v += (c & 127) * by; if (c < 128) return v; by *= 128 } throw broken() }
  const signed = () => { const v = whole(); return v % 2 ? -(v + 1) / 2 : v / 2 }
  const value = (type, deep) => {
    if (type === 1 || type === 2) return type === 1
    if (type === 3) return (byte() << 24) >> 24
    if (type < 7) return signed()
    if (type === 7) { if (p + 8 > b.length) throw new RangeError('end'); p += 8; return new DataView(b.buffer, b.byteOffset + p - 8, 8).getFloat64(0, true) }
    if (type === 8) { const n = whole(); if (p + n > b.length) throw new RangeError('end'); p += n; return b.subarray(p - n, p) }
    if (type === 9 || type === 10) { const h = byte(), n = h >> 4 === 15 ? whole() : h >> 4, kind = h & 15, out = []; for (let i = 0; i < n; i++) out.push(kind < 3 ? byte() === 1 : value(kind, deep + 1)); return out }
    if (type === 11) { const n = whole(), kinds = n ? byte() : 0; for (let i = 0; i < n; i++) { value(kinds >> 4, deep + 1); value(kinds & 15, deep + 1) } return null }
    if (type === 12) return struct(deep + 1)
    throw broken()
  }
  const struct = (deep = 0) => {
    if (deep > 40) throw broken()
    const out = []
    for (let id = 0; ;) { const h = byte(); if (h === 0) return out; id = h >> 4 ? id + (h >> 4) : signed(); if (id < 0 || id > 999) throw broken(); out[id] = value(h & 15, deep) }
  }
  return { struct, get at() { return p } }
}

// ── unpacking a page: (bytes, size) → bytes of exactly that size ──
export function snappy(b, size) {
  let p = 0, n = 0, by = 1
  for (;;) { const c = b[p++]; n += (c & 127) * by; if (!(c > 127)) break; by *= 128 }
  if (n !== size) throw broken()
  const out = new Uint8Array(size), end = b.length
  let at = 0
  while (p < end) {
    const c = b[p++], kind = c & 3
    if (kind === 0) {
      let long = (c >> 2) + 1
      if (long > 60) { const more = long - 60; long = 0; for (let i = 0; i < more; i++) long += b[p++] * 2 ** (8 * i); long++ }
      if (p + long > end || at + long > size) throw broken()
      if (long < 16) for (let i = 0; i < long; i++) out[at++] = b[p++]; else { out.set(b.subarray(p, p + long), at); at += long; p += long }
      continue
    }
    let long, back
    if (kind === 1) { long = ((c >> 2) & 7) + 4; back = ((c >> 5) << 8) | b[p++] } else if (kind === 2) { long = (c >> 2) + 1; back = b[p] | (b[p + 1] << 8); p += 2 } else { long = (c >> 2) + 1; back = (b[p] | (b[p + 1] << 8) | (b[p + 2] << 16) | (b[p + 3] << 24)) >>> 0; p += 4 }
    at = copy(out, at, back, long)
  }
  if (at !== size) throw broken()
  return out
}
function copy(out, at, back, long) {
  if (!(back > 0) || back > at || at + long > out.length) throw broken()
  if (back >= long && long > 24) { out.copyWithin(at, at - back, at - back + long); return at + long }
  for (const end = at + long; at < end; at++) out[at] = out[at - back]
  return at
}
function lz4(b, size) {
  const out = new Uint8Array(size), end = b.length
  let p = 0, at = 0
  const more = (n) => { if (n === 15) { let c; do { c = b[p++]; if (c === undefined) throw broken(); n += c } while (c === 255) } return n }
  while (p < end) {
    const c = b[p++], long = more(c >> 4)
    if (p + long > end || at + long > size) throw broken()
    out.set(b.subarray(p, p + long), at); at += long; p += long
    if (p >= end) break
    const back = b[p] | (b[p + 1] << 8)
    p += 2
    at = copy(out, at, back, more(c & 15) + 4)
  }
  if (at !== size) throw broken()
  return out
}
/** LZ4 as Hadoop frames it: how long unpacked, how long packed (the high byte first), the block, and so on. Some writers left the frame out. */
function hadoop(b, size) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), out = new Uint8Array(size)
  let p = 0, at = 0
  while (p + 8 <= b.length) {
    const n = v.getUint32(p), m = v.getUint32(p + 4)
    if (at + n > size || p + 8 + m > b.length) return lz4(b, size)
    out.set(lz4(b.subarray(p + 8, p + 8 + m), n), at); at += n; p += 8 + m
  }
  if (at !== size) return lz4(b, size)
  return out
}
const exactly = async (parts, size) => { const out = new Uint8Array(size); let at = 0; for await (const p of parts) { if (at + p.length > size) throw broken(); out.set(p, at); at += p.length } if (at !== size) throw broken(); return out }
const streamed = (b, box) => new Blob([b]).stream().pipeThrough(box)
async function* each(stream) { const r = stream.getReader(); for (;;) { const { done, value } = await r.read(); if (done) return; yield value } }
const unknown = (name) => friendly(`The values in this Parquet file are packed with ${name}. That can't be read here. Save it with snappy, gzip or zstd, then import it again.`, 'PACKED')
/** The unpacker for codec number k. */
export async function unpacker(k) {
  if (k === 0) return (b) => b
  if (k === 1) return snappy
  if (k === 2) return (b, size) => exactly(unpack(new Blob([b]), 'gzip'), size)
  if (k === 4) { let can = true; try { new DecompressionStream('brotli') } catch { can = false } if (!can) throw unknown('Brotli'); return (b, size) => exactly(each(streamed(b, new DecompressionStream('brotli'))), size).catch(() => { throw broken() }) }
  if (k === 5) return hadoop
  if (k === 6) { const { decompress } = await import('./vendor/fzstd.js'); return (b, size) => { let out; try { out = decompress(b, new Uint8Array(size)) } catch { throw broken() } if (out.length !== size) throw broken(); return out } }
  if (k === 7) return lz4
  throw unknown(k === 3 ? 'LZO' : 'a method that is not known here')
}

// ── values ──
/** Runs of one value and groups of 8 packed ones, `bits` wide each: n of them from p on. → { list, at } */
export function runs(b, p, end, bits, n, list = new Int32Array(n)) {
  const wide = (bits + 7) >> 3, mask = bits === 32 ? 0xffffffff : 2 ** bits - 1
  let i = 0
  while (i < n) {
    let head = 0, by = 1
    for (;;) { if (p >= end) throw broken(); const c = b[p++]; head += (c & 127) * by; if (c < 128) break; by *= 128 }
    if (head % 2) {
      const many = Math.min(n - i, ((head - 1) / 2) * 8), stop = Math.min(end, p + ((head - 1) / 2) * bits)
      if (bits === 0) { list.fill(0, i, i + many); i += many; continue }
      if (p + Math.ceil((many * bits) / 8) > stop) throw broken()
      if (bits <= 24) { let hold = 0, has = 0; for (let k = 0; k < many; k++) { while (has < bits) { hold |= b[p++] << has; has += 8 } list[i++] = hold & mask; hold >>>= bits; has -= bits } } else { let bit = 0; for (let k = 0; k < many; k++, bit += bits) list[i++] = bitsAt(b, p, bit, bits) }
      p = stop
    } else {
      const many = Math.min(n - i, head / 2)
      if (p + wide > end || !head) throw broken()
      let v = 0
      for (let k = 0; k < wide; k++) v |= b[p++] << (8 * k)
      list.fill(v, i, i + many); i += many
    }
  }
  return { list, at: p }
}
// up to 32 bits from bit `bit` on
function bitsAt(b, p, bit, bits) {
  let at = p + Math.floor(bit / 8), low = bit & 7, v = 0, got = 0
  while (got < bits) { const take = Math.min(8 - low, bits - got); v |= ((b[at] >> low) & ((1 << take) - 1)) << got; got += take; low = 0; at++ }
  return v
}
/** Whole numbers as differences. → { pairs: low and high half of each, n, at } */
export function deltas(b, p, end, most) {
  const number = () => { let lo = 0, hi = 0; for (let s = 0; ; s += 7) { if (p >= end || s > 63) throw broken(); const c = b[p++], v = c & 127; if (s < 28) lo |= v << s; else if (s === 28) { lo |= v << 28; hi |= v >> 4 } else hi |= v << (s - 32); if (c < 128) return [lo, hi] } }
  const plain = () => { const [lo, hi] = number(); if (hi || lo < 0) throw broken(); return lo }, zigzag = () => { const [lo, hi] = number(), sign = -(lo & 1); return [((lo >>> 1) | (hi << 31)) ^ sign, (hi >>> 1) ^ sign] }
  const block = plain(), minis = plain(), n = plain()
  let [lo, hi] = zigzag()
  if (n > most || !minis || block % minis || block / minis % 8) throw broken()
  const pairs = new Int32Array(2 * n), per = block / minis
  let i = 0
  const put = () => { pairs[2 * i] = lo; pairs[2 * i + 1] = hi; i++ }
  if (n) put()
  while (i < n) {
    const [ml, mh] = zigzag(), widths = b.subarray(p, p + minis)
    p += minis
    for (let m = 0; m < minis && i < n; m++) {
      const bits = widths[m], from = p
      if (bits > 64 || p + (per * bits) / 8 > end) throw broken()
      for (let k = 0, bit = 0; k < per && i < n; k++, bit += bits) {
        const dl = bits ? bitsAt(b, from, bit, Math.min(32, bits)) : 0, dh = bits > 32 ? bitsAt(b, from, bit + 32, bits - 32) : 0
        let sum = (lo >>> 0) + (ml >>> 0) + (dl >>> 0)
        lo = sum | 0; hi = (hi + mh + dh + Math.floor(sum / 4294967296)) | 0
        put()
      }
      p = from + (per * bits) / 8
    }
  }
  return { pairs, n, at: p }
}
export { broken }
