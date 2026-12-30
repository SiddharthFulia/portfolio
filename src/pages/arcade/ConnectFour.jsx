// Connect Four: seven columns, six rows, against the computer.
//
// connect-four/engine.js is the game without a picture, the computer's search
// runs beside the page (think.worker.js). connect-four/Board.jsx is the board
// with its discs and hands, Art.jsx the room, connect-four.css moves the discs.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Bot, RotateCcw, TriangleAlert, Undo2 } from 'lucide-react'
import BoardTable, { BoardTool, BoardTools, DISCS, discs, piles } from '../../components/arcade/BoardTable'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import makeThinker from '../../components/arcade/thinker'
import useGameKeys from '../../components/arcade/useGameKeys'
import useLater from '../../components/arcade/useLater'
import useSound from '../../components/arcade/useSound'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { Button } from '../../components/ui'
import Board, { calm, fallMs } from './connect-four/Board'
import { AI, EMPTY, HUMAN, cellsOf, checkWin, emptyBoard, idx, isDraw, legalCols, nextRow, pickAiMove, winsIn, wordsFor } from './connect-four/engine'
import * as sounds from './connect-four/sounds'
import './connect-four.css'

const RULES = [
  { heading: 'Goal', body: 'Be the first to line up four of your discs in a row — horizontally, vertically or diagonally — on the 7-column, 6-row board.' },
  { heading: 'How discs fall', body: 'Choose a column to drop your disc. It lands on the lowest empty place in that column. You cannot leave a disc in mid-air — gravity always applies.' },
  { heading: 'Turn order', body: 'You (gold) move first unless you let the computer begin ("It begins"). After each of your discs the computer drops one of its own. If all 42 places fill without four in a row, the game is a draw.' },
  { heading: 'Winning lines', body: 'There are 69 possible fours on the board. Blocks are as important as attacks — two columns your opponent would have to close at the same time usually decide the game.' },
  { heading: 'How the computer plays', body: 'It tries every column, then every answer to it, and so on, as many moves ahead as the difficulty allows. While it thinks, its disc hovers over the column it likes best so far.' },
  { heading: 'Difficulty', body: 'Easy looks 4 moves ahead and lets you undo three times, Medium looks 6 ahead with one undo. Hard looks 8 ahead without undo, and the computer says what it thinks of its position. In Custom you set all of that yourself, and a time per move if you like: when it runs out, a disc drops in a random column.' },
  { heading: 'Warn me', body: 'With this on, the place where the computer would have four with its next disc is marked. It is off until you turn it on.' },
]

const DIFFICULTIES = {
  Easy:   { aiDepth: 4, moveTimer: 0, undoCount: 3, showAnalysis: false },
  Medium: { aiDepth: 6, moveTimer: 0, undoCount: 1, showAnalysis: false },
  Hard:   { aiDepth: 8, moveTimer: 0, undoCount: 0, showAnalysis: true  },
}

const CUSTOM_SCHEMA = {
  aiDepth:      { label: 'Moves it looks ahead', min: 2, max: 9,  step: 1, default: 6 },
  moveTimer:    { label: 'Seconds per move, 0 for no limit', min: 0, max: 60, step: 5, default: 20 },
  undoCount:    { label: 'Undos per game',     min: 0, max: 10, step: 1, default: 1 },
  showAnalysis: { label: 'It says what it thinks (0 or 1)', min: 0, max: 1, step: 1, default: 0 },
}

const CONTROLS = [
  { key: '← →', label: 'Choose a column', touch: false },
  { key: 'Space', label: 'Drop', touch: false },
  { key: 'Click / 1-7', label: 'Drop in that column' },
  { key: 'U', label: 'Undo' },
  { key: 'R', label: 'New game' },
]

