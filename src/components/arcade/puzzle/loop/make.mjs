// Makes the puzzle banks. Boards already there stay where they are as long as
// they still meet their level, because players' lists of seen boards count by
// place. The app never loads this file. From the project root:
//   node src/components/arcade/puzzle/loop/make.mjs Slitherlink 120
//   node src/components/arcade/puzzle/loop/make.mjs Masyu 120
//
// Draw a random loop, show every clue it gives, then take clues away for as long
// as the solver can still prove the loop looking `depth` steps ahead. A puzzle
// that also gives way at depth `over` is too easy for its level.
import { writeFileSync } from 'node:fs'
import { count, pack, take, turn } from './bank.js'
import { LINE, outline } from './grid.js'
import { solve } from './solver.js'

const [, , name, want = 120] = process.argv
const { LEVELS, model, cluesOf, NONE, loopSize } = await import(`../../../../pages/arcade/${name}/engine.js`)
const { default: old } = await import(`../../../../pages/arcade/${name}/bank.js`)

const any = (n) => Math.floor(Math.random() * n)
const shuffled = (n) => Array.from({ length: n }, (_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i)

// A blob without holes: a cell joins only where its neighbours form one run, and
// mostly at the tips, which gives the loop its long bends.
const AROUND = [[-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1]]
function blob(n) {
  const inside = new Array(n * n).fill(0), goal = n * n * (0.45 + Math.random() * 0.2)
  inside[any(n * n)] = 1
  for (let cells = 1, tries = 0; cells < goal && tries < 4000; tries++) {
    const i = any(n * n), r = Math.floor(i / n), c = i % n
    if (inside[i]) continue
    const near = AROUND.map(([y, x]) => (r + y >= 0 && c + x >= 0 && r + y < n && c + x < n ? inside[(r + y) * n + c + x] : 0))
    const runs = near.filter((x, k) => x !== near[(k + 1) % 8]).length, touching = near[0] + near[2] + near[4] + near[6]
    if (runs !== 2 || !touching || (touching > 1 && Math.random() < 0.85)) continue
    inside[i] = 1
    cells++
  }
  return inside
}

// The order edges are tried in can change a step count by one or two, so a level
// has to hold for all eight ways the board can be turned.
function fits({ n, depth, over }, inside, shown) {
  const a = loopSize(n)
  return [0, 1, 2, 3, 4, 5, 6, 7].every((way) => {
    const all = cluesOf(n, outline(a, turn(inside, a, way))), show = turn(shown, n, way)
    const puzzle = model({ n, clues: all.map((k, i) => (show[i] ? k : NONE)) })
    return solve(puzzle, depth).done && (over === undefined || !solve(puzzle, over).done)
  })
}

function make(level) {
  const { n, depth, looks, keep = 0, paired, good } = level
  const a = loopSize(n), inside = blob(a), lines = outline(a, inside)
  if (lines.filter((x) => x === LINE).length < n * n * 0.7) return null
  const clues = cluesOf(n, lines), shown = () => clues.filter((k) => k !== NONE).length
  const holds = (d) => { const end = solve(model({ n, clues }), d); return end.done && end }
  if (!holds(depth)) return null
  for (const i of shuffled(n * n)) {
    const pair = paired ? [i, n * n - 1 - i] : [i], was = pair.map((k) => clues[k])
    if (shown() <= keep) break
    if (was.every((k) => k === NONE)) continue
    pair.forEach((k) => { clues[k] = NONE })
    if (!holds(depth)) pair.forEach((k, j) => { clues[k] = was[j] })
  }
  if (holds(depth).looks > looks || (good && !good(clues))) return null
  const shownNow = clues.map((k) => +(k !== NONE))
  return fits(level, inside, shownNow) ? [inside, shownNow] : null
}

const bank = {}
for (const [mode, level] of Object.entries(LEVELS)) {
  const a = loopSize(level.n), text = old[mode] ?? '', t = Date.now()
  const shape = ([inside, shown]) => [0, 1, 2, 3, 4, 5, 6, 7].map((way) => pack(turn(inside, a, way)) + pack(turn(shown, level.n, way))).sort()[0]
  const list = Array.from({ length: count(text, a, level.n) }, (_, id) => take(text, a, level.n, id, 0)).map((p) => (fits(level, ...p) ? pack(p[0]) + pack(p[1]) : null))
  const seen = new Set(list.map((_, id) => shape(take(text, a, level.n, id, 0)))), kept = list.filter(Boolean).length
  for (let id = 0; id < Math.max(list.length, Number(want)); id++) while (!list[id]) {
    const p = make(level), same = p && shape(p)
    if (!p || seen.has(same)) continue
    seen.add(same)
    list[id] = same
  }
  bank[mode] = list.join('')
  console.log(name, mode, list.length, 'puzzles,', kept, 'kept,', bank[mode].length, 'letters', Math.round((Date.now() - t) / 1000), 's')
}
const file = new URL(`../../../../pages/arcade/${name}/bank.js`, import.meta.url)
writeFileSync(file, `// Written by puzzle/loop/make.mjs: do not edit by hand.\nexport default ${JSON.stringify(bank, null, 2)}\n`)
