// Every board that Slitherlink, Masyu, Nurikabe, Hitori, Kakuro and Bridges can
// deal: it has one solution, the hint alone leads to it from an empty board, and
// from a half-finished one with mistakes the hint names those and then goes on
// to the end. Easy boards must need no "what if". No browser and no build.
//
//   node scripts/test-pencil-puzzles.mjs              all six, a few minutes
//   node scripts/test-pencil-puzzles.mjs Hitori       only that one
import { grid, CROSS, LINE, trace } from '../src/components/arcade/puzzle/loop/grid.js'
import { advise as adviseLoop } from '../src/components/arcade/puzzle/loop/hints.js'
import { canMeet, solve as solveLoop } from '../src/components/arcade/puzzle/loop/solver.js'
import { advise as adviseShade, KEPT, parts, SHADED, solveByLogic } from '../src/components/arcade/puzzle/shade/shading.js'
import * as slitherlink from '../src/pages/arcade/Slitherlink/engine.js'
import * as masyu from '../src/pages/arcade/Masyu/engine.js'
import * as nurikabe from '../src/pages/arcade/Nurikabe/engine.js'
import * as hitori from '../src/pages/arcade/Hitori/engine.js'
import * as kakuro from '../src/pages/arcade/Kakuro/engine.js'
import { BANK } from '../src/pages/arcade/Kakuro/bank.js'
import { advise as adviseSum, work } from '../src/pages/arcade/Kakuro/logic.js'
import { deal as dealBridges } from '../src/pages/arcade/BridgesHashi/deal.js'
import * as bridges from '../src/pages/arcade/BridgesHashi/engine.js'
import { LEVELS as MAPS } from '../src/pages/arcade/BridgesHashi/levels.js'
import { advise as adviseBridge, solve as solveBridges } from '../src/pages/arcade/BridgesHashi/solver.js'

let seed = 7
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647
const any = (list) => list[Math.floor(rnd() * list.length)]

// Nothing has been seen yet, so the first number asked for picks the board, the
// second how it is turned, and the rest are left to chance.
globalThis.localStorage = { getItem: () => '[]', setItem() {} }
const choose = (id, count, way) => { const first = [(id + 0.5) / count, (way + 0.5) / 8]; return () => first.shift() ?? rnd() }

// How many ways there are to fill a board, up to two. It knows nothing of the
// solver: it tries values and drops those that break a rule at once.
function countWays(board, values, breaks, right) {
  const s = board.slice()
  let open = []
  for (let news = true; news;) {
    news = false
    open = []
    for (let i = 0; i < s.length; i++) if (!s[i]) {
      const left = values.filter((v) => { s[i] = v; return !breaks(s, i) })
      s[i] = left.length === 1 ? left[0] : 0
      if (!left.length) return 0
      if (s[i]) news = true
      else open.push({ i, left })
    }
  }
  if (!open.length) return right(s) ? 1 : 0
  const { i, left } = open.reduce((a, b) => (b.left.length < a.left.length ? b : a))
  let found = 0
  for (const v of left) if (found < 2) { s[i] = v; found += countWays(s, values, breaks, right) }
  return Math.min(found, 2)
}

