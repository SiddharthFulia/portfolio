// The rules of Subway Runner, played by a simulated runner. Whoever changes these
// numbers changes what a saved best is worth. Without power-ups they are those of
// the first version of the game, only with the first pattern at 2,500 m instead of
// 5,000. With them they moved when power-ups began to work together: another kind
// is offered, and a boost no longer ends with the next thing picked up.
// Run with: node src/pages/__tests__/codex.subwayRunner.mjs

import assert from 'node:assert/strict'
import { AHEAD, changeLane, jump, newRun, pace, slide, step } from '../arcade/subway-runner/engine.js'
import { DIFFICULTIES } from '../arcade/subway-runner/rules.js'

const play = (seed, cfg, seconds = 90) => {
  const s = newRun(seed), seen = {}
  for (let i = 0; i < seconds * 60 && s.alive; i++) {
    const reach = 0.6 + pace(s) * AHEAD * 0.16
    const near = s.obstacles.find((o) => o.lane === s.lane && o.z > 0.6 && o.z < reach)
    if (near) (near.type === 'low' ? jump : slide)(s)
    const pick = s.pickups[0]
    if (pick && pick.z < 12 && pick.lane !== s.lane) changeLane(s, Math.sign(pick.lane - s.lane))
    for (const e of step(s, 1 / 60, cfg)) seen[e.type] = (seen[e.type] || 0) + 1
  }
  return [s.score, s.coinCount, s.level, s.alive, seen.pickup || 0]
}

// distance, coins, level, still running, power-ups
const bare = {
  Easy: [[45145, 55, 10, true, 0], [45145, 83, 10, true, 0], [45145, 34, 10, true, 0], [45145, 72, 10, true, 0]],
  Medium: [[45744, 57, 10, true, 0], [8598, 11, 2, false, 0], [45744, 54, 10, true, 0], [9890, 25, 2, false, 0]],
  Hard: [[15703, 11, 4, false, 0], [9498, 10, 2, false, 0], [25939, 23, 6, false, 0], [46210, 76, 10, true, 0]],
}
const known = {
  Easy: [[47485, 82, 10, true, 10], [48265, 90, 10, true, 11], [49045, 62, 10, true, 17], [45925, 43, 10, true, 10]],
  Medium: [[48864, 90, 10, true, 8], [8598, 11, 2, false, 0], [42780, 69, 9, false, 12], [5565, 6, 2, false, 1]],
  Hard: [[47770, 80, 10, true, 7], [9498, 10, 2, false, 0], [28105, 41, 6, false, 6], [46990, 63, 10, true, 4]],
}
for (const [mode, runs] of Object.entries(bare)) assert.deepEqual([11, 22, 33, 44].map((seed) => play(seed, { ...DIFFICULTIES[mode], powerupChance: 0 })), runs, `${mode} without power-ups`)
for (const [mode, runs] of Object.entries(known)) {
  assert.deepEqual([11, 22, 33, 44].map((seed) => play(seed, DIFFICULTIES[mode])), runs)
  console.log(`PASS ${mode}: four runs end where they should`)
}

// Something reaches the runner after 2,500 m, on the very first run one single obstacle.
for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  for (let seed = 1; seed <= 200; seed++) {
    const s = newRun(seed, true)
    let seconds = 0
    for (; !s.obstacles.some((o) => o.z <= 0.6) && seconds < 20; seconds += 1 / 60) step(s, 1 / 60, cfg)
    assert.ok(s.obstacles.filter((o) => o.z < 3).length === 1 && s.distance > 2400 && s.distance < 2500, `${mode} ${seed}: ${s.distance}`)
    if (seed === 1) console.log(`PASS ${mode}: the first obstacle of the very first run comes after ${seconds.toFixed(1)} s`)
  }
}
