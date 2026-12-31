// The rules of Farming Sim, without picture or React.
//
//   newFarm(gold)          the farm as it is kept in the browser
//   hourPasses(farm, cfg)  one hour of the farm; true when a new day begins
//   nextFor(farm, i, seed) what this bed needs now: { does, crop, cost, why }
//   work(farm, i, seed)    does it, and says what was done
//   clear(farm, i)  sell(farm)
//   seasonOf(hour)  dayOf(hour)  worth(farm)  hoursLeft(farm, bed)
//   gift(farm, kinds)      seeds for somebody who has nothing left: which ones, or null
//   newName(farm)          the new name when the farm has just earned one, or null

export const COLS = 6, ROWS = 6, BEDS = COLS * ROWS
export const DAY_HOURS = 24
export const SEASON_DAYS = 5

export const CROPS = {
  tomato: { name: 'Tomato', many: 'tomatoes', seed: 8, sell: 22, time: 12, seasons: ['spring', 'summer'] },
  corn: { name: 'Corn', many: 'corn', seed: 12, sell: 36, time: 18, seasons: ['summer'] },
  wheat: { name: 'Wheat', many: 'wheat', seed: 5, sell: 14, time: 8, seasons: ['spring', 'autumn'] },
  pumpkin: { name: 'Pumpkin', many: 'pumpkins', seed: 20, sell: 80, time: 30, seasons: ['autumn'] },
  blueberry: { name: 'Blueberry', many: 'blueberries', seed: 14, sell: 40, time: 20, seasons: ['summer', 'autumn'] },
  carrot: { name: 'Carrot', many: 'carrots', seed: 6, sell: 18, time: 10, seasons: ['spring'] },
  sunflower: { name: 'Sunflower', many: 'sunflowers', seed: 10, sell: 30, time: 14, seasons: ['summer'] },
}
export const CROP_IDS = Object.keys(CROPS)
export const SEASONS = [
  { id: 'spring', name: 'Spring', grow: 1 },
  { id: 'summer', name: 'Summer', grow: 1.2 },
  { id: 'autumn', name: 'Autumn', grow: 0.9 },
  { id: 'winter', name: 'Winter', grow: 0 },
]
const GROWS = { sun: 1, rain: 1, cloud: 0.85 }

// What a farm is called, by the most gold it has held. The last one is the goal.
export const NAMES = [[0, 'Kitchen garden'], [1000, 'Small farm'], [2500, 'Farm'], [5000, 'Large farm'], [10000, 'Estate']]
export const rankOf = (gold) => NAMES.findLastIndex(([n]) => gold >= n)

export const seasonOf = (hour) => SEASONS[Math.floor(hour / DAY_HOURS / SEASON_DAYS) % 4]
export const dayOf = (hour) => (Math.floor(hour / DAY_HOURS) % SEASON_DAYS) + 1
export const yearOf = (hour) => Math.floor(hour / DAY_HOURS / SEASON_DAYS / 4) + 1

export const newFarm = (gold = 50) => ({
  tiles: Array.from({ length: BEDS }, () => ({ kind: 'grass' })),
  inventory: {},
  seeds: { tomato: 5, wheat: 5 },
  gold,
  rank: rankOf(gold),
  hour: 0,
  weather: 'sun',
})

const grow = (bed, weather, season) => {
  if (bed.kind === 'planted') {
    const crop = CROPS[bed.seedId]
    if (!crop) return bed
    let wet = Math.max(0, (bed.wetness || 0) - 0.03)
    if (weather === 'rain') wet = 1
    let progress = (bed.progress || 0) + (wet > 0 && season.grow > 0 ? (3 / crop.time) * season.grow * GROWS[weather] : 0), { stage } = bed
    while (progress >= 1 && stage < 3) { progress -= 1; stage += 1 }
    return { ...bed, wetness: wet, progress: stage >= 3 ? 1 : progress, stage }
  }
  if (bed.kind === 'watered') {
    const wet = weather === 'rain' ? 1 : Math.max(0, (bed.wetness || 1) - 0.02)
    return wet <= 0 ? { kind: 'tilled', wetness: 0 } : { ...bed, wetness: wet }
  }
  return bed.kind === 'tilled' && weather === 'rain' ? { kind: 'watered', wetness: 1 } : bed
}

// The hour that begins still has the weather and the season of the one before.
export function hourPasses(farm, cfg, luck = Math.random) {
  const season = seasonOf(farm.hour), { weather } = farm
  farm.hour += 1
  farm.tiles = farm.tiles.map((bed) => grow(bed, weather, season))
  if (farm.hour % DAY_HOURS) return false
  const roll = luck(), change = Math.min(0.9, 0.45 * cfg.weatherVariance)
  farm.weather = roll >= change ? 'sun' : roll < change / 3 ? 'rain' : 'cloud'
  return true
}

