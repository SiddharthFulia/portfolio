// The slingshot itself, without a picture and without React, so that
// scripts/test-slings.mjs can play it. Lengths are units of the world
// (900 x 500, the ground lies at 460), a step is 1/60 second.
//
// Blocks are rectangles that move and turn, with mass and inertia. They push
// each other apart (separating axis test, six rounds a step) and fall asleep
// when nothing touches them. Stones and jars are circles.
export const W = 900, H = 500
export const GROUND_Y = H - 40
export const SLING_X = 90, SLING_Y = GROUND_Y - 60
export const PULL = 80, LEAST = 15 // the longest pull, and the shortest that counts
const NEXT = 24, CLEARED = 90      // steps until the next stone lies ready, and until the level is over
const LATE = 180, QUIET = 20       // how long at most a level waits for what still falls, and how long nothing may move

export const DIFFICULTIES = {
  Easy:   { birdBonus: 2,  blockStrength: 0.6, sloMoThreshold: 8, gravity: 0.35 },
  Medium: { birdBonus: 0,  blockStrength: 1.0, sloMoThreshold: 5, gravity: 0.40 },
  Hard:   { birdBonus: -1, blockStrength: 1.6, sloMoThreshold: 3, gravity: 0.48 },
}
// The names of the settings are those under which they are saved.
export const CUSTOM_SCHEMA = {
  birdBonus:      { label: 'More or fewer stones', min: -2, max: 4, step: 1,    default: 0 },
  blockStrength:  { label: 'Weight of the towers', min: 0.3, max: 2.5, step: 0.1, default: 1.0 },
  sloMoThreshold: { label: 'Slow motion from',     min: 1, max: 10, step: 1,    default: 5 },
  gravity:        { label: 'Gravity',              min: 0.1, max: 0.8, step: 0.05, default: 0.4 },
}

export const STONES = {
  pebble:  { r: 12, mass: 1 },
  flint:   { r: 9,  mass: 0.7, speed: 1.4 }, // splits the air: a press in flight makes it faster
  boulder: { r: 18, mass: 2.5 },             // a press in flight lets it drop
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]
const mkLevel = (blocks, jars, stones) => ({ blocks, jars, stones })

