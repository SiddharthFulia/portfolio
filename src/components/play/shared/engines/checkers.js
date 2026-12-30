// Checkers (English draughts) without a picture: eight by eight squares, twelve
// pieces on each side.
//
//   * Pieces move on the dark squares, one step forward at an angle; kings also back.
//   * Who can jump must jump, and goes on as long as the same piece can.
//   * A piece that reaches the far row is crowned, and its move ends there.
//
// The computer searches the tree of moves (alpha-beta) and counts pieces, kings,
// how far the pieces have come and the middle of the board.

export const N = 8
export const EMPTY = 0
export const HUMAN_MAN  = 1
export const HUMAN_KING = 2
export const AI_MAN     = 3
export const AI_KING    = 4

export const isHuman = (v) => v === HUMAN_MAN || v === HUMAN_KING
export const isAI    = (v) => v === AI_MAN    || v === AI_KING
export const isKing  = (v) => v === HUMAN_KING || v === AI_KING
export const owner   = (v) => isHuman(v) ? 'human' : isAI(v) ? 'ai' : null

const DIRS_HUMAN = [[-1, -1], [-1, 1]]
const DIRS_AI    = [[ 1, -1], [ 1, 1]]
const DIRS_ALL   = [[-1, -1], [-1, 1], [ 1, -1], [ 1, 1]]

const idx = (r, c) => r * N + c
const inBounds = (r, c) => r >= 0 && r < N && c >= 0 && c < N

export function initialBoard() {
  const b = new Uint8Array(N * N)
  // AI (top) on rows 0..2, on dark squares (r+c) is odd.
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < N; c++) if ((r + c) % 2 === 1) b[idx(r, c)] = AI_MAN
  // Human (bottom) on rows 5..7.
  for (let r = 5; r < N; r++)
    for (let c = 0; c < N; c++) if ((r + c) % 2 === 1) b[idx(r, c)] = HUMAN_MAN
  return b
}

function dirsFor(v) {
  if (isKing(v)) return DIRS_ALL
  if (v === HUMAN_MAN) return DIRS_HUMAN
  if (v === AI_MAN)    return DIRS_AI
  return []
}

// All legal moves for `side`. Each move: { from, path, captures, becomesKing }.
// If ANY capture exists for the side, only captures are returned (forced-capture rule).
// `rules.forcedCapture` / `rules.multiJump` (Custom mode) relax that.
export function legalMoves(board, side, rules) {
  const captures = []
  const quiet = []
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const v = board[idx(r, c)]
      if (v === EMPTY) continue
      if (owner(v) !== side) continue
      const chains = findCaptureChains(board, r, c, v, [], new Set(), rules.multiJump, idx(r, c))
      if (chains.length > 0) {
        for (const ch of chains) {
          captures.push({ from: idx(r, c), path: ch.path, captures: ch.caps, becomesKing: ch.becomesKing })
        }
        if (rules.forcedCapture) continue
      }
      for (const [dr, dc] of dirsFor(v)) {
        const nr = r + dr, nc = c + dc
        if (!inBounds(nr, nc)) continue
        if (board[idx(nr, nc)] !== EMPTY) continue
        const becomesKing = (v === HUMAN_MAN && nr === 0) || (v === AI_MAN && nr === N - 1)
        quiet.push({ from: idx(r, c), path: [idx(nr, nc)], captures: [], becomesKing })
      }
    }
  }
  if (rules.forcedCapture) return captures.length > 0 ? captures : quiet
  return [...captures, ...quiet]
}

// Every way to go on jumping. `start` is where the piece stood: it is free by
// then, so a king can jump in a circle back to it.
function findCaptureChains(board, r, c, piece, pathSoFar, capsSoFar, multiJump, start) {
  const results = []
  const dirs = dirsFor(piece)
  let extended = false
  for (const [dr, dc] of dirs) {
    const mr = r + dr, mc = c + dc
    const lr = r + 2 * dr, lc = c + 2 * dc
    if (!inBounds(lr, lc)) continue
    const midIdx = idx(mr, mc)
    if (capsSoFar.has(midIdx)) continue
    const mid = board[midIdx]
    if (mid === EMPTY) continue
    if (owner(mid) === owner(piece)) continue
    if (board[idx(lr, lc)] !== EMPTY && idx(lr, lc) !== start) continue
    extended = true
    const newCaps = new Set(capsSoFar); newCaps.add(midIdx)
    const newPath = [...pathSoFar, idx(lr, lc)]
    let nextPiece = piece
    let becameKing = false
    if (piece === HUMAN_MAN && lr === 0) { nextPiece = HUMAN_KING; becameKing = true }
    if (piece === AI_MAN    && lr === N - 1) { nextPiece = AI_KING; becameKing = true }
    if (becameKing || !multiJump) {
      results.push({ path: newPath, caps: [...newCaps], becomesKing: becameKing })
      continue
    }
    const sub = findCaptureChains(board, lr, lc, nextPiece, newPath, newCaps, multiJump, start)
    if (sub.length === 0) {
      results.push({ path: newPath, caps: [...newCaps], becomesKing: false })
    } else {
      results.push(...sub)
    }
  }
  if (!extended && pathSoFar.length === 0) return []
  return results
}

