// Pinball itself, without a picture and without React, so that
// scripts/test-pinball.mjs can play it. Lengths are units of the table
// (420 x 680), a step is 1/60 second.
//
//   - The ball is a point with a radius. On contact it is pushed out of what it
//     touches and its speed along the normal is turned round (impulse response).
//   - Flippers turn towards where they should be; the speed of the spot they
//     touch the ball with is added to the ball.
//   - Bumpers and slingshots throw it away harder than it came.
export const W = 420, H = 680
export const GRAVITY = 0.32, BALL_R = 9, AIR = 0.9985
export const MAX_PLUNGE = 27 // enough to clear the top arch at full charge
// A press of up to 300 ms is no aim, many people hold a click that long: it gives
// a good shot. Meanwhile the plunger goes back to START, the weakest shot that
// reaches the bumpers. From there the strength grows, up to the longest pull after
// three quarters of a second. It skips DEAD, where most balls roll straight back.
const CLICK = 300, FULL = 750, GOOD = 26, START = 19.4, DEAD = [22.75, 24.95]
const gap = DEAD[1] - DEAD[0], reach = MAX_PLUNGE - START - gap
const drawn = (ms) => {
  if (ms < CLICK) return START * Math.min(1, ms / 150)
  if (ms >= FULL) return MAX_PLUNGE
  const p = START + ((ms - CLICK) / (FULL - CLICK)) * reach
  return p > DEAD[0] ? p + gap : p
}
export const pullOf = (ms) => (ms < CLICK ? GOOD : drawn(ms))
export const aimOf = (pull) => Math.max(0, pull - START - (pull > DEAD[0] ? gap : 0)) / reach // 0 to 1, for the lamps
export const TILT_STEPS = 300, NUDGE_STEPS = 240
export const MULTI = 3 // so often in one game

export const DIFFICULTIES = {
  Easy:   { ballCount: 5, flipperPower: 1.2, tiltThreshold: 5, multiballScore: 8000, saver: 20 },
  Medium: { ballCount: 4, flipperPower: 1.0, tiltThreshold: 3, multiballScore: 8000, saver: 20 },
  Hard:   { ballCount: 3, flipperPower: 0.9, tiltThreshold: 1, multiballScore: 8000, saver: 15 },
}
export const CUSTOM_SCHEMA = {
  ballCount:      { label: 'Balls',          min: 1,    max: 8,     step: 1,    default: 3 },
  flipperPower:   { label: 'Flipper power',  min: 0.5,  max: 2,     step: 0.1,  default: 1.0 },
  tiltThreshold:  { label: 'Pushes to tilt', min: 1,    max: 8,     step: 1,    default: 3 },
  multiballScore: { label: 'Multiball at',   min: 5000, max: 50000, step: 5000, default: 20000 },
  saver:          { label: 'Seconds the ball is safe', min: 0, max: 30, step: 5, default: 0 },
}

export const WALLS = [
  [20, 60, 20, 560], [W - 20, 60, W - 20, 560],
  [20, 60, 60, 30], [60, 30, 130, 15], [130, 15, W - 130, 15],
  [W - 130, 15, W - 60, 30], [W - 60, 30, W - 20, 60],
  [80, 460, 80, 520], [80, 520, 150, 500],
  [W - 80, 460, W - 80, 520], [W - 80, 520, W - 150, 500],
  // The inlanes end on the pivots of the flippers: no way through below them.
  [20, 560, 126, 602], [W - 20, 560, W - 126, 602],
  [180, 200, 180, 240], [W - 180, 200, W - 180, 240],
  [50, 200, 80, 160], [80, 160, 130, 140], [130, 140, 180, 150],
  [W - 50, 200, W - 80, 160], [W - 80, 160, W - 130, 140], [W - 130, 140, W - 180, 150],
]
// The sides of the two triangles that face the table.
export const SLINGS = [[80, 460, 150, 500], [W - 80, 460, W - 150, 500]]
export const BUMPERS = [[W / 2, 130, 22, 100], [W / 2 - 70, 200, 20, 100], [W / 2 + 70, 200, 20, 100]]
export const TARGETS = [W / 2 - 50, W / 2 - 15, W / 2 + 20].map((x) => ({ x, y: 280, w: 30, h: 8, points: 250 }))
// Where a new ball sits: above the wall of the outlane, so it cannot roll away
// before the plunger is pulled.
export const REST = { x: W - 40, y: 535 }

const FLIPPER_LEN = 74
export const FLIPPERS = [
  { x: 130, y: 610, len: FLIPPER_LEN, rest: 0.5, active: -0.7 },
  { x: W - 130, y: 610, len: FLIPPER_LEN, rest: Math.PI - 0.5, active: Math.PI + 0.7 },
]

