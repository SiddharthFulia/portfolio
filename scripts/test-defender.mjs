// Plays Defender (src/pages/arcade/defender) with the rules of the game: a
// player who flies to the nearest enemy and shoots, and the three of
// human-player.mjs, who want to win. No browser and no build.
//
//   node scripts/test-defender.mjs
import { DEEP, DIFFICULTIES, FEET, GOAL, GROUND, LAND, LIVES, MOST_BOMBS, PAYS, ROOM, SAFE, SKY, SEEN, WARPS, apart, living, newRun, step, toWave, wrap } from '../src/pages/arcade/defender/rules.js'
import { dice, fair, middle, monkey, player } from './human-player.mjs'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more !== '' ? ` (${more})` : ''}`) }
const quiet = { left: false, right: false, up: false, down: false, fire: false, bomb: false, warp: false }, none = () => {}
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

/* ── Can it be won? ──────────────────────────────── */
// Looks at the nearest mutant first, then for somebody who falls, for a lander
// that carries somebody, for the nearest one: keeps some way off, at its height,
// and shoots. Gives way to shots, up or down, and drops a bomb on two mutants.
function person(s, me) {
  const copy = (o, more) => ({ of: o, x: o.x, y: o.y, vx: 0, vy: 0, ...more })
  const look = () => ({
    landers: s.landers.map((l) => copy(l, { vy: l.lifts ? -0.6 : 0, lifts: l.lifts })), mutants: s.mutants.map((m) => copy(m, { vx: m.vx, vy: m.vy, mad: true })),
    bolts: s.bolts.map((b) => copy(b, { vx: b.vx, vy: b.vy })), falls: s.people.filter((p) => p.falls).map((p) => copy(p, { vy: p.vy, falls: true })),
  })
  let off = 0
  return (i, hands) => {
    const seen = me.see(look), { ship } = s
    if (i % 60 === 0) off = me.off(4)
    if (seen && i % 6 === 0 && !me.slips() && ship.alive) {
      const from = (o) => { const x = apart(o.x + o.vx * me.late, ship.x), y = o.y + o.vy * me.late - ship.y; return { ...o, x, y, far: Math.hypot(x, y) } }, nearest = (list) => list.sort((a, b) => a.far - b.far)[0]
      const mad = me.next(seen.mutants.map(from).filter((o) => o.far < 420), (o) => o.far), landers = seen.landers.map(from)
      const comes = (b) => { const t = -(b.x * b.vx + b.y * b.vy) / (b.vx * b.vx + b.vy * b.vy); return t > 0 && t < 60 && Math.hypot(b.x + b.vx * t, b.y + b.vy * t) < 24 }
      const bolt = me.next(seen.bolts.map(from).filter(comes), (b) => b.far)[0], crash = landers.find((l) => Math.abs(l.x) < 60 && Math.abs(l.y) < 30)
      const goal = mad[0] ?? nearest(seen.falls.map(from).filter((p) => p.far < 260)) ?? nearest(landers.filter((l) => l.lifts && l.far < 900)) ?? nearest(landers)
      if (mad.length > 1 && s.bombs > 0 && mad[1].far < 220) me.tap('bomb')
      if (goal) {
        const keep = goal.falls ? 0 : goal.mad ? 260 : 130, side = goal.x < 0 ? -1 : 1
        if (Math.abs(goal.x) > keep + 20) me.way('left', 'right', goal.x - side * keep, 3.9, 10)
        else { me.let('left'); me.let('right'); if (ship.dir !== side) me.go(side < 0 ? 'left' : 'right', 4) }
        let dy = goal.y + (goal.mad ? 0 : off)
        if (bolt) dy = bolt.y + bolt.vy * (Math.abs(bolt.x) / Math.max(1, Math.abs(bolt.vx))) > 0 ? -50 : 50
        else if (crash && Math.sign(crash.x) !== ship.dir) dy = crash.y > 0 ? -50 : 50
        if (ship.y + dy < SKY + 22) dy = 50
        if (bolt && ship.y + dy > GROUND - 22) dy = -50
        me.way('up', 'down', dy, 2.2, 6)
      }
    }
    for (const name of ['left', 'right', 'up', 'down', 'bomb']) hands[name] = !!me.down[name]
  }
}
fair(ok, DIFFICULTIES, (cfg, seed, who) => {
  const s = newRun(cfg, dice(seed * 7919)), any = dice(seed + 3), hands = { ...quiet, fire: true }, plays = who ? person(s, player(any, who)) : monkey(any, ['left', 'right', 'up', 'down', 'bomb', 'warp'])
  let i = 0
  for (; i < 60 * 1200 && !s.over && !s.won; i++) { if (who) plays(i, hands); else plays(hands); step(s, hands, none) }
  return { won: s.won, seconds: i / 60 }
})
{
  const s = newRun(DIFFICULTIES.Easy, dice(4)); toWave(s, GOAL); s.score = 700; s.lives = 2; s.landers = []; step(s, quiet, none)
  ok(`wave ${GOAL} is the win, and the next one is there already`, s.won && !s.over && s.wave === GOAL + 1 && s.landers.length > 0)
  step(s, quiet, none); ok('it goes on with the score and the ships there are', s.score === 700 && s.lives === 2 && !s.over)
}
{
  let close = 999
  for (let k = 1; k <= 60; k++) play(DIFFICULTIES.Hard, k, { each: (s, what, o) => { if (what === 'bolt') close = Math.min(close, Math.hypot(apart(o.x, s.ship.x), o.y - s.ship.y)) } })
  ok('nobody shoots from close by', close > ROOM - 9, Math.round(close))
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
