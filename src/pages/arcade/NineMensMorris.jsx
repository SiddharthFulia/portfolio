// Nine Men's Morris — 3-nested-squares board, 24 nodes, 9 pieces each.
//
// Three phases:
//   1. PLACING — each side places 9 pieces one at a time on empty nodes.
//   2. MOVING  — pieces slide along a connecting line to an adjacent
//               empty node. Continues until one side is reduced to 3.
//   3. FLYING  — once a side has exactly 3 pieces they may hop to ANY
//               empty node. Ends when either side is < 3 (loss) or has
//               no legal moves (loss).
//
// Mill rule: when a piece completes a "mill" (three of your own pieces
// in a row along one of the 16 mill lines) you must remove one of the
// opponent's pieces that is NOT itself part of a mill (unless all their
// pieces are in mills, in which case any is fair game).
//
// AI: alpha-beta minimax with phase-aware heuristic:
//   - Material differential (pieces on board + still to place).
//   - Mills formed (weighted).
//   - Two-in-a-row potential mills (weighted less).
//   - Mobility (movable pieces) — critical in mid-late game.
//   - Blocked opponent pieces.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import BoardTable, { BoardTools, DISCS, tray } from '../../components/arcade/BoardTable'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import { fitBoard } from '../../components/arcade/fitBoard'
import glide, { GLIDE_MS } from '../../components/arcade/glide'
import useLater from '../../components/arcade/useLater'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { Button } from '../../components/ui'
import { getSfx } from '../../components/arcade/sfx'
import './nine-mens-morris.css'

const RULES = [
  { heading: 'Goal', body: 'Reduce your opponent to 2 pieces on the board, OR leave them with no legal move. Both count as a win.' },
  { heading: 'Board layout', body: '24 nodes arranged as three nested squares connected by cross-lines. Nodes are numbered 0–7 outer, 8–15 middle, 16–23 inner. Pieces sit only on the nodes, never on the lines between them.' },
  { heading: 'Phase 1 — Placing', body: 'Each side takes turns placing one of its 9 pieces on any empty node. This continues until all 18 pieces are on the board.' },
  { heading: 'Phase 2 — Moving', body: 'On your turn, slide one of your pieces along a connecting line to an adjacent empty node. If you cannot move on your turn, you lose.' },
  { heading: 'Phase 3 — Flying', body: 'The instant you have exactly 3 pieces left (in Custom mode this can be disabled), your remaining pieces can "fly" to ANY empty node — not just adjacent ones. This gives the losing side a last-chance comeback.' },
  { heading: 'Mills', body: 'Three of YOUR pieces in a straight line along one of the 16 pre-defined mill lines forms a "mill". Forming a mill (either by placing OR sliding into it) lets you remove one of the opponent\'s pieces. You cannot remove a piece that is already part of an opponent mill — unless ALL their pieces are in mills, in which case any is fair game.' },
  { heading: 'AI strategy', body: 'Alpha-beta minimax with a phase-aware heuristic: pieces on each side, mills formed, lines that need one more piece, and how many moves each side has left.' },
  { heading: 'Difficulty', body: 'Easy uses AI depth 3 with a lower mill weight. Hard uses depth 6 and a heavier mill weight. Custom exposes AI depth, mill weight, the flying phase and mill-repeat: turn it off and closing a mill you opened on your previous move earns no capture.' },
]

const DIFFICULTIES = {
  Easy:   { aiDepth: 3, phaseEval: 0.6, millRepeat: true,  flyingEnabled: true  },
  Medium: { aiDepth: 4, phaseEval: 1.0, millRepeat: true,  flyingEnabled: true  },
  Hard:   { aiDepth: 6, phaseEval: 1.6, millRepeat: true,  flyingEnabled: true  },
}

const CUSTOM_SCHEMA = {
  aiDepth:       { label: 'AI depth',                min: 2, max: 7, step: 1,   default: 4 },
  phaseEval:     { label: 'Mill weight ×',           min: 0.2, max: 2.5, step: 0.1, default: 1.0 },
  millRepeat:    { label: 'Mill-repeat (0/1)',       min: 0, max: 1, step: 1,   default: 1 },
  flyingEnabled: { label: 'Flying phase (0/1)',      min: 0, max: 1, step: 1,   default: 1 },
}

