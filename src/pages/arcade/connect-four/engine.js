// Connect Four without a picture: the board, who has won, and the computer's
// move. Runs on the page and in think.worker.js.
//
// Negamax with alpha-beta, deeper each round up to the configured depth, the
// centre columns first, and a table of positions already looked at. A win now
// is worth more than a win later.

export const COLS = 7
export const ROWS = 6
export const EMPTY = 0
export const HUMAN = 1
export const AI    = 2

// All 69 four-in-a-row lines pre-computed once. Each entry is an
// array of 4 cell indices (row*COLS + col). Used for both win-detection
// and evaluation — hot path, so caching this is worth ~15% speedup.
const LINES = (() => {
  const lines = []
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (c + 3 < COLS) lines.push([r*COLS+c, r*COLS+c+1, r*COLS+c+2, r*COLS+c+3])
      if (r + 3 < ROWS) lines.push([r*COLS+c, (r+1)*COLS+c, (r+2)*COLS+c, (r+3)*COLS+c])
      if (r + 3 < ROWS && c + 3 < COLS)
        lines.push([r*COLS+c, (r+1)*COLS+c+1, (r+2)*COLS+c+2, (r+3)*COLS+c+3])
      if (r - 3 >= 0 && c + 3 < COLS)
        lines.push([r*COLS+c, (r-1)*COLS+c+1, (r-2)*COLS+c+2, (r-3)*COLS+c+3])
    }
  }
  return lines
})()

export const idx = (r, c) => r * COLS + c
export const emptyBoard = () => new Uint8Array(ROWS * COLS)

// The discs in it, one by one.
export const cellsOf = (board) => Array.from(board, (who, i) => ({ i, who, r: Math.floor(i / COLS), c: i % COLS })).filter((d) => d.who !== EMPTY)

export function nextRow(board, c) {
  for (let r = ROWS - 1; r >= 0; r--) if (board[idx(r, c)] === EMPTY) return r
  return -1
}

export function checkWin(board, player) {
  for (const line of LINES) {
    if (board[line[0]] === player && board[line[1]] === player &&
        board[line[2]] === player && board[line[3]] === player) return line
  }
  return null
}

export function isDraw(board) {
  for (let c = 0; c < COLS; c++) if (board[idx(0, c)] === EMPTY) return false
  return true
}

// Static eval. Positive = AI favoured.
function evaluate(board) {
  let score = 0
  // Centre column bonus — centre touches 4 lines vs 3 for edges.
  for (let r = 0; r < ROWS; r++) {
    const v = board[idx(r, 3)]
    if (v === AI) score += 3
    else if (v === HUMAN) score -= 3
  }
  for (const line of LINES) {
    let ai = 0, human = 0
    for (const i of line) {
      const v = board[i]
      if (v === AI) ai++
      else if (v === HUMAN) human++
    }
    if (ai > 0 && human > 0) continue
    if (ai === 4) return 100000
    if (human === 4) return -100000
    if (ai === 3) score += 50
    else if (ai === 2) score += 10
    else if (human === 3) score -= 60
    else if (human === 2) score -= 10
  }
  return score
}

// Centre-first move ordering.
const MOVE_ORDER = [3, 2, 4, 1, 5, 0, 6]
export function legalCols(board) {
  const out = []
  for (const c of MOVE_ORDER) if (board[idx(0, c)] === EMPTY) out.push(c)
  return out
}

