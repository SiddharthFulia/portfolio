// Where the looms stand. The own one is as large as the screen allows; the others are
// above it on an upright screen, beside it on a wide one. All in CSS px; x and y of a loom
// are the corner under its rim, c the size of a cell.
const W = 9, H = 18
const HEAD = 2.1, FOOT = 0.95, SIDE = 0.68      // cells around a loom: over the rim, where pieces come in, below, at each side
const WIDE = W + 2 * SIDE, NAME = 20            // px for the name under a small one
const BOARD = { across: 5.1, tall: 7.45 }        // cells of the board with the next pieces
const PIECE = 2.35                               // cells more or less for a piece more or less on that board
const WORDS = 122                               // px the words need below it on a low screen
const LABELS = 44                               // px over the rim that the words there need; with less they go under that board
const HOOK = 1.7                                // cells over a small one: its beam, and the cord it hangs on
const stepOf = (c) => Math.max(WIDE * c + 26, 108) // px from one small loom to the next, if there is room: a name of ten letters fits

/** `many` small looms in w by h: the grid that makes them largest. */
function grid(many, w, h, most) {
  let best = { c: 0 }
  for (let cols = 1; cols <= many; cols++) {
    const rows = Math.ceil(many / cols), c = Math.min(most, (w - (cols - 1) * 8) / cols / WIDE, (h / rows - NAME - 6) / (H + HOOK + FOOT))
    if (c > best.c) best = { c, cols, rows }
  }
  return best
}
function hang(seats, { c, cols, rows }, x, y, w, h) {
  const step = Math.min(w / cols, stepOf(c)), tall = (H + HOOK + FOOT) * c + NAME, gap = Math.min(28, Math.max(0, (h - rows * tall) / (rows + 1)))
  const top = y + (h - rows * tall - (rows - 1) * gap) / 2
  return seats.map((seat, i) => {
    const row = Math.floor(i / cols), here = Math.min(cols, seats.length - row * cols), left = x + (w - here * step) / 2
    return { seat, c, name: cols > 1 ? step - 6 : Math.min(w, 180), x: left + (i % cols + 0.5) * step - W * c / 2, y: top + row * (tall + gap) + HOOK * c }
  })
}

/** The board with the next three pieces, or fewer when `room` px are not enough. The fourth isn't always known in time. */
function board(x, y, w, room = Infinity) {
  const c = w / BOARD.across
  let shows = 3
  while (shows > 1 && (BOARD.tall - (3 - shows) * PIECE) * c > room) shows--
  return { x, y, w, h: (BOARD.tall - (3 - shows) * PIECE) * c, c, shows }
}

export default function plan(w, h, seats, me) {
  const all = Array.from({ length: seats }, (_, i) => i)
  if (me < 0) return { w, h, own: null, next: null, others: hang(all, grid(seats, w - 24, h - 16, 44), 12, 8, w - 24, h - 16) }
  const rest = all.slice(1).map((k) => (me + k) % seats), high = H + HEAD + FOOT
  if (h > w * 1.05) { // upright: the others in one row, below them the own loom and beside it what comes next
    const top = Math.max(80, h * 0.19), small = grid(rest.length, w - 12, top, 9), used = (H + HOOK + FOOT) * small.c + NAME
    const c = Math.floor(Math.min((h - used - 14) / high, (w - 12) / (WIDE + 2.35))), side = Math.max(54, 2.3 * c), left = (w - WIDE * c - side) / 2
    const y = used + 6 + (h - used - 14 - high * c) / 2 + HEAD * c
    return { w, h, upright: true, own: { seat: me, x: left + SIDE * c, y, c }, next: board(left + WIDE * c + 6, y, side - 6), others: hang(rest, small, 6, 2, w - 12, used), hint: { left: w / 2, top: 6, bottom: 'auto', maxWidth: w - 20 } }
  }
  const c = Math.floor((h - 12) / high), low = HEAD * c < LABELS, side = Math.max(low ? 98 : 48, 2.9 * c), own = WIDE * c
  const room = w - 24 - own - side - 20, small = grid(rest.length, room, h - 12, c * (rest.length < 2 ? 0.74 : 0.6)), across = Math.min(room, small.cols * stepOf(small.c))
  const left = Math.max(12, (w - own - side - 20 - across) / 2), beside = left + own + side + 20, y = (h - high * c) / 2 + HEAD * c
  return { w, h, low, own: { seat: me, x: left + SIDE * c, y, c }, next: board(left + own + 10, y, side - 10, low ? h - y - WORDS : Infinity), others: hang(rest, small, beside, 6, across, h - 12), hint: { left: beside + Math.max(150, across / 2), bottom: '9%', maxWidth: 300 } }
}
