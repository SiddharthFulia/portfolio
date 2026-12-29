// Minesweeper — Easy 9×9 with 10 mines, Medium 16×16 with 40, Hard 30×16 with
// 99, or your own size.
//
// Mines are laid on the first click, so that cell and its neighbours are never
// one. The three preset boards can always be finished by logic: board.js deals
// again until its solver gets through without a guess.
//
// Everything about one game sits in a single object that carries its board size.
// A new size swaps the whole object, so the open and flagged cells can never be
// left over from a board with another shape.
//
// Cells are drawn once and only redrawn when they change; the grid handles the
// pointer for all of them.

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import GameShell from '../../components/arcade/GameShell'
import NewBest from '../../components/arcade/NewBest'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import useGameKeys from '../../components/arcade/useGameKeys'
import { getSfx } from '../../components/arcade/sfx'
import { Button } from '../../components/ui'
import Field from './minesweeper/Field'
import { makeBoard, neighboursOf, openCells } from './minesweeper/board'
import './minesweeper/mines.css'

const RULES = [
  { heading: 'Goal', body: 'Open every cell that has no mine under it. Flags are only notes for yourself: the board is won when every safe cell is open.' },
  { heading: 'Mouse and touch', body: 'Click opens a cell. Right-click, or a long press on touch, goes from flag to question mark to nothing.\nWhen a number has as many flags around it as it says, open the rest around it in one go: press both mouse buttons on it, double-click it, or tap it on touch. A wrong flag costs you the game.\nOn a phone the larger boards are bigger than the screen: drag to move, pinch or use the buttons to zoom, or touch the small map to jump.' },
  { heading: 'Keyboard', body: 'Arrow keys move between cells, Enter opens, F flags. Space pauses.' },
  { heading: 'Numbers', body: 'An open cell shows how many of the 8 cells around it are mines. An empty cell has none, so everything around it opens by itself.' },
  { heading: 'First click', body: 'Mines are laid after your first click, never under it or right next to it. Easy, Medium and Hard boards can always be finished by logic, without guessing.' },
  { heading: 'Best time', body: 'The faster you clear a board, the better. The best time for each difficulty is saved in this browser.' },
  { heading: 'Difficulty', body: 'Easy is 9×9 with 10 mines, Medium 16×16 with 40, Hard 30×16 with 99. Custom sets the board size, how many cells are mines, how wide the safe zone around the first click is, and whether to look for a board that needs no guessing. Very dense boards may not have one.' },
]

const PRESETS = {
  beginner:     { w: 9,  h: 9,  mines: 10 },
  intermediate: { w: 16, h: 16, mines: 40 },
  expert:       { w: 30, h: 16, mines: 99 },
}

const SHELL_TO_PRESET = { Easy: 'beginner', Medium: 'intermediate', Hard: 'expert' }

const CUSTOM_SCHEMA = {
  boardW:       { label: 'Board width',       min: 6, max: 40, step: 1, default: 16 },
  boardH:       { label: 'Board height',      min: 6, max: 24, step: 1, default: 16 },
  mineDensity:  { label: 'Mine density %',    min: 5, max: 35, step: 1, default: 16 },
  safeRadius:   { label: 'Safe click radius', min: 0, max: 3,  step: 1, default: 1 },
  noGuess:      { label: 'No-guess (0/1)',    min: 0, max: 1,  step: 1, default: 0 },
}

const NUM_COLOR = ['', '#60a5fa', '#4ade80', '#f87171', '#a78bfa', '#facc15', '#22d3ee', '#e879f9', '#f43f5e']
const FLAG = 1
const HOLD_MS = 380

const newGame = (size) => ({
  size,
  board: null, // laid on the first click
  open: new Uint8Array(size.w * size.h),
  flags: new Uint8Array(size.w * size.h), // 0 nothing, 1 flag, 2 question mark
  status: 'ready', // ready | playing | won | over
  hit: -1, // the mine that ended the game
  logical: true, // false when no board without guessing was found
})
const count = (cells, value) => cells.reduce((n, v) => n + (v === value ? 1 : 0), 0)