// What a game brings: its boards, what is right in them (`answer`, a mark for
// each place), what a wrong mark looks like, one press on Hint, whether the
// simple steps are enough, and the rules for the search above.
const loop = (E) => ({
  size: E.size, turns: () => 8, deal: (mode, id, way) => E.deal(mode, choose(id, E.size(mode), way)), start: E.start, solved: E.solved,
  half: (p, share) => p.answer.map((x) => (rnd() < share ? (x ? LINE : CROSS) : 0)),
  spoil: (p, m) => { const e = any([...m.keys()]); m[e] = p.answer[e] ? CROSS : LINE; return e },
  hint: (p, m) => adviseLoop(E, p, m),
  simple: (p) => solveLoop(E.model(p), 0).done,
  ways: (p) => {
    const g = E.board(p.n), { rules } = E.model(p)
    return countWays(E.start(p), [LINE, CROSS], (s, e) => rules.some((r) => r.edges.includes(e) && !canMeet(r, s)) || (s[e] === LINE && trace(g, s).rings.length > 0 && !E.solved(p, s)), (s) => E.solved(p, s))
  },
})
const shade = (E, breaks) => ({
  size: E.size, turns: () => 8, deal: (mode, id, way) => E.deal(mode, choose(id, E.size(mode), way)), start: E.start, solved: E.solved,
  half: (p, share) => E.start(p).map((v, i) => v || (rnd() < share ? p.answer[i] : 0)),
  spoil: (p, m) => { const i = any([...m.keys()].filter((k) => !E.start(p)[k])); m[i] = 3 - p.answer[i]; return i },
  hint: (p, m) => adviseShade(E, p, m),
  simple: (p) => solveByLogic(E.deduce, p, E.start(p), 0).done,
  ways: (p) => countWays(E.start(p), [SHADED, KEPT], breaks(p), (s) => E.solved(p, s)),
})
const smallest = (used, k) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !used.includes(d)).slice(0, k).reduce((a, d) => a + d, 0)
const largest = (used, k) => [9, 8, 7, 6, 5, 4, 3, 2, 1].filter((d) => !used.includes(d)).slice(0, k).reduce((a, d) => a + d, 0)

const GAMES = {
  Slitherlink: loop(slitherlink),
  Masyu: loop(masyu),
  Nurikabe: shade(nurikabe, ({ n, clues }) => (s, i) => {
    const sea = (r, c) => s[r * n + c] === SHADED, r = Math.floor(i / n), c = i % n
    for (const y of [r - 1, r]) for (const x of [c - 1, c]) if (y >= 0 && x >= 0 && y < n - 1 && x < n - 1 && sea(y, x) && sea(y, x + 1) && sea(y + 1, x) && sea(y + 1, x + 1)) return true
    const number = (cells) => cells.filter((k) => clues[k])
    return parts(n, (k) => s[k] === KEPT).some((land) => number(land).length > 1 || (number(land).length && land.length > clues[number(land)[0]]))
      || parts(n, (k) => s[k] !== SHADED).some((room) => number(room).reduce((a, k) => a + clues[k], 0) > room.length || (!number(room).length && room.some((k) => s[k] === KEPT)))
      || parts(n, (k) => s[k] !== KEPT).filter((water) => water.some((k) => s[k] === SHADED)).length > 1
  }),
  Hitori: shade(hitori, ({ n, nums }) => (s, i) => {
    const r = Math.floor(i / n), c = i % n
    if (s[i] === KEPT) return s.some((v, k) => v === KEPT && k !== i && nums[k] === nums[i] && (k % n === c || Math.floor(k / n) === r))
    return s.some((v, k) => v === SHADED && Math.abs(k % n - c) + Math.abs(Math.floor(k / n) - r) === 1) || parts(n, (k) => s[k] !== SHADED).length > 1
  }),
  Kakuro: {
    size: (mode) => BANK[mode].length, turns: (mode) => (kakuro.LEVELS[mode].cols === kakuro.LEVELS[mode].rows ? 16 : 8), deal: (mode, id, way) => kakuro.vary(BANK[mode][id], kakuro.LEVELS[mode], way), start: kakuro.start, solved: kakuro.solved,
    half: (p, share) => ({ ...kakuro.start(p), d: p.sol.map((x) => (rnd() < share ? x : 0)) }),
    spoil: (p, d) => { const i = any(kakuro.layout(p).white); d[i] = any([1, 2, 3, 4, 5, 6, 7, 8, 9].filter((x) => x !== p.sol[i])); return i },
    hint: (p, m) => { const h = adviseSum(p, m, false); return h?.wrong ? { ...h, wrong: [h.i] } : h },
    simple: (p) => work(p, 1).left === 0,
    ways: (p) => {
      const { white, runsAt } = kakuro.layout(p), at = new Map(white.map((i, k) => [i, k]))
      return countWays(white.map(() => 0), [1, 2, 3, 4, 5, 6, 7, 8, 9], (s, k) => runsAt[white[k]].some(({ cells, sum }) => {
        const used = cells.map((i) => s[at.get(i)]).filter(Boolean), rest = sum - used.reduce((a, d) => a + d, 0), free = cells.length - used.length
        return new Set(used).size < used.length || rest < smallest(used, free) || rest > largest(used, free)
      }), (s) => kakuro.solved(p, { d: p.sol.map((_, i) => s[at.get(i)] ?? 0) }))
    },
  },
  Bridges: {
    size: (mode) => MAPS[mode].length, turns: () => 8, deal: (mode, id, way) => dealBridges(mode, choose(id, MAPS[mode].length, way)), start: bridges.start, solved: bridges.solved,
    half: (p, share) => p.answer.map((x) => (rnd() < share ? Math.ceil(rnd() * x) : 0)),
    spoil: (p, m) => { const g = bridges.net(p), e = any([...m.keys()].filter((k) => p.answer[k] < 2 && !bridges.blocked(g, m, k))); m[e] = p.answer[e] + 1; return e },
    hint: adviseBridge,
    simple: (p) => !!solveBridges(p, 1),
    ways: (p) => { // here 1 is no bridge, 2 is one and 3 is two
      const g = bridges.net(p)
      return countWays(g.lanes.map(() => 0), [1, 2, 3], (s, e) => (s[e] > 1 && g.crosses[e].some((f) => s[f] > 1))
        || [g.lanes[e].a, g.lanes[e].b].some((i) => { const has = g.around[i].reduce((a, f) => a + Math.max(0, s[f] - 1), 0), can = g.around[i].reduce((a, f) => a + (s[f] ? s[f] - 1 : 2), 0); return has > g.need[i] || can < g.need[i] })
        || new Set(bridges.groups(g, (f) => s[f] !== 1)).size > 1, (s) => bridges.solved(p, s.map((v) => v - 1)))
    },
  },
}

