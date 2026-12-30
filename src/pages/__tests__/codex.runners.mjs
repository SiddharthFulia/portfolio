// The two running games: levels, and how a run of Temple Runner can end.
// Run with: node src/pages/__tests__/codex.runners.mjs

import assert from 'node:assert/strict'
import * as subway from '../arcade/subway-runner/rules.js'
import * as temple from '../arcade/temple-runner/rules.js'
import { POWER_S, TURN_Z, jump, newRun, slide, steer, step } from '../arcade/temple-runner/run.js'

for (const [name, { LEVEL_M, levelAt, RULES }] of Object.entries({ subway, temple })) {
  assert.equal(levelAt(0), 1)
  assert.equal(levelAt(LEVEL_M - 1), 1)
  assert.equal(levelAt(LEVEL_M), 2)
  assert.equal(levelAt(LEVEL_M * 9 + 1), 10)
  assert.ok(RULES.some((r) => r.body.includes(LEVEL_M.toLocaleString('en-US'))), 'the rules give the length of a level')
  console.log(`PASS ${name}: a level is ${LEVEL_M} m`)
}

// Temple Runner: the same seed and the same presses always give the same run.
const cfg = temple.DIFFICULTIES.Medium
function play(seed, does, settings = cfg, most = 60 * 240) {
  const run = newRun(seed), seen = []
  for (let f = 0; f < most && run.alive; f++) {
    does(run)
    step(run, 1 / 60, settings)
    seen.push(...run.events.splice(0))
  }
  return { run, seen }
}
const turns = (run) => { if (run.turnDir && run.turnIn < TURN_Z) steer(run, run.turnDir) }
const careful = (run) => {
  turns(run)
  const next = run.obstacles.find((o) => o.lane === run.lane && o.z > 0 && o.z < run.pace * 0.32)
  if (next) (next.type === 'vine' ? slide : jump)(run)
}

const ends = new Set()
for (let seed = 1; seed <= 40; seed++) {
  for (const does of [() => {}, turns, careful]) {
    const { run, seen } = play(seed, does), again = play(seed, does).run
    assert.deepEqual([run.score, run.end, run.coinCount], [again.score, again.end, again.coinCount], 'a run can be repeated')
    if (!run.end) continue
    ends.add(run.end.cause)
    assert.equal(run.end.hit, { gap: 'plunge', corner: 'brink', monkey: 'caught' }[run.end.cause], 'the picture knows what they do')
    assert.equal(seen.filter((e) => e.type === 'end').length, 1)
    assert.equal(seen.filter((e) => e.type === 'turned').length, run.turnCount)
    assert.equal(run.level, temple.levelAt(run.score))
  }
}
assert.deepEqual([...ends].sort(), ['corner', 'gap', 'monkey'], 'every end can happen')

const says = temple.RULES.find((r) => r.heading === 'Magnet and shield').body
assert.ok(says.includes(`lasts ${POWER_S} seconds`) && says.includes(`up to ${POWER_S * 2} seconds`), 'the rules give the time of a power-up')

const tired = newRun(1)
for (let f = 0; f < 130; f++) { tired.sprint = tired.sprint || f === 0; step(tired, 1 / 60, cfg) }
assert.equal(tired.sprint, false, 'out of breath: the sprint stops until it is pressed again')
console.log('PASS temple: a run repeats exactly, and has three ways to end')

// The monkey: one stumble brings it close, a second one while it is close ends the run.
const rock = (run, z = 0.3) => run.obstacles.push({ lane: run.lane, z, type: 'rock' })
const wait = (run, seconds) => { for (let f = 0; f < seconds * 60 && run.alive; f++) { run.obstacles.length = 0; run.turnIn = 99; step(run, 1 / 60, cfg) } }
const once = newRun(1)
rock(once); step(once, 1 / 60, cfg)
assert.ok(once.alive && once.monkey > 0.9, 'a stumble is not the end, but the monkey is close')
rock(once); step(once, 1 / 60, cfg)
assert.ok(once.alive, 'while one still stumbles nothing else counts')
wait(once, 2)
rock(once); step(once, 1 / 60, cfg)
assert.deepEqual([once.alive, once.end?.cause], [false, 'monkey'])
const calmer = newRun(1)
rock(calmer); step(calmer, 1 / 60, cfg)
wait(calmer, cfg.monkeyStays + 0.2)
assert.equal(calmer.monkey, 0, 'it gives up after its time')
rock(calmer); step(calmer, 1 / 60, cfg)
assert.ok(calmer.alive, 'and the next stumble is a first one again')
console.log('PASS temple: caught at the second stumble, and only while the monkey is close')