// Every block stands on the ground or on another block: pieces that overlapped
// or hung in the air made towers fall over, and break jars, before the first shot.
const TOWERS = [
  mkLevel(
    [{ x: 500, y: GROUND_Y - 40, w: 20, h: 80 }, { x: 600, y: GROUND_Y - 40, w: 20, h: 80 }, { x: 550, y: GROUND_Y - 90, w: 120, h: 20 }],
    [{ x: 550, y: GROUND_Y - 15, r: 15 }],
    ['pebble', 'pebble', 'pebble']
  ),
  mkLevel(
    [
      { x: 475, y: GROUND_Y - 30, w: 20, h: 60 }, { x: 525, y: GROUND_Y - 30, w: 20, h: 60 },
      { x: 565, y: GROUND_Y - 30, w: 20, h: 60 }, { x: 615, y: GROUND_Y - 30, w: 20, h: 60 },
      { x: 500, y: GROUND_Y - 67.5, w: 70, h: 15 }, { x: 590, y: GROUND_Y - 67.5, w: 70, h: 15 },
      { x: 545, y: GROUND_Y - 82.5, w: 120, h: 15 },
    ],
    [{ x: 500, y: GROUND_Y - 12, r: 12 }, { x: 590, y: GROUND_Y - 12, r: 12 }],
    ['pebble', 'flint', 'pebble']
  ),
  mkLevel(
    [
      { x: 500, y: GROUND_Y - 100, w: 20, h: 200 }, { x: 620, y: GROUND_Y - 100, w: 20, h: 200 },
      { x: 560, y: GROUND_Y - 210, w: 140, h: 20 }, { x: 540, y: GROUND_Y - 10, w: 20, h: 20 },
    ],
    [{ x: 560, y: GROUND_Y - 234, r: 14 }, { x: 580, y: GROUND_Y - 12, r: 12 }],
    ['boulder', 'flint', 'pebble'] // the last one is missing on Hard, and only the boulder shakes the high roof
  ),
  mkLevel(
    [
      ...[0, 1, 2, 3, 4].map(i => ({ x: 450 + i * 40, y: GROUND_Y - 15 - i * 15, w: 30, h: 30 + i * 30 })),
      { x: 700, y: GROUND_Y - 50, w: 20, h: 100 }, { x: 700, y: GROUND_Y - 105, w: 60, h: 10 },
    ],
    [{ x: 700, y: GROUND_Y - 124, r: 14 }],
    ['flint', 'flint', 'pebble', 'pebble']
  ),
  mkLevel(
    [
      { x: 480, y: GROUND_Y - 60, w: 20, h: 120 }, { x: 620, y: GROUND_Y - 60, w: 20, h: 120 },
      { x: 550, y: GROUND_Y - 130, w: 160, h: 20 },
      { x: 500, y: GROUND_Y - 160, w: 20, h: 40 }, { x: 600, y: GROUND_Y - 160, w: 20, h: 40 },
      { x: 550, y: GROUND_Y - 187.5, w: 120, h: 15 },
    ],
    [{ x: 550, y: GROUND_Y - 14, r: 14 }, { x: 550, y: GROUND_Y - 152, r: 12 }, { x: 550, y: GROUND_Y - 205, r: 10 }],
    ['boulder', 'pebble', 'pebble', 'flint']
  ),
  mkLevel(
    [
      ...[0, 1, 2, 3, 4, 5, 6].map(i => ({ x: 450 + i * 45, y: GROUND_Y - 25, w: 35, h: 50 })),
      { x: 495, y: GROUND_Y - 57.5, w: 40, h: 15 }, { x: 585, y: GROUND_Y - 57.5, w: 40, h: 15 }, { x: 675, y: GROUND_Y - 57.5, w: 40, h: 15 },
    ],
    [{ x: 495, y: GROUND_Y - 77, r: 12 }, { x: 675, y: GROUND_Y - 77, r: 12 }],
    ['flint', 'pebble', 'boulder']
  ),
  mkLevel(
    [
      { x: 525, y: GROUND_Y - 107.5, w: 100, h: 15 }, { x: 725, y: GROUND_Y - 107.5, w: 100, h: 15 },
      { x: 500, y: GROUND_Y - 50, w: 15, h: 100 }, { x: 550, y: GROUND_Y - 50, w: 15, h: 100 },
      { x: 700, y: GROUND_Y - 50, w: 15, h: 100 }, { x: 750, y: GROUND_Y - 50, w: 15, h: 100 },
      { x: 620, y: GROUND_Y - 50, w: 20, h: 100 },
    ],
    [{ x: 525, y: GROUND_Y - 12, r: 12 }, { x: 725, y: GROUND_Y - 12, r: 12 }, { x: 620, y: GROUND_Y - 112, r: 12 }],
    ['pebble', 'boulder', 'flint', 'flint']
  ),
  mkLevel(
    // three storeys: two posts and a floor each
    [0, 1, 2].flatMap(i => [
      { x: 560, y: GROUND_Y - 45 - i * 102, w: 20, h: 90 }, { x: 640, y: GROUND_Y - 45 - i * 102, w: 20, h: 90 },
      { x: 600, y: GROUND_Y - 96 - i * 102, w: 120, h: 12 },
    ]),
    [{ x: 600, y: GROUND_Y - 316, r: 10 }, { x: 600, y: GROUND_Y - 214, r: 10 }, { x: 600, y: GROUND_Y - 112, r: 10 }],
    ['boulder', 'boulder', 'flint', 'pebble']
  ),
  mkLevel(
    [
      ...[0, 1, 2, 3, 4, 5].map(i => ({ x: 550 + i * 8, y: GROUND_Y - 10 - i * 20, w: 60, h: 20 })),
      { x: 700, y: GROUND_Y - 40, w: 20, h: 80 }, { x: 700, y: GROUND_Y - 85, w: 40, h: 10 },
    ],
    [{ x: 700, y: GROUND_Y - 102, r: 12 }],
    ['flint', 'pebble', 'pebble']
  ),
  mkLevel(
    [
      { x: 500, y: GROUND_Y - 80, w: 25, h: 160 }, { x: 800, y: GROUND_Y - 80, w: 25, h: 160 },
      { x: 650, y: GROUND_Y - 167.5, w: 325, h: 15 },
      { x: 550, y: GROUND_Y - 225, w: 20, h: 100 }, { x: 650, y: GROUND_Y - 225, w: 20, h: 100 }, { x: 750, y: GROUND_Y - 225, w: 20, h: 100 },
      { x: 600, y: GROUND_Y - 282.5, w: 98, h: 15 }, { x: 700, y: GROUND_Y - 282.5, w: 98, h: 15 },
      { x: 650, y: GROUND_Y - 297.5, w: 220, h: 15 }, { x: 650, y: GROUND_Y - 325, w: 40, h: 40 },
    ],
    [
      { x: 550, y: GROUND_Y - 12, r: 12 }, { x: 750, y: GROUND_Y - 12, r: 12 },
      { x: 600, y: GROUND_Y - 189, r: 14 }, { x: 590, y: GROUND_Y - 315, r: 10 }, { x: 710, y: GROUND_Y - 315, r: 10 },
    ],
    ['boulder', 'boulder', 'flint', 'flint', 'pebble', 'pebble']
  ),
]

