// Can City Builder be beaten? A hundred cities on every level by somebody who
// has never played it, by one who knows how it works, and by one who only drags
// anything anywhere, all with the same number of drags. Then somebody who throws
// the money away: nobody may be stuck for ever. No browser, no build.
//
//   node scripts/test-city-builder.mjs
//
// A drag every three to five seconds. One in ten misses by a tile, one in twenty
// is forgotten.
import assert from 'node:assert/strict'
import { COLS, GRASS, HOMES, pack, ROWS, RUBBLE, SHOPS, TOOLS, WORKS, byRoad, isZone, ledger, newCity, onMap, put, step, unpack, wanted } from '../src/pages/arcade/city-builder/engine.js'
import { DIFFICULTIES } from '../src/pages/arcade/city-builder/rules.js'

const NAMES = [['Village', 80], ['Small town', 250], ['Town', 600], ['City', 1200], ['Large city', 2500], ['Metropolis', 5000]]
const CITIES = Number(process.argv[2]) || 100
const dice = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const at = (c, r) => r * COLS + c
const drag = (s, tool, c, r, c2) => { let n = 0; for (let x = Math.min(c, c2); x <= Math.max(c, c2); x++) if (onMap(x, r) && put(s, tool, at(x, r))) n++; return n }
const open = (s, c, r) => onMap(c, r) && (s.map[at(c, r)] === GRASS || s.map[at(c, r)] === RUBBLE)

// Streets from left to right, a block on both sides of each. `knows`: builds long
// blocks and looks for dark houses at once.
function builder(rand, knows) {
  const rows = [13, 10, 16, 7, 19, 4, 22, 1], long = knows ? 12 : 6
  const slip = () => (rand() < 0.1 ? (rand() < 0.5 ? -1 : 1) : 0)
  let tax = 7, streets = 0, first = ['road', 'homes', 'shops', 'works', 'power']
  const street = (s) => { const r = rows[streets % rows.length]; if (streets) for (let y = Math.min(r, 13); y <= Math.max(r, 13); y++) drag(s, 'road', streets < rows.length ? 3 : 37, y, streets < rows.length ? 3 : 37); if (streets < rows.length) drag(s, 'road', 2, r, 25 + slip()); else drag(s, 'road', 31 + slip(), r, 38); streets += 1 }
  // The first free block beside a street, as long as they build it.
  const block = (s) => { for (let k = 0; k < streets; k++) for (const side of [-1, 1]) { const r = rows[k % rows.length] + side; for (let c = 0; c < COLS; c++) if (open(s, c, r) && byRoad(s, at(c, r))) { let n = 1; while (n < long && open(s, c + n, r) && byRoad(s, at(c + n, r))) n++; return [c, r, n] } } return null }
  return {
    get tax() { return tax },
    act(s) {
      if (rand() < 1 / 20) return
      const { income, upkeep } = ledger(s, tax)
      if (income < upkeep && s.people > 60) tax = Math.min(14, tax + 2); else if (tax > 7 && income > upkeep * 2) tax -= 1
      if (first[0] === 'road') { first.shift(); street(s); return }
      const lot = block(s)
      if (!lot) { if (streets < rows.length * 2) street(s); return }
      const [c, r, n] = lot, next = first.shift()
      const dark = s.map.some((k, i) => isZone(k) && byRoad(s, i) && !s.powered[i])
      if (next === 'power' || (!next && dark && rand() < (knows ? 0.9 : 0.5))) {
        const i = s.map.findIndex((k, j) => isZone(k) && byRoad(s, j) && !s.powered[j] && [j - COLS, j + COLS].some((m) => s.map[m] === GRASS))
        if (i >= 0) { const m = [i - COLS, i + COLS].find((q) => s.map[q] === GRASS); put(s, 'power', m) } else drag(s, 'power', c, r, c)
        return
      }
      const want = wanted(s), [kind] = [['homes', want[HOMES]], ['shops', want[SHOPS]], ['works', want[WORKS]]].sort((a, b) => b[1] - a[1])[0]
      const tool = next ?? kind
      drag(s, tool, c + slip(), r, c + (tool === 'homes' || knows ? n : Math.ceil(n / 2)) - 1)
    },
  }
}
const anywhere = (rand) => ({ tax: 7, act(s) { const c = (rand() * COLS) | 0; drag(s, TOOLS[(rand() * TOOLS.length) | 0].id, c, (rand() * ROWS) | 0, c + ((rand() * 6) | 0)) } })

