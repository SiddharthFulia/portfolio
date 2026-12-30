// The game itself, without a picture and without React, so that
// scripts/test-defender.mjs can play it. Lengths are units of the land: it is
// 3600 long and goes round, 480 high with the sky. One step() is 1/60 second.
//
//   const s = newRun(cfg)          cfg: DIFFICULTIES.Medium, or a custom one
//   step(s, hands, tell)           hands: { left, right, up, down, fire, bomb, warp }
//                                  bomb and warp count once a press
//   tell(what, …)                  what has just happened, for eyes and ears
export const LAND = 3600, H = 480, SEEN = 720 // SEEN: what bombs and enemies count as near
export const GROUND = 400, SKY = 44 // the people stand on 390; nobody flies above SKY
export const FEET = GROUND - 10, SAFE = 60, LIVES = 3, WARPS = 3, MOST_BOMBS = 5, DEEP = 60
export const ROOM = 130 // from nearer nobody shoots, there would be no time to fly out of the way
export const GOAL = 10 // so many waves are a win; then it goes on
const PULL = 0.05, FASTEST = 3 // how a fall begins, and how it ends: at an even 3 nobody could ever be caught
export const PAYS = { lander: 150, mutant: 250, caught: 500 }

// `shots`: how often a lander shoots, 1 is about once in eight seconds.
export const DIFFICULTIES = {
  Easy:   { humanCount: 6,  landerSpeed: 0.3, smartBombs: 5, warpCd: 5, shots: 0.3 },
  Medium: { humanCount: 10, landerSpeed: 0.4, smartBombs: 3, warpCd: 8, shots: 0.7 },
  Hard:   { humanCount: 10, landerSpeed: 0.6, smartBombs: 1, warpCd: 15, shots: 1 },
}
export const CUSTOM_SCHEMA = {
  humanCount:  { label: 'Humans',       min: 4,   max: 14,  step: 1,   default: 10 },
  landerSpeed: { label: 'Lander speed', min: 0.2, max: 0.9, step: 0.05, default: 0.4 },
  smartBombs:  { label: 'Smart bombs',  min: 0,   max: 8,   step: 1,   default: 3 },
  warpCd:      { label: 'Warp cooldown', min: 3,  max: 20,  step: 1,   default: 8 },
}

const DT = 1 / 60
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const wrap = (x) => ((x % LAND) + LAND) % LAND
// The short way from b to a, round the land if need be.
export const apart = (a, b) => { const d = a - b; return d > LAND / 2 ? d - LAND : d < -LAND / 2 ? d + LAND : d }
export const living = (s) => s.people.filter((p) => p.alive).length

/* ── A run ───────────────────────────────────────── */
export function toWave(s, wave) {
  const { any, cfg } = s, near = SEEN / 2 + 40 // never closer, or the ship is hit before it can move
  s.wave = wave
  s.people = Array.from({ length: cfg.humanCount }, () => ({ x: any() * LAND, y: FEET, dir: any() < 0.5 ? -1 : 1, alive: true, by: null, falls: false, from: 0 }))
  s.landers = Array.from({ length: 5 + wave * 2 }, () => ({ x: wrap(s.ship.x + near + any() * (LAND - near * 2)), y: 60 + any() * 120, lifts: false, to: null }))
  s.mutants = []
}

export function newRun(cfg, any = Math.random) {
  const s = { cfg, any, ship: { x: LAND / 2, y: 200, vx: 0, vy: 0, dir: 1, alive: true, gone: 0 }, shots: [], bolts: [], bombs: cfg.smartBombs, warps: WARPS, recharge: 0, wait: 0, safe: SAFE, score: 0, lives: LIVES, over: false, won: false, held: {}, fired: 0, hits: 0, caught: 0, lost: 0 }
  toWave(s, 1)
  return s
}

