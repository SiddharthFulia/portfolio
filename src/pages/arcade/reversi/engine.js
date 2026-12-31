// Reversi without a picture: the board, what may be played, and the computer's
// search. Alpha-beta to the depth of the difficulty, deeper with every round
// until it has looked at enough boards:
//   - weights of the squares (corners +120, their neighbours -40 and -20)
//   - how many moves each side has, and how many stones stand open
//   - with few empty squares left it counts the stones to the very end

export const N = 8
export const EMPTY = 0
export const BLACK = 1 // you: slate
export const WHITE = 2 // the computer: pearl

const DIRS = [
  [-1, -1], [-1, 0], [-1, 1],
  [ 0, -1],          [ 0, 1],
  [ 1, -1], [ 1, 0], [ 1, 1],
]

const POS_TABLE = [
  120,-20, 20,  5,  5, 20,-20,120,
  -20,-40, -5, -5, -5, -5,-40,-20,
   20, -5, 15,  3,  3, 15, -5, 20,
    5, -5,  3,  3,  3,  3, -5,  5,
    5, -5,  3,  3,  3,  3, -5,  5,
   20, -5, 15,  3,  3, 15, -5, 20,
  -20,-40, -5, -5, -5, -5,-40,-20,
  120,-20, 20,  5,  5, 20,-20,120,
]

export function makeBoard() {
  const b = new Uint8Array(N * N)
  b[3 * N + 3] = WHITE
  b[3 * N + 4] = BLACK
  b[4 * N + 3] = BLACK
  b[4 * N + 4] = WHITE
  return b
}

export const idx = (r, c) => r * N + c
export const opp = (p) => p === BLACK ? WHITE : BLACK

function flipsAt(board, r, c, player) {
  if (board[idx(r, c)] !== EMPTY) return []
  const flips = []
  const other = opp(player)
  for (const [dr, dc] of DIRS) {
    const line = []
    let rr = r + dr, cc = c + dc
    while (rr >= 0 && rr < N && cc >= 0 && cc < N && board[idx(rr, cc)] === other) {
      line.push(idx(rr, cc))
      rr += dr; cc += dc
    }
    if (line.length > 0 && rr >= 0 && rr < N && cc >= 0 && cc < N && board[idx(rr, cc)] === player) {
      flips.push(...line)
    }
  }
  return flips
}

export function legalMoves(board, player) {
  const out = []
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (board[idx(r, c)] !== EMPTY) continue
      const f = flipsAt(board, r, c, player)
      if (f.length > 0) out.push({ r, c, i: idx(r, c), flips: f })
    }
  }
  return out
}

export function applyMove(board, move, player) {
  const next = new Uint8Array(board)
  next[move.i] = player
  for (const f of move.flips) next[f] = player
  return next
}

export function countDiscs(board) {
  let b = 0, w = 0, e = 0
  for (let i = 0; i < board.length; i++) {
    if (board[i] === BLACK) b++
    else if (board[i] === WHITE) w++
    else e++
  }
  return { black: b, white: w, empty: e }
}

// Evaluation from WHITE (AI) perspective.
export function evaluate(board, weights) {
  let pos = 0
  let whiteFrontier = 0, blackFrontier = 0
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const i = idx(r, c)
      const v = board[i]
      if (v === EMPTY) continue
      const w = POS_TABLE[i]
      if (v === WHITE) pos += w
      else pos -= w
      let isFrontier = false
      for (const [dr, dc] of DIRS) {
        const nr = r + dr, nc = c + dc
        if (nr < 0 || nr >= N || nc < 0 || nc >= N) continue
        if (board[idx(nr, nc)] === EMPTY) { isFrontier = true; break }
      }
      if (isFrontier) {
        if (v === WHITE) whiteFrontier++
        else blackFrontier++
      }
    }
  }

  const corners = [0, 7, 56, 63]
  let cornerScore = 0
  for (const cIdx of corners) {
    if (board[cIdx] === WHITE) cornerScore += 25
    else if (board[cIdx] === BLACK) cornerScore -= 25
  }

  const wMoves = legalMoves(board, WHITE).length
  const bMoves = legalMoves(board, BLACK).length
  let mobility = 0
  if (wMoves + bMoves > 0) mobility = 100 * (wMoves - bMoves) / (wMoves + bMoves)

  const frontier = -10 * (whiteFrontier - blackFrontier)

  return Math.round((pos + cornerScore) * weights.posWeightMul + mobility * 0.6 * weights.mobilityMul) + frontier
}

