// City Builder: the rules, without a picture, sound or React. Lengths in tiles,
// time in seconds.
//
//   const s = newCity(funds)      put(s, tool, i)      step(s, dt, { tax, cfg }, tell)
//
// tell(what, ...): 'grew' i stage | 'tax' income upkeep | 'help' | 'fire' i | 'quake' [i] | 'over'

export const COLS = 40, ROWS = 24, TILE = 20, W = COLS * TILE, H = ROWS * TILE
export const GRASS = 0, ROAD = 1, POWER = 2, HOMES = 3, SHOPS = 4, WORKS = 5, WATER = 6, RUBBLE = 7
export const REACH = 14        // how far the power of a turbine goes
export const DEBT = -3000      // below this the city is bankrupt
export const PAYDAY = 6, YEAR = 30
export const HELP = 2000       // what a city gets that can no longer earn anything, once
const START = 110              // three roads, three homes, a shop, a factory and a turbine

export const TOOLS = [
  { id: 'clear', name: 'Clear', cost: 2, makes: GRASS },
  { id: 'road', name: 'Road', cost: 10, makes: ROAD },
  { id: 'power', name: 'Power', cost: 8, makes: POWER },
  { id: 'homes', name: 'Homes', cost: 12, makes: HOMES },
  { id: 'shops', name: 'Shops', cost: 15, makes: SHOPS },
  { id: 'works', name: 'Industry', cost: 20, makes: WORKS },
]
export const toolOf = (id) => TOOLS.find((t) => t.id === id)
export const isZone = (kind) => kind === HOMES || kind === SHOPS || kind === WORKS
export const onMap = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS
export const around = (i) => {
  const c = i % COLS, list = []
  if (c > 0) list.push(i - 1)
  if (c < COLS - 1) list.push(i + 1)
  if (i >= COLS) list.push(i - COLS)
  if (i < COLS * (ROWS - 1)) list.push(i + COLS)
  return list
}

// The river: where its left bank is in a row.
export const bank = (r) => 28 + Math.sin(r * 0.4) * 2
const wild = () => Uint8Array.from({ length: COLS * ROWS }, (_, i) => { const c = i % COLS, x = bank(Math.floor(i / COLS)); return c > x && c < x + 2 ? WATER : GRASS })

export const newCity = (funds) => ({
  map: wild(),
  density: new Float32Array(COLS * ROWS), // 0 to 3: how much is built there
  powered: new Uint8Array(COLS * ROWS),
  funds, people: 0, most: 0, time: 0, over: false,
  helped: false, stuck: 0,                // paydays in a row without money and without a way to earn some
  powerIn: 1, payIn: PAYDAY, troubleIn: 25,
})

// 1 lot, 2 small, 3 middle, 4 large.
export const stageOf = (d) => (d > 2.2 ? 4 : d > 1.2 ? 3 : d > 0.4 ? 2 : 1)

export const fits = (s, id, i) => {
  const kind = s.map[i]
  return id === 'clear' ? kind !== GRASS && kind !== WATER : kind === GRASS || kind === RUBBLE
}
export function put(s, id, i) {
  const { cost, makes } = toolOf(id)
  if (!fits(s, id, i) || (id !== 'clear' && s.funds < cost)) return false
  s.map[i] = makes
  s.density[i] = 0
  s.funds -= cost
  return true
}

// Everything the power of the given turbines gets to.
export function reached(s, from, out = new Uint8Array(COLS * ROWS)) {
  out.fill(0)
  const far = new Uint8Array(COLS * ROWS), queue = [...from]
  for (const i of queue) out[i] = 1
  for (let at = 0; at < queue.length; at++) {
    const i = queue[at]
    if (far[i] >= REACH) continue
    for (const n of around(i)) {
      const kind = s.map[n]
      if (out[n] || kind === WATER || kind === GRASS || kind === RUBBLE) continue
      out[n] = 1
      far[n] = far[i] + 1
      queue.push(n)
    }
  }
  return out
}
export const turbines = (s) => { const list = []; s.map.forEach((kind, i) => { if (kind === POWER) list.push(i) }); return list }
export const byRoad = (s, i) => around(i).some((n) => s.map[n] === ROAD)

// How high homes, shops and factories can grow with what there is around them.
export function wanted(s) {
  let homes = 0, shops = 0, works = 0
  for (let i = 0; i < s.map.length; i++) {
    const kind = s.map[i], much = Math.max(1, s.density[i])
    if (kind === HOMES) homes += much
    else if (kind === SHOPS) shops += much
    else if (kind === WORKS) works += much
  }
  return {
    [HOMES]: Math.min(3, (shops + works) / Math.max(1, homes) * 2),
    [SHOPS]: Math.min(3, (homes * 0.6) / Math.max(1, shops)),
    [WORKS]: Math.min(3, (homes * 0.4) / Math.max(1, works)),
  }
}
// What a lot is waiting for: 'road', 'power', 'others' or nothing.
export const lacks = (s, i, want = wanted(s)) => (!byRoad(s, i) ? 'road' : !s.powered[i] ? 'power' : want[s.map[i]] <= Math.max(0.4, s.density[i]) && s.density[i] < 2.99 ? 'others' : null)

