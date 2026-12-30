// The game itself, without a picture and without React, so that
// scripts/test-tetris.mjs can play it. Places are columns and rows of the well,
// the first two rows lie above its mouth. Times are milliseconds.
//
//   s = newGame(cfg)                      step(s, dt, tell)       time goes by
//   shift(s, ±1, tell)  turn(s, ±1, tell)  soft(s, tell)  hard(s, tell)  hold(s, tell)
//
// `tell(what, …)` says what happened: move, turn, soft, drop, rest, lock,
// clear, gone, level, piece, hold, melt, goal, over.
//
// The rotation is the Super Rotation System: four states and, between any two
// of them, five places to try. A T-spin is judged by the four corners around
// the middle of a T that was turned last. Pieces come from a bag of seven.
export const COLS = 10, ROWS = 20, ABOVE = 2, ALL = ROWS + ABOVE

// Cells of each state, from the middle of the piece.
export const SHAPES = {
  I: [[[-1, 0], [0, 0], [1, 0], [2, 0]], [[1, -1], [1, 0], [1, 1], [1, 2]], [[-1, 1], [0, 1], [1, 1], [2, 1]], [[0, -1], [0, 0], [0, 1], [0, 2]]],
  O: Array(4).fill([[0, 0], [1, 0], [0, 1], [1, 1]]),
  T: [[[0, -1], [-1, 0], [0, 0], [1, 0]], [[0, -1], [0, 0], [1, 0], [0, 1]], [[-1, 0], [0, 0], [1, 0], [0, 1]], [[0, -1], [-1, 0], [0, 0], [0, 1]]],
  S: [[[0, -1], [1, -1], [-1, 0], [0, 0]], [[0, -1], [0, 0], [1, 0], [1, 1]], [[0, 0], [1, 0], [-1, 1], [0, 1]], [[-1, -1], [-1, 0], [0, 0], [0, 1]]],
  Z: [[[-1, -1], [0, -1], [0, 0], [1, 0]], [[1, -1], [0, 0], [1, 0], [0, 1]], [[-1, 0], [0, 0], [0, 1], [1, 1]], [[0, -1], [-1, 0], [0, 0], [-1, 1]]],
  L: [[[1, -1], [-1, 0], [0, 0], [1, 0]], [[0, -1], [0, 0], [0, 1], [1, 1]], [[-1, 0], [0, 0], [1, 0], [-1, 1]], [[-1, -1], [0, -1], [0, 0], [0, 1]]],
  J: [[[-1, -1], [-1, 0], [0, 0], [1, 0]], [[0, -1], [1, -1], [0, 0], [0, 1]], [[-1, 0], [0, 0], [1, 0], [1, 1]], [[0, -1], [0, 0], [-1, 1], [0, 1]]],
}
const BAG = ['I', 'O', 'T', 'S', 'Z', 'L', 'J']

const KICKS = {
  '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
}
const KICKS_I = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]], '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]], '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]], '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '3>0': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]], '0>3': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
}

const FALL = [800, 720, 640, 560, 480, 400, 320, 240, 180, 140, 110, 90, 70, 55, 45, 35, 28, 22, 18, 15]
export const fallTime = (level) => FALL[Math.max(0, Math.min(FALL.length - 1, level - 1))]

const PLAIN = [0, 100, 300, 500, 800], SPUN = [400, 800, 1200, 1600], MINI = [100, 200, 400, 0]

export const cellsOf = (p) => SHAPES[p.type][p.rot].map(([dx, dy]) => [p.x + dx, p.y + dy])
export function hits(board, p, ox = 0, oy = 0, rot = p.rot) {
  return SHAPES[p.type][rot].some(([dx, dy]) => {
    const x = p.x + dx + ox, y = p.y + dy + oy
    return x < 0 || x >= COLS || y >= ALL || (y >= 0 && !!board[y][x])
  })
}
export const landsAt = (s) => { let d = 0; while (d < ALL && !hits(s.board, s.piece, 0, d + 1)) d++; return s.piece.y + d }

