// Doodle Jump, the rules: something small that bounces by itself and has to be
// steered from leaf to leaf. No picture and no React in here.
//
//   const s = newRun(cfg, seed)
//   step(s, dt, steer, tell)     dt in seconds, steer from -1 to 1
//   tell('land', leaf) · tell('beat', bug) · tell('take', gift) · tell('gone', gift type)
//   tell('saved')   by a maple seed it had in reserve · tell('end', 'fall' | 'bug', bug)
//
// The world is 400 x 600. It moves down instead of the climber going up: s.up
// is how far, in units. Leaves, bugs and gifts carry their place on the screen.
export const GOAL = 1300 // points up to the stars: the win; it goes on after that
export const W = 400, H = 600
export const LEAF_W = 68, LEAF_H = 14
const FLY = { rocket: -720, jetpack: -900 }
export const LASTS = { rocket: 1.8, propeller: 3, jetpack: 4 }
const SPRING = -960, SPEED = 280, FRAME = 1 / 60

// more: by how much the chance of a bug grows with the height, at most. saves:
// maple seeds in reserve. Whether each level can be won is played out in
// scripts/test-doodle-jump.mjs.
export const DIFFICULTIES = {
  Easy:   { platGap: 40, monsterChance: 0.03, more: 0.05, gravity: 700,  jump: -600, saves: 3 },
  Medium: { platGap: 55, monsterChance: 0.05, more: 0.12, gravity: 900,  jump: -560, saves: 2 },
  Hard:   { platGap: 65, monsterChance: 0.06, more: 0.10, gravity: 1000, jump: -550, saves: 1 },
}
export const CUSTOM_SCHEMA = {
  platGap:       { label: 'Gap between leaves (px)', min: 30,  max: 100, step: 5,  default: 55 },
  monsterChance: { label: 'Chance of a bug',         min: 0,   max: 0.25, step: 0.01, default: 0.05 },
  gravity:       { label: 'Gravity',                 min: 500, max: 1400, step: 25, default: 900 },
  jump:          { label: 'Jump (lower = higher)',   min: -720, max: -420, step: 10, default: -560 },
  saves:         { label: 'Maple seeds in reserve',  min: 0,   max: 5, step: 1, default: 0 },
}

