// The game itself, without a picture and without React, so that
// scripts/test-missile-command.mjs can play it. The field is W wide, missiles
// come in at the top and land at GROUND. One step() is 1/60 second.
//
//   const s = newRun(cfg)          cfg: DIFFICULTIES.Medium, or a custom one
//   step(s, hands, tell)           hands: { x, y, fire, fresh, silo }
//                                  fire: held; fresh: pressed anew since the
//                                  last step, which counts at once
//                                  x, y: the spot aimed at; silo: 0, 1 or 2
//                                  sends one from that silo, null from the
//                                  nearest. Held, it goes on every AGAIN steps
//   tell(what, …)                  what has just happened, for eyes and ears
export const W = 800, H = 600, GROUND = 540, REACH = 42, AGAIN = 16
export const GOAL = 8 // so many waves are a win; then it goes on
export const CITIES = [160, 240, 340, 460, 560, 660], SILOS = [80, 400, 720]
export const PAYS = { plain: 25, smart: 50, city: 100, shot: 5 }

export const DIFFICULTIES = {
  Easy:   { incomingRate: 0.5, mirvChance: 0.10, smartChance: 0.05, siloAmmo: 15 },
  Medium: { incomingRate: 1.0, mirvChance: 0.20, smartChance: 0.15, siloAmmo: 10 },
  Hard:   { incomingRate: 1.1, mirvChance: 0.30, smartChance: 0.30, siloAmmo: 10 },
}
export const CUSTOM_SCHEMA = {
  incomingRate: { label: 'Missiles per wave ×', min: 0.3, max: 3.0, step: 0.1,  default: 1.0 },
  mirvChance:   { label: 'Splitting missiles',  min: 0,   max: 0.7, step: 0.05, default: 0.20 },
  smartChance:  { label: 'Dodging missiles',    min: 0,   max: 0.6, step: 0.05, default: 0.15 },
  siloAmmo:     { label: 'Shots per silo',      min: 3,   max: 20,  step: 1,    default: 10 },
}

const SPEED = 6.4, LASTS = 40, BREAK = 72
export const standing = (s) => s.cities.filter((c) => c.alive).length
export const toCome = (s) => s.waiting + s.missiles.length

function startWave(s) {
  s.waiting = Math.max(3, Math.round((8 + s.level * 3) * s.cfg.incomingRate))
  s.active = true
  s.spawnIn = 0
  for (const silo of s.silos) { silo.ammo = s.cfg.siloAmmo; silo.alive = true }
}

export function newRun(cfg, any = Math.random) {
  const s = { cfg, any, cities: CITIES.map((x) => ({ x, alive: true })), silos: SILOS.map((x) => ({ x })), missiles: [], shots: [], blasts: [], score: 0, level: 1, rest: 0, held: false, again: 0, over: false, won: false, fired: 0, hits: 0 }
  startWave(s)
  return s
}

function launch(s, { x, y, silo: n }, tell) {
  const near = (best, o) => (o.ammo > 0 && (!best || Math.abs(o.x - x) < Math.abs(best.x - x)) ? o : best)
  const silo = n === null ? s.silos.reduce(near, null) : s.silos[n]
  if (!silo?.ammo) { tell('empty', silo); return }
  silo.ammo--
  s.fired++
  const from = GROUND - 4, dx = x - silo.x, dy = y - from, far = Math.hypot(dx, dy) || 1
  const shot = { x: silo.x, y: from, x0: silo.x, y0: from, tx: x, ty: y, vx: (dx / far) * SPEED, vy: (dy / far) * SPEED }
  s.shots.push(shot)
  tell('launch', shot, silo)
}

const missile = (x, y, to, speed, kind) => { const dx = to.x - x, dy = to.y - y, far = Math.hypot(dx, dy) || 1; return { x, y, x0: x, y0: y, vx: (dx / far) * speed, vy: (dy / far) * speed, splits: false, smart: false, ...kind } }

function spawn(s, tell) {
  const { any, level, cfg } = s, x = any() * W
  const targets = [...s.cities.filter((c) => c.alive).map((c) => ({ x: c.x, y: GROUND - 20 })), ...s.silos.filter((o) => o.alive).map((o) => ({ x: o.x, y: GROUND - 4 }))]
  const to = targets[Math.floor(any() * Math.max(1, targets.length))] ?? { x: W / 2, y: GROUND }
  const smart = level >= 3 && any() < cfg.smartChance, splits = level >= 2 && any() < cfg.mirvChance
  const m = missile(x, -20, to, 0.7 + level * 0.1, { smart, splits })
  s.missiles.push(m)
  tell('comes', m)
}

