// Checks every plate of Peg Solitaire (src/pages/arcade/PegSolitaire) without a
// browser, in all eight ways it can be dealt, turned and mirrored.
//
//   node scripts/test-peg-solitaire.mjs
import { AT, HOLES, JUMPS, board, count, solved, stuck } from '../src/pages/arcade/PegSolitaire/engine.js'
import { LEVELS } from '../src/pages/arcade/PegSolitaire/levels.js'
import { answer } from '../src/pages/arcade/PegSolitaire/solver.js'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more && ` (${more})`}`) }
const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647
const plate = (code, way) => ({ pegs: HOLES.flatMap(([r, c], h) => {
  if (!(Math.floor(parseInt(code, 36) / 2 ** h) % 2)) return []
  for (let t = way & 3; t; t--) [r, c] = [c, 6 - r]
  return [AT[`${r},${way & 4 ? 6 - c : c}`]]
}) })
// The hint asks again after every jump, as the button does.
const byHints = (puzzle, jumps) => { let path = answer(board(puzzle, jumps)); while (path?.length) { jumps = [...jumps, path[0]]; path = answer(board(puzzle, jumps)) } return solved(puzzle, jumps) }

for (const [mode, list] of Object.entries(LEVELS)) {
  const any = dice(list.length), plates = list.flatMap((code) => Array.from({ length: 8 }, (_, way) => plate(code, way)))
  const good = plates.filter((p) => byHints(p, [])).length
  ok(`${mode}: hints alone finish every plate`, good === plates.length, `${good} of ${plates.length}: ${list.length} shapes, each in eight ways`)
  // Somebody jumps about at random; then the hint leads on, or says how far to go back.
  let on = 0, back = 0, unsure = 0, wrong = 0, far = 0
  for (const p of plates) {
    let jumps = []
    for (let n = Math.floor(any() * p.pegs.length); n > 0; n--) { const now = board(p, jumps), can = JUMPS.filter(([a, b, c]) => now[a] && now[b] && !now[c]); if (can.length) { const [a, , c] = can[Math.floor(any() * can.length)]; jumps = [...jumps, [a, c]] } }
    const made = jumps.length, path = answer(board(p, jumps))
    if (path) { on++; if (!byHints(p, jumps)) wrong++; continue }
    if (path === null) unsure++
    while (jumps.length && !answer(board(p, jumps), 12e5)) jumps = jumps.slice(0, -1)
    back++; far = Math.max(far, made - jumps.length)
    if (!byHints(p, jumps)) wrong++
  }
  ok(`${mode}: after jumps at random the hint leads to the end, or back to where it can`, !wrong, `${on} go on, ${back} go back, by ${far} at most; not proven lost in time: ${unsure}`)
}
ok('one left outside the centre is an end, not a win', stuck(board({ pegs: [0] }, [])) && !solved({ pegs: [0] }, []) && count(board({ pegs: [0] }, [])) === 1)
console.log(failed ? `${failed} failed` : 'all good')
process.exit(failed ? 1 : 0)
