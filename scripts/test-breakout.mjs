// Plays every level of Breakout (src/pages/arcade/breakout) with the rules of
// the game and an ordinary player: he follows the ball, aims at a block about
// every second time and is never exact. The three of human-player.mjs show
// whether a hall can be won with the lives there are. No browser and no build.
//
//   node scripts/test-breakout.mjs           what has to hold, a line each
//   node scripts/test-breakout.mjs times     seconds per level and difficulty,
//                                            for `times` in breakout/levels.js
import { LEVELS, PER_HALL, hitsIn, rowsOf, timeFor } from '../src/pages/arcade/breakout/levels.js'
import { BALL_R, DIFFICULTIES, LIVES, MOST_LIVES, PADDLE_Y, POWERS, W, newRun, starsNow, step, toLevel, waiting } from '../src/pages/arcade/breakout/rules.js'
import { dice, fair, middle, monkey, player } from './human-player.mjs'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more && ` (${more})`}`) }
const still = { left: false, right: false, to: null, fire: false, go: false }

function play(level, cfg, seed, { dt = 1, tell = () => {} } = {}) {
  const any = dice(seed), s = newRun(level, cfg, dice(seed + 5))
  let aim = 0, next = 0
  s.lives = 99
  for (let i = 0; !s.cleared && i < 120000 / dt; i++) {
    const low = s.balls.reduce((m, b) => (b.y > m.y && b.y < 575 ? b : m), s.balls[0])
    if (s.time > next) {
      next += 0.7
      aim = (any() - 0.5) * s.paddle.w * 0.75
      const left = s.bricks.filter((b) => b.alive), t = left[Math.floor(any() * left.length)]
      if (any() < 0.5 && t) aim = -Math.max(-1, Math.min(1, Math.atan2(t.x + 29 - low.x, PADDLE_Y - t.y) / 1.05 + (any() - 0.5) * 0.25)) * s.paddle.w / 2 * 0.95
    }
    const go = i % 9 === 0
    step(s, dt, { ...still, to: low.x + aim, fire: go, go }, tell)
  }
  return s
}
const runs = (level, cfg, n, how) => Array.from({ length: n }, (_, i) => play(level, cfg, 11 + i * 977 + level * 31, how))

if (process.argv[2] === 'times') {
  LEVELS.forEach(({ name, times }, i) => console.log(String(i + 1).padStart(2), name.padEnd(18), Object.values(DIFFICULTIES).map((cfg, k) => `${String(Math.round(middle(runs(i, cfg, 200).map((s) => s.time)))).padStart(4)} s, star at ${times[k]}`).join('   ')))
  process.exit(0)
}

/* ── The levels ──────────────────────────────────── */
ok('twenty levels in four halls', LEVELS.length === 20 && LEVELS.length % PER_HALL === 0)
ok('every level has a name of its own', new Set(LEVELS.map((l) => l.name)).size === 20)
for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  const all = LEVELS.map((_, i) => runs(i, cfg, 24)), quick = all.map((list, i) => list.filter((s) => s.time <= timeFor(i, cfg)).length / list.length)
  ok(`${mode}: every level can be cleared`, all.flat().every((s) => s.cleared))
  ok(`${mode}: the third star is neither a gift nor out of reach`, quick.every((q) => q >= 0.2 && q <= 0.85), quick.map((q) => `${Math.round(q * 100)}`).join(' ') + ' of 100')
}

/* ── Can it be won? ──────────────────────────────── */
// Moves the mouse to where the lowest ball is going to come down; from time to
// time it takes the ball with one end of the paddle. While no ball comes down it
// catches what falls.
function person(s, me) {
  const look = () => ({ balls: s.balls.map((b) => ({ of: b, x: b.x, y: b.y, vx: b.vx, vy: b.vy })), gifts: s.powers.map((q) => ({ of: q, x: q.x, y: q.y })) })
  const fold = (x) => { const w = W - 2 * BALL_R, m = (((x - BALL_R) % (2 * w)) + 2 * w) % (2 * w); return BALL_R + (m > w ? 2 * w - m : m) } // off the walls
  let mouse = W / 2, to = W / 2, off = 0, up = true
  return (i, hands) => {
    const seen = me.see(look), slow = s.slowT > 0 ? 0.6 : 1
    hands.go = false
    if (seen && i % 6 === 0 && !me.slips()) {
      const lands = (b) => (PADDLE_Y - b.y) / (b.vy * slow), [low] = me.next(seen.balls.filter((b) => b.vy > 0 && b.y < 590), lands)
      if (waiting(s) || s.paddle.laserT > 0) hands.go = me.tap('go')
      if (low) {
        if (up) { up = false; off = me.off(8) + (me.any() < 0.4 ? (me.any() - 0.5) * s.paddle.w * 0.5 : 0) }
        to = fold(low.x + low.vx * slow * lands(low)) + off
      } else { up = true; to = me.next(seen.gifts, (q) => -q.y)[0]?.x ?? seen.balls[0]?.x ?? W / 2 }
    }
    mouse += Math.max(-24, Math.min(24, to - mouse))
    hands.to = mouse
  }
}
// A round is a hall: its five walls one after the other, with the same three
// lives. In the game losing them costs one wall, not the hall.
fair(ok, DIFFICULTIES, (cfg, seed, who) => {
  const first = (seed % (LEVELS.length / PER_HALL)) * PER_HALL, s = newRun(first, cfg, dice(seed * 7919)), any = dice(seed + 3), hands = { ...still }, plays = who ? person(s, player(any, who)) : monkey(any, ['left', 'right', 'go'])
  let i = 0
  for (; i < 60 * 3600 && !s.over; i++) {
    if (who) plays(i, hands); else plays(hands)
    step(s, 1, hands, () => {})
    if (s.cleared) { if (s.level + 1 === first + PER_HALL) return { won: true, seconds: i / 60 }; toLevel(s, s.level + 1) }
  }
  return { won: false, seconds: i / 60 }
}, { level: { Medium: [30, 90] } })

/* ── The rules ───────────────────────────────────── */
const { Medium } = DIFFICULTIES
{
  // Straight up into the lowest block: one hit, and the ball comes back down.
  const s = newRun(19, Medium, () => 0.5), told = []
  step(s, 1, { ...still, go: true }, () => {})
  for (let i = 0; i < 90; i++) step(s, 1, still, (what) => told.push(what))
  ok('one touch is one hit, whatever the block still takes', told.filter((t) => t === 'crack').length === 1 && s.balls[0].vy > 0, told.join(' '))
}
{
  const s = newRun(0, Medium), start = s.score
  s.bricks.forEach((b) => { if (b.r) b.alive = false })
  s.left = 12
  s.bricks[0].hp = 1
  s.lasers.push({ x: s.bricks[0].x + 5, y: s.bricks[0].y + 15, vy: -9 })
  step(s, 1, still, () => {})
  ok('a block pays 20 for each hit it took when new', s.score - start === 20 * s.bricks[0].maxHp && s.left === 11)
}
{
  const s = newRun(0, Medium, () => 0.9)
  step(s, 1, { ...still, go: true }, () => {})
  ok('three stars at the start', starsNow(s) === 3)
  s.time = timeFor(0, Medium) + 1
  ok('two when the time is up', starsNow(s) === 2)
  s.balls[0].y = 700
  step(s, 1, still, () => {})
  ok('one when a life went too', starsNow(s) === 1 && s.lives === LIVES - 1 && waiting(s) && !s.over)
  toLevel(s, 1)
  ok('the next level starts with three again, with the lives there are', starsNow(s) === 3 && s.lives === LIVES - 1)
  for (let i = 0; i < 2; i++) { step(s, 1, { ...still, go: true }, () => {}); s.balls[0].y = 700; step(s, 1, still, () => {}) }
  ok('without lives it is over', s.over && s.lives === 0)
}
{
  const take = (type, before = () => {}) => {
    const s = newRun(0, Medium, () => 0.5)
    step(s, 1, { ...still, go: true }, () => {})
    before(s)
    s.powers.push({ x: s.paddle.x + s.paddle.w / 2, y: PADDLE_Y, vy: 1.6, type, t: 0 })
    step(s, 1, still, () => {})
    return s
  }
  const wide = take('wide'), centre = wide.paddle.x + wide.paddle.w / 2
  ok('six power-ups', POWERS.length === 6)
  ok('three balls, and never more than six new ones', take('multi').balls.length === 3 && take('multi', (s) => { for (let i = 0; i < 4; i++) s.balls.push({ ...s.balls[0] }) }).balls.length === 11)
  ok('wide: 1.7 times, from its middle', Math.abs(wide.paddle.w - 170) < 1e-9 && Math.abs(centre - W / 2) < 1)
  ok('a life more, six at most', take('life').lives === LIVES + 1 && take('life', (s) => { s.lives = MOST_LIVES }).lives === MOST_LIVES)
  ok('500 points', take('points').score === 500)
  const slow = take('slow'), y = slow.balls[0].y
  step(slow, 1, still, () => {})
  ok('slow: 60 of 100', Math.abs(y - slow.balls[0].y - 3) < 1e-9)
  const armed = take('laser')
  step(armed, 1, { ...still, fire: true }, () => {})
  ok('laser: two at a time', armed.lasers.length === 2)
}
ok('rows: 5, 6 and 8', Object.values(DIFFICULTIES).map(rowsOf).join() === '5,6,8')
ok('sizes as they always were', BALL_R === 7 && W === 800 && hitsIn(19, 6) === 360)

console.log(failed ? `${failed} failed` : 'all good')
process.exit(failed ? 1 : 0)
