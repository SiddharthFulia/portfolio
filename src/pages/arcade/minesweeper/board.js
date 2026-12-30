// Minesweeper — the board itself: laying mines, opening cells, and a solver
// that checks a fresh board needs no guessing. Pure functions, no React.
//
// A board is an Int8Array of w × h cells: -1 is a mine, 0..8 the number of
// mines around the cell.

// Neighbour lists are built once per board size.
const cache = new Map()
export function neighboursOf(w, h) {
  const key = `${w}x${h}`
  if (!cache.has(key)) {
    cache.set(key, Array.from({ length: w * h }, (_, i) => {
      const x = i % w, y = Math.floor(i / w), out = []
      for (let ny = Math.max(0, y - 1); ny <= Math.min(h - 1, y + 1); ny++) {
        for (let nx = Math.max(0, x - 1); nx <= Math.min(w - 1, x + 1); nx++) {
          if (nx !== x || ny !== y) out.push(ny * w + nx)
        }
      }
      return out
    }))
  }
  return cache.get(key)
}

// Mines go anywhere except within `safeRadius` cells of the first click.
export function placeMines({ w, h, mines, safeRadius = 1 }, first, random = Math.random) {
  const sx = first % w, sy = Math.floor(first / w)
  let free = []
  // A small, dense board may have no room for the whole safe zone: shrink it.
  for (let r = safeRadius; r >= 0 && free.length < mines; r--) {
    free = []
    for (let i = 0; i < w * h; i++) {
      if (Math.max(Math.abs((i % w) - sx), Math.abs(Math.floor(i / w) - sy)) > r) free.push(i)
    }
  }
  for (let i = free.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[free[i], free[j]] = [free[j], free[i]]
  }
  const board = new Int8Array(w * h)
  const near = neighboursOf(w, h)
  for (const i of free.slice(0, mines)) board[i] = -1
  for (const i of free.slice(0, mines)) for (const j of near[i]) if (board[j] !== -1) board[j]++
  return board
}

// Opens `cells`, and everything around a 0. Returns a new list of open cells as
// long as the board, so every cell is visited once at most and the loop always
// ends, whatever `open` was before. Flagged cells and mines stay closed.
export function openCells({ w, h }, board, open, flags, cells) {
  const near = neighboursOf(w, h)
  const next = new Uint8Array(w * h)
  for (let i = 0; i < next.length; i++) next[i] = open[i] ? 1 : 0
  const todo = [...cells]
  while (todo.length) {
    const i = todo.pop()
    if (!(i >= 0 && i < next.length) || next[i] || flags[i] === 1 || board[i] === -1) continue
    next[i] = 1
    if (board[i] === 0) todo.push(...near[i])
  }
  return next
}

// True when the board can be finished from the first click by logic alone. It
// looks at one number at a time and, when that is stuck, at two numbers that
// share closed cells, which covers the usual 1-1 and 1-2 patterns. A `simple`
// board must be finished by the first way alone.
export function solvable({ w, h, mines, simple }, board, first) {
  const near = neighboursOf(w, h)
  const total = w * h
  const none = new Uint8Array(total)
  let open = openCells({ w, h }, board, none, none, [first])
  const mine = new Uint8Array(total)
  let found = 0

  const apply = (safe, bad) => {
    let changed = false
    for (const i of bad) if (!mine[i]) { mine[i] = 1; found++; changed = true }
    const fresh = safe.filter((i) => !open[i])
    if (fresh.length) { open = openCells({ w, h }, board, open, none, fresh); changed = true }
    return changed
  }
  // What an open number still says about the closed cells around it.
  const clue = (i) => {
    if (!open[i] || board[i] < 1) return null
    let left = board[i]
    const cells = []
    for (const j of near[i]) { if (mine[j]) left--; else if (!open[j]) cells.push(j) }
    return cells.length ? { cells, left } : null
  }

  for (let changed = true; changed;) {
    changed = false
    for (let i = 0; i < total; i++) {
      const c = clue(i)
      if (!c) continue
      if (c.left === 0) changed = apply(c.cells, []) || changed
      else if (c.left === c.cells.length) changed = apply([], c.cells) || changed
    }
    if (changed || simple) continue
    for (let i = 0; i < total && !changed; i++) {
      const a = clue(i)
      if (!a) continue
      const x = i % w, y = Math.floor(i / w)
      for (let ny = Math.max(0, y - 2); ny <= Math.min(h - 1, y + 2) && !changed; ny++) {
        for (let nx = Math.max(0, x - 2); nx <= Math.min(w - 1, x + 2) && !changed; nx++) {
          const b = ny * w + nx === i ? null : clue(ny * w + nx)
          if (!b) continue
          const onlyA = a.cells.filter((j) => !b.cells.includes(j))
          if (onlyA.length === a.cells.length || a.left - b.left !== onlyA.length) continue
          changed = apply(b.cells.filter((j) => !a.cells.includes(j)), onlyA)
        }
      }
    }
    if (!changed && found === mines) {
      const rest = []
      for (let i = 0; i < total; i++) if (!open[i] && !mine[i]) rest.push(i)
      changed = apply(rest, [])
    }
  }
  for (let i = 0; i < total; i++) if (board[i] !== -1 && !open[i]) return false
  return true
}

// A board for this first click, one that needs no guessing if it is asked for
// and can be found in `budget` milliseconds. Expert boards are so dense that
// not every search succeeds; `logical` says which kind you got.
export function makeBoard(size, first, { noGuess = true, budget = 400, now = () => performance.now(), random = Math.random } = {}) {
  const until = now() + budget
  let board = placeMines(size, first, random)
  let logical = solvable(size, board, first)
  while (noGuess && !logical && now() < until) {
    board = placeMines(size, first, random)
    logical = solvable(size, board, first)
  }
  return { board, logical }
}
