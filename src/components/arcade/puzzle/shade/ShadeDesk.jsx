import { memo, useEffect, useMemo, useRef, useState } from 'react'
import GameShell from '../../GameShell'
import CategoryRail from '../../../redesign/ui/CategoryRail'
import { Button } from '../../../ui'
import Place from '../Place'
import PuzzleDesk from '../PuzzleDesk'
import useCoach from '../useCoach'
import useCursor from '../useCursor'
import usePuzzle, { usePuzzleKeys } from '../usePuzzle'
import { KEPT, SHADED } from './shading.js'
import usePaint from './usePaint'
import './shade-desk.css'

const LESSONS = 3 // so many moves the first puzzle points at
const NONE = { cells: [], from: [] }

// What a finger or a screen reader meets; what one sees is in the picture.
const Cell = memo(function Cell({ id, i, n, label }) {
  return <div role="gridcell" id={id} data-i={i} aria-label={`Row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}, ${label}`} />
})

// The first move that is not a note for someone who has never played.
function lesson(engine, puzzle, marks) {
  if (marks.some((v, i) => v && v !== puzzle.answer[i])) return null
  const now = marks.slice()
  for (let k = 0; k < 40; k++) {
    const step = engine.hint(puzzle, now)
    if (!step) return null
    if (step.value === SHADED) return step
    for (const i of step.cells) now[i] = step.value
  }
  return null
}

