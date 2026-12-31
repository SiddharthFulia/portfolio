// Nine Men's Morris without a picture: 24 points on three nested squares, nine
// stones on each side.
//
//   * First both sides lay their nine stones, one after the other.
//   * Then a stone goes along a line to the next free point; with three stones
//     left a side may go to any free point.
//   * Three stones on a line are a mill: it takes a stone of the other side, one
//     that is not in a mill itself if there is any.
//   * A side with two stones, or without a move, has lost.
//
// The computer searches the tree of moves (alpha-beta) and counts stones, mills,
// lines that need one more stone, and free moves.

export const EMPTY = 0
export const HUMAN = 1
export const AI    = 2

// 24 nodes numbered 0..23, laid out on three concentric squares.
// Standard indices — going clockwise from top-left of each square,
// outer 0..7, middle 8..15, inner 16..23.
//
//   0───────────1───────────2
//   │           │           │
//   │   8───────9──────10   │
//   │   │       │       │   │
//   │   │  16──17──18   │   │
//   │   │   │       │   │   │
//   7──15──23      19──11───3
//   │   │   │       │   │   │
//   │   │  22──21──20   │   │
//   │   │       │       │   │
//   │  14──────13──────12   │
//   │           │           │
//   6───────────5───────────4
//
// Where they are, 0..6 x 0..6.
export const NODE_POS = [
  [0, 0], [3, 0], [6, 0],           // 0, 1, 2
  [6, 3], [6, 6], [3, 6],           // 3, 4, 5
  [0, 6], [0, 3],                   // 6, 7
  [1, 1], [3, 1], [5, 1],           // 8, 9, 10
  [5, 3], [5, 5], [3, 5],           // 11, 12, 13
  [1, 5], [1, 3],                   // 14, 15
  [2, 2], [3, 2], [4, 2],           // 16, 17, 18
  [4, 3], [4, 4], [3, 4],           // 19, 20, 21
  [2, 4], [2, 3],                   // 22, 23
]

// Adjacency along mill lines.
export const ADJ = [
  [1, 7],       // 0
  [0, 2, 9],    // 1
  [1, 3],       // 2
  [2, 4, 11],   // 3
  [3, 5],       // 4
  [4, 6, 13],   // 5
  [5, 7],       // 6
  [0, 6, 15],   // 7
  [9, 15],      // 8
  [1, 8, 10, 17], // 9
  [9, 11],      // 10
  [3, 10, 12, 19], // 11
  [11, 13],     // 12
  [5, 12, 14, 21], // 13
  [13, 15],     // 14
  [7, 8, 14, 23], // 15
  [17, 23],     // 16
  [9, 16, 18],  // 17
  [17, 19],     // 18
  [11, 18, 20], // 19
  [19, 21],     // 20
  [13, 20, 22], // 21
  [21, 23],     // 22
  [15, 16, 22], // 23
]

// 16 mill lines (three points forming a straight row/col on one square,
// plus the "spoke" mills through the middle of each edge).
export const MILLS = [
  [0, 1, 2],    [2, 3, 4],    [4, 5, 6],    [6, 7, 0],   // outer square
  [8, 9, 10],   [10, 11, 12], [12, 13, 14], [14, 15, 8], // middle square
  [16, 17, 18], [18, 19, 20], [20, 21, 22], [22, 23, 16],// inner square
  [1, 9, 17],   [3, 11, 19],  [5, 13, 21],  [7, 15, 23], // 4 spokes
]

// Which mills does each node participate in? Precomputed for eval speed.
export const MILLS_AT_NODE = Array.from({ length: 24 }, () => [])
MILLS.forEach((m, mi) => m.forEach((n) => MILLS_AT_NODE[n].push(mi)))

export function initialState(cfg) {
  return {
    flying: Boolean(cfg.flyingEnabled ?? true),
    millRepeat: Boolean(cfg.millRepeat),
    millWeight: cfg.phaseEval ?? 1,
    opened: { human: [], ai: [] },      // mills each side broke with its last move
    board: new Uint8Array(24),
    turn: HUMAN,                        // side to move (or place)
    placed: { human: 0, ai: 0 },        // pieces already placed
    onBoard: { human: 0, ai: 0 },       // pieces still on the board
    phase: 'placing',                   // 'placing' | 'moving' | 'flying'
    mustRemove: null,                   // HUMAN | AI | null (whose piece the ACTIVE side removes)
    lastMove: null,                     // node placed / moved to
    lastFrom: null,                     // where that piece came from
    gone: null,                         // { node, side } of the piece just taken
    winner: null,                       // 'human' | 'ai' | null
  }
}

