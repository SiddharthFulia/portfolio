// Magnet and shield in Temple Runner: each for itself, both at once, twice the
// same, and what the shield does not help against.
// Run with: node src/pages/__tests__/codex.templePowers.mjs

import assert from 'node:assert/strict'
import { MAGNET_Z, POWER_S, TURN_Z, jump, newRun, steer, step } from '../arcade/temple-runner/run.js'
import { DIFFICULTIES } from '../arcade/temple-runner/rules.js'
import { runTemple } from './codex.human.mjs'

const cfg = DIFFICULTIES.Medium, DT = 1 / 60
// A path with nothing on it but what is put there.
const empty = (run) => { run.obstacles.length = run.coins.length = run.gems.length = run.charms.length = 0; run.turnIn = 99; run.turnDir = 0; run.spawnIn = 99 }
const one = (run) => { step(run, DT, cfg); return run.events.splice(0) }
const wait = (run, seconds) => { const seen = []; for (let f = 0; f < Math.round(seconds * 60) && run.alive; f++) { empty(run); seen.push(...one(run)) } return seen }
const get = (run, type) => { run.charms.push({ lane: run.lane, z: 0.3, type, taken: false }); return one(run).find((e) => e.type === 'power') }
const meet = (run, type) => { run.obstacles.push({ lane: run.lane, z: 0.3, type }); const seen = one(run); run.obstacles.length = 0; return seen.map((e) => e.type) }
const row = (run) => { [0, 1, 2].forEach((lane) => run.coins.push({ lane, z: 0.5, h: lane === 2 ? 1.4 : 0, taken: false })); const had = run.coinCount; one(run); run.coins.length = 0; return run.coinCount - had }
const start = (...types) => { const run = newRun(5); empty(run); one(run); for (const t of types) get(run, t); return run }
const near = (a, b) => Math.abs(a - b) < 0.08

{ const run = start('magnet')
  assert.equal(row(run), 3, 'the magnet takes gold from all lanes and heights')
  run.gems.push({ lane: (run.lane + 1) % 3, z: MAGNET_Z - 0.3, taken: false }); one(run)
  assert.equal(run.gemCount, 1, 'gems as well')
  assert.ok(meet(run, 'rock').includes('stumble'), 'but it protects from nothing')
  assert.equal(row(start()), 1, 'and without it only the own lane counts') }
{ const run = start('shield')
  assert.equal(row(run), 1, 'the shield pulls nothing')
  assert.deepEqual(meet(run, 'rock'), ['saved'])
  assert.deepEqual([run.alive, run.monkey, run.trip, run.layers, run.powers.shield], [true, 0, 0, 0, 0], 'no stumble, no monkey, and it is gone')
  assert.ok(meet(run, 'rock').includes('stumble'), 'the next rock counts again') }
for (const [type, says] of [['rock', 'saved'], ['vine', 'saved'], ['gap', 'carried']]) {
  const run = start('magnet', 'shield')
  assert.ok(run.powers.magnet > 9 && run.powers.shield > 9, 'both are on at the same time')
  assert.deepEqual(meet(run, type), [says])
  assert.ok(run.alive && !run.layers && run.powers.magnet > 9, 'the magnet goes on')
  assert.equal(row(run), 3)
}
{ const run = start('magnet'); wait(run, 4); get(run, 'shield')
  const seen = []; for (let t = 0; t < 12; t += DT) { empty(run); for (const e of one(run)) if (e.type === 'spent') seen.push([e.kind, t]) }
  assert.deepEqual(seen.map(([kind]) => kind), ['magnet', 'shield'])
  assert.ok(near(seen[0][1], POWER_S - 4) && near(seen[1][1], POWER_S), 'each runs out at its own time') }
{ const run = start('magnet'); wait(run, 3)
  assert.equal(get(run, 'magnet').again, true)
  assert.ok(near(run.powers.magnet, POWER_S * 2 - 3), 'the same one again adds its time')
  get(run, 'magnet'); get(run, 'magnet')
  assert.ok(run.powers.magnet <= POWER_S * 2, 'up to twice as long') }
{ const run = start('shield', 'shield', 'shield')
  assert.equal(run.layers, 2, 'two layers, no more')
  assert.deepEqual([meet(run, 'vine'), run.layers, meet(run, 'gap'), run.layers], [['saved'], 1, ['carried'], 0])
  assert.ok(meet(run, 'gap').includes('end') && run.end.cause === 'gap', 'the third one is the end') }
{ const run = start('shield', 'shield'); wait(run, POWER_S * 2 + 0.1)
  assert.deepEqual([run.layers, run.powers.shield], [0, 0], 'time ends both layers') }
{ const run = start('shield', 'magnet'); run.turnDir = 1; run.turnIn = 0.05
  one(run); assert.deepEqual([run.alive, run.end?.cause, run.end?.hit], [false, 'corner', 'brink'], 'no shield helps at a corner') }
{ const run = start(); meet(run, 'rock'); wait(run, 1.2); get(run, 'shield')
  assert.deepEqual(meet(run, 'rock'), ['saved'], 'a shield takes the knock with which the monkey would have had them')
  const seen = (run.obstacles.push({ lane: run.lane, z: 0.3, type: 'vine' }), one(run))
  assert.deepEqual([run.end?.cause, run.end?.hit, seen.at(-1).thing?.type], ['monkey', 'caught', 'vine'], 'without one it is the monkey') }
{ const run = start('shield'); jump(run); for (let f = 0; f < 15; f++) one(run)
  assert.deepEqual([meet(run, 'gap'), run.layers], [[], 1], 'who jumps over it keeps the shield') }