// A whole puzzle about shading cells, around a game's own rules (`engine`), its
// words and its own place. Nurikabe and Hitori differ in what they pass in.
//   place    { theme, still, live(sfx), sounds, hear } the picture (Place.jsx),
//            what undo and the like sound like, and hear(sfx, value, n) for the
//            n-th cell of a stroke that becomes shaded (1), kept (2) or empty (0)
//   rim      what the picture needs around the cells, as a part of the board
//   label(puzzle, marks, view, i) -> a cell in words
//   fixed(puzzle, i)              -> true for cells that can't be changed
//   why(step, puzzle, marks), fault(broken) -> one plain sentence each; marks only in
//                                    the lesson, where a step may skip what follows
//   status(view, moves)           -> what the slip says while nothing else is to say
//   closing(puzzle)               -> one true thing about the solved board
export default function ShadeDesk({ slug, title, goal, hue, rules, engine, deal, place, rim = 0, tools, label, fixed, why, fault, status, won: wins, ending, closing, again }) {
  const { start, solved, survey, hint } = engine
  const [coach, leave] = useCoach(slug) // before the first deal, which leaves a trace in storage
  const game = usePuzzle({ slug, deal, start, solved, sounds: place.sounds })
  const { puzzle, marks, won, sfx } = game, { n } = puzzle
  const view = useMemo(() => survey(puzzle, marks), [survey, puzzle, marks])
  const cursor = useCursor(n, n)
  const [tool, setTool] = useState(SHADED)
  const [note, setNote] = useState(NONE) // what a hint or a check points at, until the next move
  const spot = note.marks === marks && !won ? note : NONE
  const field = useRef(null), picture = useRef(null), hover = useRef(-1), brush = useRef(null)
  const [live] = useState(() => place.live(sfx))

  // The first puzzle points at one move after the other. Each stays until it is
  // made; whoever plays on alone is left alone.
  const [lead, setLead] = useState(null)
  useEffect(() => {
    if (!coach) return
    const same = lead?.puzzle === puzzle, made = same && lead.step.cells.every((i) => marks[i] === SHADED)
    if (same && !made && game.moves < 14 && !won) return
    const turn = made ? lead.turn + 1 : 0, step = won || turn === LESSONS || game.moves >= 14 ? null : lesson(engine, puzzle, marks)
    if (step) setLead({ puzzle, turn, step })
    else leave()
  }, [coach, lead, puzzle, marks, won, game.moves, engine, leave])
  const leading = coach && lead?.puzzle === puzzle && !won ? lead.step : null

  // A tap turns empty into shaded, shaded into kept, kept into empty; with the
  // second tool, the right button or X a cell goes straight to kept. A drag gives
  // every cell like the first one the same mark, so it never paints over others.
  const pickUp = (i, keep) => {
    if (won) return false
    const held = fixed?.(puzzle, i), was = held ? 0 : marks[i]
    brush.current = { was, to: held ? KEPT : keep ? (was === KEPT ? 0 : KEPT) : (was + 1) % 3, n: 0 }
    return true
  }
  const paint = (i, stroke) => {
    const b = brush.current
    if (fixed?.(puzzle, i) || marks[i] !== b.was) return
    place.hear(sfx, b.to, b.n++)
    sfx.buzz(6)
    game.play((now) => (now[i] === b.was ? now.map((v, j) => (j === i ? b.to : v)) : now), stroke)
  }
  const touch = usePaint(n, (i, e) => { cursor.point(Math.floor(i / n), i % n); return pickUp(i, e.button === 2 || tool === KEPT) }, paint)
  const mark = (i, keep) => { if (pickUp(i, keep)) paint(i) }
  const point = (i) => { if (hover.current !== i) { hover.current = i; picture.current?.wake() } }

  const state = useMemo(() => ({ puzzle, marks, view, won, note: spot, lead: spot === NONE ? leading : null, cursor: { on: cursor.on && !won, i: cursor.r * n + cursor.c }, hover }), [puzzle, marks, view, won, spot, leading, cursor.on, cursor.r, cursor.c, n])

  // Something is finished: a quiet note, higher with each one.
  const done = view.islands ?? 0, before = useRef(done)
  useEffect(() => { if (done > before.current && !won && game.moves) { sfx.climb(done + 1); sfx.buzz(14) } before.current = done }, [done, won, sfx, game.moves])

  const wrong = () => marks.flatMap((v, i) => (v && v !== puzzle.answer[i] ? [i] : []))
  const show = (bad, text) => { setNote({ marks, cells: bad, from: [], bad: true }); return text }
  const showHint = () => {
    const bad = wrong(), one = bad.length === 1
    if (bad.length && !spot.bad) return game.hint(marks, show(bad, `${one ? 'This mark' : `These ${bad.length} marks`} can't be right. Press Hint again to clear ${one ? 'it' : 'them'}.`))
    if (bad.length) return game.hint(marks.map((v, i) => (bad.includes(i) ? 0 : v)), 'Cleared. Everything still marked is right.')
    const step = hint(puzzle, marks), next = marks.slice()
    for (const i of step.cells) next[i] = step.value
    place.hear(sfx, step.value, 0)
    game.hint(next, why(step, puzzle))
    setNote({ marks: next, cells: step.cells, from: step.from })
  }
  const check = () => {
    const bad = wrong()
    if (bad.length) sfx.beep({ freq: 220, type: 'triangle', dur: 0.2, gain: 0.08, sweep: -60 })
    else sfx.level()
    game.say(bad.length ? show(bad, `${bad.length} ${bad.length === 1 ? "mark can't" : "marks can't"} be right.`) : 'Everything marked so far is right.')
  }
  const reveal = () => game.reveal(puzzle.answer.map((v, i) => (v === SHADED || fixed?.(puzzle, i) ? v : 0)))

  const at = cursor.r * n + cursor.c
  usePuzzleKeys(game, {
    onHint: showHint,
    more: (key, e) => {
      if (key.startsWith('arrow') && e.target.closest?.('[role="radiogroup"], [role="tablist"]')) return // arrows choose there
      // The arrows bring the keyboard back to the board from a clicked button.
      if (cursor.key(key, e)) { if (e.target.tagName === 'BUTTON') e.target.blur(); return }
      if (!cursor.on || e.target.tagName === 'BUTTON' || e.target.tagName === 'A') return
      if (key === 'enter' || key === ' ' || key === 'x') { e.preventDefault(); mark(at, key === 'x') }
    },
  })

  const id = (i) => `${slug}-${i}`
  const board = (
    <div className="shade-frame" style={{ '--n': n, '--rim': rim }}>
      <div
        {...touch} ref={(el) => { touch.ref.current = field.current = el }}
        role="grid" aria-label={`${title} board, ${n} by ${n}`} tabIndex={0} aria-activedescendant={cursor.on ? id(at) : undefined}
        className="shade-field" data-won={won || undefined}
        onPointerMove={(e) => { touch.onPointerMove(e); if (e.pointerType === 'mouse' && !e.buttons) point(Number(e.target.dataset.i ?? -1)) }} onPointerLeave={() => point(-1)}
        onClick={(e) => { const i = e.target.dataset.i; if (e.detail === 0 && i) mark(Number(i), tool === KEPT) }} // a screen reader's click
      >
        {Array.from({ length: n }, (_, r) => <div role="row" key={r} className="contents">{Array.from({ length: n }, (_, c) => <Cell key={c} id={id(r * n + c)} n={n} i={r * n + c} label={label(puzzle, marks, view, r * n + c)} />)}</div>)}
      </div>
    </div>
  )
  return (
    <GameShell title={title} goal={goal} rules={rules} hue={hue} controls={[{ key: '← ↑ ↓ →', label: 'Move' }, { key: 'Enter', label: tools[0].name }, { key: 'X', label: tools[1].name }, { key: 'Z', label: 'Undo' }, { key: 'H', label: 'Hint' }]} {...game.shell}>
      <PuzzleDesk
        game={game} theme={place.theme} ending={ending} again={again} goal={goal} onHint={showHint} onCheck={check} onSolution={reveal}
        status={won ? wins : view.faults.length ? fault(view.faults[0]) : leading ? why(leading, puzzle, marks) : status(view, game.moves)}
        action={leading && !game.message && <Button onClick={leave}>Skip</Button>} note={won && closing(puzzle)}
        scene={<Place board={field} of={puzzle} still={place.still} live={live} state={state} handle={picture} />} board={board}
        tools={<CategoryRail small label="What to mark" cell={64} value={tool} onChange={setTool} options={[SHADED, KEPT].map((key, k) => ({ key, label: <span className="desk-tool">{tools[k].icon}{tools[k].name}</span> }))} />}
      />
      <div aria-live="polite" className="sr-only">{spot.cells.length > 0 && `Row ${Math.floor(spot.cells[0] / n) + 1}, column ${(spot.cells[0] % n) + 1}.`}</div>
    </GameShell>
  )
}
