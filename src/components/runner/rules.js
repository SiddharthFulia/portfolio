// The run itself, without a picture and without React: three lanes, what lies on
// them, what is hit, what counts. Always moved on in steps of 1/60 s, so it plays
// the same on every screen. Metres everywhere; `at` is a place on the way.
//
//   const run = newRun('medium', { seed, practice })
//   goTo(run, 2)  change(run, -1)  jump(run)  slide(run)
//   for (const e of step(run)) …      what happened in this step
//   release(run)                      the practice ends, the run begins
//   revive(run)                       once per run: on from where it ended, with one life
//   run.lives                         a hit takes one ('hurt'), the last one ends the run ('crash')
//   goalOf(level)                     metres after which the run is won ('won'); it goes on all the same
//   step(run, pace)                   pace below 1: the world stands or gathers way. The runner
//                                     still moves, and nothing can be hit
//   clear(run, seconds)               takes away what lies so near ahead
//
// scripts/test-hand-runner.mjs plays it and proves that every row can be passed.

export const STEP = 1 / 60
export const LANE = 2           // metres from lane to lane
export const JUMP_V = 9.5
export const GRAVITY = 22
export const JUMP_S = (2 * JUMP_V) / GRAVITY
export const SLIDE_S = 0.6
export const POWER_S = { shield: 5, magnet: 8 }
export const HURT_S = 1.5        // after a hit the way is free for so long
export const COIN = 50          // points
export const FIRST_S = 2.8      // seconds of free way at the start
const DIVE_V = 20               // a slide asked for in the air pulls down
const EARLY_S = 0.12            // so long a jump is remembered before the ground is there
const WIDE = 0.85               // half the runner and half an obstacle
const CLOSE = 0.5               // so near past an obstacle is noticed
const PULL = 9                  // the magnet takes coins of every lane from so far ahead

// speed, accel and most as they always were. `calm`: seconds between the end of
// one obstacle and the beginning of the next, at every speed.
export const LEVELS = {
  easy:    { label: 'Easy',    speed: 5,  accel: 0.05, most: 18,       calm: 1.0,  trips: 1, lives: 4 },
  medium:  { label: 'Medium',  speed: 8,  accel: 0.10, most: 24,       calm: 0.64, trips: 2, lives: 3 },
  hard:    { label: 'Hard',    speed: 12, accel: 0.18, most: 32,       calm: 0.52, trips: 3, lives: 2 },
  classic: { label: 'Classic', speed: 6,  accel: 0.04, most: Infinity, calm: 0.64, trips: 2, lives: 3 },
}
export const ROOM_BY_HAND = 0.8  // so many seconds more between the rows: an arm is slower than a finger
export const PLACE_M = 400        // metres of each of the three places
/** The run is won after so many metres: `trips` times through all places, back at the first. */
export const goalOf = (level) => LEVELS[level].trips * 3 * PLACE_M

// `reach`: half the length of the thing and half of the runner.
export const KINDS = {
  wall: { odds: 0.40, reach: 2.3 },    // go round it
  low:  { odds: 0.35, reach: 0.55 },   // jump over it
  high: { odds: 0.25, reach: 0.55 },   // slide under it
}
const LOW = 0.5                 // the feet have to be higher than this
const LONGEST = 2 * KINDS.wall.reach

