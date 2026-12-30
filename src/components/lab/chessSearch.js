// The chess engine without its board: rules, evaluation and search. Nothing in
// here touches the page, so scripts/test-chess-engine.mjs can check it alone.

// ─── Constants ───────────────────────────────────────────────────────────────

const WHITE = 0, BLACK = 1
const EMPTY = 0, PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6
const OFF = -1 // off-board sentinel

const PIECE_CHARS_W = { [PAWN]: '♙', [KNIGHT]: '♘', [BISHOP]: '♗', [ROOK]: '♖', [QUEEN]: '♕', [KING]: '♔' }
// \uFE0E: phones would show this one, and only this one, as an emoji.
const PIECE_CHARS_B = { [PAWN]: '♟\uFE0E', [KNIGHT]: '♞', [BISHOP]: '♝', [ROOK]: '♜', [QUEEN]: '♛', [KING]: '♚' }
const PIECE_NAMES = { [PAWN]: '', [KNIGHT]: 'N', [BISHOP]: 'B', [ROOK]: 'R', [QUEEN]: 'Q', [KING]: 'K' }

// Material values (centipawns)
const PIECE_VAL = { [PAWN]: 100, [KNIGHT]: 320, [BISHOP]: 330, [ROOK]: 500, [QUEEN]: 900, [KING]: 20000 }

// 10x12 mailbox (maps 8x8 index to 10x12 index and back)
const SQ120 = [] // 64 -> 120
const SQ64  = [] // 120 -> 64

function initMailbox() {
  for (let i = 0; i < 120; i++) SQ64[i] = -1
  let sq64 = 0
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const sq120 = (r + 2) * 10 + f + 1
      SQ120[sq64] = sq120
      SQ64[sq120] = sq64
      sq64++
    }
  }
}
initMailbox()

// Direction offsets in 10x12
const KNIGHT_OFFSETS = [-21, -19, -12, -8, 8, 12, 19, 21]
const BISHOP_OFFSETS = [-11, -9, 9, 11]
const ROOK_OFFSETS   = [-10, -1, 1, 10]
const QUEEN_OFFSETS  = [-11, -9, 9, 11, -10, -1, 1, 10]
const KING_OFFSETS   = [-11, -9, 9, 11, -10, -1, 1, 10]

// Piece-Square Tables (from white's perspective, index 0 = a8)
// Flipped for black at evaluation time
const PST = {
  [PAWN]: [
     0,  0,  0,  0,  0,  0,  0,  0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
     5,  5, 10, 25, 25, 10,  5,  5,
     0,  0,  0, 20, 20,  0,  0,  0,
     5, -5,-10,  0,  0,-10, -5,  5,
     5, 10, 10,-20,-20, 10, 10,  5,
     0,  0,  0,  0,  0,  0,  0,  0,
  ],
  [KNIGHT]: [
   -50,-40,-30,-30,-30,-30,-40,-50,
   -40,-20,  0,  0,  0,  0,-20,-40,
   -30,  0, 10, 15, 15, 10,  0,-30,
   -30,  5, 15, 20, 20, 15,  5,-30,
   -30,  0, 15, 20, 20, 15,  0,-30,
   -30,  5, 10, 15, 15, 10,  5,-30,
   -40,-20,  0,  5,  5,  0,-20,-40,
   -50,-40,-30,-30,-30,-30,-40,-50,
  ],
  [BISHOP]: [
   -20,-10,-10,-10,-10,-10,-10,-20,
   -10,  0,  0,  0,  0,  0,  0,-10,
   -10,  0, 10, 10, 10, 10,  0,-10,
   -10,  5,  5, 10, 10,  5,  5,-10,
   -10,  0,  5, 10, 10,  5,  0,-10,
   -10, 10,  5, 10, 10,  5, 10,-10,
   -10,  5,  0,  0,  0,  0,  5,-10,
   -20,-10,-10,-10,-10,-10,-10,-20,
  ],
  [ROOK]: [
     0,  0,  0,  0,  0,  0,  0,  0,
     5, 10, 10, 10, 10, 10, 10,  5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
     0,  0,  0,  5,  5,  0,  0,  0,
  ],
  [QUEEN]: [
   -20,-10,-10, -5, -5,-10,-10,-20,
   -10,  0,  0,  0,  0,  0,  0,-10,
   -10,  0,  5,  5,  5,  5,  0,-10,
    -5,  0,  5,  5,  5,  5,  0, -5,
     0,  0,  5,  5,  5,  5,  0, -5,
   -10,  5,  5,  5,  5,  5,  0,-10,
   -10,  0,  5,  0,  0,  0,  0,-10,
   -20,-10,-10, -5, -5,-10,-10,-20,
  ],
  [KING]: [
   -30,-40,-40,-50,-50,-40,-40,-30,
   -30,-40,-40,-50,-50,-40,-40,-30,
   -30,-40,-40,-50,-50,-40,-40,-30,
   -30,-40,-40,-50,-50,-40,-40,-30,
   -20,-30,-30,-40,-40,-30,-30,-20,
   -10,-20,-20,-20,-20,-20,-20,-10,
    20, 20,  0,  0,  0,  0, 20, 20,
    20, 30, 10,  0,  0, 10, 30, 20,
  ],
}

