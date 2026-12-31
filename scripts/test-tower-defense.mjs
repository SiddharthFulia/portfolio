// Plays Tower Defense (src/pages/arcade/tower-defense/engine.js) without a browser:
// what has to hold, and whether people reach the goal, a line each.
//
//   node scripts/test-tower-defense.mjs
import { COLS, DT, PATH, ROWS, TOWERS, build, callWave, costOf, isFree, newGame, sell, step, upgrade } from '../src/pages/arcade/tower-defense/engine.js'
import { DIFFICULTIES } from '../src/pages/arcade/tower-defense/rules.js'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more && ` (${more})`}`) }
const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647
const TYPES = Object.keys(TOWERS), ALL = Array.from({ length: COLS * ROWS }, (_, i) => [i % COLS, Math.floor(i / COLS)])

{
  const s = newGame({ ...DIFFICULTIES.Easy, goal: 2, startGold: 4000 }), told = []
  for (const [c, r] of [[4, 4], [8, 6], [11, 8], [4, 3], [8, 5], [11, 7]]) build(s, c, r, 'arrow')
  callWave(s)
  while (s.wave < 4 && !s.over) step(s, (what) => told.push(what))
  ok('the goal is told once, and the next wave comes all the same', told.filter((what) => what === 'goal').length === 1 && s.won && s.wave === 4)
}
{
  const s = newGame(DIFFICULTIES.Hard)
  callWave(s)
  while (!s.over) step(s)
  ok('without a tower the castle falls', !s.won && s.lives === 0)
}
{
  const s = newGame(DIFFICULTIES.Medium), t = build(s, 4, 4, 'arrow'), paid = 180 - s.gold, back = sell(s, t)
  ok('a tower sold gives back 65 %, and nothing stands on the road', paid === costOf(s, 'arrow', 0) && back === Math.floor(paid * 0.65) && !build(s, ...PATH[5], 'arrow') && isFree(s, 4, 4))
}

/* ── People ──────────────────────────────────────────
 * They do one thing every second and a half. The beginner builds any tower it can pay at
 * any place beside the road and improves one now and then; one in ten towers stands too
 * far away. The practised one looks for the bends, where a tower reaches much of the
 * road, sees to it that there is frost and something against groups, and would sooner
 * improve than build once five towers stand. `random` builds anywhere on the map.
 * Nobody calls a wave early.                                                        */
const seen = (c, r, range) => PATH.filter(([a, b]) => Math.hypot(a - c, b - r) <= range).length
const beside = ALL.filter(([c, r]) => PATH.some(([a, b]) => Math.max(Math.abs(a - c), Math.abs(b - r)) === 1))
const some = (list, any) => list[Math.floor(any() * list.length)]
const HANDS = {
  random(s, any) {
    const what = Math.floor(any() * 4), [c, r] = some(ALL, any), t = some(s.towers, any)
    if (what === 0) build(s, c, r, some(TYPES, any)); else if (what === 1) { if (t) upgrade(s, t) } else if (what === 2) { if (t) sell(s, t) } else callWave(s)
  },
  beginner(s, any, plan) {
    plan.next ??= any() < 0.35 && s.towers.some((t) => t.tier < 2) ? { up: some(s.towers.filter((t) => t.tier < 2), any) } : { type: some(TYPES, any) }
    if ('up' in plan.next) { if (!plan.next.up || upgrade(s, plan.next.up)) plan.next = null; return }
    if (s.gold < costOf(s, plan.next.type, 0)) return
    const all = (places) => places.filter(([a, b]) => isFree(s, a, b)), near = any() < 0.1 ? [] : all(beside), at = some(near.length ? near : all(ALL), any)
    if (!at) { plan.next = { up: s.towers.find((t) => t.tier < 2) }; return }
    const [c, r] = at
    build(s, c, r, plan.next.type); plan.next = null
  },
  practised(s, any, plan) {
    const has = (type) => s.towers.filter((t) => t.type === type).length
    plan.next ??= s.towers.length >= 5 && any() < 0.7 && s.towers.some((t) => t.tier < 2)
      ? { up: s.towers.filter((t) => t.tier < 2).sort((a, b) => seen(b.c, b.r, 3.4) + b.tier * 3 - seen(a.c, a.r, 3.4) - a.tier * 3)[any() < 0.05 ? s.towers.filter((t) => t.tier < 2).length - 1 : 0] }
      : { type: has('arrow') < 2 ? 'arrow' : !has('frost') ? 'frost' : has('cannon') < 2 ? 'cannon' : some(['arrow', 'cannon', 'lightning', 'lightning'], any) }
    if ('up' in plan.next) { if (!plan.next.up || upgrade(s, plan.next.up)) plan.next = null; return }
    if (s.gold < costOf(s, plan.next.type, 0)) return
    const { range } = TOWERS[plan.next.type].tiers[0], places = beside.filter(([a, b]) => isFree(s, a, b)).map(([a, b]) => [seen(a, b, range) + any() * 2, a, b]).sort((a, b) => b[0] - a[0])
    if (!places.length) { plan.next = { up: s.towers.find((t) => t.tier < 2) }; return }
    const [, c, r] = places[any() < 0.05 ? Math.floor(any() * places.length) : Math.floor(any() * Math.min(3, places.length))]
    build(s, c, r, plan.next.type); plan.next = null
  },
}
function person(cfg, who, seed) {
  const any = dice(seed * 7919), s = newGame(cfg, dice(seed * 104729)), plan = {}
  for (let n = 1; !s.over && !s.won; n++) {
    if (n % Math.round(1.5 / DT) === 0) HANDS[who](s, any, plan)
    if (!s.wave && n > 12 / DT) callWave(s)
    step(s)
  }
  return s
}
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1], ROUNDS = 100
for (const [mode, who, least, most] of [['Easy', 'beginner', 80, 100], ['Medium', 'practised', 30, 70], ['Hard', 'practised', 1, 100]]) {
  if (process.argv[2] && process.argv[2] !== mode) continue
  const cfg = DIFFICULTIES[mode], won = {}
  for (const one of Object.keys(HANDS)) {
    const all = Array.from({ length: ROUNDS }, (_, i) => person(cfg, one, i + 1))
    won[one] = all.filter((s) => s.won).length
    console.log(`     ${mode}, ${cfg.goal} waves: ${one} wins ${won[one]} of ${ROUNDS}, wave ${middle(all.map((s) => s.wave))} and ${Math.round(middle(all.map((s) => s.time)))} s in the middle`)
  }
  ok(`${mode}: the ${who} player wins ${least} to ${most} of 100, any move at all 10 at most`, won[who] >= least && won[who] <= most && won.random <= 10)
}
console.log(failed ? `${failed} failed` : 'all good')
process.exit(failed ? 1 : 0)
