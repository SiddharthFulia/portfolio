// Plays the rules of the Hand Runner without a page:  node scripts/test-hand-runner.mjs
//   1. speed, metres and points are those of the first version
//   2. every row can be passed after every other row, at every speed, by somebody
//      who needs 0.15 s between two moves and never comes closer than 0.05 s
//   3. what is low can be jumped and what hangs can be slid under, at every speed
//   4. a careful player whose moves arrive a quarter of a second late never has to crash
//   5. the small things: a jump asked for early, a slide in the air, the shield, the magnet, lives, the goal,
//      going on once
// Whether people can win it: test-hand-runner-people.mjs. The last hit: test-hand-runner-fall.mjs
import assert from 'node:assert/strict'
import { change, clear, gapAt, goalOf, goTo, HURT_S, jump, KINDS, LANE, LEVELS, metres, newRun, POWER_S, release, revive, slide, step, STEP } from '../src/components/runner/rules.js'

const near = (a, b, share, what) => assert.ok(Math.abs(a - b) <= Math.abs(b) * share, `${what}: ${a} instead of ${b}`)
const speeds = (level) => { const { speed, most } = LEVELS[level], end = Math.min(most, 80); return Array.from({ length: 9 }, (_, i) => speed + ((end - speed) * i) / 8) }

// 1 ── the first version: distance += speed * dt, then speed += accel * dt, 50 points a coin
for (const level in LEVELS) {
  const { speed, accel, most } = LEVELS[level], run = newRun(level, { seed: 1 })
  let was = 0, v = speed, taken = 0
  for (let i = 0; i < 60 * 240; i++) {
    was += v * STEP; v = Math.min(most, v + accel * STEP)
    run.shield = 1
    for (const e of step(run)) if (e.type === 'coin') taken++
  }
  near(metres(run), was, 1e-9, `${level} metres`)
  near(run.speed, v, 1e-9, `${level} speed`)
  assert.equal(run.score, Math.floor(was) + taken * 50)
}
console.log('1  metres, speed and points as before')

// 2 ── all rows after all rows
const rows = []
for (const a of ['wall', 'low', 'high']) for (let l = 0; l < 3; l++) rows.push([[l, a]])
for (const a of ['wall', 'low', 'high']) for (const b of ['wall', 'low', 'high']) for (const free of [0, 1, 2]) { const [l, r] = [0, 1, 2].filter((x) => x !== free); rows.push([[l, a], [r, b]]) }
const copy = (run) => ({ ...run, things: run.things.map((o) => ({ ...o })), gold: [], gifts: [], events: [] })
const WAIT = Math.round(0.15 / STEP)
function passes(level, speed, a, b, lane) {
  const first = newRun(level, { seed: 1 }), gap = gapAt(level, speed), spare = 0.05 * speed
  Object.assign(first, { speed, lives: 1, next: Infinity, lane, x: (lane - 1) * LANE, way: 0 })
  const put = (row, at) => row.map(([l, kind]) => ({ at, lane: l, kind, reach: KINDS[kind].reach + spare, gone: false, met: false }))
  const start = KINDS.wall.reach + spare + 0.01
  first.things = [...put(a, start), ...put(b, start + gap)]
  const end = start + gap + 2.4 + spare
  let open = [first]
  while (open.length) {
    const next = new Map()
    for (const at of open) for (const by of [0, -1, 1]) {
      const run = copy(at)
      if (by && !change(run, by)) continue
      let ok = true
      for (let i = 0; ok && i < WAIT; i++) { step(run); ok = run.alive }
      if (!ok) continue
      if (run.way > end) return true
      next.set(`${run.lane}|${run.x.toFixed(2)}|${run.vx.toFixed(1)}`, run)
    }
    open = [...next.values()]
  }
  return false
}
let tried = 0
for (const level in LEVELS) for (const speed of speeds(level)) for (const a of rows) for (const b of rows) for (let lane = 0; lane < 3; lane++) {
  if (a.some(([l]) => l === lane)) continue
  tried++
  assert.ok(passes(level, speed, a, b, lane), `${level} at ${speed} m/s: ${JSON.stringify(b)} after ${JSON.stringify(a)} from lane ${lane}`)
}
console.log(`2  ${tried.toLocaleString('en')} pairs of rows, all passed by changing lanes alone`)

