// The game itself, without a picture and without React, so that
// scripts/test-space-invaders.mjs can play it. Lengths are units of the field
// (800 x 600), one step() is 1/60 second.
//
//   const s = newRun(cfg)          cfg: DIFFICULTIES.Medium, or a custom one
//   step(s, hands, tell)           hands: { left, right, to, fire }
//   tell(what, …)                  what has just happened, for eyes and ears
export const W = 800, H = 600, MID = W / 2
export const ROWS = 5, COLS = 11, ALL = ROWS * COLS
export const CELL_W = 42, CELL_H = 34 // what a shot can hit
export const GUN_Y = H - 60, GUN_W = 46, GUN_H = 20
export const SAFE = 90 // steps in which nothing can hurt a new cannon
export const ROOM = 90 // from nearer above the cannon nobody drops a bomb, there would be no time to step aside
export const GOAL = 3 // so many waves are a win; then it goes on
export const UFO_PAYS = [50, 100, 150, 300]
export const KINDS = ['squid', 'crab', 'crab', 'octo', 'octo'], PAYS = [30, 20, 20, 10, 10]

export const DIFFICULTIES = {
  Easy:   { stepBase: 60, shootChance: 0.18, ufoInterval: 800, bunkerHp: 4, lives: 4 },
  Medium: { stepBase: 45, shootChance: 0.30, ufoInterval: 500, bunkerHp: 3 },
  Hard:   { stepBase: 30, shootChance: 0.55, ufoInterval: 300, bunkerHp: 2 },
}
export const CUSTOM_SCHEMA = {
  stepBase:    { label: 'March interval (lower = faster)', min: 10, max: 80,  step: 2,    default: 45 },
  shootChance: { label: 'Bomb frequency',                  min: 0.05, max: 0.9, step: 0.05, default: 0.3 },
  ufoInterval: { label: 'UFO interval',                    min: 150, max: 1500, step: 50, default: 500 },
  bunkerHp:    { label: 'Bunker HP',                       min: 1,   max: 6,   step: 1,    default: 3 },
}

export const BUNKER = [
  '000111111111000',
  '011111111111110',
  '111111111111111',
  '111111111111111',
  '111111000111111',
  '111110000011111',
  '111100000001111',
]
export const PIECE = 6, BUNKER_Y = H - 160
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const alive = (s) => s.aliens.filter((a) => a.alive)
export const left = (s) => alive(s).length

/* ── A run ───────────────────────────────────────── */
export function toWave(s, wave) {
  const { cfg } = s, ufo = cfg.ufoInterval
  s.wave = wave
  s.aliens = []
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) s.aliens.push({ r, c, x: 80 + c * (CELL_W + 8), y: 80 + r * (CELL_H + 6), alive: true, kind: KINDS[r], pays: PAYS[r] })
  s.bunkers = Array.from({ length: 4 }, (_, i) => ({ x: 80 + (i * (W - 160 - BUNKER[0].length * PIECE)) / 3, y: BUNKER_Y, cells: BUNKER.map((row) => [...row].map((v) => (v === '1' ? cfg.bunkerHp : 0))) }))
  s.shots = []
  s.bombs = []
  s.ufo = null
  s.ufoIn = ufo * 0.8 + s.any() * ufo * 0.8
  s.dir = 1
  s.since = 0
  s.every = Math.max(6, cfg.stepBase - wave * 3)
  s.pose = 0
}

export function newRun(cfg, any = Math.random) {
  const s = { cfg, any, gun: { x: MID - GUN_W / 2, safe: 0 }, score: 0, lives: cfg.lives || 3, wait: 0, over: false, won: false, fired: 0, hits: 0, landed: false }
  toWave(s, 1)
  return s
}

// What strikes a bunker takes two hits off every piece near by.
function wall(s, x, y, tell) {
  for (const b of s.bunkers) {
    const c = Math.floor((x - b.x) / PIECE), r = Math.floor((y - b.y) / PIECE)
    if (!(b.cells[r]?.[c] > 0)) continue
    const gone = []
    for (const o of s.bunkers) o.cells.forEach((row, j) => row.forEach((hp, i) => {
      if (hp <= 0 || Math.hypot(o.x + (i + 0.5) * PIECE - x, o.y + (j + 0.5) * PIECE - y) >= PIECE * 1.6) return
      row[i] = Math.max(0, hp - 2)
      gone.push([o.x + i * PIECE, o.y + j * PIECE, row[i]])
    }))
    tell('wall', b, x, y, gone)
    return true
  }
  return false
}

