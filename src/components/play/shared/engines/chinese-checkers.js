// Chinese Checkers without a picture: a star of 121 holes, ten marbles on each
// side, in two points of the star that face each other.
//
//   * A marble goes to a free hole beside it, or jumps over a marble next to it
//     into the free hole behind. Jumps go on as long as the player likes.
//   * A marble that has reached the point across stays in it.
//   * Who has all ten marbles there first has won.
//
// The computer looks at every move of every marble and scores how much nearer it
// brings the marble; from Medium on it also looks at the best answer.

export const EMPTY = 0
export const HUMAN = 1
export const AI    = 2

// ── Board geometry ──────────────────────────────────────────────
// The Halma star is generated procedurally on an axial hex grid.
// We use a "cube" coordinate system (x + y + z = 0) which makes
// triangle detection trivial.
//
// The standard 6-arm board has 121 nodes:
//   1 centre hexagon of 61 nodes (radius 4) — the shared middle.
//   6 triangles of 10 nodes each, jutting off each face of the hex.
//
// We emit them as {x, y, z} → assign flat indices 0..120.

function generateBoard() {
  const nodes = []                 // { x, y, z, key }
  const seen = new Set()
  const addNode = (x, y, z) => {
    if (x + y + z !== 0) return    // invalid cube coord
    const k = `${x},${y},${z}`
    if (seen.has(k)) return
    seen.add(k)
    nodes.push({ x, y, z, key: k })
  }

  // Star = center hex (radius 4) ∪ six arms (10 cells each).
  // On a cube-coord hex grid an arm is the set of cells where exactly
  // ONE axis lies in [5..8] (or [-8..-5]) and the OTHER TWO axes both
  // lie in [-4..4]. That gives exactly 10 cells per arm (4+3+2+1).
  const inHex = (x, y, z) => Math.abs(x) <= 4 && Math.abs(y) <= 4 && Math.abs(z) <= 4
  const isArmCell = (x, y, z) => {
    const overX = Math.abs(x) >= 5 && Math.abs(x) <= 8
    const overY = Math.abs(y) >= 5 && Math.abs(y) <= 8
    const overZ = Math.abs(z) >= 5 && Math.abs(z) <= 8
    const overCount = (overX ? 1 : 0) + (overY ? 1 : 0) + (overZ ? 1 : 0)
    if (overCount !== 1) return false
    // The non-over axes must each be within [-4, 4].
    if (!overX && Math.abs(x) > 4) return false
    if (!overY && Math.abs(y) > 4) return false
    if (!overZ && Math.abs(z) > 4) return false
    return true
  }
  for (let x = -8; x <= 8; x++) {
    for (let y = -8; y <= 8; y++) {
      const z = -x - y
      if (Math.abs(z) > 8) continue
      if (inHex(x, y, z) || isArmCell(x, y, z)) addNode(x, y, z)
    }
  }

  // Assign indices.
  const nodesById = nodes.map((n, i) => ({ ...n, i }))
  const keyToId = new Map(nodesById.map((n) => [n.key, n.i]))

  // Adjacency — six unit directions in cube coords.
  const DIRS = [
    [+1, -1, 0], [+1, 0, -1], [0, +1, -1],
    [-1, +1, 0], [-1, 0, +1], [0, -1, +1],
  ]
  const adj = nodesById.map(() => [])
  for (const n of nodesById) {
    for (const [dx, dy, dz] of DIRS) {
      const k = `${n.x + dx},${n.y + dy},${n.z + dz}`
      const id = keyToId.get(k)
      if (id !== undefined) adj[n.i].push(id)
    }
  }

  // Triangle sets — identify the top and bottom triangle nodes for the
  // 2-player start/goal.
  const topTriangle = nodesById.filter((n) => n.z <= -5).map((n) => n.i)
  const bottomTriangle = nodesById.filter((n) => n.z >= 5).map((n) => n.i)

  return { nodes: nodesById, adj, topTriangle, bottomTriangle, keyToId, DIRS }
}

export const BOARD = generateBoard()

export function initialState() {
  const board = new Uint8Array(BOARD.nodes.length)
  for (const i of BOARD.topTriangle) board[i] = AI       // AI starts up top
  for (const i of BOARD.bottomTriangle) board[i] = HUMAN // Human at bottom
  return {
    board,
    turn: HUMAN,
    selected: -1,
    lastMove: null,
    winner: null,
  }
}