// A ball that only goes from one slingshot to the other can do so for ever.
export const LOOP = 14

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// Where a circle touches a line: direction out of it, how deep, and the spot.
const touch = (x1, y1, x2, y2, cx, cy, r) => {
  const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy
  const t = len2 > 0 ? clamp(((cx - x1) * dx + (cy - y1) * dy) / len2, 0, 1) : 0
  const px = x1 + t * dx, py = y1 + t * dy, nx = cx - px, ny = cy - py, d = Math.hypot(nx, ny)
  if (d >= r) return null
  const [ux, uy] = d > 0.0001 ? [nx / d, ny / d] : [0, -1]
  return [ux, uy, r - d, px, py]
}

export function newGame(cfg, any = Math.random) {
  const s = {
    cfg, any, score: 0, left: cfg.ballCount, over: false, time: 0,
    balls: [], waiting: false, pull: 0, held: 0, // steps the plunger is held
    saver: (cfg.saver || 0) * 60, // steps in which a lost ball comes back, one count for each ball
    flips: FLIPPERS.map((f) => ({ at: f.rest, turn: 0 })),
    targets: TARGETS.map((t) => ({ ...t, hit: false, cooldown: 0 })),
    nudges: [], tilted: 0,
    multi: 0, from: 0, next: cfg.multiballScore,
    hits: 0, banks: 0,
    loop: 0, // slingshots in a row without anything else
  }
  putBall(s)
  return s
}

function putBall(s) {
  s.balls.push({ ...REST, vx: 0, vy: 0 })
  s.waiting = true
}

// How far it is to the next multiball, 0 to 1.
export const towards = (s) => (s.multi >= MULTI ? 1 : clamp((s.score - s.from) / (s.next - s.from), 0, 1))

const touchesRail = ({ x, y }) => WALLS.some((w) => touch(...w, x, y, BALL_R)) || SLINGS.some((w) => touch(...w, x, y, BALL_R))

function collide(s, ball, tell) {
  const push = ([nx, ny, pen]) => { ball.x += nx * pen; ball.y += ny * pen; return ball.vx * nx + ball.vy * ny }
  WALLS.forEach(([x1, y1, x2, y2], i) => {
    const hit = touch(x1, y1, x2, y2, ball.x, ball.y, BALL_R)
    if (!hit) return
    const along = push(hit)
    if (along >= 0) return
    ball.vx -= 1.4 * along * hit[0]; ball.vy -= 1.4 * along * hit[1]
    tell('rail', hit[3], hit[4], -along, i)
  })
  SLINGS.forEach(([x1, y1, x2, y2], i) => {
    const hit = touch(x1, y1, x2, y2, ball.x, ball.y, BALL_R)
    if (!hit) return
    const into = -push(hit)
    if (into <= 0) return
    // A ball that only rolls down the side is let go gently.
    const kick = into > 1.5 ? into + 7 : into * 1.4
    ball.vx += kick * hit[0]; ball.vy += kick * hit[1]
    if (into <= 1.5) return
    s.score += 25
    s.loop += 1
    tell('sling', i, hit[3], hit[4], into)
    if (s.loop === LOOP) tell('loop')
  })
  BUMPERS.forEach(([bx, by, br, points], i) => {
    const dx = ball.x - bx, dy = ball.y - by, d = Math.hypot(dx, dy)
    if (d >= br + BALL_R) return
    const nx = dx / (d || 1), ny = dy / (d || 1), out = br + BALL_R - d
    ball.x += nx * out; ball.y += ny * out
    ball.vx = nx * 9 + ball.vx * 0.2
    ball.vy = ny * 9 + ball.vy * 0.2
    s.score += points
    s.hits += 1
    s.loop = 0
    tell('bumper', i, bx + nx * br, by + ny * br)
  })
  s.targets.forEach((t, i) => {
    if (t.hit || t.cooldown > 0) return
    if (ball.x + BALL_R <= t.x || ball.x - BALL_R >= t.x + t.w || ball.y + BALL_R <= t.y || ball.y - BALL_R >= t.y + t.h) return
    t.hit = true; t.cooldown = 180
    ball.vy = -Math.abs(ball.vy) - 2
    s.score += t.points
    tell('target', i)
  })
  if (s.tilted > 0) return
  s.flips.forEach(({ at, turn }, i) => {
    const { x, y, len } = FLIPPERS[i]
    const hit = touch(x, y, x + Math.cos(at) * len, y + Math.sin(at) * len, ball.x, ball.y, BALL_R + 3)
    if (!hit) return
    const along = push(hit)
    if (along < 0) { ball.vx -= 1.5 * along * hit[0]; ball.vy -= 1.5 * along * hit[1] }
    const power = s.cfg.flipperPower || 1
    ball.vx += -(hit[4] - y) * turn * 0.9 * power
    ball.vy += (hit[3] - x) * turn * 0.9 * power
    s.loop = 0
    if (Math.abs(turn) > 0.05) tell('flip', i, hit[3], hit[4], Math.abs(turn))
    else if (along < -0.6) tell('rubber', i, hit[3], hit[4], -along)
  })
}