// Presses Hint until the board is solved. Marks it calls wrong are cleared the
// way the game does it: at once, or by the second press.
function follow(game, p, marks) {
  const named = []
  for (let presses = 0; presses < 500; presses++) {
    if (game.solved(p, marks)) return { named, presses }
    let step = game.hint(p, marks)
    if (step?.wrong) {
      named.push(...step.wrong)
      if (step.next && step.next !== marks) { marks = step.next; continue }
      step = game.hint(p, marks, step.wrong)
      if (step.wrong) step = { next: marks.map((m, i) => (step.wrong.includes(i) ? 0 : m)) }
    }
    if (!step?.next || /undefined|NaN/.test(step.text ?? step.why ?? '')) return { stuck: true }
    marks = step.next
  }
  return { stuck: true }
}

const only = process.argv[2]?.toLowerCase(), table = []
let failed = 0
for (const [name, game] of Object.entries(GAMES)) for (const mode of ['Easy', 'Medium', 'Hard']) {
  if (only && !name.toLowerCase().startsWith(only)) continue
  const count = game.size(mode), turns = game.turns(mode), seen = new Set(), t = Date.now()
  let one = 0, empty = 0, named = 0, simple = 0, most = 0
  for (let id = 0; id < count; id++) for (let way = 0; way < turns; way++) {
    const p = game.deal(mode, id, way)
    seen.add(JSON.stringify(p.clues ?? p.nums ?? p.isles ?? p.sol))
    if (way === 0) one += game.ways(p) === 1 // turning a board changes nothing here
    if (game.simple(p)) simple++
    const all = follow(game, p, game.start(p))
    if (!all.stuck && !all.named.length) empty++
    most = Math.max(most, all.presses ?? 0)
    const half = game.half(p, rnd() * 0.9), marks = half.d ?? half, wrong = new Set(Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => game.spoil(p, marks)))
    const rest = follow(game, p, half)
    if (!rest.stuck && rest.named.length === wrong.size && rest.named.every((i) => wrong.has(i))) named++
  }
  const dealt = count * turns, right = one === count && empty === dealt && named === dealt && dealt >= 500 && (mode !== 'Easy' || simple === dealt)
  if (!right) failed++
  table.push({ game: name, size: mode, 'boards made': count, 'boards dealt': dealt, 'all different': seen.size, 'one solution': one, 'hint alone': empty, 'mistakes named': named, 'simple steps only': simple, 'most hints': most, ok: right })
  console.log(`${right ? 'ok  ' : 'FAIL'} ${name} ${mode} ${Math.round((Date.now() - t) / 1000)} s`)
}
console.table(table)
process.exit(failed ? 1 : 0)