const NAMES = ['The gate', 'Two huts', 'High roof', 'The stairs', 'Upper room', 'Seven in a row', 'Twin tables', 'Three floors', 'The leaning pile', 'The great hall']
export const LEVELS = TOWERS.map((l, i) => ({ ...l, name: NAMES[i] }))

const makeBlock = (x, y, w, h, strength) => {
  const mass = (w * h * 0.001 + 0.5) * (strength || 1)
  return {
    x, y, w, h, rot: 0, vx: 0, vy: 0, omega: 0,
    mass, inv: 1 / mass, invI: 12 / (mass * (w * w + h * h)),
    sleep: 31, hit: false, scored: false, // at rest until something touches it
  }
}

export const corners = (b) => {
  const hw = b.w / 2, hh = b.h / 2
  return [[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]].map(([lx,ly]) => {
    const [rx, ry] = rot(lx, ly, b.rot)
    return [b.x + rx, b.y + ry]
  })
}

const satOBB = (a, b) => {
  const ca = corners(a), cb = corners(b)
  let bestOverlap = Infinity, bestAxis = null
  const test = (poly1, poly2) => {
    for (let i = 0; i < 4; i++) {
      const [x1, y1] = poly1[i], [x2, y2] = poly1[(i + 1) % 4]
      const ex = x2 - x1, ey = y2 - y1
      const len = Math.hypot(ex, ey) || 1
      const nx = -ey / len, ny = ex / len
      let min1 = Infinity, max1 = -Infinity, min2 = Infinity, max2 = -Infinity
      poly1.forEach(([px, py]) => { const p = px * nx + py * ny; if (p < min1) min1 = p; if (p > max1) max1 = p })
      poly2.forEach(([px, py]) => { const p = px * nx + py * ny; if (p < min2) min2 = p; if (p > max2) max2 = p })
      if (max1 < min2 || max2 < min1) return false
      const overlap = Math.min(max1, max2) - Math.max(min1, min2)
      if (overlap < bestOverlap) {
        bestOverlap = overlap
        bestAxis = [nx, ny]
        const dx = b.x - a.x, dy = b.y - a.y
        if (dx * nx + dy * ny < 0) bestAxis = [-nx, -ny]
      }
    }
    return true
  }
  if (!test(ca, cb) || !test(cb, ca)) return null
  return { normal: bestAxis, depth: bestOverlap }
}

const circleOBB = (cx, cy, r, b) => {
  const dx = cx - b.x, dy = cy - b.y
  const [lx, ly] = rot(dx, dy, -b.rot)
  const hw = b.w / 2, hh = b.h / 2
  const clx = clamp(lx, -hw, hw), cly = clamp(ly, -hh, hh)
  const nlx = lx - clx, nly = ly - cly
  const d = Math.hypot(nlx, nly)
  if (d < r) {
    const [wx, wy] = rot(nlx || 0.001, nly || 0, b.rot)
    const l = Math.hypot(wx, wy) || 1
    return { normal: [wx / l, wy / l], depth: r - d, point: [cx - (wx / l) * r, cy - (wy / l) * r] }
  }
  return null
}


export function newLevel(i, cfg) {
  const level = LEVELS[i], more = clamp(Math.round(cfg.birdBonus || 0), -2, 4)
  const stones = [...level.stones, ...Array(Math.max(0, more)).fill('pebble')]
  if (more < 0) stones.length = Math.max(1, stones.length + more)
  return {
    i, cfg, stones, ready: stones.shift(), flying: null, thrown: 0, score: 0, wait: 0, late: 0, quiet: 0, stir: 2, over: null, // 'cleared' or 'out'
    blocks: level.blocks.map((b) => makeBlock(b.x, b.y, b.w, b.h, cfg.blockStrength ?? 1)),
    jars: level.jars.map((j) => ({ ...j, whole: true, vy: 0 })),
  }
}
export const left = (s) => s.stones.length + (s.ready ? 1 : 0)
export const whole = (s) => s.jars.filter((j) => j.whole).length

