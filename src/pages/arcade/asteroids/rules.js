// The game itself, without a picture and without React, so that
// scripts/test-asteroids.mjs can play it. Lengths are units of the field
// (800 x 600, what leaves it on one side comes back on the other), one step()
// is 1/60 second.
//
//   const s = newRun(cfg)          cfg: DIFFICULTIES.Medium, or a custom one
//   step(s, hands, tell)           hands: { left, right, aim, thrust, fire, jump }
//                                  aim: an angle the ship turns to, or null
//   tell(what, …)                  what has just happened, for eyes and ears
export const W = 800, H = 600
export const RADIUS = { 3: 42, 2: 26, 1: 14 }, PAYS = { 3: 20, 2: 50, 1: 100 }
export const TURN = 0.08, RECHARGE = 120, SAFE = 120, LIVES = 3
export const ROOM = 160 // from nearer the raider does not shoot, there would be no time to fly out of the way
export const GOAL = 10 // so many waves are a win; then it goes on

export const DIFFICULTIES = {
  Easy:   { startRocks: 3, rockSpeed: 0.8, saucerInterval: 1800, thrustPower: 0.12 },
  Medium: { startRocks: 4, rockSpeed: 1.2, saucerInterval: 1200, thrustPower: 0.18 },
  Hard:   { startRocks: 6, rockSpeed: 1.4, saucerInterval: 700,  thrustPower: 0.24 },
}
export const CUSTOM_SCHEMA = {
  startRocks:     { label: 'Starting rocks',   min: 2,    max: 10,   step: 1,    default: 4 },
  rockSpeed:      { label: 'Rock speed',       min: 0.4,  max: 2.5,  step: 0.1,  default: 1.2 },
  saucerInterval: { label: 'Saucer interval',  min: 400,  max: 3000, step: 100,  default: 1200 },
  thrustPower:    { label: 'Thrust power',     min: 0.06, max: 0.35, step: 0.02, default: 0.18 },
}

const wrap = (v, max) => (v < 0 ? v + max : v > max ? v - max : v)
const across = (d, max) => Math.min(Math.abs(d), max - Math.abs(d)) // the short way, over the edge if need be
const newShip = (safe) => ({ x: W / 2, y: H / 2, vx: 0, vy: 0, angle: -Math.PI / 2, thrust: false, safe, dead: 0, wait: 0 })

/* ── A run ───────────────────────────────────────── */
export function toWave(s, wave) {
  s.wave = wave
  s.rocks = []
  // Never on top of the ship, or of the place where the next one starts.
  const { x: sx, y: sy } = s.ship.dead ? newShip(0) : s.ship
  const many = Math.max(2, Math.round(s.cfg.startRocks + wave - 1))
  for (let i = 0; i < many; i++) {
    let x, y
    do { x = s.any() * W; y = s.any() * H } while (Math.hypot(across(x - sx, W), across(y - sy, H)) < 140)
    const a = s.any() * Math.PI * 2, fast = (0.6 + s.any() * 1.1) * s.cfg.rockSpeed
    s.rocks.push({ x, y, vx: Math.cos(a) * fast, vy: Math.sin(a) * fast, size: 3, turn: s.any() * Math.PI * 2, spin: (s.any() - 0.5) * 0.02 })
  }
}

export function newRun(cfg, any = Math.random) {
  const s = { cfg, any, ship: newShip(60), shots: [], bolts: [], saucer: null, saucerIn: cfg.saucerInterval, wait: 0, latch: false, score: 0, lives: LIVES, over: false, won: false, fired: 0, hits: 0, cracked: 0 }
  toWave(s, 1)
  return s
}

function lose(s, tell, why) {
  if (s.ship.dead || s.ship.safe > 0) return
  s.ship.dead = 90
  s.lives--
  tell('lose', why)
  if (s.lives <= 0) { s.over = true; s.why = why; tell('over') }
}

function crack(s, r, tell) {
  s.score += PAYS[r.size]
  s.hits++
  s.cracked++
  const parts = []
  if (r.size > 1) for (let i = 0; i < 2; i++) {
    const a = s.any() * Math.PI * 2, fast = (1 + s.any() * 1.4) * s.cfg.rockSpeed
    parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * fast, vy: Math.sin(a) * fast, size: r.size - 1, turn: s.any() * Math.PI * 2, spin: (s.any() - 0.5) * 0.04 })
  }
  s.rocks.push(...parts)
  tell('crack', r, parts)
}

