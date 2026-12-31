// Plays Galaga (src/pages/arcade/galaga) with the rules of the game: a careless
// player who runs after the nearest insect, and the three of human-player.mjs,
// who want to win. No browser and no build.
//
//   node scripts/test-galaga.mjs
import { BESIDE, COLS, DIFFICULTIES, GOAL, LIVES, ROOM, SAFE, SECOND_FOR, SHIP_Y, H, W, kindOf, left, newRun, slot, step, toStage } from '../src/pages/arcade/galaga/rules.js'
import { dice, fair, middle, monkey, player } from './human-player.mjs'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more !== '' ? ` (${more})` : ''}`) }
const still = { left: false, right: false, to: null, fire: false }
const none = () => {}

function play(cfg, seed, { most = 200000, each = none } = {}) {
  const any = dice(seed + 3), s = newRun(cfg, dice(seed * 7919)), hands = { ...still, fire: true }, told = {}
  let i = 0
  for (; i < most && !s.over; i++) {
    if (i % 20 === 0) { const e = s.enemies[Math.floor(any() * s.enemies.length)], d = e ? e.x - s.ship.x : 0, wrong = any() < 0.2; hands.left = (d < -6) !== wrong; hands.right = (d > 6) !== wrong }
    step(s, hands, (what) => { told[what] = (told[what] ?? 0) + 1 })
    each(s)
  }
  return { s, told, seconds: i / 60 }
}

/* ── Whole runs ──────────────────────────────────── */
for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  const runs = Array.from({ length: 30 }, (_, k) => play(cfg, k + 1))
  ok(`${mode}: every run ends with the last ship`, runs.every(({ s }) => s.over && s.lives === 0))
  ok(`${mode}: a stage can be cleared`, runs.some(({ s }) => s.stage > 1), `middle: stage ${middle(runs.map(({ s }) => s.stage))}, ${middle(runs.map(({ s }) => s.score))} points, ${Math.round(middle(runs.map((r) => r.seconds)))} s`)
}
{
  let far = 0, was = new Map()
  play(DIFFICULTIES.Hard, 5, { each: (s) => { for (const e of s.enemies) { const p = was.get(e); if (p && s.ship.alive) far = Math.max(far, Math.hypot(e.x - p[0], e.y - p[1])); was.set(e, [e.x, e.y]) } } })
  ok('no insect jumps: the longest way in one step', far < 18, far.toFixed(1))
}

/* ── Can it be won? ──────────────────────────────── */
// Shoots all the time at whoever is nearest, a little ahead of them, and steps
// aside for what comes down: to the best of a few places near by.
function person(s, me) {
  const look = () => ({
    foes: s.enemies.map((e) => ({ of: e, x: e.x, y: e.y, vx: e.dx * e.speed * 50 || 0, vy: e.dy * e.speed * 50 || 0, state: e.state })),
    drops: s.drops.map((d) => ({ of: d, x: d.x, y: d.y, vx: 0, vy: d.vy })),
    beam: s.beam && { x: s.beam.boss.x },
  })
  let off = 0
  return (i, hands) => {
    const seen = me.see(look)
    if (i % 60 === 0) off = me.off(6)
    if (seen && i % 6 === 0 && !me.slips()) {
      const { x } = s.ship, time = (o) => (o.vy <= 0 ? 999 : (SHIP_Y - o.y) / o.vy - me.late), soon = (o) => time(o) + Math.abs(o.x - x) / 12
      const coming = [...seen.drops, ...seen.foes.filter((e) => e.state === 'attacking' && e.y < SHIP_Y + 10)].filter((o) => soon(o) < 90)
      const risks = me.next(coming, soon).map((o) => ({ x: o.x + (o.state ? o.vx * Math.min(40, Math.max(0, time(o) + me.late)) : 0), t: Math.max(0, time(o)), wide: o.state ? 36 : 24 }))
      if (seen.beam) risks.push({ x: seen.beam.x, t: 20, wide: 40 })
      const near = (e) => Math.abs(e.x - x) - (e.state === 'attacking' ? 60 : 0), foe = seen.foes.filter((e) => e.state !== 'entering' || e.y > 60).sort((a, b) => near(a) - near(b))[0]
      const aim = (foe ? foe.x + foe.vx * me.late : W / 2) + off
      const cost = (to) => risks.reduce((sum, r) => sum + (Math.abs(to - r.x) < r.wide ? 12 - Math.abs(to - r.x) / 6 + Math.max(0, Math.abs(to - x) / 4 - r.t) / 10 : 0) + ((x - r.x) * (to - r.x) < 0 && r.t < 40 ? 8 : 0), Math.abs(to - aim) / 60)
      const to = risks.length ? [0, -30, 30, -60, 60, -100, 100].map((d) => x + d).filter((v) => v >= 24 && v <= W - 24).sort((a, b) => cost(a) - cost(b))[0] : aim
      me.way('left', 'right', to - x, 4, 7)
    }
    hands.left = !!me.down.left; hands.right = !!me.down.right
  }
}
fair(ok, DIFFICULTIES, (cfg, seed, who) => {
  const s = newRun(cfg, dice(seed * 7919)), any = dice(seed + 3), hands = { ...still, fire: true }, plays = who ? person(s, player(any, who)) : monkey(any, ['left', 'right'])
  let i = 0
  for (; i < 60 * 1200 && !s.over && !s.won; i++) { if (who) plays(i, hands); else plays(hands); step(s, hands, none) }
  return { won: s.won, seconds: i / 60 }
})
{
  const s = newRun(DIFFICULTIES.Easy, dice(4)), told = []
  toStage(s, GOAL); s.queue = []; s.score = 700; step(s, still, (w) => told.push(w))
  ok(`stage ${GOAL} is the win, and the next one is there already`, s.won && !s.over && s.stage === GOAL + 1 && told.join() === 'stage')
  for (let i = 0; i < 300; i++) step(s, still, none)
  ok('it goes on with the score and the ships there are', s.score === 700 && s.lives === LIVES && s.enemies.length > 0)
}

/* ── What a hit does ─────────────────────────────── */
const scene = (cfg = DIFFICULTIES.Medium) => { // everybody in place and quiet
  const s = newRun({ ...cfg, diveChance: -1 }, dice(4))
  s.intro = 0
  for (const { row, col } of s.queue) s.enemies.push({ row, col, ...slot(row, col, 0), state: 'formation', way: [], part: 2, t: 0, speed: 0.01, boss: row === 0, hurt: false, captor: false, wait: 99 })
  s.queue = []
  s.any = () => 0.999
  return s
}
const at = (s, row, col) => s.enemies.find((e) => e.row === row && e.col === col)
const shootAt = (s, e, tell = none) => { s.shots.push({ x: e.x, y: e.y + 12 }); step(s, still, tell) }
{
  const s = scene(), bee = at(s, 4, 2), queen = at(s, 0, 4)
  ok('42 of them: two bosses, moths and bees', left(s) === 42 && kindOf(bee) === 'bee' && kindOf(at(s, 2, 0)) === 'moth' && s.enemies.filter((e) => e.boss).length === 2)
  shootAt(s, bee); ok('one in its place pays 50', s.score === 50 && left(s) === 41)
  shootAt(s, queen); ok('a boss takes two hits', left(s) === 41 && kindOf(queen) === 'hurt')
  shootAt(s, queen); ok('and pays 150', s.score === 200 && left(s) === 40)
  const moth = at(s, 1, 3); s.shots.push({ x: moth.x - 9, y: moth.y + 12 }, { x: moth.x + 9, y: moth.y + 12 }); step(s, still, none)
  ok('two shots at once in the same insect pay once', s.score === 250 && left(s) === 39, s.score)
}
{
  const s = scene(), queen = at(s, 0, 5), told = [], tell = (w) => told.push(w)
  Object.assign(queen, { state: 'attacking', speed: 0, part: 0, way: [[{ x: 240, y: 300 }, { x: 240, y: 300 }, { x: 240, y: 300 }, { x: 240, y: 300 }], []] })
  s.any = () => 0; s.cfg.diveChance = -9
  for (let i = 0; i < 40 && !s.ship.taken; i++) { s.drops = []; step(s, still, tell) }
  ok('a boss above the ship opens its beam and takes it', s.ship.taken && queen.captor && told.includes('beam') && told.includes('taken'))
  for (let i = 0; i < 60 && !s.ship.alive; i++) step(s, still, tell)
  ok('that costs a ship', s.lives === LIVES - 1 && s.ship.alive)
  s.any = () => 0.999
  s.drops = []
  const e = s.enemies.find((o) => o.captor); shootAt(s, e, tell); shootAt(s, e, tell)
  ok('who shoots that boss has two ships', s.ship.second > SECOND_FOR - 0.1 && told.includes('freed'))
  s.shots = []; s.cooldown = 0; step(s, { ...still, fire: true }, tell)
  ok('and two shots', s.shots.length === 2 && s.shots[1].x - s.shots[0].x === BESIDE)
  for (let i = 0; i < 60 * SECOND_FOR + 2; i++) step(s, still, tell)
  ok(`for ${SECOND_FOR} seconds`, s.ship.second === 0 && told.includes('alone'))
}
{
  const s = scene(); s.drops.push({ x: s.ship.x, y: SHIP_Y - 20, vy: 5 })
  step(s, still, none); step(s, still, none); ok('a drop costs a ship', !s.ship.alive)
  for (let i = 0; i < 80; i++) step(s, still, none); ok('the next one takes over in the middle', s.ship.alive && s.lives === LIVES - 1 && s.ship.x === 240)
  s.drops = [{ x: s.ship.x, y: SHIP_Y, vy: 0 }]; for (let i = 0; i < SAFE - 20; i++) step(s, still, none); ok('for a second nothing can hurt it', s.ship.alive)
  for (let i = 0; i < 30; i++) step(s, still, none); ok('and then it can', !s.ship.alive)
}
{
  let near = H
  for (let k = 1; k <= 30; k++) play(DIFFICULTIES.Hard, k, { each: (s) => { for (const d of s.drops) if (d.y < SHIP_Y) near = Math.min(near, d.new ? H : SHIP_Y - d.y); for (const d of s.drops) d.new = true } })
  ok('nobody shoots from right above the ship', near > ROOM - 24, Math.round(near))
}
{
  const s = scene({ ...DIFFICULTIES.Medium, challengeEvery: 2 }), told = []; s.enemies = []; step(s, still, (w, more) => told.push([w, more]))
  ok('the next stage is a challenging one', s.stage === 2 && s.bonus && s.queue.length === 42 && COLS === 10)
  s.queue = []; s.down = 42; s.score = 0; step(s, still, (w, more) => told.push([w, more])); ok('all of them there: 10,000', s.score === 10000 && told.at(-1)[1] === true)
  toStage(s, 7); ok('then it goes on', !s.bonus && s.stage === 7)
}
console.log(failed ? `${failed} FAILED` : 'all fine')
process.exit(failed ? 1 : 0)
