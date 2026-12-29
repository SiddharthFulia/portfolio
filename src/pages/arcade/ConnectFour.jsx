// Connect Four — 7×6 grid, alpha-beta minimax AI up to depth 8.
//
// Design notes:
//   - Board: navy panel with drilled holes. The discs fall behind it from
//     the top edge to their row (connect-four.css).
//   - AI: negamax with alpha-beta pruning, iterative deepening up to the
//     configured depth. Move ordering prefers centre columns first (huge
//     alpha-beta boost). Transposition table stores exact / lower / upper
//     bounds keyed by a board-state string. Evaluator counts open 2/3-in-
//     a-rows across the 69 possible winning lines. Terminal wins score
//     `1e6 + depthRemaining` so shorter wins beat longer ones.
//   - Winning line glows amber-rose on victory + confetti burst.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import BoardTable, { BoardTools, DISCS, RailSet, tray } from '../../components/arcade/BoardTable'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import { fitBoard } from '../../components/arcade/fitBoard'
import useGameKeys from '../../components/arcade/useGameKeys'
import useLater from '../../components/arcade/useLater'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { Button, Slider } from '../../components/ui'
import { getSfx } from '../../components/arcade/sfx'
import './connect-four.css'

const RULES = [
  { heading: 'Goal', body: 'Be the first to line up four of your discs in a row — horizontally, vertically or diagonally — on the 7-column, 6-row board.' },
  { heading: 'How discs fall', body: 'Tap a column to drop your disc. It lands on the lowest empty slot in that column. You cannot place a disc in a mid-air position — gravity always applies.' },
  { heading: 'Turn order', body: 'You (gold) always move first unless you swap. After each move the AI responds with its own drop. If all 42 cells fill without a four-in-a-row, the game is a draw.' },
  { heading: 'Winning lines', body: 'There are 69 possible winning four-in-a-rows on the board. Blocks are as important as attacks — leaving a "double threat" (two winning columns your opponent can\'t block simultaneously) usually decides the game.' },
  { heading: 'AI strategy', body: 'The AI uses negamax with alpha-beta pruning, iterative deepening up to the configured depth. Move ordering prefers centre columns first; a transposition table caches evaluated positions. Higher depth = deeper look-ahead but slower moves.' },
  { heading: 'Difficulty', body: 'Easy uses AI depth 4 and lets you undo. Hard uses AI depth 8 with no undo and displays a move analysis line. Custom exposes AI depth, undo count, the analysis toggle and an optional per-move timer — run out of time and a disc drops in a random column.' },
]

const DIFFICULTIES = {
  Easy:   { aiDepth: 4, moveTimer: 0, undoCount: 3, showAnalysis: false },
  Medium: { aiDepth: 6, moveTimer: 0, undoCount: 1, showAnalysis: false },
  Hard:   { aiDepth: 8, moveTimer: 0, undoCount: 0, showAnalysis: true  },
}

const CUSTOM_SCHEMA = {
  aiDepth:      { label: 'AI depth',           min: 2, max: 9,  step: 1, default: 6 },
  moveTimer:    { label: 'Move timer (s, 0 = off)', min: 0, max: 60, step: 5, default: 20 },
  undoCount:    { label: 'Undo count',         min: 0, max: 10, step: 1, default: 1 },
  showAnalysis: { label: 'Show analysis (0/1)',min: 0, max: 1,  step: 1, default: 0 },
}

const COLS = 7
const ROWS = 6
const EMPTY = 0
const HUMAN = 1
const AI    = 2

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

const idx = (r, c) => r * COLS + c
const emptyBoard = () => new Uint8Array(ROWS * COLS)

function nextRow(board, c) {
  for (let r = ROWS - 1; r >= 0; r--) if (board[idx(r, c)] === EMPTY) return r
  return -1
}

function checkWin(board, player) {
  for (const line of LINES) {
    if (board[line[0]] === player && board[line[1]] === player &&
        board[line[2]] === player && board[line[3]] === player) return line
  }
  return null
}