console.log('PASS magnet, shield and both together: rock, vine, hole, corner, monkey, two layers, twice the same')

// How they come: beside the course of the seed, never close to anything else.
const KNOWN = { Easy: [38, 8], Medium: [63, 22], Hard: [106, 34] } // things and corners on seed 7 in two minutes, as before there were power-ups
for (const [mode, set] of Object.entries(DIFFICULTIES)) {
  let helps = 0, gems = 0, follow = 0
  for (let seed = 1; seed <= 40; seed++) {
    const run = newRun(seed), last = {}
    let things = 0, corners = 0
    for (let f = 0; f < 120 * 60; f++) {
      if (run.turnDir && run.turnIn < TURN_Z) steer(run, run.turnDir)
      run.lane = -1 // nobody is there
      step(run, DT, set)
      for (const { type, kind } of run.events.splice(0)) {
        if (type === 'corner') corners += 1
        if (type !== 'spawn') continue
        if (kind !== 'magnet' && kind !== 'shield') { things += kind === 'coin' ? 1 / 6 : 1; if (kind === 'gem') gems += 1; continue }
        helps += 1
        if (f - (last[kind === 'magnet' ? 'shield' : 'magnet'] ?? -1e9) < POWER_S * 60) follow += 1
        last[kind] = f
      }
      for (const h of run.charms) {
        assert.ok(run.obstacles.every((o) => Math.abs(o.z - h.z) >= 4), `${mode} ${seed}: room before and behind`)
        assert.ok(!run.turnDir || Math.abs(run.turnIn - h.z) >= TURN_Z || h.z < 0, `${mode} ${seed}: not at a corner`)
      }
    }
    if (seed === 7) assert.deepEqual([Math.round(things), corners], KNOWN[mode], `${mode}: the course of a seed has not changed`)
  }
  assert.ok(helps < gems && helps > gems * 0.2, `${mode}: rarer than gems (${helps} and ${gems})`)
  assert.ok(follow > 20, `${mode}: often the other one follows in time`)
  console.log(`PASS ${mode}: ${(helps / 80).toFixed(1)} a minute, gems ${(gems / 80).toFixed(1)}, ${(follow / 80).toFixed(1)} of them while the other kind still lasts`)
}

// And do people get something out of them?
for (const [mode, set] of Object.entries(DIFFICULTIES)) {
  const runs = Array.from({ length: 60 }, (_, i) => runTemple(i + 1, set, { who: 'decent' })), minutes = runs.reduce((a, r) => a + r.seconds, 0) / 60
  const sum = (key) => runs.reduce((a, r) => a + r.helped[key], 0), together = runs.filter((r) => r.helped.both > 1).length
  assert.ok(sum('taken') / minutes > 0.8, `${mode}: they are picked up`)
  assert.ok(together >= 10, `${mode}: both at once in a good part of the runs (${together} of 60)`)
  console.log(`PASS ${mode}, practised: ${(sum('taken') / minutes).toFixed(1)} picked up a minute, ${sum('held')} knocks held off in 60 runs, both at once in ${together} of them`)
}
