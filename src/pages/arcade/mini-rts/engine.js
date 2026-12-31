// The rules of the battle, without a picture. Places are in units of 22 to a tile.
//
//   newBattle(cfg)   step(s, cfg, dt)   s.over: null | 'won' | 'lost'   s.events: what just happened
//   canBuild(s, c, r, type)   build(s, c, r, type)   whyNot(s, type) → 'gold' | 'wood' | 'people' | 'house' | null
//   train(s, type)   order(s, ids, x, y) → 'attack' | 'gather' | 'move'   people(s) → { used, cap }
export const COLS = 40, ROWS = 22, TILE = 22
export const GRASS = 0, FOREST = 1, ROCK = 2

export const UNITS = {
  peasant: { hp: 40, dmg: 4, range: 0.9, speed: 34, cost: { g: 15, w: 0 }, time: 2.5 },
  sword: { hp: 90, dmg: 12, range: 0.9, speed: 32, cost: { g: 30, w: 5 }, time: 3.5 },
  archer: { hp: 60, dmg: 10, range: 4.5, speed: 30, cost: { g: 25, w: 15 }, time: 3.2 },
  cavalry: { hp: 130, dmg: 16, range: 1, speed: 48, cost: { g: 60, w: 15 }, time: 5 },
}
export const BUILDINGS = {
  townhall: { hp: 600, tiles: 3, cost: { g: 0, w: 0 } },
  farm: { hp: 250, tiles: 2, cost: { g: 40, w: 20 }, room: 6 },
  barracks: { hp: 400, tiles: 2, cost: { g: 80, w: 40 } },
  tower: { hp: 350, tiles: 2, cost: { g: 60, w: 30 }, range: 5, dmg: 18, every: 1 },
}
// Who beats whom: attacker → target → factor.
const COUNTER = { sword: { cavalry: 1.6, archer: 0.7 }, archer: { sword: 1.6, cavalry: 0.7 }, cavalry: { archer: 1.6, sword: 0.7 } }
const GOLD = [[8, 5], [8, 7], [9, 6], [24, 4], [26, 5], [25, 6], [7, 17], [8, 18], [30, 14], [31, 15], [15, 10], [16, 11]]
const WOOD = [[4, 10], [5, 11], [6, 12], [12, 3], [13, 4], [19, 17], [20, 18], [28, 10], [29, 11], [35, 12], [36, 13], [2, 15], [3, 16]]

export function seedMap() {
  const m = new Array(COLS * ROWS)
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const n = ((Math.sin(c * 12.9898 + r * 78.233) * 43758.5453) % 1 + 1) / 2
    let t = GRASS
    if (r < 4 || r > ROWS - 5) { if (n > 0.55) t = FOREST } else if (c > 10 && c < 30 && r > 7 && r < 15) { if (n > 0.78) t = ROCK } else if (n > 0.85) t = FOREST
    if ((c < 6 && r < 6) || (c > COLS - 7 && r > ROWS - 7)) t = GRASS
    m[r * COLS + c] = t
  }
  return m
}

let ids = 0
const addBuilding = (s, c, r, type, side) => { const { hp } = BUILDINGS[type], b = { id: ++ids, c, r, type, side, hp, maxHp: hp, queue: [], cd: 0 }; s.buildings.push(b); return b }
const addUnit = (s, c, r, type, side) => { const { hp, speed } = UNITS[type], x = c * TILE + TILE / 2, y = r * TILE + TILE / 2, u = { id: ++ids, x, y, tx: x, ty: y, type, side, hp, maxHp: hp, task: 'idle', target: null, carry: 0, carryType: null, speed, cd: 0 }; s.units.push(u); return u }
export function newBattle(cfg) {
  const s = {
    map: seedMap(), units: [], buildings: [], shots: [], events: [], over: null, score: 0, elapsed: 0, ai: 0,
    nodes: [...GOLD.map(([c, r]) => ({ c, r, type: 'gold', amount: 250, full: 250 })), ...WOOD.map(([c, r]) => ({ c, r, type: 'wood', amount: 200, full: 200 }))],
    gold: cfg.startGold, wood: Math.round(cfg.startGold * 0.5), enemyGold: cfg.enemyGold, enemyWood: 60, seen: new Uint8Array(COLS * ROWS),
  }
  addBuilding(s, 2, 2, 'townhall', 'player'); addBuilding(s, COLS - 5, ROWS - 5, 'townhall', 'enemy')
  for (let i = 0; i < 2; i++) addUnit(s, 3 + i, 4, 'peasant', 'player')
  for (let i = 0; i < 3; i++) addUnit(s, COLS - 6 + i, ROWS - 6, 'peasant', 'enemy')
  return s
}

