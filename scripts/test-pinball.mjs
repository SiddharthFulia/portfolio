// Plays pinball (src/pages/arcade/pinball/rules.js) with an ordinary player:
// both flippers, about every second time in the right moment. Then with people,
// who see the ball a quarter of a second late: on Easy nearly all of them light
// the dial, on Medium about half, on Hard some. And launches with presses of every
// length: at least half of them score. No browser.
//
//   node scripts/test-pinball.mjs
import { DIFFICULTIES, H, LOOP, MAX_PLUNGE, MULTI, NUDGE_STEPS, REST, TILT_STEPS, W, aimOf, newGame, nudge, pullOf, step, towards } from '../src/pages/arcade/pinball/rules.js'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more && ` (${more})`}`) }
const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647
const still = { left: false, right: false, pull: false }, none = () => {}

function player(seed) {
  const any = dice(seed)
  let hold = 0, left = 0, right = 0
  return (s) => {
    if (s.waiting) { if (hold-- <= -3) hold = 35 + any() * 40; return { ...still, pull: hold > 0 } }
    for (const b of s.balls) if (b.vy > 1 && b.y > 590 && b.y < 650 && any() < 0.5) { if (b.x < 215 && b.x > 128) left = 8; if (b.x > 205 && b.x < 292) right = 8 }
    return { left: left-- > 0, right: right-- > 0, pull: false }
  }
}
function play(cfg, seed) {
  const s = newGame(cfg, dice(seed)), hands = player(seed + 3)
  let n = 0, out = 0, caught = 0
  while (!s.over && n++ < 60 * 60 * 20) {
    step(s, hands(s), (what) => { if (what === 'loop') caught++ })
    if (s.loop >= LOOP) nudge(s, none) // as the note on the table says
    if (s.balls.some((b) => b.y < 600 && (b.x < 8 || b.x > W - 8 || b.y < 3))) out++
  }
  return { s, n, out, caught }
}

for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  const games = Array.from({ length: 80 }, (_, i) => play(cfg, 17 + i * 977)), scores = games.map((g) => g.s.score).sort((a, b) => a - b)
  ok(`${mode}: every game comes to an end`, games.every((g) => g.s.over), `${games.reduce((n, g) => n + g.caught, 0)} times caught between the slingshots, freed by a push`)
  ok(`${mode}: no ball leaves the table through a rail`, games.every((g) => !g.out), `${games.reduce((n, g) => n + g.out, 0)} steps outside`)
  ok(`${mode}: scores`, scores[40] > 0, `half of all games above ${scores[40]}, best ${scores.at(-1)}`)
}

const { Medium } = DIFFICULTIES
{
  const s = newGame(Medium, () => 0.5)
  for (let i = 0; i < 60; i++) step(s, { ...still, pull: true }, none)
  ok('the plunger has a longest pull', s.pull === MAX_PLUNGE && s.balls[0].y > REST.y)
  step(s, still, none)
  let top = H
  for (let i = 0; i < 120; i++) { step(s, still, none); top = Math.min(top, ...s.balls.map((b) => b.y)) }
  ok('a full pull clears the arch', !s.waiting && top < 60, `highest at ${Math.round(top)}`)
  const highest = [1, 50, 100, 200, 299, 300, 350, 450, 600, 750, 3000].map((ms) => {
    const g = newGame(Medium, () => 0.5); let up = H
    g.pull = pullOf(ms); for (let i = 0; i < 120; i++) { step(g, still, none); up = Math.min(up, ...g.balls.map((b) => b.y)) }
    return Math.round(up)
  })
  ok('a click and every longer pull bring the ball onto the table', Math.max(...highest) < 240, highest.join(' '))
  ok('a click goes up to the bumpers, a longer pull is a stronger one', highest[0] < 60 && highest[4] < 60 && pullOf(300) < pullOf(450) && pullOf(450) < pullOf(700) && pullOf(3000) === MAX_PLUNGE)
  const pulled = (ms) => { const g = newGame(Medium, () => 0.5); for (let i = 0; i < Math.round(ms * 0.06); i++) step(g, { ...still, pull: true }, none); return g.pull }
  ok('the plunger is drawn where the event says', [300, 400, 550, 650, 750].every((ms) => Math.abs(pulled(ms) - pullOf(ms)) < 0.01))
  ok('its lamps are dark during a click and all lit at the longest pull', aimOf(pulled(280)) === 0 && aimOf(pulled(400)) > 0.1 && aimOf(pulled(400)) < aimOf(pulled(600)) && Math.abs(aimOf(pulled(750)) - 1) < 0.001)

  // Nobody at the flippers and no ball saver: does the launch itself bring points?
  const scores = (ms) => {
    const any = dice(5); let scored = 0
    for (let n = 0; n < 200; n++) {
      const g = newGame({ ...Medium, saver: 0 }, any)
      g.pull = pullOf(ms)
      for (let i = 0; i < 420 && !g.score && g.balls.length && !(g.waiting && i > 5); i++) step(g, still, none)
      if (g.score) scored++
    }
    return scored / 2
  }
  const lengths = Array.from({ length: 44 }, (_, i) => 40 + i * 20), share = lengths.map(scores), worst = share.indexOf(Math.min(...share))
  ok('of the presses of every length from 40 to 900 ms at least half score', share[worst] >= 50, `fewest at ${lengths[worst]} ms: ${share[worst]} %`)
}
{
  const s = newGame(Medium, () => 0.5), told = []
  s.waiting = false
  nudge(s, (w) => told.push(w)); for (let i = 0; i < NUDGE_STEPS + 1; i++) s.time++
  nudge(s, (w) => told.push(w)); nudge(s, (w) => told.push(w))
  ok('two pushes in four seconds are allowed', s.tilted === 0 && told.join() === 'nudge,nudge,nudge')
  nudge(s, (w) => told.push(w))
  ok('the third one tilts for five seconds', s.tilted === TILT_STEPS && told.at(-1) === 'tilt')
  s.balls = [{ x: 210, y: 300, vx: 0, vy: 0 }]
  for (let i = 0; i < 20; i++) step(s, { ...still, left: true }, none)
  ok('the flippers are dead meanwhile', Math.abs(s.flips[0].at - 0.5) < 0.01)
}
{
  const s = newGame(Medium, () => 0.5), told = []
  s.waiting = false; s.balls = [{ x: 210, y: 420, vx: 0, vy: 0 }]
  s.score = 4000; const half = towards(s)
  s.score = 8000; step(s, still, (w) => told.push(w))
  ok('multiball at 8,000 points, two more balls', s.balls.length === 3 && s.multi === 1 && told.includes('multi') && half === 0.5 && towards(s) === 0)
  for (let k = 0; k < 6; k++) { s.score = s.next; step(s, still, none) }
  ok('three times at most', s.multi === MULTI)
  s.balls = [{ x: 210, y: H + 29, vx: 0, vy: 5 }, { x: 210, y: 300, vx: 0, vy: 0 }]
  step(s, still, none)
  ok('a ball is only lost when it is the last one', s.left === Medium.ballCount && s.balls.length === 1)
}
{
  const s = newGame(Medium, () => 0.5), told = [], lose = () => { s.waiting = false; s.balls = [{ x: 210, y: H + 29, vx: 0, vy: 5 }]; step(s, still, (w) => told.push(w)) }
  lose(); const kept = s.left
  s.saver = 0; lose()
  ok('a ball lost early comes back, a later one does not', told.join() === 'saved,drain' && kept === Medium.ballCount && s.left === kept - 1 && s.saver === Medium.saver * 60)
}
{
  const s = newGame(Medium, () => 0.5)
  s.waiting = false; s.balls = [{ x: 210, y: 420, vx: 0, vy: 0 }]
  s.targets.forEach((t) => { t.hit = true })
  step(s, still, none)
  ok('all three targets pay 1,000 and come up again', s.score === 1000 && s.targets.every((t) => !t.hit))
}
// A person: sees the table 250 ms late, reckons on from there, presses at most
// five times a second, a little early or late, and forgets one ball in twenty.
function person(cfg, seed, { off, forgets }) {
  const s = newGame(cfg, dice(seed)), any = dice(seed + 3), bell = () => (any() + any() + any() + any() - 2) * 1.7, plan = [], past = []
  let n = 0, hold = 0, busy = 0
  while (!s.over && n++ < 60 * 60 * 20) {
    const hands = { ...still }
    past.push(s.balls.map((b) => [b.x, b.y, b.vx, b.vy])); if (past.length > 16) past.shift()
    if (s.waiting) { if (hold-- <= -3) hold = 35 + any() * 40; hands.pull = hold > 0 } else {
      if (n >= busy) for (const [bx, by, vx, was] of past[0]) {
        let x = bx, y = by, vy = was, t = -15
        for (; t < 14; t++) { vy += 0.32; x += vx; y += vy; if ((x < W / 2 ? x : W - x) > 124 && y > 597 + Math.max(0, (x < W / 2 ? x : W - x) - 130) * 0.546) break }
        if (t > 13 || t < -7 || y < 560 || y > 670 || any() < forgets || x < 110 || x > W - 110) continue
        plan.push([n + Math.max(0, t) + bell() * off, x < W / 2 ? 'left' : 'right']); busy = n + 14
        break
      }
      for (const [at, side] of plan) if (n >= at && n < at + 9) hands[side] = true
      while (plan[0]?.[0] < n - 12) plan.shift()
    }
    if (s.loop >= LOOP) nudge(s, none)
    step(s, hands, none)
  }
  return { lit: s.multi > 0, minutes: n / 3600, score: s.score }
}
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1], LIT = { Easy: [80, 100], Medium: [30, 70], Hard: [1, 60] }
console.log('\n        player    dial lit  minutes  shortest  score')
for (const [mode, cfg] of Object.entries(DIFFICULTIES)) for (const [who, eyes] of [['person', { off: 3, forgets: 0.05 }], ['beginner', { off: 5.5, forgets: 0.2 }]]) {
  const games = Array.from({ length: 100 }, (_, i) => person(cfg, 17 + i * 977, eyes)), lit = games.filter((g) => g.lit).length, least = Math.min(...games.map((g) => g.minutes))
  console.log(`${mode.padEnd(8)}${who.padEnd(10)}${`${lit} %`.padEnd(10)}${middle(games.map((g) => g.minutes)).toFixed(1).padEnd(9)}${least.toFixed(1).padEnd(10)}${middle(games.map((g) => g.score))}`)
  ok(`${mode}: the dial can be lit`, lit >= LIT[mode][0] && lit <= LIT[mode][1] && (mode !== 'Easy' || least > 1.8))
}
console.log(failed ? `${failed} failed` : 'all good')
process.exit(failed ? 1 : 0)
