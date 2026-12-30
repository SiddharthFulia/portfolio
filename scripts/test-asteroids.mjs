// Plays Asteroids (src/pages/arcade/asteroids) with the rules of the game and a
// player who turns to the nearest rock and shoots. No browser and no build.
//
//   node scripts/test-asteroids.mjs
import { DIFFICULTIES, H, PAYS, RADIUS, RECHARGE, TURN, W, newRun, step, toWave } from '../src/pages/arcade/asteroids/rules.js'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more !== '' ? ` (${more})` : ''}`) }
const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647
const quiet = { left: false, right: false, aim: null, thrust: false, fire: false, jump: false }, none = () => {}
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1]
const across = (d, max) => Math.min(Math.abs(d), max - Math.abs(d))
const far = (a, b) => Math.hypot(across(a.x - b.x, W), across(a.y - b.y, H))

function play(cfg, seed, { most = 400000, each = none } = {}) {
  const any = dice(seed + 3), s = newRun(cfg, dice(seed * 7919)), hands = { ...quiet, fire: true }, told = {}
  let i = 0
  for (; i < most && !s.over; i++) {
    if (i % 6 === 0) {
      const near = [...s.rocks, ...(s.saucer ? [s.saucer] : [])].sort((a, b) => far(a, s.ship) - far(b, s.ship))[0]
      if (near) { const d = far(near, s.ship); hands.aim = Math.atan2(near.y + (near.vy ?? 0) * d / 8 - s.ship.y, near.x + near.vx * d / 8 - s.ship.x); hands.thrust = any() < 0.06 }
    }
    step(s, hands, (what, ...more) => { told[what] = (told[what] ?? 0) + 1; each(s, what, ...more) })
  }
  return { s, told, seconds: i / 60 }
}

/* ── Whole runs ──────────────────────────────────── */
for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  const runs = Array.from({ length: 30 }, (_, k) => play(cfg, k + 1))
  ok(`${mode}: every run ends with the last ship`, runs.every(({ s }) => s.over && s.lives === 0 && s.why))
  ok(`${mode}: a wave can be cleared`, runs.some(({ s }) => s.wave > 1), `middle: wave ${middle(runs.map(({ s }) => s.wave))}, ${middle(runs.map(({ s }) => s.score))} points, ${Math.round(middle(runs.map((r) => r.seconds)))} s`)
}
{
  let close = 999, waves = 0
  for (let k = 1; k <= 60; k++) play(DIFFICULTIES.Medium, k, { each: (s, what) => { if (what === 'wave' && !s.ship.dead) { waves++; for (const r of s.rocks) close = Math.min(close, far(r, s.ship)) } } })
  ok('a new wave never appears on top of the ship', close >= 140, `${waves} waves, nearest rock ${Math.round(close)} away`)
}

/* ── What a hit does ─────────────────────────────── */
const scene = () => { const s = newRun(DIFFICULTIES.Medium, dice(4)); s.rocks = [{ x: 60, y: 60, vx: 0, vy: 0, size: 3, turn: 0, spin: 0 }, { x: 60, y: 540, vx: 0, vy: 0, size: 1, turn: 0, spin: 0 }]; s.saucerIn = 1e9; s.ship.safe = 0; return s }
{
  const s = scene(), shoot = () => { const r = s.rocks[s.rocks.length - 1]; s.shots.push({ x: r.x, y: r.y, vx: 0, vy: 0, life: 9 }); const was = s.score; step(s, quiet, none); return [s.score - was, s.rocks.map((o) => o.size).join('')] }
  s.rocks.reverse()
  ok('a large rock pays 20 and becomes two of middle size', shoot().join() === `${PAYS[3]},122`)
  ok('those pay 50 and become two small ones', shoot().join() === `${PAYS[2]},1211`)
  ok('a small one pays 100 and is gone', shoot().join() === `${PAYS[1]},121`)
}
{
  const s = scene(); s.saucer = { x: 400, y: 100, vx: 1.4, small: true, wait: 99, t: 0 }; s.shots.push({ x: 402, y: 100, vx: 0, vy: 0, life: 9 }); step(s, quiet, none)
  ok('the small raider pays 1,000', s.score === 1000 && !s.saucer)
  s.wave = 3; s.saucerIn = 1; step(s, quiet, none); ok('it comes from wave 3', s.saucer?.small === true)
}
{
  const s = scene(); s.rocks[0].x = s.ship.x + RADIUS[3] - 8; s.rocks[0].y = s.ship.y; step(s, quiet, none)
  ok('touching a rock costs a ship', s.lives === 2 && s.ship.dead > 0)
  for (let i = 0; i < 90; i++) step(s, quiet, none)
  ok('the next one starts in the middle, and the rock there cannot hurt it yet', !s.ship.dead && s.lives === 2 && s.ship.safe > 100)
}
{
  const s = scene(), told = [], tell = (w) => told.push(w); s.any = () => 0.5; s.ship.x = 100; s.ship.y = 300
  for (let i = 0; i < RECHARGE * 3; i++) step(s, { ...quiet, jump: true }, tell)
  ok('holding the key jumps once', told.filter((w) => w === 'jump').length === 1)
  step(s, quiet, tell); step(s, { ...quiet, jump: true }, tell); ok('letting go and pressing again jumps again', told.filter((w) => w === 'jump').length === 2)
  step(s, quiet, tell); step(s, { ...quiet, jump: true }, tell); ok('but not before two seconds are over', told.filter((w) => w === 'jump').length === 2)
}
{
  const a = scene(), b = scene(); for (let i = 0; i < 20; i++) { step(a, { ...quiet, right: true }, none); step(b, { ...quiet, aim: Math.PI / 2 - 0.001 }, none) }
  ok('the mouse turns the ship no faster than the keys', Math.abs((b.ship.angle - -Math.PI / 2) - 20 * TURN) < 1e-9 && Math.abs(a.ship.angle - b.ship.angle) < 1e-9)
}
{
  const s = scene(); toWave(s, 4); ok('wave 4 has three rocks more than the first', s.rocks.length === DIFFICULTIES.Medium.startRocks + 3)
}
console.log(failed ? `${failed} FAILED` : 'all fine')
process.exit(failed ? 1 : 0)
