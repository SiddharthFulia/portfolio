// /codex/nonogram: fill cells by their run lengths to uncover a picture.
import { useState } from 'react'
import GameShell from '../../../components/arcade/GameShell'
import pickFresh from '../../../components/arcade/puzzle/pickFresh'
import PuzzleBar from '../../../components/arcade/puzzle/PuzzleBar'
import useCursor from '../../../components/arcade/puzzle/useCursor'
import usePuzzle, { usePuzzleKeys } from '../../../components/arcade/puzzle/usePuzzle'
import useWide from '../../../components/arcade/puzzle/useWide'
import { Button } from '../../../components/ui'
import Board from './Board'
import { answer, cellsOf, CROSS, FILL, runsOf, solved, start, unpack } from './engine'
import { mistakes, nextStep } from './hints'
import { PICTURES } from './pictures'
import { RULES } from './rules'
import { paint } from './stroke'
import './nonogram.css'

const deal = (mode) => unpack(PICTURES[mode][pickFresh('nonogram', mode, PICTURES[mode].length)], Math.random() < 0.5)
const CONTROLS = [{ key: '← ↑ ↓ →', label: 'Move' }, { key: 'Enter', label: 'Fill' }, { key: 'X', label: 'Cross' }, { key: 'H', label: 'Hint' }]
const NONE = []

const doneLines = (p, marks) => p.clues.filter((clue, l) => String(runsOf(cellsOf(p, l).map((i) => marks[i]))) === String(clue)).length

export default function Nonogram() {
  const game = usePuzzle({ slug: 'nonogram', deal, start, solved })
  const { puzzle, marks, won, sfx } = game
  const { w, h } = puzzle
  const wide = useWide()
  const cursor = useCursor(h, w)
  const [tool, setTool] = useState(FILL)
  // What Check or Hint points at. It holds for one position only.
  const [noted, setNoted] = useState({})
  const { wrong = NONE, glow = NONE, line } = noted.marks === marks ? noted : {}

  const lay = (next, id, length) => {
    if (won || next === marks) return
    game.play(next, id)
    const more = doneLines(puzzle, next) - doneLines(puzzle, marks)
    if (more > 0) sfx.beep({ freq: 620, type: 'sine', dur: 0.13, gain: 0.05, sweep: 240 })
    else sfx.beep({ freq: 300 + 26 * length, type: 'triangle', dur: 0.045, gain: 0.04 })
  }
  const key = (mark) => lay(paint(marks, [cursor.r * w + cursor.c], mark), null, 1)

  const hint = () => {
    const step = nextStep(puzzle, marks)
    if (!step) return
    setNoted({ marks: step.marks, glow: step.cells, line: step.line })
    game.hint(step.marks, step.why)
  }
  const check = () => {
    const bad = mistakes(puzzle, marks)
    setNoted({ marks, wrong: bad })
    game.say(bad.length ? `${bad.length === 1 ? '1 cell is' : `${bad.length} cells are`} wrong, ringed in red.` : 'No mistakes so far.')
  }
  const solution = () => game.reveal(answer(puzzle.art).map((on) => (on ? FILL : 0)))

  usePuzzleKeys(game, {
    onHint: hint,
    more: (k, e) => {
      if (won || cursor.key(k, e)) return
      if (k === 'c') setTool((t) => (t === FILL ? CROSS : FILL))
      else if (cursor.on && (k === 'enter' || k === ' ')) { e.preventDefault(); key(FILL) }
      else if (cursor.on && k === 'x') key(CROSS)
    },
  })

  const tools = won ? <p className="ng-name" key={puzzle.name}>{puzzle.name}</p> : (
    <div role="group" aria-label="Tool" className="ng-tools">
      {[[FILL, 'Fill'], [CROSS, 'Cross']].map(([t, name]) => (
        <Button key={t} variant={tool === t ? 'tonal' : 'secondary'} aria-pressed={tool === t} aria-label={name} onClick={() => setTool(t)}><i className="ng-icon" data-tool={t} />{name}</Button>
      ))}
    </div>
  )
  return (
    <GameShell title="Nonogram" rules={RULES} controls={CONTROLS} {...game.shell}>
      <div className="ng">
        <div className="ng-play">
          <Board puzzle={puzzle} marks={marks} won={won} tool={tool} wrong={wrong} glow={glow} line={line} cursor={cursor} onPaint={lay} onStart={() => cursor.point(cursor.r, cursor.c)} />
          {wide && <div className="ng-side">{tools}</div>}
        </div>
        <PuzzleBar game={game} onHint={hint} onCheck={check} onSolution={solution} status={`A picture of ${w} by ${h} cells.`}>
          {!wide && <div className="ng-under">{tools}</div>}
        </PuzzleBar>
      </div>
    </GameShell>
  )
}