// `x`, `y`: where the stone is held, seen from the sling. It flies the other way.
export function shoot(s, x, y) {
  const far = Math.hypot(x, y)
  if (!s.ready || s.flying || s.over || far < LEAST) return false
  if (far > PULL) { x *= PULL / far; y *= PULL / far }
  const kind = s.ready, { r, mass, speed = 1 } = STONES[kind], from = [SLING_X + x, SLING_Y + y]
  s.flying = { kind, r, mass, x: from[0], y: from[1], vx: (SLING_X - from[0]) * 0.22 * speed, vy: (SLING_Y - from[1]) * 0.22 * speed, life: 400, used: false }
  s.ready = null
  s.thrown++
  return true
}
// One move of its own per stone, while it flies.
export function special(s) {
  const b = s.flying
  if (!b || b.used || b.kind === 'pebble') return false
  b.used = true
  if (b.kind === 'flint') { b.vx *= 1.3; b.vy *= 1.3 } else { b.vx *= 0.3; b.vy = 14 }
  return true
}

const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) > (Math.hypot(a.w, a.h) + Math.hypot(b.w, b.h)) / 2 + 3 // too far to touch

// Does anything hold this block up: the ground, or a block just below it?
const supported = (s, b) => Math.max(...corners(b).map((c) => c[1])) > GROUND_Y - 3 ||
  s.blocks.some((o) => o !== b && o.y > b.y && !apart(o, b) && satOBB({ ...b, y: b.y + 3 }, o))

const moveBlock = (s, b, gravity, tell) => {
  if (b.sleep > 30 && s.stir > 0 && !supported(s, b)) b.sleep = 0
  if (b.sleep > 30) return
  b.vy += gravity
  b.vx *= 0.995; b.vy *= 0.995
  b.omega *= 0.98
  b.x += b.vx; b.y += b.vy; b.rot += b.omega
  const cs = corners(b)
  let lowest = -Infinity, lowestI = 0
  cs.forEach((c, i) => { if (c[1] > lowest) { lowest = c[1]; lowestI = i } })
  if (lowest > GROUND_Y) {
    b.y -= (lowest - GROUND_Y)
    const px = cs[lowestI][0], rx = px - b.x, into = b.vy + b.omega * rx * -1
    if (into > 0) {
      const j = -(1 + 0.2) * into / (b.inv + rx * rx * b.invI)
      b.vy += j * b.inv
      b.omega += (-rx * j) * b.invI
      b.vx *= 0.7
      if (into > 1.4) tell('ground', b, px, into)
    }
    b.vy *= 0.4
  }
  if (Math.hypot(b.vx, b.vy) < 0.15 && Math.abs(b.omega) < 0.02) b.sleep++
  else b.sleep = 0
}

const pushApart = (s, tell) => {
  for (let i = 0; i < s.blocks.length; i++) {
    for (let j = i + 1; j < s.blocks.length; j++) {
      const a = s.blocks[i], b = s.blocks[j]
      if (a.sleep > 30 && b.sleep > 30) continue
      if (apart(a, b)) continue
      const col = satOBB(a, b)
      if (!col) continue
      const [nx, ny] = col.normal, both = a.inv + b.inv
      const push = col.depth / both * 0.7
      a.x -= nx * push * a.inv; a.y -= ny * push * a.inv
      b.x += nx * push * b.inv; b.y += ny * push * b.inv
      const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
      if (vn > 0) continue
      const jm = -(1 + 0.15) * vn / both
      a.vx -= jm * nx * a.inv; a.vy -= jm * ny * a.inv
      b.vx += jm * nx * b.inv; b.vy += jm * ny * b.inv
      a.sleep = 0; b.sleep = 0
      if (vn < -1.4) tell('knock', a, b, -vn, nx, ny)
    }
  }
}

const breakJar = (s, j, tell, by) => { j.whole = false; s.score += 500; tell('jar', j, by) }