// ─── Board State ─────────────────────────────────────────────────────────────

function createBoard() {
  // 10x12 board array
  const board = new Array(120).fill(OFF)
  // Mark valid squares
  for (let i = 0; i < 64; i++) board[SQ120[i]] = EMPTY

  const colors = new Array(120).fill(-1)

  // Place pieces
  const backRank = [ROOK, KNIGHT, BISHOP, QUEEN, KING, BISHOP, KNIGHT, ROOK]

  for (let f = 0; f < 8; f++) {
    // Black back rank (rank 8 = row 0)
    const bBack = SQ120[f]
    board[bBack] = backRank[f]
    colors[bBack] = BLACK
    // Black pawns (rank 7 = row 1)
    const bPawn = SQ120[8 + f]
    board[bPawn] = PAWN
    colors[bPawn] = BLACK
    // White pawns (rank 2 = row 6)
    const wPawn = SQ120[48 + f]
    board[wPawn] = PAWN
    colors[wPawn] = WHITE
    // White back rank (rank 1 = row 7)
    const wBack = SQ120[56 + f]
    board[wBack] = backRank[f]
    colors[wBack] = WHITE
  }

  return {
    board: board,
    colors: colors,
    side: WHITE,
    castlePerm: 0b1111, // KQkq
    enPas: -1,
    halfMove: 0,
    history: [],       // array of move-undo data
    moveList: [],      // algebraic move list for display
    captured: { [WHITE]: [], [BLACK]: [] },
    // Map<positionKey, count> — used to detect threefold repetition.
    // A position key encodes board layout + side-to-move + castle rights +
    // en-passant target, matching FIDE's repetition definition (same
    // position with same player to move, same castling availability, and
    // same en-passant possibilities counts as a repetition).
    posCounts: new Map(),
  }
}

// Build the canonical FEN-style key for a position. Used as Map key in
// posCounts. We don't include halfMove / fullMove counters since FIDE
// repetition rule ignores them — repeated positions count as draw even
// with different clocks.
// Track how often the current position has occurred (threefold repetition).
function countPosition(state, delta) {
  const key = positionKey(state)
  state.posCounts.set(key, Math.max(0, (state.posCounts.get(key) || 0) + delta))
}

function positionKey(state) {
  // 64-char piece layout. Lowercase for black, uppercase for white.
  // EMPTY squares emit a dot (cheaper than RLE for a memoized key).
  const glyphs = ['.', 'P', 'N', 'B', 'R', 'Q', 'K']
  let board = ''
  for (let i = 0; i < 64; i++) {
    const sq = SQ120[i]
    const p = state.board[sq]
    if (p === EMPTY) { board += '.'; continue }
    const g = glyphs[p] || '?'
    board += state.colors[sq] === BLACK ? g.toLowerCase() : g
  }
  return `${board}|${state.side}|${state.castlePerm}|${state.enPas}`
}

