// The rules of Tower Defense, without picture, sound or React.
//
//   const s = newGame(cfg)            cfg from rules.js, `any` for a fixed row of chances
//   step(s, tell)                     1/60 s; tell(what, …) says what happened
//   build(s, c, r, type)  upgrade(s, t)  sell(s, t)  callWave(s)
//
// Lengths are in units of the board, TILE to a tile; ranges are in tiles.

export const COLS = 20
export const ROWS = 12
export const TILE = 36
export const W = COLS * TILE
export const H = ROWS * TILE
export const LIVES = 20
export const DT = 1 / 60

// The road, tile by tile from the burrow to the gate. Everything else is free.
export const PATH = [
  [0, 6], [1, 6], [2, 6], [3, 6],
  [3, 5], [3, 4], [3, 3], [3, 2],
  [4, 2], [5, 2], [6, 2], [7, 2],
  [7, 3], [7, 4], [7, 5], [7, 6], [7, 7], [7, 8], [7, 9],
  [8, 9], [9, 9], [10, 9], [11, 9], [12, 9],
  [12, 8], [12, 7], [12, 6], [12, 5], [12, 4], [12, 3],
  [13, 3], [14, 3], [15, 3], [16, 3],
  [16, 4], [16, 5], [16, 6], [16, 7], [16, 8], [16, 9],
  [17, 9], [18, 9], [19, 9],
]
const ROAD = new Set(PATH.map(([c, r]) => r * COLS + c))
export const POINTS = PATH.map(([c, r]) => ({ x: (c + 0.5) * TILE, y: (r + 0.5) * TILE }))
export const onRoad = (c, r) => ROAD.has(r * COLS + c)
export const onMap = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS

export const TOWERS = {
  arrow: {
    name: 'Arrow', accent: '#fbbf24', does: 'Fast, one target',
    tiers: [
      { cost: 40,  range: 3.4, dmg: 12, fire: 0.55, projSpeed: 12, splash: 0 },
      { cost: 60,  range: 3.8, dmg: 22, fire: 0.45, projSpeed: 14, splash: 0 },
      { cost: 110, range: 4.2, dmg: 40, fire: 0.35, projSpeed: 16, splash: 0 },
    ],
  },
  cannon: {
    name: 'Cannon', accent: '#fb923c', does: 'Hits a group',
    tiers: [
      { cost: 70,  range: 2.8, dmg: 32, fire: 1.2, projSpeed: 7, splash: 1.1 },
      { cost: 90,  range: 3.2, dmg: 55, fire: 1.0, projSpeed: 8, splash: 1.3 },
      { cost: 150, range: 3.6, dmg: 95, fire: 0.9, projSpeed: 9, splash: 1.5 },
    ],
  },
  frost: {
    name: 'Frost', accent: '#67e8f9', does: 'Slows a group',
    tiers: [
      { cost: 55,  range: 2.6, dmg: 6,  fire: 0.9, projSpeed: 10, splash: 1.6, slow: 0.55, slowDur: 1.3 },
      { cost: 80,  range: 3.0, dmg: 11, fire: 0.8, projSpeed: 11, splash: 1.9, slow: 0.42, slowDur: 1.6 },
      { cost: 140, range: 3.4, dmg: 18, fire: 0.7, projSpeed: 12, splash: 2.2, slow: 0.28, slowDur: 2.0 },
    ],
  },
  lightning: {
    name: 'Lightning', accent: '#c4a5ff', does: 'Jumps to others',
    tiers: [
      { cost: 90,  range: 3.2, dmg: 20, fire: 0.9, projSpeed: 0, chain: 2 },
      { cost: 120, range: 3.6, dmg: 34, fire: 0.8, projSpeed: 0, chain: 3 },
      { cost: 190, range: 4.0, dmg: 60, fire: 0.7, projSpeed: 0, chain: 4 },
    ],
  },
}
export const KINDS = {
  grunt:    { hp: 40,  speed: 1.6, gold: 5,  size: 10 },
  runner:   { hp: 26,  speed: 3.0, gold: 6,  size: 8 },
  tank:     { hp: 120, speed: 1.0, gold: 12, size: 13 },
  shielded: { hp: 60,  speed: 1.4, gold: 10, size: 11, armor: 0.4 },
  boss:     { hp: 900, speed: 0.8, gold: 80, size: 18 },
}

