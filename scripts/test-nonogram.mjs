// Every picture of the Nonogram (src/pages/arcade/Nonogram/pictures.js), as drawn and
// mirrored: one solution, found without a guess, and the hint alone finishes it.
//
//   node scripts/test-nonogram.mjs
import { CROSS, EMPTY, FILL, answer, cellsOf, count, rate, readLine, solved, start, unpack } from '../src/pages/arcade/Nonogram/engine.js'
import { mistakes, nextStep } from '../src/pages/arcade/Nonogram/hints.js'
import { PICTURES } from '../src/pages/arcade/Nonogram/pictures.js'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more && ` (${more})`}`) }
const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647

// Hints until the picture is there. A step has to change something and be right.
function byHints(p, marks) {
  let steps = 0
  const on = answer(p.art)
  while (!solved(p, marks)) {
    const step = nextStep(p, marks)
    if (!step || ++steps > 400 || String(step.marks) === String(marks) || step.cells.some((i) => step.value && (step.value === FILL) !== on[i])) return null
    marks = step.marks
  }
  return steps
}
// A beginner reads one line after the other, in any order, and marks what this line alone
// settles. One time in twenty the mark lands one cell too far. When a round over all lines
// brings nothing new, or a line cannot be right any more, they take a hint.
function beginner(p, any) {
  let marks = start(p), hints = 0
  while (!solved(p, marks) && hints < 60) {
    let more = false
    for (const l of p.clues.map((_, i) => i).sort(() => any() - 0.5)) {
      const cells = cellsOf(p, l), at = readLine(p.clues[l], cells.map((i) => marks[i]))
      if (!at) { more = false; break }
      cells.forEach((i, c) => {
        if (marks[i] || (at.fill[c] && at.empty[c])) return
        const to = any() < 0.05 / 4 ? cells[Math.min(cells.length - 1, c + 1)] : i
        if (marks[to] === EMPTY) { marks[to] = at.fill[c] ? FILL : CROSS; more = true }
      })
    }
    if (!more && !solved(p, marks)) { hints++; marks = nextStep(p, marks)?.marks ?? marks }
  }
  return { solved: solved(p, marks), hints }
}
// Fills and crosses anything until the board is full.
const random = (p, any) => solved(p, start(p).map(() => (any() < 0.5 ? FILL : CROSS)))

for (const [level, list] of Object.entries(PICTURES)) {
  const all = list.flatMap((text) => [unpack(text, false), unpack(text, true)]), any = dice(level.length * 7919)
  const rates = all.map(rate), steps = all.map((p) => byHints(p, start(p)))
  ok(`${level}: each of the ${list.length} pictures has one solution, mirrored too`, all.every((p) => count(p) === 1))
  ok(`${level}: none needs a guess`, rates.every((r) => r && (level === 'Hard' || !r.ifs)), `${rates.filter((r) => r?.ifs).length / 2} need a "what if", ${Math.max(...rates.map((r) => r?.ifs ?? 99))} at most`)
  ok(`${level}: the hint alone finishes each one`, steps.every(Boolean), `${Math.min(...steps)} to ${Math.max(...steps)} hints`)
  const mixed = all.flatMap((p) => Array.from({ length: Math.ceil(500 / all.length) }, () => ({ p, marks: start(p).map(() => (any() < 0.5 ? EMPTY : any() < 0.5 ? FILL : CROSS)) })))
  ok(`${level}: and from ${mixed.length} boards full of wrong marks too`, mixed.every(({ p, marks }) => mistakes(p, marks).length > 0 && byHints(p, marks)))
  const played = all.flatMap((p) => Array.from({ length: Math.ceil(500 / all.length) }, () => beginner(p, any))), none = played.filter((r) => !r.hints).length, hints = played.map((r) => r.hints).sort((a, b) => a - b)
  ok(`${level}: a beginner finishes all ${played.length} boards, any marks at all none`, played.every((r) => r.solved) && !all.some((p) => Array.from({ length: 10 }, () => random(p, any)).some(Boolean)), `${none} without a hint, ${hints[hints.length >> 1]} hints in the middle, ${hints.at(-1)} at most`)
}
console.log(failed ? `${failed} failed` : 'all good')
process.exit(failed ? 1 : 0)
