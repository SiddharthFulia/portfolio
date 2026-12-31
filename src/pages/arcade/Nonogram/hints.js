// The next step for a player: a mistake to clear, or cells that one line settles,
// easiest reason first, or a single "what if" when no line gets any further.
import { answer, cellsOf, CROSS, FILL, lineName, readLine, runsOf, whatIf } from './engine.js'

export const cellName = (p, i) => `Row ${Math.floor(i / p.w) + 1}, column ${(i % p.w) + 1}`
export const mistakes = (p, marks) => { const on = answer(p.art); return marks.map((x, i) => i).filter((i) => marks[i] && (marks[i] === FILL) !== on[i]) }

const put = (marks, cells, v) => { const m = marks.slice(); for (const i of cells) m[i] = v; return m }

// Neighbouring numbers as [from, to): 2 3 4 7 becomes [2, 5] and [7, 8].
const together = (cs) => cs.reduce((out, c) => { const last = out[out.length - 1]; if (last?.[1] === c) last[1]++; else out.push([c, c + 1]); return out }, [])

// What one line settles, given `known`. Fills come before crosses. `spans` show
// the reason on the board: where in the line a run can lie, [from, to) each.
function reading(p, known, l) {
  const cells = cellsOf(p, l), line = cells.map((i) => known[i]), clue = p.clues[l]
  if (!line.includes(0)) return null
  const at = readLine(clue, line), open = cells.map((i, c) => c).filter((c) => !line[c])
  const fill = open.filter((c) => !at.empty[c]), cross = open.filter((c) => !at.fill[c])
  const name = lineName(p, l), pick = (cs) => cs.map((c) => cells[c]), those = (cs) => (cs.length === 1 ? 'this cell' : 'these cells')
  if (fill.length) {
    const least = clue.reduce((a, n) => a + n, clue.length - 1)
    if (least === line.length && clue.length > 1) return { l, cells: pick(fill), value: FILL, rank: 0, spans: clue.map((n, k) => [at.first[k], at.first[k] + n]), why: `${name}: ${clue.join(' + ')} and the gaps between take up the whole line.` }
    const j = clue.findIndex((n, k) => fill.every((c) => c >= at.last[k] && c < at.first[k] + n))
    if (j >= 0) {
      const twins = clue.map((n, k) => k).filter((k) => clue[k] === clue[j]), which = twins.length > 1 ? `${['first', 'second', 'third', 'fourth', 'fifth'][twins.indexOf(j)] ?? 'next'} ` : ''
      return { l, cells: pick(fill), value: FILL, rank: 1, spans: at.first[j] === at.last[j] ? [[at.first[j], at.first[j] + clue[j]]] : [[at.first[j], at.first[j] + clue[j]], [at.last[j], at.last[j] + clue[j]]], why: clue[j] === line.length ? `${name}: ${clue[j]} fills the whole line.` : `${name}: wherever the ${which}${clue[j]} goes, it covers ${those(fill)}.` }
    }
    return { l, cells: pick(fill), value: FILL, rank: 2, why: `${name}: every way to fit ${clue.join(' ')} fills ${those(fill)}.` }
  }
  if (cross.length) return { l, cells: pick(cross), value: CROSS, rank: 3, spans: together(cells.map((i, c) => c).filter((c) => at.fill[c])), why: clue[0] === 0 ? `${name} has nothing to fill, so it is all empty.` : `${name}: no way to fit ${clue.join(' ')} reaches ${those(cross)}, so ${cross.length === 1 ? 'it stays' : 'they stay'} empty.` }
  return null
}

const clear = (marks, cells) => put(marks, cells, 0)

// Every line that settles something, the easiest reason first, and the marks as
// they can be read: a line that already shows its clue needs no crosses.
function readings(p, marks) {
  const known = marks.slice()
  p.clues.forEach((clue, l) => { const cells = cellsOf(p, l); if (String(runsOf(cells.map((i) => marks[i]))) === String(clue)) for (const i of cells) known[i] ||= CROSS })
  const found = p.clues.map((_, l) => reading(p, known, l)).filter(Boolean)
  return { known, found: found.sort((a, b) => a.rank - b.rank || b.cells.length - a.cells.length) }
}

// { marks, cells, value, line, spans, why } or null. `line` is where to look.
export function nextStep(p, marks) {
  const bad = mistakes(p, marks)
  if (bad.length) {
    const [i] = bad, rest = bad.length - 1
    return { marks: clear(marks, bad), cells: bad, why: `${cellName(p, i)} cannot be ${marks[i] === FILL ? 'filled' : 'empty'}. ${rest ? `It and ${rest} other wrong ${rest === 1 ? 'mark' : 'marks'} are cleared.` : 'It is cleared.'}` }
  }
  const { known, found } = readings(p, marks)
  if (found.length) return { ...found[0], marks: put(marks, found[0].cells, found[0].value), line: found[0].l }
  const step = whatIf(p, known)
  if (!step) return null
  const to = step.value === FILL ? ['empty', 'filled'] : ['filled', 'empty']
  return { marks: put(marks, [step.i], step.value), cells: [step.i], value: step.value, line: step.broke, why: `${cellName(p, step.i)}: if it were ${to[0]}, ${lineName(p, step.broke).toLowerCase()} could not be finished. So it is ${to[1]}.` }
}

// What the first puzzle points at: an easy run to fill, rows and columns by
// turns. null when there is none.
export function lesson(p, marks, turn) {
  const easy = readings(p, clear(marks, mistakes(p, marks))).found.filter((s) => s.rank < 2)
  const step = easy.find((s) => (s.l < p.h) === (turn % 2 === 0)) ?? easy[0]
  return step ? { ...step, line: step.l } : null
}