export function buildWave(n, any = Math.random) {
  const boss = n % 10 === 0
  const count = boss ? 1 + Math.floor(n / 10) : 6 + Math.min(30, Math.floor(n * 1.4))
  // Every kind keeps its share. Runners used to grow until no tank was left.
  const runner = n >= 3 ? Math.min(0.35, 0.15 + n * 0.01) : 0
  const tank = runner + (n >= 5 ? 0.12 : 0)
  const shielded = tank + (n >= 8 ? 0.1 : 0)
  const list = []
  for (let i = 0; i < count; i++) {
    const roll = any()
    const type = boss && i === 0 ? 'boss' : roll < runner ? 'runner' : roll < tank ? 'tank' : roll < shielded ? 'shielded' : 'grunt'
    list.push({ type, at: i * 0.55 })
  }
  return { n, list }
}

export function newGame(cfg, any = Math.random) {
  return {
    cfg, any, gold: cfg.startGold, lives: LIVES, wave: 0, next: buildWave(1, any),
    on: false,       // a wave is on the road
    rest: 0,         // seconds until the next one comes by itself
    over: false, won: false, time: 0, waveT: 0, ids: 0,
    towers: [], foes: [], shots: [], queue: [],
    beaten: 0, lost: 0,
  }
}

export const costOf = (s, type, tier) => Math.round(TOWERS[type].tiers[tier].cost * s.cfg.upgradeMult)
export const refundOf = (s, t) => Math.floor(TOWERS[t.type].tiers.slice(0, t.tier + 1).reduce((n, { cost }) => n + cost, 0) * 0.65 * Math.min(1, s.cfg.upgradeMult))
export const towerAt = (s, c, r) => s.towers.find((t) => t.c === c && t.r === r)
export const isFree = (s, c, r) => onMap(c, r) && !onRoad(c, r) && !towerAt(s, c, r)

export function build(s, c, r, type) {
  const cost = costOf(s, type, 0)
  if (s.over || !isFree(s, c, r) || s.gold < cost) return null
  s.gold -= cost
  const t = { c, r, x: (c + 0.5) * TILE, y: (r + 0.5) * TILE, type, tier: 0, cd: 0, dealt: 0 }
  s.towers.push(t)
  return t
}
export function upgrade(s, t) {
  if (s.over || t.tier >= 2 || s.gold < costOf(s, t.type, t.tier + 1)) return false
  t.tier += 1
  s.gold -= costOf(s, t.type, t.tier)
  return true
}
export function sell(s, t) {
  const back = refundOf(s, t)
  s.gold += back
  s.towers = s.towers.filter((q) => q !== t)
  return back
}

// Two gold for every second one does not wait.
export const earlyGold = (s) => Math.ceil(s.rest) * 2
export function callWave(s, tell = () => {}) {
  if (s.on || s.over) return false
  const early = earlyGold(s)
  s.gold += early
  s.wave += 1
  s.queue = s.next.list.map((e) => ({ ...e }))
  s.next = buildWave(s.wave + 1, s.any)
  s.waveT = s.rest = 0
  s.on = true
  tell('wave', s.wave, early)
  return true
}

const spawn = (s, type) => {
  const kind = KINDS[type], hp = Math.round(kind.hp * (1 + s.wave ** 1.35 * 0.055) * (1 + s.cfg.growth / 100) ** (s.wave - 1) * s.cfg.hpScale)
  return {
    id: ++s.ids, type, at: 0, t: 0, x: POINTS[0].x, y: POINTS[0].y,
    hp, maxHp: hp, speed: kind.speed * (1 + Math.min(0.6, s.wave * 0.02)),
    gold: kind.gold + Math.floor(s.wave * 0.6), size: kind.size, armor: kind.armor || 0,
    slow: 1, slowUntil: 0,
  }
}

const hurt = (foe, dmg, by) => {
  const real = dmg * (1 - foe.armor)
  if (by) by.dealt += Math.min(real, Math.max(0, foe.hp))
  foe.hp -= real
}

