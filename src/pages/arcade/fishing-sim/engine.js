// The rules of the fishing game, without a picture. Depth runs from 0 to 1 (100 m),
// x over a stretch of sea 900 wide.
//
//   newLog(raw)                       what is kept: xp, casts, encyclopedia, lure
//   whatBites(depth, log, cfg)  → { zone, open, kinds }   who would take this lure there
//   newSea()                          phase: aim, wait, hook, reel, done
//   charge(sea, cfg, dt)              while one holds: sea.power goes up and down
//   cast(sea, log)   hook(sea)   reel(sea, 'L' or 'R') → wrong, near, landed
//   step(sea, log, cfg, dt) → bite, missed, snapped, slack or undefined
//   keepCatch(sea, log) → { species, weight, xp, first, full, heaviest, opened }
export const WIDE = 900
const STEER = 0.05, HIGH = 436.8 // how high the water is where `near` is measured

export const ZONES = [
  { id: 'shallow', name: 'Shallow', min: 0, max: 0.3, xp: 0 },
  { id: 'mid', name: 'Mid Water', min: 0.3, max: 0.6, xp: 80 },
  { id: 'deep', name: 'Deep Sea', min: 0.6, max: 0.9, xp: 300 },
  { id: 'abyss', name: 'Abyss', min: 0.9, max: 1, xp: 900 },
]
// Who is there first takes the lure: in one water all swim about equally fast, or
// the slow ones would never be caught.
export const SPECIES = [
  { id: 'minnow', name: 'Minnow', zone: 'shallow', speed: 54, weight: [0.05, 0.2], xp: 5, bait: 1 },
  { id: 'perch', name: 'Perch', zone: 'shallow', speed: 54, weight: [0.4, 1.2], xp: 12, bait: 1 },
  { id: 'bass', name: 'Bass', zone: 'mid', speed: 46, weight: [1.5, 4.2], xp: 25, bait: 2 },
  { id: 'trout', name: 'Trout', zone: 'mid', speed: 50, weight: [1, 3.5], xp: 22, bait: 2 },
  { id: 'catfish', name: 'Catfish', zone: 'mid', speed: 50, weight: [4, 12], xp: 40, bait: 2 },
  { id: 'tuna', name: 'Tuna', zone: 'deep', speed: 70, weight: [20, 80], xp: 80, bait: 3 },
  { id: 'swordfish', name: 'Swordfish', zone: 'deep', speed: 76, weight: [60, 180], xp: 120, bait: 3 },
  { id: 'grouper', name: 'Grouper', zone: 'deep', speed: 68, weight: [30, 100], xp: 95, bait: 3 },
  { id: 'shark', name: 'Shark', zone: 'deep', speed: 74, weight: [80, 400], xp: 200, bait: 4 },
  { id: 'anglerfish', name: 'Anglerfish', zone: 'abyss', speed: 20, weight: [3, 8], xp: 300, bait: 4 },
]
export const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((s) => [s.id, s]))
export const LURES = [
  { id: 'basic', name: 'Basic', tier: 1, xp: 0, pull: 1 },
  { id: 'spinner', name: 'Spinner', tier: 2, xp: 100, pull: 1.3 },
  { id: 'jig', name: 'Jig', tier: 3, xp: 400, pull: 1.6 },
  { id: 'deep', name: 'Deep-Sea', tier: 4, xp: 1200, pull: 2 },
]
export const HOOK_TIME = 0.5
export const DONE_TIME = 2

const lureOf = (log) => LURES.find((l) => l.id === log.lure) ?? LURES[0]
export const zoneAt = (depth) => ZONES.find((z) => depth >= z.min && depth < z.max) ?? ZONES[3]
export const newLog = (raw) => ({ xp: 0, casts: 0, encyclopedia: {}, lure: 'basic', ...raw })

const takers = (depth, log, cfg) => SPECIES.slice(0, cfg.fishVariety).filter((s) => {
  const z = ZONES.find((q) => q.id === s.zone)
  return depth >= z.min && depth <= z.max && s.bait <= lureOf(log).tier
})
export const whatBites = (depth, log, cfg) => {
  const zone = zoneAt(depth), open = log.xp >= zone.xp
  return { zone, open, kinds: open ? takers(depth, log, cfg).filter((s) => s.zone === zone.id) : [] }
}

export const newSea = (luck = Math.random) => ({ phase: 'aim', power: 0, up: 1, target: 0, depth: 0, x: WIDE * (0.4 + luck() * 0.2), fish: [], biter: null, clock: 0, tension: 0.4, distance: 100, side: 'L' })
const over = (sea, luck) => { Object.assign(sea, newSea(luck)) }

