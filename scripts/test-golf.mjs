// Plays the mini golf of src/pages/arcade/golf/rules.js without a picture.
//   node scripts/test-golf.mjs
import { BALL_R, DIFFICULTIES, HOLES, MAX_POWER, REST, called, newRound, parSoFar, rolls, shoot, step, toHole } from '../src/pages/arcade/golf/rules.js'

let bad = 0
const check = (what, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${more ? ` (${more})` : ''}`) }
const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647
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
