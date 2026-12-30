// One run through the ruins, without a picture and without React.
//
//   const run = newRun(seed, speedBonus)
//   steer(run, -1 | 1)   jump(run)   slide(run)   run.sprint = true
//   step(run, dt, cfg)
//   for (const e of run.events.splice(0)) …    what has happened since
//
// Distances ahead are `z`: 0 is the runner, a thing at 0 is hit. `gone` is how
// much z lies behind, so `gone + z` is a fixed place on the path.
// `turnIn` counts down to the next corner. While `turnDir` is 0 nobody knows
// yet where that corner goes, or it has been answered already.
import { levelAt } from './rules.js'

export const PACE = 0.02      // z per metre on the score
export const SPAWN_Z = 40     // things appear this far ahead
export const TURN_Z = 6       // a corner can be answered from here on
export const TURN_ROLL = 30   // the shortest way to the next corner, at a turn rate of 1
export const JUMP_S = 0.8
export const SLIDE_S = 0.6

// How near the monkey is, in three steps for eye and ear; the rules know none.
// In play it spends about two thirds of the time below 0.25 and rarely passes 0.6.
export const NEAR = 0.25, CLOSE = 0.45
export const howNear = (monkey) => (monkey > CLOSE ? 'Close' : monkey > NEAR ? 'Near' : 'Far')

