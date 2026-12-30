// Plays Defender (src/pages/arcade/defender) with the rules of the game and a
// player who flies to the nearest enemy and shoots. No browser and no build.
//
//   node scripts/test-defender.mjs
import { DEEP, DIFFICULTIES, FEET, LAND, LIVES, MOST_BOMBS, PAYS, SAFE, SEEN, WARPS, apart, living, newRun, step, toWave, wrap } from '../src/pages/arcade/defender/rules.js'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more !== '' ? ` (${more})` : ''}`) }
const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647
const quiet = { left: false, right: false, up: false, down: false, fire: false, bomb: false, warp: false }, none = () => {}
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1]
const near = (list, s) => [...list].sort((a, b) => Math.abs(apart(a.x, s.ship.x)) - Math.abs(apart(b.x, s.ship.x)))[0]

function play(cfg, seed, { most = 400000, each = none } = {}) {
  const s = newRun(cfg, dice(seed * 7919)), h = { ...quiet, fire: true }, told = {}
  let i = 0
  for (; i < most && !s.over; i++) {
    if (i % 6 === 0) {
      const one = near(s.people.filter((p) => p.falls), s) ?? near(s.landers.filter((l) => l.lifts), s) ?? near([...s.mutants, ...s.landers], s)
      if (one) { const dx = apart(one.x, s.ship.x), dy = one.y - s.ship.y, keep = one.falls ? 0 : 110; h.right = dx > keep || (dx > 0 && s.ship.dir < 0); h.left = dx < -keep || (dx < 0 && s.ship.dir > 0); h.up = dy < -6; h.down = dy > 6 }
      h.bomb = s.mutants.length > 2 && i % 120 === 0
    }
    step(s, h, (what, ...more) => { told[what] = (told[what] ?? 0) + 1; each(s, what, ...more) })
  }
  return { s, told, seconds: i / 60 }
}

/* ── Whole runs ──────────────────────────────────── */
for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  const runs = Array.from({ length: 30 }, (_, k) => play(cfg, k + 1)), sum = (what) => runs.reduce((n, r) => n + (r.told[what] ?? 0), 0)
  ok(`${mode}: every run ends with the last ship`, runs.every(({ s }) => s.over && !s.lives && s.why))
  ok(`${mode}: a wave can be cleared`, runs.some(({ s }) => s.wave > 1), `middle: wave ${middle(runs.map(({ s }) => s.wave))}, ${middle(runs.map(({ s }) => s.score))} points, ${Math.round(middle(runs.map((r) => r.seconds)))} s; ${sum('taken')} taken, ${sum('caught')} caught, ${sum('mutant')} mutants`)
}
{
  let fell = 0, caught = 0
  for (let k = 1; k <= 60; k++) play(DIFFICULTIES.Medium, k, { each: (s, what) => { if (what === 'falls') fell++; if (what === 'caught') caught++ } })
  ok('whoever flies to somebody who falls can catch them', caught > fell / 5, `${caught} of ${fell}`)
}
{
  let close = LAND, waves = 0
  for (let k = 1; k <= 40; k++) play(DIFFICULTIES.Medium, k, { each: (s, what) => { if (what === 'wave') { waves++; for (const l of s.landers) close = Math.min(close, Math.abs(apart(l.x, s.ship.x))) } } })
  ok('a new wave starts beyond the stage', close >= SEEN / 2, `${waves} waves, nearest ${Math.round(close)} away`)
}

/* ── Scenes ──────────────────────────────────────── */
const scene = (cfg = DIFFICULTIES.Medium) => { const s = newRun(cfg, dice(4)); s.any = () => 0.5; s.safe = 0; s.landers = [{ x: wrap(s.ship.x + 1500), y: 100, lifts: false, to: null }]; return s }
const run = (s, n, hands = quiet, tell = none) => { for (let i = 0; i < n; i++) step(s, hands, tell) }
const carry = (s, x, y) => { const p = s.people[0], l = { x, y, lifts: true, to: p }; p.by = l; p.x = x; p.y = y + 18; s.landers.push(l); return [p, l] }
{
  const s = scene(), told = []; s.shots.push({ x: s.landers[0].x, y: 100, vx: 10, life: 9 }); s.landers.push({ x: wrap(s.ship.x + 1400), y: 60, lifts: false, to: null }); run(s, 1, quiet, (w) => told.push(w))
  ok('a lander pays 150', s.score === PAYS.lander && told.includes('hit') && s.hits === 1)
  s.mutants.push({ x: 0, y: 100, vx: 0, vy: 0 }); s.shots.push({ x: LAND - 9, y: 100, vx: 10, life: 9 }); run(s, 1)
  ok('a mutant pays 250, also across the seam of the land', s.score === PAYS.lander + PAYS.mutant)
}
{
  const s = scene(), [p, l] = carry(s, wrap(s.ship.x + 1200), 150); s.shots.push({ x: l.x - 5, y: l.y, vx: 5, life: 9 }); run(s, 1); ok('whoever was carried falls when the lander is shot', p.falls && !p.by); run(s, 200); ok('from high up they do not survive it', !p.alive && s.lost === 1)
  const [q, m] = carry(Object.assign(s, { people: s.people.slice(1) }), wrap(s.ship.x + 1200), FEET - 18 - DEEP + 8); s.shots.push({ x: m.x - 5, y: m.y, vx: 5, life: 9 }); run(s, 100); ok('from low down they do', q.alive && q.y === FEET && s.lost === 1)
}
{
  const s = scene(), [p, l] = carry(s, s.ship.x, s.ship.y - 60); s.shots.push({ x: l.x - 5, y: l.y, vx: 5, life: 9 }); const was = s.score; run(s, 60)
  ok('catching somebody pays 500, and they are safe', p.alive && !p.falls && p.y === FEET && s.caught === 1 && s.score - was === PAYS.lander + PAYS.caught)
}
{
  const s = scene(), told = []; carry(s, wrap(s.ship.x + 1200), 70); run(s, 40, quiet, (w) => told.push(w)); ok('a lander that reaches the top becomes a mutant', s.mutants.length === 1 && told.includes('mutant') && s.lost === 1 && living(s) === s.cfg.humanCount - 1)
}
{
  const s = scene(), told = [], tell = (w) => told.push(w), bombs = () => told.filter((w) => w === 'bomb').length
  s.landers.push({ x: wrap(s.ship.x + 400), y: 100, lifts: false, to: null }, { x: wrap(s.ship.x - 300), y: 100, lifts: false, to: null }); run(s, 60, { ...quiet, bomb: true }, tell)
  ok('a bomb breaks everything near, and holding the key drops one', bombs() === 1 && s.landers.length === 1 && s.bombs === 2)
  for (let i = 0; i < 6; i++) { run(s, 2, quiet, tell); run(s, 2, { ...quiet, bomb: true }, tell) } ok('no more bombs than there are', bombs() === 3 && s.bombs === 0)
  s.bombs = MOST_BOMBS - 1; s.landers = []; run(s, 1); ok('a cleared wave gives one more bomb', s.bombs === MOST_BOMBS && s.wave === 2); s.landers = []; run(s, 1); ok('but not more than five', s.bombs === MOST_BOMBS && s.wave === 3)
}
{
  const s = scene(), told = [], tell = (w) => told.push(w), warps = () => told.filter((w) => w === 'warp').length
  s.ship.x = 100; run(s, 1, { ...quiet, warp: true }, tell); ok('a warp takes the ship somewhere else', warps() === 1 && s.ship.x === LAND / 2 && s.warps === WARPS - 1)
  run(s, 1, quiet, tell); run(s, 1, { ...quiet, warp: true }, tell); ok('and not again before the wait is over', warps() === 1)
  for (let i = 0; i < 4; i++) { s.recharge = 0; s.safe = 60; run(s, 1, quiet, tell); run(s, 1, { ...quiet, warp: true }, tell) } ok('three in a game', warps() === WARPS && s.warps === 0)
  const b = scene(); b.any = () => 0.1; run(b, 1, { ...quiet, warp: true }); ok('some warps end badly', !b.ship.alive && b.why === 'warp')
}
{
  const s = scene(); s.bolts.push({ x: s.ship.x, y: s.ship.y, vx: 0, vy: 0, life: 9 }); run(s, 1); ok('a hit costs a ship', !s.ship.alive); run(s, 86); ok('the next one comes, and nothing can hurt it for a second', s.ship.alive && s.lives === LIVES - 1 && s.safe > SAFE - 5)
  s.bolts.push({ x: s.ship.x, y: s.ship.y, vx: 0, vy: 0, life: 9 }); run(s, 1); ok('it survives a hit meanwhile', s.ship.alive)
}
{
  const s = scene(), told = []; for (const p of s.people) p.alive = false; run(s, 1, quiet, (w) => told.push(w)); ok('nobody left: six mutants attack', s.mutants.length === 6 && told.includes('swarm'))
  toWave(s, 4); ok('a new wave brings everybody back, and two landers more', living(s) === s.cfg.humanCount && s.landers.length === 13)
}
console.log(failed ? `${failed} FAILED` : 'all fine')
process.exit(failed ? 1 : 0)
