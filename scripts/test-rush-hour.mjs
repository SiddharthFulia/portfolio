// Rush Hour without the page: node scripts/test-rush-hour.mjs [positions]
// All 180 levels are solved with the hints alone, from the start and from `positions`
// places reached by random moves in each of them (1 if not said).
import assert from 'node:assert/strict'

const saved = new Map()
globalThis.localStorage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, String(v)), removeItem: (k) => saved.delete(k) }
const at = '../src/pages/arcade/RushHour/'
const { EXIT, N, helps, mirror, pack, park, room, solve, solved, start, unpack } = await import(`${at}engine.js`)
const { LEVELS } = await import(`${at}levels.js`)
const { ask, deal, levelOf, looksOf, nameOf, paint } = await import(`${at}deal.js`)
const { markDone, nextLevel, readDone } = await import(`${at}done.js`)

let bad = 0
const ok = (what, right, more = '') => { if (!right) bad++; console.log(right ? 'ok  ' : 'BAD ', what, more) }
const RANGE = { Easy: [6, 12], Medium: [13, 22], Hard: [23, 99] }
const every = Object.entries(LEVELS).flatMap(([mode, list]) => list.map((text, i) => ({ mode, i, text, ...unpack(text) })))
const fits = (cars, spots) => { const on = new Set(); return cars.every(([across, len, line], i) => Array.from({ length: len }, (_, k) => (across ? line * N + spots[i] + k : (spots[i] + k) * N + line)).every((c) => spots[i] >= 0 && spots[i] + len <= N && !on.has(c) && on.add(c))) }
let seed = 5
const any = () => (seed = (seed * 48271) % 2147483647) / 2147483647

ok('60 levels in each difficulty, none twice', Object.values(LEVELS).every((l) => l.length === 60) && new Set(every.map((l) => l.text)).size === 180)
ok('every board fits: nothing overlaps, nothing outside', every.every((l) => fits(l.cars, l.cars.map((c) => c[3]))))
ok('the red car lies across in the third row and is not out yet', every.every((l) => l.cars[0][0] === 1 && l.cars[0][1] === 2 && l.cars[0][2] === 2 && l.cars[0][3] < EXIT))
ok('packed again a board is the same text', every.every((l) => pack(l.cars, l.fewest) === l.text))
ok('the levels of a difficulty rise', Object.keys(LEVELS).every((m) => every.filter((l) => l.mode === m).every((l, i, a) => !i || a[i - 1].fewest <= l.fewest)))
ok('each lies in the range the rules name', every.every((l) => l.fewest >= RANGE[l.mode][0] && l.fewest <= RANGE[l.mode][1]))

const paths = every.map((l) => solve(l.cars, start(l)))
ok('the fewest moves are what the search finds, for all 180', every.every((l, i) => paths[i]?.length === l.fewest))
ok('and the same for the mirrored board', every.filter((_, i) => i % 4 === 0).every((l) => { const cars = mirror(l.cars); return solve(cars, cars.map((c) => c[3])).length === l.fewest }))
ok('every step of a way out is a legal slide, and it ends outside', every.every((l, i) => { const now = start(l); return paths[i].every(({ car, to }) => { const [low, high] = room(l.cars, now, car), fair = to !== now[car] && to >= low && to <= high; now[car] = to; return fair && fits(l.cars, now) }) && solved(l, now) }))

// As the page asks: a hint, the move, the next hint. Every other board is the mirrored one.
const follow = (cars, now) => { let n = 0; while (!solved({ cars }, now) && n < 99) { const path = solve(cars, now); if (!path) return null; const { car, to } = path[0]; helps(cars, now, path); now[car] = to; n++ } return n }
const turned = (l, i) => (i % 2 ? mirror(l.cars) : l.cars), many = Number(process.argv[2] ?? 1), t0 = Date.now()
const alone = every.map((l, i) => { const cars = turned(l, i); return follow(cars, cars.map((c) => c[3])) })
ok('the hints alone solve all 180 from the start, in the fewest moves', every.every((l, i) => alone[i] === l.fewest))
let count = 0, worst = 0
const lost = every.filter((l, i) => {
  for (let k = 0; k < many; k++) {
    const cars = turned(l, i), now = cars.map((c) => c[3])
    for (let n = 0; n < 60; n++) { const car = Math.floor(any() * cars.length), [low, high] = room(cars, now, car), to = low + Math.floor(any() * (high - low + 1)); if (car || to !== EXIT) now[car] = to }
    const n = follow(cars, now); count++; worst = Math.max(worst, n ?? 0)
    if (n === null || n > 98) return true
  }
  return false
})
ok(`and from ${count} positions after 60 random moves, no board can be lost`, !lost.length, `the longest way ${worst} moves, ${Math.round((Date.now() - t0) / 1000)} s`)

