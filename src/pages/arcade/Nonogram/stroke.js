import { CROSS, EMPTY, FILL } from './engine'

// The cells from `from` to `to`, kept on the row or column the drag set out on.
export function lineOf(w, from, to, axis) {
  const r0 = Math.floor(from / w), c0 = from % w, r1 = Math.floor(to / w), c1 = to % w
  const across = axis ? axis === 'row' : Math.abs(c1 - c0) >= Math.abs(r1 - r0)
  const n = across ? c1 - c0 : r1 - r0, step = Math.sign(n) * (across ? 1 : w)
  return { axis: from === to ? axis : across ? 'row' : 'column', cells: Array.from({ length: Math.abs(n) + 1 }, (_, k) => from + k * step) }
}

// What a stroke that starts on cell `i` does: it marks empty cells, or clears
// cells marked like the first one. It never paints over another mark.
export function paint(base, cells, tool) {
  const from = base[cells[0]], to = from === EMPTY ? tool : EMPTY
  if (cells.every((i) => base[i] !== from)) return base
  const out = base.slice()
  for (const i of cells) if (out[i] === from) out[i] = to
  return out
}

export const toolOf = (event, tool) => (event.button === 2 || (event.button === 0 && event.ctrlKey) ? CROSS : tool === CROSS ? CROSS : FILL)

// How long the filled run through cell `i` is, along a row or a column.
export function runAt(marks, w, h, i, axis) {
  const [step, at, most] = axis === 'column' ? [w, Math.floor(i / w), h] : [1, i % w, w]
  let n = 1
  for (let k = 1; k <= at && marks[i - k * step] === FILL; k++) n++
  for (let k = 1; k < most - at && marks[i + k * step] === FILL; k++) n++
  return n
}
