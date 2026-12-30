// Icy Tower, the rules: up a shaft of ice by kicking off its two walls, with
// something hot rising from below. No picture and no React in here.
//
//   const s = newRun(cfg, seed)
//   step(s, dt, { left, right, up }, tell)     dt in seconds
//   tell('kick', side, chain, hop)   off a wall; side -1 left, 1 right; hop: the same wall twice
//   tell('land', ledge, speed) · tell('jump', from)   from: 'floor', 'ledge' (jump still held), 'air'
//   tell('end')
//
// The world is 400 x 640. It moves down instead of the climber going up: s.up
// is how far, in units. Ledges and the heat carry their place on the screen.
export const W = 400, H = 640
export const WALL = 30, HALF = 14, FLOOR = 90 // the walls, half a climber, from one floor to the next
export const EYE = H * 0.45                    // the climber never gets higher on the screen
const GRAVITY = 1200, RUN = 320, LAG = 100, FRAME = 1 / 60
export const GOAL = 180 // the floor where the tower ends; it goes on after that

// reach: from how far the hooves still get to a wall when the arrow changed a
// little early. Whether each level can be won is played out in
// scripts/test-icy-tower.mjs.
export const DIFFICULTIES = {
  Easy:   { scrollBase: 20, wallKick: 300, jump: -760, comboTimeout: 1.5, reach: 26 },
  Medium: { scrollBase: 30, wallKick: 280, jump: -720, comboTimeout: 1.3, reach: 16 },
  Hard:   { scrollBase: 40, wallKick: 270, jump: -720, comboTimeout: 1.2, reach: 10 },
}
export const CUSTOM_SCHEMA = {
  scrollBase:   { label: 'Speed of the lava', min: 15, max: 80,  step: 1,  default: 30 },
  wallKick:     { label: 'Wall-kick strength', min: 150, max: 400, step: 10, default: 260 },
  jump:         { label: 'Jump (lower = higher)', min: -800, max: -500, step: 10, default: -680 },
  comboTimeout: { label: 'Time to the next wall (s)', min: 0.5, max: 2.0, step: 0.1, default: 1.2 },
  reach:        { label: 'Reach of the hooves (px)', min: 0, max: 30, step: 2, default: 0 },
}

const mulberry32 = (a) => () => {
  a |= 0; a = (a + 0x6D2B79F5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const ledge = (rand, y, least, more) => {
  const w = least + rand() * more
  return { x: 40 + rand() * (W - 80 - w), y, w, h: 12 }
}

export function newRun(cfg, seed) {
  const rand = mulberry32(seed), ledges = [{ x: WALL, y: H - 60, w: W - 2 * WALL, h: 12 }]
  let y = H - 60 - FLOOR
  for (let i = 1; i < 40; i++, y -= FLOOR) if (rand() < 0.55) ledges.push(ledge(rand, y, 60, 90))
  return {
    cfg, rand, ledges, lastY: y,
    x: W / 2, y: H - 60, vx: 0, vy: 0, dir: 1, stands: true, wall: 0,
    up: 0, floor: 0, time: 0, over: false,
    chain: 0, since: 0, most: 0, // kicks in a row, seconds since the last one, the longest row
    heat: H + LAG, rising: 30,   // where the lava stands, and how fast it comes
  }
}

export function step(s, dt, hands, tell) {
  if (s.over) return
  const { cfg } = s, steer = (hands.left ? -1 : 0) + (hands.right ? 1 : 0), was = s.vy, ran = s.vx
  s.time += dt
  // Eased, so the shove of a wall kick is felt before one steers.
  s.vx += (steer * RUN - s.vx) * (1 - (1 - 8 * FRAME) ** (dt / FRAME))
  // The same fall at every frame rate, and exactly the one of old at 60 a second.
  s.vy = Math.min(1400, was + GRAVITY * dt)
  const v = s.vy < 1400 ? (was + s.vy + GRAVITY * FRAME) / 2 : 1400
  s.x += s.vx * dt
  s.y += v * dt

  let side = s.x - HALF <= WALL ? -1 : s.x + HALF >= W - WALL ? 1 : 0
  if (side) s.x = side < 0 ? WALL + HALF : W - WALL - HALF
  else if (hands.up && ran * s.vx <= 0) { // turned back just before a wall
    if (ran < 0 && s.wall >= 0 && s.x - HALF - WALL <= cfg.reach) side = -1
    if (ran > 0 && s.wall <= 0 && W - WALL - HALF - s.x <= cfg.reach) side = 1
  }
  if (side && (hands.up || s.vy > 60)) {
    const hop = s.wall === side
    s.vx = -side * cfg.wallKick
    s.dir = -side
    s.chain = s.wall === -side && s.since < cfg.comboTimeout ? s.chain + 1 : 1
    s.most = Math.max(s.most, s.chain)
    // The other wall each time lifts more and more; the same wall twice is a hop,
    // which never takes away what the kick before it gave.
    s.vy = hop ? Math.min(s.vy, cfg.jump * 0.35) : cfg.jump * (1 + Math.min(5, s.chain) * 0.08)
    s.since = 0
    s.wall = side
    tell('kick', side, s.chain, hop)
  }

  if (s.vy > 0) for (const b of s.ledges) {
    if (s.x <= b.x - 12 || s.x >= b.x + b.w + 12 || s.y <= b.y - 4 || s.y >= b.y + b.h + 4 || s.y - v * dt > b.y) continue
    const hard = s.vy
    s.y = b.y
    s.vy = 0
    s.wall = 0
    if (hard > 60) tell('land', b, hard)
    s.stands = true
    if (hands.up) { s.vy = cfg.jump * 0.9; tell('jump', 'ledge') }
  }
  if (s.stands && hands.up && s.vy >= 0) {
    tell('jump', s.vy > 40 ? 'air' : 'floor')
    s.vy = cfg.jump
    s.stands = false
  }
  if (s.vy < 0) s.stands = false
  if (steer) s.dir = steer

  const rise = Math.max(0, EYE - s.y)
  if (rise) {
    s.y = EYE
    s.up += rise
    s.lastY += rise
    for (const b of s.ledges) b.y += rise
  }
  // The heat comes at its own pace. A climb leaves it behind, but never by more than LAG.
  s.heat = Math.min(H + LAG, s.heat + rise - s.rising * dt)
  s.floor = Math.max(s.floor, Math.floor(s.up / FLOOR))
  s.rising = cfg.scrollBase + Math.min(140, s.floor * 1.2)
  if (s.y > s.heat) { s.over = true; tell('end'); return }

  while (s.lastY > -80) {
    s.lastY -= FLOOR
    if (s.rand() < 0.6) s.ledges.push(ledge(s.rand, s.lastY, 55, 100))
  }
  s.ledges = s.ledges.filter((b) => b.y < H + 40)

  s.since += dt
  if (s.since > cfg.comboTimeout) s.chain = 0
}
