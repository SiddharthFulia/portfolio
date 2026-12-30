// Can Farming Sim be beaten? A hundred farms on every level by somebody who only
// presses anywhere, by one who has never played it and by one who knows how it
// works. Then farms that have lost everything: a neighbour helps them on. No
// browser, no build.
//
//   node scripts/test-farming-sim.mjs
//
// Two beds a second at the most, one press in twenty is forgotten. The beginner
// starts with twelve beds, takes six more every minute, and sows what comes to mind.
import assert from 'node:assert/strict'
import { BEDS, CROP_IDS, CROPS, DAY_HOURS, GIFT, NAMES, clear, gift, hourPasses, newFarm, newName, nextFor, opened, seasonOf, sell, work, worth } from '../src/pages/arcade/farming-sim/engine.js'
import { DIFFICULTIES } from '../src/pages/arcade/farming-sim/rules.js'

const FARMS = Number(process.argv[2]) || 100, MINUTES = 30
const dice = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1]
const spell = (s) => (s === undefined ? '-' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`)

function play(who, cfg, seed) {
  const rand = dice(seed * 77), farm = newFarm(cfg.startFunds), came = {}, kinds = CROP_IDS.slice(0, cfg.cropCount), hour = cfg.dayLength / DAY_HOURS
  let part = 0, due = 2, crop = 'tomato', asleep = false
  const season = () => seasonOf(farm.hour).id, any = (list) => list[(rand() * list.length) | 0]
  const anywhere = () => { const r = rand(); if (r < 0.05) sell(farm); else if (r < 0.1) clear(farm, (rand() * BEDS) | 0); else { if (r < 0.2) crop = any(kinds); work(farm, (rand() * BEDS) | 0, crop) } }
  const farmer = (t) => {
    if (season() === 'winter') { sell(farm); asleep = true; return }
    const can = kinds.filter((id) => CROPS[id].seasons.includes(season()) && (farm.seeds[id] > 0 || farm.gold >= CROPS[id].seed))
    if (!can.includes(crop) || rand() < 0.01) { if (can.length) crop = who === 'practised' ? can.sort((a, b) => (CROPS[b].sell - CROPS[b].seed) / CROPS[b].time - (CROPS[a].sell - CROPS[a].seed) / CROPS[a].time)[0] : any(can); due += 1 }
    if (rand() < 1 / 20) return
    const beds = who === 'practised' ? BEDS : Math.min(BEDS, 12 + Math.floor(t / 60) * 6)
    const jobs = Array.from({ length: beds }, (_, i) => [i, nextFor(farm, i, crop).does]).filter(([, does]) => does)
    const job = jobs.find(([, does]) => does === 'harvest') ?? jobs.find(([i, does]) => does === 'water' && farm.tiles[i].seedId) ?? jobs[0]
    if (job) work(farm, job[0], crop)
    if (worth(farm) > 60 ? rand() < 0.2 : !job && worth(farm)) { sell(farm); due += 0.8 }
  }
  for (let t = 0; t < MINUTES * 60; t += 0.05) {
    for (part += asleep ? 0.8 : 0.05; part >= hour; part -= hour) { hourPasses(farm, cfg, rand); gift(farm, cfg.cropCount); if (season() === 'spring') asleep = false }
    if (t >= due) { due = t + 0.5; if (who === 'random') anywhere(); else farmer(t) }
    const name = newName(farm)
    if (name) came[name] = t
  }
  return { farm, came }
}

for (const who of ['random', 'beginner', 'practised']) for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  const all = Array.from({ length: FARMS }, (_, i) => play(who, cfg, i + 1)), when = (n) => all.map((a) => a.came[n]).filter((x) => x !== undefined), share = (n) => (when(n).length / FARMS) * 100
  console.log(who.padEnd(9), mode.padEnd(6), NAMES.slice(1).map(([, n]) => `${n} ${share(n).toFixed(0)} % ${spell(middle(when(n)))}`).join('  '), ` ${middle(all.map((a) => a.farm.gold))} gold after ${MINUTES} minutes`)
  if (who === 'random') assert.ok(share('Estate') < 10, 'but not by pressing anywhere')
  if (who !== 'beginner') continue
  assert.ok(share('Small farm') === 100 && middle(when('Small farm')) < 300, 'the first name comes within five minutes')
  assert.ok(share('Estate') >= (mode === 'Easy' ? 80 : 30), 'and the last one can be reached')
}

// Nobody is ever left with nothing to do: whatever they have lost, a neighbour comes.
for (let hour = 0; hour < DAY_HOURS * 20; hour += 6) for (const kinds of [2, 3, 7]) for (const gold of [0, 4, 7, 11, 13]) {
  const farm = { ...newFarm(gold), seeds: {}, hour }, season = seasonOf(hour).id
  const could = () => CROP_IDS.some((id, i) => CROPS[id].seasons.includes(season) && (farm.seeds[id] > 0 || (i < kinds && farm.gold >= CROPS[id].seed)))
  const before = could(), given = gift(farm, kinds)
  if (season === 'winter') { assert.equal(given, null); continue }
  assert.ok(could(), `${season}, ${gold} gold: something can be sown`)
  assert.equal(Boolean(given), !before, 'only for who needs it')
  if (given) { assert.equal(farm.seeds[given], GIFT); assert.equal(gift(farm, kinds), null, 'and not again') }
}
const rich = opened({ ...newFarm(50), gold: 6200, rank: undefined })
assert.ok(rich.rank === 3 && newName(rich) === null, 'a farm from before has its name at once')
rich.gold = 10
assert.equal(opened(JSON.parse(JSON.stringify(rich))).rank, 3, 'and keeps it when the gold is spent')
console.log('PASS there is always something to sow, and saved farms keep their name')