// A push against the machine. Too many of them in four seconds and it tilts.
export function nudge(s, tell) {
  if (s.over) return
  s.loop = 0
  s.nudges = s.nudges.filter((t) => s.time - t < NUDGE_STEPS)
  s.nudges.push(s.time)
  const tilts = s.nudges.length >= (s.cfg.tiltThreshold || 3)
  if (tilts) { s.tilted = TILT_STEPS; s.nudges = [] }
  let side = 0
  for (const b of s.balls) { const x = (s.any() - 0.5) * 3; b.vx += x; b.vy -= 1; side ||= x }
  tell(tilts ? 'tilt' : 'nudge', side, tilts ? 0 : (s.cfg.tiltThreshold || 3) - s.nudges.length)
}

// `hands`: { left, right, pull }, each true for as long as it is held.
// `tell(what, …)` says what happened, for the picture and the sound.
export function step(s, hands, tell) {
  s.time += 1
  s.flips.forEach((f, i) => {
    const to = (i ? hands.right : hands.left) && s.tilted <= 0 ? FLIPPERS[i].active : FLIPPERS[i].rest
    f.turn = (to - f.at) * 0.35
    f.at += f.turn
  })

  if (s.waiting && s.balls.length) {
    s.held = hands.pull ? s.held + 1 : 0
    if (hands.pull) s.pull = drawn(s.held * 1000 / 60)
    else if (s.pull > 0) {
      const b = s.balls[0], power = s.pull
      b.vy = -power; b.vx = s.any() - 0.5
      s.pull = 0; s.waiting = false
      tell('launch', power / MAX_PLUNGE)
    }
  }

  for (let i = s.balls.length - 1; i >= 0; i--) {
    const ball = s.balls[i]
    if (s.waiting && i === 0) { ball.x = REST.x; ball.y = REST.y + s.pull * 0.8; continue }
    ball.vy += GRAVITY
    ball.vx *= AIR; ball.vy *= AIR
    const speed = Math.hypot(ball.vx, ball.vy), subs = speed > 8 ? 3 : speed > 4 ? 2 : 1
    // A flipper can throw it further in one of these than it is wide. It then
    // looks for rails on the way, or it would be on the other side of them.
    for (let sub = 0; sub < subs; sub++) {
      const parts = Math.max(1, Math.ceil(Math.hypot(ball.vx, ball.vy) / subs / BALL_R - 0.01))
      for (let part = 1; part <= parts; part++) {
        ball.x += ball.vx / subs / parts; ball.y += ball.vy / subs / parts
        if (part === parts || touchesRail(ball)) collide(s, ball, tell)
      }
    }
    if (ball.y <= H + 30) continue
    s.balls.splice(i, 1)
    if (s.balls.length) { tell('drain', ball.x, true); continue }
    if (s.saver > 0) { putBall(s); tell('saved', ball.x); continue }
    s.left -= 1
    s.over = s.left <= 0
    s.saver = (s.cfg.saver || 0) * 60
    if (!s.over) putBall(s)
    tell('drain', ball.x, false)
  }

  if (!s.waiting && s.saver > 0) s.saver -= 1
  for (const t of s.targets) if (t.cooldown > 0) t.cooldown -= 1
  if (s.targets.every((t) => t.hit)) {
    for (const t of s.targets) t.hit = false
    s.score += 1000
    s.banks += 1
    tell('bank')
  }

  if (s.score >= s.next && s.multi < MULTI && !s.waiting) {
    s.multi += 1
    s.from = s.score
    s.next = s.score + (s.cfg.multiballScore || 20000) * 1.5 + s.multi * 15000
    for (let k = 0; k < 2; k++) s.balls.push({ x: W / 2 + (s.any() - 0.5) * 40, y: 170, vx: (s.any() - 0.5) * 6, vy: 2 })
    tell('multi', s.multi)
  }

  if (s.tilted > 0 && --s.tilted === 0) tell('back')
}
