// /codex/nonogram: fill cells by their run lengths to uncover a picture.
import { createContext, memo, useContext, useEffect, useMemo, useRef, useState } from 'react'
import GameShell from '../../../components/arcade/GameShell'
import pickFresh from '../../../components/arcade/puzzle/pickFresh'
import PuzzleDesk, { ON_PAPER } from '../../../components/arcade/puzzle/PuzzleDesk'
import useCoach, { isNew } from '../../../components/arcade/puzzle/useCoach'
import useCursor, { STEP } from '../../../components/arcade/puzzle/useCursor'
import usePuzzle, { usePuzzleKeys } from '../../../components/arcade/puzzle/usePuzzle'
import CategoryRail from '../../../components/redesign/ui/CategoryRail'
import { Button } from '../../../components/ui'
import Board, { measure } from './Board'
import { answer, cellsOf, CROSS, FILL, lineName, runsOf, solved, start, unpack } from './engine'
import { ENDING } from './Finale'
import { lesson, mistakes, nextStep } from './hints'
import { PICTURES } from './pictures'
import { RULES } from './rules'
import { lineOf, paint, runAt } from './stroke'
import './nonogram.css'

// The very first picture is always the same: its full rows show best how it goes.
const deal = (mode) => unpack(PICTURES[mode][pickFresh('nonogram', mode, PICTURES[mode].length, isNew('nonogram') ? () => 0 : undefined)], Math.random() < 0.5)
const CONTROLS = [
  { key: '← ↑ ↓ →', label: 'Move' }, { key: 'Enter', label: 'Fill' }, { key: 'X', label: 'Cross' }, { key: 'Shift + arrows', label: 'Draw a run', touch: 'Drag' }, { key: 'Z', label: 'Undo' }, { key: 'H', label: 'Hint' },
  { key: 'Hold', label: 'Enlarge small cells', only: 'touch' },
]
const GOAL = 'Fill the cells the numbers describe, and a picture appears.'
const LESSONS = 3 // so many moves the first puzzle points at

// The frame around the game is full of buttons, and none of them changes while a
// finger draws. So it is drawn again only for what it shows itself, and what lies
// in it comes past it.
const Frame = memo(GameShell), Inside = createContext(null)
const Table = () => useContext(Inside)
const TABLE = <Table />, NOTHING = () => {}
const TOOLS = [[FILL, 'Fill'], [CROSS, 'Cross']].map(([key, name]) => ({ key, label: <span className="ng-tool"><i data-tool={key} />{name}</span> }))

const isDone = (p, marks, l) => String(runsOf(cellsOf(p, l).map((i) => marks[i]))) === String(p.clues[l])
const doneLines = (p, marks) => p.clues.filter((_, l) => isDone(p, marks, l)).length
const marked = (marks) => marks.filter(Boolean).length

// What the board shows of a step: the reason, the cells and the way of the pencil.
let shows = 0
const show = ({ cells, value, line, spans }, w, pace) => ({ id: ++shows, cells, value, line, spans, pace, path: value ? cells.map((i) => [(i % w) + 0.5, Math.floor(i / w) + 0.62]) : null })

