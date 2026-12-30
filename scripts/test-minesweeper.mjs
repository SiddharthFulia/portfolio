// Lays 500 boards of Minesweeper (src/pages/arcade/minesweeper) for every
// difficulty and plays them without a browser.
//
//   node scripts/test-minesweeper.mjs
import { makeBoard, neighboursOf, openCells } from '../src/pages/arcade/minesweeper/board.js'
import { sizeOf } from '../src/pages/arcade/minesweeper/rules.js'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more && ` (${more})`}`) }
const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647
const ROUNDS = 500

// A player who sees only what is open: `look(i)` is the number on an open slab.
// It compares two numbers when `two` is set and never lifts a slab it is not
// sure of, so it is stuck where a guess would be needed.
function play(size, look, lift, two) {
  const total = size.w * size.h, near = neighboursOf(size.w, size.h), flag = new Set()
  const says = (i) => { const n = look(i), shut = n > 0 ? near[i].filter((j) => look(j) === null && !flag.has(j)) : []; return shut.length ? { shut, left: n - near[i].filter((j) => flag.has(j)).length } : null }
  for (let found = true; found;) {
    found = false
    const take = (safe, bad) => { for (const j of bad) flag.add(j); for (const j of safe) lift(j); found ||= safe.length + bad.length > 0 }
    for (let i = 0; i < total; i++) { const a = says(i); if (a?.left === 0) take(a.shut, []); else if (a?.left === a?.shut.length && a) take([], a.shut) }
    if (found || !two) continue
    if (flag.size === size.mines) take(Array.from({ length: total }, (_, i) => i).filter((i) => look(i) === null && !flag.has(i)), [])
    for (let i = 0; i < total && !found; i++) for (let k = 0; k < total && !found; k++) {
      const a = says(i), b = i === k || Math.abs((i % size.w) - (k % size.w)) > 2 || Math.abs(Math.floor(i / size.w) - Math.floor(k / size.w)) > 2 ? null : says(k)
      if (!a || !b) continue
      const only = a.shut.filter((j) => !b.shut.includes(j))
      if (only.length < a.shut.length && a.left - b.left === only.length) take(b.shut.filter((j) => !a.shut.includes(j)), only)
    }
  }
}

for (const mode of ['Easy', 'Medium', 'Hard']) {
  const size = sizeOf(mode), any = dice(mode.length * 97), none = new Uint8Array(size.w * size.h)
  let area = 0, least = Infinity, mines = 0, won = 0, hit = 0, slow = 0
  for (let k = 0; k < ROUNDS; k++) {
    const first = Math.floor(any() * none.length), start = performance.now(), { board } = makeBoard(size, first, { random: any })
    slow = Math.max(slow, performance.now() - start)
    let open = openCells(size, board, none, none, [first])
    const count = () => open.reduce((n, v) => n + v, 0)
    if (board[first] === 0) area++
    least = Math.min(least, count())
    if (board.filter((v) => v === -1).length === size.mines) mines++
    play(size, (i) => (open[i] ? board[i] : null), (i) => { if (board[i] === -1) hit++; else open = openCells(size, board, open, none, [i]) }, mode !== 'Easy')
    if (count() === none.length - size.mines) won++
  }
  ok(`${mode}: the first click opens an area`, area === ROUNDS, `${area} of ${ROUNDS}, at least ${least} slabs`)
  ok(`${mode}: every board has its ${size.mines} mines`, mines === ROUNDS)
  ok(`${mode}: ${mode === 'Easy' ? 'one number at a time is enough' : 'logic is enough'}, nobody has to guess`, won === ROUNDS && !hit, `${won} of ${ROUNDS}, ${hit} mines hit`)
  ok(`${mode}: laid before anybody waits`, slow < 400, `${Math.round(slow)} ms at most`)
}
console.log(failed ? `${failed} failed` : 'all good')
process.exit(failed ? 1 : 0)