// Enumerate all destinations reachable from `from` in one move.
// Returns an array of { to, isJump, path:[nodes visited in order] }.
// Path length 1 means a simple step. A step CANNOT be followed by jumps.
export function reachableFrom(board, from) {
  const results = []
  // Simple adjacent steps.
  for (const nb of BOARD.adj[from]) {
    if (board[nb] === EMPTY) results.push({ to: nb, isJump: false, path: [from, nb] })
  }
  // Jump BFS — repeatedly hop over occupied neighbours to empty landing.
  const visited = new Set([from])
  const queue = [{ node: from, path: [from] }]
  while (queue.length > 0) {
    const { node, path } = queue.shift()
    for (let d = 0; d < BOARD.DIRS.length; d++) {
      const [dx, dy, dz] = BOARD.DIRS[d]
      const n = BOARD.nodes[node]
      const midKey = `${n.x + dx},${n.y + dy},${n.z + dz}`
      const midId = BOARD.keyToId.get(midKey)
      if (midId === undefined) continue
      if (board[midId] === EMPTY) continue    // must jump over a piece
      const landKey = `${n.x + 2 * dx},${n.y + 2 * dy},${n.z + 2 * dz}`
      const landId = BOARD.keyToId.get(landKey)
      if (landId === undefined) continue
      if (board[landId] !== EMPTY) continue
      if (visited.has(landId)) continue
      visited.add(landId)
      const newPath = [...path, landId]
      results.push({ to: landId, isJump: true, path: newPath })
      queue.push({ node: landId, path: newPath })
    }
  }
  // No back-out: a piece inside its target triangle stays there.
  const goal = board[from] === HUMAN ? BOARD.topTriangle : BOARD.bottomTriangle
  return goal.includes(from) ? results.filter((r) => goal.includes(r.to)) : results
}

export function applyMove(state, from, to, path) {
  const board = new Uint8Array(state.board)
  const piece = board[from]
  board[from] = EMPTY
  board[to] = piece
  const opponent = piece === HUMAN ? AI : HUMAN
  // Win: the opposite triangle is full. Marbles the other side left standing there
  // since the start count as well, or one of them could keep the game open for
  // ever, but more than half of the ten have to be your own.
  const goal = piece === HUMAN ? BOARD.topTriangle : BOARD.bottomTriangle
  const won = goal.every((n) => board[n] !== EMPTY) && goal.filter((n) => board[n] === piece).length > 5
  return {
    board,
    turn: opponent,
    selected: -1,
    lastMove: { from, to, path },
    winner: won ? (piece === HUMAN ? 'human' : 'ai') : null,
  }
}

// Distance from node to a target centroid (in cube distance).
function cubeDistance(a, b) {
  return (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z)) / 2
}

// Centroid of the AI's goal (bottom-most row = bottom of bottom triangle).
const AI_GOAL_CENTROID = (() => {
  // Bottom-most row is the lowest z. Take the deepest node.
  const deepest = BOARD.bottomTriangle.reduce((m, i) => {
    const n = BOARD.nodes[i]
    return n.z > m.z ? n : m
  }, BOARD.nodes[BOARD.bottomTriangle[0]])
  return { x: deepest.x, y: deepest.y, z: deepest.z }
})()
const HUMAN_GOAL_CENTROID = (() => {
  const deepest = BOARD.topTriangle.reduce((m, i) => {
    const n = BOARD.nodes[i]
    return n.z < m.z ? n : m
  }, BOARD.nodes[BOARD.topTriangle[0]])
  return { x: deepest.x, y: deepest.y, z: deepest.z }
})()