export default function Minesweeper() {
  const [shellDifficulty, setShellDifficulty] = useState(() => savedDifficulty('minesweeper', 'Easy'))
  const [customValues, setCustomValues] = useState(() => savedCustom('minesweeper', CUSTOM_SCHEMA))
  const preset = SHELL_TO_PRESET[shellDifficulty] || 'custom'
  const isCustom = shellDifficulty === 'Custom'
  const size = useMemo(() => {
    if (isCustom) {
      const bw = Math.max(6, Math.round(customValues.boardW || 16))
      const bh = Math.max(6, Math.round(customValues.boardH || 16))
      const density = (customValues.mineDensity || 16) / 100
      return {
        w: bw, h: bh, mines: Math.max(1, Math.round(bw * bh * density)),
        safeRadius: customValues.safeRadius, noGuess: Boolean(customValues.noGuess),
      }
    }
    return PRESETS[preset]
  }, [isCustom, customValues, preset])
  const { w, h, mines } = size
  const [game, setGame] = useState(() => newGame(size))
  const [seconds, setSeconds] = useState(0)
  const [paused, setPaused] = useState(false)
  const [soundOn, setSoundOn] = useState(true)
  const [best, setBest] = useState(0)
  const [record, setRecord] = useState(null)
  const sfx = useRef(getSfx()).current

  const reset = useCallback(() => { setGame(newGame(size)); setSeconds(0); setPaused(false); setRecord(null) }, [size])
  // A new size starts a new game before anything is drawn or clicked.
  if (game.size !== size) reset()
  const { board, open, flags, status } = game

  // What the handlers read, so they never act on an older picture of the board.
  const live = useRef(null)
  live.current = { game, seconds, paused, best, preset }

  useEffect(() => { sfx.setEnabled(soundOn) }, [soundOn, sfx])

  useEffect(() => {
    try { setBest(Number(localStorage.getItem(`arcade.minesweeper.best.${preset}`)) || 0) } catch { /* private mode */ }
  }, [preset])

  useEffect(() => {
    if (status !== 'playing' || paused) return undefined
    const id = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [status, paused])

  const change = useCallback((next) => { live.current.game = next; setGame(next) }, [])
  const canPlay = () => !live.current.paused && /ready|playing/.test(live.current.game.status)

  const dig = useCallback((cells) => {
    if (!canPlay()) return
    const g = live.current.game
    const { size } = g
    const todo = cells.filter((i) => !g.open[i] && g.flags[i] !== FLAG)
    if (!todo.length) return
    const { board, logical } = g.board ? g : makeBoard(size, todo[0], { noGuess: size.noGuess ?? true })
    const hit = todo.find((i) => board[i] === -1)
    if (hit !== undefined) {
      const open = Uint8Array.from(g.open)
      open[hit] = 1
      change({ ...g, board, logical, open, hit, status: 'over' })
      sfx.boom()
      return
    }
    const open = openCells(size, board, g.open, g.flags, todo)
    if (count(open, 1) < size.w * size.h - size.mines) {
      change({ ...g, board, logical, open, status: 'playing' })
      sfx.chirp()
      return
    }
    // Won: put a flag on every mine that has none yet.
    change({ ...g, board, logical, open, status: 'won', flags: Uint8Array.from(board, (v) => (v === -1 ? FLAG : 0)) })
    sfx.win()
    const { seconds, best, preset } = live.current
    const time = Math.max(1, seconds) // 0 means "no best yet"
    if (!best || time < best) {
      setBest(time)
      setRecord({ label: `New best time: ${time} s`, was: best ? `${best} s` : null })
      try { localStorage.setItem(`arcade.minesweeper.best.${preset}`, String(time)) } catch { /* private mode */ }
    }
  }, [change, sfx])

  const flag = useCallback((i) => {
    const g = live.current.game
    if (!canPlay() || g.open[i]) return
    const flags = Uint8Array.from(g.flags)
    flags[i] = (flags[i] + 1) % 3
    change({ ...g, flags })
    sfx.pop()
  }, [change, sfx])

  // A number with all its flags set opens the other cells around it.
  const digAround = useCallback((i) => {
    const g = live.current.game
    if (!g.board || !g.open[i] || g.board[i] < 1) return
    const near = neighboursOf(g.size.w, g.size.h)[i]
    if (near.filter((j) => g.flags[j] === FLAG).length === g.board[i]) dig(near)
  }, [dig])

  const over = status === 'won' || status === 'over'

  return (
    <GameShell
      title="Minesweeper"
      category="Puzzle"
      score={`${seconds}s`}
      best={best ? `${best}s` : '—'}
      scoreLabel="Time"
      bestLabel="Best time"
      trackBest={false}
      newBest={record}
      ownEndScreen
      status={paused && !over ? 'paused' : status}
      extraStats={
        <>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Mines</span>
            <span className="text-xl sm:text-2xl font-bold tabular-nums text-rose-300">{mines - count(flags, FLAG)}</span>
          </div>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Board</span>
            <span className="text-sm font-semibold text-emerald-300">{w}×{h}</span>
          </div>
        </>
      }
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn((v) => !v)}
      onRestart={reset}
      onPause={() => setPaused((p) => !p)}
      controls={[
        { key: 'Click', label: 'Open' },
        { key: 'Right-click / hold', label: 'Flag / ?' },
        { key: 'Double-click', label: 'Open around a number' },
        { key: '← ↑ ↓ →', label: 'Move' },
        { key: 'Enter', label: 'Open' },
        { key: 'F', label: 'Flag' },
      ]}
      rules={RULES}
      difficulty={shellDifficulty}
      onDifficultyChange={setShellDifficulty}
      difficultyModes={['Easy', 'Medium', 'Hard', 'Custom']}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
    >
      <div className="flex flex-col items-center gap-2 p-1.5 pb-3 sm:p-5">
        <Grid
          w={w} h={h} board={board} open={open} flags={flags} hit={game.hit} over={over} lost={status === 'over'} dig={dig} flag={flag} digAround={digAround}
          result={over ? (
            <div role="status" className="flex w-full flex-wrap items-center justify-center gap-x-5 gap-y-2">
              {record ? <NewBest row /> : <p className="font-poppins text-xl font-black text-ink-1">{status === 'won' ? `Cleared in ${Math.max(1, seconds)} s` : 'That was a mine'}</p>}
              <Button variant="primary" className="!h-11 !font-bold" onClick={reset}>{status === 'won' ? 'New board' : 'Try again'}</Button>
            </div>
          ) : null}
          warn={game.logical ? null : 'No board without guessing was found for this size, so you may have to guess.'}
        />
      </div>
    </GameShell>
  )
}

