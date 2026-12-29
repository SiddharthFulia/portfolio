import { useMemo, useState } from 'react'
import GameShell from '../../GameShell'
import { Button } from '../../../ui'
import PuzzleBar from '../PuzzleBar'
import PuzzleStage from '../PuzzleStage'
import useCursor from '../useCursor'
import usePuzzle, { usePuzzleKeys } from '../usePuzzle'
import { CROSS, LINE, trace } from './grid.js'
import { why } from './hints.js'
import LoopBoard from './LoopBoard'
import { nextStep } from './solver.js'
import './loop.css'

const ARROWS = { arrowup: 0, arrowright: 1, arrowdown: 2, arrowleft: 3 }
const KEYS = [{ key: '← ↑ ↓ →', label: 'Move' }, { key: 'Shift + arrows', label: 'Draw' }, { key: 'X', label: 'Line or cross' }, { key: 'Z', label: 'Undo' }, { key: 'H', label: 'Hint' }]
const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

// A whole loop puzzle around a game's own rules (`engine`) and looks: `Cells` is
// drawn under the line, `Clues` over it. Slitherlink and Masyu differ only there.
export default function LoopGame({ title, slug, rules, engine, Cells, Clues, pad, cellAt }) {
  const { board, words, model, deal, start, solved } = engine
  const game = usePuzzle({ slug, deal, start, solved })
  const { puzzle, marks, won } = game
  const g = board(puzzle.n)
  const cursor = useCursor(g.rows, g.cols)
  const [tool, setTool] = useState(LINE)
  const [note, setNote] = useState(null) // what a hint or check points at, until the next move
  const pointing = note?.marks === marks && !won ? note : null

  const lines = useMemo(() => trace(g, marks), [g, marks])
  const states = useMemo(() => engine.states(puzzle, marks), [engine, puzzle, marks])
  const wrong = () => marks.flatMap((m, e) => (m && (m === LINE) !== !!puzzle.answer[e] ? [e] : []))

  const tick = (mark) => game.sfx.beep(mark === LINE ? { freq: 560, type: 'sine', dur: 0.05, gain: 0.03, sweep: 90 } : { freq: 300, type: 'sine', dur: 0.04, gain: 0.02 })
  const toggleTool = () => setTool((t) => (t === LINE ? CROSS : LINE))

  const point = (bad, text) => { setNote({ marks, wrong: bad }); return text }
  const hint = () => {
    const bad = wrong()
    if (bad.length && !pointing?.wrong) return game.hint(marks, point(bad, `${plural(bad.length, 'mark')} here can't be right. Press Hint again to clear ${bad.length === 1 ? 'it' : 'them'}.`))
    if (bad.length) return game.hint(marks.map((m, e) => (bad.includes(e) ? 0 : m)), 'Cleared. Everything still on the board is right.')
    const step = nextStep(model(puzzle), marks), next = marks.slice(), about = step.broken || step.rule
    for (const [e, mark] of step.moves) next[e] = mark
    game.hint(next, why(step, marks, words))
    setNote({ marks: next, edges: step.moves.map(([e]) => e), dot: about.dot, cell: about.cell })
  }
  const check = () => {
    const bad = wrong()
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
      if (key === 'x') return toggleTool()
      if (e.shiftKey && cursor.on && key in ARROWS) drawKey(ARROWS[key])
      cursor.key(key, e)
    },
  })

  const counted = model(puzzle).clues.filter((c) => c.k !== 0) // a 0 asks for nothing to be drawn
  const met = counted.filter((c) => states[c.cell] === 'met').length
  const status = lines.degree.some((k) => k > 2) ? `No more than two lines can meet at a ${words.point}.`
    : lines.rings.length ? 'This loop is closed, but it is not the whole answer yet.'
      : states.includes('broken') ? `The ${words.clues} in red can no longer come out right.`
        : game.moves ? `${met} of ${counted.length} ${words.clues} done` : words.idle
  const around = cursor.on && ['up', 'right', 'down', 'left'].flatMap((name, d) => { const e = g.out[cursor.r * g.cols + cursor.c][d]; return e >= 0 && marks[e] ? [`${marks[e] === LINE ? 'line' : 'cross'} ${name}`] : [] })

  const drawing = (
    <LoopBoard
      g={g} marks={marks} lines={lines} won={won} tool={tool} note={pointing} cursor={cursor} pad={pad} cellAt={(cell) => cellAt(puzzle.n, cell)}
      label={`${title} board, ${puzzle.n} by ${puzzle.n}`} play={game.play} tick={tick} className={`is-${slug}`}
      over={Clues && <Clues puzzle={puzzle} states={states} loop={won ? lines.rings[0] : null} />}
    >
      <Cells puzzle={puzzle} states={states} marks={marks} lines={lines} />
    </LoopBoard>
  )
  return (
    <GameShell title={title} rules={rules} controls={KEYS} {...game.shell}>
      <PuzzleStage board={drawing}>
        <PuzzleBar game={game} status={status} onHint={hint} onCheck={check} onSolution={() => game.reveal(puzzle.answer)}>
          <div role="group" aria-label="What to draw" className="puzzle-pick">
            {[[LINE, 'Line'], [CROSS, 'Cross']].map(([mark, name]) => (
              <Button key={mark} variant={tool === mark ? 'tonal' : 'subtle'} aria-pressed={tool === mark} disabled={won} onClick={() => setTool(mark)}>{name}</Button>
            ))}
          </div>
          <div aria-live="polite" className="sr-only">{around && `Row ${cursor.r + 1}, column ${cursor.c + 1}. ${around.join(', ') || 'Nothing drawn'}.`}</div>
        </PuzzleBar>
      </PuzzleStage>
    </GameShell>
  )
}
