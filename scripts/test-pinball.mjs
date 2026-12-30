// Plays pinball (src/pages/arcade/pinball/rules.js) with an ordinary player:
// both flippers, about every second time in the right moment. The three of
// human-player.mjs show whether the dial can be lit. No browser.
//
//   node scripts/test-pinball.mjs
import { AIR, DIFFICULTIES, GRAVITY, H, LOOP, MAX_PLUNGE, MULTI, NUDGE_STEPS, REST, TILT_STEPS, W, newGame, nudge, step, towards } from '../src/pages/arcade/pinball/rules.js'
import { dice, fair, human, monkey } from './human-player.mjs'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more && ` (${more})`}`) }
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

/* ── Can it be won? ──────────────────────────────── */
// Reckons when a falling ball is going to be down at the flippers, as if nothing
// was in its way, and hits with the one on that side. Pushes when it is stuck.
function person(s, me) {
  const look = () => ({ balls: s.balls.map((b) => ({ of: b, x: b.x, y: b.y, vx: b.vx, vy: b.vy })), waiting: s.waiting })
  const due = []
  return (i, hands) => {
    const seen = me.see(look)
    if (seen && i % 6 === 0 && !me.slips()) {
      if (s.waiting) { if (seen.waiting && !me.down.pull) me.go('pull', 36 + me.any() * 25) } else for (const b of me.next(seen.balls.filter((o) => o.y > 380 && o.vy > 0), (o) => -o.y)) {
        let { x, y, vx, vy } = b, t = 0
        while (y < 606 && t < 60) { vy = (vy + GRAVITY) * AIR; x += vx; y += vy; t++; if (x < 29 || x > W - 29) vx *= -0.4 }
        const wait = t - me.late + (Math.abs(x - W / 2) < 26 ? -3 : 3) + me.off(2)
        if (wait > 8 || due.some((d) => d.of === b.of)) continue
        for (const [key, from, to] of [['left', 122, 218], ['right', 202, 298]]) if (x > from && x < to) due.push({ key, at: i + Math.max(0, wait), of: b.of, done: 0 })
      }
    }
    for (const d of [...due]) if (d.at <= i) { if (!d.done) { me.go(d.key, 9); d.done = i } else if (i - d.done > 14) due.splice(due.indexOf(d), 1) }
    for (const name of ['left', 'right', 'pull']) hands[name] = !!me.down[name]
    if (s.loop >= LOOP) nudge(s, none)
  }
}
fair(ok, DIFFICULTIES, (cfg, seed, who) => {
  const s = newGame(cfg, dice(seed * 7919)), any = dice(seed + 3), hands = { ...still }, plays = who ? person(s, human(any, who)) : monkey(any, ['left', 'right', 'pull'])
  let i = 0
  for (; i < 60 * 1800 && !s.over && !s.won; i++) { if (who) plays(i, hands); else plays(hands); step(s, hands, none) }
  return { won: s.won, seconds: i / 60 }
})

/* ── The table ───────────────────────────────────── */
const { Medium } = DIFFICULTIES
{
  const s = newGame(Medium, () => 0.5)
  for (let i = 0; i < 60; i++) step(s, { ...still, pull: true }, none)
  ok('the plunger has a longest pull', s.pull === MAX_PLUNGE && s.balls[0].y > REST.y)
  step(s, still, none)
  let top = H
  for (let i = 0; i < 120; i++) { step(s, still, none); top = Math.min(top, ...s.balls.map((b) => b.y)) }
  ok('a full pull clears the arch', !s.waiting && top < 60, `highest at ${Math.round(top)}`)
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
  s.score = 3500; const half = towards(s)
  s.score = 7000; step(s, still, (w) => told.push(w))
  ok('multiball at 7,000 points, two more balls, and the game is won', s.balls.length === 3 && s.multi === 1 && s.won && !s.over && told.includes('multi') && half === 0.5 && towards(s) === 0)
  for (let k = 0; k < 6; k++) { s.score = s.next; step(s, still, none) }
  ok('three times at most', s.multi === MULTI)
  s.balls = [{ x: 210, y: H + 29, vx: 0, vy: 5 }, { x: 210, y: 300, vx: 0, vy: 0 }]
  step(s, still, none)
  ok('a ball is only lost when it is the last one', s.left === 3 && s.balls.length === 1)
}
{
  const s = newGame(Medium, () => 0.5), told = [], out = (played) => { s.waiting = false; s.played = played; s.balls = [{ x: 210, y: H + 29, vx: 0, vy: 5 }]; step(s, still, (w, x, more, back) => told.push(back ? 'back' : more ? 'more' : 'lost')) }
  out(100); ok('a ball lost right after the launch comes back', s.left === 3 && s.waiting && told.at(-1) === 'back')
  out(100); ok('but only once', s.left === 2 && told.at(-1) === 'lost')
  out(100); ok('the next ball does so too', s.left === 2 && told.at(-1) === 'back')
  s.saved = false; out(Medium.saver * 60 + 1); ok('later it is lost', s.left === 1 && told.at(-1) === 'lost')
}
{
  const s = newGame(Medium, () => 0.5)
  s.waiting = false; s.balls = [{ x: 210, y: 420, vx: 0, vy: 0 }]
  s.targets.forEach((t) => { t.hit = true })
  step(s, still, none)
  ok('all three targets pay 1,000 and come up again', s.score === 1000 && s.targets.every((t) => !t.hit))
}
console.log(failed ? `${failed} failed` : 'all good')
process.exit(failed ? 1 : 0)
