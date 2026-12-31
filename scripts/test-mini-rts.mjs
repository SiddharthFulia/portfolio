// Plays Mini RTS (src/pages/arcade/mini-rts/engine.js) without a browser: what has to
// hold, and whether people win their battles, a line each.
//
//   node scripts/test-mini-rts.mjs [Easy|Medium|Hard]
import { BUILDINGS, COLS, ROWS, TILE, UNITS, build, canBuild, newBattle, order, people, step, train, whyNot } from '../src/pages/arcade/mini-rts/engine.js'
import { DIFFICULTIES } from '../src/pages/arcade/mini-rts/rules.js'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more && ` (${more})`}`) }
const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647
const some = (list, any) => list[Math.floor(any() * list.length)]

/* ── People ──────────────────────────────────────────
 * They give one order at a time: the beginner every two seconds, the practised one every
 * second and a quarter. One in ten (twenty) times they do nothing.
 * Both send whoever is idle to gold or wood, build a farm when there is no more room, a
 * barracks, soldiers, and march when enough of them stand there. When enemies come they
 * call the soldiers back. The beginner trains any soldier and marches with six; the
 * practised one has more peasants, trains what beats the enemy's army, meets it before
 * it goes for the houses, and marches with nine.
 * Nobody sees through the mist.
 * `random` gives any legal order to anybody, to any place.                            */
const WAYS = { beginner: { every: 2, misses: 0.1, peasants: 5, army: 6 }, practised: { every: 1.25, misses: 0.05, peasants: 8, army: 9 } }
const BEATS = { sword: 'archer', archer: 'cavalry', cavalry: 'sword' }
const mine = (s, test) => s.units.filter((u) => u.side === 'player' && test(u))
const theirs = (s) => s.units.filter((u) => u.side === 'enemy' && u.type !== 'peasant' && s.seen[Math.floor(u.y / TILE) * COLS + Math.floor(u.x / TILE)] === 2)
const has = (s, type) => s.buildings.filter((b) => b.side === 'player' && b.type === type && b.hp > 0).length
const send = (s, units, x, y) => order(s, new Set(units.map((u) => u.id)), x, y)
const spots = (s, type) => { const all = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (canBuild(s, c, r, type)) all.push([c, r]); return all }
const put = (s, type, any) => { const at = spots(s, type); return at.length > 0 && Boolean(build(s, ...some(at, any), type)) }
function randomOrder(s, any) {
  const what = Math.floor(any() * 3)
  if (what === 0) train(s, some(Object.keys(UNITS), any))
  else if (what === 1) put(s, some(['farm', 'barracks', 'tower'], any), any)
  else send(s, mine(s, () => any() < 0.5), any() * COLS * TILE, any() * ROWS * TILE)
}
function giveOrder(s, way, any) {
  if (any() < way.misses) return
  const clever = way === WAYS.practised, soldiers = mine(s, (u) => u.type !== 'peasant'), workers = mine(s, (u) => u.type === 'peasant'), idle = workers.filter((u) => u.task === 'idle')
  const close = theirs(s).filter((u) => Math.hypot(u.x / TILE - 3, u.y / TILE - 3) < (clever ? 16 : 9)), home = soldiers.filter((u) => u.task !== 'attack' || !close.includes(u.target))
  if (close.length && home.length) { send(s, home, close[0].x, close[0].y); return }
  if (idle.length) {
    const wood = workers.filter((u) => u.target?.type === 'wood').length, want = wood * 2 < workers.length - idle.length || s.wood < 20 ? 'wood' : 'gold'
    const [node] = s.nodes.filter((n) => n.amount > 0 && n.type === (wood && s.gold < 60 ? 'gold' : want)).sort((a, b) => Math.hypot(a.c - 3, a.r - 3) - Math.hypot(b.c - 3, b.r - 3))
    if (node) { send(s, idle.slice(0, Math.max(1, Math.ceil(idle.length / 2))), (node.c + 0.5) * TILE, (node.r + 0.5) * TILE); return }
  }
  const { used, cap } = people(s)
  if (used >= cap - 1 && !whyNot(s, 'farm') && put(s, 'farm', any)) return
  if (workers.length < way.peasants && train(s, 'peasant')) return
  if (has(s, 'barracks') < 1) { if (!whyNot(s, 'barracks')) put(s, 'barracks', any); return }
  const ready = soldiers.filter((u) => u.task !== 'attack')
  if (soldiers.length >= way.army && ready.length > soldiers.length / 3) {
    const b = s.buildings.filter((q) => q.side === 'enemy' && q.hp > 0).sort((a, c) => (c.type === 'townhall') - (a.type === 'townhall'))[0]
    if (b) send(s, ready, (b.c + BUILDINGS[b.type].tiles / 2) * TILE, (b.r + BUILDINGS[b.type].tiles / 2) * TILE)
    return
  }
  const army = theirs(s), most = Object.keys(BEATS).sort((a, b) => army.filter((u) => u.type === b).length - army.filter((u) => u.type === a).length)[0]
  const want = clever && army.length ? Object.keys(BEATS).find((k) => BEATS[k] === most) : some(Object.keys(BEATS), any)
  if (!train(s, want)) train(s, 'sword')
}
function person(cfg, who, seed) {
  const any = dice(seed * 7919), his = dice(seed * 104729), s = newBattle(cfg), way = WAYS[who], every = way?.every ?? 1.25
  let next = every
  while (!s.over && s.elapsed < 1200) {
    if (s.elapsed >= next) { next += every; if (way) giveOrder(s, way, any); else randomOrder(s, any) }
    step(s, cfg, 1 / 30, his); s.events.length = 0
  }
  return s
}
{
  const s = newBattle(DIFFICULTIES.Hard), any = dice(77)
  build(s, ...some(spots(s, 'farm'), any), 'farm')
  while (!s.over && s.elapsed < 1200) step(s, DIFFICULTIES.Hard, 1 / 30, any)
  ok('Hard: who does nothing has lost, the last house too, and the battle ends', s.over === 'lost' && !s.buildings.some((b) => b.side === 'player' && b.hp > 0), `${Math.round(s.elapsed)} s`)
}

const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1], ROUNDS = 100
for (const [mode, who, least, most] of [['Easy', 'beginner', 80, 100], ['Medium', 'practised', 30, 70], ['Hard', 'practised', 1, 100]]) {
  if (process.argv[2] && process.argv[2] !== mode) continue
  const cfg = DIFFICULTIES[mode], won = {}
  for (const one of ['random', 'beginner', 'practised']) {
    const all = Array.from({ length: ROUNDS }, (_, i) => person(cfg, one, i + 1))
    won[one] = all.filter((s) => s.over === 'won').length
    console.log(`     ${mode}: ${one} wins ${won[one]} of ${ROUNDS}, ${all.filter((s) => !s.over).length} not over after 20 minutes, ${Math.round(middle(all.map((s) => s.elapsed)))} s in the middle`)
  }
  ok(`${mode}: the ${who} player wins ${least} to ${most} of 100, any order at all 10 at most`, won[who] >= least && won[who] <= most && won.random <= 10)
}
console.log(failed ? `${failed} failed` : 'all good')
process.exit(failed ? 1 : 0)