const mulberry32 = (a) => () => {
  a |= 0; a = (a + 0x6D2B79F5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

function makeLeaf(rand, y, score) {
  const r = rand(), x = 15 + rand() * (W - LEAF_W - 30), roll = rand()
  let type = 'static'
  if (score > 5 && roll < 0.14) type = 'moving'
  else if (score > 10 && roll < 0.24) type = 'breakable'
  else if (roll < 0.29 && score > 3) type = 'cloud'
  if (roll > 0.94) type = 'spring'
  return { x, y, type, dx: type === 'moving' ? (r > 0.5 ? 60 : -60) : 0, alive: true }
}

export function newRun(cfg, seed) {
  const rand = mulberry32(seed), leaves = [{ x: W / 2 - LEAF_W / 2, y: H - 80, type: 'static', dx: 0, alive: true }]
  for (let i = 0, y = H - 130; i < 30; i++) { leaves.push(makeLeaf(rand, y, 0)); y -= cfg.platGap + rand() * 30 }
  return {
    cfg, rand, leaves, bugs: [], gifts: [],
    // Starts on the way up, so a held arrow can't walk it off the first leaf.
    x: W / 2, y: H - 100, vx: 0, vy: cfg.jump, dir: 1, power: null, powerT: 0,
    up: 0, bonus: 0, score: 0, time: 0, over: null, beaten: 0, saves: cfg.saves ?? 0,
    lastY: leaves.at(-1).y,
    solidY: leaves.at(-1).y, // the last leaf that holds
  }
}

function grow(s) {
  while (s.lastY > -80) {
    const { cfg, rand } = s, gap = cfg.platGap + rand() * (30 + Math.min(60, s.score * 0.5))
    // Always within one jump of the last leaf that holds, or the climb would
    // simply end where a wide gap comes up.
    s.lastY = Math.max(s.lastY - gap, s.solidY - 0.85 * cfg.jump * cfg.jump / (2 * cfg.gravity))
    const leaf = makeLeaf(rand, s.lastY, s.score)
    s.leaves.push(leaf)
    if (leaf.type !== 'breakable') s.solidY = s.lastY
    if (rand() < cfg.monsterChance + Math.min(cfg.more ?? 0.15, s.score * 0.002)) s.bugs.push({ x: 40 + rand() * (W - 80), y: s.lastY - 24, r: 16, dir: rand() > 0.5 ? 1 : -1, phase: rand() * 6.28, alive: true })
    if (rand() < 0.06) s.gifts.push({ type: ['rocket', 'propeller', 'jetpack'][(rand() * 3) | 0], x: 30 + rand() * (W - 60), y: s.lastY - 20, alive: true })
  }
}

// A maple seed in reserve carries it on, once each.
function saved(s, tell) {
  if (!s.saves) return false
  s.saves--
  s.y = Math.min(s.y, H + 40) // or the same fall would cost the next seed too
  s.power = 'propeller'; s.powerT = LASTS.propeller
  tell('saved')
  return true
}

export function step(s, dt, steer, tell) {
  if (s.over) return
  const { cfg } = s, was = s.vy
  s.time += dt
  s.vx = steer * SPEED
  // The same fall at every frame rate, and exactly the one of old at 60 a second.
  let v
  if (FLY[s.power]) s.vy = v = FLY[s.power]
  else if (s.power) s.vy = v = Math.min(was, -400)
  else { s.vy = Math.min(1400, was + cfg.gravity * dt); v = s.vy < 1400 ? (was + s.vy + cfg.gravity * FRAME) / 2 : 1400 }
  s.x += s.vx * dt
  s.y += v * dt
  if (s.x < -20) s.x = W + 20
  if (s.x > W + 20) s.x = -20
  if (s.vx > 5) s.dir = 1; else if (s.vx < -5) s.dir = -1

  const rise = H * 0.4 - s.y
  if (rise > 0) {
    s.y = H * 0.4
    s.up += rise; s.lastY += rise; s.solidY += rise
    for (const list of [s.leaves, s.bugs, s.gifts]) for (const o of list) o.y += rise
    s.score = Math.max(s.score, Math.floor(s.up / 10) + s.bonus)
  }
  grow(s)

  for (const p of s.leaves) if (p.dx) {
    p.x += p.dx * dt
    if (p.x < 10) { p.x = 10; p.dx = Math.abs(p.dx) }
    if (p.x + LEAF_W > W - 10) { p.x = W - 10 - LEAF_W; p.dx = -Math.abs(p.dx) }
  }
  for (const m of s.bugs) {
    m.phase += dt * 3
    m.x += m.dir * 40 * dt
    m.y += Math.sin(m.phase) * 24 * dt
    if (m.x < 20 || m.x > W - 20) m.dir *= -1
  }

  if (s.vy > 0 && !s.power) for (const p of s.leaves) {
    if (!p.alive || s.x <= p.x - 6 || s.x >= p.x + LEAF_W + 6 || s.y <= p.y - 6 || s.y >= p.y + LEAF_H + 6) continue
    if (p.type === 'spring') s.vy = SPRING
    else if (p.type === 'breakable') p.alive = false
    else s.vy = cfg.jump
    if (p.type === 'cloud') p.alive = false
    tell('land', p)
  }

  for (const m of s.bugs) {
    if (!m.alive || (s.x - m.x) ** 2 + (s.y - m.y) ** 2 >= (m.r + 14) ** 2) continue
    if (s.vy > 40 && s.y < m.y - 4) {
      m.alive = false
      s.vy = cfg.jump
      s.bonus += 20; s.score += 20; s.beaten++
      tell('beat', m)
    } else if (!s.power && !saved(s, tell)) { s.over = 'bug'; tell('end', 'bug', m); return }
  }

  for (const g of s.gifts) if (g.alive && (s.x - g.x) ** 2 + (s.y - g.y) ** 2 < 26 * 26) {
    g.alive = false
    s.power = g.type; s.powerT = LASTS[g.type]
    tell('take', g)
  }
  if (s.power && (s.powerT -= dt) <= 0) { const was = s.power; s.power = null; tell('gone', was) }

  s.leaves = s.leaves.filter((p) => p.y < H + 20)
  s.bugs = s.bugs.filter((m) => m.alive && m.y < H + 40)
  s.gifts = s.gifts.filter((g) => g.alive && g.y < H + 40)
  if (s.y > H + 40 && !saved(s, tell)) { s.over = 'fall'; tell('end', 'fall') }
}