// Castle permission bits
const WK_CASTLE = 0b0001
const WQ_CASTLE = 0b0010
const BK_CASTLE = 0b0100
const BQ_CASTLE = 0b1000

// Squares
const E1 = SQ120[60], G1 = SQ120[62], C1 = SQ120[58], F1 = SQ120[61], D1 = SQ120[59]
const A1 = SQ120[56], H1 = SQ120[63]
const E8 = SQ120[4],  G8 = SQ120[6],  C8 = SQ120[2],  F8 = SQ120[5],  D8 = SQ120[3]
const A8 = SQ120[0],  H8 = SQ120[7]

// Castle rook squares for updating permissions
const CASTLE_MASK = new Array(120).fill(0b1111)
CASTLE_MASK[E1] = 0b1100 // moving king loses both
CASTLE_MASK[A1] = 0b1101 // a1 rook => lose Q-side
CASTLE_MASK[H1] = 0b1110 // h1 rook => lose K-side
CASTLE_MASK[E8] = 0b0011
CASTLE_MASK[A8] = 0b0111
CASTLE_MASK[H8] = 0b1011

// ─── Move Generation ─────────────────────────────────────────────────────────

// Move encoding: { from, to, captured, promoted, flag }
// flags: 0=normal, 1=en passant, 2=castle, 3=pawn double

function isOnBoard(sq120) {
  return SQ64[sq120] !== -1 && SQ64[sq120] !== undefined
}

function isSquareAttacked(state, sq, bySide) {
  const { board, colors } = state

  // Pawn attacks
  // White pawn at P attacks P-11 and P-9 (diagonally up)
  // So sq is attacked by WHITE pawn if there's one at sq+11 or sq+9
  if (bySide === WHITE) {
    if (isOnBoard(sq + 11) && board[sq + 11] === PAWN && colors[sq + 11] === WHITE) return true
    if (isOnBoard(sq + 9)  && board[sq + 9]  === PAWN && colors[sq + 9]  === WHITE) return true
  } else {
    // Black pawn at P attacks P+9 and P+11 (diagonally down)
    // So sq is attacked by BLACK pawn if there's one at sq-9 or sq-11
    if (isOnBoard(sq - 9)  && board[sq - 9]  === PAWN && colors[sq - 9]  === BLACK) return true
    if (isOnBoard(sq - 11) && board[sq - 11] === PAWN && colors[sq - 11] === BLACK) return true
  }

  // Knight attacks
  for (const off of KNIGHT_OFFSETS) {
    const t = sq + off
    if (isOnBoard(t) && board[t] === KNIGHT && colors[t] === bySide) return true
  }

  // King attacks
  for (const off of KING_OFFSETS) {
    const t = sq + off
    if (isOnBoard(t) && board[t] === KING && colors[t] === bySide) return true
  }

  // Bishop/Queen (diagonal)
  for (const off of BISHOP_OFFSETS) {
    let t = sq + off
    while (isOnBoard(t)) {
      if (board[t] !== EMPTY) {
        if (colors[t] === bySide && (board[t] === BISHOP || board[t] === QUEEN)) return true
        break
      }
      t += off
    }
  }

  // Rook/Queen (straight)
  for (const off of ROOK_OFFSETS) {
    let t = sq + off
    while (isOnBoard(t)) {
      if (board[t] !== EMPTY) {
        if (colors[t] === bySide && (board[t] === ROOK || board[t] === QUEEN)) return true
        break
      }
      t += off
    }
  }

  return false
}

function findKing(state, side) {
  for (let i = 0; i < 64; i++) {
    const sq = SQ120[i]
    if (state.board[sq] === KING && state.colors[sq] === side) return sq
  }
  return -1
}