function isDraw(board) {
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
function legalCols(board) {
  const out = []
  for (const c of MOVE_ORDER) if (board[idx(0, c)] === EMPTY) out.push(c)
  return out
}

// Negamax + alpha-beta + transposition table. Score is from side-to-move
// perspective (negamax convention). sign = +1 when AI is to move.
function search(board, depth, alpha, beta, sign, tt) {
  const key = board.join('') + sign
  const cached = tt.get(key)
  if (cached && cached.depth >= depth) {
    if (cached.flag === 0) return cached
    if (cached.flag === 1 && cached.score <= alpha) return cached
    if (cached.flag === 2 && cached.score >= beta) return cached
  }
  if (depth === 0) return { score: evaluate(board) * sign, move: -1, flag: 0 }

  const player = sign === 1 ? AI : HUMAN
  const moves = legalCols(board)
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
  tt.set(key, { score: bestScore, move: bestMove, depth, flag })
  return { score: bestScore, move: bestMove, flag }
}

function pickAiMove(board, maxDepth) {
  const tt = new Map()
  let best = { move: 3, score: 0 }
  for (let d = 1; d <= maxDepth; d++) {
    const res = search(new Uint8Array(board), d, -Infinity, Infinity, 1, tt)
    best = res
    if (Math.abs(res.score) > 500_000) break
  }
  return best
}

// Confetti burst on win.
function Confetti({ active }) {
  const reduce = useReducedMotion()
  const pieces = useMemo(() => {
    const out = []
    for (let i = 0; i < 60; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = 220 + Math.random() * 200
      out.push({
        id: i,
        x: Math.cos(angle) * speed,
        y: Math.sin(angle) * speed - 200,
        rot: Math.random() * 720 - 360,
        color: ['#fbbf24', '#f43f5e', '#e879f9', '#22d3ee', '#34d399'][i % 5],
        size: 6 + Math.random() * 6,
      })
    }
    return out
  }, [])
  if (!active || reduce) return null
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
      {pieces.map((p) => (
        <motion.div
          key={p.id}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
          animate={{ x: p.x, y: p.y + 500, opacity: 0, rotate: p.rot }}
          transition={{ duration: 1.6, ease: 'easeOut' }}
          className="absolute"
          style={{ width: p.size, height: p.size * 1.4, background: p.color, borderRadius: 2 }}
        />
      ))}
    </div>
  )
}

// The picture: CELL units per hole, one free row on top for the disc in the
// hand, and the edge of the frame around it.
const CELL = 56
const EDGE = 12
const VIEW = { x: -EDGE, y: 0, w: COLS * CELL + EDGE * 2, h: (ROWS + 1) * CELL + EDGE }
const midX = (c) => c * CELL + CELL / 2
const midY = (r) => (r + 1) * CELL + CELL / 2
const FALL_MS = 420 // the longest fall

function Disc({ player, r, c, won }) {
  return (
    <g className="cf-disc" data-won={won || undefined} style={{ '--r': r + 1, transformOrigin: `${midX(c)}px ${midY(r)}px` }}>
      <circle cx={midX(c)} cy={midY(r)} r={CELL * 0.43} fill={`url(#cf-${player})`} />
      <circle cx={midX(c)} cy={midY(r)} r={CELL * 0.27} fill="none" stroke="rgb(0 0 0 / 0.22)" strokeWidth="2.2" />
      <circle cx={midX(c)} cy={midY(r) + 1.2} r={CELL * 0.27} fill="none" stroke="rgb(255 255 255 / 0.35)" strokeWidth="1" />
    </g>
  )
}

