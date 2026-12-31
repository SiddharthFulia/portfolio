// The run itself, without a picture and without React: what lies on the track,
// what is hit, what counts. Distances ahead of the runner (`z`) are in steps of
// 50 m of score; an obstacle is at the runner when its z is 0.
//
//   const run = newRun(seed)      newRun(seed, true): the first thing on the way is one single obstacle
//   changeLane(run, -1)   jump(run)   slide(run)
//   for (const e of step(run, dt, cfg)) …   what happened in this step
import { goalOf, levelAt } from './rules.js'

export const AHEAD = 0.02           // z per metre of score
export const POWER_S = 6            // how long a power-up lasts
export const MOST_S = POWER_S * 2   // and at most, however many of the same kind
export const LAYERS = 2             // of the shield, at most
export const SLIDE_S = 0.6
export const JUMP_V = 6.5
export const GRAVITY = 17.5
const TOP_SPEED = 520
const TIGHT = 5                     // two patterns nearer than this can be a trap
const FAR = 40                      // so far ahead things appear
const REACH = 0.6                   // so far before and behind its middle an obstacle can be hit
const OVER = 0.7                    // so high one is over a low one
const AIR = 0.25                    // lower than this somebody has only just left the ground
const CHANGING_S = 0.1              // so long after a press they are still between two lanes
export const POWERS = ['magnet', 'shield', 'boost']