function generatePseudoMoves(state) {
  const { board, colors, side, castlePerm, enPas } = state
  const moves = []
  const enemy = 1 - side

  for (let i = 0; i < 64; i++) {
    const from = SQ120[i]
    if (board[from] === EMPTY || colors[from] !== side) continue
    const piece = board[from]

    if (piece === PAWN) {
      const dir = side === WHITE ? -10 : 10
      const startRank = side === WHITE ? 6 : 1 // row in 8x8
      const promoRank = side === WHITE ? 0 : 7

      // Single push
      const fwd = from + dir
      if (isOnBoard(fwd) && board[fwd] === EMPTY) {
        const toRow = Math.floor(SQ64[fwd] / 8)
        if (toRow === promoRank) {
          for (const pr of [QUEEN, ROOK, BISHOP, KNIGHT])
            moves.push({ from, to: fwd, captured: EMPTY, promoted: pr, flag: 0 })
        } else {
          moves.push({ from, to: fwd, captured: EMPTY, promoted: 0, flag: 0 })
          // Double push
          const fromRow = Math.floor(SQ64[from] / 8)
          if (fromRow === startRank) {
            const fwd2 = fwd + dir
            if (isOnBoard(fwd2) && board[fwd2] === EMPTY) {
              moves.push({ from, to: fwd2, captured: EMPTY, promoted: 0, flag: 3 })
            }
          }
        }
      }

      // Captures
      const capDirs = side === WHITE ? [-11, -9] : [9, 11]
      for (const cd of capDirs) {
        const t = from + cd
        if (!isOnBoard(t)) continue
        if (board[t] !== EMPTY && colors[t] === enemy) {
          const toRow = Math.floor(SQ64[t] / 8)
          if (toRow === promoRank) {
            for (const pr of [QUEEN, ROOK, BISHOP, KNIGHT])
              moves.push({ from, to: t, captured: board[t], promoted: pr, flag: 0 })
          } else {
            moves.push({ from, to: t, captured: board[t], promoted: 0, flag: 0 })
          }
        }
        // En passant
        if (t === enPas) {
          moves.push({ from, to: t, captured: PAWN, promoted: 0, flag: 1 })
        }
      }

    } else if (piece === KNIGHT) {
      for (const off of KNIGHT_OFFSETS) {
        const t = from + off
        if (!isOnBoard(t)) continue
        if (board[t] === EMPTY) {
          moves.push({ from, to: t, captured: EMPTY, promoted: 0, flag: 0 })
        } else if (colors[t] === enemy) {
          moves.push({ from, to: t, captured: board[t], promoted: 0, flag: 0 })
        }
      }

    } else if (piece === KING) {
      for (const off of KING_OFFSETS) {
        const t = from + off
        if (!isOnBoard(t)) continue
        if (board[t] === EMPTY) {
          moves.push({ from, to: t, captured: EMPTY, promoted: 0, flag: 0 })
        } else if (colors[t] === enemy) {
          moves.push({ from, to: t, captured: board[t], promoted: 0, flag: 0 })
        }
      }

      // Castling
      if (side === WHITE && from === E1) {
        if ((castlePerm & WK_CASTLE) && board[F1] === EMPTY && board[G1] === EMPTY) {
          if (!isSquareAttacked(state, E1, BLACK) && !isSquareAttacked(state, F1, BLACK) && !isSquareAttacked(state, G1, BLACK)) {
            moves.push({ from: E1, to: G1, captured: EMPTY, promoted: 0, flag: 2 })
          }
        }
        if ((castlePerm & WQ_CASTLE) && board[D1] === EMPTY && board[C1] === EMPTY && board[SQ120[57]] === EMPTY) {
          if (!isSquareAttacked(state, E1, BLACK) && !isSquareAttacked(state, D1, BLACK) && !isSquareAttacked(state, C1, BLACK)) {
            moves.push({ from: E1, to: C1, captured: EMPTY, promoted: 0, flag: 2 })
          }
        }
      }
      if (side === BLACK && from === E8) {
        if ((castlePerm & BK_CASTLE) && board[F8] === EMPTY && board[G8] === EMPTY) {
          if (!isSquareAttacked(state, E8, WHITE) && !isSquareAttacked(state, F8, WHITE) && !isSquareAttacked(state, G8, WHITE)) {
            moves.push({ from: E8, to: G8, captured: EMPTY, promoted: 0, flag: 2 })
          }
        }
        if ((castlePerm & BQ_CASTLE) && board[D8] === EMPTY && board[C8] === EMPTY && board[SQ120[1]] === EMPTY) {
          if (!isSquareAttacked(state, E8, WHITE) && !isSquareAttacked(state, D8, WHITE) && !isSquareAttacked(state, C8, WHITE)) {
            moves.push({ from: E8, to: C8, captured: EMPTY, promoted: 0, flag: 2 })
          }
        }
      }

    } else {
      // Sliding pieces: bishop, rook, queen
      const offsets = piece === BISHOP ? BISHOP_OFFSETS
                    : piece === ROOK   ? ROOK_OFFSETS
                    : QUEEN_OFFSETS

      for (const off of offsets) {
        let t = from + off
        while (isOnBoard(t)) {
          if (board[t] === EMPTY) {
            moves.push({ from, to: t, captured: EMPTY, promoted: 0, flag: 0 })
          } else {
            if (colors[t] === enemy) {
              moves.push({ from, to: t, captured: board[t], promoted: 0, flag: 0 })
            }
            break
          }
          t += off
        }
      }
    }
  }

  return moves
}

