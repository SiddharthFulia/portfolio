// Plays Missile Command (src/pages/arcade/missile) with the rules of the game
// and a player who aims ahead of the lowest missile, not always well. No browser
// and no build.
//
//   node scripts/test-missile-command.mjs
import { AGAIN, CITIES, DIFFICULTIES, GROUND, PAYS, REACH, SILOS, W, newRun, standing, step, toCome } from '../src/pages/arcade/missile/rules.js'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more !== '' ? ` (${more})` : ''}`) }
const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647
const none = () => {}, middle = (list) => list.sort((a, b) => a - b)[list.length >> 1]
const quiet = { x: W / 2, y: 300, fire: false, silo: null }

function play(cfg, seed, { most = 200000, each = none } = {}) {
  const s = newRun(cfg, dice(seed * 7919)), any = dice(seed + 3), h = { ...quiet }, told = {}
  let i = 0
  for (; i < most && !s.over; i++) {
    h.fire = false
    if (i % 12 === 0) {
      const m = [...s.missiles].sort((a, b) => b.y - a.y).find((o) => o.y > 120 && !s.shots.some((q) => Math.hypot(q.tx - o.x, q.ty - o.y) < 90))
      if (m) { const near = Math.min(...SILOS.map((x) => Math.abs(x - m.x))), t = Math.hypot(near, m.y - GROUND) / 6.4 + 12; h.x = m.x + m.vx * t + (any() - 0.5) * 40; h.y = Math.min(GROUND - 6, m.y + m.vy * t + (any() - 0.5) * 40); h.fire = true }
    }
    step(s, h, (what, ...more) => { told[what] = (told[what] ?? 0) + 1; each(s, what, ...more) })
  }
  return { s, told, seconds: i / 60 }
}

/* ── Whole runs ──────────────────────────────────── */
for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  const runs = Array.from({ length: 30 }, (_, k) => play(cfg, k + 1))
  ok(`${mode}: every run ends when the last city is gone`, runs.every(({ s }) => s.over && !standing(s)))
  ok(`${mode}: a wave can be survived`, runs.some(({ s }) => s.level > 1), `middle: wave ${middle(runs.map(({ s }) => s.level))}, ${middle(runs.map(({ s }) => s.score))} points, ${Math.round(middle(runs.map((r) => r.seconds)))} s`)
}

/* ── Scenes ──────────────────────────────────────── */
const scene = (level = 1) => { const s = newRun(DIFFICULTIES.Medium, () => 0.5); s.level = level; s.spawnIn = 1e9; s.missiles = [one(5, 0, { vy: 0.0001 })]; return s }
const one = (x, y, more = {}) => ({ x, y, x0: x, y0: -20, vx: 0, vy: 1, splits: false, smart: false, ...more })
const run = (s, n, hands = quiet, tell = none) => { for (let i = 0; i < n; i++) step(s, hands, tell) }
const shoot = (s, x, y, silo = null) => { step(s, { x, y, fire: true, silo }, none); step(s, quiet, none) }
{
  const s = scene(); shoot(s, 100, 300); shoot(s, 420, 300); shoot(s, 700, 300); ok('the nearest silo sends the shot', s.silos.every((o) => o.ammo === 9), s.silos.map((o) => o.ammo).join())
  shoot(s, 100, 300, 2); ok('or the one that is asked for', s.silos[2].ammo === 8 && s.shots.at(-1).x0 === SILOS[2])
  s.silos[0].ammo = 0; shoot(s, 90, 300); ok('an empty one is passed over', s.silos[1].ammo === 8); const was = s.fired; shoot(s, 90, 300, 0); ok('asked for by name it sends nothing', s.fired === was)
}
{
  const s = scene(); run(s, 60, { ...quiet, fire: true }); ok('holding Space goes on shooting', s.fired === Math.ceil(60 / AGAIN), `${s.fired} shots in a second`)
  const r = scene(); for (let i = 0; i < 12; i++) run(r, 1, { ...quiet, fire: i % 2 === 0 }); ok('single presses are as fast as one can', r.fired === 6)
  const f = scene(); run(f, 5, { ...quiet, fire: true, fresh: true }); ok('two presses in steps that follow each other are two shots', f.fired === 5)
  const e = scene(); run(e, 3000, { ...quiet, fire: true }); ok('a wave has no more shots than the silos hold', e.fired === 30 && e.silos.every((o) => !o.ammo), `${e.fired}`)
}
{
  const s = scene(), told = []; shoot(s, 400, 300); let far = 0, at = null
  for (let i = 0; i < 90; i++) step(s, quiet, (w, b) => { if (w === 'blast') at = b; told.push(w) }), far = Math.max(far, at?.r ?? 0)
  ok('a shot bursts where it was sent', Math.hypot(at.x - 400, at.y - 300) < 7, `${Math.hypot(at.x - 400, at.y - 300).toFixed(1)} beside it`); ok('and reaches as far as the circle shows', far > REACH - 0.5 && far <= REACH, far.toFixed(1))
}
for (const [kind, more, pays] of [['a red one', {}, PAYS.plain], ['a pink one', { smart: true }, PAYS.smart]]) { const s = scene(); s.missiles.push(one(400, 300, { vy: 0.001, ...more })); s.blasts.push({ x: 400, y: 300, r: 0, reach: REACH, left: 40, own: true, hits: 0 }); run(s, 20); ok(`${kind} pays ${pays}`, s.score === pays && s.missiles.length === 1) }
{
  const s = scene(); for (const x of [380, 400, 420]) s.missiles.push(one(x, 300, { vy: 0.001 })); s.blasts.push({ x: 400, y: 300, r: 0, reach: REACH, left: 40, own: true, hits: 0 }); run(s, 30); ok('one fire catches several', s.hits === 3)
  const g = scene(2); g.missiles.push(one(400, 262, { splits: true })); run(g, 1); ok('a golden one splits into three', g.missiles.length === 4)
  const p = scene(3), m = one(400, 250, { smart: true, vy: 1 }); p.missiles.push(m); p.blasts.push({ x: 380, y: 300, r: 30, reach: REACH, left: 30, own: true, hits: 0 }); run(p, 14); ok('a pink one turns away from a fire', m.vx > 0.1, m.vx.toFixed(2)); let lands = false; run(p, 900, quiet, (w) => { lands ||= w === 'lands' }); ok('and still comes down', lands)
}
{
  const s = scene(); s.missiles.push(one(CITIES[2] + 29, GROUND - 0.5)); run(s, 2); ok('a missile takes the city below it', !s.cities[2].alive && standing(s) === 5)
  s.missiles.push(one(SILOS[1], GROUND - 0.5)); run(s, 2); ok('and the silo', !s.silos[1].alive && !s.silos[1].ammo && standing(s) === 5)
  s.missiles.push(one(CITIES[0] + 40, GROUND - 0.5)); run(s, 2); ok('between them it does no harm', standing(s) === 5)
  s.missiles = []; s.waiting = 0; s.silos[0].ammo = 4; const was = s.score; run(s, 1); ok('the end of a wave pays 100 for a city and 5 for a shot', s.score - was === 5 * PAYS.city + 14 * PAYS.shot, `${s.score - was}`)
  run(s, 80); ok('the next one is larger and all silos are full', s.level === 2 && toCome(s) === 14 && s.silos.every((o) => o.alive && o.ammo === 10)); ok('a lost city stays lost', standing(s) === 5)
}
console.log(failed ? `${failed} FAILED` : 'all fine')
process.exit(failed ? 1 : 0)
