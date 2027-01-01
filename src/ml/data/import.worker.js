// Reads one table away from the page, see import.js.
import { read } from './reading.js'

self.onmessage = async ({ data: { blob, options } }) => {
  let last = 0
  const pass = (table) => [table, [table.values.buffer]]
  try {
    const table = await read(blob, {
      ...options,
      onPiece: (piece) => { const [value, moved] = pass(piece); self.postMessage({ type: 'piece', table: value }, moved) },
      onProgress: (state) => { const now = performance.now(); if (now - last > 80 || state.read === state.bytes) { last = now; self.postMessage({ type: 'progress', state }) } },
    })
    const [value, moved] = pass(table)
    self.postMessage({ type: 'table', table: value }, moved)
  } catch (e) {
    self.postMessage({ type: 'error', message: e.message, friendly: e.friendly === true, code: e.code, reason: e.reason })
  }
}
