// Rides every level of Line Rider (src/pages/arcade/line-rider) with the physics
// of the game: the noted solution has to reach the flag with all three stars and
// the pencil it is given, and the level must not solve itself. Then the demo of
// the free valley on every difficulty. A hundred rough drawings and a hundred of
// lines anywhere show how much of it is skill. No browser and no build.
//
//   node scripts/test-line-rider.mjs           a line for each level
//   node scripts/test-line-rider.mjs 14        only that one, with his way
import { LEVELS, PARTS } from '../src/pages/arcade/line-rider/levels.js'
import { H, W, rideOut, solve } from '../src/pages/arcade/line-rider/ride.js'
import { inkOf } from '../src/pages/arcade/line-rider/strokes.js'
import { CUSTOM_SCHEMA, DIFFICULTIES, demo, rideValley } from '../src/pages/arcade/line-rider/valley.js'
import { whatHappened } from '../src/pages/arcade/line-rider/words.js'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more && ` (${more})`}`) }

// A hand is never exact: the drawing moves and bends by a few units.
let seed = 11
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647
const shaky = (by) => (raw) => {
  const wave = Array.from({ length: 4 }, () => [rnd() * 6.28, 0.01 + rnd() * 0.03, (rnd() - 0.5) * by]), move = [(rnd() - 0.5) * by, (rnd() - 0.5) * by]
  let along = 0
  return raw.map((p, i) => {
    if (i) along += Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1])
    return [0, 1].map((n) => p[n] + move[n] + wave[n * 2][2] * Math.sin(wave[n * 2][0] + along * wave[n * 2][1]) + wave[n * 2 + 1][2] * Math.sin(wave[n * 2 + 1][0] + along * wave[n * 2 + 1][1]))
  })
}
// Nor does it hold still: every point trembles by itself.
const trembling = (by) => (raw) => raw.map(([x, y]) => [x + (rnd() - 0.5) * by, y + (rnd() - 0.5) * by])

// Two or three lines anywhere, the first one under the rider.
const anywhere = (level) => {
  const spot = () => [rnd() * W, rnd() * H], show = [['snow', [[level.start[0] - 10 + rnd() * 20, level.start[1] + rnd() * 30], spot()]]]
  for (let n = 1 + rnd() * 2; n > 1; n--) show.push(['snow', [spot(), spot()]])
  return solve({ ...level, show })
}

const only = Number(process.argv[2]) || 0
ok('24 levels in four parts', LEVELS.length === 24 && PARTS.length === 4)
LEVELS.forEach((level, i) => {
  if (only && only !== i + 1) return
  const strokes = solve(level), ride = rideOut(level, strokes), again = rideOut(level, solve(level))
  const wrong = []
  if (ride.state !== 'done') wrong.push(`he does not arrive: ${whatHappened({ ...ride, from: null }, level)}`)
  if (ride.stars !== 3 || level.stars.length !== 3) wrong.push(`${ride.stars} of 3 stars`)
  for (const kind of ['snow', 'fast', 'bounce', 'slow']) {
    const most = kind === 'snow' ? level.ink ?? Infinity : level.lines?.[kind] ?? 0
    if (inkOf(strokes, kind) > most + 0.5) wrong.push(`too much ${kind}`)
  }
  if (again.x !== ride.x || again.y !== ride.y || again.seconds !== ride.seconds) wrong.push('the second ride is another one')
  if (strokes.some((s) => s.pts.some(([x, y]) => (level.warm || []).some(([l, t, w, h]) => x > l + 1 && x < l + w - 1 && y > t + 1 && y < t + h - 1)))) wrong.push('a line in the warm air')
  if (ride.way.some(([x, y]) => x < 0 || x > W || y < 0 || y > H)) wrong.push('he leaves the picture')
  if (rideOut(level, []).state === 'done') wrong.push('it solves itself')
  // from the third level on the straight way is not the answer, and special lines are needed where there are any
  const straight = { ...level, show: [['snow', [level.start, level.flag]]] }, direct = rideOut(level, solve(straight))
  if (i > 1 && direct.state === 'done' && direct.stars === 3) wrong.push('a straight line is enough')
  if (level.lines && rideOut(level, solve({ ...level, show: level.show.filter(([k]) => k === 'snow') })).state === 'done') wrong.push('it goes without the special line')
  const count = (draw) => { let n = 0; for (let k = 0; k < 100; k++) if (rideOut(level, draw()).state === 'done') n++; return n }, of100 = (hand) => count(() => solve(level, hand))
  const arrived = of100(shaky(9)), trembled = of100(trembling(3))
  if (arrived < (i < 6 ? 90 : 40) || trembled < (i < 6 ? 95 : 70)) wrong.push('too fussy about the line')
  // Up to nine units beside where it should be, and as much of a wave in it.
  const was = seed, rough = of100(shaky(18)), luck = count(() => anywhere(level))
  seed = was
  if (rough < (i < 6 ? 80 : 30)) wrong.push('somebody who draws roughly does not get there')
  if (luck > 25 || luck >= rough) wrong.push('any line will do')
  ok(`${i + 1} ${level.name}`, !wrong.length, [...wrong, `${(ride.way.length / 60).toFixed(1)} s, of 100 a shaky hand arrives ${arrived} times, a trembling one ${trembled}, a rough one ${rough}, any lines ${luck}`].join(', '))
  if (only) console.log(ride.way.filter((_, n) => n % 10 === 0).map((p) => p.map(Math.round).join(',')).join('  '))
})

if (!only) {
  const track = demo(), end = Math.max(...track.flatMap((s) => s.pts.map((p) => p[0])))
  const custom = (at) => Object.fromEntries(Object.entries(CUSTOM_SCHEMA).map(([k, v]) => [k, v[at]]))
  for (const [name, how] of [...Object.entries(DIFFICULTIES), ['Custom', custom('default')], ['Custom, all least', custom('min')], ['Custom, all most', custom('max')]]) {
    const go = () => { const r = rideValley(track, how); let top = 0; while (r.state === 'ride') { r.step(); top = Math.max(top, Math.sqrt(r.vx ** 2 + r.vy ** 2)) } return { ...r, top } }
    const a = go(), b = go()
    ok(`demo of the valley, ${name}`, a.state === 'done' && a.x === b.x && a.ticks === b.ticks && end - a.x < 80, `${a.why ?? 'arrives'} at ${Math.round(a.x - 120)} of ${Math.round(end - 120)}, ${(a.ticks / 60).toFixed(1)} s, top speed ${Math.round(a.top)}`)
  }
}
console.log(failed ? `\n${failed} failed` : '\nAll good')
process.exit(failed ? 1 : 0)
