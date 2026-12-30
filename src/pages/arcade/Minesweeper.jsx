// /codex/minesweeper: a court of raked gravel under slabs of slate, and mines
// under some of them.
//
// Mines are laid on the first click, so that cell and its neighbours are never
// one. The three preset boards can always be finished by logic: board.js deals
// again until its solver gets through without a guess.
//
// Everything about one game sits in a single object that carries its board size.
// A new size swaps the whole object, so the open and flagged cells can never be
// left over from a board with another shape.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import GameShell from '../../components/arcade/GameShell'
import playClock from '../../components/arcade/puzzle/playClock'
import stopwatch from '../../components/arcade/puzzle/stopwatch'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import useSound from '../../components/arcade/useSound'
import { makeBoard, neighboursOf, openCells } from './minesweeper/board'
import Court from './minesweeper/Court'
import { BEST_KEY, CONTROLS, CUSTOM_SCHEMA, RULES, sizeOf } from './minesweeper/rules'
import sounds from './minesweeper/sounds'
import './minesweeper/mines.css'

const FLAG = 1

const newGame = (size) => ({
  size,
  board: null, // laid on the first click
  open: new Uint8Array(size.w * size.h),
  flags: new Uint8Array(size.w * size.h), // 0 nothing, 1 flag, 2 question mark
  status: 'ready', // ready | playing | won | over
  hit: -1, // the mine that ended the game
  from: undefined, // where the last move was made
  logical: true, // false when no board without guessing was found
})
const count = (cells, value) => cells.reduce((n, v) => n + (v === value ? 1 : 0), 0)
const readBest = (mode) => { try { return Number(localStorage.getItem(BEST_KEY(mode))) || 0 } catch { return 0 } }

export default function Minesweeper() {
  const [mode, setMode] = useState(() => savedDifficulty('minesweeper', 'Easy'))
  const [custom, setCustom] = useState(() => savedCustom('minesweeper', CUSTOM_SCHEMA))
  const own = mode === 'Custom' ? custom : null
  const size = useMemo(() => sizeOf(mode, own), [mode, own])
  const [game, setGame] = useState(() => newGame(size))
  const [seconds, setSeconds] = useState(0)
  const [watch] = useState(() => stopwatch((n) => setSeconds((s) => s + n)))
  const [paused, setPaused] = useState(false)
  const [soundOn, toggleSound] = useSound()
  const [best, setBest] = useState(() => readBest(mode))
  const [record, setRecord] = useState(null)

  const reset = useCallback(() => { setGame(newGame(size)); setSeconds(0); setPaused(false); setRecord(null) }, [size])
  // A new size starts a new game before anything is drawn or clicked.
  if (game.size !== size) reset()
  const { flags, status } = game, over = status === 'won' || status === 'over'

  // What the handlers read, so they never act on an older picture of the board.
  const live = useRef(null)
  live.current = { game, seconds, paused, best, mode }

  useEffect(() => { setBest(readBest(mode)) }, [mode])

  useEffect(() => {
    if (status === 'ready') watch.reset()
    if (status !== 'playing' || paused) return undefined
    return playClock(watch, () => setPaused(true))
  }, [status, paused, watch])

  const hands = useMemo(() => {
    const change = (next) => { live.current.game = next; setGame(next) }
    const canPlay = () => !live.current.paused && /ready|playing/.test(live.current.game.status)

    const dig = (cells, from) => {
      if (!canPlay()) return
      const g = live.current.game, { size } = g, todo = cells.filter((i) => !g.open[i] && g.flags[i] !== FLAG)
      if (!todo.length) return
      const { board, logical } = g.board ? g : makeBoard(size, todo[0], { noGuess: size.noGuess ?? true })
      const hit = todo.find((i) => board[i] === -1)
      if (hit !== undefined) {
        const open = Uint8Array.from(g.open)
        open[hit] = 1
        change({ ...g, board, logical, open, hit, from: hit, status: 'over' })
        sounds.lost()
        return
      }
      const open = openCells(size, board, g.open, g.flags, todo), cleared = count(open, 1)
      if (cleared < size.w * size.h - size.mines) {
        change({ ...g, board, logical, open, from, status: 'playing' })
        sounds.open(cleared - count(g.open, 1))
        return
      }
      // Won: put a flag on every mine that has none yet.
      change({ ...g, board, logical, open, from, status: 'won', flags: Uint8Array.from(board, (v) => (v === -1 ? FLAG : 0)) })
      sounds.won()
      const { seconds, best, mode } = live.current, time = Math.max(1, seconds) // 0 means "no best yet"
      if (best && time >= best) return
      setBest(time)
      setRecord({ label: `New best time: ${time} s`, was: best ? `${best} s` : null })
      try { localStorage.setItem(BEST_KEY(mode), String(time)) } catch { /* private mode */ }
    }

    return {
      dig: (i) => dig([i], i),
      flag(i) {
        const g = live.current.game
        if (!canPlay() || g.open[i]) return
        const flags = Uint8Array.from(g.flags)
        flags[i] = (flags[i] + 1) % 3
        change({ ...g, flags, from: i })
        ;[sounds.clear, sounds.flag, sounds.ask][flags[i]]()
      },
      // A number with all its flags set opens the other cells around it.
      digAround(i) {
        const g = live.current.game
        if (!canPlay() || !g.board || !g.open[i] || g.board[i] < 1) return
        const near = neighboursOf(g.size.w, g.size.h)[i], closed = near.filter((j) => !g.open[j] && g.flags[j] !== FLAG)
        if (near.filter((j) => g.flags[j] === FLAG).length === g.board[i]) dig(near, i)
        else if (closed.length) sounds.no()
      },
    }
  }, [])

  return (
    <GameShell
      title="Minesweeper"
      goal="Lift every slab that has no mine under it."
      category="Puzzle"
      score={`${seconds}s`}
      best={best ? `${best}s` : '—'}
      scoreLabel="Time"
      bestLabel="Best time"
      trackBest={false}
      newBest={record}
      ownEndScreen
      status={paused && !over ? 'paused' : status}
      numbers={[{ label: 'Mines', value: size.mines - count(flags, FLAG) }]}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onRestart={reset}
      onPause={() => setPaused((p) => !p)}
      controls={CONTROLS}
      rules={RULES}
      difficulty={mode}
      onDifficultyChange={setMode}
      difficultyModes={['Easy', 'Medium', 'Hard', 'Custom']}
      customSchema={CUSTOM_SCHEMA}
      customValues={custom}
      onCustomChange={setCustom}
    >
      <Court game={game} over={over} paused={paused && !over} time={Math.max(1, seconds)} record={record} hands={hands} onAgain={reset} />
    </GameShell>
  )
}