function shuffle(any) {
  const a = [...BAG]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(any() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
const fresh = (s, type) => { s.rested = 0; return { type, rot: 0, x: 4, y: type === 'I' ? 0 : 1, kick: 0, id: ++s.count } }
const row = () => Array(COLS).fill(null)

export function newGame(cfg, any = Math.random) {
  const level = Math.max(1, Math.min(20, cfg.startLevel || 1))
  const s = {
    cfg, any, count: 0, board: Array.from({ length: ALL }, row), queue: shuffle(any), piece: null, held: null, heldUsed: false,
    score: 0, lines: 0, level, start: level, combo: -1, b2b: false, over: false, clearing: null, last: null,
    fell: 0, rested: 0, fours: 0, longest: 0, melts: cfg.melts ?? 0, won: false,
  }
  s.piece = fresh(s, s.queue.shift())
  return s
}
export const busy = (s) => s.over || !!s.clearing

const next = (s) => {
  while (s.queue.length < 7) s.queue.push(...shuffle(s.any))
  return fresh(s, s.queue.shift())
}
function spawn(s, tell) {
  s.piece = next(s)
  s.heldUsed = false
  s.last = null
  tell('piece')
  room(s, tell)
}
// Without room for the new piece the game is over, unless the furnace still helps:
// then the lowest ten rows melt away. They do not count as filled.
const MELT = 10
function room(s, tell) {
  if (!hits(s.board, s.piece)) return
  if (!s.melts) { s.over = true; tell('over'); return }
  s.melts -= 1
  const rows = Array.from({ length: MELT }, (_, i) => ALL - MELT + i)
  tell('melt', rows, s.melts)
  drop(s, rows)
  tell('gone', rows)
}

export function shift(s, dx, tell) {
  if (busy(s) || hits(s.board, s.piece, dx, 0)) return false
  s.piece.x += dx
  s.last = 'move'
  tell('move', dx)
  return true
}
export function turn(s, dir, tell) {
  if (busy(s)) return false
  const p = s.piece, to = (p.rot + (dir > 0 ? 1 : 3)) % 4, tries = (p.type === 'I' ? KICKS_I : KICKS)[`${p.rot}>${to}`]
  const i = tries.findIndex(([ox, oy]) => !hits(s.board, p, ox, -oy, to))
  if (i < 0) return false
  p.rot = to
  p.x += tries[i][0]
  p.y -= tries[i][1]
  p.kick = i
  s.last = 'turn'
  tell('turn', dir)
  return true
}
export function soft(s, tell) {
  if (busy(s)) return
  if (hits(s.board, s.piece, 0, 1)) { lock(s, tell); return }
  s.piece.y += 1
  s.last = 'move'
  s.score += 1
  tell('soft')
}
export function hard(s, tell) {
  if (busy(s)) return
  const d = landsAt(s) - s.piece.y
  s.piece.y += d
  s.score += d * 2
  if (d > 0) s.last = 'drop' // a T that was spun into place stays a T-spin
  tell('drop', d)
  lock(s, tell)
}
export function hold(s, tell) {
  if (busy(s) || s.heldUsed) return false
  const { type } = s.piece
  s.piece = s.held ? fresh(s, s.held) : next(s)
  s.held = type
  s.heldUsed = true
  s.last = null
  tell('hold')
  room(s, tell)
  return true
}

// 0 no T-spin, 1 a mini, 2 a full one.
function spin(s) {
  const { type, x, y, rot, kick } = s.piece
  if (type !== 'T' || s.last !== 'turn') return 0
  const full = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([dx, dy]) => x + dx < 0 || x + dx >= COLS || y + dy < 0 || y + dy >= ALL || !!s.board[y + dy][x + dx])
  if (full.filter(Boolean).length < 3) return 0
  const nose = [[0, 1], [1, 3], [2, 3], [0, 2]][rot]
  return nose.every((i) => full[i]) || kick === 4 ? 2 : 1
}

// Each cell knows which neighbours belong to the same piece: 1 above, 2 right,
// 4 below, 8 left. The picture draws them as one body of glass.
export function linksOf(cells, x, y) {
  const has = (cx, cy) => cells.some(([a, b]) => a === cx && b === cy)
  return (has(x, y - 1) && 1) | (has(x + 1, y) && 2) | (has(x, y + 1) && 4) | (has(x - 1, y) && 8)
}

function lock(s, tell) {
  const cells = cellsOf(s.piece), { type, id } = s.piece
  for (const [x, y] of cells) if (y >= 0) s.board[y][x] = { type, id, links: linksOf(cells, x, y) }
  const tSpin = spin(s), rows = []
  s.board.forEach((r, y) => { if (r.every(Boolean)) rows.push(y) })
  tell('lock', cells, rows.length)

  const n = rows.length, base = (tSpin === 2 ? SPUN : tSpin === 1 ? MINI : PLAIN)[n], hardOne = n === 4 || (tSpin && n > 0)
  const again = s.b2b && (n === 4 || tSpin > 0)
  let won = (base + (again ? Math.floor(base * 0.5) : 0)) * s.level
  if (n) {
    s.b2b = !!hardOne
    s.combo += 1
    s.longest = Math.max(s.longest, s.combo + 1)
    if (n === 4) s.fours += 1
    won += 50 * s.combo * s.level
  } else s.combo = -1
  s.score += won
  if (!n && !tSpin) { spawn(s, tell); return }
  if (n) { const all = s.cfg.clearDelay ?? 200; s.clearing = { rows, all, left: all } }
  tell('clear', { rows, won, tSpin, again: again && base > 0, combo: s.combo, cells })
  if (!n) spawn(s, tell)
}

// Rows leave, what stood on them comes down.
function drop(s, rows) {
  for (const y of rows) {
    // What stood on a row or hung under it is cut there.
    s.board[y - 1]?.forEach((c) => { if (c) c.links &= ~4 })
    s.board[y + 1]?.forEach((c) => { if (c) c.links &= ~1 })
  }
  for (const y of rows) { s.board.splice(y, 1); s.board.unshift(row()) }
}

function clear(s, tell) {
  const { rows } = s.clearing
  s.clearing = null
  drop(s, rows)
  s.lines += rows.length
  tell('gone', rows)
  const level = s.start + Math.floor(s.lines / 10)
  if (level > s.level) { s.level = level; tell('level', level) }
  spawn(s, tell)
  if (!s.won && !s.over && s.lines >= (s.cfg.goal ?? Infinity)) { s.won = true; tell('goal') }
}

export function step(s, dt, tell) {
  if (s.over) return
  if (s.clearing) {
    s.clearing.left -= dt
    if (s.clearing.left <= 0) clear(s, tell)
    return
  }
  if (hits(s.board, s.piece, 0, 1)) {
    s.fell = 0
    s.rested += dt
    if (s.rested >= (s.cfg.lockDelay ?? 500)) { s.rested = 0; lock(s, tell) }
    return
  }
  s.rested = 0
  s.fell += dt
  const g = fallTime(s.level)
  while (s.fell >= g && !hits(s.board, s.piece, 0, 1)) { s.fell -= g; s.piece.y += 1; s.last = 'move' }
  if (hits(s.board, s.piece, 0, 1)) tell('rest')
}
