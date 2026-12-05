// Binary WS framing (CONTRACT §2) — shared by socket.js and the node
// selftest, so this module must stay free of browser/Vite-only globals.
//
//   [4-byte big-endian uint32 headerLen][headerLen bytes UTF-8 JSON][payload]
//
// One encoder/decoder instance at module scope — allocating them per
// frame costs real time at 15fps.

const textEncoder = new TextEncoder()
const textDecoder = new TextDecoder()

export function packFrame(header, payload) {
  const headerBytes = textEncoder.encode(JSON.stringify(header))
  const body = payload instanceof Uint8Array
    ? payload
    : new Uint8Array(payload)
  const out = new Uint8Array(4 + headerBytes.length + body.length)
  new DataView(out.buffer).setUint32(0, headerBytes.length, false)
  out.set(headerBytes, 4)
  out.set(body, 4 + headerBytes.length)
  return out
}

// Returns the payload as a Uint8Array VIEW over the incoming buffer —
// zero copy. Callers that need a standalone ArrayBuffer (contract's
// onFrame signature) slice once at the edge.
export function parseFrame(arrayBuffer) {
  if (!(arrayBuffer instanceof ArrayBuffer) || arrayBuffer.byteLength < 4) {
    throw new Error('sentinel frame too short')
  }
  const headerLen = new DataView(arrayBuffer).getUint32(0, false)
  if (4 + headerLen > arrayBuffer.byteLength) {
    throw new Error('sentinel frame header overruns buffer')
  }
  const header = JSON.parse(
    textDecoder.decode(new Uint8Array(arrayBuffer, 4, headerLen))
  )
  const payload = new Uint8Array(arrayBuffer, 4 + headerLen)
  return { header, payload }
}
