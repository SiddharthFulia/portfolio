// Can Idle Miner be beaten? Its nine goals, a hundred mines on every level: by
// somebody who strikes and presses any room, by one who has never played it and
// always buys the dearest thing they can pay, and by one who works out what pays
// back first. Nobody can be stuck: every stroke brings gold. No browser, no build.
//
//   node scripts/test-idle-miner.mjs
//
// Three strokes a second for ten minutes. After that they look in once an hour
// while they are awake, sixteen hours a day, and the mine digs on by itself.
import assert from 'node:assert/strict'
import { ACHIEVEMENTS, TIERS, buy, costOf, gainNow, newMine, perSecond, perSwing, prestige, reached, swing, tick } from '../src/pages/arcade/idle-miner/engine.js'
import { DIFFICULTIES } from '../src/pages/arcade/idle-miner/rules.js'

const MINES = Number(process.argv[2]) || 100, DAYS = 30, HOUR = 3600, DAY = 24 * HOUR
const dice = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1]
const spell = (s) => (s === undefined ? '-' : s < HOUR ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : s < DAY ? `${(s / HOUR).toFixed(1)} h` : `${(s / DAY).toFixed(1)} days`)

function dig(who, cfg, seed) {
  const rand = dice(seed * 53), m = newMine(cfg.startGold), came = {}
  const open = (i) => i === 0 || m.owned[TIERS[i].id] > 0 || m.owned[TIERS[i - 1].id] > 0
  const price = (i) => costOf(TIERS[i], m.owned[TIERS[i].id] || 0, cfg.costMult)
  const shop = () => {
    for (let n = 0; n < 200; n++) {
      const can = TIERS.map((_, i) => i).filter(open)
      const pick = who === 'practised' ? can.sort((a, b) => price(a) / TIERS[a].cps - price(b) / TIERS[b].cps).find((i) => price(i) <= m.gold) : can.filter((i) => price(i) <= m.gold).at(-1)
      if (pick === undefined) return
      buy(m, TIERS[pick].id, cfg)
    }
  }
  // Any key of the mine: the rock, or one of the twelve rooms if it is open.
  const press = () => { const i = (rand() * 24) | 0; if (i >= 12) swing(m); else if (open(i)) buy(m, TIERS[i].id, cfg) }
  const note = (t) => { for (const a of reached(m, t)) came[a.id] = t }
  for (let t = 0; t < 600; t += 1 / 3) {
    tick(m, 1 / 3)
    if (who === 'random') press(); else if (rand() > 1 / 20) { swing(m); if (rand() < 0.3) shop() }
    note(t)
  }
  for (let t = 600 + rand() * HOUR; t < DAYS * DAY && Object.keys(came).length < ACHIEVEMENTS.length; t += HOUR) {
    tick(m, HOUR); note(t)
    if (t % DAY > 16 * HOUR) continue
    if (who === 'random') { for (let n = 0; n < 90; n++) press() } else {
      if (gainNow(m, cfg) >= Math.max(1, m.prestigeMult / 2)) { prestige(m, cfg); note(t); for (let n = 0; n < 60; n++) swing(m) }
      shop()
    }
    note(t)
  }
  return came
}

for (const who of ['random', 'beginner', 'practised']) for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  const all = Array.from({ length: MINES }, (_, i) => dig(who, cfg, i + 1)), when = (id) => all.map((c) => c[id]).filter((x) => x !== undefined), full = all.filter((c) => Object.keys(c).length === ACHIEVEMENTS.length).length
  console.log(who.padEnd(9), mode.padEnd(6), `all nine ${((full / MINES) * 100).toFixed(0)} % in ${DAYS} days   `, ACHIEVEMENTS.slice(1).map((a) => `${a.name} ${spell(middle(when(a.id)))}`).join('  '))
  if (who !== 'beginner') continue
  assert.ok(when('thousand').length === MINES && middle(when('thousand')) < 300, 'three goals within five minutes')
  assert.ok(full >= MINES * (mode === 'Easy' ? 0.8 : 0.3), 'and all of them can be reached')
}

for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  const m = newMine(0)
  assert.ok(perSecond(m) === 0 && perSwing(m) >= 1)
  let strokes = 0
  while (!buy(m, 'wooden', cfg)) { swing(m); strokes += 1 }
  assert.equal(strokes, TIERS[0].base, `${mode}: with nothing at all, the first pickaxe is fifteen strokes away`)
}
console.log('PASS with nothing at all, the first pickaxe is fifteen strokes away')
