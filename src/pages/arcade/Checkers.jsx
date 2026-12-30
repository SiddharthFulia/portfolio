// Checkers (English draughts) — 8×8, 12 pieces per side.
//
// Rules implemented:
//   • Diagonal moves on dark squares only.
//   • Forced captures (jumps): if a jump is available, the player MUST
//     jump. Non-capturing moves are hidden when captures exist.
//   • Multi-jump chains: after a jump, if more jumps are available with
//     the same piece, the chain continues until no more.
//   • King promotion when a man reaches the back rank. Kings move
//     and jump both diagonals.
//
// AI: alpha-beta minimax on the move tree. Evaluator counts material
// (kings = 3× men), positional weight (advancing pawns, centre control),
// and back-row control. Difficulty slider bumps depth 4 / 6 / 8. Move
// ordering prioritises multi-captures for stronger pruning.
//
// UI: click to select, click to move. Valid destinations glow emerald.
// Undo unwinds the last full ply. Colour themes: 'wood', 'stone', 'crimson'.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import BoardTable, { BoardTools, DISCS, tray } from '../../components/arcade/BoardTable'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import { fitBoard } from '../../components/arcade/fitBoard'
import glide, { GLIDE_MS } from '../../components/arcade/glide'
import useGameKeys from '../../components/arcade/useGameKeys'
import useLater from '../../components/arcade/useLater'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { Button } from '../../components/ui'
import CategoryRail from '../../components/redesign/ui/CategoryRail'
import { getSfx } from '../../components/arcade/sfx'
import './checkers.css'

const RULES = [
  { heading: 'Goal', body: 'Capture all of your opponent\'s pieces, or leave them with no legal moves. English draughts is a race for territory and material.' },
  { heading: 'Setup', body: 'Each side starts with 12 pieces on the dark squares of the three back rows. You play the red pieces at the bottom; the AI plays the dark pieces at the top. Only dark squares are used.' },
  { heading: 'Movement', body: 'Regular pieces ("men") move one square diagonally forward. Kings move one square diagonally in either direction. You cannot land on an occupied square (unless jumping).' },
  { heading: 'Captures & forced-jump rule', body: 'Jumping an opponent piece is done by hopping over it to the empty diagonal square beyond. When any jump is available, you MUST take it — non-capturing moves are hidden while captures exist. After landing, if the same piece can jump again, the chain continues until no more jumps are possible.' },
  { heading: 'King promotion', body: 'A man that lands on the opponent\'s back rank is instantly crowned a King (marked with a crown). Kings move and jump in both diagonal directions.' },
  { heading: 'Draws', body: 'Chess-like 40-move / three-fold repetition rules aren\'t enforced here, but a position where neither side can force progress is a practical draw — restart the round.' },
  { heading: 'AI evaluation', body: 'Alpha-beta minimax to configured depth. Material with kings weighted 2-4× a man, plus positional weight for advancing pawns and centre control. Multi-capture moves are ordered first for stronger pruning.' },
  { heading: 'Difficulty', body: 'Easy: depth 4, kings worth 2, forced captures on. Hard: depth 8, kings worth 4, forced captures on. Custom exposes AI depth, king value, forced-capture rule and multi-jump chain rule.' },
]

const DIFFICULTIES = {
  Easy:   { aiDepth: 4, kingValue: 2, forcedCapture: true, multiJump: true },
  Medium: { aiDepth: 6, kingValue: 3, forcedCapture: true, multiJump: true },
  Hard:   { aiDepth: 8, kingValue: 4, forcedCapture: true, multiJump: true },
}

const CUSTOM_SCHEMA = {
  aiDepth:       { label: 'AI depth',            min: 3, max: 9, step: 1, default: 6 },
  kingValue:     { label: 'King value ×',        min: 2, max: 5, step: 1, default: 3 },
  forcedCapture: { label: 'Forced captures (0/1)', min: 0, max: 1, step: 1, default: 1 },
  multiJump:     { label: 'Multi-jump chain (0/1)', min: 0, max: 1, step: 1, default: 1 },
}

const N = 8
const EMPTY = 0
const HUMAN_MAN  = 1
const HUMAN_KING = 2
const AI_MAN     = 3
const AI_KING    = 4

const isHuman = (v) => v === HUMAN_MAN || v === HUMAN_KING
const isAI    = (v) => v === AI_MAN    || v === AI_KING
const isKing  = (v) => v === HUMAN_KING || v === AI_KING
const owner   = (v) => isHuman(v) ? 'human' : isAI(v) ? 'ai' : null