function endgameScore(board) {
  const { black, white } = countDiscs(board)
  if (white > black) return 100000 + (white - black)
  if (black > white) return -100000 - (black - white)
  return 0
}

// So many boards at most for one move, whatever the depth. Counted and not timed:
// it plays the same on a slow phone as on a fast PC.
const BOARDS = 12000
const ENOUGH = new Error('enough')
let left = Infinity

// Classic minimax (not negamax — the eval is asymmetric). `look` hears every
// first move that is the best so far, `skip` is a square it does not think of.
export function search(board, depth, alpha, beta, player, weights, look, skip) {
  if (--left < 0) throw ENOUGH
  const moves = legalMoves(board, player).filter((m) => m.i !== skip)
  if (moves.length === 0 && legalMoves(board, opp(player)).length === 0) {
    return { score: endgameScore(board), move: null }
  }
  if (depth === 0) return { score: evaluate(board, weights), move: null }
  // Forced pass.
  if (moves.length === 0) {
    const child = search(board, depth - 1, alpha, beta, opp(player), weights)
    return { score: child.score, move: null }
  }

  // Move ordering: corners → edges → centre.
  moves.sort((a, b) => (POS_TABLE[b.i] - POS_TABLE[a.i]))

  let best = { score: player === WHITE ? -Infinity : Infinity, move: moves[0] }
  for (const m of moves) {
    const next = applyMove(board, m, player)
    const child = search(next, depth - 1, alpha, beta, opp(player), weights)
    if (player === WHITE) {
      if (child.score > best.score) { best = { score: child.score, move: m }; look?.(m.i) }
      if (best.score > alpha) alpha = best.score
    } else {
      if (child.score < best.score) best = { score: child.score, move: m }
      if (best.score < beta) beta = best.score
    }
    if (alpha >= beta) break
  }
  return best
}

const CORNERS = [0, N - 1, N * (N - 1), N * N - 1]

// In `weights.slips` of ten turns it overlooks its best move and plays the next
// best, but never when that is a corner. `roll` (0 to 1) says which turn this is.
export function pickAiMove(board, targetDepth, weights, roll, seen) {
  const { empty } = countDiscs(board), all = legalMoves(board, WHITE)
  const depth = empty <= weights.endgameEmpties ? empty : targetDepth
  const think = (skip) => {
    let best = all.find((m) => m.i !== skip) ?? null
    left = BOARDS
    try {
      // Deeper each round; when it has seen enough, the last finished round decides.
      for (let d = 1; d <= depth; d++) best = search(board, d, -Infinity, Infinity, WHITE, weights, seen, skip).move ?? best
    } catch (e) {
      if (e !== ENOUGH) throw e
    }
    return best
  }
  // A beginner: a corner if there is one, else as many stones as it can turn.
  if (depth < 2) {
    const greedy = [...all].sort((a, b) => CORNERS.includes(b.i) - CORNERS.includes(a.i) || b.flips.length - a.flips.length)
    const [best, next] = greedy
    seen?.(best?.i)
    return next && roll * 10 < weights.slips && !CORNERS.includes(best.i) ? next : best ?? null
  }
  const best = think()
  return all.length < 2 || roll * 10 >= (weights.slips ?? 0) || CORNERS.includes(best.i) ? best : think(best.i)
}

// a1 is the upper left corner, as engraved on the board.
export const nameOf = (i) => `${'abcdefgh'[i % N]}${Math.floor(i / N) + 1}`

// One true thing about a finished game. `moves` are all moves of it:
// { who, i, flips }.
export function wordsFor(board, moves) {
  const { black, white } = countDiscs(board), apart = Math.abs(black - white)
  if (!apart) return 'As many stones for you as for the computer.'
  const winner = black > white ? BLACK : WHITE, you = winner === BLACK
  // One stone turned over moves the result by two.
  if (apart <= 4 && apart % 2 === 0) return `${apart === 2 ? 'One stone' : 'Two stones'} turned the other way and it would be a draw.`
  const corners = [0, N - 1, N * (N - 1), N * N - 1].filter((i) => board[i] === winner).length
  if (corners >= 3) return `${you ? 'You hold' : 'The computer holds'} ${corners === 4 ? 'all four corners' : 'three of the four corners'}.`
  const most = moves.reduce((a, m) => (m.flips.length > (a?.flips.length ?? 0) ? m : a), null)
  if (most) return `The most stones in one move: ${most.flips.length}, by ${most.who === BLACK ? 'you' : 'the computer'} on ${nameOf(most.i)}.`
  return ''
}
