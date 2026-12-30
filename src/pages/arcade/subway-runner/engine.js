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
export const SLIDE_S = 0.6
export const JUMP_V = 6.5
export const GRAVITY = 17.5
const TOP_SPEED = 520
const TIGHT = 5                     // two patterns nearer than this can be a trap
const POWERS = ['magnet', 'shield', 'boost']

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
  power: null,      // 'magnet' | 'shield' | 'boost'
  powerT: 0,
  events: [],
})

export const changeLane = (s, by) => {
  const lane = Math.max(0, Math.min(2, s.lane + by))
  if (!s.alive || lane === s.lane) return false
  s.lane = lane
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

export const pace = (s) => s.speed * (s.power === 'boost' ? 1.25 : 1)

export function step(s, dt, cfg) {
  const events = s.events
  events.length = 0

  if (s.jumpH > 0 || s.jumpVy !== 0) {
    s.jumpVy += GRAVITY * dt
    s.jumpH -= s.jumpVy * dt
    if (s.jumpH < 0) { s.jumpH = 0; s.jumpVy = 0; events.push({ type: 'land' }) }
  }
  if (s.slide > 0) s.slide = Math.max(0, s.slide - dt)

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
    if (o.z > 0.6 || o.z < -0.6 || o.lane !== s.lane) continue
    if (o.type === 'low' && s.jumpH > 0.7) continue
    if (o.type === 'high' && s.slide > 0) continue
    if (s.power === 'shield') {
      s.power = null
      events.push({ type: 'saved', from: o, z: o.z })
      o.z = -10
      continue
    }
    s.alive = false
    events.push({ type: 'crash', into: o })
    return events // the score before the crash is the final one
  }

  const magnet = s.power === 'magnet'
  for (const c of s.coins) {
    if (c.z <= -0.5 || c.z >= 0.7 || Math.abs(s.jumpH - c.h) >= 0.6 || (!magnet && c.lane !== s.lane)) continue
    c.taken = true
    s.coinCount += 1
    events.push({ type: 'coin', coin: c, magnet })
  }

  for (const p of s.pickups) {
    if (p.z <= -0.5 || p.z >= 0.7 || p.lane !== s.lane) continue
    p.taken = true
    s.power = p.type
    s.powerT = POWER_S
    events.push({ type: 'pickup', kind: p.type })
  }

  if (s.power) {
    s.powerT -= dt
    if (s.powerT <= 0) { events.push({ type: 'spent', kind: s.power }); s.power = null }
  }

  s.speed = Math.min(TOP_SPEED, cfg.baseSpeed + s.distance * 0.14)
  s.score = Math.max(s.score, Math.floor(s.distance))
  const level = levelAt(s.distance)
  if (level > s.level) { s.level = level; events.push({ type: 'level', level }) }
  if (!s.won && s.distance >= goalOf(cfg)) { s.won = true; events.push({ type: 'won' }) }
  return events
}

function spawn(s, { coinDensity, powerupChance }) {
  const { rand } = s, r = rand() * (s.easy ? 0.35 : 1), far = 40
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
    s.pickups.push({ lane: lane(), z: far, type: POWERS[(rand() * 3) | 0] })
  }
}
