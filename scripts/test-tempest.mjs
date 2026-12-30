// Plays Tempest (src/pages/arcade/tempest) with the rules of the game: a player
// who slides to the enemy nearest to the rim and shoots, and the three of
// human-player.mjs, who want to win. No browser and no build.
//
//   node scripts/test-tempest.mjs
import { DIFFICULTIES, EXTRA_AT, GOAL, LANES, LIVES, PAYS, RIM, apart, laneOf, newRun, step, toGo } from '../src/pages/arcade/tempest/rules.js'
import { dice, fair, middle, monkey, player } from './human-player.mjs'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more !== '' ? ` (${more})` : ''}`) }
const quiet = { left: false, right: false, to: null, fire: false, zap: false }, none = () => {}

function play(cfg, seed, { most = 200000, each = none } = {}) {
  const s = newRun(cfg, dice(seed * 7919)), h = { ...quiet, fire: true }, told = {}
  let i = 0, aim = 0
  for (; i < most && !s.over; i++) {
    if (i % 20 === 0) aim = [...s.enemies].sort((a, b) => b.z - a.z)[0]?.lane ?? aim // slow to notice
    h.to = aim
    step(s, h, (what, ...more) => { told[what] = (told[what] ?? 0) + 1; each(s, what, i, ...more) })
  }
  return { s, told, seconds: i / 60 }
}

/* ── Whole runs ──────────────────────────────────── */
for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  const runs = Array.from({ length: 30 }, (_, k) => play(cfg, k + 1))
  ok(`${mode}: every run ends with the last claw`, runs.every(({ s }) => s.over && !s.lives && s.why))
  ok(`${mode}: a level can be cleared`, runs.some(({ s }) => s.level > 1), `middle: level ${middle(runs.map(({ s }) => s.level))}, ${middle(runs.map(({ s }) => s.score))} points, ${Math.round(middle(runs.map((r) => r.seconds)))} s`)
}
{
  let twice = 0, hits = 0
  for (let k = 1; k <= 60; k++) { let now = -1, seen = new Set(); play({ ...DIFFICULTIES.Easy, beamWidth: 5 }, k, { each: (s, what, i, e) => { if (what !== 'hit') return; if (i !== now) { now = i; seen = new Set() } hits++; if (seen.has(e)) twice++; seen.add(e) } }) }
  ok('one enemy is hit once, also with the widest shot', !twice, `${hits} hits`)
}

/* ── Can it be won? ──────────────────────────────── */
// Slides to whoever is at the rim first and shoots all the time. A long spike
// shuts a lane: then it goes the other way round, or takes another one. A spike
// in its own lane it shoots down. Three near the rim are worth a zap.
function person(s, me) {
  const look = () => ({ foes: s.enemies.map((e) => ({ of: e, kind: e.kind, lane: e.lane, z: e.z })), spikes: [...s.spikes].map(([lane, k]) => ({ of: k, lane, z: k.z })) })
  const before = new WeakMap() // how high each was a moment ago: its speed
  return (i, hands) => {
    const seen = me.see(look)
    if (seen && i % 6 === 0 && !me.slips() && !s.wait) {
      const foes = seen.foes.map((o) => {
        const was = before.get(o.of) ?? { z: o.z, i, v: 0.002 }, v = i > was.i ? (o.z - was.z) / (i - was.i) : was.v
        if (i - was.i > 20 || !before.has(o.of)) before.set(o.of, { z: o.z, i, v })
        return { ...o, v: Math.max(0.0008, v), z: o.z + v * me.late }
      })
      const shut = new Set(me.next(seen.spikes.filter((k) => k.z > 0.72), (k) => Math.abs(apart(k.lane, s.at))).map((k) => k.lane))
      const open = (lane, way) => { for (let l = laneOf(s), n = 0; l !== lane && n < LANES; n++) { l = (l + way + LANES) % LANES; if (shut.has(l)) return false } return true }
      const wayTo = (lane) => { const way = Math.sign(apart(lane, s.at)) || 1; return open(lane, way) ? way : open(lane, -way) && Math.abs(apart(lane, s.at)) > 4 ? -way : 0 }
      const [foe] = me.next(foes.filter((o) => wayTo(o.lane)), (o) => (RIM - o.z) / o.v + Math.abs(apart(o.lane, s.at)) * 6)
      if (s.zaps > 0 && foes.filter((o) => o.z > 0.8 && o.kind !== 'spiker').length > 2) me.tap('zap')
      const d = foe ? apart(foe.lane + (me.any() < 0.08 ? (me.any() < 0.5 ? -1 : 1) : 0), s.at) : 0, stays = seen.spikes.some((k) => k.lane === laneOf(s) && k.z > 0.4) && !(foe?.z > 0.7)
      if (stays || Math.abs(d) <= 0.3) { me.let('left'); me.let('right') } else me.way('left', 'right', wayTo(foe.lane) * Math.sign(d) >= 0 ? d : d - Math.sign(d) * LANES, 0.1, 0.3)
    }
    for (const name of ['left', 'right', 'zap']) hands[name] = !!me.down[name]
  }
}
fair(ok, DIFFICULTIES, (cfg, seed, who) => {
  const s = newRun(cfg, dice(seed * 7919)), any = dice(seed + 3), hands = { ...quiet, fire: true }, plays = who ? person(s, player(any, who)) : monkey(any, ['left', 'right', 'zap'])
  let i = 0
  for (; i < 60 * 1200 && !s.over && !s.won; i++) { if (who) plays(i, hands); else plays(hands); step(s, hands, none) }
  return { won: s.won, seconds: i / 60 }
}, { rounds: 300 }) // a hundred rounds scatter by more than practice is worth here
{
  const s = newRun(DIFFICULTIES.Easy, dice(4)); Object.assign(s, { level: GOAL, goal: 15, kills: 15, score: 700, lives: 2 }); step(s, quiet, none)
  ok(`level ${GOAL} is the win, and the next one is there already`, s.won && !s.over && s.level === GOAL + 1 && s.kills === 0)
  for (let i = 0; i < 300; i++) step(s, quiet, none)
  ok('it goes on with the score and the claws there are', s.score === 700 && s.lives === 2 && s.enemies.length > 0)
}

/* ── Scenes ──────────────────────────────────────── */
const scene = () => { const s = newRun(DIFFICULTIES.Medium, dice(4)); s.any = () => 0.5; s.spawnIn = 1e9; s.enemies = [{ kind: 'tanker', lane: 8, z: 0.02, vz: 0 }]; return s }
const one = (kind, lane, z, more = {}) => ({ kind, lane, z, vz: 0.003, flip: 0, dir: 1, wobble: 0, spiking: true, ...more })
const run = (s, n, hands = quiet, tell = none) => { for (let i = 0; i < n; i++) step(s, hands, tell) }
for (const kind of ['flipper', 'spiker', 'fuseball']) { const s = scene(), e = one(kind, 3, 0.5); s.enemies.push(e); s.shots.push({ lane: 3, z: 0.53 }); run(s, 1); ok(`a ${kind} pays ${PAYS[kind]}`, s.score === PAYS[kind] && s.kills === 1 && !s.enemies.includes(e)) }
{
  const s = scene(); s.enemies = [one('tanker', 3, 0.5)]; s.shots.push({ lane: 3, z: 0.53 }); run(s, 1); ok('a tanker turns into two flippers', s.score === PAYS.tanker && s.enemies.map((e) => `${e.kind}${e.lane}`).join() === 'flipper3,flipper4')
  const r = scene(); r.at = 9; r.enemies.push(one('tanker', 3, RIM - 0.001)); run(r, 1); ok('at the rim as well', r.enemies.filter((e) => e.kind === 'flipper').length === 2 && r.lives === LIVES)
}
{
  const s = scene(); s.at = 5; s.enemies.push(one('flipper', 5, RIM - 0.001)); run(s, 1); ok('a flipper at the rim takes the claw that is there', s.lives === LIVES - 1 && s.why === 'flipper'); ok('and the tube is empty for the next one', !s.enemies.length && !s.spikes.size)
  const r = scene(); r.at = 9; r.enemies.push(one('flipper', 5, RIM - 0.001)); run(r, 1); ok('anywhere else it is gone', r.lives === LIVES && r.enemies.length === 1)
  const f = scene(), e = one('flipper', 15, 0.1); f.enemies.push(e); run(f, 80); ok('flippers go round, over the seam as well', e.lane === 0, `lane ${e.lane}`)
}
{
  const s = scene(); s.at = 9; s.enemies.push(one('spiker', 2, 0.3)); run(s, 200); const { z } = s.spikes.get(2); ok('a spiker leaves a spike that grows', z > 0.35); s.shots.push({ lane: 2, z: z + 0.03 }); const was = s.score; run(s, 1); ok('a hit makes it shorter and pays 5', s.spikes.get(2).z < z - 0.07 && s.score - was === PAYS.spike)
  run(s, 600); ok('at the rim it breaks a claw on its lane only', s.lives === LIVES); s.at = 2; run(s, 1); ok('there it does', s.lives === LIVES - 1 && s.why === 'spike')
}
{
  const s = scene(), told = []; s.zaps = 2; s.enemies.push(one('flipper', 2, 0.4), one('fuseball', 3, 0.4)); s.spikes.set(12, { z: 0.4 }); run(s, 90, { ...quiet, zap: true }, (w) => told.push(w))
  ok('a zap hits everything but the spikes, holding the key zaps once', told.filter((w) => w === 'zap').length === 1 && s.zaps === 1 && s.score === 300 && s.spikes.size === 1 && s.kills === 0)
  run(s, 1); run(s, 1, { ...quiet, zap: true }); run(s, 1); run(s, 1, { ...quiet, zap: true }); ok('no more zaps than there are', s.zaps === 0)
}
{
  const s = scene(); s.kills = s.goal; s.enemies = []; run(s, 1); ok('a cleared level gives one more zap and asks for more', s.level === 2 && s.zaps === 2 && toGo(s) === 21)
}
{
  const s = scene(); s.score = EXTRA_AT - 10; s.enemies.push(one('spiker', 3, 0.5)); s.shots.push({ lane: 3, z: 0.53 }); run(s, 1); ok('one more claw at 20,000 points', s.lives === LIVES + 1); s.score += 30000; run(s, 5); ok('only once', s.lives === LIVES + 1)
  const b = scene(); b.score = EXTRA_AT - 10; b.lives = 1; b.at = 5; b.enemies.push(one('spiker', 3, 0.5), one('flipper', 5, RIM - 0.001)); b.shots.push({ lane: 3, z: 0.53 }); run(b, 1); ok('also when the last one is lost in the same moment: the run goes on', !b.over && b.lives === 1)
}
{
  const a = scene(), b = scene(); run(a, 20, { ...quiet, right: true }); run(b, 20, { ...quiet, to: 7 }); ok('the mouse slides the claw no faster than the keys', Math.abs(a.at - b.at) < 1e-9 && Math.abs(a.at - 2) < 1e-9)
  const c = scene(); c.at = 1; run(c, 30, { ...quiet, to: 14.5 }); ok('and takes the short way round', Math.abs(apart(c.at, 14.5)) < 1e-9)
  const d = scene(); run(d, 61, { ...quiet, fire: true }); ok('holding Space goes on shooting', d.fired === 11, `${d.fired} shots in a second`)
}
ok('16 lanes', LANES === 16)
console.log(failed ? `${failed} FAILED` : 'all fine')
process.exit(failed ? 1 : 0)