function makeMove(state, move) {
  const { board, colors, side } = state
  const { from, to, captured, promoted, flag } = move

  // Save undo info
  const undo = {
    move,
    castlePerm: state.castlePerm,
    enPas: state.enPas,
    halfMove: state.halfMove,
  }

  // En passant capture — remove the actual pawn
  if (flag === 1) {
    const epCapSq = side === WHITE ? to + 10 : to - 10
    board[epCapSq] = EMPTY
    colors[epCapSq] = -1
  }

  // Castling — move the rook
  if (flag === 2) {
    if (to === G1) { board[H1] = EMPTY; colors[H1] = -1; board[F1] = ROOK; colors[F1] = WHITE }
    if (to === C1) { board[A1] = EMPTY; colors[A1] = -1; board[D1] = ROOK; colors[D1] = WHITE }
    if (to === G8) { board[H8] = EMPTY; colors[H8] = -1; board[F8] = ROOK; colors[F8] = BLACK }
    if (to === C8) { board[A8] = EMPTY; colors[A8] = -1; board[D8] = ROOK; colors[D8] = BLACK }
  }

  // Update castle permissions
  state.castlePerm &= CASTLE_MASK[from]
  state.castlePerm &= CASTLE_MASK[to]

  // En passant square
  state.enPas = -1
  if (flag === 3) {
    state.enPas = from + (side === WHITE ? -10 : 10)
  }

  // Move piece
  board[to] = promoted || board[from]
  colors[to] = side
  board[from] = EMPTY
  colors[from] = -1

  // Half move clock
  if (board[to] === PAWN || captured !== EMPTY) {
    state.halfMove = 0
  } else {
    state.halfMove++
  }

  state.side = 1 - side
  state.history.push(undo)

  return undo
}

function undoMove(state, undo) {
  const { move } = undo
  const { from, to, captured, promoted, flag } = move

  state.side = 1 - state.side
  const side = state.side

  // Move piece back
  state.board[from] = promoted ? PAWN : state.board[to]
  state.colors[from] = side
  state.board[to] = EMPTY
  state.colors[to] = -1

  // Restore captured piece
  if (flag === 1) {
    // En passant — put pawn back
    const epCapSq = side === WHITE ? to + 10 : to - 10
    state.board[epCapSq] = PAWN
    state.colors[epCapSq] = 1 - side
  } else if (captured !== EMPTY) {
    state.board[to] = captured
    state.colors[to] = 1 - side
  }

  // Undo castling rook
  if (flag === 2) {
    if (to === G1) { state.board[F1] = EMPTY; state.colors[F1] = -1; state.board[H1] = ROOK; state.colors[H1] = WHITE }
    if (to === C1) { state.board[D1] = EMPTY; state.colors[D1] = -1; state.board[A1] = ROOK; state.colors[A1] = WHITE }
    if (to === G8) { state.board[F8] = EMPTY; state.colors[F8] = -1; state.board[H8] = ROOK; state.colors[H8] = BLACK }
    if (to === C8) { state.board[D8] = EMPTY; state.colors[D8] = -1; state.board[A8] = ROOK; state.colors[A8] = BLACK }
  }

  state.castlePerm = undo.castlePerm
  state.enPas = undo.enPas
  state.halfMove = undo.halfMove
  state.history.pop()
}