// Score a single move from the AI's perspective — higher = better.
export function scoreMove(board, from, move, side, longChains) {
  const centroid = side === AI ? AI_GOAL_CENTROID : HUMAN_GOAL_CENTROID
  const fromNode = BOARD.nodes[from]
  const toNode   = BOARD.nodes[move.to]
  const beforeDist = cubeDistance(fromNode, centroid)
  const afterDist  = cubeDistance(toNode, centroid)
  const progress = beforeDist - afterDist
  let score = progress * 10
  // Bonus for jumps (they cover more ground).
  if (move.isJump) score += longChains ? 3 * (move.path.length - 1) : 3
  // Penalty for moving BACK toward own home.
  if (progress < 0) score -= 5
  // Penalty for pulling a piece OUT of the goal triangle once it's inside.
  const goalTri = side === AI ? BOARD.bottomTriangle : BOARD.topTriangle
  if (goalTri.includes(from) && !goalTri.includes(move.to)) score -= 30
  // Big bonus for LANDING in the goal triangle.
  if (!goalTri.includes(from) && goalTri.includes(move.to)) score += 15
  return score
}

// Pick a move for `side` using greedy BFS scoring. Higher `depth` uses
// a shallow 2-ply look-ahead — after each candidate, we simulate the
// opponent's best greedy response and adjust. `seen` hears the moves it looks at
// closely.
export function pickAiMove(state, side, depth, longChains, seen) {
  const candidates = []
  for (let i = 0; i < state.board.length; i++) {
    if (state.board[i] !== side) continue
    const moves = reachableFrom(state.board, i)
    for (const m of moves) {
      const s = scoreMove(state.board, i, m, side, longChains)
      candidates.push({ from: i, move: m, score: s })
    }
  }
  if (candidates.length === 0) return null
  candidates.sort((a, b) => b.score - a.score)

  if (depth <= 1) {
    // Pure greedy — pick the best one, with a small random tie-break
    // among the top 3 to avoid perfectly repetitive play.
    const topThree = candidates.slice(0, Math.min(3, candidates.length))
    topThree.forEach((c) => seen?.({ from: c.from, to: c.move.to }))
    return topThree[Math.floor(Math.random() * topThree.length)]
  }

  // Depth-2: for the top K candidates, simulate opponent response and
  // score net progress.
  const K = 6 * (depth - 1)
  const top = candidates.slice(0, K)
  const opponent = side === AI ? HUMAN : AI
  let best = { score: -Infinity, cand: top[0] }
  for (const cand of top) {
    const next = applyMove(state, cand.from, cand.move.to, cand.move.path)
    if (next.winner === (side === AI ? 'ai' : 'human')) {
      // Instant win — grab it.
      return cand
    }
    // Opponent's best greedy response.
    let bestOppScore = -Infinity
    for (let j = 0; j < next.board.length; j++) {
      if (next.board[j] !== opponent) continue
      const moves = reachableFrom(next.board, j)
      for (const m of moves) {
        const s = scoreMove(next.board, j, m, opponent)
        if (s > bestOppScore) bestOppScore = s
      }
    }
    // Net = our score minus opponent's best response.
    const netScore = cand.score - bestOppScore * 0.75
    if (netScore > best.score) { best = { score: netScore, cand }; seen?.({ from: cand.from, to: cand.move.to }) }
  }
  return best.cand
}

// Row 1 is the upper point; holes count from the left.
export const ROWS = Array.from({ length: 17 }, (_, r) => BOARD.nodes.filter((n) => n.z === r - 8).sort((a, b) => a.x - b.x).map((n) => n.i))
export const nameOf = (i) => { const r = BOARD.nodes[i].z + 8; return `Row ${r + 1}, hole ${ROWS[r].indexOf(i) + 1}` }
export const goalOf = (side) => (side === HUMAN ? BOARD.topTriangle : BOARD.bottomTriangle)
export const homeCount = (board, side) => goalOf(side).reduce((n, i) => n + (board[i] === side ? 1 : 0), 0)

// One true thing about the game that has just ended. `moves` are { side, hops },
// `own` and `others` how many marbles the winner and the other side had home.
export function wordsFor(moves, side, home, others) {
  const own = moves.filter((m) => m.side === side), most = own.reduce((n, m) => Math.max(n, m.hops), 0)
  const left = 10 - home // marbles of the other side in the full goal
  return `${own.length} moves${most > 1 ? `, the longest with ${most} jumps in a row` : ''}. ${left ? `The goal is full: ${left} ${left === 1 ? 'marble of the other side still stands' : 'marbles of the other side still stand'} in it.` : `${others} of 10 marbles were home on the other side.`}`
}