const mulberry32 = (a) => () => {
  a |= 0; a = (a + 0x6D2B79F5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const MISSIONS = [
  { id: 'run5000', label: 'Run 5,000 m in one life', target: 5000, kind: 'distance' },
  { id: 'run10000', label: 'Run 10,000 m in one life', target: 10000, kind: 'distance' },
  { id: 'coins50', label: 'Collect 50 coins', target: 50, kind: 'coinCount' },
  { id: 'coins120', label: 'Collect 120 coins', target: 120, kind: 'coinCount' },
  { id: 'gems3', label: 'Pick up 3 gems', target: 3, kind: 'gemCount' },
  { id: 'turn10', label: 'Take 10 corners', target: 10, kind: 'turnCount' },
  { id: 'slide8', label: 'Slide 8 times', target: 8, kind: 'slideCount' },
  { id: 'jump12', label: 'Jump 12 times', target: 12, kind: 'jumpCount' },
]

function threeMissions(rand) {
  const out = [], used = new Set()
  while (out.length < 3) {
    const i = (rand() * MISSIONS.length) | 0
    if (used.has(i)) continue
    used.add(i)
    out.push({ ...MISSIONS[i], progress: 0, done: false })
  }
  return out
}

export function newRun(seed = (Math.random() * 0xffffffff) >>> 0, speedBonus = 0) {
  const rand = mulberry32(seed)
  const missions = threeMissions(rand)
  return {
    rand, seed, speedBonus, missions,
    alive: true, end: null, events: [],
    lane: 1, height: 0, fall: 0, slide: 0,
    obstacles: [], coins: [], gems: [], // { lane, z }, obstacles with type: gap, vine or rock
    turnIn: 40 + rand() * 30, turnDir: 0, spawnIn: 40,
    distance: 0, gone: 0, speed: 260, pace: 0, score: 0, level: 1,
    coinCount: 0, gemCount: 0, turnCount: 0, slideCount: 0, jumpCount: 0,
    monkey: 0.2, sprint: false, sprinting: false, stamina: 1,
  }
}

const free = (run) => run.alive && run.height <= 0.01 && run.slide <= 0

export function steer(run, dir) {
  if (!run.alive) return
  const lane = Math.max(0, Math.min(2, run.lane + dir))
  run.events.push({ type: lane === run.lane ? 'edge' : 'lane', dir })
  run.lane = lane
  if (run.turnDir === 0 || run.turnIn >= TURN_Z || dir !== run.turnDir) return
  run.turnCount += 1
  run.turnDir = 0
  run.monkey = Math.max(0, run.monkey - 0.15)
  run.events.push({ type: 'turned', dir })
}

export function jump(run) {
  if (!free(run)) return
  run.fall = -7
  run.height = 0.001
  run.jumpCount += 1
  run.events.push({ type: 'jump' })
}

export function slide(run) {
  if (!free(run)) return
  run.slide = SLIDE_S
  run.slideCount += 1
  run.events.push({ type: 'slide' })
}

function spawn(run) {
  const r = run.rand(), z = SPAWN_Z
  const lane = (run.rand() * 3) | 0
  if (r < 0.75) {
    const thing = { lane, z, type: r < 0.3 ? 'gap' : r < 0.55 ? 'vine' : 'rock' }
    run.obstacles.push(thing)
    run.events.push({ type: 'spawn', kind: thing.type, thing, at: run.gone + z })
  } else if (r < 0.88) {
    const arc = run.rand() < 0.4
    for (let i = 0; i < 6; i++) {
      const coin = { lane, z: z - i * 2, taken: false, h: arc ? Math.sin((i / 5) * Math.PI) * 1.4 : 0 }
      run.coins.push(coin)
      run.events.push({ type: 'spawn', kind: 'coin', thing: coin, at: run.gone + coin.z })
    }
  } else {
    const gem = { lane, z, taken: false }
    run.gems.push(gem)
    run.events.push({ type: 'spawn', kind: 'gem', thing: gem, at: run.gone + z })
  }
}

// `cause`: gap, rock, vine, corner or monkey.
function end(run, cause) {
  if (!run.alive) return
  run.alive = false
  run.end = { cause, score: run.score }
  run.events.push({ type: 'end', cause })
}

export function step(run, dt, cfg) {
  if (!run.alive) return

  if (run.height > 0 || run.fall !== 0) {
    run.fall += 17.5 * dt
    run.height -= run.fall * dt
    if (run.height < 0) { run.height = 0; run.fall = 0; run.events.push({ type: 'land' }) }
  }
  if (run.slide > 0) run.slide = Math.max(0, run.slide - dt)

  const sprinting = run.sprinting = run.sprint && run.stamina > 0
  run.stamina = sprinting ? Math.max(0, run.stamina - dt * 0.5) : Math.min(1, run.stamina + dt * 0.15)
  if (run.stamina === 0) run.sprint = false // let go and press again
  const speed = run.speed * ((1 + run.speedBonus) * (sprinting ? cfg.sprintBonus : 1))
  run.pace = speed * PACE
  run.distance += speed * dt
  const far = speed * dt * PACE
  run.gone += far
  for (const list of [run.obstacles, run.coins, run.gems]) for (const thing of list) thing.z -= far
  run.spawnIn -= far
  if (run.turnIn > 0) run.turnIn -= far

  if (run.spawnIn <= 0) {
    spawn(run)
    run.spawnIn = cfg.obstacleInterval + run.rand() * 20 - Math.min(12, run.distance / 250)
  }

  if (run.turnIn <= 0) {
    if (run.turnDir !== 0) { end(run, 'corner'); return }
    run.turnDir = run.rand() < 0.5 ? -1 : 1
    run.turnIn = (TURN_ROLL + run.rand() * 25) / Math.max(0.2, cfg.turnRate)
    run.events.push({ type: 'corner', dir: run.turnDir, at: run.gone + run.turnIn })
  }

  run.obstacles = run.obstacles.filter((o) => o.z > -3)
  run.coins = run.coins.filter((c) => c.z > -3 && !c.taken)
  run.gems = run.gems.filter((g) => g.z > -3 && !g.taken)

  for (const o of run.obstacles) {
    if (o.z > 0.6 || o.z < -0.6 || o.lane !== run.lane) continue
    if (o.type === 'gap' && run.height > 0.5) continue
    if (o.type === 'vine' && run.slide > 0) continue
    if (o.type === 'rock' && run.height > 0.7) continue
    end(run, o.type)
    return
  }

  for (const c of run.coins) {
    if (c.lane !== run.lane || c.z <= -0.5 || c.z >= 0.7 || Math.abs(run.height - c.h) >= 0.6) continue
    c.taken = true
    run.coinCount += 1
    run.monkey -= 0.01
    run.events.push({ type: 'coin', thing: c })
  }
  for (const g of run.gems) {
    if (g.lane !== run.lane || g.z <= -0.5 || g.z >= 0.7) continue
    g.taken = true
    run.gemCount += 1
    run.monkey -= 0.1
    run.distance += 25
    run.events.push({ type: 'gem', thing: g })
  }

  // The monkey gains all the time. Tied to the turn rate: corners push it back,
  // and with few of them it would catch everybody within half a minute.
  run.monkey = Math.max(0, Math.min(1, run.monkey + dt * (sprinting ? -0.1 : 0.04 * cfg.turnRate)))
  if (run.monkey >= 0.999) end(run, 'monkey')

  for (const m of run.missions) {
    if (m.done) continue
    m.progress = run[m.kind]
    if (m.progress < m.target) continue
    m.done = true
    run.events.push({ type: 'mission', mission: m })
  }

  run.speed = Math.min(600, cfg.baseSpeed + run.distance * 0.14)

  const level = levelAt(run.distance)
  if (level > run.level) {
    run.level = level
    run.events.push({ type: 'level', level })
  }
  run.score = Math.max(run.score, Math.floor(run.distance))
}
