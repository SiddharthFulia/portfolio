// Chinese Checkers without a picture: a star of 121 holes, ten marbles on each
// side, in two points of the star that face each other.
//
//   * A marble goes to a free hole beside it, or jumps over a marble next to it
//     into the free hole behind. Jumps go on as long as the player likes.
//   * A marble that has reached the point across stays in it.
//   * Who has all ten marbles there first has won.
//
// The computer counts how far each side still has to go. On Easy it plays one of the
// three moves that bring a marble furthest, from Medium on it thinks ahead.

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

  // The neighbour in each of the six directions, -1 at the edge.
  const DIRS = [
    [+1, -1, 0], [+1, 0, -1], [0, +1, -1],
    [-1, +1, 0], [-1, 0, +1], [0, -1, +1],
  ]
  const next = nodesById.map((n) => DIRS.map(([dx, dy, dz]) => keyToId.get(`${n.x + dx},${n.y + dy},${n.z + dz}`) ?? -1))
  const adj = next.map((list) => list.filter((i) => i >= 0))

  // Triangle sets — identify the top and bottom triangle nodes for the
  // 2-player start/goal.
  const topTriangle = nodesById.filter((n) => n.z <= -5).map((n) => n.i)
  const bottomTriangle = nodesById.filter((n) => n.z >= 5).map((n) => n.i)

  return { nodes: nodesById, next, adj, topTriangle, bottomTriangle }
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
    for (let d = 0; d < 6; d++) {
      const mid = BOARD.next[node][d]
      if (mid < 0 || board[mid] === EMPTY) continue    // must jump over a piece
      const landId = BOARD.next[mid][d]
      if (landId < 0 || board[landId] !== EMPTY || visited.has(landId)) continue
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

// How far all marbles of a side still have to go: each to the free hole of the goal
// that lies furthest in, and three steps more as long as it is not home. At home a
// marble does well to move on inwards and make room for the next.
const FURTHEST_IN = { [HUMAN]: [...BOARD.topTriangle].sort((a, b) => BOARD.nodes[a].z - BOARD.nodes[b].z), [AI]: [...BOARD.bottomTriangle].sort((a, b) => BOARD.nodes[b].z - BOARD.nodes[a].z) }
const IN_GOAL = { [HUMAN]: new Set(BOARD.topTriangle), [AI]: new Set(BOARD.bottomTriangle) }
const APART = BOARD.nodes.map((a) => BOARD.nodes.map((b) => cubeDistance(a, b)))
export function toGo(board, side) {
  const to = APART[FURTHEST_IN[side].find((i) => board[i] === EMPTY) ?? FURTHEST_IN[side][0]]
  let sum = 0
  for (let i = 0; i < board.length; i++) if (board[i] === side) sum += IN_GOAL[side].has(i) ? 0.25 * (8 - Math.abs(BOARD.nodes[i].z)) : 3 + to[i]
  return sum
}

// Every move of `side` with the state after it and what that is worth to the side,
// the best first and only the first `wide` of them.
function bestOf(state, side, longChains, wide) {
  const other = side === AI ? HUMAN : AI, list = [], theirs = toGo(state.board, other)
  for (let from = 0; from < state.board.length; from++) {
    if (state.board[from] !== side) continue
    for (const move of reachableFrom(state.board, from)) {
      const next = applyMove(state, from, move.to, move.path)
      list.push({ from, move, next, score: next.winner ? 1000 : theirs - toGo(next.board, side) + (longChains && move.isJump ? 0.3 * (move.path.length - 1) : 0) })
    }
  }
  return list.sort((a, b) => b.score - a.score).slice(0, wide)
}

// Alpha-beta over those best moves, `deep` moves ahead: what the state is worth to
// the side whose turn it is.
function ahead(state, side, deep, longChains, low, high) {
  if (state.winner) return -1000 - deep
  const other = side === AI ? HUMAN : AI
  if (!deep) return toGo(state.board, other) - toGo(state.board, side)
  let best = -Infinity
  for (const m of bestOf(state, side, longChains, WIDE)) {
    best = Math.max(best, -ahead(m.next, other, deep - 1, longChains, -high, -Math.max(low, best)))
    if (best >= high) break
  }
  return best
}
const WIDE = 10 // so many moves are thought through each time

// The computer's move. With `depth` 1 one of its three best, unless one wins; else it looks that many
// moves ahead, and in `slips` of ten turns it overlooks the best and plays the next
// best, but never when the best one wins. `roll` (0 to 1) says which turn this is.
// `seen` hears the moves it looks at closely.
export function pickAiMove(state, side, depth, longChains, slips, roll, seen) {
  if (depth > 1) {
    const think = (list) => {
      let best = null, top = -Infinity
      for (const m of list) {
        const score = -ahead(m.next, side === AI ? HUMAN : AI, depth - 1, longChains, -Infinity, -top)
        if (score > top) { top = score; best = m; seen?.({ from: m.from, to: m.move.to }) }
      }
      return best
    }
    const all = bestOf(state, side, longChains, WIDE), first = think(all)
    const best = first && !first.next.winner && all.length > 1 && roll * 10 < slips ? think(all.filter((m) => m !== first)) : first
    return best && { from: best.from, move: best.move }
  }
  const three = bestOf(state, side, longChains, 3)
  three.forEach((m) => seen?.({ from: m.from, to: m.move.to }))
  const best = three[0]?.next.winner ? three[0] : three[Math.floor(roll * three.length)]
  return best ? { from: best.from, move: best.move } : null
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