function dodge(s, m) {
  let ax = 0, ay = 0
  for (const b of s.blasts) { const dx = m.x - b.x, dy = m.y - b.y, d = Math.hypot(dx, dy) || 1; if (d < b.r * 2.2) { ax += (dx / d) * 0.06; ay += (dy / d) * 0.03 } }
  m.vx += ax
  // Dodging may slow one down, never turn it round: it has to land some time.
  m.vy = Math.max(0.6, m.vy + ay)
  if ((m.x < 10 && m.vx < 0) || (m.x > W - 10 && m.vx > 0)) m.vx *= -1
}

function fall(s, tell) {
  const { any } = s
  for (const m of s.missiles) { // also over the ones a split has just added
    if (m.smart) dodge(s, m)
    m.x += m.vx
    m.y += m.vy
    if (!m.splits || m.y <= 200 + any() * 60) continue
    m.dead = true
    const alive = s.cities.filter((c) => c.alive)
    for (let i = 0; i < 3; i++) s.missiles.push(missile(m.x, m.y, { x: alive.length ? alive[Math.floor(any() * alive.length)].x : 60 + any() * (W - 120), y: GROUND }, 0.9 + s.level * 0.1, { smart: m.smart }))
    tell('split', m)
  }
  s.missiles = s.missiles.filter((m) => {
    if (m.dead) return false
    if (m.y <= GROUND) return true
    const under = (o) => o.alive && Math.abs(o.x - m.x) < 30, city = s.cities.find(under), silo = !city && s.silos.find(under)
    if (city) city.alive = false
    if (silo) { silo.alive = false; silo.ammo = 0 }
    s.blasts.push({ x: m.x, y: GROUND - 6, r: 0, reach: 40, left: 60 })
    tell('lands', m, city, silo)
    return false
  })
}

function blasts(s, tell) {
  for (const o of s.shots) {
    o.x += o.vx
    o.y += o.vy
    const past = (v, d) => Math.sign(v) === Math.sign(d) || Math.abs(d) < 3
    if (!past(o.vx, o.x - o.tx) || !past(o.vy, o.y - o.ty)) continue
    o.dead = true
    const b = { x: o.x, y: o.y, r: 0, reach: REACH, left: LASTS, own: true, hits: 0 }
    s.blasts.push(b)
    tell('blast', b)
  }
  s.shots = s.shots.filter((o) => !o.dead)
  for (const b of s.blasts) {
    b.left--
    b.r = b.reach * Math.sin(Math.min(1, 1 - b.left / LASTS) * Math.PI)
    if (!b.own || b.left <= 0) continue
    for (let i = s.missiles.length - 1; i >= 0; i--) {
      const m = s.missiles[i]
      if (Math.hypot(m.x - b.x, m.y - b.y) >= b.r) continue
      s.missiles.splice(i, 1)
      s.hits++
      b.hits++
      const pays = PAYS[m.smart ? 'smart' : 'plain']
      s.score += pays
      tell('hit', m, pays, b)
    }
  }
  s.blasts = s.blasts.filter((b) => b.left > 0)
}

export function step(s, hands, tell) {
  if (s.rest && !--s.rest) { s.level++; startWave(s); tell('wave') }
  if (hands.fire) {
    if (hands.fresh || !s.held || --s.again <= 0) { launch(s, hands, tell); s.again = AGAIN }
  }
  s.held = hands.fire

  if (s.active) {
    if (--s.spawnIn <= 0 && s.waiting > 0) {
      spawn(s, tell)
      s.waiting--
      s.spawnIn = Math.max(15, 60 - s.level * 3) - s.any() * 30
    }
    if (!toCome(s)) {
      s.active = false
      s.rest = BREAK
      const city = standing(s) * PAYS.city, ammo = s.silos.reduce((n, o) => n + o.ammo * PAYS.shot, 0)
      s.score += city + ammo
      if (s.level >= GOAL) s.won = true
      tell('clear', city, ammo)
    }
  }
  fall(s, tell)
  blasts(s, tell)
  if (!standing(s)) { s.over = true; tell('over') }
}
