// Fills levels.js up to COUNT maps a level (about a minute). The maps in it stay
// where they are, because players' lists of seen maps count by place. Not part
// of the page. From the project root:
//   node src/pages/arcade/BridgesHashi/generate.mjs
import { writeFileSync } from 'node:fs'
import { countSolutions, solve } from './solver.js'
import { net } from './engine.js'
import { pack } from './deal.js'
import { LEVELS as OLD } from './levels.js'

const LEVELS = {
  //        size, islands, lanes beyond the islands (choices to make), chance of an extra bridge, what the solver must need
  Easy: { n: 7, min: 11, max: 14, choices: 3, extra: 0.35, fits: (u) => !u[1] && !u[2] },
  Medium: { n: 9, min: 19, max: 24, choices: 6, extra: 0.3, fits: (u) => u[1] >= 2 && !u[2] },
  Hard: { n: 10, min: 25, max: 31, choices: 8, extra: 0.25, fits: (u) => u[2] >= 3 && u[2] <= 9 },
}
const COUNT = 64
let seed = 20261229
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const pick = (n) => Math.floor(rnd() * n)

// Grow a connected map from one island, then join a few more neighbours.
function grow({ n, min, max, extra }) {
  const cell = Array(n * n).fill(0), isles = [], want = min + pick(max - min + 1) // cell: 0 water, 1 island, 2 bridge
  const near = (r, c) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([y, x]) => r + y >= 0 && r + y < n && c + x >= 0 && c + x < n && cell[(r + y) * n + c + x] === 1)
  const add = (r, c) => { cell[r * n + c] = 1; isles.push([r, c, 0]) }
  add(pick(n), pick(n))
  const built = new Map()
  for (let tries = 0; isles.length < want && tries < 900; tries++) {
    const a = pick(isles.length), [r, c] = isles[a], [dr, dc] = [[1, 0], [-1, 0], [0, 1], [0, -1]][pick(4)]
    const d = 2 + pick(rnd() < 0.7 ? 3 : n - 2), y = r + dr * d, x = c + dc * d
    if (y < 0 || x < 0 || y >= n || x >= n || cell[y * n + x] || near(y, x)) continue
    let clear = true
    for (let k = 1; k < d; k++) if (cell[(r + dr * k) * n + c + dc * k]) clear = false
    if (!clear) continue
    for (let k = 1; k < d; k++) cell[(r + dr * k) * n + c + dc * k] = 2
    add(y, x)
    built.set(`${Math.min(r * n + c, y * n + x)},${Math.max(r * n + c, y * n + x)}`, 1 + pick(2))
  }
  if (isles.length < want) return null
  isles.sort((p, q) => p[0] - q[0] || p[1] - q[1])
  const g = net({ n, isles })
  const cellOf = (i) => isles[i][0] * n + isles[i][1]
  const marks = g.lanes.map((l) => built.get(`${cellOf(l.a)},${cellOf(l.b)}`) || 0)
  marks.forEach((v, e) => { if (!v && !g.crosses[e].some((f) => marks[f]) && rnd() < extra) marks[e] = 1 + pick(2) })
  isles.forEach((isle, i) => { isle[2] = g.around[i].reduce((s, e) => s + marks[e], 0) })
  // The map should reach all four sides.
  if (![0, 1].every((k) => [0, n - 1].every((side) => isles.some((i) => i[k] === side)))) return null
  return { n, isles }
}

const out = {}
for (const [mode, level] of Object.entries(LEVELS)) {
  const found = new Set(OLD[mode])
  let tries = 0
  while (found.size < COUNT) {
    tries++
    const p = grow(level)
    if (!p || net(p).lanes.length < p.isles.length + level.choices) continue
    const s = solve(p)
    if (!s || !level.fits(s.used) || countSolutions(p) !== 1) continue
    found.add(pack(p))
  }
  console.error(mode, tries, 'tries')
  out[mode] = [...found]
}
const text = `// Made by generate.mjs. Digits are islands, letters are runs of water (a = 1, b = 2...).\nexport const LEVELS = ${JSON.stringify(out).replace(/"(\w+)":/g, '$1: ').replace(/\],/g, '],\n').replace(/","/g, '", "')}`
writeFileSync(new URL('./levels.js', import.meta.url), `${text}\n`)