export default function Nonogram() {
  const [coach, leave] = useCoach('nonogram') // before the first deal, which leaves a trace in storage
  const game = usePuzzle({ slug: 'nonogram', deal, start, solved, sounds: ON_PAPER })
  const { puzzle, marks, won, sfx } = game
  const { w, h } = puzzle
  const cursor = useCursor(h, w)
  const [tool, setTool] = useState(FILL)
  const [note, setNote] = useState(null) // what Check or Hint points at, for one position only
  const [run, setRun] = useState(null) // a run drawn with the keys, the same
  const [spoken, setSpoken] = useState('')
  const told = note?.marks === marks ? note.shown : undefined

  // The first puzzle points at one move after the other. Each stays until it is
  // made; whoever plays on alone is left alone.
  const [lead, setLead] = useState(null)
  useEffect(() => {
    if (!coach) return
    const same = lead?.puzzle === puzzle, made = same && lead.step.cells.every((i) => marks[i] === lead.step.value)
    if (same && !made && game.moves < 12 && !won) return
    const turn = made ? lead.turn + 1 : 0, step = won || turn === LESSONS || game.moves >= 12 ? null : lesson(puzzle, marks, turn)
    if (step) setLead({ puzzle, turn, step, shown: show(step, w, 95) })
    else leave()
  }, [coach, lead, puzzle, marks, won, game.moves, w, leave])
  const leading = coach && lead?.puzzle === puzzle ? lead : null

  const lay = (next, id, length) => {
    if (won || next === marks) return
    game.play(next, id)
    if (marked(next) < marked(marks)) sfx.rub()
    else sfx.pencil(length)
    const done = doneLines(puzzle, next)
    if (done > doneLines(puzzle, marks) && done < w + h) { sfx.climb(Math.round((done / (w + h)) * 12)); sfx.buzz(14) } else sfx.buzz(5)
  }

  const key = (tool) => {
    const i = cursor.r * w + cursor.c, next = paint(marks, [i], tool), lines = [cursor.r, h + cursor.c].filter((l) => isDone(puzzle, next, l) && !isDone(puzzle, marks, l))
    lay(next, null, 1)
    setSpoken(`${next[i] === FILL ? 'Filled' : next[i] === CROSS ? 'Crossed' : 'Cleared'}. ${lines.map((l) => `${lineName(puzzle, l)} is done.`).join(' ')}`)
  }
  // Shift and an arrow draws on from where the cursor stands, as one stroke.
  const pen = useRef(null)
  const draw = (k) => {
    const [dr, dc] = STEP[k], r = cursor.r + dr, c = cursor.c + dc, at = cursor.r * w + cursor.c, axis = dr ? 'column' : 'row'
    if (r < 0 || c < 0 || r >= h || c >= w) return
    if (!pen.current || pen.current.marks !== marks || pen.current.at !== at || pen.current.axis !== axis) pen.current = { id: `keys-${performance.now()}`, from: at, base: marks, axis }
    const s = pen.current, to = r * w + c, { cells } = lineOf(w, s.from, to, axis), next = paint(s.base, cells, tool)
    const n = next[to] === FILL ? runAt(next, w, h, to, axis) : cells.length
    s.at = to
    s.marks = next
    lay(next, s.id, n)
    setRun({ marks: next, i: to, n })
    setSpoken(`${n} in a row`)
  }

  const hint = () => {
    const step = nextStep(puzzle, marks)
    if (!step) return
    setNote({ marks: step.marks, shown: step.value ? show(step, w, 60) : { id: ++shows, wrong: step.cells } })
    sfx.beep({ freq: 660, type: 'sine', dur: 0.2, gain: 0.05, sweep: 220 })
    if (step.value) sfx.pencil(step.cells.length)
    else sfx.rub()
    game.hint(step.marks, step.why)
  }
  const check = () => {
    const bad = mistakes(puzzle, marks)
    setNote({ marks, shown: { id: ++shows, wrong: bad } })
    if (bad.length) sfx.beep({ freq: 220, type: 'triangle', dur: 0.2, gain: 0.08, sweep: -60 })
    else sfx.level()
    game.say(bad.length ? `${bad.length === 1 ? '1 cell is' : `${bad.length} cells are`} wrong, ringed in red.` : 'No mistakes so far.')
  }
  const solution = () => game.reveal(answer(puzzle.art).map((on) => (on ? FILL : 0)))

  // Coloured pencils while the picture gets its colour.
  useEffect(() => {
    if (!won) return
    for (let k = 0; k < 9; k++) sfx.noise({ dur: 0.1, gain: 0.07, filterFreq: 2000 + (k % 3) * 420, sweep: k % 2 ? -600 : 700, filter: 'bandpass', filterQ: 1.1, delay: 0.36 + k * 0.125 })
  }, [won, sfx])

  usePuzzleKeys(game, {
    onHint: hint,
    more: (k, e) => {
      if (won || (k in STEP && e.target.closest?.('[role="radiogroup"], [role="tablist"]'))) return // arrows choose there
      const button = e.target.closest?.('button, a'), away = button && !button.closest('.ng-field')
      if (k in STEP) {
        if (e.shiftKey && cursor.on) draw(k)
        else setRun(null)
        cursor.key(k, e)
        document.querySelector('.ng-field')?.focus({ preventScroll: true })
      } else if (k === 'c') setTool((t) => (t === FILL ? CROSS : FILL))
      else if (cursor.on && !away && (k === 'enter' || k === ' ')) { e.preventDefault(); key(FILL) }
      else if (cursor.on && k === 'x') key(CROSS)
    },
  })

  // The same functions for the buttons all the time, with the newest behind them.
  const newest = useRef(null)
  newest.current = { hint, check, solution, again: game.newPuzzle, restart: game.shell.onRestart, mode: game.shell.onDifficultyChange }
  const [press] = useState(() => Object.fromEntries(Object.keys(newest.current).map((name) => [name, (...said) => newest.current[name](...said)])))
  const tools = useMemo(() => <CategoryRail small label="Tool" cell={64} value={tool} onChange={setTool} options={TOOLS} />, [tool])

  const { across, down } = measure(puzzle)
  const slower = game.best != null && game.seconds > game.best ? game.seconds - game.best : 0
  return (
    <Inside.Provider value={<>
      <PuzzleDesk
        game={{ ...game, newPuzzle: press.again }} shape={across / down} ending={ENDING} again={['Next picture', 'New']} onHint={press.hint} onCheck={press.check} onSolution={press.solution}
        board={<Board puzzle={puzzle} marks={marks} won={won} tool={tool} told={told} lesson={leading?.shown} cursor={cursor} run={run?.marks === marks && !won ? run : null} onPaint={lay} onStart={() => { cursor.point(cursor.r, cursor.c); setRun(null) }} />}
        goal={GOAL} status={leading ? leading.step.why : `A picture of ${w} by ${h} cells.`}
        action={leading && !game.message && <Button onClick={leave}>Skip</Button>}
        note={<>{!game.revealed && slower > 0 && `${slower} ${slower === 1 ? 'second' : 'seconds'} off your best`}<span className="sr-only">The picture: {puzzle.name}.</span></>}
        tools={tools}
      />
      <div aria-live="polite" className="sr-only">{spoken}</div>
    </>}>
      <Frame title="Nonogram" goal={GOAL} rules={RULES} controls={CONTROLS} hue="#e9ad62" {...game.shell} onRestart={press.restart} onDifficultyChange={press.mode} onModeRestart={NOTHING}>{TABLE}</Frame>
    </Inside.Provider>
  )
}