export function applyMove(board, move) {
  const next = new Uint8Array(board)
  const from = move.from
  const to = move.path[move.path.length - 1]
  let piece = next[from]
  next[from] = EMPTY
  for (const c of move.captures) next[c] = EMPTY
  const toR = Math.floor(to / N)
  if (piece === HUMAN_MAN && toR === 0) piece = HUMAN_KING
  if (piece === AI_MAN    && toR === N - 1) piece = AI_KING
  next[to] = piece
  return next
}

export function countPieces(board) {
  let hMen = 0, hKing = 0, aMen = 0, aKing = 0
  for (let i = 0; i < board.length; i++) {
    const v = board[i]
    if (v === HUMAN_MAN) hMen++
    else if (v === HUMAN_KING) hKing++
    else if (v === AI_MAN) aMen++
    else if (v === AI_KING) aKing++
  }
  return { hMen, hKing, aMen, aKing }
}

// Eval from AI perspective.
export function evaluate(board, rules) {
  const king = rules.kingValue * 100
  let score = 0
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const v = board[idx(r, c)]
      if (v === EMPTY) continue
      const centre = 4 - Math.abs(3.5 - c) - Math.abs(3.5 - r) * 0.5
      if (v === AI_MAN)         score += 100 + r * 3 + centre
      else if (v === AI_KING)   score += king + centre
      else if (v === HUMAN_MAN) score -= 100 + (N - 1 - r) * 3 + centre
      else if (v === HUMAN_KING) score -= king + centre
    }
  }
  return score
}

const OUT_OF_TIME = new Error('out of time')
let deadline = Infinity

export function search(board, depth, alpha, beta, side, rules, seen) {
  if (depth > 1 && deadline !== Infinity && performance.now() > deadline) throw OUT_OF_TIME
  const moves = legalMoves(board, side, rules)
  if (moves.length === 0) {
    return { score: side === 'ai' ? -100000 - depth : 100000 + depth, move: null }
  }
  if (depth === 0) return { score: evaluate(board, rules), move: null }
  moves.sort((a, b) => b.captures.length - a.captures.length)
  let best = { score: side === 'ai' ? -Infinity : Infinity, move: moves[0] }
  for (const m of moves) {
    const next = applyMove(board, m)
    const child = search(next, depth - 1, alpha, beta, side === 'ai' ? 'human' : 'ai', rules)
    if (side === 'ai') {
      if (child.score > best.score) { best = { score: child.score, move: m }; seen?.(m.from) }
      if (best.score > alpha) alpha = best.score
    } else {
      if (child.score < best.score) best = { score: child.score, move: m }
      if (best.score < beta) beta = best.score
    }
    if (alpha >= beta) break
  }
  return best
}

// `seen` hears which piece the search likes best so far.
export function pickAiMove(board, depth, rules, seen) {
  const r = search(board, depth, -Infinity, Infinity, 'ai', rules, seen)
  return r.move
}

// The same with a time limit: deeper each round until `until`, a moment of
// performance.now(). The last finished round decides.
export function pickMoveBefore(until, board, depth, rules) {
  let best = pickAiMove(board, 1, rules)
  deadline = until
  try {
    for (let d = 2; d <= depth; d++) best = pickAiMove(board, d, rules)
  } catch (e) {
    if (e !== OUT_OF_TIME) throw e
  } finally { deadline = Infinity }
  return best
}

// Forty moves of each side in which nothing was taken and only kings moved: a draw.
export const DRAW_AFTER = 80
export const isDraw = (moves) => moves.length >= DRAW_AFTER && moves.slice(-DRAW_AFTER).every((m) => m.king && !m.taken.length)

// 'a8' is the upper left square, 'h1' the lower right one.
export const nameOf = (i) => 'abcdefgh'[i % N] + (N - Math.floor(i / N))

const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const pieces = (n) => `${NUMBERS[n]} ${n === 1 ? 'piece' : 'pieces'}`

// One true thing about the game that has just ended. `moves` are { side, taken }.
export function wordsFor(board, moves, winner) {
  const { hMen, hKing, aMen, aKing } = countPieces(board), best = (side) => moves.reduce((m, x) => (x.side === side ? Math.max(m, x.taken.length) : m), 0)
  if (winner === 'draw') return 'Forty moves on both sides without a jump and without a step of a plain piece.'
  const most = best(winner), left = winner === 'human' ? aMen + aKing : hMen + hKing
  if (left > 0) return winner === 'human' ? `The computer still has ${pieces(left)}, but none of them can move.` : `You still have ${pieces(left)}, but none of them can move.`
  if (most > 1) return winner === 'human' ? `Your best move took ${pieces(most)} at once.` : `Its best move took ${pieces(most)} at once.`
  const kept = winner === 'human' ? hMen + hKing : aMen + aKing, crowns = winner === 'human' ? hKing : aKing
  return `${winner === 'human' ? 'You have' : 'The computer has'} ${pieces(kept)} left${crowns ? `, ${NUMBERS[crowns]} of them crowned` : ''}.`
}
