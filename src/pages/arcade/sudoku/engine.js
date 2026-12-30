// Sudoku without a picture: dealing, checking, notes. scripts/test-sudoku.mjs
// plays it.
//
//   generatePuzzle(clues)   { puzzle, solution, clues, target }, one solution only
//   plain(puzzle)           can it be finished by looking alone
//   candidates(board)       for every empty cell a mask of what may still go there
//   clashes(board, i)       the cells that hold the same digit where they must not
//   finished(board, solution)   a Set of the rows, columns and boxes that are done
//   pack(game), unpack(kept)    a running game as plain JSON and back
//
// A mask has bit 0 for the 1 and bit 8 for the 9.

export const N = 9
export const CELLS = N * N
const ALL = 0x1ff

export const rowOf = (i) => (i / N) | 0
export const colOf = (i) => i % N
export const boxOf = (i) => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3)

// r0 to r8, c0 to c8, b0 to b8, with the cells of each.
export const UNITS = [['r', rowOf], ['c', colOf], ['b', boxOf]].flatMap(([kind, of]) => Array.from({ length: N }, (_, n) => ({ key: kind + n, cells: Array.from({ length: CELLS }, (_, i) => i).filter((i) => of(i) === n) })))

const meet = (i, j) => i !== j && (rowOf(i) === rowOf(j) || colOf(i) === colOf(j) || boxOf(i) === boxOf(j))
export const PEERS = Array.from({ length: CELLS }, (_, i) => Array.from({ length: CELLS }, (_, j) => j).filter((j) => meet(i, j)))

export const clashes = (board, i) => (board[i] ? PEERS[i].filter((j) => board[j] === board[i]) : [])

export function candidates(board) {
  return Uint16Array.from(board, (v, i) => (v ? 0 : PEERS[i].reduce((m, j) => (board[j] ? m & ~(1 << (board[j] - 1)) : m), ALL)))
}

export const finished = (board, solution) => new Set(UNITS.filter((u) => u.cells.every((i) => board[i] === solution[i])).map((u) => u.key))

function masksOf(board) {
  const m = { rows: new Uint16Array(N), cols: new Uint16Array(N), boxes: new Uint16Array(N) }
  board.forEach((v, i) => { if (v) flip(m, i, 1 << (v - 1)) })
  return m
}
function flip(m, i, bit) {
  m.rows[rowOf(i)] ^= bit
  m.cols[colOf(i)] ^= bit
  m.boxes[boxOf(i)] ^= bit
}

function shuffle(list, any) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = (any() * (i + 1)) | 0
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Goes through the empty cells and calls `found` for every full board; it ends
// when `found` says true.
function search(board, order, found) {
  const m = masksOf(board)
  const from = (i) => {
    while (i < CELLS && board[i]) i++
    if (i === CELLS) return found()
    const used = m.rows[rowOf(i)] | m.cols[colOf(i)] | m.boxes[boxOf(i)]
    for (const v of order()) {
      const bit = 1 << (v - 1)
      if (used & bit) continue
      board[i] = v
      flip(m, i, bit)
      if (from(i + 1)) return true
      board[i] = 0
      flip(m, i, bit)
    }
    return false
  }
  return from(0)
}

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9]

// Can it be finished by looking alone: a cell where only one digit fits, or a
// digit that fits into only one cell of a row, column or box?
export function plain(puzzle) {
  const board = Int8Array.from(puzzle)
  const set = (i, v) => { if (board[i] || PEERS[i].some((j) => board[j] === v)) return false; board[i] = v; return true }
  for (let found = true; found;) {
    const may = candidates(board)
    found = false
    may.forEach((m, i) => { if (m && !(m & (m - 1)) && set(i, 32 - Math.clz32(m))) found = true })
    for (const { cells } of UNITS) for (let v = 1; v <= N; v++) {
      const at = cells.filter((i) => may[i] & (1 << (v - 1)))
      if (at.length === 1 && set(at[0], v)) found = true
    }
  }
  return board.every(Boolean)
}

export function countSolutions(board, limit = 2) {
  let count = 0
  search(Int8Array.from(board), () => DIGITS, () => ++count >= limit)
  return count
}

const LOOKING = 36 // from this many tiles on, Easy with its 40, no wall needs more than looking

function dig(target, any) {
  const solution = new Int8Array(CELLS)
  search(solution, () => shuffle(DIGITS, any), () => true)
  const puzzle = Int8Array.from(solution)
  let clues = CELLS
  const good = target >= LOOKING ? plain : (board) => countSolutions(board) === 1
  // Clues go in pairs that face each other, while only one solution is left.
  for (const i of shuffle(solution.keys(), any)) {
    if (clues <= target) break
    if (!puzzle[i]) continue
    const mirror = CELLS - 1 - i, pair = [puzzle[i], puzzle[mirror]]
    puzzle[i] = puzzle[mirror] = 0
    if (good(puzzle)) clues -= i === mirror ? 1 : 2
    else [puzzle[i], puzzle[mirror]] = pair
  }
  return { puzzle, solution, clues, target }
}