export function isMillFormed(board, mIdx, player) {
  const [a, b, c] = MILLS[mIdx]
  return board[a] === player && board[b] === player && board[c] === player
}

// Does placing/moving `player` to `node` complete a new mill?
function completesMill(board, node, player) {
  for (const mi of MILLS_AT_NODE[node]) {
    if (isMillFormed(board, mi, player)) return true
  }
  return false
}

function inMill(board, node, player) {
  for (const mi of MILLS_AT_NODE[node]) {
    if (isMillFormed(board, mi, player)) return true
  }
  return false
}

// Nodes that `player` may remove from opponent. Standard rule: can't
// remove a piece that is in a mill unless ALL opponent pieces are in mills.
export function removableNodes(board, opponent) {
  const oppNodes = []
  for (let i = 0; i < 24; i++) if (board[i] === opponent) oppNodes.push(i)
  const notInMill = oppNodes.filter((n) => !inMill(board, n, opponent))
  return notInMill.length > 0 ? notInMill : oppNodes
}

// Legal moves for `player` given `state`. Returns actions of the form
// { type:'place'|'move', from?, to } (removals handled separately).
export function legalActions(state, player) {
  const { board, phase, placed, onBoard } = state
  const actions = []
  const placedCount = player === HUMAN ? placed.human : placed.ai
  const onBoardCount = player === HUMAN ? onBoard.human : onBoard.ai
  const inFlyingPhase = state.flying && phase !== 'placing' && onBoardCount === 3

  if (phase === 'placing' && placedCount < 9) {
    for (let i = 0; i < 24; i++) if (board[i] === EMPTY) actions.push({ type: 'place', to: i })
    return actions
  }

  for (let from = 0; from < 24; from++) {
    if (board[from] !== player) continue
    if (inFlyingPhase) {
      for (let to = 0; to < 24; to++) if (board[to] === EMPTY) actions.push({ type: 'move', from, to })
    } else {
      for (const to of ADJ[from]) if (board[to] === EMPTY) actions.push({ type: 'move', from, to })
    }
  }
  return actions
}

export function applyAction(state, action, player) {
  const opponent = player === HUMAN ? AI : HUMAN
  const board = new Uint8Array(state.board)
  const placed = { ...state.placed }
  const onBoard = { ...state.onBoard }
  let nextPhase = state.phase

  if (action.type === 'place') {
    board[action.to] = player
    if (player === HUMAN) { placed.human++; onBoard.human++ }
    else { placed.ai++; onBoard.ai++ }
    if (placed.human === 9 && placed.ai === 9) nextPhase = 'moving'
  } else if (action.type === 'move') {
    board[action.from] = EMPTY
    board[action.to] = player
  }

  // Update flying-phase flag opportunistically. We only enter flying
  // after all pieces are placed and one side drops to 3.
  if (nextPhase !== 'placing') {
    if (state.flying && (onBoard.human === 3 || onBoard.ai === 3)) {
      nextPhase = 'flying'
    } else if (nextPhase === 'flying' && onBoard.human > 3 && onBoard.ai > 3) {
      nextPhase = 'moving'
    }
  }

  const side = player === HUMAN ? 'human' : 'ai'
  const reclosed = state.millRepeat ? [] : state.opened[side]
  const mill = MILLS_AT_NODE[action.to].some((mi) => !reclosed.includes(mi) && isMillFormed(board, mi, player))
  const opened = action.type === 'move'
    ? MILLS_AT_NODE[action.from].filter((mi) => isMillFormed(state.board, mi, player))
    : []
  return {
    ...state,
    board,
    opened: { ...state.opened, [side]: opened },
    turn: mill ? state.turn : opponent,
    placed,
    onBoard,
    phase: nextPhase,
    mustRemove: mill ? opponent : null,
    lastMove: action.to,
    lastFrom: action.from ?? null,
    gone: null,
    winner: null,
  }
}

