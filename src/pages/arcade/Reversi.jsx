// Reversi (Othello) — 8×8 with a strong minimax AI.
//
// Design notes:
//   - Board: emerald felt in a wooden frame. A disc has a black and a white
//     side and really turns over, one after the other away from the new disc.
//     Legal moves show a mark.
//   - AI: alpha-beta minimax up to depth 8 with:
//       * Rosenbloom / Iago positional weights (corners +120, X-squares
//         -40, C-squares -20). Corner ownership is doubled on top of
//         the table because losing a corner is nearly always fatal.
//       * Mobility differential — normalised to ±100.
//       * Frontier disc count — fewer discs adjacent to empties is
//         better (opponent has fewer flips to hunt for).
//     Difficulty slider bumps depth 2 / 4 / 6 / 8.
//     Endgame switch: with ≤10 empties left, we search to the leaf and
//     just count final discs (perfect play).
//   - Auto-pass when a side has no moves. Auto-end when both pass.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import BoardTable, { BoardTools, DISCS } from '../../components/arcade/BoardTable'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import { fitBoard } from '../../components/arcade/fitBoard'
import useLater from '../../components/arcade/useLater'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { Button } from '../../components/ui'
import { getSfx } from '../../components/arcade/sfx'
import './reversi.css'

const RULES = [
  { heading: 'Goal', body: 'End the game with more discs of your colour on the board than your opponent. Reversi always fills up (unless both sides run out of legal moves early) — you win by out-flipping.' },
  { heading: 'Starting position', body: 'The board begins with 4 discs in a 2×2 diamond at the centre — two white on the a1→h8 diagonal, two black on the h1→a8 diagonal. Black (you) moves first.' },
  { heading: 'Legal moves', body: 'On your turn, you must place a disc so that it sandwiches at least one straight line (horizontal, vertical or diagonal) of your opponent\'s discs between the new disc and one of your existing discs. Any and all sandwiched discs flip to your colour. If you cannot make a legal move, your turn passes automatically.' },
  { heading: 'Corner strategy', body: 'Corner squares (a1, a8, h1, h8) can never be flipped once taken — they are the most valuable squares on the board (+120 weight). Their neighbours (X-squares and C-squares) are usually bad plays because they give your opponent access to the corner (-40 / -20 weight).' },
  { heading: 'AI evaluation', body: 'The AI runs alpha-beta minimax up to depth 8, for at most about 0.3 s per move. Position score = Rosenbloom / Iago weight table + mobility differential + frontier disc count. In the endgame (≤ 6, 10 or 12 empty squares on Easy, Medium and Hard) the AI searches to the last disc, as far as that time allows.' },
  { heading: 'Game end', body: 'The game ends when neither side has a legal move — usually when the board is full. Count discs. Ties are possible.' },
  { heading: 'Difficulty', body: 'Easy uses AI depth 2 and low positional weights. Hard looks up to 8 moves ahead, with an aggressive mobility bonus and an endgame search from 12 empties. Custom exposes AI depth, endgame threshold, positional weights and mobility bonus.' },
]

const DIFFICULTIES = {
  Easy:   { aiDepth: 2, endgameEmpties: 6,  posWeightMul: 0.5, mobilityMul: 0.5 },
  Medium: { aiDepth: 6, endgameEmpties: 10, posWeightMul: 1.0, mobilityMul: 1.0 },
  Hard:   { aiDepth: 8, endgameEmpties: 12, posWeightMul: 1.5, mobilityMul: 2.0 },
}

const CUSTOM_SCHEMA = {
  aiDepth:        { label: 'AI depth',              min: 2, max: 9,  step: 1,   default: 6 },
  endgameEmpties: { label: 'Endgame perfect (≤ N)', min: 4, max: 12, step: 1,   default: 10 },
  posWeightMul:   { label: 'Position weight ×',     min: 0, max: 3,  step: 0.1, default: 1.0 },
  mobilityMul:    { label: 'Mobility bonus ×',      min: 0, max: 3,  step: 0.1, default: 1.0 },
}

const N = 8
const EMPTY = 0
const BLACK = 1        // human
const WHITE = 2        // AI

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

function makeBoard() {
  const b = new Uint8Array(N * N)
  b[3 * N + 3] = WHITE
  b[3 * N + 4] = BLACK
  b[4 * N + 3] = BLACK
  b[4 * N + 4] = WHITE
  return b
}

const idx = (r, c) => r * N + c
const opp = (p) => p === BLACK ? WHITE : BLACK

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

