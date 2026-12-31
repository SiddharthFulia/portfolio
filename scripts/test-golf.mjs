// Plays the mini golf of src/pages/arcade/golf/rules.js without a picture: a
// player who aims at the cup and often misses, and the three of
// human-player.mjs, who look for a way round what is in between.
//   node scripts/test-golf.mjs
import { BALL_R, DIFFICULTIES, FRICTION, HOLES, MAX_POWER, PAR, REST, called, newRound, parSoFar, rolls, shoot, step, toHole, windOf } from '../src/pages/arcade/golf/rules.js'
import { dice, fair, player } from './human-player.mjs'

let bad = 0
const check = (what, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${more ? ` (${more})` : ''}`) }
const { Easy, Medium, Hard } = DIFFICULTIES
const at = (i, cfg = Medium) => { const s = newRound(cfg, dice(7)); toHole(s, i); return s }
const roll = (s) => { const seen = []; let n = 0; do step(s, (what, ...more) => seen.push([what, ...more])); while (!s.holed && (s.ball.vx || s.ball.vy) && ++n < 4000); return seen }

// Rounds of a player who aims at the cup and often misses.
for (const [name, cfg] of Object.entries(DIFFICULTIES)) {
  let done = 0, outside = 0, wrong = 0
  const totals = []
  for (let g = 0; g < 60; g++) {
    const any = dice(11 + g * 733), s = newRound(cfg, any)
    for (let n = 0; n < 400000 && !s.over; n++) {
      if (!rolls(s) && !s.holed) { const a = Math.atan2(s.cup[1] - s.ball.y, s.cup[0] - s.ball.x) + (any() - 0.5) * (any() < 0.4 ? 6.3 : 0.5), p = 2 + any() * 20; shoot(s, Math.cos(a) * p, Math.sin(a) * p) }
      step(s, () => {})
      if (s.ball.x < 40 || s.ball.x > 600 || s.ball.y < 40 || s.ball.y > 380) outside++
    }
    if (s.over) done++
    if (s.card.reduce((a, b) => a + b, 0) !== s.total || s.card.length !== HOLES.length) wrong++
    totals.push(s.total)
  }
  check(`${name}: all rounds come to an end`, done === 60, `half of them below ${totals.sort((a, b) => a - b)[30]} strokes`)
  check(`${name}: no ball leaves the course`, !outside)
  check(`${name}: the card adds up`, !wrong)
}

/* ── Can it be won? ──────────────────────────────── */
// How near two lines come to each other, 0 when they cross.
const near = (x1, y1, x2, y2, x, y) => { const dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - x1 - t * dx, y - y1 - t * dy) }
const side = (x1, y1, x2, y2, x, y) => Math.sign((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1))
const cross = (a, b) => side(...a, b[0], b[1]) !== side(...a, b[2], b[3]) && side(...b, a[0], a[1]) !== side(...b, a[2], a[3])
const apart = (a, b) => (cross(a, b) ? 0 : Math.min(near(...b, a[0], a[1]), near(...b, a[2], a[3]), near(...a, b[0], b[1]), near(...a, b[2], b[3])))
const edges = ({ x, y, w, h }) => [[x, y, x + w, y], [x, y + h, x + w, y + h], [x, y, x, y + h], [x + w, y, x + w, y + h]]
const clear = (h, p, q, room) => !h.walls.some((w) => apart([...p, ...q], w) < room) && !h.water.some((o) => edges(o).some((w) => apart([...p, ...q], w) < room + 2)) && !(h.boulders ?? []).some((b) => near(...p, ...q, b.x, b.y) < b.r + room)
// The way one would draw with a finger, round what is in the way: from every
// spot of a hole the shortest one to the cup, worked out once.
const maps = new Map()
const mapOf = (i, cup) => {
  const key = `${i}:${cup}`, h = HOLES[i], spots = [cup], cost = [0], done = new Set()
  if (maps.has(key)) return maps.get(key)
  for (let x = 60; x <= 580; x += 20) for (let y = 60; y <= 360; y += 20) if (!h.walls.some((w) => near(...w, x, y) < 16) && !h.water.some((q) => x > q.x - 14 && x < q.x + q.w + 14 && y > q.y - 14 && y < q.y + q.h + 14) && !(h.boulders ?? []).some((b) => Math.hypot(x - b.x, y - b.y) < b.r + 14)) { spots.push([x, y]); cost.push(Infinity) }
  for (;;) {
    let k = -1
    for (let j = 0; j < spots.length; j++) if (!done.has(j) && cost[j] < (cost[k] ?? Infinity)) k = j
    if (k < 0) break
    done.add(k)
    for (let j = 0; j < spots.length; j++) { const c = cost[k] + 200 + Math.hypot(spots[j][0] - spots[k][0], spots[j][1] - spots[k][1]); if (c < cost[j] && clear(h, spots[k], spots[j], 11)) cost[j] = c }
  }
  const map = spots.map((p, j) => [p, cost[j]]).sort((p, q) => p[1] - q[1])
  maps.set(key, map)
  return map
}
const aimFor = (i, from, cup) => {
  if (clear(HOLES[i], from, cup, 9)) return cup
  for (const room of [11, 7.2, 4, 0]) {
    let best = null, least = Infinity
    for (const [p, c] of mapOf(i, HOLES[i].hole)) { if (c > least) break; const all = c + Math.hypot(p[0] - from[0], p[1] - from[1]); if (all < least && clear(HOLES[i], from, p, room)) { best = p; least = all } }
    if (best) return best
  }
  return cup
}
// It looks for a second before each stroke, is off by two or three degrees and by
// a tenth or two in how hard, and allows for sand and wind by eye.
function person(s, me) {
  const from = [s.ball.x, s.ball.y], [x, y] = aimFor(s.i, from, s.cup), last = x === s.cup[0] && y === s.cup[1], d = Math.hypot(x - from[0], y - from[1]), wind = windOf(s) ?? [0, 0]
  let hard = (d + (last ? 45 : 0)) * (1 - FRICTION) / FRICTION // a little past the cup, never short of it
  for (const q of HOLES[s.i].sand) { const t = near(...from, x, y, q.x, q.y); if (t < q.r) hard *= 1 + (2 * Math.sqrt(q.r * q.r - t * t) / d) * (1 - s.cfg.sandFriction) * 6 }
  return [Math.atan2(y - from[1] - wind[1] * d * 1.5, x - from[0] - wind[0] * d * 1.5) + me.off(0.04), Math.max(1.2, Math.min(21, hard * (1 + me.off(0.15))))]
}
fair(check, DIFFICULTIES, (cfg, seed, who) => {
  const s = newRound(cfg, dice(seed * 7919)), any = dice(seed + 3), me = who && player(any, who)
  let i = 0, still = 0
  for (; i < 60 * 1800 && !s.over; i++) {
    if (!rolls(s) && !s.holed && ++still > 60) { still = 0; const [a, p] = who ? person(s, me) : [any() * 6.3, 2 + any() * 20]; shoot(s, Math.cos(a) * p, Math.sin(a) * p) }
    step(s, () => {})
  }
  return { won: s.won, seconds: i / 60 }
})
for (const [strokes, wins] of [[PAR, true], [PAR + 1, false]]) {
  const s = newRound(Easy, dice(7)); toHole(s, HOLES.length - 1); Object.assign(s, { total: strokes, holed: true }); for (let n = 0; n < REST; n++) step(s, () => {})
  check(`a round in ${strokes} is ${wins ? 'a win' : 'none'}`, s.over && s.won === wins)
}

/* ── Strokes and holes ───────────────────────────── */
let s = at(0)
check('a stroke below 1 is none', shoot(s, 0.9, 0) === 0 && s.strokes === 0)
check('a pull has a longest', shoot(s, 90, 0) === MAX_POWER && s.strokes === 1)
check('no stroke while the ball rolls', shoot(s, 5, 0) === 0 && s.strokes === 1)
let seen = roll(s)
check('a full stroke jumps over the cup and comes back from the beam', seen.some(([w]) => w === 'fast') && seen.some(([w]) => w === 'wood'))
s = at(0); shoot(s, 8, 0); seen = roll(s)
check('a gentle one drops in', s.holed && seen.at(-1)[0] === 'cup' && s.total === 1 && called(1, 2) === 'Hole in one')
for (let n = 0; n < REST; n++) step(s, () => {})
check('the next hole follows', s.i === 1 && !s.holed && s.strokes === 0 && parSoFar(s) === -1)

for (const [name, cfg, more] of [['Easy', Easy, 0], ['Medium', Medium, 1], ['Hard', Hard, 2]]) {
  s = at(3, cfg); const from = { ...s.ball }
  shoot(s, 9, 0); seen = roll(s)
  check(`${name}: water costs ${more} and sends the ball back`, seen.some(([w, , , n]) => w === 'water' && n === more) && s.strokes === 1 + more && s.ball.x === from.x && s.ball.y === from.y)
}
const far = (cfg) => { const s = at(2, cfg); shoot(s, 10, 0); roll(s); return s.ball.x - HOLES[2].start[0] }
check('sand holds the ball, on Hard more', far(Easy) > far(Medium) && far(Medium) > far(Hard), [Easy, Medium, Hard].map((c) => Math.round(far(c))).join(', '))
const drift = (cfg) => { const s = at(4, cfg); shoot(s, 6, 0); roll(s); return Math.hypot(s.ball.x - HOLES[4].start[0], s.ball.y - HOLES[4].start[1]) }
check('wind pushes, on Easy there is none', new Set([Easy, Medium, Hard].map(drift)).size === 3)
s = at(7); const b = HOLES[7].boulders[0]
Object.assign(s.ball, { x: b.x - b.r - BALL_R - 40, y: b.y }); shoot(s, 9, 0); seen = roll(s)
check('stone throws the ball back', seen[0]?.[0] === 'stone' && s.ball.x < b.x)

console.log(bad ? `${bad} wrong` : 'all good')
process.exit(bad ? 1 : 0)