// A lander that is gone lets go of whom it was carrying.
function drop(l, tell) {
  const p = l.to
  if (!p || p.by !== l) return
  p.by = null
  p.falls = true
  p.vy = 0
  p.from = p.y
  tell('falls', p)
}
function hit(s, kind, o, tell, by) {
  o.dead = true
  s.score += PAYS[kind]
  tell('hit', kind, o, by)
  if (kind === 'lander') drop(o, tell)
}
function bang(s, tell, why) {
  s.ship.alive = false
  s.ship.gone = 0
  s.why = why
  tell('lose', why)
}
const lose = (s, tell, why) => { if (s.ship.alive && s.safe <= 0) bang(s, tell, why) }

function bomb(s, tell) {
  if (s.bombs <= 0 || !s.ship.alive) return
  s.bombs--
  tell('bomb')
  for (const [kind, list] of [['lander', s.landers], ['mutant', s.mutants]]) for (const o of list) if (Math.abs(apart(o.x, s.ship.x)) < SEEN / 2 + 100) hit(s, kind, o, tell, 'bomb')
}
function warp(s, tell) {
  if (s.warps <= 0 || !s.ship.alive || s.recharge > 0) return
  s.recharge = s.cfg.warpCd
  s.warps--
  if (s.any() < 0.15) { bang(s, tell, 'warp'); return }
  const from = [s.ship.x, s.ship.y]
  s.ship.x = wrap(s.any() * LAND)
  s.ship.y = 80 + s.any() * 200
  tell('warp', from)
}
function fire(s, tell) {
  if (s.wait > 0 || !s.ship.alive) return
  s.shots.push({ x: s.ship.x, y: s.ship.y, vx: 10 * s.ship.dir, life: 60 })
  s.wait = 5
  s.fired++
  tell('shoot')
}

function fly(s, hands) {
  const { ship } = s, push = 900 * DT
  if (hands.up) ship.vy -= push
  if (hands.down) ship.vy += push
  if (hands.left) { ship.dir = -1; ship.vx -= push }
  if (hands.right) { ship.dir = 1; ship.vx += push }
  ship.vx = clamp(ship.vx * 0.94, -400, 400)
  ship.vy = clamp(ship.vy * 0.9, -260, 260)
  ship.x = wrap(ship.x + ship.vx * DT)
  ship.y = clamp(ship.y + ship.vy * DT, SKY + 20, GROUND - 20)
}

function shootAt(s, o, fast, tell) {
  const dx = apart(s.ship.x, o.x), dy = s.ship.y - o.y, d = Math.hypot(dx, dy)
  if (d < ROOM) return
  s.bolts.push({ x: o.x, y: o.y, vx: (dx / d) * fast, vy: (dy / d) * fast, life: 80 })
  tell('bolt', o)
}

function walk(s, tell) {
  for (const p of s.people) {
    if (!p.alive) continue
    if (p.by) { p.x = p.by.x; p.y = p.by.y + 18 } else if (p.falls) {
      p.vy = Math.min(FASTEST, p.vy + PULL)
      p.y += p.vy
      if (p.y >= FEET) {
        p.y = FEET
        p.falls = false
        if (p.y - p.from > DEEP) { p.alive = false; s.lost++; tell('dies', p) } else tell('lands', p)
      }
    } else {
      if (s.any() < 0.01) p.dir *= -1
      p.x = wrap(p.x + p.dir * 0.3)
    }
  }
}

function hunt(s, tell) {
  for (const l of s.landers) {
    if (l.dead) continue
    if (!l.lifts) {
      if (!l.to || !l.to.alive || l.to.by) l.to = s.people.find((p) => p.alive && !p.by) || null
      l.y = Math.min(l.y + s.cfg.landerSpeed, GROUND - 30) // hovers there until somebody is below
      if (l.to) {
        const dx = apart(l.to.x, l.x)
        l.x = wrap(l.x + Math.sign(dx) * 0.4)
        if (Math.abs(dx) < 8 && Math.abs(l.y - (GROUND - 30)) < 12) { l.lifts = true; l.to.by = l; tell('taken', l) }
      }
    } else {
      l.y -= 0.6
      if (l.y < SKY + 10 && l.to) {
        s.mutants.push({ x: l.x, y: l.y, vx: (s.any() - 0.5) * 3, vy: (s.any() - 0.5) * 2 })
        l.to.alive = false
        l.dead = true
        s.lost++
        tell('mutant', l)
      }
    }
    if (s.any() < 0.002 * (s.cfg.shots ?? 1) && Math.abs(apart(l.x, s.ship.x)) < SEEN / 2) shootAt(s, l, 4, tell)
  }
  s.landers = s.landers.filter((l) => !l.dead)

  for (const m of s.mutants) {
    if (m.dead) continue
    const dx = apart(s.ship.x, m.x), dy = s.ship.y - m.y, d = Math.hypot(dx, dy) || 1
    m.vx = m.vx * 0.94 + (dx / d) * 0.4
    m.vy = m.vy * 0.94 + (dy / d) * 0.3
    m.x = wrap(m.x + m.vx)
    m.y = clamp(m.y + m.vy, SKY + 10, GROUND - 10)
    if (s.any() < 0.006) shootAt(s, m, 5, tell)
  }
  s.mutants = s.mutants.filter((m) => !m.dead)
}

