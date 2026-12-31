// Can Fishing Sim be beaten? Its goal is the catch book: ten kinds of fish. On
// Easy and Medium all ten, on Hard the five that live there. A hundred logs by
// somebody who only presses anything, by one who has never played it and by one
// who has. No browser, no build.
//
//   node scripts/test-fishing-sim.mjs
//
// The beginner sees everything 250 ms late, turns the reel five times a second at
// the most, takes the wrong side one time in twenty, does not notice one bite in
// twenty, and misses the depth they aim for by a few metres. `holds` is the same
// one, but keeps a side held, and the reel turns by itself.
import assert from 'node:assert/strict'
import { LURES, SPECIES, ZONES, cast, charge, hook, keepCatch, newLog, newSea, reel, reelBack, step, whatBites } from '../src/pages/arcade/fishing-sim/engine.js'
import { DIFFICULTIES } from '../src/pages/arcade/fishing-sim/rules.js'

const LOGS = Number(process.argv[2]) || 100, MINUTES = 90, STEP = 1 / 60
const WHO = { random: null, beginner: { late: 0.25, gap: 0.2, slips: 1 / 20, blind: 1 / 20, off: 0.05 }, holds: { late: 0.25, gap: 0.2, even: true, slips: 0, blind: 1 / 20, off: 0.05 }, practised: { late: 0.2, gap: 0.16, slips: 1 / 60, blind: 1 / 60, off: 0.02 } }
const dice = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1]
const spell = (s) => (s === undefined ? '-' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`)

// Holds until the marker is where they want it.
function aim(sea, cfg, depth) { let t = 0; while (sea.power < depth && t < 3) { charge(sea, cfg, STEP); t += STEP } return t }

function fish(who, cfg, seed, stop) {
  const rand = dice(seed * 131), sea = newSea(rand), log = newLog(), how = WHO[who], came = {}, tries = {}
  let t = 0, due = 1, seen = 0
  const kinds = SPECIES.slice(0, cfg.fishVariety)
  // The kind they still miss and could catch, or else whatever brings most.
  const plan = () => {
    log.lure = LURES.filter((l) => log.xp >= l.xp).at(-1).id
    const can = kinds.filter((s) => { const z = ZONES.find((q) => q.id === s.zone); return log.xp >= z.xp && s.bait <= LURES.find((l) => l.id === log.lure).tier && z.min < cfg.castCeiling })
    const want = can.filter((s) => !log.encyclopedia[s.id]).at(-1) ?? can.at(-1), z = ZONES.find((q) => q.id === want.zone)
    return Math.min(cfg.castCeiling, (z.min + Math.min(z.max, cfg.castCeiling)) / 2 + (rand() + rand() - 1) * (how?.off ?? 0) * 2)
  }
  while (t < MINUTES * 60 && !stop?.(log)) {
    if (sea.phase === 'aim' && t >= due) {
      const depth = how ? plan() : rand() * cfg.castCeiling
      if (!how) log.lure = LURES.filter((l) => log.xp >= l.xp)[(rand() * LURES.filter((l) => log.xp >= l.xp).length) | 0].id
      sea.power = 0; sea.up = 1; t += aim(sea, cfg, depth)
      cast(sea, log); seen = null
    }
    const was = sea.phase, did = step(sea, log, cfg, STEP, rand)
    t += STEP
    if (did === 'bite') due = how ? (rand() < how.blind ? Infinity : t + how.late + rand() * 0.1) : t + rand() * 2
    if (sea.phase === 'hook' && t >= due) { hook(sea); due = t + (how ? how.late : 0.2); seen = sea.biter.species; tries[seen] ??= [0, 0]; tries[seen][0] += 1 } else if (sea.phase === 'reel' && t >= due) {
      const other = sea.side === 'L' ? 'R' : 'L', side = rand() < (how ? how.slips : 0.5) ? other : sea.side
      due = t + (how ? how.gap * (1 + (how.even ? 0 : rand() * 0.2)) : 0.2 + rand() * 0.2)
      if (reel(sea, side) === 'landed') { tries[seen][1] += 1; if (keepCatch(sea, log).first) came[seen] = t; due = t + 2.5 }
    } else if (sea.phase === 'wait') {
      if (!whatBites(sea.target, log, cfg).kinds.length && sea.clock > 2) { reelBack(sea, rand); due = t + 1 }
    }
    if (sea.phase === 'aim' && was !== 'aim') due = t + 1.5
  }
  return { log, came, tries, t }
}
// Everything that lives in a water has to come to the lure now and then, also when
// the rare fish are rarer and the lure is the best one.
for (const [depth, zone] of [[0.15, 'shallow'], [0.45, 'mid'], [0.75, 'deep']]) for (const [mode, cfg] of Object.entries(DIFFICULTIES)) for (const lure of LURES) {
  const kinds = SPECIES.slice(0, cfg.fishVariety).filter((s) => s.zone === zone && s.bait <= lure.tier)
  if (!kinds.length || depth > cfg.castCeiling) continue
  const came = Object.fromEntries(kinds.map((s) => [s.id, 0]))
  for (let i = 0; i < 400; i++) {
    const rand = dice(i * 7 + 1), sea = newSea(rand), log = newLog({ xp: 5000, lure: lure.id })
    sea.power = depth
    cast(sea, log)
    for (let t = 0; t < 60; t += STEP) if (step(sea, log, cfg, STEP, rand) === 'bite') { came[sea.biter.species] += 1; break }
  }
  assert.ok(kinds.every((s) => came[s.id] >= 16), `${mode}, ${zone}, ${lure.name}: ${JSON.stringify(came)} of 400 casts`)
}
console.log('PASS every kind takes at least one cast in twenty-five in its water')

for (const who of Object.keys(WHO)) for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  const kinds = SPECIES.slice(0, cfg.fishVariety)
  const all = Array.from({ length: LOGS }, (_, i) => fish(who, cfg, i + 1, (log) => kinds.every((s) => log.encyclopedia[s.id])))
  const full = all.filter((a) => kinds.every((s) => a.came[s.id] !== undefined)), share = (full.length / LOGS) * 100
  const landed = (some) => { const n = [0, 0]; for (const s of some) for (const a of all) { n[0] += a.tries[s.id]?.[0] ?? 0; n[1] += a.tries[s.id]?.[1] ?? 0 } return n[0] ? (n[1] / n[0]) * 100 : 0 }
  const heavy = kinds.filter((s) => s.weight[1] > 10), first = middle(all.map((a) => Math.min(Infinity, ...Object.values(a.came))))
  console.log(who.padEnd(9), mode.padEnd(6), `the book is full in ${share.toFixed(0)} % after ${spell(middle(full.map((a) => a.t)))}   first fish ${first === Infinity ? '-' : spell(first)}   ${middle(all.map((a) => Object.keys(a.came).length))} kinds   landed ${landed(kinds).toFixed(0)} of 100, of the heavy ones ${landed(heavy).toFixed(0)}`)
  if (who === 'random') assert.ok(share === 0, 'not by pressing anything')
  if (who === 'beginner') {
    assert.ok(share >= (mode === 'Hard' ? 50 : 80), 'the book can be filled')
    const [low, high] = { Easy: [75, 100], Medium: [30, 70], Hard: [5, 60] }[mode]
    assert.ok(landed(heavy) >= low && landed(heavy) <= high && first < 60, 'the heavy ones are hard, not impossible')
  }
}

const sea = newSea(), all = newLog({ xp: 5000, encyclopedia: Object.fromEntries(SPECIES.slice(1).map((s) => [s.id, { count: 1, best: 1 }])) })
sea.biter = { species: 'perch', weight: 1 }
assert.equal(keepCatch(sea, all).full, false, 'one is missing')
sea.biter = { species: 'minnow', weight: 0.1 }
assert.equal(keepCatch(sea, all).full, true, 'the tenth kind fills the book')
assert.equal(keepCatch(sea, all).full, false, 'and that is said once')
console.log('PASS the tenth kind fills the book, once')