function build(make, cfg, seed, minutes) {
  const rand = dice(seed * 911), s = newCity(cfg.startFunds), who = make(rand), came = {}
  let due = 4
  for (let t = 0; t < minutes * 60 && !s.over; t += 0.2) {
    if (t >= due) { who.act(s); due += 3 + rand() * 2 }
    step(s, 0.2, { tax: who.tax, cfg }, () => {}, rand)
    for (const [name, n] of NAMES) if (!came[name] && s.people >= n) came[name] = t
  }
  return { s, came }
}
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1]
const spell = (sec) => (sec === undefined ? '-' : `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`)
for (const [name, make] of [['random', anywhere], ['beginner', (rand) => builder(rand, false)], ['practised', (rand) => builder(rand, true)]]) for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  const all = Array.from({ length: CITIES }, (_, i) => build(make, cfg, i + 1, name === 'practised' ? 10 : 20))
  const share = (n) => (all.filter((a) => a.came[n] !== undefined).length / CITIES) * 100
  console.log(name.padEnd(9), mode.padEnd(6), NAMES.map(([n]) => `${n} ${Math.round(share(n))} % ${spell(middle(all.map((a) => a.came[n]).filter((x) => x !== undefined)))}`).join('  '), ' most people', middle(all.map((a) => a.s.most)), ' bankrupt', all.filter((a) => a.s.over).length)
  if (name === 'beginner') {
    assert.ok(share('Small town') === 100 && middle(all.map((a) => a.came['Small town'])) < 180, 'the first names come within three minutes')
    assert.ok(share('Metropolis') >= (mode === 'Easy' ? 80 : 30), 'and the last one can be reached')
  }
  if (name === 'random') assert.ok(share('Metropolis') === 0, 'but not by dragging anywhere')
}

// Throws all the money at one thing in the upper half of the valley, waits, and
// then builds like a beginner. The state helps once, and whoever wastes that too
// is bankrupt: nobody is stuck for ever.
const waste = (s, id) => { for (const tool of [id, 'power']) for (let i = 0; i < COLS * 11 && s.funds >= 8; i++) put(s, tool, i); while (s.funds >= 8) s.funds -= 8 }
for (const id of ['road', 'power', 'homes', 'shops', 'works']) for (const funds of [4000, 8000]) {
  const cfg = { ...DIFFICULTIES.Hard, startFunds: funds }
  for (const twice of [false, true]) {
    const s = newCity(funds), rand = dice(funds + id.length), who = builder(rand, false)
    let helped = null, dry = 0, longest = 0, due = 0
    waste(s, id)
    for (let t = 0; t < 1800 && !s.over; t += 0.2) {
      step(s, 0.2, { tax: who.tax, cfg }, (what) => { if (what === 'help') { assert.equal(helped, null, 'only once'); helped = t; due = t + 4; if (twice) waste(s, id) } }, rand)
      dry = s.funds < 8 && s.people <= ledger(s, 7).upkeep ? dry + 0.2 : 0
      longest = Math.max(longest, dry)
      if (helped !== null && !twice && t >= due) {
        who.act(s); due += 4
      }
    }
    if (twice) assert.ok(s.over && s.time < 600, `${id}: whoever wastes the help too comes to an end`)
    else assert.ok(helped !== null && s.most >= 80, `${id} with $${funds}: helped at ${helped}, then ${s.most} people`)
    console.log(`PASS all of $${funds} for ${id}${twice ? ', and the help too' : ''}: ${s.over ? `bankrupt after ${spell(s.time)}` : `helped after ${helped.toFixed(0)} s, then ${s.most} people`}, at most ${longest.toFixed(0)} s without anything one could do`)
  }
}
const kept = unpack(JSON.parse(JSON.stringify(pack({ ...newCity(50), helped: true }))))
assert.ok(kept.helped && unpack({ ...pack(newCity(50)), helped: undefined }).helped === false, 'a saved city remembers it, an old one still opens')
console.log('PASS a saved city remembers the help, an old one still opens')