function legalMoves(board, player) {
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

function applyMove(board, move, player) {
  const next = new Uint8Array(board)
  next[move.i] = player
  for (const f of move.flips) next[f] = player
  return next
}

function countDiscs(board) {
  let b = 0, w = 0, e = 0
  for (let i = 0; i < board.length; i++) {
    if (board[i] === BLACK) b++
    else if (board[i] === WHITE) w++
    else e++
  }
  return { black: b, white: w, empty: e }
}

// Evaluation from WHITE (AI) perspective.
function evaluate(board, weights) {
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

// The search runs on the page's own thread, so a move gets this long at most.
const THINK_MS = 300
const OUT_OF_TIME = new Error('out of time')
let deadline = Infinity

// Classic minimax (not negamax — the eval is asymmetric).
function search(board, depth, alpha, beta, player, weights) {
  if (performance.now() > deadline) throw OUT_OF_TIME
  const moves = legalMoves(board, player)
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
      if (child.score > best.score) best = { score: child.score, move: m }
      if (best.score > alpha) alpha = best.score
    } else {
      if (child.score < best.score) best = { score: child.score, move: m }
      if (best.score < beta) beta = best.score
    }
    if (alpha >= beta) break
  }
  return best
}

function pickAiMove(board, targetDepth, weights) {
  const { empty } = countDiscs(board)
  const useEndgame = empty <= weights.endgameEmpties
  const searchDepth = Math.max(2, useEndgame ? empty : targetDepth) // the loop below starts at 2
  let best = legalMoves(board, WHITE)[0] || null
  deadline = performance.now() + THINK_MS
  try {
    // Deeper each round; when time runs out, the last finished round decides.
    for (let d = 2; d <= searchDepth; d++) {
      const r = search(board, d, -Infinity, Infinity, WHITE, weights)
      if (r.move) best = r.move
    }
  } catch (e) {
    if (e !== OUT_OF_TIME) throw e
  }
  return best
}

const TURN_MS = 480 // until the last disc of a move has turned, see reversi.css

function Disc({ player, i, lastMove }) {
  const r = Math.floor(i / N), c = i % N
  const far = lastMove < 0 ? 0 : Math.max(Math.abs(Math.floor(lastMove / N) - r), Math.abs(lastMove % N - c))
  return (
    <div className="rv-disc" style={{ left: `${c * 12.5}%`, top: `${r * 12.5}%` }} data-new={i === lastMove || undefined}>
      <div className="rv-turn" data-white={player === WHITE || undefined} style={{ transitionDelay: `${far * 45}ms` }}>
        <i className="disc" style={DISCS.dark} />
        <i className="disc" style={DISCS.light} />
      </div>
    </div>
  )
}