export const worth = (farm) => CROP_IDS.reduce((sum, id) => sum + (farm.inventory[id] || 0) * CROPS[id].sell, 0)
export const hoursLeft = (farm, bed) => {
  const speed = seasonOf(farm.hour).grow * GROWS[farm.weather]
  return speed ? Math.max(1, Math.ceil(((3 - bed.stage - bed.progress) * CROPS[bed.seedId].time) / 3 / speed)) : Infinity
}

export const DRY = 0.3
export function nextFor(farm, i, seed) {
  const bed = farm.tiles[i], crop = CROPS[seed]
  if (bed.kind === 'grass') return { does: 'hoe' }
  if (bed.kind === 'tilled') return { does: 'water' }
  if (bed.kind === 'watered') {
    if (!crop.seasons.includes(seasonOf(farm.hour).id)) return { does: null, crop: seed, why: 'season' }
    const free = farm.seeds[seed] > 0
    if (!free && farm.gold < crop.seed) return { does: null, crop: seed, why: 'gold' }
    return { does: 'plant', crop: seed, cost: free ? 0 : crop.seed }
  }
  if (bed.stage >= 3) return { does: 'harvest', crop: bed.seedId }
  // Watering again is worth it only when little is left in the ground.
  if (!(bed.wetness > DRY)) return { does: 'water', crop: bed.seedId }
  return { does: null, crop: bed.seedId, why: 'grows' }
}

export function work(farm, i, seed) {
  const next = nextFor(farm, i, seed), bed = farm.tiles[i]
  const put = (to) => { farm.tiles = farm.tiles.map((b, j) => (j === i ? to : b)) }
  if (next.does === 'hoe') put({ kind: 'tilled', wetness: 0 })
  else if (next.does === 'water') put({ ...bed, wetness: 1, kind: bed.kind === 'tilled' ? 'watered' : bed.kind })
  else if (next.does === 'plant') {
    if (next.cost) farm.gold -= next.cost
    else farm.seeds = { ...farm.seeds, [seed]: farm.seeds[seed] - 1 }
    put({ kind: 'planted', seedId: seed, stage: 0, progress: 0, wetness: bed.wetness || 0.5, plantedAt: farm.hour })
  } else if (next.does === 'harvest') {
    farm.inventory = { ...farm.inventory, [next.crop]: (farm.inventory[next.crop] || 0) + 1 }
    put({ kind: 'tilled', wetness: 0 })
  }
  return next
}

export function clear(farm, i) {
  if (farm.tiles[i].kind === 'grass') return false
  farm.tiles = farm.tiles.map((b, j) => (j === i ? { kind: 'grass' } : b))
  return true
}

export function sell(farm) {
  const gold = worth(farm)
  farm.gold += gold
  farm.inventory = {}
  return gold
}

// Nothing in the ground, nothing to sell, and no seed that grows now or could be
// paid: a neighbour brings a few, or there would be nothing left to do.
export const GIFT = 5
export function gift(farm, kinds = CROP_IDS.length) {
  const season = seasonOf(farm.hour).id
  if (season === 'winter' || worth(farm) || farm.tiles.some((b) => b.kind === 'planted')) return null
  const now = CROP_IDS.filter((id) => CROPS[id].seasons.includes(season))
  if (now.some((id) => farm.seeds[id] > 0 || (CROP_IDS.indexOf(id) < kinds && farm.gold >= CROPS[id].seed))) return null
  const id = now.find((c) => CROP_IDS.indexOf(c) < kinds) ?? now[0]
  farm.seeds = { ...farm.seeds, [id]: GIFT }
  return id
}

export function newName(farm) {
  const rank = rankOf(farm.gold)
  if (rank <= farm.rank) return null
  farm.rank = rank
  return NAMES[rank][1]
}

// A farm from the browser, or null. Older ones have the same shape.
export function opened(raw) {
  if (!raw || !Array.isArray(raw.tiles) || raw.tiles.length !== BEDS) return null
  const fresh = newFarm(), num = (v, or) => (Number.isFinite(v) ? v : or)
  return {
    ...raw,
    tiles: raw.tiles.map((b) => (b?.kind === 'planted' && !CROPS[b.seedId] ? { kind: 'tilled', wetness: 0 } : b?.kind ? b : { kind: 'grass' })),
    inventory: raw.inventory || {}, seeds: raw.seeds || {}, gold: num(raw.gold, 50), hour: num(raw.hour, 0),
    rank: Math.max(rankOf(num(raw.gold, 0)), Math.min(NAMES.length - 1, num(raw.rank, 0))),
    weather: GROWS[raw.weather] ? raw.weather : fresh.weather,
  }
}