function Grid({ w, h, board, open, flags, hit, over, lost, dig, flag, digAround, result, warn }) {
  const grid = useRef(null)
  const [at, setAt] = useState(-1) // the cell Tab lands on
  const home = at >= 0 && at < w * h ? at : Math.floor(h / 2) * w + Math.floor(w / 2)
  const hold = useRef({})
  const cellOf = (e) => { const el = e.target.closest?.('[data-i]'); return el ? Number(el.dataset.i) : -1 }

  useGameKeys((key, e) => {
    const step = { arrowup: -w, arrowdown: w, arrowleft: -1, arrowright: 1 }[key]
    const now = cellOf(e)
    if (key === 'f' && now >= 0) flag(now)
    if (!step || over) return
    e.preventDefault()
    const x = home % w
    const stay = now < 0 || (step === -1 && x === 0) || (step === 1 && x === w - 1) || home + step < 0 || home + step >= w * h
    grid.current.querySelector(`[data-i="${stay ? home : home + step}"]`)?.focus()
  })

  const on = {
    onFocus: (e) => setAt(cellOf(e)),
    onContextMenu: (e) => { e.preventDefault(); if (hold.current.type !== 'touch' && cellOf(e) >= 0) flag(cellOf(e)) },
    onMouseDown: (e) => { if ((e.buttons & 3) === 3) digAround(cellOf(e)) },
    onDoubleClick: (e) => digAround(cellOf(e)),
    onPointerDown: (e) => {
      const i = cellOf(e)
      clearTimeout(hold.current.timer)
      hold.current = { type: e.pointerType }
      if (e.pointerType !== 'mouse' && i >= 0) hold.current.timer = setTimeout(() => { hold.current.done = true; flag(i) }, HOLD_MS)
    },
    onPointerUp: () => clearTimeout(hold.current.timer),
    onTouchStart: (e) => { if (e.touches.length > 1) clearTimeout(hold.current.timer) }, // two fingers zoom
    onPointerCancel: () => clearTimeout(hold.current.timer),
    onClick: (e) => {
      const i = cellOf(e)
      if (i < 0 || hold.current.done) { hold.current.done = false; return } // that was a long press
      if (!open[i]) dig([i])
      else if (hold.current.type === 'touch' || e.detail === 0) digAround(i) // a tap, or Enter
    },
  }
  useEffect(() => () => clearTimeout(hold.current.timer), [])

  return (
    <Field w={w} h={h} open={open} flags={flags} result={result} warn={warn}>
      <div ref={grid} role="group" aria-label={`Minefield, ${w} by ${h}`} className="ms-grid" style={{ gridTemplateColumns: `repeat(${w}, var(--cell))` }} {...on}>
        {Array.from(open, (isOpen, i) => {
          const mine = over && board?.[i] === -1
          return (
            <Cell
              key={i}
              i={i}
              name={`Row ${Math.floor(i / w) + 1}, column ${(i % w) + 1}`}
              tab={i === home}
              open={isOpen === 1}
              value={isOpen && board ? board[i] : 0}
              flag={flags[i]}
              mine={mine}
              wrong={lost && flags[i] === FLAG && !mine}
              hit={i === hit}
            />
          )
        })}
      </div>
    </Field>
  )
}

