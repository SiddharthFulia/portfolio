// Sizes and places on a board that may be larger than its frame. No DOM here,
// so the sums can be tested: src/pages/__tests__/codex.minesweeper.mjs

export const GAP = 1 // between two cells
const PAD = 6 // inside the frame
export const EDGE = 16 // border and padding of the frame, both sides together
export const TOUCH = { min: 32, max: 60 }

// Cell size in px for a frame `room` px wide, and whether the board is moved
// inside it. With a mouse the whole board fits; a finger gets cells it can hit,
// and then half a cell shows at the side, so it is clear that there is more.
export function fitCell({ w, h, room, tall, touch }) {
  const inner = room - EDGE
  const whole = Math.floor(inner / w) - GAP
  if (!touch) {
    const cell = Math.max(20, Math.min(46, whole, Math.max(26, Math.floor(tall / h))))
    return { cell, pan: cell > whole }
  }
  if (whole >= 34) return { cell: Math.min(44, whole), pan: false }
  const shown = Math.floor(inner / 37)
  return { cell: Math.max(TOUCH.min, Math.floor(inner / (shown + 0.5)) - GAP), pan: true }
}

export const clampCell = (cell, { min, max } = TOUCH) => Math.min(max, Math.max(min, cell))

// Where to scroll so that the spot under the fingers stays under them.
export const keepUnder = (scroll, at, from, to) => ((scroll + at - PAD) / (from + GAP)) * (to + GAP) + PAD - at