export function charge(sea, cfg, dt) {
  sea.power += sea.up * dt * 0.9
  const most = Math.min(1, cfg.castCeiling)
  if (sea.power > most) { sea.power = most; sea.up = -1 } else if (sea.power < 0) { sea.power = 0; sea.up = 1 }
}
export function cast(sea, log) {
  if (sea.phase !== 'aim') return false
  Object.assign(sea, { phase: 'wait', target: sea.power, depth: 0, fish: [], biter: null, clock: 0 })
  log.casts += 1
  return true
}
export const reelBack = (sea, luck = Math.random) => over(sea, luck)

function spawn(sea, log, cfg, luck) {
  const kinds = takers(sea.target, log, cfg)
  if (!kinds.length) return
  // The most valuable fish of a water is its rare one: the difficulty sets how rare.
  const top = Math.max(...kinds.map((s) => s.xp)), often = (s) => (kinds.length > 1 && s.xp === top ? 0.4 * cfg.rareFishRate : 1)
  let roll = luck() * kinds.reduce((n, s) => n + often(s), 0)
  const s = kinds.find((k) => (roll -= often(k)) < 0) ?? kinds[0], left = luck() < 0.5
  sea.fish.push({ n: luck(), species: s.id, x: left ? -40 : WIDE + 40, depth: sea.target + (luck() - 0.5) * 0.06, vx: (left ? 1 : -1) * s.speed * (0.8 + luck() * 0.5), interest: 0, weight: s.weight[0] + luck() * (s.weight[1] - s.weight[0]) })
}

export function step(sea, log, cfg, dt, luck = Math.random) {
  sea.clock += dt
  if (sea.phase === 'wait') {
    sea.depth = Math.min(sea.target, sea.depth + dt * 0.35)
    if (sea.depth >= sea.target && sea.fish.length < 6 && log.xp >= zoneAt(sea.depth).xp) spawn(sea, log, cfg, luck)
    const lure = lureOf(log)
    let bite
    sea.fish = sea.fish.filter((f) => {
      const s = SPECIES_BY_ID[f.species]
      f.x += f.vx * dt
      const dx = sea.x - f.x, far = Math.hypot(dx, (sea.target - f.depth) * HIGH)
      if (far < 120 && s.bait <= lure.tier) {
        f.interest += dt * lure.pull * 0.7
        f.vx = f.vx * (1 - STEER) + Math.sign(dx) * s.speed * STEER
        if (far < 22 && f.interest > 0.9 && !bite) bite = f
        return true
      }
      f.interest = Math.max(0, f.interest - dt * 0.2)
      return f.x > -60 && f.x < WIDE + 60
    })
    if (bite) { sea.phase = 'hook'; sea.biter = bite; sea.clock = 0; return 'bite' }
  } else if (sea.phase === 'hook') {
    if (sea.clock >= HOOK_TIME) { over(sea, luck); return 'missed' }
  } else if (sea.phase === 'reel') {
    sea.tension = Math.max(0, sea.tension + (dt * 0.35 * Math.min(1.3, 0.5 + sea.biter.weight / 25)) / cfg.lineStrength)
    if (sea.tension > 1) { over(sea, luck); return 'snapped' }
    if (sea.tension < 0.05 && sea.distance > 30) { over(sea, luck); return 'slack' }
  } else if (sea.phase === 'done' && sea.clock >= DONE_TIME) over(sea, luck)
}

export function hook(sea) {
  if (sea.phase !== 'hook') return false
  Object.assign(sea, { phase: 'reel', tension: 0.45, distance: 100, side: 'L', clock: 0 })
  return true
}
export function reel(sea, side) {
  if (sea.phase !== 'reel') return null
  if (side !== sea.side) { sea.tension = Math.min(1, sea.tension + 0.15); return 'wrong' }
  sea.distance = Math.max(0, sea.distance - 8)
  sea.tension = Math.max(0, sea.tension - 0.06)
  sea.side = side === 'L' ? 'R' : 'L'
  if (sea.distance > 0) return 'near'
  Object.assign(sea, { phase: 'done', clock: 0 })
  return 'landed'
}
export function keepCatch(sea, log) {
  const { species, weight } = sea.biter, s = SPECIES_BY_ID[species], had = log.encyclopedia[species], before = log.xp
  log.xp += s.xp
  log.encyclopedia = { ...log.encyclopedia, [species]: { count: (had?.count ?? 0) + 1, best: Math.max(had?.best ?? 0, weight), zone: s.zone } }
  return { species, weight, xp: s.xp, first: !had, full: !had && SPECIES.every((q) => log.encyclopedia[q.id]), heaviest: Boolean(had) && weight > had.best, opened: [...ZONES, ...LURES].filter((o) => o.xp > before && o.xp <= log.xp).map((o) => o.name) }
}