// 3 ── in its own lane
for (const [kind, move] of [['low', jump], ['high', slide]]) {
  const windows = []
  for (const level in LEVELS) for (const speed of speeds(level)) {
    let good = 0
    for (let early = 0; early < 90; early++) {
      const run = newRun(level, { seed: 1 })
      Object.assign(run, { speed, lives: 1, next: Infinity })
      run.things = [{ at: speed * 1.5, lane: 1, kind, reach: KINDS[kind].reach, gone: false, met: false }]
      for (let i = 0; i < 150 && run.alive; i++) { if (i === early) move(run); step(run) }
      if (run.alive) good++
    }
    windows.push([Math.round(good * STEP * 1000), level, Math.round(speed)])
  }
  windows.sort((a, b) => a[0] - b[0])
  assert.ok(windows[0][0] >= 200, `${kind}: only ${windows[0]} ms`)
  console.log(`3  ${kind}: the moment to ${move.name} is ${windows[0][0]} ms long at least (${windows[0][1]}, ${windows[0][2]} m/s), ${windows.at(-1)[0]} ms at most`)
}

// 4 ── somebody careful, late by 0.25 s, for ten minutes
const LATE = 15
for (const level in LEVELS) for (let seed = 1; seed <= 12; seed++) {
  const run = newRun(level, { seed }), due = []
  let wish = 1, last = -99
  for (let i = 0; i < 60 * 600; i++) {
    // looks at where the move will arrive
    const at = run.way + run.speed * LATE * STEP
    const ahead = run.things.filter((o) => o.at + o.reach > at - 0.3)
    const row = ahead.length ? ahead.filter((o) => o.at === ahead[0].at) : []
    if (row.length && i - last > 9) {
      const free = [0, 1, 2].filter((l) => !row.some((o) => o.lane === l))
      const to = free.sort((a, b) => Math.abs(a - wish) - Math.abs(b - wish))[0]
      // never through a wall that is still beside the runner
      const beside = run.things.some((o) => Math.abs(o.at - at) < o.reach + 0.05 * run.speed && o.at < row[0].at && Math.abs(o.lane - to) < Math.abs(wish - to))
      if (to !== wish && !beside) { wish = to; last = i; due.push([i + LATE, to]) }
    }
    while (due.length && due[0][0] === i) goTo(run, due.shift()[1])
    for (const e of step(run)) assert.ok(e.type !== 'crash' && e.type !== 'hurt', `${level}, seed ${seed}: hit after ${Math.round(metres(run))} m`)
  }
  if (seed === 1) console.log(`4  ${level}: ten minutes, ${Math.round(metres(run)).toLocaleString('en')} m, ${run.coins} coins, ${run.speed.toFixed(1)} m/s at the end`)
}