// Negamax + alpha-beta + transposition table. Score is from side-to-move
// perspective (negamax convention). sign = +1 when AI is to move. `skip` is a
// column it does not think of.
function search(board, depth, alpha, beta, sign, tt, skip) {
  const key = board.join('') + sign
  const cached = skip === undefined && tt.get(key)
  if (cached && cached.depth >= depth) {
    if (cached.flag === 0) return cached
    if (cached.flag === 1 && cached.score <= alpha) return cached
    if (cached.flag === 2 && cached.score >= beta) return cached
  }
  if (depth === 0) return { score: evaluate(board) * sign, move: -1, flag: 0 }

  const player = sign === 1 ? AI : HUMAN
  const moves = legalCols(board).filter((c) => c !== skip)
  if (moves.length === 0) return { score: 0, move: -1, flag: 0 }

  let bestScore = -Infinity
  let bestMove = moves[0]
  const alphaOrig = alpha

  for (const c of moves) {
    const r = nextRow(board, c)
    if (r < 0) continue
    board[idx(r, c)] = player
    if (checkWin(board, player)) {
      board[idx(r, c)] = EMPTY
      return { score: 1_000_000 + depth, move: c, flag: 0 }
    }
    const child = search(board, depth - 1, -beta, -alpha, -sign, tt)
    board[idx(r, c)] = EMPTY
    const val = -child.score
    if (val > bestScore) { bestScore = val; bestMove = c }
    if (val > alpha) alpha = val
    if (alpha >= beta) break
  }

  let flag = 0
  if (bestScore <= alphaOrig) flag = 1
  else if (bestScore >= beta) flag = 2
  if (skip === undefined) tt.set(key, { score: bestScore, move: bestMove, depth, flag })
  return { score: bestScore, move: bestMove, flag }
}

// A beginner: takes its four, closes yours, and drops the other discs anywhere
// without making three of them on purpose.
function simply(board, slips, roll, seen) {
  const calm = legalCols(board).filter((c) => { const next = new Uint8Array(board); next[idx(nextRow(board, c), c)] = AI; return !winsIn(next, AI).length })
  const free = calm.length ? calm : legalCols(board), own = winsIn(board, AI), yours = roll * 10 >= slips ? winsIn(board, HUMAN) : []
  const move = own[0] ?? yours[0] ?? free[Math.floor(((roll * 1000) % 1) * free.length)]
  seen?.(move)
  return { move, score: own.length ? 1_000_000 : 0 }
}

// In `slips` of ten turns it overlooks its best column and plays the next best,
// but never when that column makes its four. `roll` (0 to 1) says which turn this
// is. `seen` hears the column it would play after each depth.
export function pickAiMove(board, maxDepth, slips, roll, seen) {
  if (maxDepth < 2) return simply(board, slips, roll, seen)
  const tt = new Map()
  const think = (skip) => {
    let best = { move: 3, score: 0 }
    for (let d = 1; d <= maxDepth; d++) {
      best = search(new Uint8Array(board), d, -Infinity, Infinity, 1, tt, skip)
      seen?.(best.move)
      if (Math.abs(best.score) > 500_000) break
    }
    return best
  }
  const best = think()
  return roll * 10 >= slips || legalCols(board).length < 2 || winsIn(board, AI).length ? best : think(best.move)
}

// The columns in which `player` has four with the next disc.
export function winsIn(board, player) {
  const out = []
  for (let c = 0; c < COLS; c++) {
    const r = nextRow(board, c)
    if (r < 0) continue
    const next = new Uint8Array(board)
    next[idx(r, c)] = player
    if (checkWin(next, player)) out.push(c)
  }
  return out
}

const named = (list) => (list.length === 1 ? `column ${list[0] + 1}` : `columns ${list.slice(0, -1).map((c) => c + 1).join(', ')} and ${list.at(-1) + 1}`)

// One true sentence about the round. `before` is the board before your last
// disc, `col` where that disc went.
export function wordsFor(board, winner, line, before, col) {
  if (winner === -1) return 'All 42 places are full and nobody has four.'
  if (winner === HUMAN) {
    const step = Math.abs(line[1] - line[0]), way = step === 1 ? 'side by side' : step === COLS ? 'on top of each other' : 'on a diagonal'
    return `Four ${way}, with ${board.filter((v) => v === HUMAN).length} discs.`
  }
  const yours = winsIn(before, HUMAN), its = winsIn(before, AI)
  if (yours.length) return `You had four yourself one move earlier, in ${named(yours)}.`
  if (its.length > 1) return `It could finish in ${named(its)}. You can only close one.`
  if (!its.length) return `Your last disc in column ${col + 1} gave it the place above.`
  return its[0] === col ? `You closed ${named(its)}, but the place above it was the next one.` : `It only needed ${named(its)}. That was the one to close.`
}
