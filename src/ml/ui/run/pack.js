// Numbers as bytes, the way the server and the graphics card take them: 'MLP1', the
// length of the head, the head as JSON, zeros up to a multiple of 8, then n × d values,
// then the n values of y. Little-endian, like every machine a browser runs on.
//   pack(head, X, y)   head.type says what the values are: 'f64' | 'f32' | 'u8'
//   unpack(buffer)     { head, X, y }
//   squeeze(bytes)     { bytes, gzip }: as gzip where that makes it clearly smaller
const KINDS = { f64: Float64Array, f32: Float32Array, u8: Uint8Array }

/** X as the kind the head names; an array that already is one stays as it is. */
export const asKind = (type, list) => (list instanceof KINDS[type] ? list : KINDS[type].from(list))

export function pack(head, X, y) {
  const text = new TextEncoder().encode(JSON.stringify(head)), at = (8 + text.length + 7) & ~7
  const a = asKind(head.type, X), b = y ? asKind(head.type, y) : null
  const out = new Uint8Array(at + a.byteLength + (b?.byteLength ?? 0))
  out.set([77, 76, 80, 49])
  new DataView(out.buffer).setUint32(4, text.length, true)
  out.set(text, 8)
  out.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), at)
  if (b) out.set(new Uint8Array(b.buffer, b.byteOffset, b.byteLength), at + a.byteLength)
  return out
}

export function unpack(buffer) {
  const bytes = new Uint8Array(buffer)
  if (String.fromCharCode(...bytes.subarray(0, 4)) !== 'MLP1') throw new Error('These are not the rows that were asked for.')
  const long = new DataView(buffer).getUint32(4, true), head = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + long)))
  const at = (8 + long + 7) & ~7, Kind = KINDS[head.type], cells = head.n * (head.d ?? head.columns.length)
  const X = new Kind(buffer, at, cells)
  return { head, X, y: head.y ? new Kind(buffer, at + X.byteLength, head.n) : null }
}

const SAMPLE = 64 * 1024
const gzip = async (bytes) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())
/** Numbers with much chance in them hardly get smaller: a slice from the middle tells before all of it is worked on. */
export async function squeeze(bytes) {
  if (bytes.length < 2048 || typeof CompressionStream !== 'function') return { bytes, gzip: false }
  if (bytes.length > SAMPLE * 4) {
    const from = Math.floor((bytes.length - SAMPLE) / 2)
    if ((await gzip(bytes.subarray(from, from + SAMPLE))).length > SAMPLE * 0.8) return { bytes, gzip: false }
  }
  const small = await gzip(bytes)
  return small.length < bytes.length * 0.9 ? { bytes: small, gzip: true } : { bytes, gzip: false }
}