export default function ConnectFour() {
  const [shellDifficulty, setShellDifficulty] = useState(() => savedDifficulty('connect-four'))
  const [customValues, setCustomValues] = useState(() => savedCustom('connect-four', CUSTOM_SCHEMA))
  const shellCfg = useMemo(
    () => shellDifficulty === 'Custom' ? customValues : DIFFICULTIES[shellDifficulty] || DIFFICULTIES.Medium,
    [shellDifficulty, customValues],
  )
  const [board, setBoard] = useState(() => emptyBoard())
  const [turn, setTurn] = useState(HUMAN)
  const [winner, setWinner] = useState(0)              // 0 | HUMAN | AI | -1 (draw)
  const [winLine, setWinLine] = useState(null)
  const [hoverCol, setHoverCol] = useState(-1)
  const [depth, setDepth] = useState(6)
  useEffect(() => {
    if (shellCfg.aiDepth) setDepth(Math.max(2, Math.min(9, Math.round(shellCfg.aiDepth))))
  }, [shellCfg.aiDepth])
  const [aiThinking, setAiThinking] = useState(false)
  const [wins, setWins] = useState({ human: 0, ai: 0, draws: 0 })
  const [soundOn, setSoundOn] = useState(true)
  const [lastMove, setLastMove] = useState(-1)
  const [history, setHistory] = useState([])          // boards before each of your moves
  const [undosUsed, setUndosUsed] = useState(0)
  const [analysis, setAnalysis] = useState(null)      // { col, score } of the AI's last search
  const [timeLeft, setTimeLeft] = useState(0)
  const sfxRef = useRef(getSfx())
  const ended = useLater(Boolean(winner), 1300)

  const status = winner ? (winner === HUMAN ? 'won' : 'over') : 'playing'
  const undosLeft = Math.max(0, (shellCfg.undoCount ?? 0) - undosUsed)

  const resetGame = useCallback((swapFirst = false) => {
    setBoard(emptyBoard()); setWinner(0); setWinLine(null)
    setLastMove(-1); setHoverCol(-1); setTurn(swapFirst ? AI : HUMAN)
    setHistory([]); setUndosUsed(0); setAnalysis(null); setAiThinking(false)
  }, [])

  // Take back your last move (and the AI's reply). Finished rounds are
  // already on the tally, so they stay finished.
  const undo = useCallback(() => {
    if (winner || aiThinking || !history.length || undosLeft <= 0) return
    setBoard(history[history.length - 1])
    setHistory((h) => h.slice(0, -1))
    setUndosUsed((n) => n + 1)
    setLastMove(-1); setTurn(HUMAN); setAnalysis(null)
  }, [winner, aiThinking, history, undosLeft])

  const drop = useCallback((currentBoard, col, player) => {
    const r = nextRow(currentBoard, col)
    if (r < 0) return null
    const next = new Uint8Array(currentBoard)
    next[idx(r, col)] = player
    return { board: next, row: r, cell: idx(r, col) }
  }, [])

  const handleColClick = useCallback((col) => {
    if (winner || turn !== HUMAN || aiThinking) return
    const res = drop(board, col, HUMAN)
    if (!res) return
    if (soundOn) sfxRef.current.pop()
    setHistory((h) => [...h, board])
    setBoard(res.board); setLastMove(res.cell)
    const win = checkWin(res.board, HUMAN)
    if (win) {
      setWinner(HUMAN); setWinLine(win)
      setWins((w) => ({ ...w, human: w.human + 1 }))
      if (soundOn) setTimeout(() => sfxRef.current.win(), 100)
      return
    }
    if (isDraw(res.board)) {
      setWinner(-1); setWins((w) => ({ ...w, draws: w.draws + 1 })); return
    }
    setTurn(AI)
  }, [board, winner, turn, aiThinking, drop, soundOn])

  useEffect(() => {
    if (winner || turn !== AI) return
    setAiThinking(true)
    // Your disc lands first: the search holds the page up.
    const t = setTimeout(() => {
      const pick = pickAiMove(board, depth)
      setAnalysis({ col: pick.move + 1, score: pick.score })
      const res = drop(board, pick.move, AI)
      if (!res) { setAiThinking(false); return }
      if (soundOn) sfxRef.current.hit()
      setBoard(res.board); setLastMove(res.cell)
      const win = checkWin(res.board, AI)
      if (win) {
        setWinner(AI); setWinLine(win)
        setWins((w) => ({ ...w, ai: w.ai + 1 }))
        if (soundOn) setTimeout(() => sfxRef.current.death(), 100)
      } else if (isDraw(res.board)) {
        setWinner(-1); setWins((w) => ({ ...w, draws: w.draws + 1 }))
      } else {
        setTurn(HUMAN)
      }
      setAiThinking(false)
    }, FALL_MS)
    return () => clearTimeout(t)
  }, [turn, winner, board, depth, drop, soundOn])

  // Optional per-move clock (Custom mode).
  const moveTimer = shellCfg.moveTimer || 0
  const timedDrop = useRef(null)
  timedDrop.current = () => {
    const cols = legalCols(board)
    handleColClick(cols[Math.floor(Math.random() * cols.length)])
  }
  useEffect(() => {
    if (!moveTimer || winner || turn !== HUMAN) return
    setTimeLeft(moveTimer)
    const end = performance.now() + moveTimer * 1000
    const t = setInterval(() => {
      const left = Math.ceil((end - performance.now()) / 1000)
      setTimeLeft(Math.max(0, left))
      if (left <= 0) { clearInterval(t); timedDrop.current() }
    }, 200)
    return () => clearInterval(t)
  }, [moveTimer, winner, turn, board])

  useGameKeys((k) => {
    if (k === 'u') undo()
    else if (k >= '1' && k <= '7') handleColClick(Number(k) - 1)
  })

  useEffect(() => { sfxRef.current.setEnabled(soundOn) }, [soundOn])

  const mine = turn === HUMAN && !winner && !aiThinking
  const cells = Array.from(board, (v, i) => ({ i, v, r: Math.floor(i / COLS), c: i % COLS }))
  const columns = Array.from({ length: COLS }, (_, c) => c)
  const used = cells.filter((d) => d.v !== EMPTY)

  const buttons = (
    <>
      <Button onClick={() => resetGame(false)}>New game</Button>
      <Button onClick={undo} disabled={Boolean(winner) || aiThinking || !history.length || !undosLeft}>Undo ({undosLeft})</Button>
      <Button onClick={() => resetGame(true)}>AI starts</Button>
    </>
  )

  const overlay = ended ? (
    <>
      <GameOverlay won={winner === HUMAN} title={winner === HUMAN ? 'You win' : winner === AI ? 'The AI wins' : 'A draw'} stats={[['Your wins', wins.human], ['AI wins', wins.ai], ['Draws', wins.draws]]} action="Another round" onAction={() => resetGame(false)} />
      <Confetti active={winner === HUMAN} />
    </>
  ) : null

  return (
    <GameShell
      title="Connect Four"
      category="Board"
      score={wins.human}
      best={wins.ai}
      scoreLabel="Your wins"
      bestLabel="AI wins"
      trackBest={false}
      levelLabel="Look-ahead"
      level={depth}
      status={status}
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn((s) => !s)}
      onRestart={() => resetGame(false)}
      overlay={overlay}
      ownEndScreen
      extraStats={
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Draws</span>
            <span className="text-xl font-bold text-cyan-300 tabular-nums">{wins.draws}</span>
          </div>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Turn</span>
            <span className={`text-sm font-bold ${turn === HUMAN ? 'text-amber-300' : 'text-rose-300'}`}>
              {turn === HUMAN ? 'You' : 'AI'}
            </span>
          </div>
          {moveTimer > 0 && (
            <div className="flex flex-col items-start">
              <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Clock</span>
              <span className={`text-xl font-bold tabular-nums ${timeLeft <= 3 ? 'text-rose-300' : 'text-cyan-300'}`}>{timeLeft}s</span>
            </div>
          )}
          {Boolean(shellCfg.showAnalysis) && (
            <div className="flex flex-col items-start">
              <span className="text-[10px] uppercase tracking-widest text-ink-1/40">AI reads</span>
              <span className="text-sm font-bold text-violet-300 tabular-nums">
                {!analysis ? '—' : `col ${analysis.col} · ${analysis.score > 500_000 ? 'winning' : analysis.score < -500_000 ? 'losing' : (analysis.score > 0 ? '+' : '') + analysis.score}`}
              </span>
            </div>
          )}
        </div>
      }
      controls={[
        { key: 'Click / 1-7', label: 'Drop a piece in a column' },
        { key: 'U',     label: 'Undo (if the difficulty allows it)' },
        { key: 'R',     label: 'Restart' },
      ]}
      rules={RULES}
      difficulty={shellDifficulty}
      onDifficultyChange={setShellDifficulty}
      difficultyModes={['Easy', 'Medium', 'Hard', 'Custom']}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      mobile={<BoardTools at="board" cols={3}>{buttons}</BoardTools>}
      footer={
        <>
          <BoardTools at="rail">{buttons}</BoardTools>
          <RailSet label={`The AI looks ${depth} moves ahead`} cols={1}>
            <Slider min={2} max={9} value={depth} onChange={setDepth} accent="amber" aria-label="How many moves the AI looks ahead" />
          </RailSet>
        </>
      }
    >
      <BoardTable
        look="radial-gradient(80% 60% at 50% 0%, rgb(96 150 255 / 0.2), transparent 75%), radial-gradient(60% 40% at 50% 110%, rgb(255 170 60 / 0.1), transparent 70%), linear-gradient(#0d1730, #060a16)"
        theirs={{ name: 'AI', disc: DISCS.red, active: !mine && !winner, note: aiThinking ? 'Thinking…' : winner === AI ? 'Four in a row' : 'Red', tray: tray(21 - used.filter((d) => d.v === AI).length, DISCS.red, 'discs left') }}
        mine={{ name: 'You', disc: DISCS.gold, active: mine, note: winner === HUMAN ? 'Four in a row' : mine ? 'Your move' : 'Gold', tray: tray(21 - used.filter((d) => d.v === HUMAN).length, DISCS.gold, 'discs left') }}
      >
        <svg data-board viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} style={fitBoard(VIEW.w, VIEW.h)} className="cf-board">
          <defs>
            <linearGradient id="cf-face" x1="0" y1="0" x2="0.35" y2="1">
              <stop offset="0" stopColor="#3f74ee" />
              <stop offset="0.5" stopColor="#2450c4" />
              <stop offset="1" stopColor="#173488" />
            </linearGradient>
            <linearGradient id="cf-ring" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0f2670" />
              <stop offset="1" stopColor="#7ea4ff" />
            </linearGradient>
            <radialGradient id="cf-1" cx="0.38" cy="0.3" r="0.75">
              <stop offset="0" stopColor="#fff1c2" /><stop offset="0.45" stopColor="#f8b92f" /><stop offset="1" stopColor="#b8720f" />
            </radialGradient>
            <radialGradient id="cf-2" cx="0.38" cy="0.3" r="0.75">
              <stop offset="0" stopColor="#ffb0ba" /><stop offset="0.45" stopColor="#e6344f" /><stop offset="1" stopColor="#8c1028" />
            </radialGradient>
            <mask id="cf-holes">
              <rect x={VIEW.x} y={CELL - EDGE} width={VIEW.w} height={ROWS * CELL + EDGE * 2} fill="white" />
              {cells.map((d) => <circle key={d.i} cx={midX(d.c)} cy={midY(d.r)} r={CELL * 0.4} fill="black" />)}
            </mask>
            <clipPath id="cf-inside"><rect x="0" y={-CELL} width={COLS * CELL} height={(ROWS + 2) * CELL} /></clipPath>
          </defs>

          {/* The back of the frame, seen through the empty holes */}
          <rect x={VIEW.x + 2} y={CELL - EDGE + 8} width={VIEW.w - 4} height={ROWS * CELL + EDGE * 2 - 12} rx="16" fill="#081230" />

          <g clipPath="url(#cf-inside)">
            {used.map((d) => <Disc key={d.i} player={d.v} r={d.r} c={d.c} won={winLine?.includes(d.i)} />)}
          </g>

          <rect x={VIEW.x + 1} y={CELL - EDGE + 1} width={VIEW.w - 2} height={ROWS * CELL + EDGE * 2 - 2} rx="17" fill="url(#cf-face)" stroke="#8fb0ff" strokeOpacity="0.55" strokeWidth="1.5" mask="url(#cf-holes)" />
          {cells.map((d) => <circle key={d.i} cx={midX(d.c)} cy={midY(d.r)} r={CELL * 0.415} fill="none" stroke="url(#cf-ring)" strokeWidth="2.6" />)}

          {/* The disc in your hand over the column under the mouse, and a small
              mark over every column that has room. */}
          {mine && columns.map((c) => (nextRow(board, c) < 0 ? null : hoverCol === c
            ? <circle key={c} cx={midX(c)} cy={CELL * 0.42} r={CELL * 0.38} fill="url(#cf-1)" />
            : <path key={c} d={`M${midX(c) - 6} ${CELL * 0.48}l6 6 6-6`} className="cf-mark" />))}

          {lastMove >= 0 && !winLine && <circle key={lastMove} cx={midX(lastMove % COLS)} cy={midY(Math.floor(lastMove / COLS))} r="5" fill="#fff" opacity="0.85" className="cf-last" />}
          {winLine && (
            <line
              x1={midX(winLine[0] % COLS)} y1={midY(Math.floor(winLine[0] / COLS))} x2={midX(winLine[3] % COLS)} y2={midY(Math.floor(winLine[3] / COLS))}
              className="cf-line" pathLength="1"
            />
          )}

          {columns.map((c) => (
            <rect
              key={c}
              x={c * CELL} y={0} width={CELL} height={VIEW.h}
              fill="transparent"
              onClick={() => handleColClick(c)}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHoverCol(c) }}
              onPointerLeave={() => setHoverCol((h) => (h === c ? -1 : h))}
              style={{ cursor: mine ? 'pointer' : 'default' }}
            />
          ))}
        </svg>
      </BoardTable>
    </GameShell>
  )
}