export function applyRemoval(state, node, player) {
  const board = new Uint8Array(state.board)
  const opponent = player === HUMAN ? AI : HUMAN
  board[node] = EMPTY
  const onBoard = { ...state.onBoard }
  if (opponent === HUMAN) onBoard.human--
  else onBoard.ai--

  let winner = null
  const placedComplete = state.placed.human === 9 && state.placed.ai === 9
  if (placedComplete) {
    if (onBoard.human < 3) winner = 'ai'
    else if (onBoard.ai < 3) winner = 'human'
  }
  let phase = state.phase
  if (state.flying && phase !== 'placing' && (onBoard.human === 3 || onBoard.ai === 3)) phase = 'flying'
  return {
    ...state,
    board,
    onBoard,
    phase,
    gone: { node, side: opponent },
    mustRemove: null,
    turn: opponent,
    winner,
  }
}

// Evaluate from AI perspective. Positive = AI ahead.
export function evaluate(state) {
  const { board, onBoard, placed, phase } = state
  let humanMills = 0, aiMills = 0
  for (let mi = 0; mi < MILLS.length; mi++) {
    if (isMillFormed(board, mi, HUMAN)) humanMills++
    if (isMillFormed(board, mi, AI)) aiMills++
  }
  // Two-in-a-row potential mills — line with 2 own pieces + 1 empty.
  let humanTwo = 0, aiTwo = 0
  for (const [a, b, c] of MILLS) {
    const cells = [board[a], board[b], board[c]]
    const h = cells.filter((v) => v === HUMAN).length
    const ai = cells.filter((v) => v === AI).length
    const e = cells.filter((v) => v === EMPTY).length
    if (h === 2 && e === 1) humanTwo++
    if (ai === 2 && e === 1) aiTwo++
  }
  // Mobility.
  const humanMob = legalActions({ ...state, turn: HUMAN }, HUMAN).length
  const aiMob = legalActions({ ...state, turn: AI }, AI).length

  const stillToPlace = (side) => Math.max(0, 9 - (side === HUMAN ? placed.human : placed.ai))

  // A capture must outweigh the mobility a side gains by flying, or the AI
  // refuses to take you from 4 pieces to 3 and shuffles forever.
  const material = (onBoard.ai - onBoard.human) * 80
             + (stillToPlace(AI) - stillToPlace(HUMAN)) * 8
             + (state.mustRemove === HUMAN ? 80 : state.mustRemove === AI ? -80 : 0) // a stone that is about to go
  const mills = (aiMills - humanMills) * 25 * state.millWeight
  const twos = (aiTwo - humanTwo) * 6 * state.millWeight
  const mobility = phase === 'placing' ? 0 : (aiMob - humanMob) * 2
  return material + mills + twos + mobility
}

export function checkTerminal(state) {
  const placedComplete = state.placed.human === 9 && state.placed.ai === 9
  if (placedComplete) {
    if (state.onBoard.human < 3) return 'ai'
    if (state.onBoard.ai < 3) return 'human'
  }
  if (state.phase !== 'placing') {
    const humanActions = legalActions({ ...state, turn: HUMAN }, HUMAN)
    const aiActions = legalActions({ ...state, turn: AI }, AI)
    if (state.turn === HUMAN && humanActions.length === 0) return 'ai'
    if (state.turn === AI    && aiActions.length === 0) return 'human'
  }
  return null
}

