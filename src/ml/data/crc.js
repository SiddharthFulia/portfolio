// CRC-32 as gzip and zlib count it, eight bytes at a time. → 8 hex digits
const T = Array.from({ length: 8 }, () => new Uint32Array(256))
for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; T[0][i] = c }
for (let i = 0; i < 256; i++) for (let k = 1; k < 8; k++) T[k][i] = (T[k - 1][i] >>> 8) ^ T[0][T[k - 1][i] & 255]

/** Part by part: r = crcMore(r, bytes), beginning with CRC0. crcEnd(r) is the number that stands in a file. */
export const CRC0 = -1
export const crcEnd = (r) => (r ^ 0xffffffff) >>> 0
export function crcMore(r, bytes) {
  const [a, b, c, d, e, f, g, h] = T, { length } = bytes
  let i = 0
  for (const end = length - 7; i < end; i += 8) {
    r ^= bytes[i] | (bytes[i + 1] << 8) | (bytes[i + 2] << 16) | (bytes[i + 3] << 24)
    r = h[r & 255] ^ g[(r >>> 8) & 255] ^ f[(r >>> 16) & 255] ^ e[r >>> 24] ^ d[bytes[i + 4]] ^ c[bytes[i + 5]] ^ b[bytes[i + 6]] ^ a[bytes[i + 7]]
  }
  for (; i < length; i++) r = (r >>> 8) ^ a[(r ^ bytes[i]) & 255]
  return r
}
export const crc32 = (bytes) => crcEnd(crcMore(CRC0, bytes)).toString(16).padStart(8, '0')
