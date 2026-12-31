// The next move for someone who has never played: always a line, never a row of
// crosses. What had to be crossed out to see it comes along as `off`.
import { why } from './hints.js'
import { CROSS, LINE } from './grid.js'
import { nextStep } from './solver.js'

export default function lesson(engine, puzzle, marks) {
  if (marks.some((m, e) => m && (m === LINE) !== !!puzzle.answer[e])) return null
  const own = engine.lesson?.(puzzle, marks)
  if (own) return own
  const model = engine.model(puzzle), now = marks.slice()
  for (let k = 0; k < 90; k++) {
    const step = nextStep(model, now)
    if (!step) return null
    const edges = step.moves.filter(([, m]) => m === LINE).map(([e]) => e), about = step.broken || step.rule
    if (edges.length) return { edges, off: (about.edges ?? []).filter((e) => now[e] === CROSS && !marks[e]), dot: about.dot, cell: about.cell, why: why(step, now, engine.words) }
    for (const [e, mark] of step.moves) now[e] = mark
  }
  return null
}