const CLOSED = {
  background: 'linear-gradient(135deg, #474b58, #2b2d37)',
  boxShadow: 'inset 2px 2px 0 rgba(255,255,255,0.16), inset -2px -2px 0 rgba(0,0,0,0.38)',
}
const OPEN = { background: 'linear-gradient(135deg, #1a2230, #111722)', boxShadow: 'inset 1px 1px 0 rgba(0,0,0,0.4)' }
const HIT = { background: 'linear-gradient(135deg, #be123c, #7f1d1d)' }

const Cell = memo(function Cell({ i, name, tab, open, value, flag, mine, wrong, hit }) {
  const showMine = mine && (open || flag !== FLAG)
  const says = open ? (hit ? 'mine' : value || 'empty') : showMine ? 'mine' : wrong ? 'wrong flag' : flag === FLAG ? 'flag' : flag ? 'question mark' : 'closed'
  return (
    <button
      type="button"
      data-i={i}
      tabIndex={tab ? 0 : -1}
      aria-label={`${name}, ${says}`}
      className={`ms-cell relative grid place-items-center overflow-hidden rounded-[3px] font-black leading-none ${open || showMine ? '' : 'hover:brightness-125'}`}
      style={{ ...(hit ? HIT : open || showMine ? OPEN : CLOSED), color: NUM_COLOR[value] }}
    >
      {showMine ? <MineIcon />
        : open ? (value > 0 ? value : null)
        : flag === FLAG ? <FlagIcon wrong={wrong} />
        : flag ? <span style={{ color: '#facc15' }}>?</span>
        : null}
    </button>
  )
})

const FlagIcon = ({ wrong }) => (
  <svg viewBox="0 0 24 24" className="ms-flag h-[72%] w-[72%]" aria-hidden>
    <path d="M7 21h9" stroke="#e5e7eb" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M10 21V3" stroke="#e5e7eb" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M10 3.2 20 8l-10 4.8z" fill="#fb4d6d" stroke="#fecdd3" strokeWidth=".6" strokeLinejoin="round" />
    {wrong && <path d="M4 4l16 16M20 4 4 20" stroke="#fde047" strokeWidth="2.6" strokeLinecap="round" />}
  </svg>
)

const MineIcon = () => (
  <svg viewBox="0 0 24 24" className="h-[74%] w-[74%]" aria-hidden>
    <path d="M12 2v20M2 12h20M5 5l14 14M19 5 5 19" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
    <circle cx="12" cy="12" r="6.6" fill="#cbd5e1" />
    <circle cx="12" cy="12" r="5.2" fill="#1e293b" />
    <circle cx="9.9" cy="9.9" r="1.6" fill="#f8fafc" />
  </svg>
)