ok('room() is what trying square by square gives', every.every((l) => { const now = start(l); for (let n = 0; n < 12; n++) { const i = Math.floor(any() * l.cars.length), [low, high] = room(l.cars, now, i); for (let to = 0; to + l.cars[i][1] <= N; to++) { let free = true; for (let p = Math.min(to, now[i]); p <= Math.max(to, now[i]); p++) free &&= fits(l.cars, now.map((v, j) => (j === i ? p : v))); if (free !== (to >= low && to <= high)) return false } now[i] = low + Math.floor(any() * (high - low + 1)) } return fits(l.cars, now) && park(l.cars, now).filter((v) => v >= 0).length === l.cars.reduce((n, c) => n + c[1], 0) }))

ok('every board knows its level, mirrored too', every.every((l) => levelOf(l.mode, l) === l.i && levelOf(l.mode, { cars: mirror(l.cars), fewest: l.fewest }) === l.i))
ok('a board that is none of them says so', levelOf('Easy', { cars: [[1, 2, 2, 0]], fewest: 1 }) === -1)
ok('the map gets the board it asks for', [0, 17, 59].every((i) => { ask(i); return levelOf('Hard', deal('Hard')) === i }))
ok('asking counts once', (() => { ask(3); deal('Medium'); return JSON.parse(localStorage.getItem('codex.rush-hour.seen.Medium') ?? '[]').length === 0 && deal('Medium') && JSON.parse(localStorage.getItem('codex.rush-hour.seen.Medium')).length === 1 })())
const sixty = Array.from({ length: 60 }, () => levelOf('Easy', deal('Easy')))
ok('60 new boards are 60 different ones', new Set(sixty).size === 60)

const boards = every.flatMap((l) => [0, 5, 13].map((shade) => ({ cars: l.cars, shade })))
ok('no two vehicles on a board have the same name', boards.every((p) => new Set(p.cars.map((_, i) => nameOf(p, i).split(' ')[0])).size === p.cars.length))
ok('each has a build, a colour and a way it points', boards.every((p) => looksOf(p).every((k, i) => k.kind && /^#[0-9a-f]{6}$/.test(k.colour) && k.long === p.cars[i][1] && (Math.abs(Math.sin(k.turn)) < 0.5) === Boolean(p.cars[i][0]) && (!i || k.colour === paint(p, i)[1]))))
ok('a saved board without its colour number still has colours', every[0].cars.every((_, i) => paint({ cars: every[0].cars }, i)))
ok('only the red car is red and points to the way out', boards.every((p) => looksOf(p).every((k, i) => (k.kind === 'red') === !i) && looksOf(p)[0].turn === 0))

let done = markDone(readDone(), 'Easy', 4, 9)
done = markDone(done, 'Easy', 4, 12); ok('a solved level keeps the fewest moves', done.Easy[4] === 9 && markDone(done, 'Easy', 4, 8).Easy[4] === 8)
ok('it is written down', readDone().Easy[4] === 8 && saved.has('codex.rush-hour.done'))
ok('a board without a level is not marked', markDone(done, 'Easy', -1, 3) === done)
ok('next is the first one still to do, once round', nextLevel({ 5: 7, 6: 8 }, 4, 60) === 7 && nextLevel({ 59: 7 }, 58, 60) === 0 && nextLevel(undefined, 0, 60) === 1)
ok('with all done it is simply the next', nextLevel(Object.fromEntries(Array.from({ length: 60 }, (_, i) => [i, 9])), 59, 60) === 0)
saved.set('codex.rush-hour.done', 'broken'); assert.deepEqual(readDone(), {}); ok('a broken save is no save', true)
assert.throws(() => solved({ cars: [[1, 2, 2, 0]] }, [])); ok('marks that do not fit are refused, as before', true)

console.log(bad ? `${bad} BAD` : 'all good'); process.exit(bad ? 1 : 0)
