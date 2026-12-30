// The rules of Lights Out without a browser.  node scripts/test-lights-out.mjs
import { LEVELS, centreOf, deal, press, solve, solved, start } from '../src/pages/arcade/LightsOut/engine.js'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${right ? '' : ` ${more}`}`) }
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
const dark = (n) => Array(n * n).fill(0), all = (n, lights, cells) => cells.reduce((now, i) => press(n, now, i), lights)
const picture = (n, lights) => Array.from({ length: n }, (_, r) => lights.slice(r * n, r * n + n).join('')).join(' ')

ok('a press in the middle switches five windows', picture(5, press(5, dark(5), 12)) === '00000 00100 01110 00100 00000', picture(5, press(5, dark(5), 12)))
ok('at an edge four, and nothing on the other side', picture(4, press(4, dark(4), 7)) === '0001 0011 0001 0000', picture(4, press(4, dark(4), 7)))
ok('in a corner three', picture(4, press(4, dark(4), 0)) === '1100 1000 0000 0000', picture(4, press(4, dark(4), 0)))
ok('the board before stays as it was', (() => { const a = dark(4); press(4, a, 5); return a.every((x) => !x) })())

const next = dice(5), pick = (n, k) => Array.from({ length: k }, () => Math.floor(next() * n * n))
let odd = 0
for (let t = 0; t < 2000; t++) for (const { n } of Object.values(LEVELS)) {
  const cells = pick(n, 9), a = all(n, dark(n), cells), b = all(n, dark(n), [...cells].reverse())
  if (a.join() !== b.join() || !solved(null, press(n, press(n, dark(n), cells[0]), cells[0]))) odd++
}
ok('the order never matters, twice the same cancels out', !odd, `${odd} times`)

// The shortest way, against trying out every set of presses: 4x4 has 65,536.
const least = new Map()
for (let set = 0; set < 1 << 16; set++) { let now = 0, k = 0; for (let i = 0; i < 16; i++) if (set & (1 << i)) { k++; now ^= press(4, dark(4), i).reduce((a, on, j) => a | (on << j), 0) } if (!(least.get(now) <= k)) least.set(now, k) }
let wrong = 0
for (const [board, k] of least) { const lights = dark(4).map((_, i) => (board >> i) & 1), way = solve(4, lights); if (way?.length !== k || !solved(null, all(4, lights, way))) wrong++ }
ok(`the shortest way is found for all ${least.size.toLocaleString('en')} boards of 4x4 that can go dark`, !wrong, `${wrong} are longer`)
ok('a board that can never go dark is told', solve(4, dark(4).map((_, i) => Number(i === 0))) === null && solve(5, dark(5).map((_, i) => Number(i === 0))) === null)

for (const [mode, { n, presses }] of Object.entries(LEVELS)) {
  let bad = 0, low = 99, high = 0, stuck = 0
  // A hint is the first press of the shortest way. Hints alone, to the end:
  const hints = (now) => { let k = 0; for (let way; !solved(null, now); k++) { way = solve(n, now); if (!way || k > n * n) return -1; now = press(n, now, way[0]) } return k }
  for (let t = 0; t < 500; t++) {
    const puzzle = deal(mode, next), lights = start(puzzle), way = solve(n, lights)
    if (solved(puzzle, lights) || way.length !== puzzle.fewest || puzzle.fewest < presses - 1 || puzzle.fewest > presses || !solved(puzzle, all(n, lights, way))) bad++
    if (hints(lights) !== puzzle.fewest) bad++
    // From wherever somebody has pressed around to: still solvable, and hints go home.
    let now = lights; for (const i of pick(n, 40)) { now = press(n, now, i); if (!solve(n, now)) stuck++ }
    if (hints(now) !== solve(n, now).length) stuck++
    low = Math.min(low, puzzle.fewest); high = Math.max(high, puzzle.fewest)
  }
  ok(`${mode}: 500 houses of ${n}x${n} go dark in ${low} to ${high} presses, by hints alone`, !bad, `${bad} do not`)
  ok(`${mode}: after 40 presses anywhere each of them can still go dark, by hints alone`, !stuck, `${stuck} times not`)
}

let lost = 0
for (const { n } of Object.values(LEVELS)) for (let t = 0; t < 200; t++) { const lights = all(n, dark(n), pick(n, 7)); for (let i = 0; i < n * n; i++) if (centreOf(n, lights, press(n, lights, i)) !== i) lost++; if (centreOf(n, lights, lights) !== -1 || centreOf(n, lights, all(n, lights, [0, 5])) !== -1) lost++ }
ok('the middle of a press is found from the two boards', !lost, `${lost} times not`)

console.log(failed ? `${failed} failed` : 'all good')
process.exit(failed ? 1 : 0)