const mulberry32 = (a) => () => {
  a |= 0; a = (a + 0x6D2B79F5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export function newRun(level = 'medium', { seed = (Math.random() * 0xffffffff) >>> 0, practice = false, byHand = practice } = {}) {
  const { speed } = LEVELS[level]
  return {
    level, seed, rand: mulberry32(seed), practice, byHand,
    alive: true, revived: false,
    lane: 1, x: 0, vx: 0,       // the lane it wants, and where it is
    y: 0, vy: 0,                // the height of the feet
    slide: 0, dive: false, early: 0,
    speed, way: 0, from: 0,     // metres run, and those of them that were practice
    coins: 0, score: 0, close: 0,
    shield: 0, magnet: 0,       // seconds left, both at once if they come together
    lives: LEVELS[level].lives, hurt: 0,
    won: false,                 // has been through all places often enough: the run goes on
    next: speed * FIRST_S, id: 0,
    things: [], gold: [], gifts: [],
    events: [],
  }
}

export const metres = (run) => (run.practice ? 0 : run.way - run.from)

export function goTo(run, lane) {
  lane = Math.max(0, Math.min(2, lane))
  if (!run.alive || lane === run.lane) return false
  run.lane = lane
  return true
}
export const change = (run, by) => goTo(run, run.lane + by)

export function jump(run) {
  if (!run.alive) return false
  if (run.y > 0) { run.early = EARLY_S; return false }
  run.slide = 0
  run.vy = JUMP_V
  run.y = 1e-4
  return true
}

export function slide(run) {
  if (!run.alive) return false
  run.early = 0
  if (run.y > 0) { if (run.dive) return false; run.dive = true; run.vy = Math.min(run.vy, -DIVE_V); return true }
  run.slide = SLIDE_S
  return true
}

export function release(run) {
  run.practice = false
  run.from = run.way
  run.next = run.way + run.speed * FIRST_S
}

export function revive(run) {
  if (run.alive || run.revived) return false
  run.alive = run.revived = true
  run.lives = 1
  run.shield = POWER_S.shield
  run.y = run.vy = run.slide = run.early = 0
  run.dive = false
  return true
}

/** How fast the run will be at a place ahead. */
export const speedAt = (run, at) => Math.min(LEVELS[run.level].most, Math.sqrt(run.speed ** 2 + 2 * LEVELS[run.level].accel * Math.max(0, at - run.way)))
/** Metres from one row to the next, for a speed: by time, so that it can be passed at every one. */
export const gapAt = (level, speed, byHand = false) => LONGEST + (LEVELS[level].calm + (byHand ? ROOM_BY_HAND : 0)) * speed
/** So far ahead there are things. */
export const sight = (run) => Math.max(95, run.speed * 3)

/** Free way for so many seconds: after a rest or a hit nobody runs straight into something. */
export function clear(run, seconds) {
  const to = run.way + run.speed * seconds
  for (const o of run.things) if (!o.gone && o.at - o.reach < to) { o.gone = true; o.away = true }
}

export function step(run, pace = 1) {
  const { events } = run
  events.length = 0
  if (!run.alive) return events
  const { accel, most } = LEVELS[run.level]

  // the runner
  run.vx += ((run.lane - 1) * LANE - run.x) * 620 * STEP - run.vx * 41 * STEP
  run.x += run.vx * STEP
  if (run.early > 0) run.early -= STEP
  if (run.y > 0 || run.vy > 0) {
    run.vy -= GRAVITY * STEP
    run.y += run.vy * STEP
    if (run.y <= 0) {
      const hard = run.dive
      run.y = run.vy = 0
      run.dive = false
      events.push({ type: 'land', hard })
      if (hard) run.slide = SLIDE_S
      else if (run.early > 0) { run.early = 0; jump(run); events.push({ type: 'jump' }) }
    }
  }
  if (run.slide > 0) run.slide = Math.max(0, run.slide - STEP)
  if (run.hurt > 0) run.hurt = Math.max(0, run.hurt - STEP * pace)
  for (const kind in POWER_S) if (run[kind] > 0) { run[kind] -= STEP * pace; if (run[kind] <= 0) { run[kind] = 0; events.push({ type: 'spent', kind }) } }

  run.way += run.speed * STEP * pace
  if (run.practice) return events
  run.speed = Math.min(most, run.speed + accel * STEP * pace)
  while (run.next < run.way + sight(run)) lay(run)
  for (const list of [run.things, run.gold, run.gifts]) while (list.length && list[0].at < run.way - 9) list.shift()

  run.score = Math.floor(metres(run)) + run.coins * COIN
  if (pace < 1) return events

  // what it meets
  for (const o of run.things) {
    const far = o.at - run.way, side = Math.abs(run.x - (o.lane - 1) * LANE)
    if (far > 3) break
    if (o.gone || Math.abs(far) >= o.reach) continue
    if (!o.met) {
      o.met = true
      if (side >= WIDE ? side < WIDE + CLOSE : o.kind === 'low' && run.y > LOW && run.y < LOW + 0.28) { run.close += 1; events.push({ type: 'close', by: o }) }
    }
    if (side >= WIDE || (o.kind === 'low' && run.y > LOW) || (o.kind === 'high' && run.slide > 0)) continue
    o.gone = true
    if (run.shield > 0) { events.push({ type: 'saved', from: o }); continue }
    run.lives -= 1
    if (run.lives > 0) { run.hurt = HURT_S; clear(run, HURT_S); events.push({ type: 'hurt', by: o, ...hitOf(run, o, false) }); continue }
    run.alive = false
    events.push({ type: 'crash', into: o, ...hitOf(run, o, true) })
    return events
  }
  for (const c of run.gold) {
    const far = c.at - run.way
    if (far > PULL) break
    if (c.gone) continue
    if (run.magnet > 0 && far > -0.7) c.pull = c.pull || STEP
    if (c.pull) { // on its way to the runner, whatever they do meanwhile
      c.pull += STEP / 0.28
      if (c.pull < 1) continue
    } else if (Math.abs(far) > 0.7 || Math.abs(run.x - (c.lane - 1) * LANE) > 0.75 || Math.abs(run.y - c.y) > 0.9) continue
    c.gone = true
    run.coins += 1
    events.push({ type: 'coin', coin: c })
  }
  for (const g of run.gifts) {
    if (g.gone || Math.abs(g.at - run.way) > 0.9 || Math.abs(run.x - (g.lane - 1) * LANE) > 0.9 || run.y > 1.5) continue
    g.gone = true
    run[g.kind] = POWER_S[g.kind]
    events.push({ type: 'gift', kind: g.kind })
  }
  run.score = Math.floor(metres(run)) + run.coins * COIN
  if (!run.won && metres(run) >= goalOf(run.level)) { run.won = true; events.push({ type: 'won' }) }
  return events
}

// What it does to them: by what it was, by what they were doing, and whether they can
// run on. `side`: where the thing stands (components/arcade/runner/hits.js).
export function hitOf(run, o, over) {
  const off = (o.lane - 1) * LANE - run.x, side = off < 0 ? -1 : 1
  if (!over) return { hit: { low: 'stub', high: 'smack', wall: 'stumble' }[o.kind], side }
  if (Math.abs(off) > 0.45) return { hit: 'side', side }
  if (o.kind !== 'high' && run.slide > 0) return { hit: 'plow', side }
  if (o.kind === 'low') return { hit: run.y > 0 ? 'drop' : 'trip', side }
  return { hit: o.kind === 'high' && run.y <= 0 ? 'flip' : 'splat', side }
}

const kind = (r) => { for (const k in KINDS) { r -= KINDS[k].odds; if (r <= 0) return k } return 'wall' }

// One row: one lane is blocked, or two. A free lane is always left, and what is
// worth taking lies in it, or in an arc over something low.
function lay(run) {
  const { rand } = run, at = run.next, gap = gapAt(run.level, speedAt(run, at), run.byHand)
  const order = [0, 1, 2]
  for (let i = 2; i > 0; i--) { const j = (rand() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]] }
  const blocked = rand() < 0.3 ? 2 : 1, row = order.slice(0, blocked).map((lane) => ({ id: ++run.id, at, lane, kind: kind(rand()), gone: false, met: false }))
  for (const o of row) o.reach = KINDS[o.kind].reach
  run.things.push(...row)
  run.next = at + gap

  if (rand() < gap / 170) {
    const lane = order[blocked], first = rand() < 0.7 ? 'shield' : 'magnet'
    run.gifts.push({ id: ++run.id, at, lane, kind: first, gone: false })
    if (rand() < 0.35) run.gifts.push({ id: ++run.id, at: at + 2.4, lane, kind: first === 'shield' ? 'magnet' : 'shield', gone: false })
    return
  }
  const hurdle = row.find((o) => o.kind === 'low'), arc = hurdle && rand() < 0.4
  const lane = arc ? hurdle.lane : order[blocked + ((rand() * (3 - blocked)) | 0)]
  const n = Math.max(5, Math.min(11, Math.round(gap * 0.6))), long = arc ? run.speed * JUMP_S * 0.86 : Math.min(gap - 4.4, n * 1.6)
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1)
    run.gold.push({ id: ++run.id, lane, at: arc ? at + (k - 0.5) * long : at - 0.8 + k * long, y: arc ? Math.sin(k * Math.PI) * 1.7 : 0, gone: false })
  }
}