export default function Reversi() {
  const [shellDifficulty, setShellDifficulty] = useState(() => savedDifficulty('reversi'))
  const [customValues, setCustomValues] = useState(() => savedCustom('reversi', CUSTOM_SCHEMA))
  const shellCfg = useMemo(
    () => shellDifficulty === 'Custom' ? customValues : DIFFICULTIES[shellDifficulty] || DIFFICULTIES.Medium,
    [shellDifficulty, customValues],
  )
  const [board, setBoard] = useState(() => makeBoard())
  const [turn, setTurn] = useState(BLACK)
  const [lastMove, setLastMove] = useState(-1)
  const [depth, setDepth] = useState(6)
  useEffect(() => {
    if (shellCfg.aiDepth) setDepth(Math.max(2, Math.min(9, Math.round(shellCfg.aiDepth))))
  }, [shellCfg.aiDepth])
  const [aiThinking, setAiThinking] = useState(false)
  const [passInfo, setPassInfo] = useState('')
  const [gameOver, setGameOver] = useState(false)
  const [soundOn, setSoundOn] = useState(true)
  const sfxRef = useRef(getSfx())

  const { black, white, empty } = useMemo(() => countDiscs(board), [board])

  const humanMoves = useMemo(
    () => turn === BLACK ? legalMoves(board, BLACK) : [],
    [board, turn]
  )

  const ended = useLater(gameOver, 1100)
  const status = gameOver ? (black > white ? 'won' : 'over') : 'playing'

  const resetGame = useCallback(() => {
    setBoard(makeBoard()); setTurn(BLACK)
    setLastMove(-1)
    setGameOver(false); setPassInfo(''); setAiThinking(false)
  }, [])

  const handleCellClick = useCallback((r, c) => {
    if (gameOver || aiThinking || turn !== BLACK) return
    const move = humanMoves.find((m) => m.r === r && m.c === c)
    if (!move) return
    const next = applyMove(board, move, BLACK)
    if (soundOn) sfxRef.current.pop()
    setBoard(next); setLastMove(move.i)
    setTurn(WHITE)
  }, [gameOver, aiThinking, turn, humanMoves, board, soundOn])

  useEffect(() => {
    if (gameOver || turn !== WHITE) return
    const wMoves = legalMoves(board, WHITE)
    const bMoves = legalMoves(board, BLACK)
    if (wMoves.length === 0 && bMoves.length === 0) {
      setGameOver(true)
      if (soundOn) setTimeout(() => sfxRef.current.win(), 60)
      return
    }
    if (wMoves.length === 0) {
      setPassInfo('AI passes'); setTurn(BLACK)
      return
    }
    setAiThinking(true)
    // The discs of your move turn first: the search holds the page up.
    const t = setTimeout(() => {
      const move = pickAiMove(board, depth, shellCfg)
      if (!move) { setAiThinking(false); return }
      const next = applyMove(board, move, WHITE)
      if (soundOn) sfxRef.current.hit()
      setBoard(next); setLastMove(move.i)
      setTurn(BLACK); setAiThinking(false)
    }, TURN_MS)
    return () => clearTimeout(t)
  }, [turn, board, depth, gameOver, soundOn, shellCfg])

  useEffect(() => {
    if (gameOver || turn !== BLACK || aiThinking) return
    const bMoves = legalMoves(board, BLACK)
    const wMoves = legalMoves(board, WHITE)
    if (bMoves.length === 0 && wMoves.length === 0) { setGameOver(true); return }
    if (bMoves.length === 0) {
      setPassInfo('No legal move, you pass')
      const t = setTimeout(() => { setPassInfo(''); setTurn(WHITE) }, 900)
      return () => clearTimeout(t)
    }
  }, [turn, board, gameOver, aiThinking])

  // On its own: passing changes the turn, which would cancel a timer set there.
  useEffect(() => {
    if (passInfo !== 'AI passes') return
    const t = setTimeout(() => setPassInfo(''), 1800)
    return () => clearTimeout(t)
  }, [passInfo])

  useEffect(() => { if (empty === 0) setGameOver(true) }, [empty])

  useEffect(() => { sfxRef.current.setEnabled(soundOn) }, [soundOn])

  const legalSet = useMemo(() => {
    if (aiThinking || gameOver || turn !== BLACK) return new Set()
    return new Set(humanMoves.map((m) => m.i))
  }, [humanMoves, aiThinking, gameOver, turn])

  const overlay = ended ? (
    <GameOverlay won={black > white} title={black > white ? 'You win' : black < white ? 'The AI wins' : 'A draw'} stats={[['You (black)', black], ['AI (white)', white]]} action="New game" onAction={resetGame} />
  ) : null

  const mine = turn === BLACK && !gameOver

  return (
    <GameShell
      title="Reversi"
      category="Board"
      score={black}
      best={white}
      scoreLabel="You (black)"
      bestLabel="AI (white)"
      trackBest={false}
      levelLabel="Look-ahead"
      level={depth}
      status={status}
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn((s) => !s)}
      onRestart={resetGame}
      overlay={overlay}
      ownEndScreen
      extraStats={
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Empty</span>
            <span className="text-xl font-bold text-cyan-300 tabular-nums">{empty}</span>
          </div>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Turn</span>
            <span className={`text-sm font-bold ${turn === BLACK ? 'text-ink-1' : 'text-rose-300'}`}>
              {turn === BLACK ? 'You' : 'AI'}
            </span>
          </div>
        </div>
      }
      controls={[
        { key: 'Click', label: 'Play on a highlighted cell' },
        { key: 'R',     label: 'Restart' },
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
        look="radial-gradient(75% 60% at 50% 0%, rgb(120 255 190 / 0.14), transparent 75%), linear-gradient(#0b2a1e, #04110c)"
        theirs={{ name: 'AI', disc: DISCS.light, count: white, active: !mine && !gameOver, note: passInfo === 'AI passes' ? 'No legal move, it passes' : aiThinking ? 'Thinking…' : 'White' }}
        mine={{ name: 'You', disc: DISCS.dark, count: black, active: mine, note: mine ? (passInfo && passInfo !== 'AI passes' ? passInfo : 'Your move') : 'Black' }}
      >
        <div data-board className="rv-board" style={fitBoard(1, 1)}>
          <div className="rv-felt">
            {Array.from({ length: N * N }).map((_, i) => (
              <div
                key={i}
                onClick={() => handleCellClick(Math.floor(i / N), i % N)}
                className="rv-cell"
                data-legal={legalSet.has(i) || undefined}
              />
            ))}
            {[[2, 2], [2, 6], [6, 2], [6, 6]].map(([r, c]) => <i key={`${r}${c}`} className="rv-star" style={{ left: `${c * 12.5}%`, top: `${r * 12.5}%` }} />)}
            {Array.from(board).map((v, i) => (v === EMPTY ? null : <Disc key={i} player={v} i={i} lastMove={lastMove} />))}
          </div>
        </div>
      </BoardTable>
    </GameShell>
  )
}