export const people = (s) => ({ used: s.units.filter((u) => u.side === 'player').length, cap: 6 + s.buildings.filter((b) => b.side === 'player' && b.type === 'farm' && b.hp > 0).length * BUILDINGS.farm.room })
const occupied = (s, c, r, n) => { for (let dr = 0; dr < n; dr++) for (let dc = 0; dc < n; dc++) { const x = c + dc, y = r + dr; if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return true; for (const b of s.buildings) { const t = BUILDINGS[b.type].tiles; if (b.hp > 0 && x >= b.c && x < b.c + t && y >= b.r && y < b.r + t) return true } } return false }
const rough = (s, c, r, n) => { for (let dr = 0; dr < n; dr++) for (let dc = 0; dc < n; dc++) if (s.map[(r + dr) * COLS + c + dc] !== GRASS) return true; return false }
const dear = (s, { g, w }) => (s.gold < g ? 'gold' : s.wood < w ? 'wood' : null)
export const canBuild = (s, c, r, type) => s.buildings.some((b) => b.side === 'player' && b.hp > 0 && Math.hypot(b.c - c, b.r - r) < 10) && !occupied(s, c, r, BUILDINGS[type].tiles) && !rough(s, c, r, BUILDINGS[type].tiles)
export function build(s, c, r, type) {
  const { cost } = BUILDINGS[type]
  if (dear(s, cost) || !canBuild(s, c, r, type)) return null
  s.gold -= cost.g; s.wood -= cost.w
  return addBuilding(s, c, r, type, 'player')
}
const homeOf = (s, type) => s.buildings.find((b) => b.side === 'player' && b.type === (type === 'peasant' ? 'townhall' : 'barracks') && b.hp > 0)
export const waiting = (s, type) => homeOf(s, type)?.queue.filter((q) => q.type === type).length ?? 0
export function whyNot(s, type) {
  if (BUILDINGS[type]) return dear(s, BUILDINGS[type].cost)
  if (!homeOf(s, type)) return 'house'
  const { used, cap } = people(s), queued = s.buildings.reduce((n, b) => n + (b.side === 'player' ? b.queue.length : 0), 0) // in training counts too
  return dear(s, UNITS[type].cost) ?? (used + queued + 1 > cap ? 'people' : null)
}
export function train(s, type) {
  if (whyNot(s, type)) return false
  const { cost, time } = UNITS[type]
  s.gold -= cost.g; s.wood -= cost.w
  homeOf(s, type).queue.push({ type, left: time })
  return true
}
// Who is at this spot: an enemy, one of his buildings, or something to gather.
export function what(s, x, y) {
  const enemy = s.units.find((u) => u.side === 'enemy' && Math.hypot(u.x - x, u.y - y) < 12) ?? s.buildings.find((b) => { const n = BUILDINGS[b.type].tiles * TILE; return b.side === 'enemy' && b.hp > 0 && x >= b.c * TILE && x <= b.c * TILE + n && y >= b.r * TILE && y <= b.r * TILE + n })
  const c = Math.floor(x / TILE), r = Math.floor(y / TILE)
  return { enemy, node: s.nodes.find((n) => n.amount > 0 && n.c === c && n.r === r) }
}
const spot = (t) => (t.x != null ? [t.x, t.y] : [t.c * TILE + TILE, t.r * TILE + TILE])
export function order(s, chosen, x, y) {
  const { enemy, node } = what(s, x, y)
  for (const u of s.units) {
    if (!chosen.has(u.id) || u.side !== 'player') continue
    if (enemy) { u.task = 'attack'; u.target = enemy; [u.tx, u.ty] = spot(enemy) } else if (node && u.type === 'peasant') { u.task = 'gather'; u.target = node; u.tx = node.c * TILE + TILE / 2; u.ty = node.r * TILE + TILE / 2 } else { u.task = 'move'; u.target = null; u.tx = x; u.ty = y }
  }
  return enemy ? 'attack' : node ? 'gather' : 'move'
}

