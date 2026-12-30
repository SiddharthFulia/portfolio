import { memo, useEffect, useMemo, useRef, useState } from 'react'
import GameShell from '../../GameShell'
import PuzzleBar from '../PuzzleBar'
import PuzzleStage from '../PuzzleStage'
import useCursor from '../useCursor'
import usePuzzle, { usePuzzleKeys } from '../usePuzzle'
import { KEPT, SHADED } from './shading.js'
import usePaint from './usePaint'
import './shade.css'

const keys = (note) => [{ key: '← ↑ ↓ →', label: 'Move' }, { key: 'Enter', label: 'Shade' }, { key: 'X', label: note }, { key: 'Z', label: 'Undo' }, { key: 'H', label: 'Hint' }]
const NONE = { cells: [], from: [] }

// One cell: `look` is its class names, so it re-renders only when it changes.
const Cell = memo(function Cell({ id, n, i, look, text, label }) {
  return (
    <div role="gridcell" id={id} data-i={i} aria-label={`Row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}, ${label}`} className={`shade-cell ${look}`} style={{ '--r': Math.floor(i / n), '--c': i % n }}>
      <i /><span>{text}</span>{look.endsWith('is-here') && <b />}
    </div>
  )
})

// A whole puzzle about shading cells, around a game's own rules (`engine`) and
// words. Nurikabe and Hitori differ only in what they pass in and in their css.
//   noteName                     -> what a kept cell is called: Dot, Ring
//   face(puzzle, marks, view, i) -> { look, text, label }  one cell
//   fixed(puzzle, i)             -> true for cells that can't be changed
//   why(step), fault(broken)     -> one plain sentence each
//   status(view, moves)          -> the line under the board
export default function ShadeGame({ slug, title, goal, rules, engine, noteName, face, fixed, why, fault, status }) {
  const { deal, start, solved, survey, hint } = engine
  const game = usePuzzle({ slug, deal, start, solved })
  const { puzzle, marks, won, sfx } = game, { n } = puzzle
  const view = useMemo(() => survey(puzzle, marks), [survey, puzzle, marks])
  const cursor = useCursor(n, n)
  const [note, setNote] = useState(NONE) // what a hint or a check points at, until the next move
  const spot = note.marks === marks && !won ? note : NONE
  const brush = useRef(null)

  // A tap turns empty into shaded, shaded into kept, kept into empty; the right
  // button and X go straight to kept. A drag gives every cell like the first one
  // the same mark, so it never paints over something else.
  const pickUp = (i, keep) => {
    if (won) return false
    const held = fixed?.(puzzle, i), was = held ? 0 : marks[i]
    brush.current = { was, to: held ? KEPT : keep ? (was === KEPT ? 0 : KEPT) : (was + 1) % 3 }
    if (!held) sfx.beep({ freq: [330, 200, 440][brush.current.to], type: 'sine', dur: 0.07, gain: 0.05 })
    return true
  }
  const paint = (i, stroke) => {
    const { was, to } = brush.current
    if (fixed?.(puzzle, i)) return
    game.play((now) => (now[i] === was ? now.map((v, j) => (j === i ? to : v)) : now), stroke)
  }
  const touch = usePaint(n, (i, e) => { cursor.point(Math.floor(i / n), i % n); return pickUp(i, e.button === 2) }, paint)
  const mark = (i, keep) => { if (pickUp(i, keep)) paint(i) }

  // A quiet note when an island settles.
  const done = view.islands ?? 0, before = useRef(done)
  useEffect(() => { if (done > before.current && !won) sfx.beep({ freq: 587, type: 'sine', dur: 0.16, gain: 0.04, sweep: 190 }); before.current = done }, [done, won, sfx])

  const wrong = () => marks.flatMap((v, i) => (v && v !== puzzle.answer[i] ? [i] : []))
  const point = (bad, text) => { setNote({ marks, cells: bad, from: [], bad: true }); return text }
  const showHint = () => {
    const bad = wrong(), one = bad.length === 1
    if (bad.length && !spot.bad) return game.hint(marks, point(bad, `${one ? 'This mark' : `These ${bad.length} marks`} can't be right. Press Hint again to clear ${one ? 'it' : 'them'}.`))
    if (bad.length) return game.hint(marks.map((v, i) => (bad.includes(i) ? 0 : v)), 'Cleared. Everything still marked is right.')
    const step = hint(puzzle, marks), next = marks.slice()
    for (const i of step.cells) next[i] = step.value
    game.hint(next, why(step, puzzle))
    setNote({ marks: next, cells: step.cells, from: step.from })
  }
  const check = () => {
    const bad = wrong()
    game.say(bad.length ? point(bad, `${bad.length} ${bad.length === 1 ? "mark can't" : "marks can't"} be right.`) : 'Everything marked so far is right.')
  }
  const reveal = () => game.reveal(puzzle.answer.map((v, i) => (v === SHADED || fixed?.(puzzle, i) ? v : 0)))

  const at = cursor.r * n + cursor.c
  usePuzzleKeys(game, {
    onHint: showHint,
    more: (key, e) => {
      // The arrows bring the keyboard back to the board from a clicked button.
      if (cursor.key(key, e)) { if (e.target.tagName === 'BUTTON') e.target.blur(); return }
      if (!cursor.on || e.target.tagName === 'BUTTON' || e.target.tagName === 'A') return
      if (key === 'enter' || key === ' ' || key === 'x') { e.preventDefault(); mark(at, key === 'x') }
    },
  })

  const id = (i) => `${slug}-${i}`
  const cell = (i) => {
    const { look, text, label } = face(puzzle, marks, view, i)
    const extra = `${spot.cells.includes(i) ? (spot.bad ? ' is-wrong' : ' is-new') : ''}${spot.from.includes(i) ? ' is-why' : ''}${cursor.on && at === i ? ' is-here' : ''}`
    return <Cell key={i} id={id(i)} n={n} i={i} look={look + extra} text={text} label={label} />
  }
  const board = (
    <div
      role="grid" aria-label={`${title} board, ${n} by ${n}`} tabIndex={0} aria-activedescendant={cursor.on ? id(at) : undefined}
      className={`shade-board is-${slug}`} style={{ '--n': n }} data-won={won || undefined} {...touch}
      onClick={(e) => { const i = e.target.dataset.i; if (e.detail === 0 && i) mark(Number(i)) }} // a screen reader's click
    >
      {Array.from({ length: n }, (_, r) => <div role="row" key={r} className="contents">{Array.from({ length: n }, (_, c) => cell(r * n + c))}</div>)}
    </div>
  )
  return (
    <GameShell title={title} goal={goal} rules={rules} controls={keys(noteName)} {...game.shell}>
      <PuzzleStage board={board}>
        <PuzzleBar game={game} status={view.faults.length ? fault(view.faults[0]) : status(view, game.moves)} onHint={showHint} onCheck={check} onSolution={reveal}>
          <div aria-live="polite" className="sr-only">{spot.cells.length > 0 && `Row ${Math.floor(spot.cells[0] / n) + 1}, column ${(spot.cells[0] % n) + 1}.`}</div>
        </PuzzleBar>
      </PuzzleStage>
    </GameShell>
  )
}