function generateLegalMoves(state) {
  const pseudo = generatePseudoMoves(state)
  const legal = []
  const side = state.side

  for (const move of pseudo) {
    const undo = makeMove(state, move)
    const kingSq = findKing(state, side)
    if (kingSq !== -1 && !isSquareAttacked(state, kingSq, 1 - side)) {
      legal.push(move)
    }
    undoMove(state, undo)
  }

  return legal
}

function isInCheck(state) {
  const kingSq = findKing(state, state.side)
  return kingSq !== -1 && isSquareAttacked(state, kingSq, 1 - state.side)
}

// ─── Evaluation ──────────────────────────────────────────────────────────────

function evaluate(state) {
  let score = 0

  for (let i = 0; i < 64; i++) {
    const sq = SQ120[i]
    const piece = state.board[sq]
    if (piece === EMPTY) continue
    const color = state.colors[sq]

    const val = PIECE_VAL[piece]
    // PST index: for white use i directly, for black mirror vertically
    const pstIdx = color === WHITE ? i : (56 - (i & ~7)) + (i & 7)
    const pst = PST[piece] ? PST[piece][pstIdx] : 0

    if (color === WHITE) {
      score += val + pst
    } else {
      score -= val + pst
    }
  }

  return state.side === WHITE ? score : -score
}

// ─── Search (Alpha-Beta with Iterative Deepening) ───────────────────────────

const same = (a, b) => a.from === b.from && a.to === b.to && a.promoted === b.promoted
const worth = (piece) => (piece ? PIECE_VAL[piece] || 0 : 0)

// The sooner the best move is looked at, the more of the others can be cut.
// First the best one of the search before (`first`), then captures: the dearest
// victim, and of two that take the same piece the cheaper attacker. Then promotions.
function orderMoves(moves, board, first) {
  return moves.sort((a, b) => (
    (first ? same(b, first) - same(a, first) : 0)
    || worth(b.captured) - worth(a.captured)
    || worth(b.promoted) - worth(a.promoted)
    || (a.captured ? worth(board[a.from]) - worth(board[b.from]) : 0)
  ))
}

function quiescence(state, alpha, beta, searchInfo, qDepth) {
  if (qDepth === undefined) qDepth = 0
  searchInfo.nodes++

  const standPat = evaluate(state)
  if (standPat >= beta) return beta
  if (standPat > alpha) alpha = standPat

  // Depth limit on quiescence to prevent explosion
  if (qDepth >= 8) return standPat

  const moves = generateLegalMoves(state)
  const captures = orderMoves(moves.filter(m => m.captured !== EMPTY || m.promoted), state.board)

  for (const move of captures) {
    // Delta pruning: skip captures that can't possibly raise alpha
    // even if we win the captured piece
    if (standPat + PIECE_VAL[move.captured || 0] + 200 < alpha && !move.promoted) continue

    const undo = makeMove(state, move)
    const score = -quiescence(state, -beta, -alpha, searchInfo, qDepth + 1)
    undoMove(state, undo)

    if (score >= beta) return beta
    if (score > alpha) alpha = score
  }

  return alpha
}

function alphaBeta(state, depth, alpha, beta, searchInfo) {
  if (depth <= 0) return quiescence(state, alpha, beta, searchInfo, 0)

  searchInfo.nodes++
  const moves = orderMoves(generateLegalMoves(state), state.board, depth === searchInfo.maxDepth && searchInfo.first)

  if (moves.length === 0) {
    if (isInCheck(state)) return -99999 + (searchInfo.maxDepth - depth) // checkmate (prefer shorter mate)
    return 0 // stalemate
  }

  for (const move of moves) {
    const undo = makeMove(state, move)
    const score = -alphaBeta(state, depth - 1, -beta, -alpha, searchInfo)
    undoMove(state, undo)

    if (score >= beta) return beta
    if (score > alpha) {
      alpha = score
      if (depth === searchInfo.maxDepth) {
        searchInfo.bestMove = move
      }
    }
  }

  return alpha
}