export function step(s, hands, tell) {
  const { ship } = s
  // Bomb and warp work as soon as they are pressed, once a press.
  for (const [name, act] of [['bomb', bomb], ['warp', warp]]) { if (hands[name] && !s.held[name]) act(s, tell); s.held[name] = hands[name] }

  s.safe = Math.max(0, s.safe - 1)
  if (!ship.alive) {
    ship.gone += DT
    if (ship.gone <= 1.4) return
    s.lives--
    if (s.lives <= 0) { s.over = true; tell('over'); return }
    Object.assign(ship, { alive: true, gone: 0, vx: 0, vy: 0 })
    s.safe = SAFE
    tell('back')
    return
  }
  s.wait = Math.max(0, s.wait - 1)
  if (hands.fire) fire(s, tell)
  const was = s.recharge
  s.recharge = Math.max(0, s.recharge - DT)
  if (was > 0 && !s.recharge && s.warps) tell('charged')
  fly(s, hands)

  for (const b of s.shots) { b.x = wrap(b.x + b.vx); b.life-- }
  s.shots = s.shots.filter((b) => b.life > 0)
  for (const b of s.bolts) { b.x = wrap(b.x + b.vx); b.y += b.vy; b.life-- }
  s.bolts = s.bolts.filter((b) => b.life > 0 && !b.dead)
  walk(s, tell)
  hunt(s, tell)

  for (const b of s.shots) for (const [kind, list] of [['lander', s.landers], ['mutant', s.mutants]]) {
    if (b.dead) break
    const o = list.find((e) => Math.abs(apart(e.x, b.x)) < 12 && Math.abs(e.y - b.y) < 12)
    if (o) { b.dead = true; s.hits++; hit(s, kind, o, tell, 'shot') }
  }
  s.shots = s.shots.filter((b) => !b.dead)
  s.landers = s.landers.filter((l) => !l.dead)
  s.mutants = s.mutants.filter((m) => !m.dead)

  const near = (o, r) => Math.abs(apart(o.x, ship.x)) < r && Math.abs(o.y - ship.y) < r
  const bolt = s.bolts.find((b) => near(b, 12))
  if (bolt) { bolt.dead = true; lose(s, tell, 'shot') }
  const l = s.landers.find((o) => near(o, 14))
  if (l) { l.dead = true; lose(s, tell, 'lander'); tell('crash', 'lander', l); drop(l, tell) }
  const m = s.mutants.find((o) => near(o, 14))
  if (m) { m.dead = true; lose(s, tell, 'mutant'); tell('crash', 'mutant', m) }

  for (const p of s.people) {
    if (!p.alive || !p.falls || !near(p, 14)) continue
    s.score += PAYS.caught
    s.caught++
    p.falls = false
    tell('caught', p)
    p.y = FEET
  }

  if (!s.landers.length && !s.mutants.length) {
    const more = s.bombs < MOST_BOMBS
    if (more) s.bombs++
    toWave(s, s.wave + 1)
    if (s.wave > GOAL) s.won = true
    tell('wave', more)
  }
  if (!living(s) && !s.mutants.length) {
    for (let i = 0; i < 6; i++) s.mutants.push({ x: s.any() * LAND, y: 60 + s.any() * 100, vx: 0, vy: 0 })
    tell('swarm')
  }
}