// Depth-limited alpha-beta. Handles the mustRemove sub-decision as a
// separate ply (a removal is one node choice). `skip` is a first move it does not
// think of.
export function search(state, depth, alpha, beta, side, seen, skip) {
  const winner = checkTerminal(state)
  if (winner) return { score: winner === 'ai' ? 100000 + depth : -100000 - depth, action: null }
  if (depth === 0) return { score: evaluate(state), action: null }

  // Removal branch — active side must pick which opponent piece to remove.
  if (state.mustRemove) {
    // mustRemove holds WHICH SIDE'S PIECES are to be removed. state.turn
    // still points at the mill-forming side (who's about to remove).
    const removalPlayer = state.turn
    const opp = removalPlayer === HUMAN ? AI : HUMAN
    const choices = removableNodes(state.board, opp)
    let best = { score: removalPlayer === AI ? -Infinity : Infinity, action: null }
    for (const node of choices) {
      const next = applyRemoval(state, node, removalPlayer)
      const child = search(next, depth - 1, alpha, beta, opp === HUMAN ? 'human' : 'ai')
      const score = child.score
      if (removalPlayer === AI) {
        if (score > best.score) { best = { score, action: { type: 'remove', node } }; seen?.(node) }
        if (best.score > alpha) alpha = best.score
      } else {
        if (score < best.score) best = { score, action: { type: 'remove', node } }
        if (best.score < beta) beta = best.score
      }
      if (alpha >= beta) break
    }
    return best
  }

  const player = state.turn
  const actions = legalActions(state, player).filter((a) => !skip || a.from !== skip.from || a.to !== skip.to)
  if (actions.length === 0) {
    // No legal moves = loss for the side to move.
    return { score: player === AI ? -100000 - depth : 100000 + depth, action: null }
  }

  // Move ordering: prefer actions that form a mill (huge pruning win —
  // mills lead to captures which dominate the eval).
  const wouldMill = (act) => {
    const next = new Uint8Array(state.board)
    if (act.type === 'move') next[act.from] = EMPTY
    next[act.to] = player
    return completesMill(next, act.to, player) ? 1 : 0
  }
  actions.sort((a, b) => wouldMill(b) - wouldMill(a))

  let best = { score: player === AI ? -Infinity : Infinity, action: actions[0] }
  for (const act of actions) {
    const next = applyAction(state, act, player)
    let child
    if (next.mustRemove) {
      // Same side continues (removal). Do NOT decrement depth for the
      // removal ply — treat mill-then-remove as one combined turn to
      // preserve horizon.
      child = search(next, depth - 1, alpha, beta, side)
    } else {
      child = search(next, depth - 1, alpha, beta, side === 'ai' ? 'human' : 'ai')
    }
    const score = child.score
    if (player === AI) {
      if (score > best.score) { best = { score, action: act }; seen?.(act.to) }
      if (best.score > alpha) alpha = best.score
    } else {
      if (score < best.score) best = { score, action: act }
      if (best.score < beta) beta = best.score
    }
    if (alpha >= beta) break
  }
  return best
}

const closing = (state, player) => legalActions(state, player).filter((a) => applyAction(state, a, player).mustRemove)

// A beginner: closes a mill if it can, else gets in the way of yours. It prepares none
// on purpose, and which stone it takes is chance.
function simply(state, slips, roll, seen) {
  const one = (list) => list[Math.floor(((roll * 1000) % 1) * list.length)], to = (a) => a.to ?? a.node
  const done = (a) => { if (a) seen?.(to(a)); return a ?? null }
  if (state.mustRemove) return done({ type: 'remove', node: one(removableNodes(state.board, state.mustRemove)) })
  const all = legalActions(state, AI), mill = closing(state, AI)
  if (mill.length) return done(one(mill))
  const yours = roll * 10 < slips ? [] : closing(state, HUMAN).map(to)
  const block = all.filter((a) => yours.includes(a.to))
  const plain = all.filter((a) => !closing({ ...applyAction(state, a, AI), turn: AI }, AI).length)
  return done(one(block.length ? block : plain.length ? plain : all))
}

// In `slips` of ten turns it overlooks its best move and plays the next best, but
// never when that closes a mill or takes a stone. `roll` (0 to 1) says which turn
// this is. `seen` hears which point the search likes best so far.
export function pickAiMove(state, depth, slips, roll, seen) {
  if (depth < 2) return simply(state, slips, roll, seen)
  const think = (skip) => search(state, depth, -Infinity, Infinity, 'ai', seen, skip).action
  const best = think()
  if (!best || best.type === 'remove' || roll * 10 >= slips || applyAction(state, best, AI).mustRemove) return best
  return think(best) ?? best
}

// So many moves in a row, both sides counted, without a mill: a draw.
export const DRAW_AFTER = 100

// The points as they are named on the board: a to g from the left, 7 to 1 from the top.
export const nameOf = (i) => 'abcdefg'[NODE_POS[i][0]] + (7 - NODE_POS[i][1])

// One true thing about the game that has just ended. `mills` counts those of each side.
export function wordsFor(state, mills) {
  if (state.winner === 'draw') return 'Fifty moves on both sides without a mill.'
  const lost = state.winner === 'human' ? state.onBoard.ai : state.onBoard.human
  if (lost > 2) return state.winner === 'human' ? 'All its stones are shut in.' : 'All your stones are shut in.'
  const of = (n) => `${n} ${n === 1 ? 'mill' : 'mills'}`
  return `You closed ${of(mills.human)}, the computer ${of(mills.ai)}.`
}
