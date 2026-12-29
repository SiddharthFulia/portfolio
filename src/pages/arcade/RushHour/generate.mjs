// Makes levels.js (the hard ones take a good while). Not part of the page. From the project root:
//   npx esbuild src/pages/arcade/RushHour/generate.mjs --bundle --platform=node --outfile=/tmp/g.cjs
//   node /tmp/g.cjs > src/pages/arcade/RushHour/levels.js
//
// Fill a car park at random, walk through every position it can reach, and keep
// the one that is farthest from any way out. Then take away every car whose
// removal does not make the way out shorter, so each one left matters.
import { EXIT, N, pack, park, room, solve, start } from './engine'

const WANT = { Easy: [6, 12], Medium: [13, 22], Hard: [23, 99] }
const COUNT = Number(process.argv[3]) || 60
let seed = Number(process.argv[2]) || 20261229
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const pick = (n) => Math.floor(rnd() * n)

function fill(count) {
  const cars = [[1, 2, 2, pick(4)]]
  for (let tries = 0; cars.length < count && tries < 300; tries++) {
    const across = pick(2), len = rnd() < 0.7 ? 2 : 3, line = pick(N), at = pick(N - len + 1)
    if (across && line === 2) continue // a second car in the red one's row blocks it for good
    const on = park(cars, start({ cars })), c = [across, len, line, at]
    let free = true
    for (let k = 0; k < len; k++) if (on[across ? line * N + at + k : (at + k) * N + line] >= 0) free = false
    if (free) cars.push(c)
  }
  return cars
}

// Every position reachable from here, then the distance of each to a way out.
function farthest(cars) {
  const from = start({ cars }), id = new Map(), all = [from], links = []
  const key = (s) => s.reduce((k, p) => k * 5 + p, 0)
  id.set(key(from), 0)
  for (let q = 0; q < all.length; q++) {
    if (all.length > 40000) return null
    const spots = all[q], on = park(cars, spots), out = []
    for (let i = 0; i < cars.length; i++) {
      const [low, high] = room(cars, spots, i, on)
      for (let to = low; to <= high; to++) if (to !== spots[i]) {
        const next = spots.slice(); next[i] = to
        const k = key(next)
        if (!id.has(k)) { id.set(k, all.length); all.push(next) }
        out.push(id.get(k))
      }
    }
    links.push(out)
  }
  const far = new Int16Array(all.length).fill(-1), queue = []
  all.forEach((s, i) => { if (s[0] === EXIT) { far[i] = 0; queue.push(i) } })
  for (let q = 0; q < queue.length; q++) for (const j of links[queue[q]]) if (far[j] < 0) { far[j] = far[queue[q]] + 1; queue.push(j) }
  if (!queue.length) return null
  const last = queue[queue.length - 1]
  return { cars: cars.map((c, i) => [c[0], c[1], c[2], all[last][i]]), moves: far[last] }
}

const moves = (cars) => solve(cars, start({ cars }))?.length ?? -1

function trim(cars) {
  let best = moves(cars)
  for (let again = true; again;) {
    again = false
    for (let i = cars.length - 1; i > 0; i--) {
      const fewer = cars.filter((_, j) => j !== i)
      if (moves(fewer) >= best) { cars = fewer; again = true; break }
    }
  }
  return { cars, moves: best }
}

const found = { Easy: new Map(), Medium: new Map(), Hard: new Map() }
const spread = {} // no more than a third of a level's boards with the same count
while (Object.values(found).some((m) => m.size < COUNT)) {
  const open = Object.keys(WANT).filter((m) => found[m].size < COUNT)
  let made = farthest(fill(open[0] === 'Hard' ? 10 + pick(4) : 6 + pick(8)))
  if (!made || made.moves < WANT[open[0]][0]) continue
  for (let i = 0; i < 3; i++) {
    const less = trim(made.cars), more = farthest(less.cars)
    made = less
    if (!more || more.moves <= less.moves) break
    made = more
  }
  made = trim(made.cars)
  const mode = Object.keys(WANT).find((m) => made.moves >= WANT[m][0] && made.moves <= WANT[m][1])
  if (!mode || found[mode].size >= COUNT) continue
  const n = made.moves
  if ((spread[n] || 0) >= COUNT / (mode === 'Easy' ? 6 : 8)) { if (mode !== 'Hard' || n < 27) continue }
  const text = pack([made.cars[0], ...made.cars.slice(1).sort((a, b) => a[2] - b[2] || a[3] - b[3])], n)
  if (found[mode].has(text)) continue
  spread[n] = (spread[n] || 0) + 1
  found[mode].set(text, n)
  if (found[mode].size % 10 === 0) console.error(mode, found[mode].size, n)
}
const lines = Object.entries(found).map(([m, list]) => `  ${m}: ${JSON.stringify([...list].sort((a, b) => a[1] - b[1]).map((x) => x[0]))},`)
console.log(`// Made by generate.mjs: the fewest moves, then a letter for each car (see pack).\nexport const LEVELS = {\n${lines.join('\n')}\n}`)