// 5 ── the small things
{
  const free = () => Object.assign(newRun('medium', { seed: 3 }), { next: Infinity })
  let run = free()
  jump(run)
  let i = 0, high = 0
  while (run.y > 0) { step(run); high = Math.max(high, run.y); i++ }
  near(high, 9.5 ** 2 / 44, 0.05, 'height of a jump')
  run = free(); jump(run)
  for (let k = 0; k < i - 5; k++) step(run)
  assert.equal(jump(run), false)
  const heard = []
  for (let k = 0; k < 8; k++) heard.push(...step(run).map((e) => e.type))
  assert.deepEqual(heard, ['land', 'jump'])
  run = free(); jump(run)
  for (let k = 0; k < 20; k++) step(run)
  slide(run)
  let k = 0
  while (run.y > 0) { step(run); k++ }
  assert.ok(k < 9 && run.slide > 0, `a slide in the air is down after ${k} steps`)
  jump(run)
  assert.ok(run.slide === 0 && run.y > 0, 'a jump breaks off a slide')
  run = newRun('medium', { seed: 5 })
  while (run.alive) step(run)
  const { score } = run
  assert.ok(revive(run) && run.shield === POWER_S.shield && run.score === score)
  for (let n = 0; n < 60 * 4; n++) { step(run); assert.ok(run.alive) }
  while (run.alive) step(run)
  assert.equal(revive(run), false)
  run = newRun('medium', { seed: 8 })
  const told = [], { lives } = LEVELS.medium
  while (run.alive) for (const e of step(run)) if (e.type === 'hurt' || e.type === 'crash') told.push([e.type, run.lives, run.way])
  assert.deepEqual(told.map(([type, left]) => `${type} ${left}`), [...Array.from({ length: lives - 1 }, (_, n) => `hurt ${lives - 1 - n}`), 'crash 0'], 'every hit takes a life, the last one ends the run')
  assert.ok(told[1][2] - told[0][2] > LEVELS.medium.speed * HURT_S, 'nothing is hit right after a hit')
  // what it does to them depends on what it was and on what they were doing
  for (const [kind, doing, over, on] of [
    ['low', {}, 'trip', 'stub'], ['low', { slide: 0.4 }, 'plow', 'stub'], ['low', { y: 0.3, vy: -6 }, 'drop', 'stub'],
    ['high', {}, 'flip', 'smack'], ['high', { y: 0.8 }, 'splat', 'smack'], ['wall', {}, 'splat', 'stumble'], ['wall', { slide: 0.4 }, 'plow', 'stumble'],
    ['wall', { x: 0.8 }, 'side', 'stumble'], ['low', { x: -0.8 }, 'side', 'stub'],
  ]) for (const lives of [1, 2]) {
    run = newRun('medium', { seed: 8 })
    const { reach } = KINDS[kind]
    Object.assign(run, { lives, next: Infinity, things: [{ at: run.way + reach + 0.05, lane: 1, kind, reach, gone: false, met: false }] }, doing)
    const e = step(run).find((o) => o.hit) ?? step(run).find((o) => o.hit)
    assert.equal(e?.hit, lives > 1 ? on : over, `${kind}, ${JSON.stringify(doing)}, ${lives} lives`)
    if (doing.x) assert.equal(e.side, -Math.sign(doing.x), 'the thing stands on the other side')
  }
  run = newRun('easy', { seed: 8 })
  const wins = []
  while (metres(run) < goalOf('easy') + 900) { run.shield = 1; for (const e of step(run)) if (e.type === 'won') wins.push(metres(run)) }
  assert.ok(wins.length === 1 && wins[0] >= goalOf('easy') && wins[0] < goalOf('easy') + 1 && run.alive, 'the goal is reached once, and the run goes on')
  run = newRun('easy', { seed: 5, practice: true })
  for (let n = 0; n < 600; n++) step(run)
  assert.ok(run.things.length === 0 && run.score === 0 && run.speed === LEVELS.easy.speed)
  release(run)
  step(run)
  assert.ok(run.things[0].at - run.way > run.speed * 2.6, 'free way after the practice')
  run = newRun('medium', { seed: 5 })
  run.things = []; run.gifts = []; run.next = Infinity
  run.gold = [0, 1, 2].flatMap((lane) => [30, 34].map((at) => ({ id: at * 3 + lane, lane, at, y: lane === 2 ? 1.7 : 0, gone: false })))
  run.magnet = POWER_S.magnet; run.shield = 1
  const over = []
  for (let n = 0; n < 60 * 11; n++) for (const e of step(run)) if (e.type === 'spent') over.push(e.kind)
  assert.equal(run.coins, 6, 'the magnet takes the coins of all lanes, and those in the air')
  assert.deepEqual(over, ['shield', 'magnet'], 'both powers run at the same time, each to its own end')
  const gifts = { shield: 0, magnet: 0, both: 0 }
  let m = 0
  for (let seed = 0; seed < 40; seed++) { run = newRun('medium', { seed }); for (let n = 0; n < 60 * 120; n++) { run.shield = Math.max(run.shield, 0.1); for (const e of step(run)) if (e.type === 'gift') { gifts[e.kind]++; if (run.magnet > 0 && run.shield > 0.2) gifts.both++ } } m += metres(run) }
  console.log(`5  early jumps, dives, the shield, going on once, the practice; ${gifts.shield} shields and ${gifts.magnet} magnets, ${gifts.both} times both at once, on ${Math.round(m / 1000)} km in the middle lane`)
}
// 6 ── a hand goes missing in the middle of a run: the world glides to a stop, waits, and starts again
{
  let rests = 0
  for (const level of Object.keys(LEVELS)) for (let seed = 1; seed <= 60; seed++) {
    const run = newRun(level, { seed })
    for (let n = 0; n < seed * 37; n++) { run.shield = 1; step(run) }
    run.shield = 0
    run.lives = 1
    let pace = 1
    for (let n = 0; n < 60; n++) { pace = Math.max(0, pace - STEP / 0.45); step(run, pace) }
    const { way, score } = run, to = run.lane === 2 ? 1 : run.lane + 1
    goTo(run, to)
    for (let n = 0; n < 60; n++) step(run, 0)
    assert.ok(run.alive && run.way === way && run.score === score, 'the world stands')
    near(run.x, (to - 1) * LANE, 0.02, 'the runner still changes lane')
    clear(run, 1.3)
    for (let n = 0; n < 60 * 1.2; n++) { pace = Math.min(1, pace + STEP / 0.6); step(run, pace); assert.ok(run.alive, `${level}, seed ${seed}: hit ${n} steps after the rest`) }
    rests++
  }
  console.log(`6  ${rests} rests: the world stands, the runner still moves, 1.2 s of free way after it`)
}
console.log('all good')
