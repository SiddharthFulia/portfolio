// Chinese Checkers — 2-player (human vs AI) race on the classic 6-star
// board. Human plays the bottom triangle (blue), AI the top (red).
//
// Board: 121-node star ("Halma-16" style) with a hexagonal centre and
// six triangular arms of 10 pieces each. Only two arms are populated
// in a 2-player game.
//
// Rules:
//   • Move to an adjacent empty node OR
//   • Jump over an adjacent piece to the empty node on the other side.
//     Jumps chain (multi-hop). A single "move" is a step OR a whole
//     jump chain (no mixing).
//   • Cannot leave your destination triangle once fully inside it.
//   • First side to land all 10 pieces in the opposite triangle wins.
//
// AI: BFS-based greedy — for each of its pieces, enumerate all reachable
// nodes in a single move (adjacent + full jump chains via BFS). Score
// each candidate move by how much closer it moves the piece to the
// AI's target triangle centroid, with a bonus for jumps (they cover
// more ground) and a penalty for leaving already-in-goal pieces.
// Difficulty controls: number of pieces the AI evaluates ("greed"),
// with higher difficulties simulating a shallow 2-ply look-ahead.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import BoardTable, { BoardTools, DISCS } from '../../components/arcade/BoardTable'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import { fitBoard } from '../../components/arcade/fitBoard'
import glide, { GLIDE_MS } from '../../components/arcade/glide'
import useLater from '../../components/arcade/useLater'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { Button } from '../../components/ui'
import CategoryRail from '../../components/redesign/ui/CategoryRail'
import { getSfx } from '../../components/arcade/sfx'
import { nearestHole } from './chinese-checkers/nearest'
import './chinese-checkers.css'

const RULES = [
  { heading: 'Goal', body: 'Race all 10 of your pieces from your starting triangle to the opposite triangle across the board. First side to fill their target triangle wins.' },
  { heading: 'Board', body: '121 holes arranged as a six-pointed star. Only two opposite triangles are used: you start at the bottom, the AI at the top. The hexagon in the middle belongs to nobody.' },
  { heading: 'Movement', body: 'Two move types:\n• Step: slide one piece to an adjacent empty node.\n• Jump: hop over an adjacent piece (either colour) to the empty node directly beyond, in a straight line. Jumps chain — after landing, you may keep jumping until you decide to stop or no more jumps are legal.\nA turn is a single step OR a single jump chain — not both.' },
  { heading: 'No back-out rule', body: 'Once a piece has fully entered the target triangle, it cannot leave. This prevents "shuttling" pieces to block the opponent forever.' },
  { heading: 'AI strategy', body: 'Greedy BFS — for each piece the AI enumerates every reachable node in a single move (adjacent + all jump-chain destinations). Each move is scored by distance-closer-to-target + bonus for jumps + penalty for backing out of goal. From Medium on it also takes your best answer into account.' },
  { heading: 'Difficulty', body: 'Easy uses 1-ply greedy (fast, sometimes short-sighted). Medium also looks at your best answer to each of its moves. Hard weighs twice as many moves and prefers long jump chains, and the holes are tinted in four tones: jumps always land on the same tone they started from. Master weighs three times as many. Custom exposes AI strength, jump-chain style and the tints.' },
]

const DIFFICULTIES = {
  Easy:   { aiLookahead: 1, chainStyle: 0, hexColorMode: false },
  Medium: { aiLookahead: 2, chainStyle: 0, hexColorMode: false },
  Hard:   { aiLookahead: 3, chainStyle: 1, hexColorMode: true  },
  Master: { aiLookahead: 4, chainStyle: 1, hexColorMode: true  },
}

const MODES = [...Object.keys(DIFFICULTIES), 'Custom']

const CUSTOM_SCHEMA = {
  aiLookahead:  { label: 'AI strength',            min: 1, max: 4, step: 1, default: 2 },
  chainStyle:   { label: 'Prefer long chains (0/1)', min: 0, max: 1, step: 1, default: 1 },
  hexColorMode: { label: 'Hex colour mode (0/1)',  min: 0, max: 1, step: 1, default: 0 },
}