const go = (u, dt) => { const dx = u.tx - u.x, dy = u.ty - u.y, d = Math.hypot(dx, dy); if (d < 1) return; u.x += (dx / d) * u.speed * dt; u.y += (dy / d) * u.speed * dt }
const reveal = (s, cx, cy, radius) => { for (let r = Math.max(0, Math.floor(cy - radius)); r <= Math.min(ROWS - 1, Math.ceil(cy + radius)); r++) for (let c = Math.max(0, Math.floor(cx - radius)); c <= Math.min(COLS - 1, Math.ceil(cx + radius)); c++) if (Math.hypot(c - cx, r - cy) <= radius) s.seen[r * COLS + c] = 2 }
const near = (list, u) => list.sort((a, b) => Math.hypot(a.c * TILE - u.x, a.r * TILE - u.y) - Math.hypot(b.c * TILE - u.x, b.r * TILE - u.y))[0]

// From Medium on the enemy knows what it needs: two of three peasants bring gold, and
// the barracks come before the farms.
const clever = (cfg) => cfg.aiAggro >= 1

function think(s, cfg, dt, any) {
  s.ai += dt
  if (s.ai < 0.6 / Math.max(0.2, cfg.aiAggro)) return
  s.ai = 0
  const his = (type) => s.buildings.filter((b) => b.side === 'enemy' && b.type === type && b.hp > 0), hall = his('townhall')[0], workers = s.units.filter((u) => u.side === 'enemy' && u.type === 'peasant')
  if (!hall) return
  if (workers.length < Math.round(4 + cfg.aiAggro * 2.5) && hall.queue.length < 2 && s.enemyGold > 15) { s.enemyGold -= 15; hall.queue.push({ type: 'peasant', left: 2.5 }) }
  for (const p of workers) if (p.task === 'idle') {
    const left = s.nodes.filter((q) => q.amount > 0), want = workers.filter((u) => u.target?.type === 'wood').length * 3 < workers.length ? 'wood' : 'gold', some = clever(cfg) ? left.filter((q) => q.type === want) : []
    const n = near(some.length ? some : left, p); if (n) { p.task = 'gather'; p.target = n; p.tx = n.c * TILE + TILE / 2; p.ty = n.r * TILE + TILE / 2 } }
  const place = (type) => {
    const n = BUILDINGS[type].tiles
    for (let i = 0; i < 30; i++) { const c = hall.c + Math.floor(any() * 10) - 5, r = hall.r + Math.floor(any() * 10) - 5; if (c < 0 || r < 0 || c + n >= COLS || r + n >= ROWS || occupied(s, c, r, n) || rough(s, c, r, n)) continue; addBuilding(s, c, r, type, 'enemy'); return true }
    return false
  }
  const camp = his('barracks')[0]
  if (his('farm').length < (clever(cfg) && !camp ? 0 : 2) && s.enemyGold >= 40 && s.enemyWood >= 20) { if (place('farm')) { s.enemyGold -= 40; s.enemyWood -= 20 } } else if (!camp && s.enemyGold >= 80 && s.enemyWood >= 40) { if (place('barracks')) { s.enemyGold -= 80; s.enemyWood -= 40 } } else if (camp) {
    const n = { sword: 0, archer: 0, cavalry: 0 }
    for (const u of s.units) if (u.side === 'player' && u.type !== 'peasant') n[u.type]++
    const type = n.cavalry >= n.sword && n.cavalry >= n.archer ? 'sword' : n.sword >= n.archer ? 'archer' : 'cavalry', { cost, time } = UNITS[type]
    if (s.enemyGold >= cost.g && s.enemyWood >= cost.w && camp.queue.length < 3) { s.enemyGold -= cost.g; s.enemyWood -= cost.w; camp.queue.push({ type, left: time }) }
    const army = s.units.filter((u) => u.side === 'enemy' && u.type !== 'peasant')
    // A timid one waits for a bigger army before it marches.
    if (army.length >= Math.max(3, Math.round(8 - cfg.aiAggro * 3))) {
      const goal = s.buildings.filter((b) => b.side === 'player' && b.hp > 0).sort((a, b) => (b.type === 'townhall') - (a.type === 'townhall'))[0]
      if (goal) { let sent = 0; for (const u of army) if (u.task === 'idle') { u.task = 'attack'; u.target = goal; [u.tx, u.ty] = spot(goal); sent++ } if (sent) s.events.push({ type: 'march', n: sent }) }
    }
  }
}