const DIRS_HUMAN = [[-1, -1], [-1, 1]]
const DIRS_AI    = [[ 1, -1], [ 1, 1]]
const DIRS_ALL   = [[-1, -1], [-1, 1], [ 1, -1], [ 1, 1]]

const idx = (r, c) => r * N + c
const inBounds = (r, c) => r >= 0 && r < N && c >= 0 && c < N

function initialBoard() {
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
function legalMoves(board, side, rules) {
  const captures = []
  const quiet = []
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const v = board[idx(r, c)]
      if (v === EMPTY) continue
      if (owner(v) !== side) continue
      const chains = findCaptureChains(board, r, c, v, [], new Set(), rules.multiJump)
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

// Recursive capture-chain finder.
function findCaptureChains(board, r, c, piece, pathSoFar, capsSoFar, multiJump) {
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
    if (board[idx(lr, lc)] !== EMPTY) continue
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
    const sub = findCaptureChains(board, lr, lc, nextPiece, newPath, newCaps, multiJump)
    if (sub.length === 0) {
      results.push({ path: newPath, caps: [...newCaps], becomesKing: false })
    } else {
      results.push(...sub)
    }
  }
  if (!extended && pathSoFar.length === 0) return []
  return results
}

function applyMove(board, move) {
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

function countPieces(board) {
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
function evaluate(board, rules) {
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

function search(board, depth, alpha, beta, side, rules) {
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

function pickAiMove(board, depth, rules) {
  const r = search(board, depth, -Infinity, Infinity, 'ai', rules)
  return r.move
}

// `look` is the table the board stands on.
const THEMES = {
  wood: {
    label: 'Wood', light: '#ecd3a0', dark: '#7c431b', rim: '#4a2a10',
    look: 'radial-gradient(75% 60% at 50% 0%, rgb(255 190 110 / 0.2), transparent 75%), repeating-linear-gradient(90deg, rgb(0 0 0 / 0.2) 0 2px, transparent 2px 150px), linear-gradient(#2c180a, #150a04)',
  },
  stone: {
    label: 'Stone', light: '#cfd4dc', dark: '#454f5f', rim: '#232a35',
    look: 'radial-gradient(75% 60% at 50% 0%, rgb(180 205 255 / 0.16), transparent 75%), linear-gradient(#1b212b, #0c0f14)',
  },
  crimson: {
    label: 'Crimson', light: '#f2c9bd', dark: '#7f1f28', rim: '#3d0b12',
    look: 'radial-gradient(75% 60% at 50% 0%, rgb(255 130 130 / 0.18), transparent 75%), linear-gradient(#2a0a10, #120407)',
  },
}

const Crown = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 18h16v2.500H4V18zM6 16 3.500 7.500 8.500 11 12 5l3.500 6 5-3.500L18 16H6z" />
  </svg>
)

const spot = (i) => ({ left: `${(i % N) * 12.5}%`, top: `${Math.floor(i / N) * 12.5}%` })

function Piece({ i, v, picked, last }) {
  const ref = useRef(null)
  // The piece that has just moved slides in from where it stood.
  useLayoutEffect(() => {
    if (!last || last.path[last.path.length - 1] !== i) return
    const way = [last.from, ...last.path.slice(0, -1)]
    glide(ref.current, way.map((j) => [((j % N) - (i % N)) * 100, (Math.floor(j / N) - Math.floor(i / N)) * 100]), { lift: last.taken.length > 0 })
  }, [last]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={ref} className="ck-piece" style={spot(i)}>
      <div className="disc" style={isHuman(v) ? DISCS.red : DISCS.dark} data-king={isKing(v) || undefined} data-picked={picked || undefined}>
        {isKing(v) ? <Crown /> : null}
      </div>
    </div>
  )
}

export default function Checkers() {
  const [shellDifficulty, setShellDifficulty] = useState(() => savedDifficulty('checkers'))
  const [customValues, setCustomValues] = useState(() => savedCustom('checkers', CUSTOM_SCHEMA))
  const shellCfg = useMemo(
    () => shellDifficulty === 'Custom' ? customValues : DIFFICULTIES[shellDifficulty] || DIFFICULTIES.Medium,
    [shellDifficulty, customValues],
  )
  const rules = useMemo(() => ({
    kingValue: shellCfg.kingValue ?? 3,
    forcedCapture: Boolean(shellCfg.forcedCapture ?? true),
    multiJump: Boolean(shellCfg.multiJump ?? true),
  }), [shellCfg])
  const [board, setBoard] = useState(() => initialBoard())
  const [turn, setTurn] = useState('human')
  const [selected, setSelected] = useState(-1)
  const [depth, setDepth] = useState(6)
  useEffect(() => {
    if (shellCfg.aiDepth) setDepth(Math.max(3, Math.min(9, Math.round(shellCfg.aiDepth))))
  }, [shellCfg.aiDepth])
  const [aiThinking, setAiThinking] = useState(false)
  const [gameOver, setGameOver] = useState(null)
  const [theme, setTheme] = useState('wood')
  const [soundOn, setSoundOn] = useState(true)
  const [history, setHistory] = useState([])
  const [last, setLast] = useState(null) // the last move: { from, path, taken: [[square, piece]] }
  const sfxRef = useRef(getSfx())

  const T = THEMES[theme]
  const { hMen, hKing, aMen, aKing } = useMemo(() => countPieces(board), [board])
  const humanCount = hMen + hKing
  const aiCount = aMen + aKing

  const humanMoves = useMemo(
    () => turn === 'human' ? legalMoves(board, 'human', rules) : [],
    [board, turn, rules]
  )
  const movesFromSelected = useMemo(
    () => humanMoves.filter((m) => m.from === selected),
    [humanMoves, selected]
  )

  const ended = useLater(Boolean(gameOver))
  const status = gameOver ? (gameOver === 'human' ? 'won' : 'over') : 'playing'

  const resetGame = useCallback(() => {
    setBoard(initialBoard()); setTurn('human'); setSelected(-1)
    setGameOver(null); setHistory([]); setAiThinking(false); setLast(null)
  }, [])

  const undo = useCallback(() => {
    // Back to your own last turn — stopping on the AI's would just replay it.
    let i = history.length - 1
    while (i >= 0 && history[i].turn !== 'human') i--
    if (i < 0) return
    setBoard(history[i].board); setTurn('human')
    setGameOver(null); setSelected(-1); setAiThinking(false); setLast(null)
    setHistory(history.slice(0, i))
  }, [history])
  useGameKeys((k) => { if (k === 'u') undo() })

  const doMove = useCallback((move, side) => {
    const next = applyMove(board, move)
    setHistory((h) => [...h, { board, turn }])
    setBoard(next); setSelected(-1)
    setLast({ from: move.from, path: move.path, taken: move.captures.map((c) => [c, board[c]]) })
    if (move.captures.length > 0) {
      if (soundOn) sfxRef.current.hit()
    } else {
      if (soundOn) sfxRef.current.pop()
    }
    setTurn(side === 'human' ? 'ai' : 'human')
  }, [board, turn, soundOn])

  const handleCellClick = useCallback((r, c) => {
    if (gameOver || aiThinking || turn !== 'human') return
    const i = idx(r, c)
    const v = board[i]
    if (isHuman(v)) {
      if (humanMoves.some((m) => m.from === i)) setSelected(i)
      return
    }
    if (selected < 0) return
    const move = movesFromSelected.find((m) => m.path[m.path.length - 1] === i)
    if (!move) return
    doMove(move, 'human')
  }, [board, gameOver, aiThinking, turn, humanMoves, movesFromSelected, selected, doMove])

  useEffect(() => {
    if (gameOver || turn !== 'ai') return
    const aiMoves = legalMoves(board, 'ai', rules)
    if (aiMoves.length === 0) { setGameOver('human'); return }
    setAiThinking(true)
    // Your piece arrives first: the search holds the page up.
    const t = setTimeout(() => {
      const move = pickAiMove(board, depth, rules)
      if (!move) { setGameOver('human'); setAiThinking(false); return }
      doMove(move, 'ai')
      setAiThinking(false)
    }, GLIDE_MS + 30)
    return () => clearTimeout(t)
  }, [turn, board, depth, gameOver, doMove, rules])

  useEffect(() => {
    if (gameOver) return
    if (humanCount === 0) { setGameOver('ai'); return }
    if (aiCount === 0) { setGameOver('human'); return }
    if (turn === 'human' && humanMoves.length === 0 && !aiThinking) { setGameOver('ai'); return }
  }, [humanCount, aiCount, humanMoves.length, turn, aiThinking, gameOver])

  useEffect(() => { sfxRef.current.setEnabled(soundOn) }, [soundOn])

  const destSet = useMemo(
    () => new Set(movesFromSelected.map((m) => m.path[m.path.length - 1])),
    [movesFromSelected]
  )

  const overlay = ended ? (
    <GameOverlay won={gameOver === 'human'} title={gameOver === 'human' ? 'You win' : gameOver === 'ai' ? 'The AI wins' : 'A draw'} stats={[['Your pieces', humanCount], ['AI pieces', aiCount]]} action="New game" onAction={resetGame} />
  ) : null

  // A forced jump is easy to miss: the pieces that can take one are marked.
  const mustJump = rules.forcedCapture && humanMoves.some((m) => m.captures.length > 0)
  const jumpers = useMemo(() => new Set(mustJump ? humanMoves.map((m) => m.from) : []), [mustJump, humanMoves])
  const mine = turn === 'human' && !gameOver

  const buttons = (
    <>
      <Button onClick={undo} disabled={history.length === 0}>Undo</Button>
      <Button onClick={resetGame}>New game</Button>
    </>
  )

  return (
    <GameShell
      title="Checkers"
      category="Board"
      score={humanCount}
      best={aiCount}
      scoreLabel="Your pieces"
      bestLabel="AI pieces"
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
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Kings</span>
            <span className="text-xl font-bold text-amber-300 tabular-nums">{hKing} / {aKing}</span>
          </div>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Turn</span>
            <span className={`text-sm font-bold ${turn === 'human' ? 'text-amber-300' : 'text-rose-300'}`}>
              {turn === 'human' ? 'You' : 'AI'}
            </span>
          </div>
        </div>
      }
      controls={[
        { key: 'Click',  label: 'Select piece, then destination' },
        { key: 'U',      label: 'Undo your last move' },
        { key: 'R',      label: 'Restart' },
      ]}
      rules={RULES}
      difficulty={shellDifficulty}
      onDifficultyChange={setShellDifficulty}
      difficultyModes={['Easy', 'Medium', 'Hard', 'Custom']}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      mobile={<BoardTools at="board">{buttons}</BoardTools>}
      footer={
        <>
          <BoardTools at="rail">{buttons}</BoardTools>
          <div className="rail-set">
            <p aria-hidden="true">Board</p>
            <CategoryRail small label="Board" cell={52} value={theme} onChange={setTheme} options={Object.keys(THEMES).map((k) => ({ key: k, label: THEMES[k].label }))} />
          </div>
        </>
      }
    >
      <BoardTable
        look={T.look}
        theirs={{ name: 'AI', disc: DISCS.dark, active: turn === 'ai' && !gameOver, note: aiThinking ? 'Thinking…' : `${aiCount} pieces left`, tray: tray(12 - humanCount, DISCS.red, 'of your pieces taken') }}
        mine={{ name: 'You', disc: DISCS.red, active: mine, note: !mine ? `${humanCount} pieces left` : selected >= 0 ? 'Pick where it goes' : mustJump ? 'You have to jump' : 'Your move', tray: tray(12 - aiCount, DISCS.dark, 'AI pieces taken') }}
      >
        <div data-board className="ck-board" style={{ ...fitBoard(1, 1), '--rim': T.rim, '--light': T.light, '--dark': T.dark }}>
          <div className="ck-squares">
            {Array.from({ length: N * N }).map((_, i) => {
              const r = Math.floor(i / N), c = i % N
              const isDest = destSet.has(i)
              return (
                <div
                  key={i}
                  onClick={() => handleCellClick(r, c)}
                  className="ck-square"
                  data-dark={(r + c) % 2 === 1 || undefined}
                  data-was={last && (last.from === i || last.path.includes(i)) ? '' : undefined}
                  data-to={isDest || undefined}
                  data-jumper={jumpers.has(i) && selected < 0 ? '' : undefined}
                  style={{ cursor: mine && !aiThinking && (isDest || isHuman(board[i])) ? 'pointer' : 'default' }}
                />
              )
            })}
            {last?.taken.map(([i, v]) => (
              <div key={`${last.from}-${last.path}-${i}`} className="ck-piece ck-gone" style={{ ...spot(i), '--ms': `${GLIDE_MS * last.path.length}ms` }}>
                <div className="disc" style={isHuman(v) ? DISCS.red : DISCS.dark} />
              </div>
            ))}
            {Array.from(board).map((v, i) => (v === EMPTY ? null : <Piece key={`${i}-${owner(v)}`} i={i} v={v} picked={selected === i} last={last} />))}
          </div>
        </div>
      </BoardTable>
    </GameShell>
  )
}
