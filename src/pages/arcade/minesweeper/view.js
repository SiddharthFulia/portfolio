// Sizes and places on a board that may be larger than its frame. No DOM here,
// so the sums can be tested: src/pages/__tests__/codex.minesweeper.mjs

export const GAP = 1 // between two cells
const PAD = 6 // inside the frame
export const EDGE = 16 // border and padding of the frame, both sides together
export const TOUCH = { min: 32, max: 60 }
export const MOUSE = { min: 20, max: 60 }

export const spread = (n, cell) => n * (cell + GAP) - GAP + EDGE // n cells and the frame

// The largest cell with which the whole board fits a frame of width x height px.
// Where that is too small to hit, the board is moved inside the frame: a finger
// then gets cells of about 37 px, and half a cell shows at the side, so it is
// clear that there is more.
export function fitCell({ w, h, width, height, touch }) {
  const across = width - EDGE, deep = height - EDGE
  const whole = Math.floor((Math.min((across + GAP) / w, (deep + GAP) / h) - GAP) * 4) / 4
  if (whole >= (touch ? TOUCH : MOUSE).min) return { cell: whole, pan: false }
  if (!touch) return { cell: MOUSE.min, pan: true }
  const shown = Math.floor(across / 37)
  if (shown >= w) return { cell: Math.min(44, Math.floor(across / w) - GAP), pan: true }
  return { cell: Math.max(TOUCH.min, Math.floor(across / (shown + 0.5)) - GAP), pan: true }
}

const SPACE = 10 // between the board and what stands beside or under it
const SIDE = 220, UNDER = 48, UNDER_TOUCH = 68, UNDER_SMALL = 116 // px it needs there

// Help, zoom buttons and map stand under the board or beside it, whichever
// leaves the larger cells, or the larger window on a board that is moved.
// `width` and `height` of the result are the box for the board.
export function layOut({ w, h, width, height, touch }) {
  const under = touch ? (width < 340 ? UNDER_SMALL : UNDER_TOUCH) : UNDER
  const [below, beside] = [[width, height - under - SPACE], [width - SIDE - SPACE, height]].map(([fw, fh]) => {
    const fit = fitCell({ w, h, width: fw, height: fh, touch })
    const bw = Math.min(fw, spread(w, fit.cell)), bh = Math.min(fh, spread(h, fit.cell))
    return { ...fit, width: fit.pan ? fw : bw, height: fit.pan ? fh : bh, score: fit.pan ? bw * bh * 1e-9 : fit.cell }
  })
  const side = beside.score > below.score, { cell, pan, ...box } = side ? beside : below
  return { cell, pan, side, width: box.width, height: box.height }
}

export const clampCell = (cell, { min, max } = TOUCH) => Math.min(max, Math.max(min, cell))

// Where to scroll so that the spot under the fingers stays under them.
export const keepUnder = (scroll, at, from, to) => ((scroll + at - PAD) / (from + GAP)) * (to + GAP) + PAD - at
