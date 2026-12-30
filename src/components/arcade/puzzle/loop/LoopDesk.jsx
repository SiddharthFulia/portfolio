import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import GameShell from '../../GameShell'
import CategoryRail from '../../../redesign/ui/CategoryRail'
import { Button } from '../../../ui'
import Place from '../Place'
import PuzzleDesk from '../PuzzleDesk'
import useCoach from '../useCoach'
import useCursor from '../useCursor'
import usePuzzle, { usePuzzleKeys } from '../usePuzzle'
import { CROSS, LINE, trace } from './grid.js'
import { why } from './hints.js'
import lesson from './lesson.js'
import LoopField from './LoopField'
import { nextStep } from './solver.js'
import './loop-desk.css'

const ARROWS = { arrowup: 0, arrowright: 1, arrowdown: 2, arrowleft: 3 }
const LESSONS = 3 // so many moves the first puzzle points at
const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

// A whole loop puzzle around a game's own rules (`engine`) and its own place.
//   place    { theme, still, live(sfx), sounds, hear } the picture (Place.jsx),
//            what undo and the like sound like, and hear(sfx, mark, n) for a line
//            (1), a cross (2) or nothing (0) put on a side
//   ending   ms the picture needs once it is solved
//   closing  (puzzle, lines) -> one true thing about the finished loop
export default function LoopDesk({ title, goal, slug, hue, rules, engine, deal, pad, place, tools, ending, closing, again }) {
  const { board, words, model, start, solved } = engine
  const [coach, leave] = useCoach(slug) // before the first deal, which leaves a trace in storage
  const game = usePuzzle({ slug, deal, start, solved, sounds: place.sounds })
  const { puzzle, marks, won, sfx } = game
  const g = board(puzzle.n)
  const cursor = useCursor(g.rows, g.cols)
  const [tool, setTool] = useState(LINE)
  const [note, setNote] = useState(null) // what a hint or check points at, until the next move
  const pointing = note?.marks === marks && !won ? note : null
  const field = useRef(null), picture = useRef(null), aim = useRef(-1)
  const [live] = useState(() => place.live(sfx))

  const lines = useMemo(() => trace(g, marks), [g, marks])
  const states = useMemo(() => engine.states(puzzle, marks), [engine, puzzle, marks])
  const wrong = () => marks.flatMap((m, e) => (m && (m === LINE) !== !!puzzle.answer[e] ? [e] : []))

  // The first puzzle points at one move after the other. Each stays until it is
  // made; whoever plays on alone is left alone.
  const [lead, setLead] = useState(null)
  useEffect(() => {
    if (!coach) return
    const same = lead?.puzzle === puzzle, made = same && lead.step.edges.every((e) => marks[e] === LINE)
    if (same && !made && game.moves < 16 && !won) return
    const turn = made ? lead.turn + 1 : 0, step = won || turn === LESSONS || game.moves >= 16 ? null : lesson(engine, puzzle, marks)
    if (step) setLead({ puzzle, turn, step })
    else leave()
  }, [coach, lead, puzzle, marks, won, game.moves, engine, leave])
  const leading = coach && lead?.puzzle === puzzle && !won ? lead.step : null

  const state = useMemo(() => ({
    g, puzzle, marks, states, won, tool, note: pointing, lead: pointing ? null : leading, cursor: { on: cursor.on, r: cursor.r, c: cursor.c }, aim,
    degree: lines.degree, loose: new Set(won ? [] : lines.rings.flat()), ring: won ? lines.rings[0] : null, inside: won ? engine.inside?.(puzzle.n, marks) : null,
  }), [g, puzzle, marks, states, won, tool, pointing, leading, cursor.on, cursor.r, cursor.c, lines, engine])

  const put = useRef(0)
  const tick = (mark) => { place.hear(sfx, mark, put.current = mark === LINE ? put.current + 1 : 0); if (mark === LINE) sfx.buzz(6) }
  const toggleTool = () => setTool((t) => (t === LINE ? CROSS : LINE))
  const setAim = useCallback((e) => { if (aim.current !== e) { aim.current = e; picture.current?.wake() } }, [])

  // A clue that has just got what it needs.
  const met = useMemo(() => states.filter((s) => s === 'met').length, [states]), before = useRef(met)
  useEffect(() => { if (met > before.current && !won && game.moves) sfx.beep({ freq: 784, type: 'sine', dur: 0.16, gain: 0.035, sweep: 60, delay: 0.09 }); before.current = met }, [met, won, sfx, game.moves])

  const point = (bad, text) => { setNote({ marks, wrong: bad }); return text }
  const hint = () => {
    const bad = wrong()
    if (bad.length && !pointing?.wrong) return game.hint(marks, point(bad, `${plural(bad.length, 'mark')} here can't be right. Press Hint again to clear ${bad.length === 1 ? 'it' : 'them'}.`))
    if (bad.length) return game.hint(marks.map((m, e) => (bad.includes(e) ? 0 : m)), 'Cleared. Everything still on the board is right.')
    const step = nextStep(model(puzzle), marks), next = marks.slice(), about = step.broken || step.rule
    for (const [e, mark] of step.moves) next[e] = mark
    place.hear(sfx, step.moves[0][1], 1)
    game.hint(next, why(step, marks, words))
    setNote({ marks: next, edges: step.moves.map(([e]) => e), dot: about.dot, cell: about.cell })
  }
  const check = () => {
    const bad = wrong()
    if (bad.length) sfx.beep({ freq: 220, type: 'triangle', dur: 0.2, gain: 0.08, sweep: -60 })
    else sfx.level()
    game.say(bad.length ? point(bad, `${plural(bad.length, 'mark')} can't be right.`) : 'Everything so far is right.')
  }

  // Shift and an arrow draws the edge that way, or takes it away, and moves along it.
  const drawKey = (d) => {
    const e = g.out[cursor.r * g.cols + cursor.c][d]
    if (e < 0 || won) return
    const next = marks.slice()
    next[e] = marks[e] === tool ? 0 : tool
    tick(next[e])
    game.play(next)
  }
  usePuzzleKeys(game, {
    onHint: hint,
    more: (key, e) => {
      if (key in ARROWS && e.target.closest?.('[role="radiogroup"], [role="tablist"]')) return // arrows choose there
      if (key === 'x') return toggleTool()
      if (e.shiftKey && cursor.on && key in ARROWS) drawKey(ARROWS[key])
      cursor.key(key, e)
    },
  })

  const counted = model(puzzle).clues.filter((c) => c.k !== 0) // a 0 asks for nothing to be drawn
  const status = won ? words.won : leading ? leading.why
    : lines.degree.some((k) => k > 2) ? words.crowd
      : lines.rings.length ? words.early
        : states.includes('broken') ? `The ${words.clues} in red can no longer come out right.`
          : game.moves ? `${counted.filter((c) => states[c.cell] === 'met').length} of ${counted.length} ${words.clues} done` : words.idle
  const around = cursor.on && ['up', 'right', 'down', 'left'].flatMap((name, d) => { const e = g.out[cursor.r * g.cols + cursor.c][d]; return e >= 0 && marks[e] ? [`${marks[e] === LINE ? words.line : 'cross'} ${name}`] : [] })

  return (
    <GameShell title={title} goal={goal} rules={rules} hue={hue} controls={[{ key: '← ↑ ↓ →', label: 'Move' }, { key: 'Shift + arrows', label: tools[0].does }, { key: 'X', label: `${tools[0].name} or cross` }, { key: 'Z', label: 'Undo' }, { key: 'H', label: 'Hint' }]} {...game.shell}>
      <PuzzleDesk
        game={game} theme={place.theme} ending={ending} again={again} goal={goal} status={status} onHint={hint} onCheck={check} onSolution={() => game.reveal(puzzle.answer)}
        action={leading && !game.message && <Button onClick={leave}>Skip</Button>} note={won && closing(puzzle, lines)}
        scene={<Place board={field} of={puzzle} still={place.still} live={live} state={state} handle={picture} />}
        board={<LoopField field={field} g={g} n={puzzle.n} marks={marks} won={won} tool={tool} cursor={cursor} pad={pad} label={`${title} board, ${puzzle.n} by ${puzzle.n}`} play={game.play} tick={tick} aim={setAim} say={(i) => engine.say(puzzle, marks, i)} />}
        tools={<CategoryRail small label="What to draw" cell={64} value={tool} onChange={setTool} options={[LINE, CROSS].map((key, k) => ({ key, label: <span className="desk-tool">{tools[k].icon}{tools[k].name}</span> }))} />}
      />
      <div aria-live="polite" className="sr-only">{around && `Row ${cursor.r + 1}, column ${cursor.c + 1}. ${around.join(', ') || 'Nothing drawn'}.`}</div>
    </GameShell>
  )
}
