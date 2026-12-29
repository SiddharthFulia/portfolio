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