const EMPTY = 0
const HUMAN = 1
const AI    = 2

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
  const nodes = []                 // { x, y, z, key, screenX, screenY }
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

  // Screen coords for rendering — flat-topped hex projection.
  const HEX_R = 22
  for (const n of nodesById) {
    // Cube (x, y, z) → axial (q=x, r=z), screen coords.
    const q = n.x
    const r = n.z
    n.screenX = HEX_R * (Math.sqrt(3) * q + Math.sqrt(3) / 2 * r)
    n.screenY = HEX_R * (1.5 * r)
  }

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

const BOARD = generateBoard()

function initialState() {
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
function reachableFrom(board, from) {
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

function applyMove(state, from, to, path) {
  const board = new Uint8Array(state.board)
  const piece = board[from]
  board[from] = EMPTY
  board[to] = piece
  const opponent = piece === HUMAN ? AI : HUMAN
  // Win: all of `piece`'s pieces inside the opposite triangle.
  const goal = piece === HUMAN ? BOARD.topTriangle : BOARD.bottomTriangle
  const allIn = goal.every((n) => board[n] === piece)
  return {
    board,
    turn: opponent,
    selected: -1,
    lastMove: { from, to, path },
    winner: allIn ? (piece === HUMAN ? 'human' : 'ai') : null,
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
function scoreMove(board, from, move, side, longChains) {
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
// opponent's best greedy response and adjust.
function pickAiMove(state, side, depth, longChains) {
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
    if (netScore > best.score) best = { score: netScore, cand }
  }
  return best.cand
}

// ── Rendering ────────────────────────────────────────────────
// The board is a star around the six tips, 264 units from the middle. VIEW is
// that star plus a thin margin, so every hole is inside the picture.
const STAR_R = 306
const STAR = Array.from({ length: 12 }, (_, i) => {
  const r = i % 2 ? STAR_R / Math.sqrt(3) : STAR_R
  const a = (i * 30 - 90) * Math.PI / 180
  return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`
}).join(' ')
const VIEW = { x: -271, y: -312, w: 542, h: 624 }
const HIT_R = 19 // half the distance between two holes: the largest circles that never overlap
// Hops move two nodes at a time, so a piece can only ever jump between nodes
// of the same tint.
const HEX_TINTS = ['#fbbf24', '#34d399', '#c4b1ff', '#e2e8f0']

function Marble({ i, side, move, picked }) {
  const ref = useRef(null)
  const { screenX: x, screenY: y } = BOARD.nodes[i]
  // The piece that has just moved comes the way it went, hop by hop.
  useLayoutEffect(() => {
    if (!move) return
    const way = move.path.slice(0, -1).map((n) => [BOARD.nodes[n].screenX - x, BOARD.nodes[n].screenY - y])
    const jumped = Math.hypot(...way[way.length - 1]) > 50 // two holes, not one
    glide(ref.current, way, { unit: 'px', lift: jumped })
  }, [move, x, y])
  return (
    <g ref={ref} className="cc-marble">
      <ellipse cx={x + 1} cy={y + 3.6} rx="14" ry="13.4" fill="rgb(0 0 0 / 0.42)" />
      <circle cx={x} cy={y} r="14" fill={side === HUMAN ? 'url(#ccHuman)' : 'url(#ccAI)'} />
      <ellipse cx={x - 4} cy={y - 5.6} rx="4.6" ry="3" fill="white" opacity="0.6" transform={`rotate(-28 ${x - 4} ${y - 5.6})`} />
      {picked && <circle cx={x} cy={y} r="16.5" fill="none" stroke="#ffd66b" strokeWidth="2.6" />}
    </g>
  )
}

/* How much of the triangle is filled: ten holes, one per piece. */
const homeTray = (n, disc, label) => ({
  label: `${n} of 10 ${label}`,
  discs: Array.from({ length: 10 }, (_, i) => <i key={i} className="disc" data-empty={i >= n || undefined} style={disc} />),
})

export default function ChineseCheckers() {
  const [shellDifficulty, setShellDifficulty] = useState(() => savedDifficulty('chinese-checkers', 'Medium', MODES))
  const [customValues, setCustomValues] = useState(() => savedCustom('chinese-checkers', CUSTOM_SCHEMA))
  const shellCfg = useMemo(
    () => shellDifficulty === 'Custom' ? customValues : DIFFICULTIES[shellDifficulty] || DIFFICULTIES.Medium,
    [shellDifficulty, customValues],
  )
  const [state, setState] = useState(() => initialState())
  const [depth, setDepth] = useState(2)
  useEffect(() => {
    if (shellCfg.aiLookahead) setDepth(Math.max(1, Math.min(4, Math.round(shellCfg.aiLookahead))))
  }, [shellCfg.aiLookahead])
  const [aiThinking, setAiThinking] = useState(false)
  const [soundOn, setSoundOn] = useState(true)
  const [vsAI, setVsAI] = useState(true)
  const sfxRef = useRef(getSfx())

  // Compute reachable set for the currently selected piece.
  const reachable = useMemo(() => {
    if (state.selected < 0) return []
    return reachableFrom(state.board, state.selected)
  }, [state.selected, state.board])
  const reachableMap = useMemo(() => {
    const m = new Map()
    for (const r of reachable) m.set(r.to, r)
    return m
  }, [reachable])

  const status = state.winner ? (state.winner === 'human' || !vsAI ? 'won' : 'over') : 'playing'

  const resetGame = useCallback(() => {
    setState(initialState()); setAiThinking(false)
  }, [])

  const handleNodeClick = useCallback((node) => {
    if (state.winner || aiThinking) return
    // In vs-AI mode, only allow interaction on human turns.
    if (vsAI && state.turn !== HUMAN) return
    const side = vsAI ? HUMAN : state.turn
    if (state.board[node] === side) {
      setState((s) => ({ ...s, selected: node }))
      return
    }
    if (state.selected < 0) return
    // Sanity — selection must belong to the side to move.
    if (state.board[state.selected] !== side) return
    const m = reachableMap.get(node)
    if (!m) return
    if (soundOn) sfxRef.current[m.isJump ? 'hit' : 'pop']()
    setState((s) => applyMove(s, state.selected, node, m.path))
  }, [state, aiThinking, vsAI, reachableMap, soundOn])

  // Which holes a tap can mean right now.
  const holes = useMemo(() => {
    const side = vsAI ? HUMAN : state.turn
    const mine = !state.winner && state.turn === side
    return BOARD.nodes.map((n, i) => ({
      x: n.screenX, y: n.screenY,
      use: !mine ? null : reachableMap.has(i) ? 'land' : state.board[i] !== side ? null : reachableFrom(state.board, i).length ? 'move' : 'stuck',
    }))
  }, [state.board, state.turn, state.winner, vsAI, reachableMap])
  const onBoardClick = (e) => {
    if (!e.detail) { // pressed by a screen reader: no position, but the hole itself
      const i = e.target.closest?.('[data-hole]')?.dataset.hole
      if (i) handleNodeClick(Number(i))
      return
    }
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM().inverse())
    const i = nearestHole(holes, at.x, at.y)
    if (i >= 0) handleNodeClick(i)
  }

  // AI turn.
  useEffect(() => {
    if (!vsAI || state.winner) return
    if (state.turn !== AI) return
    setAiThinking(true)
    // Your piece arrives first, however many hops it takes.
    const t = setTimeout(() => {
      const pick = pickAiMove(state, AI, depth, Boolean(shellCfg.chainStyle))
      if (!pick) { setAiThinking(false); return }
      if (soundOn) sfxRef.current[pick.move.isJump ? 'hit' : 'pop']()
      setState((s) => applyMove(s, pick.from, pick.move.to, pick.move.path))
      setAiThinking(false)
    }, 120 + GLIDE_MS * ((state.lastMove?.path.length ?? 1) - 1))
    return () => clearTimeout(t)
  }, [state, depth, vsAI, soundOn, shellCfg.chainStyle])

  useEffect(() => { sfxRef.current.setEnabled(soundOn) }, [soundOn])

  // Progress = number of pieces of each side already in their goal triangle.
  const humanProgress = BOARD.topTriangle.reduce((n, i) => n + (state.board[i] === HUMAN ? 1 : 0), 0)
  const aiProgress    = BOARD.bottomTriangle.reduce((n, i) => n + (state.board[i] === AI ? 1 : 0), 0)

  const ended = useLater(Boolean(state.winner), 1400)
  const overlay = ended ? (
    <GameOverlay
      won={state.winner === 'human' || !vsAI}
      title={vsAI ? (state.winner === 'human' ? 'You win' : 'The AI wins') : (state.winner === 'human' ? 'Blue wins' : 'Red wins')}
      stats={[[vsAI ? 'You home' : 'Blue home', `${humanProgress}/10`], [vsAI ? 'AI home' : 'Red home', `${aiProgress}/10`]]}
      action="New game" onAction={resetGame}
    />
  ) : null

  const blueNow = state.turn === HUMAN && !state.winner
  const picks = state.selected >= 0 ? 'Pick where it goes' : 'Your move'
  const players = (
    <CategoryRail
      small label="Players" cell={52} className="cc-players"
      value={vsAI ? 'ai' : 'two'} onChange={(k) => { setVsAI(k === 'ai'); resetGame() }}
      options={[{ key: 'ai', label: 'vs AI' }, { key: 'two', label: '2 players' }]}
    />
  )
  const again = <Button onClick={resetGame}>New game</Button>

  return (
    <GameShell
      title="Chinese Checkers"
      category="Board"
      score={humanProgress}
      best={aiProgress}
      scoreLabel={vsAI ? 'You home' : 'Blue home'}
      bestLabel={vsAI ? 'AI home' : 'Red home'}
      trackBest={false}
      status={status}
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn((s) => !s)}
      onRestart={resetGame}
      overlay={overlay}
      ownEndScreen
      extraStats={
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Mode</span>
            <span className="text-sm font-bold text-fuchsia-300">{vsAI ? 'vs AI' : '2 Player'}</span>
          </div>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Turn</span>
            <span className={`text-sm font-bold ${state.turn === HUMAN ? 'text-cyan-300' : 'text-rose-300'}`}>
              {state.turn === HUMAN ? (vsAI ? 'You' : 'Blue') : (vsAI ? 'AI' : 'Red')}
            </span>
          </div>
        </div>
      }
      controls={[
        { key: 'Click', label: 'Pick a piece, then where it goes' },
        { key: 'Tab / Enter', label: 'The same by keyboard' },
        { key: 'R',     label: 'Restart' },
      ]}
      rules={RULES}
      difficulty={shellDifficulty}
      onDifficultyChange={setShellDifficulty}
      difficultyModes={MODES}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      mobile={<BoardTools at="board" cols={3}>{again}{players}</BoardTools>}
      footer={
        <>
          <BoardTools at="rail" cols={1}>{again}</BoardTools>
          <div className="rail-set max-lg:hidden"><p aria-hidden="true">Players</p>{players}</div>
        </>
      }
    >
      <BoardTable
        look="radial-gradient(75% 60% at 50% 0%, rgb(255 180 100 / 0.16), transparent 75%), linear-gradient(#20110a, #0c0503)"
        theirs={{ name: vsAI ? 'AI' : 'Red', disc: DISCS.red, active: !blueNow && !state.winner, note: aiThinking ? 'Thinking…' : !vsAI && !blueNow && !state.winner ? picks : `${aiProgress} of 10 home`, tray: homeTray(aiProgress, DISCS.red, 'home') }}
        mine={{ name: vsAI ? 'You' : 'Blue', disc: DISCS.blue, active: blueNow, note: blueNow ? picks : `${humanProgress} of 10 home`, tray: homeTray(humanProgress, DISCS.blue, 'home') }}
      >
        <svg
          data-board
          viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
          style={fitBoard(VIEW.w, VIEW.h)}
          className="cc-board touch-manipulation"
          onClick={onBoardClick}
          role="group"
          aria-label="Star board"
        >
          <defs>
            <radialGradient id="ccHuman" cx="0.36" cy="0.28" r="0.8">
              <stop offset="0%" stopColor="#c3dcff" />
              <stop offset="45%" stopColor="#3f86f4" />
              <stop offset="100%" stopColor="#18357f" />
            </radialGradient>
            <radialGradient id="ccAI" cx="0.36" cy="0.28" r="0.8">
              <stop offset="0%" stopColor="#ffb0ba" />
              <stop offset="45%" stopColor="#e2364f" />
              <stop offset="100%" stopColor="#7d0f24" />
            </radialGradient>
            <linearGradient id="ccWood" x1="0" y1="0" x2="0.4" y2="1">
              <stop offset="0%" stopColor="#a56a38" />
              <stop offset="55%" stopColor="#7d481f" />
              <stop offset="100%" stopColor="#553011" />
            </linearGradient>
            <pattern id="ccGrain" width="150" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-3)">
              <path d="M0 3 C40 1 80 6 150 3 M0 10 C50 12 100 8 150 10" fill="none" stroke="#2e1604" strokeOpacity="0.25" strokeWidth="1.2" />
            </pattern>
            <radialGradient id="ccHole" cx="0.5" cy="0.35" r="0.65">
              <stop offset="0%" stopColor="#1c0b02" />
              <stop offset="100%" stopColor="#3a1c08" />
            </radialGradient>
          </defs>

          {/* The wooden star, with a lighter inner edge */}
          <polygon points={STAR} fill="url(#ccWood)" stroke="#e0a968" strokeOpacity="0.8" strokeWidth="3" strokeLinejoin="round" />
          <polygon points={STAR} fill="url(#ccGrain)" />
          <polygon points={STAR} transform="scale(0.968)" fill="none" stroke="rgb(40 18 4 / 0.55)" strokeWidth="2" strokeLinejoin="round" />

          {/* Adjacency lines (subtle) */}
          {BOARD.nodes.map((n, i) => (
            BOARD.adj[i].map((j) => {
              if (j <= i) return null
              const m = BOARD.nodes[j]
              return (
                <line
                  key={`e-${i}-${j}`}
                  x1={n.screenX} y1={n.screenY}
                  x2={m.screenX} y2={m.screenY}
                  stroke="rgb(40 18 4 / 0.35)"
                  strokeWidth="1.4"
                />
              )
            })
          ))}

          {/* Nodes */}
          {BOARD.nodes.map((n, i) => {
            const v = state.board[i]
            const isSelected = state.selected === i
            const isReachable = reachableMap.has(i)
            const inHome = BOARD.topTriangle.includes(i) || BOARD.bottomTriangle.includes(i)
            const usable = !state.winner && !aiThinking && (v === (vsAI ? HUMAN : state.turn) || isReachable)
            const label = v === EMPTY ? `Hole ${i + 1}${isReachable ? (reachableMap.get(i).isJump ? ', jump here' : ', step here') : ''}` : `${v === HUMAN ? 'Blue' : 'Red'} piece ${i + 1}${isSelected ? ', picked' : ''}`
            return (
              <g
                key={i}
                data-hole={i}
                onKeyDown={usable ? (e) => { if (e.key === 'Enter') { e.preventDefault(); handleNodeClick(i) } } : undefined}
                role={usable ? 'button' : undefined}
                tabIndex={usable ? 0 : undefined}
                aria-label={usable ? label : undefined}
                style={{ cursor: usable ? 'pointer' : 'default' }}
              >
                <circle cx={n.screenX} cy={n.screenY} r={HIT_R} fill="transparent" />
                <circle className="cc-focus" cx={n.screenX} cy={n.screenY} r="17.5" fill="none" stroke="#fbbf24" strokeWidth="2.5" />
                <circle
                  cx={n.screenX} cy={n.screenY}
                  r="9"
                  fill="url(#ccHole)"
                  stroke={BOARD.topTriangle.includes(i) ? '#ff9aa9' : BOARD.bottomTriangle.includes(i) ? '#9cc4ff' : shellCfg.hexColorMode ? HEX_TINTS[((n.x & 1) << 1) | (n.y & 1)] : 'rgb(255 214 160 / 0.35)'}
                  strokeWidth={shellCfg.hexColorMode || inHome ? 2 : 1.2}
                />
                {state.lastMove?.from === i && <circle cx={n.screenX} cy={n.screenY} r="4" fill="#ffd66b" opacity="0.8" />}
                {isReachable && <circle cx={n.screenX} cy={n.screenY} r="12" className="cc-to" data-jump={reachableMap.get(i).isJump || undefined} />}
              </g>
            )
          })}

          {/* The pieces, over all holes: one on its way crosses them */}
          <g pointerEvents="none">
            {Array.from(state.board).map((v, i) => (v === EMPTY ? null : (
              <Marble key={`${i}-${v}`} i={i} side={v} move={state.lastMove?.to === i ? state.lastMove : null} picked={state.selected === i} />
            )))}
          </g>
        </svg>
      </BoardTable>
    </GameShell>
  )
}