const FALL_MS = 420 // the longest fall; the computer drops no sooner
const STEP_MS = 105 // from one column to the next while it makes up its mind
const WARN = 'codex.connect-four.warn'
const readWarn = () => { try { return localStorage.getItem(WARN) === 'on' } catch { return false } }
const opinion = (score) => (score > 500_000 ? 'It sees its four coming' : score < -500_000 ? 'It sees no way out' : score > 30 ? 'It likes its position' : score < -30 ? 'It feels pressed' : 'It calls this even')

export default function ConnectFour() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('connect-four'))
  const [customValues, setCustomValues] = useState(() => savedCustom('connect-four', CUSTOM_SCHEMA))
  const cfg = useMemo(() => (difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty] || DIFFICULTIES.Medium), [difficulty, customValues])
  const depth = Math.max(2, Math.min(9, Math.round(cfg.aiDepth || 6)))

  const [board, setBoard] = useState(emptyBoard)
  const [turn, setTurn] = useState(HUMAN)
  const [first, setFirst] = useState(HUMAN)       // who begins a round
  const [winner, setWinner] = useState(0)         // 0 | HUMAN | AI | -1 (draw)
  const [winLine, setWinLine] = useState(null)
  const [result, setResult] = useState(null)      // { title, text } of a finished round
  const [wins, setWins] = useState({ [HUMAN]: 0, [AI]: 0 })
  const [lastMove, setLastMove] = useState(-1)
  const [history, setHistory] = useState([])      // { board, col }: before each of your moves, and the move
  const [undosUsed, setUndosUsed] = useState(0)
  const [score, setScore] = useState(null)        // what the computer thinks of its position
  const [gone, setGone] = useState(null)          // discs that leave the board
  const [says, setSays] = useState('')
  const [begun, setBegun] = useState(false)
  const [warn, setWarn] = useState(readWarn)
  const [timeLeft, setTimeLeft] = useState(0)
  const [soundOn, toggleSound] = useSound()
  const thinker = useRef(null), theirs = useRef(null), count = useRef(0)

  const ended = useLater(Boolean(winner), 1300)
  const mine = turn === HUMAN && !winner
  const undosLeft = Math.max(0, (cfg.undoCount ?? 0) - undosUsed)
  const canUndo = !winner && history.length > 0 && undosLeft > 0
  const threats = useMemo(() => (warn && mine ? winsIn(board, AI) : []), [warn, mine, board])

  useEffect(() => {
    const t = makeThinker(() => new Worker(new URL('./connect-four/think.worker.js', import.meta.url), { type: 'module' }), pickAiMove)
    thinker.current = t
    t.wake()
    return () => t.close()
  }, [])

  const leave = (is, list) => {
    if (calm.matches || !list.length) return
    setGone({ id: ++count.current, is, list: list.map((d) => ({ ...d, w: Math.random() })) })
  }
  useEffect(() => {
    if (!gone) return undefined
    const t = setTimeout(() => setGone(null), 1600)
    return () => clearTimeout(t)
  }, [gone])

  const start = (begins = first) => {
    const old = cellsOf(board)
    if (old.length) sounds.pour(old.length)
    leave('pour', old)
    setBoard(emptyBoard()); setWinner(0); setWinLine(null); setLastMove(-1); theirs.current(null)
    setHistory([]); setUndosUsed(0); setScore(null); setTurn(begins)
    setSays(begins === HUMAN ? 'New game. Your move.' : 'New game. The computer begins.')
  }
  const letBegin = (who) => { setFirst(who); start(who) }

  // Your last disc and the computer's answer to it. A finished round is
  // already counted, so it stays finished.
  const undo = () => {
    if (!canUndo || !mine) return
    const before = history[history.length - 1].board
    leave('up', cellsOf(board).filter((d) => before[d.i] === EMPTY))
    sounds.undo()
    setBoard(before); setHistory((h) => h.slice(0, -1)); setUndosUsed((n) => n + 1)
    setLastMove(-1); setScore(null); setSays('Taken back. Your move.')
  }

  const drop = (who, col, yours) => {
    const r = nextRow(board, col), next = new Uint8Array(board)
    next[idx(r, col)] = who
    setBoard(next); setLastMove(idx(r, col)); theirs.current(null)
    sounds.fall(col, who === HUMAN, calm.matches ? 0 : fallMs(r))
    const line = checkWin(next, who), end = line ? who : isDraw(next) ? -1 : 0
    const told = `${who === HUMAN ? 'You' : 'Computer'}: column ${col + 1}.`
    if (!end) {
      setTurn(who === HUMAN ? AI : HUMAN)
      setSays(who === HUMAN ? told : `${told} Your move.`)
      return
    }
    const about = { title: end === HUMAN ? 'You win' : end === AI ? 'The computer wins' : 'A draw', text: wordsFor(next, end, line, yours?.board, yours?.col) }
    setWinner(end); setWinLine(line); setResult(about)
    if (line) setWins((w) => ({ ...w, [who]: w[who] + 1 }))
    setSays(`${told} ${about.title}. ${about.text}`)
  }

  const press = (col) => {
    if (ended) { start(); return }
    if (!mine) return
    if (nextRow(board, col) < 0) { setSays(`Column ${col + 1} is full.`); return }
    const yours = { board, col }
    setBegun(true)
    setHistory((h) => [...h, yours])
    drop(HUMAN, col, yours)
  }

  // The computer's turn. Its disc hangs over the column it likes best so far,
  // from its first look on, and falls when yours has landed and it is sure.
  const answer = useRef(null)
  answer.current = (move) => { setScore(move.score); drop(AI, move.move, history[history.length - 1]) }
  useEffect(() => {
    if (winner || turn !== AI) return undefined
    const began = performance.now(), way = []
    let at = -1, off = false, timer = 0
    const show = (c) => { at = c; theirs.current(c) }
    const walk = () => { if (way.length) show(way.shift()); timer = setTimeout(walk, STEP_MS) }
    timer = setTimeout(walk, 90)
    thinker.current.ask([board, depth], (c) => { if (c !== (way.at(-1) ?? at)) way.push(c) }).then((move) => {
      if (off) return
      clearTimeout(timer)
      const left = Math.max(0, FALL_MS - (performance.now() - began))
      // As many of its thoughts as there is time for. The last one is the move.
      const steps = (way.length ? way : [move.move]).slice(-Math.max(1, Math.floor(left / STEP_MS) - 1))
      const last = Math.max(left, steps.length === 1 && at === move.move ? 0 : STEP_MS)
      const next = () => { if (steps.length) { show(steps.shift()); timer = setTimeout(next, STEP_MS) } }
      timer = setTimeout(next, at < 0 ? 60 : 0)
      const fall = setTimeout(() => { clearTimeout(timer); answer.current(move) }, last)
      timers.push(fall)
    })
    const timers = []
    return () => { off = true; clearTimeout(timer); timers.forEach(clearTimeout); thinker.current?.drop() }
  }, [turn, winner, board, depth])

  // The four light up as the css shows them, then the end sounds.
  useEffect(() => {
    if (!winner) return undefined
    const mineWon = winner === HUMAN
    const timers = winner === -1 ? [setTimeout(sounds.drawn, 600)] : [0, 1, 2, 3].map((n) => setTimeout(() => sounds.lit(n, mineWon), 480 + n * 130)).concat(setTimeout(mineWon ? sounds.won : sounds.lost, 1080))
    return () => timers.forEach(clearTimeout)
  }, [winner])

  // The clock of Custom. It waits while the page is hidden or the rules are open.
  const limit = cfg.moveTimer || 0
  const late = useRef(null)
  late.current = () => { const free = legalCols(board); press(free[Math.floor(Math.random() * free.length)]) }
  useEffect(() => {
    if (!limit || !mine) return undefined
    let left = limit * 1000, seen = performance.now()
    setTimeLeft(limit)
    const t = setInterval(() => {
      const now = performance.now(), passed = now - seen
      seen = now
      if (document.hidden || passed > 1000 || document.querySelector('[role="dialog"]')) return
      left -= passed
      setTimeLeft(Math.max(0, Math.ceil(left / 1000)))
      if (left <= 0) { clearInterval(t); late.current() }
    }, 200)
    return () => clearInterval(t)
  }, [limit, mine, board])

  const setWarning = (on) => {
    setWarn(on)
    try { localStorage.setItem(WARN, on ? 'on' : 'off') } catch { /* private window */ }
  }

  useGameKeys((k) => { if (k === 'u') undo() })

  const used = cellsOf(board)
  const left = (who) => 21 - used.filter((d) => d.who === who).length
  const counted = (who) => wins[who] - (winner === who && !ended ? 1 : 0)

  // The frame around the board is drawn again only when something in it changes.
  const act = useRef(null)
  act.current = { undo, start, letBegin, setWarning }
  const tools = useMemo(() => (
    <>
      <BoardTool Icon={Undo2} onClick={() => act.current.undo()} disabled={!canUndo}>Undo ({undosLeft})</BoardTool>
      <BoardTool Icon={RotateCcw} onClick={() => act.current.start()}>New game</BoardTool>
      <BoardTool Icon={Bot} on={first === AI} onClick={() => act.current.letBegin(first === AI ? HUMAN : AI)} title="Let the computer begin">It begins</BoardTool>
      <BoardTool Icon={TriangleAlert} on={warn} onClick={() => act.current.setWarning(!warn)} title="Mark the place where the computer would have four">Warn me</BoardTool>
    </>
  ), [canUndo, undosLeft, first, warn])
  const rail = useMemo(() => <BoardTools at="rail">{tools}</BoardTools>, [tools])
  const thumb = useMemo(() => (ended
    ? <BoardTools at="board" cols={1} end><Button variant="primary" onClick={() => act.current.start()}>Next round</Button></BoardTools>
    : <BoardTools at="board" cols={4}>{tools}</BoardTools>), [ended, tools])
  const yours = counted(HUMAN), its = counted(AI)
  const numbers = useMemo(() => [
    discs('You', yours, Math.max(3, yours, its), DISCS.gold),
    discs('Computer', its, Math.max(3, yours, its), DISCS.red),
    ...(limit > 0 ? [{ label: 'Time to move', value: `${timeLeft} s`, bar: timeLeft / limit, low: timeLeft <= 3 }] : []),
  ], [yours, its, limit, timeLeft])

  return (
    <GameShell
      title="Connect Four"
      goal="Get four of your discs in a row before the computer does."
      category="Board"
      hue="#f8b92f"
      score={null}
      trackBest={false}
      status={ended ? (winner === HUMAN ? 'won' : 'over') : 'playing'}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onRestart={() => start()}
      ownEndScreen
      numbers={numbers}
      controls={CONTROLS}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      mobile={thumb}
      footer={rail}
    >
      <BoardTable
        standing
        look="#1d4550"
        says={says}
        theirs={{ name: 'Computer', disc: DISCS.red, active: turn === AI && !winner, note: turn === AI && !winner ? 'Thinking' : cfg.showAnalysis && score !== null && !winner ? opinion(score) : 'Red', tray: piles(left(AI), DISCS.red, 'discs left') }}
        mine={{ name: 'You', disc: DISCS.gold, active: mine, note: mine ? 'Your move' : 'Gold', tray: piles(left(HUMAN), DISCS.gold, 'discs left') }}
        end={ended ? {
          won: winner === HUMAN,
          ...result,
          action: 'Next round',
          onAction: () => start(),
        } : null}
      >
        <Board board={board} mine={mine} winner={winner} winLine={winLine} lastMove={lastMove} gone={gone} threats={threats} fresh={!begun} theirs={theirs} onPress={press} />
      </BoardTable>
      {!begun && mine && <StartHint tap="Tap a column to drop your disc" keys="Click a column, or press 1 to 7" />}
    </GameShell>
  )
}