const moveStone = (s, gravity, tell) => {
  const stone = s.flying
  stone.vy += gravity
  stone.vx *= 0.999
  stone.x += stone.vx; stone.y += stone.vy
  stone.life--
  const gone = () => { if (s.flying) { tell('gone', s.flying); s.flying = null; if (!s.done) s.wait = NEXT } }
  if (stone.y > GROUND_Y - stone.r) {
    stone.y = GROUND_Y - stone.r
    if (stone.vy > 1.4) tell('land', stone, stone.vy)
    stone.vy = -stone.vy * 0.5
    stone.vx *= 0.7
    if (Math.abs(stone.vy) < 1) gone()
  }
  if (stone.x > W + 100 || stone.x < -100 || stone.life < 0) gone()
  for (const b of s.blocks) {
    if (!s.flying) return
    const col = circleOBB(stone.x, stone.y, stone.r, b)
    if (!col) continue
    const [nx, ny] = col.normal, [px, py] = col.point
    stone.x += nx * col.depth; stone.y += ny * col.depth
    const rx = px - b.x, ry = py - b.y
    const vn = (stone.vx - (b.vx - ry * b.omega)) * nx + (stone.vy - (b.vy + rx * b.omega)) * ny
    if (vn > 0) continue
    const rn = rx * ny - ry * nx
    const jm = -(1 + 0.35) * vn / ((1 / stone.mass) + b.inv + rn * rn * b.invI)
    stone.vx += (jm * nx) / stone.mass
    stone.vy += (jm * ny) / stone.mass
    b.vx -= jm * nx * b.inv
    b.vy -= jm * ny * b.inv
    b.omega -= (rx * (jm * ny) - ry * (jm * nx)) * b.invI
    b.sleep = 0; b.hit = true
    if (vn < -3) s.score += 50
    tell('hit', b, px, py, -vn, nx, ny)
  }
  for (const j of s.jars) if (j.whole && s.flying && Math.hypot(stone.x - j.x, stone.y - j.y) < stone.r + j.r) breakJar(s, j, tell, stone)
}

// Jars stand on the blocks and the ground, and fall when those go.
const moveJar = (s, j, gravity, tell) => {
  j.vy += gravity
  j.y += j.vy
  let drop = 0
  if (j.y > GROUND_Y - j.r) { drop = j.vy; j.y = GROUND_Y - j.r; j.vy = 0 }
  for (const b of s.blocks) {
    const col = circleOBB(j.x, j.y, j.r, b)
    if (!col || !j.whole) continue
    j.x += col.normal[0] * col.depth; j.y += col.normal[1] * col.depth
    if (col.normal[1] < -0.5 && j.vy > 0) { drop = Math.max(drop, j.vy); j.vy = 0 }
    if (Math.max(Math.hypot(b.vx, b.vy) + Math.abs(b.omega) * 5, drop > 6 ? drop : 0) > 2) breakJar(s, j, tell, b)
  }
}

const moves = (s) => s.blocks.some((b) => Math.hypot(b.vx, b.vy) > 1 || Math.abs(b.omega) > 0.02) || s.jars.some((j) => j.whole && Math.abs(j.vy) > 1)

// `tell(what, …)` says what happened, for the picture and the sound.
export function step(s, tell) {
  if (s.over) return
  const gravity = s.cfg.gravity ?? 0.4
  if (s.wait > 0 && --s.wait === 0) {
    if (!whole(s)) { s.over = 'cleared'; tell('over', s.over); return }
    if (s.stones.length) { s.ready = s.stones.shift(); tell('next') }
    else if (s.late++ < LATE && (s.quiet = moves(s) ? 0 : s.quiet + 1) < QUIET) s.wait = 1 // a jar may still break
    else { s.over = 'out'; tell('over', s.over); return }
  }
  s.stir = s.blocks.some((b) => b.sleep <= 30) ? 2 : s.stir - 1 // while all blocks rest, none can lose its hold
  for (const b of s.blocks) moveBlock(s, b, gravity, tell)
  for (let round = 0; round < 6; round++) pushApart(s, tell)
  if (s.flying) moveStone(s, gravity, tell)
  for (const j of s.jars) if (j.whole) moveJar(s, j, gravity, tell)
  // The level ends with the last jar; stones that are left pay 1,000 each.
  if (!s.done && !whole(s)) { s.done = true; s.bonus = left(s) * 1000; s.score += s.bonus; s.wait = CLEARED; tell('cleared', s.bonus) }
  for (const b of s.blocks) if (b.hit && !b.scored && Math.hypot(b.vx, b.vy) < 0.5) { b.scored = true; s.score += 25 }
}