const EMPTY = 0
const HUMAN = 1
const AI    = 2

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
// Node position on the SVG grid (0..6 x 0..6).
const NODE_POS = [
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
const ADJ = [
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
const MILLS = [
  [0, 1, 2],    [2, 3, 4],    [4, 5, 6],    [6, 7, 0],   // outer square
  [8, 9, 10],   [10, 11, 12], [12, 13, 14], [14, 15, 8], // middle square
  [16, 17, 18], [18, 19, 20], [20, 21, 22], [22, 23, 16],// inner square
  [1, 9, 17],   [3, 11, 19],  [5, 13, 21],  [7, 15, 23], // 4 spokes
]

// Which mills does each node participate in? Precomputed for eval speed.
const MILLS_AT_NODE = Array.from({ length: 24 }, () => [])
MILLS.forEach((m, mi) => m.forEach((n) => MILLS_AT_NODE[n].push(mi)))

function initialState(cfg) {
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

function isMillFormed(board, mIdx, player) {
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
function removableNodes(board, opponent) {
  const oppNodes = []
  for (let i = 0; i < 24; i++) if (board[i] === opponent) oppNodes.push(i)
  const notInMill = oppNodes.filter((n) => !inMill(board, n, opponent))
  return notInMill.length > 0 ? notInMill : oppNodes
}

// Legal moves for `player` given `state`. Returns actions of the form
// { type:'place'|'move', from?, to } (removals handled separately).
function legalActions(state, player) {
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

function applyAction(state, action, player) {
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

function applyRemoval(state, node, player) {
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
function evaluate(state) {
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
  const mills = (aiMills - humanMills) * 25 * state.millWeight
  const twos = (aiTwo - humanTwo) * 6
  const mobility = phase === 'placing' ? 0 : (aiMob - humanMob) * 2
  return material + mills + twos + mobility
}

function checkTerminal(state) {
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
// separate ply (a removal is one node choice).
function search(state, depth, alpha, beta, side) {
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
        if (score > best.score) best = { score, action: { type: 'remove', node } }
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
  const actions = legalActions(state, player)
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
      if (score > best.score) best = { score, action: act }
      if (best.score > alpha) alpha = best.score
    } else {
      if (score < best.score) best = { score, action: act }
      if (best.score < beta) beta = best.score
    }
    if (alpha >= beta) break
  }
  return best
}

function pickAiMove(state, depth) {
  const r = search(state, depth, -Infinity, Infinity, 'ai')
  return r.action
}

// The picture: a 6×6 grid of 60 units and a margin around it.
const CELL = 60
const MARGIN = 32
const SIDE = CELL * 6 + MARGIN * 2
const at = (node) => [NODE_POS[node][0] * CELL + MARGIN, NODE_POS[node][1] * CELL + MARGIN]
const LINES = [
  [0, 2], [2, 4], [4, 6], [6, 0], // outer square
  [8, 10], [10, 12], [12, 14], [14, 8], // middle
  [16, 18], [18, 20], [20, 22], [22, 16], // inner
  [1, 17], [3, 19], [5, 21], [7, 23], // spokes
]
const PIECE_R = 20
const HIT_R = 29 // as large as two neighbours allow

function Piece({ node, side, from, put, picked, gone }) {
  const ref = useRef(null)
  const [x, y] = at(node)
  // The piece that has just moved slides in from where it stood.
  useLayoutEffect(() => {
    if (from == null) return
    const [fx, fy] = at(from)
    glide(ref.current, [[fx - x, fy - y]], { unit: 'px' })
  }, [from, x, y])
  return (
    <g ref={ref} className="mm-piece" data-gone={gone || undefined} data-put={put || undefined}>
      <circle cx={x} cy={y + 4} r={PIECE_R} fill="rgb(0 0 0 / 0.4)" />
      <circle cx={x} cy={y + 1.6} r={PIECE_R} fill={side === HUMAN ? '#5f0a1a' : '#05070b'} />
      <circle cx={x} cy={y} r={PIECE_R} fill={`url(#mm-${side})`} />
      <circle cx={x} cy={y} r={PIECE_R * 0.64} fill="none" stroke="rgb(0 0 0 / 0.28)" strokeWidth="1.8" />
      <circle cx={x} cy={y + 1} r={PIECE_R * 0.64} fill="none" stroke="rgb(255 255 255 / 0.28)" strokeWidth="0.8" />
      {picked && <circle cx={x} cy={y} r={PIECE_R + 3.5} fill="none" stroke="#ffd66b" strokeWidth="3" />}
    </g>
  )
}

export default function NineMensMorris() {
  const [shellDifficulty, setShellDifficulty] = useState(() => savedDifficulty('nine-mens-morris'))
  const [customValues, setCustomValues] = useState(() => savedCustom('nine-mens-morris', CUSTOM_SCHEMA))
  const shellCfg = useMemo(
    () => shellDifficulty === 'Custom' ? customValues : DIFFICULTIES[shellDifficulty] || DIFFICULTIES.Medium,
    [shellDifficulty, customValues],
  )
  const [state, setState] = useState(() => initialState(shellCfg))
  const [selected, setSelected] = useState(-1)
  const [depth, setDepth] = useState(4)
  useEffect(() => {
    if (shellCfg.aiDepth) setDepth(Math.max(2, Math.min(7, Math.round(shellCfg.aiDepth))))
  }, [shellCfg.aiDepth])
  const [aiThinking, setAiThinking] = useState(false)
  const [soundOn, setSoundOn] = useState(true)
  const sfxRef = useRef(getSfx())

  const humanActions = useMemo(
    () => state.turn === HUMAN && !state.mustRemove ? legalActions(state, HUMAN) : [],
    [state]
  )
  const legalTargets = useMemo(() => {
    if (state.mustRemove === AI) return new Set(removableNodes(state.board, AI))
    if (state.turn !== HUMAN || aiThinking || state.winner) return new Set()
    if (state.phase === 'placing') return new Set(humanActions.map((a) => a.to))
    if (selected < 0) return new Set()
    return new Set(humanActions.filter((a) => a.from === selected).map((a) => a.to))
  }, [humanActions, selected, state, aiThinking])

  const status = state.winner ? (state.winner === 'human' ? 'won' : 'over') : 'playing'

  const resetGame = useCallback(() => {
    setState(initialState(shellCfg)); setSelected(-1); setAiThinking(false)
  }, [shellCfg])

  const handleNodeClick = useCallback((node) => {
    if (state.winner || aiThinking) return
    if (state.turn !== HUMAN) return

    // Removal step (human just formed a mill).
    if (state.mustRemove === AI) {
      const rem = removableNodes(state.board, AI)
      if (!rem.includes(node)) return
      if (soundOn) sfxRef.current.hit()
      setState((s) => applyRemoval(s, node, HUMAN))
      return
    }

    if (state.phase === 'placing') {
      if (state.board[node] !== EMPTY) return
      const action = { type: 'place', to: node }
      if (soundOn) sfxRef.current.pop()
      setState((s) => applyAction(s, action, HUMAN))
      return
    }

    // Moving/flying phase.
    if (state.board[node] === HUMAN) {
      if (humanActions.some((a) => a.from === node)) setSelected(node)
      return
    }
    if (selected < 0) return
    const action = humanActions.find((a) => a.from === selected && a.to === node)
    if (!action) return
    if (soundOn) sfxRef.current.pop()
    setState((s) => applyAction(s, action, HUMAN))
    setSelected(-1)
  }, [state, aiThinking, humanActions, selected, soundOn])

  // AI turn.
  useEffect(() => {
    if (state.winner) return
    if (state.turn !== AI) return
    setAiThinking(true)
    // Your piece arrives first: the search holds the page up.
    const t = setTimeout(() => {
      const act = pickAiMove(state, depth)
      if (!act) {
        // AI can't move → human wins.
        setState((s) => ({ ...s, winner: 'human' }))
        setAiThinking(false)
        return
      }
      if (act.type === 'remove') {
        if (soundOn) sfxRef.current.hit()
        setState((s) => applyRemoval(s, act.node, AI))
      } else {
        if (soundOn) sfxRef.current.pop()
        setState((s) => applyAction(s, act, AI))
      }
      setAiThinking(false)
    }, GLIDE_MS + 60)
    return () => clearTimeout(t)
  }, [state, depth, soundOn])

  // Terminal check (also handles the "human has no legal moves" endgame).
  useEffect(() => {
    if (state.winner) return
    const w = checkTerminal(state)
    if (w) setState((s) => ({ ...s, winner: w }))
  }, [state])

  useEffect(() => { sfxRef.current.setEnabled(soundOn) }, [soundOn])

  const ended = useLater(Boolean(state.winner))
  const overlay = ended ? (
    <GameOverlay won={state.winner === 'human'} title={state.winner === 'human' ? 'You win' : 'The AI wins'} stats={[['Your pieces', state.onBoard.human], ['AI pieces', state.onBoard.ai]]} action="New game" onAction={resetGame} />
  ) : null

  const humanRemaining = 9 - state.placed.human // still to place
  const aiRemaining = 9 - state.placed.ai
  const humanOnBoard = state.onBoard.human
  const aiOnBoard = state.onBoard.ai

  const phaseLabel = state.phase === 'placing'
    ? 'Placing'
    : state.phase === 'flying'
      ? 'Flying'
      : 'Moving'

  const mine = state.turn === HUMAN && !aiThinking && !state.winner
  const says = !mine ? (humanRemaining ? 'To place' : 'On the board') : state.mustRemove === AI
    ? 'A mill. Take an AI piece.'
    : state.phase === 'placing'
      ? 'Place a piece on a free point'
      : selected >= 0 ? 'Pick where it goes' : 'Your move, pick a piece'

  // The mill that has just been closed, drawn over the board until the piece is taken.
  const closed = state.mustRemove ? MILLS_AT_NODE[state.lastMove].filter((mi) => isMillFormed(state.board, mi, state.turn)) : []
  // Beside the board: first the pieces still to be placed, then the ones taken.
  const mineTray = humanRemaining ? tray(humanRemaining, DISCS.red, 'pieces to place') : tray(9 - aiOnBoard, DISCS.dark, 'AI pieces taken')
  const theirTray = aiRemaining ? tray(aiRemaining, DISCS.dark, 'pieces to place') : tray(9 - humanOnBoard, DISCS.red, 'of your pieces taken')

  return (
    <GameShell
      title="Nine Men's Morris"
      category="Board"
      score={humanOnBoard}
      best={aiOnBoard}
      scoreLabel="Your pieces"
      bestLabel="AI pieces"
      trackBest={false}
      levelLabel="Look-ahead"
      level={depth}
      status={status}
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn((s) => !s)}
      onRestart={resetGame}
      /* No onPause — Nine Men's Morris is fully turn-based, so a pause
         control is meaningless. Omitting the prop hides the shell's
         Pause button so fresh games don't render an ambient "paused"
         glyph in the top bar. */
      overlay={overlay}
      ownEndScreen
      extraStats={
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Phase</span>
            <span className="text-sm font-bold text-amber-300">{phaseLabel}</span>
          </div>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">To place</span>
            <span className="text-sm font-bold text-fuchsia-300 tabular-nums">{humanRemaining} / {aiRemaining}</span>
          </div>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Turn</span>
            <span className="text-sm font-bold text-ink-1">{(state.mustRemove || state.turn) === HUMAN && !aiThinking ? 'You' : 'AI'}</span>
          </div>
        </div>
      }
      controls={[
        { key: 'Click', label: 'Place / select / move' },
      ]}
      rules={RULES}
      difficulty={shellDifficulty}
      onDifficultyChange={setShellDifficulty}
      difficultyModes={['Easy', 'Medium', 'Hard', 'Custom']}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      mobile={<BoardTools at="board" cols={1}><Button onClick={resetGame}>New game</Button></BoardTools>}
    >
      <BoardTable
        look="radial-gradient(75% 60% at 50% 0%, rgb(255 180 100 / 0.18), transparent 75%), linear-gradient(#221208, #0e0703)"
        theirs={{ name: 'AI', disc: DISCS.dark, active: !mine && !state.winner, note: state.winner ? '' : state.mustRemove === HUMAN ? 'A mill. It takes one of yours.' : aiThinking ? 'Thinking…' : aiRemaining ? 'To place' : 'On the board', tray: theirTray }}
        mine={{ name: 'You', disc: DISCS.red, active: mine, note: says, tray: mineTray }}
      >
        <svg data-board viewBox={`0 0 ${SIDE} ${SIDE}`} style={fitBoard(1, 1)} className="mm-board">
          <defs>
            <linearGradient id="mm-wood" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#b9793f" />
              <stop offset="0.5" stopColor="#8f5526" />
              <stop offset="1" stopColor="#653613" />
            </linearGradient>
            <pattern id="mm-grain" width="140" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(-2)">
              <path d="M0 3 C35 1 70 6 140 3 M0 9 C50 11 90 7 140 9" fill="none" stroke="#3a1c06" strokeOpacity="0.22" strokeWidth="1.2" />
            </pattern>
            <radialGradient id={`mm-${HUMAN}`} cx="0.38" cy="0.28" r="0.78">
              <stop offset="0" stopColor="#ff9aa9" /><stop offset="0.48" stopColor="#e2364f" /><stop offset="1" stopColor="#8d1127" />
            </radialGradient>
            <radialGradient id={`mm-${AI}`} cx="0.38" cy="0.28" r="0.78">
              <stop offset="0" stopColor="#7d8797" /><stop offset="0.48" stopColor="#333b49" /><stop offset="1" stopColor="#10141c" />
            </radialGradient>
          </defs>

          {/* The board: a dark edge, the wood, a light rim on top */}
          <rect width={SIDE} height={SIDE} rx="14" fill="#3d1f0a" />
          <rect x="3" y="2" width={SIDE - 6} height={SIDE - 8} rx="12" fill="url(#mm-wood)" />
          <rect x="3" y="2" width={SIDE - 6} height={SIDE - 8} rx="12" fill="url(#mm-grain)" />
          <rect x="4" y="3" width={SIDE - 8} height={SIDE - 10} rx="11" fill="none" stroke="#ffdca8" strokeOpacity="0.35" strokeWidth="1.5" />

          {/* Cut lines: dark, with a light lower edge */}
          {[['#fbd9a4', 0.4, 4.5, 1.2], ['#3a1a05', 0.95, 4, 0]].map(([stroke, strokeOpacity, strokeWidth, dy]) => (
            <g key={stroke} stroke={stroke} strokeOpacity={strokeOpacity} strokeWidth={strokeWidth} strokeLinecap="round" transform={`translate(${dy} ${dy})`}>
              {LINES.map(([a, b]) => <line key={`${a}-${b}`} x1={at(a)[0]} y1={at(a)[1]} x2={at(b)[0]} y2={at(b)[1]} />)}
            </g>
          ))}
          {NODE_POS.map((_, i) => <circle key={i} cx={at(i)[0]} cy={at(i)[1]} r="7.5" fill="#2c1303" stroke="#fbd9a4" strokeOpacity="0.4" strokeWidth="1.2" />)}

          {closed.map((mi) => <line key={mi} className="mm-mill" pathLength="1" x1={at(MILLS[mi][0])[0]} y1={at(MILLS[mi][0])[1]} x2={at(MILLS[mi][2])[0]} y2={at(MILLS[mi][2])[1]} />)}

          {state.gone && <Piece key={`gone-${state.gone.node}`} node={state.gone.node} side={state.gone.side} gone />}
          {Array.from(state.board).map((v, i) => (v === EMPTY ? null : (
            <Piece key={`${i}-${v}`} node={i} side={v} from={state.lastMove === i ? state.lastFrom : null} put={state.lastMove === i && state.lastFrom == null} picked={selected === i} />
          )))}
          {state.lastMove != null && state.board[state.lastMove] !== EMPTY && <circle cx={at(state.lastMove)[0]} cy={at(state.lastMove)[1]} r="4" fill="#ffd66b" />}

          {/* What a tap can do, and the places it can land on */}
          {NODE_POS.map((_, i) => {
            const [x, y] = at(i)
            const target = legalTargets.has(i)
            return (
              <g key={i} onClick={() => handleNodeClick(i)} style={{ cursor: target || (state.board[i] === HUMAN && mine) ? 'pointer' : 'default' }}>
                <circle cx={x} cy={y} r={HIT_R} fill="transparent" />
                {target && state.board[i] === EMPTY && <circle cx={x} cy={y} r="11" className="mm-free" />}
                {target && state.board[i] !== EMPTY && <circle cx={x} cy={y} r={PIECE_R + 4} className="mm-take" />}
              </g>
            )
          })}
        </svg>
      </BoardTable>
    </GameShell>
  )
}
