// Reads one table away from the page, or writes it with more columns, see import.js.
import { read, write } from './reading.js'

self.onmessage = async ({ data: { blob, options, job } }) => {
  let last = 0
  const onProgress = (state) => { const now = performance.now(); if (now - last > 80 || state.read === state.bytes) { last = now; self.postMessage({ type: 'progress', state }) } }
  const pass = (table) => [table, [table.values.buffer]]
  try {
    if (job === 'write') { self.postMessage({ type: 'done', value: await write(blob, { ...options, onProgress }) }); return }
    const table = await read(blob, {
      ...options,
      onPiece: (piece) => { const [value, moved] = pass(piece); self.postMessage({ type: 'piece', table: value }, moved) },
      onProgress,
    })
    const [value, moved] = pass(table)
    self.postMessage({ type: 'done', value }, moved)
  } catch (e) {
    self.postMessage({ type: 'error', message: e.message, friendly: e.friendly === true, code: e.code, reason: e.reason })
  }
}
