// What is in a zip: entriesOf(blob) reads only the list at its end, so the size of the file doesn't matter.
// entry { name, size, packed, blob(), parts(options) }      parts: the unpacked bytes, a few at a time, with their check sum looked at
import { friendly } from '../limits.js'
import { CRC0, crcEnd, crcMore } from '../crc.js'
import { MB, bytesOf, damaged, partsOf } from './source.js'
import { unpack } from './inflate.js'

const nameOf = (bytes, utf8) => { try { return new TextDecoder('utf-8', { fatal: !utf8 }).decode(bytes) } catch { return new TextDecoder('windows-1252').decode(bytes) } }
const view = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength), long = (v, at) => v.getUint32(at, true) + v.getUint32(at + 4, true) * 2 ** 32
const locked = () => friendly('This file is locked with a password. Save it without one, then import it again.', 'LOCKED')

export async function entriesOf(blob) {
  const from = Math.max(0, blob.size - 65557), end = await bytesOf(blob, from, blob.size), v = view(end)
  let i = end.length - 22
  while (i >= 0 && !(v.getUint32(i, true) === 0x06054b50 && i + 22 + v.getUint16(i + 20, true) <= end.length)) i--
  if (i < 0) throw damaged()
  let count = v.getUint16(i + 10, true), size = v.getUint32(i + 12, true), at = v.getUint32(i + 16, true), close = from + i
  if (i >= 20 && v.getUint32(i - 20, true) === 0x07064b50) {                       // more than 4 GB or 65,535 files
    const place = long(v, i - 12), big = await bytesOf(blob, place, place + 56)
    if (big.length < 56 || view(big).getUint32(0, true) !== 0x06064b50) throw damaged()
    count = long(view(big), 32); size = long(view(big), 40); at = long(view(big), 48); close = place
  }
  const before = close - size - at                                                // bytes that stand in front of the zip, as in one that unpacks itself
  if (before < 0 || size > 256 * MB) throw damaged()
  const list = await bytesOf(blob, close - size, close), w = view(list), out = []
  for (let p = 0, k = 0; k < count; k++) {
    if (p + 46 > list.length || w.getUint32(p, true) !== 0x02014b50) throw damaged()
    const flags = w.getUint16(p + 8, true), n = w.getUint16(p + 28, true), m = w.getUint16(p + 30, true)
    const e = { name: nameOf(list.subarray(p + 46, p + 46 + n), flags & 2048), way: w.getUint16(p + 10, true), sum: w.getUint32(p + 16, true), packed: w.getUint32(p + 20, true), size: w.getUint32(p + 24, true), locked: (flags & 1) === 1, at: w.getUint32(p + 42, true) }
    for (let q = p + 46 + n; q + 4 <= p + 46 + n + m; q += 4 + w.getUint16(q + 2, true)) if (w.getUint16(q, true) === 1) {
      let r = q + 4
      for (const key of ['size', 'packed', 'at']) if (e[key] === 0xffffffff && r + 8 <= list.length) { e[key] = long(w, r); r += 8 }
    }
    e.at += before
    p += 46 + n + m + w.getUint16(p + 32, true)
    if (!e.name.endsWith('/')) out.push(entry(blob, e))
  }
  return out
}

function entry(file, { name, way, sum, packed, size, locked: shut, at }) {
  const inside = async () => {
    if (shut) throw locked()
    if (way !== 0 && way !== 8) throw friendly('This zip is packed in a way that can\'t be read here. Unpack it on your device, then import the table that comes out.', 'PACKED')
    const head = await bytesOf(file, at, at + 30)
    if (head.length < 30 || view(head).getUint32(0, true) !== 0x04034b50) throw damaged()
    const from = at + 30 + view(head).getUint16(26, true) + view(head).getUint16(28, true)
    if (from + packed > file.size) throw damaged()
    return file.slice(from, from + packed)
  }
  return {
    name, size, packed, locked: shut, plain: way === 0,
    /** The bytes as they lie in the zip, for one that is not packed. */
    blob: inside,
    async* parts(options) {
      const bytes = await inside()
      let r = CRC0, n = 0
      for await (const part of way === 0 ? partsOf(bytes, options) : unpack(bytes, 'deflate-raw', options)) {
        r = crcMore(r, part); n += part.length
        if (n > size) throw damaged()
        yield part
      }
      if (n !== size || crcEnd(r) !== sum) throw damaged()
    },
  }
}