export const ledger = (s, tax) => ({
  income: Math.floor(s.people * tax * 0.05),
  upkeep: Math.floor(s.map.reduce((sum, kind) => sum + (kind === ROAD ? 0.2 : kind === POWER ? 0.3 : 0), 0)),
})

// No money, and even the highest tax would not pay for the roads: the state
// helps, once. Who is there again and has not even costs is bankrupt, or
// nothing would ever happen any more.
function rescue(s, upkeep, tell) {
  s.stuck = s.funds < START && s.people <= upkeep ? s.stuck + 1 : 0
  if (s.stuck < 3) return
  s.stuck = 0
  if (!s.helped) { s.helped = true; s.funds = HELP; tell('help') } else if (!upkeep) { s.over = true; tell('over') }
}

function trouble(s, rand, tell) {
  if (rand() < 0.55) {
    const built = []
    for (let i = 0; i < s.map.length; i++) if (isZone(s.map[i]) && s.density[i] > 1) built.push(i)
    if (!built.length) return
    const i = built[Math.floor(rand() * built.length)], was = { kind: s.map[i], density: s.density[i] }
    s.map[i] = RUBBLE
    s.density[i] = 0
    tell('fire', i, was)
    return
  }
  const fell = []
  for (let n = 6 + Math.floor(rand() * 5); n > 0; n--) {
    const c = Math.floor(rand() * COLS), i = Math.floor(rand() * ROWS) * COLS + c, kind = s.map[i]
    if (!isZone(kind) && kind !== ROAD && kind !== POWER) continue
    s.map[i] = RUBBLE
    s.density[i] = 0
    fell.push(i)
  }
  tell('quake', fell)
}

export function step(s, dt, { tax, cfg }, tell, rand = Math.random) {
  if (s.over) return
  s.time += dt
  s.powerIn -= dt
  s.payIn -= dt
  s.troubleIn -= dt
  if (s.powerIn < 0) { s.powerIn = 1; reached(s, turbines(s), s.powered) }

  // A tax above 7 % slows growth, below it speeds it up.
  const want = wanted(s), speed = 0.35 * cfg.popGrowth * (1 - Math.min(0.9, Math.max(-0.5, (tax - 7) * 0.03 * cfg.taxElasticity)))
  let people = 0
  for (let i = 0; i < s.map.length; i++) {
    const kind = s.map[i]
    if (!isZone(kind) || !s.powered[i] || !byRoad(s, i)) continue
    const was = s.density[i]
    if (want[kind] > was) {
      s.density[i] = Math.min(want[kind], was + dt * speed)
      const stage = stageOf(s.density[i])
      if (stage !== stageOf(was)) tell('grew', i, stage)
    }
    if (kind === HOMES) people += Math.floor(s.density[i] * 20)
  }
  s.people = people
  s.most = Math.max(s.most, people)

  if (s.payIn < 0) {
    s.payIn = PAYDAY
    const { income, upkeep } = ledger(s, tax)
    s.funds += income - upkeep
    tell('tax', income, upkeep)
    rescue(s, upkeep, tell)
  }
  if (s.troubleIn <= 0) {
    s.troubleIn = (25 + rand() * 25) / Math.max(0.1, cfg.disasterFreq)
    if (people > 40 && rand() < 0.7) trouble(s, rand, tell)
  }
  if (!s.over && s.funds < DEBT) { s.over = true; tell('over') }
}

/* ── The city that is kept between visits ─────────── */
export const pack = (s) => ({ v: 1, map: [...s.map].join(''), built: Array.from(s.density, (d) => Math.round(d * 11).toString(36)).join(''), funds: Math.round(s.funds), most: s.most, time: Math.round(s.time), helped: s.helped })
export function unpack(kept) {
  if (kept?.v !== 1 || !/^[0-7]{960}$/.test(kept.map) || !/^[0-9a-x]{960}$/.test(kept.built) || !Number.isFinite(kept.funds) || kept.funds < DEBT) return null
  const s = newCity(kept.funds)
  s.map.set([...kept.map].map(Number))
  s.density.set([...kept.built].map((d) => Math.min(3, parseInt(d, 36) / 11)))
  s.time = Number(kept.time) || 0
  s.most = Number(kept.most) || 0
  s.helped = Boolean(kept.helped)
  reached(s, turbines(s), s.powered)
  return s
}
