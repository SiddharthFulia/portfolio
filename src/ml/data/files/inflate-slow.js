// The way around for inflate.js, with fflate. It counts the check sum of every gzip part itself, because fflate doesn't.
import { Gunzip, Inflate } from 'fflate'
import { CRC0, crcEnd, crcMore } from '../crc.js'
import { damaged, partsOf } from './source.js'

/** skip: so many unpacked bytes were given already. */
export async function* slowly(blob, how, { skip = 0, ...options }) {
  const gzip = how === 'gzip', box = new (gzip ? Gunzip : Inflate)((b) => { out.push(b) })
  let out = [], seen = 0, sum = CRC0, size = 0, at = 0, part = null, tail = new Uint8Array(8)
  // what was unpacked since the last look belongs to the gzip part that ends with these eight bytes
  const count = () => { for (; seen < out.length; seen++) { sum = crcMore(sum, out[seen]); size += out[seen].length } }
  const check = (b) => {
    count()
    if (new DataView(b.buffer, b.byteOffset).getUint32(0, true) !== crcEnd(sum) || new DataView(b.buffer, b.byteOffset).getUint32(4, true) !== size % 2 ** 32) throw damaged()
    sum = CRC0; size = 0
  }
  const ends = (place) => { const b = new Uint8Array(8); for (let i = 0; i < 8; i++) { const p = place - 8 + i - at; b[i] = p < 0 ? tail[8 + p] : part[p] } return b }
  if (gzip) box.onmember = (place) => check(ends(place))
  for await (part of partsOf(blob, options)) {
    const last = at + part.length >= blob.size
    try { box.push(part, last) } catch (e) { throw e.friendly ? e : damaged() }
    if (gzip) { count(); if (last) check(ends(blob.size)) }
    at += part.length
    tail = part.length >= 8 ? part.slice(-8) : Uint8Array.from([...tail, ...part].slice(-8))
    for (const b of out) { if (skip >= b.length) skip -= b.length; else { yield skip ? b.subarray(skip) : b; skip = 0 } }
    out = []; seen = 0
  }
}