function work(s, u, dt) { // a peasant with something to gather or to carry home → true when that was his turn
  if (u.task === 'gather' && u.target) {
    const n = u.target
    if (n.amount <= 0) { u.task = 'idle'; u.target = null; return true }
    const x = n.c * TILE + TILE / 2, y = n.r * TILE + TILE / 2
    if (Math.hypot(x - u.x, y - u.y) >= 12) { u.tx = x; u.ty = y; go(u, dt); return true }
    const take = Math.min(n.amount, 3 * dt)
    n.amount -= take; u.carry += take; u.carryType = n.type
    if (u.carry >= 8) { u.task = 'return'; const hall = near(s.buildings.filter((b) => b.side === u.side && b.type === 'townhall' && b.hp > 0), u); if (hall) { u.tx = (hall.c + 1) * TILE; u.ty = (hall.r + 1) * TILE } }
    return true
  }
  if (u.task !== 'return') return false
  if (Math.hypot(u.tx - u.x, u.ty - u.y) >= 20) { go(u, dt); return true }
  const gold = u.carryType === 'gold', got = u.carry * 1.4
  if (u.side === 'player') { if (gold) s.gold += got; else s.wood += got; s.events.push({ type: 'home', x: u.x, y: u.y, what: u.carryType, n: got }) } else if (gold) s.enemyGold += got; else s.enemyWood += got
  u.carry = 0
  if (u.target && u.target.amount > 0) u.task = 'gather'; else { u.task = 'idle'; u.target = null }
  return true
}