// One pass stops at whatever number of clues that shuffle allows, often 26 to
// 28, so low targets take the best of a few boards: eight on a slow or busy
// device too, and more while the best has over three clues too many.
export function generatePuzzle(clues, any = Math.random, ms = 500) {
  const until = performance.now() + ms, target = Math.max(17, Math.min(45, clues))
  let best = null, tries = 0
  do {
    const next = dig(target, any)
    if (!best || next.clues < best.clues) best = next
    tries++
  } while (best.clues > best.target && (tries < 8 || performance.now() < until || (best.clues > best.target + 3 && tries < 60)))
  return best
}

// For the worker: a question has no dice in it.
export const deal = (clues) => generatePuzzle(clues)

const DEEP = 100 // moves that can be taken back

export const pack = ({ puzzle, solution, board, notes, past, future, hints, seconds, part }) => ({
  puzzle: puzzle.join(''), solution: solution.join(''), board: board.join(''), notes: [...notes], hints, seconds, part,
  past: past.map((p) => [p.board.join(''), [...p.notes]]), future: future.map((p) => [p.board.join(''), [...p.notes]]),
})

export function unpack(kept) {
  const count = (v) => Number.isInteger(v) && v >= 0
  const cells = (text) => (/^[0-9]{81}$/.test(text) ? Int8Array.from(text, Number) : null)
  const marks = (list) => (Array.isArray(list) && list.length === CELLS && list.every((v) => count(v) && v <= ALL) ? Uint16Array.from(list) : null)
  const steps = (list) => (Array.isArray(list) ? list.slice(0, DEEP).map((p) => ({ board: cells(p?.[0]), notes: marks(p?.[1]) })) : [null])
  const g = { puzzle: cells(kept?.puzzle), solution: cells(kept?.solution), board: cells(kept?.board), notes: marks(kept?.notes), past: steps(kept?.past), future: steps(kept?.future), hints: kept?.hints, seconds: kept?.seconds, part: kept?.part > 0 && kept.part < 3000 ? kept.part : 0 }
  if (!g.puzzle || !g.solution || !g.board || !g.notes || !Number.isInteger(g.hints) || !count(g.seconds)) return null
  const fits = (b) => b && g.puzzle.every((v, i) => !v || (v === b[i] && v === g.solution[i]))
  if (!fits(g.board) || ![...g.past, ...g.future].every((p) => p && p.notes && fits(p.board))) return null
  if (UNITS.some((u) => u.cells.reduce((m, i) => m | (1 << g.solution[i]), 0) !== ALL << 1)) return null
  return g
}

/* ── One game ──────────────────────────────────────── */
export const newGame = ({ puzzle, solution }, { hintBudget = 3, pencilAuto } = {}) => {
  const board = Int8Array.from(puzzle)
  return { puzzle: Int8Array.from(puzzle), solution: Int8Array.from(solution), board, notes: pencilAuto ? candidates(board) : new Uint16Array(CELLS), past: [], future: [], hints: hintBudget, seconds: 0, part: 0 }
}

const step = (g, board, notes) => ({ ...g, board, notes, past: [{ board: g.board, notes: g.notes }, ...g.past].slice(0, DEEP), future: [] })

// A digit into a cell, 0 takes it out; null when nothing changes.
export function put(g, i, v) {
  if (g.puzzle[i] || (g.board[i] === v && !(v === 0 && g.notes[i]))) return null
  const board = Int8Array.from(g.board), notes = Uint16Array.from(g.notes)
  board[i] = v
  notes[i] = 0
  return step(g, board, notes)
}

export function note(g, i, v) {
  if (g.puzzle[i] || g.board[i]) return null
  const notes = Uint16Array.from(g.notes)
  notes[i] ^= 1 << (v - 1)
  return step(g, g.board, notes)
}

// The chosen cell, or the next empty one if that needs no help, or a wrong one.
// Without a limit `hints` goes on below 0: so many more than hintBudget were taken.
export function hint(g, chosen, endless = false) {
  if (g.hints <= 0 && !endless) return null
  const open = chosen >= 0 && !g.puzzle[chosen] && g.board[chosen] !== g.solution[chosen]
  const empty = g.board.findIndex((v) => !v), at = open ? chosen : empty >= 0 ? empty : g.board.findIndex((v, i) => v !== g.solution[i])
  return at < 0 ? null : { at, game: { ...put(g, at, g.solution[at]), hints: g.hints - 1 } }
}

export const forBest = (g) => g.hints >= 0

export function back(g) {
  if (!g.past.length) return null
  const [{ board, notes }, ...past] = g.past
  return { ...g, board, notes, past, future: [{ board: g.board, notes: g.notes }, ...g.future] }
}
export function forth(g) {
  if (!g.future.length) return null
  const [{ board, notes }, ...future] = g.future
  return { ...g, board, notes, future, past: [{ board: g.board, notes: g.notes }, ...g.past] }
}

export const solved = (g) => g.board.every((v, i) => v === g.solution[i])