const walk = (s, tell) => {
  s.foes = s.foes.filter((e) => {
    if (e.hp <= 0) { s.gold += e.gold; s.beaten += 1; tell('beaten', e); return false }
    const from = POINTS[e.at], to = POINTS[e.at + 1]
    e.t += (e.speed * (s.time < e.slowUntil ? e.slow : 1) * TILE * 0.9 * DT) / Math.hypot(to.x - from.x, to.y - from.y)
    if (e.t >= 1) {
      e.t = 0; e.at += 1
      if (!POINTS[e.at + 1]) { const n = e.type === 'boss' ? 5 : 1; s.lives -= n; s.lost += n; tell('through', e, n); return false }
    }
    const a = POINTS[e.at], b = POINTS[e.at + 1]
    e.x = a.x + (b.x - a.x) * e.t
    e.y = a.y + (b.y - a.y) * e.t
    return true
  })
}

// Every tower takes whoever is furthest along the road within its reach.
const shoot = (s, tell) => {
  for (const t of s.towers) {
    const info = TOWERS[t.type].tiers[t.tier]
    t.cd -= DT
    if (t.cd > 0) continue
    let aim = null
    for (const e of s.foes) if (Math.hypot(e.x - t.x, e.y - t.y) / TILE <= info.range && (!aim || e.at + e.t > aim.at + aim.t)) aim = e
    if (!aim) continue
    t.cd = info.fire
    t.angle = Math.atan2(aim.y - t.y, aim.x - t.x)
    if (info.chain) {
      const hit = []
      for (let e = aim; e && hit.length < info.chain;) {
        hit.push(e)
        hurt(e, info.dmg, t)
        let near = null, far = 2.2
        for (const o of s.foes) {
          const d = Math.hypot(o.x - e.x, o.y - e.y) / TILE
          if (!hit.includes(o) && o.hp > 0 && d < far) { far = d; near = o }
        }
        e = near
      }
      tell('zap', t, hit)
    } else {
      s.shots.push({
        type: t.type, by: t, x: t.x, y: t.y, x0: t.x, y0: t.y, dmg: info.dmg, splash: info.splash, slow: info.slow, slowDur: info.slowDur, target: aim, ttl: 1.5,
        vx: Math.cos(t.angle) * info.projSpeed * TILE, vy: Math.sin(t.angle) * info.projSpeed * TILE,
      })
      tell('shot', t)
    }
  }
}

const fly = (s, tell) => {
  s.shots = s.shots.filter((p) => {
    p.ttl -= DT
    if (p.ttl <= 0) return false
    if (p.target.hp > 0) {
      const a = Math.atan2(p.target.y - p.y, p.target.x - p.x), v = Math.hypot(p.vx, p.vy)
      p.vx = p.vx * 0.85 + Math.cos(a) * v * 0.15
      p.vy = p.vy * 0.85 + Math.sin(a) * v * 0.15
    }
    p.x += p.vx * DT
    p.y += p.vy * DT
    const met = s.foes.find((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < e.size + 4)
    if (!met) return p.x > -20 && p.x < W + 20 && p.y > -20 && p.y < H + 20
    if (p.splash) {
      for (const e of s.foes) {
        const d = Math.hypot(e.x - p.x, e.y - p.y) / TILE
        if (d > p.splash) continue
        hurt(e, p.dmg * (1 - Math.min(1, d / p.splash) * 0.4), p.by)
        if (p.slow) { e.slow = Math.min(e.slow, p.slow); e.slowUntil = s.time + p.slowDur }
      }
    } else hurt(met, p.dmg, p.by)
    tell('hit', p, met)
    return false
  })
}

export function step(s, tell = () => {}) {
  if (s.over) return
  s.time += DT
  s.waveT += DT
  while (s.queue.length && s.queue[0].at <= s.waveT) { const e = spawn(s, s.queue.shift().type); s.foes.push(e); tell('comes', e) }
  walk(s, tell)
  shoot(s, tell)
  fly(s, tell)
  if (s.lives <= 0) { s.lives = 0; s.over = true; s.on = false; tell('over'); return }
  if (s.on && !s.queue.length && !s.foes.length) {
    const pay = 30 + s.wave * 3
    s.gold += pay
    s.on = false
    s.rest = s.cfg.waveInterval
    tell('clear', s.wave, pay)
    if (!s.won && s.wave >= s.cfg.goal) { s.won = true; tell('goal') }
  } else if (!s.on && s.rest > 0) {
    s.rest -= DT
    if (s.rest <= 0) { s.rest = 0; callWave(s, tell) }
  }
}