function march(s, tell) {
  s.since = 0
  s.pose = 1 - s.pose
  const all = alive(s), edge = all.some((a) => { const x = a.x + s.dir * 10; return x < 20 || x + CELL_W > W - 20 })
  if (edge) s.dir *= -1
  for (const a of s.aliens) if (edge) a.y += 14; else a.x += s.dir * 10
  // The lowest of a column may drop a bomb.
  const lowest = new Map()
  for (const a of all) if (!lowest.has(a.c) || a.y > lowest.get(a.c).y) lowest.set(a.c, a)
  const list = [...lowest.values()].filter((a) => a.y + CELL_H < GUN_Y - ROOM)
  if (list.length && s.any() < s.cfg.shootChance + s.wave * 0.05) {
    const a = list[Math.floor(s.any() * list.length)], smart = s.any() < 0.15 && s.wave >= 3
    s.bombs.push({ x: a.x + CELL_W / 2, y: a.y + CELL_H, smart, vx: 0, sway: s.any() * Math.PI * 2 })
    tell('bomb', a, smart)
  }
  tell('march', edge)
}

function strikes(s, b, tell) {
  if (b.y < 0) return true
  if (wall(s, b.x, b.y, tell)) return true
  const a = s.aliens.find((o) => o.alive && b.x > o.x && b.x < o.x + CELL_W && b.y > o.y && b.y < o.y + CELL_H)
  if (a) {
    a.alive = false
    s.score += a.pays
    s.hits++
    tell('hit', a, b)
    return true
  }
  const u = s.ufo
  if (u && Math.abs(b.x - u.x) < 22 && b.y > u.y - 8 && b.y < u.y + 12) {
    const pays = UFO_PAYS[Math.floor(s.any() * 4)]
    s.score += pays
    s.hits++
    s.ufo = null
    tell('ufoHit', u, pays)
    return true
  }
  return false
}

export function step(s, hands, tell) {
  const { gun } = s
  if (hands.to !== null) gun.x += clamp(hands.to - GUN_W / 2 - gun.x, -5, 5)
  if (hands.left) gun.x -= 5
  if (hands.right) gun.x += 5
  gun.x = clamp(gun.x, 20, W - GUN_W - 20)

  s.wait--
  if (hands.fire && s.wait <= 0 && s.shots.length < 2) {
    s.shots.push({ x: gun.x + GUN_W / 2, y: GUN_Y - 4 })
    s.wait = 22
    s.fired++
    tell('shoot')
  }

  if (++s.since >= s.every) march(s, tell)
  const many = left(s)
  s.every = Math.max(4, (s.cfg.stepBase - s.wave * 3) * (many / ALL) + 6)

  for (const b of s.shots) b.y -= 8
  s.shots = s.shots.filter((b) => !strikes(s, b, tell))

  for (const m of s.bombs) {
    if (m.smart) {
      m.vx = (m.vx + Math.sign(gun.x + GUN_W / 2 - m.x) * 0.06) * 0.98
      m.x += m.vx
    } else m.x += Math.sin(m.sway += 0.2) * 0.3
    m.y += m.smart ? 3.9 : 3
  }
  s.bombs = s.bombs.filter((m) => {
    if (m.y > H) return false
    if (wall(s, m.x, m.y, tell)) return false
    if (m.y <= GUN_Y || m.x <= gun.x || m.x >= gun.x + GUN_W || gun.safe > 0) return true
    gun.safe = SAFE
    s.lives--
    tell('lose')
    if (s.lives <= 0) s.over = true
    return false
  })
  if (gun.safe > 0) gun.safe--

  if (--s.ufoIn <= 0 && !s.ufo) {
    const right = s.any() < 0.5
    s.ufo = { x: right ? -30 : W + 30, y: 50, vx: right ? 2 : -2 }
    s.ufoIn = s.cfg.ufoInterval * 1.4 + s.any() * s.cfg.ufoInterval * 1.4
    tell('ufo', s.ufo)
  }
  if (s.ufo) {
    s.ufo.x += s.ufo.vx
    if (s.ufo.x < -60 || s.ufo.x > W + 60) { s.ufo = null; tell('ufoGone') }
  }

  if (s.aliens.some((a) => a.alive && a.y + CELL_H > GUN_Y - 20)) { s.landed = s.over = true }
  if (s.over) { tell('over', s.landed); return }
  if (!many) {
    toWave(s, s.wave + 1)
    if (s.wave > GOAL) s.won = true
    tell('wave')
  }
}