function fly(s, hands, tell) {
  const { ship } = s
  if (!hands.jump) s.latch = false // one jump a press
  if (ship.dead) {
    if (--ship.dead <= 0) { s.ship = newShip(SAFE); tell('back') }
    return
  }
  if (hands.aim !== null) { const off = Math.atan2(Math.sin(hands.aim - ship.angle), Math.cos(hands.aim - ship.angle)); ship.angle += Math.max(-TURN, Math.min(TURN, off)) }
  if (hands.left) ship.angle -= TURN
  if (hands.right) ship.angle += TURN
  ship.thrust = hands.thrust
  if (ship.thrust) {
    ship.vx += Math.cos(ship.angle) * s.cfg.thrustPower
    ship.vy += Math.sin(ship.angle) * s.cfg.thrustPower
    const fast = Math.hypot(ship.vx, ship.vy)
    if (fast > 6) { ship.vx *= 6 / fast; ship.vy *= 6 / fast }
  }
  ship.vx *= 0.995; ship.vy *= 0.995
  ship.x = wrap(ship.x + ship.vx, W); ship.y = wrap(ship.y + ship.vy, H)

  if (ship.wait > 0 && --ship.wait === 0) tell('charged')
  if (hands.jump && !s.latch && ship.wait <= 0) {
    s.latch = true
    if (s.any() < 0.1) lose(s, tell, 'jump')
    else {
      const from = [ship.x, ship.y]
      ship.x = s.any() * W; ship.y = s.any() * H
      ship.vx = ship.vy = 0
      ship.safe = 40
      tell('jump', from)
    }
    ship.wait = RECHARGE
  }
  if (ship.safe > 0) ship.safe--

  s.wait--
  if (hands.fire && s.wait <= 0 && s.shots.length < 4) {
    const cos = Math.cos(ship.angle), sin = Math.sin(ship.angle)
    s.shots.push({ x: ship.x + cos * 14, y: ship.y + sin * 14, vx: cos * 8 + ship.vx, vy: sin * 8 + ship.vy, life: 55 })
    s.wait = 10
    s.fired++
    tell('shoot')
  }
}

export function step(s, hands, tell) {
  fly(s, hands, tell)
  for (const r of s.rocks) { r.x = wrap(r.x + r.vx, W); r.y = wrap(r.y + r.vy, H); r.turn += r.spin }
  const open = () => !s.ship.dead && s.ship.safe <= 0
  if (open() && s.rocks.some((r) => Math.hypot(r.x - s.ship.x, r.y - s.ship.y) < RADIUS[r.size] - 6)) lose(s, tell, 'rock')

  for (const b of s.shots) { b.x = wrap(b.x + b.vx, W); b.y = wrap(b.y + b.vy, H); b.life-- }
  for (let i = s.shots.length - 1; i >= 0; i--) {
    const b = s.shots[i]
    if (b.life <= 0) { s.shots.splice(i, 1); continue }
    for (let j = s.rocks.length - 1; j >= 0; j--) {
      const r = s.rocks[j]
      if (Math.hypot(b.x - r.x, b.y - r.y) >= RADIUS[r.size]) continue
      s.rocks.splice(j, 1); s.shots.splice(i, 1)
      crack(s, r, tell)
      break
    }
  }
  const u = s.saucer, every = s.cfg.saucerInterval
  const hit = u ? s.shots.findLastIndex((b) => Math.hypot(b.x - u.x, b.y - u.y) < 18) : -1
  if (hit >= 0) {
    const pays = u.small ? 1000 : 200
    s.shots.splice(hit, 1)
    s.score += pays
    s.hits++
    s.saucer = null
    s.saucerIn = every
    tell('saucerHit', u, pays)
  }

  s.saucerIn--
  if (s.saucerIn <= 0 && !s.saucer) {
    const right = s.any() < 0.5
    s.saucer = { x: right ? -20 : W + 20, y: 60 + s.any() * (H - 120), vx: right ? 1.4 : -1.4, small: s.score > 6000 || s.wave >= 3, wait: 90, t: 0 }
    tell('saucer', s.saucer)
  }
  if (s.saucer) {
    const o = s.saucer
    o.t++
    o.x += o.vx
    o.y += Math.sin(o.t * 0.05) * 0.6
    if (--o.wait <= 0 && (s.ship.dead || Math.hypot(s.ship.x - o.x, s.ship.y - o.y) > ROOM)) {
      let a = Math.atan2(s.ship.y - o.y, s.ship.x - o.x)
      if (!o.small) a += (s.any() - 0.5) * 0.5
      s.bolts.push({ x: o.x, y: o.y, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, life: 90 })
      o.wait = 60 + s.any() * 60
      tell('bolt', o)
    }
    if (o.x < -40 || o.x > W + 40) { s.saucer = null; s.saucerIn = every * 0.75 + s.any() * every * 0.5; tell('saucerGone') }
  }
  for (const b of s.bolts) { b.x = wrap(b.x + b.vx, W); b.y = wrap(b.y + b.vy, H); b.life-- }
  s.bolts = s.bolts.filter((b) => b.life > 0)
  if (open()) {
    const at = s.bolts.findLastIndex((b) => Math.hypot(b.x - s.ship.x, b.y - s.ship.y) < 10)
    if (at >= 0) { s.bolts.splice(at, 1); lose(s, tell, 'saucer') }
  }

  if (!s.rocks.length && !s.over) {
    toWave(s, s.wave + 1)
    if (s.wave > GOAL) s.won = true
    tell('wave')
  }
}