function searchBestMove(state, maxDepth, onProgress) {
  const searchInfo = { nodes: 0, bestMove: null, maxDepth: 1 }
  let bestMove = null
  let bestScore = 0
  const startTime = performance.now()

  // Iterative deepening
  for (let d = 1; d <= maxDepth; d++) {
    searchInfo.maxDepth = d
    searchInfo.first = bestMove
    searchInfo.bestMove = null
    const score = alphaBeta(state, d, -100000, 100000, searchInfo)

    if (searchInfo.bestMove) {
      bestMove = searchInfo.bestMove
      bestScore = score
    }

    const elapsed = performance.now() - startTime
    if (onProgress) {
      onProgress({ depth: d, nodes: searchInfo.nodes, time: elapsed, score: bestScore })
    }

    // Time limit: break if taking too long
    if (elapsed > 4000 && d >= 2) break
  }

  return { move: bestMove, score: bestScore, nodes: searchInfo.nodes, time: performance.now() - startTime }
}

// ─── Utility ─────────────────────────────────────────────────────────────────

function sq120ToAlg(sq) {
  const idx = SQ64[sq]
  const file = idx % 8
  const rank = 7 - Math.floor(idx / 8)
  return String.fromCharCode(97 + file) + (rank + 1)
}

function moveToAlg(move, state) {
  const to = sq120ToAlg(move.to)
  const piece = move.promoted ? PAWN : (state ? state.board[move.from] : 0)
  const pieceName = piece ? PIECE_NAMES[piece] : ''
  const isCapture = move.captured !== EMPTY
  const promo = move.promoted ? '=' + PIECE_NAMES[move.promoted] : ''

  // Castling
  if (move.flag === 2) {
    const toFile = SQ64[move.to] % 8
    return toFile > 4 ? 'O-O' : 'O-O-O'
  }

  // Pawn moves
  if (piece === PAWN || !pieceName) {
    const fromFile = String.fromCharCode(97 + (SQ64[move.from] % 8))
    if (isCapture) return fromFile + 'x' + to + promo
    return to + promo
  }

  // Piece moves (N, B, R, Q, K)
  const capture = isCapture ? 'x' : ''
  // Disambiguation: check if another piece of same type can go to same square
  let disambig = ''
  if (state && (piece === KNIGHT || piece === ROOK || piece === QUEEN || piece === BISHOP)) {
    const side = state.colors[move.from]
    for (let i = 0; i < 64; i++) {
      const sq = SQ120[i]
      if (sq === move.from) continue
      if (state.board[sq] === piece && state.colors[sq] === side) {
        // Check if this other piece can also reach move.to (pseudo check is fine for notation)
        const fromFile = SQ64[move.from] % 8
        const otherFile = i % 8
        const fromRank = Math.floor(SQ64[move.from] / 8)
        const otherRank = Math.floor(i / 8)
        if (fromFile !== otherFile) disambig = String.fromCharCode(97 + fromFile)
        else if (fromRank !== otherRank) disambig = String(8 - fromRank)
        else disambig = String.fromCharCode(97 + fromFile) + (8 - fromRank)
        break
      }
    }
  }
  return pieceName + disambig + capture + to
}

function cloneState(state) {
  return {
    board: [...state.board],
    colors: [...state.colors],
    side: state.side,
    castlePerm: state.castlePerm,
    enPas: state.enPas,
    halfMove: state.halfMove,
    history: state.history.map(h => ({ ...h, move: { ...h.move } })),
    moveList: [...state.moveList],
    captured: {
      [WHITE]: [...state.captured[WHITE]],
      [BLACK]: [...state.captured[BLACK]],
    },
    posCounts: new Map(state.posCounts || []),
  }
}

export {
  WHITE, BLACK, EMPTY, KNIGHT, BISHOP, ROOK, QUEEN, KING, PIECE_CHARS_W, PIECE_CHARS_B, PIECE_VAL, SQ120,
  createBoard, countPosition, positionKey, makeMove, undoMove, generateLegalMoves, isInCheck, evaluate,
  orderMoves, alphaBeta, searchBestMove, moveToAlg, cloneState,
}