export function step(s, cfg, dt, any = Math.random) {
  if (s.over) return
  s.elapsed += dt
  for (let i = 0; i < s.seen.length; i++) if (s.seen[i] === 2) s.seen[i] = 1
  for (const u of s.units) if (u.side === 'player') reveal(s, u.x / TILE, u.y / TILE, cfg.fogRadius)
  for (const b of s.buildings) if (b.side === 'player' && b.hp > 0) reveal(s, b.c + 1, b.r + 1, cfg.fogRadius + 1)

  for (const b of s.buildings) {
    if (b.hp <= 0) continue
    if (b.queue.length && (b.queue[0].left -= dt) <= 0) { const { type } = b.queue.shift(), n = BUILDINGS[b.type].tiles, u = addUnit(s, b.c + Math.floor(n / 2), b.r + n, type, b.side); s.events.push({ type: 'trained', unit: u }) }
    if (b.type !== 'tower') continue
    b.cd = Math.max(0, b.cd - dt)
    if (b.cd > 0) continue
    const x = (b.c + 1) * TILE, y = (b.r + 1) * TILE, target = s.units.find((u) => u.side !== b.side && u.hp > 0 && Math.hypot(x - u.x, y - u.y) / TILE < BUILDINGS.tower.range)
    if (target) { b.cd = BUILDINGS.tower.every; s.shots.push({ x, y, x0: x, y0: y, tx: target.x, ty: target.y, target, dmg: BUILDINGS.tower.dmg, side: b.side, speed: 200, ttl: 2, tower: true }); s.events.push({ type: 'shot', x, y, tower: true }) }
  }

  for (const u of s.units) {
    if (u.hp <= 0) continue
    u.cd = Math.max(0, u.cd - dt)
    const info = UNITS[u.type]
    if (u.type === 'peasant' && work(s, u, dt)) continue
    // On the march to a house they turn on the soldiers who meet them.
    if (u.side === 'enemy' && clever(cfg) && u.task === 'attack' && u.target && !u.target.speed) { const foe = s.units.find((v) => v.side === 'player' && v.type !== 'peasant' && v.hp > 0 && Math.hypot(v.x - u.x, v.y - u.y) / TILE < 3); if (foe) u.target = foe }
    if (u.task === 'attack' && u.target && u.target.hp > 0) {
      const t = u.target, [tx, ty] = spot(t)
      if (Math.hypot(tx - u.x, ty - u.y) / TILE > info.range) { u.tx = tx; u.ty = ty; go(u, dt); continue }
      if (u.cd > 0) continue
      const dmg = info.dmg * (COUNTER[u.type]?.[t.type] ?? 1)
      u.cd = 0.9; t.hp -= dmg
      s.events.push({ type: 'blow', by: u, at: t, x: tx, y: ty, n: Math.round(dmg), strong: COUNTER[u.type]?.[t.type] > 1 })
      if (info.range > 1.5) s.shots.push({ x: u.x, y: u.y, x0: u.x, y0: u.y, tx, ty, target: t, dmg: 0, side: u.side, speed: 240, ttl: 1 })
      if (t.hp <= 0) s.events.push({ type: 'fell', who: t, x: tx, y: ty })
      continue
    }
    if (u.task === 'move' || u.task === 'attack') { go(u, dt); if (Math.hypot(u.tx - u.x, u.ty - u.y) < 4) u.task = 'idle'; continue }
    if (u.task === 'idle' && u.type !== 'peasant') { const enemy = s.units.find((v) => v.side !== u.side && v.hp > 0 && Math.hypot(v.x - u.x, v.y - u.y) / TILE < 4.5); if (enemy) { u.task = 'attack'; u.target = enemy } }
  }

  s.shots = s.shots.filter((p) => {
    p.ttl -= dt
    if (p.ttl <= 0) return false
    const a = Math.atan2(p.ty - p.y, p.tx - p.x)
    p.x += Math.cos(a) * p.speed * dt; p.y += Math.sin(a) * p.speed * dt
    if (Math.hypot(p.tx - p.x, p.ty - p.y) >= 8) return true
    if (p.target.hp > 0 && p.dmg > 0) { p.target.hp -= p.dmg; s.events.push({ type: 'blow', at: p.target, x: p.target.x || p.tx, y: p.target.y || p.ty, n: Math.round(p.dmg), side: p.side }); if (p.target.hp <= 0) s.events.push({ type: 'fell', who: p.target, x: p.target.x || p.tx, y: p.target.y || p.ty }) }
    return false
  })
  s.units = s.units.filter((u) => u.hp > 0)
  s.buildings = s.buildings.filter((b) => b.hp > -100)
  think(s, cfg, dt, any)

  const stands = (side) => s.buildings.some((b) => b.side === side && b.hp > 0 && (!cfg.victoryHQOnly || b.type === 'townhall'))
  if (!stands('player')) s.over = 'lost'
  else if (!stands('enemy')) { s.over = 'won'; s.score = Math.max(0, Math.floor(300 - s.elapsed) + s.units.filter((u) => u.side === 'player').length * 10) }
}
