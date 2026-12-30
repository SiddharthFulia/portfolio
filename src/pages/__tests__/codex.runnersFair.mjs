// Can Subway Runner and Temple Runner be beaten, and does it mean something?
// Three players run on every level (codex.human.mjs), then a search through all
// moves proves that nothing comes along without a way out (codex.wayOut.mjs).
//
//   node src/pages/__tests__/codex.runnersFair.mjs          two to three minutes
//   node src/pages/__tests__/codex.runnersFair.mjs 20       the search on 20 seeds only

import assert from 'node:assert/strict'
import { runSubway, runTemple } from './codex.human.mjs'
import { replay, wayOut } from './codex.wayOut.mjs'
import * as subway from '../arcade/subway-runner/rules.js'
import * as temple from '../arcade/temple-runner/rules.js'

const ROUNDS = 100, SEEDS = Number(process.argv[2]) || 200, MINUTES = 10
const GAMES = [['subway', runSubway, subway], ['temple', runTemple, temple]]
const least = (schema, more) => ({ ...Object.fromEntries(Object.entries(schema).map(([k, v]) => [k, v.default])), ...more })

console.log(`${ROUNDS} rounds each: won, and how long the middle round lasts`)
for (const [name, run, { DIFFICULTIES, goalOf }] of GAMES) {
  for (const mode of ['Easy', 'Medium', 'Hard']) {
    const cfg = DIFFICULTIES[mode], out = {}
    for (const who of ['random', 'person', 'decent']) {
      const rounds = Array.from({ length: ROUNDS }, (_, i) => run(i + 1, cfg, { who })), won = rounds.filter((r) => r.won !== null)
      assert.ok(rounds.every((r) => (r.won !== null) === (r.s.distance >= goalOf(cfg))), 'won is who has come so far, and only once')
      out[who] = { won: (won.length / ROUNDS) * 100, seconds: rounds.map((r) => r.seconds).sort((a, b) => a - b)[ROUNDS / 2], caught: rounds.filter((r) => r.s.end?.cause === 'monkey').length }
    }
    const { random, person, decent } = out
    console.log(`${name} ${mode.padEnd(6)} ${goalOf(cfg).toLocaleString('en-US')} m   random ${random.won} %, ${random.seconds.toFixed(0)} s   beginner ${person.won} %, ${person.seconds.toFixed(0)} s   practised ${decent.won} %, ${decent.seconds.toFixed(0)} s${name === 'temple' ? `   the monkey ends ${person.caught}` : ''}`)
    if (mode === 'Easy') { assert.ok(person.won >= 80, 'a beginner wins on Easy'); assert.ok(person.seconds >= 120, 'and the middle round lasts two minutes'); assert.ok(random.won <= 15, 'who only hits the keys does not win') }
    if (mode === 'Medium') assert.ok(person.won >= 30 && person.won <= 70, 'Medium is won about every second time')
    if (mode === 'Hard') assert.ok(person.won > 0, 'Hard can be won')
    if (mode !== 'Easy') assert.ok(random.won <= 2, 'but not by hitting the keys')
    assert.ok(decent.won > person.won, 'practice helps')
  }
}

// Every level, Temple Runner also with all that missions can add, and Custom at its closest.
const courses = [
  ...Object.entries(subway.DIFFICULTIES).map(([mode, cfg]) => ['subway', mode, cfg, {}]),
  ['subway', 'Custom, closest', least(subway.CUSTOM_SCHEMA, { spawnInterval: 12, powerupChance: 0 }), {}],
  ...Object.entries(temple.DIFFICULTIES).map(([mode, cfg]) => ['temple', `${mode}, 30 % faster`, cfg, { bonus: temple.MAX_SPEED_BONUS }]),
  ['temple', 'Custom, closest', least(temple.CUSTOM_SCHEMA, { obstacleInterval: 12, turnRate: 1.5, baseSpeed: 400 }), {}],
]
for (const [game, mode, cfg, more] of courses) {
  let latest = 0
  for (let seed = 1; seed <= SEEDS; seed++) {
    const how = { seconds: MINUTES * 60, ...more }, { ok, lost, keys } = wayOut(game, seed, cfg, how)
    assert.ok(ok, `${game} ${mode}, seed ${seed}: nobody gets through`)
    if (seed <= 10) assert.equal(replay(game, seed, cfg, keys, how), how.seconds, 'the way found holds in the engine')
    latest = Math.max(latest, lost)
  }
  assert.ok(latest < 1.6, `${game} ${mode}: one would have to act ${latest} s before`)
  console.log(`PASS ${game} ${mode}: a way out for ${MINUTES} minutes on ${SEEDS} seeds, from every lane up to ${latest.toFixed(2)} s before`)
}