const mulberry32 = (a) => () => {
  a |= 0; a = (a + 0x6D2B79F5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export const newRun = (seed = (Math.random() * 0xffffffff) >>> 0, easy = false) => ({
  rand: mulberry32(seed),
  seed,
  alive: true,
  lane: 1,          // 0, 1, 2
  by: 1,            // which way the last change of lane went
  changed: 9,       // seconds since then
  jumpH: 0,         // in the units of the coins' `h`: a jump goes up to 1.2
  jumpVy: 0,
  slide: 0,         // seconds left
  obstacles: [],    // { lane, z, type: 'low' | 'high' }
  coins: [],        // { lane, z, h }
  pickups: [],      // { lane, z, type }
  spawnZ: 10,       // how far to go until the next pattern; the first one is at the runner after 2,500 m
  easy,
  distance: 0,
  speed: 220,       // metres of score a second
  score: 0,
  coinCount: 0,
  level: 1,
  won: false,       // has been through all places: the run goes on
  powers: { magnet: 0, shield: 0, boost: 0 }, // the seconds each still has: they go together
  layers: 0,        // of the shield: each takes one hit
  events: [],
})

export const changeLane = (s, by) => {
  const lane = Math.max(0, Math.min(2, s.lane + by))
  if (!s.alive || lane === s.lane) return false
  s.lane = lane
  s.by = by
  s.changed = 0
  return true
}

export const jump = (s) => {
  if (!s.alive || s.jumpH > 0.01 || s.slide > 0) return false
  s.jumpH = 0.001
  s.jumpVy = -JUMP_V
  return true
}

export const slide = (s) => {
  if (!s.alive || s.jumpH > 0.01) return false
  s.slide = SLIDE_S
  return true
}

export const pace = (s) => s.speed * (s.powers.boost > 0 ? 1.25 : 1)

/** What an obstacle does to the runner (runner/hits.js), and on which side it is, or which foot. */
export function hitOf(s, o) {
  const side = s.by < 0 ? -1 : 1, high = s.jumpH > AIR
  if (s.changed < CHANGING_S || o.beside) return { hit: 'side', side }
  if (o.type === 'low') return { hit: s.slide > 0 ? 'plow' : high ? 'drop' : 'trip', side }
  return { hit: o.type === 'high' && !high ? 'flip' : 'splat', side }
}

/** What the runner will hit within so many seconds if nobody does anything more: { o, left } or null. */
export function comes(s, within) {
  const v = pace(s) * AHEAD
  let o = null
  for (const it of s.obstacles) if (it.lane === s.lane && it.z >= -REACH && (!o || it.z < o.z)) o = it
  const from = o ? Math.max(0, (o.z - REACH) / v) : Infinity
  if (from > within || s.powers.shield > from) return null
  for (let t = from; t <= (o.z + REACH) / v; t += 1 / 60) {
    const high = s.jumpH > 0 ? s.jumpH - s.jumpVy * t - (GRAVITY * t * t) / 2 : 0
    if (!(o.type === 'low' ? high > OVER : o.type === 'high' && s.slide > t)) return { o, left: t }
  }
  return null
}

// One of three, rather one that will not be on when the runner gets there.
function offer(s, r) {
  const there = (FAR / AHEAD) / pace(s)
  const weight = POWERS.map((kind) => (s.powers[kind] > there || s.pickups.some((p) => p.type === kind) ? 1 : 4))
  let at = r * (weight[0] + weight[1] + weight[2])
  for (let i = 0; i < 2; i++) { at -= weight[i]; if (at < 0) return POWERS[i] }
  return POWERS[2]
}

export function step(s, dt, cfg) {
  const events = s.events
  events.length = 0

  if (s.jumpH > 0 || s.jumpVy !== 0) {
    s.jumpVy += GRAVITY * dt
    s.jumpH -= s.jumpVy * dt
    if (s.jumpH < 0) { s.jumpH = 0; s.jumpVy = 0; events.push({ type: 'land' }) }
  }
  if (s.slide > 0) s.slide = Math.max(0, s.slide - dt)

  s.changed += dt

  const speed = pace(s), on = speed * dt * AHEAD
  s.distance += speed * dt
  for (const list of [s.obstacles, s.coins, s.pickups]) for (const it of list) it.z -= on
  s.spawnZ -= on
  if (s.spawnZ <= 0) {
    spawn(s, cfg)
    s.spawnZ = cfg.spawnInterval + s.rand() * 20 - Math.min(15, s.distance / 200)
    if (cfg.spawnInterval < 18) s.spawnZ = Math.max(TIGHT, s.spawnZ) // closer than on Hard, only in Custom
  }
  s.obstacles = s.obstacles.filter((o) => o.z > -3)
  s.coins = s.coins.filter((c) => c.z > -3 && !c.taken)
  s.pickups = s.pickups.filter((p) => p.z > -3 && !p.taken)

  for (const o of s.obstacles) {
    if (o.z > REACH || o.z < -REACH) continue
    if (o.lane !== s.lane) { o.beside = true; continue }
    if (o.type === 'low' && s.jumpH > OVER) continue
    if (o.type === 'high' && s.slide > 0) continue
    if (s.powers.shield > 0) {
      s.layers -= 1
      if (!s.layers) s.powers.shield = 0
      events.push({ type: 'saved', from: o, z: o.z, layers: s.layers })
      o.z = -10
      continue
    }
    s.alive = false
    events.push({ type: 'crash', into: o, ...hitOf(s, o) })
    return events // the score before the crash is the final one
  }

  const magnet = s.powers.magnet > 0
  for (const c of s.coins) {
    if (c.z <= -0.5 || c.z >= 0.7 || Math.abs(s.jumpH - c.h) >= 0.6 || (!magnet && c.lane !== s.lane)) continue
    c.taken = true
    s.coinCount += 1
    events.push({ type: 'coin', coin: c, magnet })
  }

  for (const p of s.pickups) {
    if (p.z <= -0.5 || p.z >= 0.7 || p.lane !== s.lane) continue
    p.taken = true
    const { type: kind } = p, again = s.powers[kind] > 0
    s.powers[kind] = Math.min(MOST_S, s.powers[kind] + POWER_S)
    if (kind === 'shield') s.layers = Math.min(LAYERS, s.layers + 1)
    events.push({ type: 'pickup', kind, again })
  }

  for (const kind of POWERS) {
    if (!s.powers[kind]) continue
    s.powers[kind] = Math.max(0, s.powers[kind] - dt)
    if (s.powers[kind]) continue
    if (kind === 'shield') s.layers = 0
    events.push({ type: 'spent', kind })
  }

  s.speed = Math.min(TOP_SPEED, cfg.baseSpeed + s.distance * 0.14)
  s.score = Math.max(s.score, Math.floor(s.distance))
  const level = levelAt(s.distance)
  if (level > s.level) { s.level = level; events.push({ type: 'level', level }) }
  if (!s.won && s.distance >= goalOf(cfg)) { s.won = true; events.push({ type: 'won' }) }
  return events
}

function spawn(s, { coinDensity, powerupChance }) {
  const { rand } = s, r = rand() * (s.easy ? 0.35 : 1), far = FAR
  s.easy = false
  const lane = () => (rand() * 3) | 0
  const block = () => (rand() < 0.5 ? 'low' : 'high')
  const row = (n, coin) => { for (let i = 0; i < Math.max(1, Math.round(n * coinDensity)); i++) s.coins.push(coin(i)) }
  if (r < 0.35) {
    s.obstacles.push({ lane: lane(), z: far, type: block() })
    const beside = lane()
    row(5, (i) => ({ lane: beside, z: far - 10 - i * 2, h: 0 }))
  } else if (r < 0.6) {
    const open = lane()
    for (let l = 0; l < 3; l++) if (l !== open) s.obstacles.push({ lane: l, z: far, type: block() })
    row(4, (i) => ({ lane: open, z: far - i * 2, h: 0 }))
  } else if (r < 1 - powerupChance) {
    const over = lane()
    row(7, (i) => ({ lane: over, z: far - i * 1.5, h: Math.sin((i / 6) * Math.PI) * 1.4 }))
    s.obstacles.push({ lane: over, z: far - 4, type: 'low' })
  } else {
    s.pickups.push({ lane: lane(), z: far, type: offer(s, rand()) })
  }
}
