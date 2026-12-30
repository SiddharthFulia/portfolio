// Mini golf itself, without a picture and without React, so that
// scripts/test-golf.mjs can play it. Lengths are units of the course
// (640 x 420), a step is 1/60 second.
//
// The ball is a point with a radius on a flat ground: it loses a share of its
// speed in every step, more in sand, and bounces off lines and circles.
export const W = 640, H = 420
export const BALL_R = 7, HOLE_R = 12
export const MAX_POWER = 22, SLOW_ENOUGH = 6 // faster than that it jumps over the cup
export const FRICTION = 0.985
export const REST = 72 // steps between the ball in the cup and the next hole

export const DIFFICULTIES = {
  Easy:   { windMul: 0, sandFriction: 0.94, waterPenalty: 0, holeOffset: 0.0 },
  Medium: { windMul: 1, sandFriction: 0.90, waterPenalty: 1, holeOffset: 0.0 },
  Hard:   { windMul: 2, sandFriction: 0.82, waterPenalty: 2, holeOffset: 0.15 },
}
export const CUSTOM_SCHEMA = {
  windMul:      { label: 'Wind',            min: 0,   max: 3,    step: 0.1,  default: 1.0 },
  sandFriction: { label: 'Roll in sand',    min: 0.6, max: 0.99, step: 0.02, default: 0.90 },
  waterPenalty: { label: 'Strokes for water', min: 0, max: 3,    step: 1,    default: 1 },
  holeOffset:   { label: 'Cup moves',       min: 0,   max: 0.3,  step: 0.02, default: 0 },
}

export const HOLES = [
  {
    name: 'Fairway', par: 2,
    start: [80, H / 2], hole: [W - 80, H / 2],
    walls: [[40, 40, W - 40, 40], [40, H - 40, W - 40, H - 40], [40, 40, 40, H - 40], [W - 40, 40, W - 40, H - 40]],
    sand: [], water: [], wind: [0, 0],
  },
  {
    name: 'Dogleg', par: 3,
    start: [80, H - 100], hole: [W - 80, 100],
    walls: [
      [40, 40, W - 40, 40], [40, H - 40, W - 40, H - 40], [40, 40, 40, H - 40], [W - 40, 40, W - 40, H - 40],
      [200, 40, 200, 250], [200, 250, 325, 250], [400, 250, 400, H - 40],
    ],
    sand: [{ x: 300, y: 300, r: 40 }], water: [], wind: [0, 0],
  },
  {
    name: 'Sand Bar', par: 3,
    start: [70, H / 2], hole: [W - 80, H / 2],
    walls: [[40, 40, W - 40, 40], [40, H - 40, W - 40, H - 40], [40, 40, 40, H - 40], [W - 40, 40, W - 40, H - 40]],
    sand: [{ x: 300, y: H / 2, r: 60 }, { x: 200, y: 120, r: 40 }, { x: 450, y: 300, r: 40 }],
    water: [], wind: [0, 0],
  },
  {
    name: 'Water Crossing', par: 3,
    start: [80, H / 2], hole: [W - 80, H / 2],
    walls: [[40, 40, W - 40, 40], [40, H - 40, W - 40, H - 40], [40, 40, 40, H - 40], [W - 40, 40, W - 40, H - 40]],
    // a dry crossing below the middle: with water edge to edge the hole could not be reached
    sand: [], water: [{ x: 240, y: 40, w: 160, h: 200 }, { x: 240, y: 310, w: 160, h: H - 350 }], wind: [0, 0],
  },
  {
    name: 'Windy Coast', par: 4,
    start: [80, 100], hole: [W - 80, H - 100],
    walls: [[40, 40, W - 40, 40], [40, H - 40, W - 40, H - 40], [40, 40, 40, H - 40], [W - 40, 40, W - 40, H - 40]],
    sand: [{ x: 350, y: 200, r: 55 }],
    water: [{ x: 40, y: H - 100, w: 200, h: 60 }],
    wind: [-0.03, 0.01],
  },
  {
    name: 'Zigzag', par: 4,
    start: [80, H - 80], hole: [W - 80, 80],
    walls: [
      [40, 40, W - 40, 40], [40, H - 40, W - 40, H - 40], [40, 40, 40, H - 40], [W - 40, 40, W - 40, H - 40],
      [150, 40, 150, 260], [280, H - 40, 280, 160], [420, 40, 420, 260], [520, H - 40, 520, 160],
    ],
    sand: [], water: [], wind: [0, 0],
  },
  {
    name: 'Island Green', par: 3,
    start: [80, H / 2], hole: [W - 100, H / 2],
    walls: [[40, 40, W - 40, 40], [40, H - 40, W - 40, H - 40], [40, 40, 40, H - 40], [W - 40, 40, W - 40, H - 40]],
    sand: [],
    water: [{ x: 250, y: 40, w: 250, h: 130 }, { x: 250, y: H - 170, w: 250, h: 130 }],
    wind: [0.02, 0],
  },
  {
    name: 'Boulder Alley', par: 4,
    start: [80, H / 2], hole: [W - 80, H / 2],
    walls: [[40, 40, W - 40, 40], [40, H - 40, W - 40, H - 40], [40, 40, 40, H - 40], [W - 40, 40, W - 40, H - 40]],
    sand: [{ x: 500, y: 100, r: 30 }, { x: 500, y: H - 100, r: 30 }],
    water: [], wind: [0, 0],
    boulders: [
      { x: 220, y: 180, r: 22 }, { x: 330, y: 240, r: 22 }, { x: 440, y: 180, r: 22 },
      { x: 280, y: 100, r: 18 }, { x: 400, y: H - 100, r: 18 },
    ],
  },
  {
    name: 'Final Green', par: 5,
    start: [80, H - 80], hole: [W - 100, 80],
    walls: [
      [40, 40, W - 40, 40], [40, H - 40, W - 40, H - 40], [40, 40, 40, H - 40], [W - 40, 40, W - 40, H - 40],
      [200, 100, 200, 300], [400, 100, 400, 300],
    ],
    sand: [{ x: 300, y: 200, r: 45 }, { x: W - 130, y: 160, r: 30 }],
    water: [{ x: 100, y: 100, w: 60, h: 200 }, { x: W - 200, y: 200, w: 60, h: 150 }],
    wind: [-0.02, -0.02],
  },
]

export const PAR = HOLES.reduce((n, h) => n + h.par, 0) // a round in so many strokes, or fewer, is a win

// What the strokes on a hole are called.
export const called = (strokes, par) => (strokes === 1 ? 'Hole in one' : { '-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Double bogey' }[strokes - par] ?? `${strokes - par} over par`)

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

const touch = (x1, y1, x2, y2, cx, cy, r) => {
  const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy
  const t = len2 > 0 ? clamp(((cx - x1) * dx + (cy - y1) * dy) / len2, 0, 1) : 0
  const nx = cx - (x1 + t * dx), ny = cy - (y1 + t * dy), d = Math.hypot(nx, ny)
  if (d >= r) return null
  const l = d || 0.0001
  return [nx / l, ny / l, r - d]
}

export function newRound(cfg, any = Math.random) {
  const s = { cfg, any, total: 0, card: [], over: false, won: false, i: 0 }
  toHole(s, 0)
  return s
}

export function toHole(s, i) {
  const h = HOLES[i]
  Object.assign(s, { i, ball: { x: h.start[0], y: h.start[1], vx: 0, vy: 0 }, last: { x: h.start[0], y: h.start[1] }, strokes: 0, holed: false, wait: 0, cup: h.hole })
  // On Hard the cup is moved a little, but only to a spot clear of walls and hazards.
  const far = (s.cfg.holeOffset || 0) * 200
  for (let n = 0; far && n < 30; n++) {
    const x = h.hole[0] + (s.any() * 2 - 1) * far, y = h.hole[1] + (s.any() * 2 - 1) * far
    const clear = !h.walls.some((wall) => touch(...wall, x, y, HOLE_R + 14))
      && !h.water.some((q) => x > q.x - 20 && x < q.x + q.w + 20 && y > q.y - 20 && y < q.y + q.h + 20)
      && !h.sand.some((q) => Math.hypot(x - q.x, y - q.y) < q.r + 14)
      && !(h.boulders || []).some((q) => Math.hypot(x - q.x, y - q.y) < q.r + 24)
    if (clear) { s.cup = [x, y]; break }
  }
}

export const rolls = ({ ball }) => Math.hypot(ball.vx, ball.vy) > 0.1
export const parSoFar = (s) => s.card.reduce((n, strokes, i) => n + strokes - HOLES[i].par, 0)
export const windOf = (s) => { const [x, y] = HOLES[s.i].wind, by = s.cfg.windMul ?? 1; return by && (x || y) ? [x * by, y * by] : null }

// `x`, `y`: how far the ball is to go, in units of power. Below 1 nothing happens.
export function shoot(s, x, y) {
  const far = Math.hypot(x, y), power = clamp(far, 0, MAX_POWER)
  if (power < 1 || rolls(s) || s.holed) return 0
  const a = Math.atan2(y, x)
  s.ball.vx = Math.cos(a) * power
  s.ball.vy = Math.sin(a) * power
  s.last = { x: s.ball.x, y: s.ball.y }
  s.strokes += 1
  return power
}

// `tell(what, …)` says what happened, for the picture and the sound.
export function step(s, tell) {
  if (s.over) return
  if (s.holed) {
    if (++s.wait < REST) return
    if (s.i < HOLES.length - 1) { toHole(s, s.i + 1); tell('next') } else { s.over = true; s.won = s.total <= PAR; tell('over') }
    return
  }
  const hole = HOLES[s.i], ball = s.ball
  // Scaled by speed: a constant push would keep the ball drifting for ever, and
  // one can only strike it once it has stopped.
  const push = Math.min(1, Math.hypot(ball.vx, ball.vy) / 8) * (s.cfg.windMul ?? 1)
  ball.vx += hole.wind[0] * push; ball.vy += hole.wind[1] * push
  ball.sand = hole.sand.some((q) => Math.hypot(ball.x - q.x, ball.y - q.y) < q.r)
  const keeps = ball.sand ? s.cfg.sandFriction ?? 0.9 : FRICTION
  ball.vx *= keeps; ball.vy *= keeps
  const speed = Math.hypot(ball.vx, ball.vy)
  if (speed < 0.05) { ball.vx = 0; ball.vy = 0 }
  const subs = speed > 6 ? 3 : speed > 2 ? 2 : 1
  const bounce = ([nx, ny, pen], what) => {
    ball.x += nx * pen; ball.y += ny * pen
    const along = ball.vx * nx + ball.vy * ny
    if (along >= 0) return
    ball.vx -= 1.7 * along * nx; ball.vy -= 1.7 * along * ny
    ball.vx *= 0.85; ball.vy *= 0.85
    tell(what, ball.x - nx * BALL_R, ball.y - ny * BALL_R, -along, nx, ny)
  }
  for (let sub = 0; sub < subs; sub++) {
    ball.x += ball.vx / subs; ball.y += ball.vy / subs
    for (const wall of hole.walls) { const hit = touch(...wall, ball.x, ball.y, BALL_R); if (hit) bounce(hit, 'wood') }
    for (const b of hole.boulders || []) {
      const dx = ball.x - b.x, dy = ball.y - b.y, d = Math.hypot(dx, dy)
      if (d < b.r + BALL_R) bounce([dx / (d || 1), dy / (d || 1), b.r + BALL_R - d], 'stone')
    }
  }

  if (hole.water.some((w) => ball.x > w.x && ball.x < w.x + w.w && ball.y > w.y && ball.y < w.y + w.h)) {
    const { x, y } = ball, more = s.cfg.waterPenalty ?? 1
    Object.assign(ball, s.last, { vx: 0, vy: 0, sand: false })
    s.strokes += more
    tell('water', x, y, more)
  }

  if (Math.hypot(ball.x - s.cup[0], ball.y - s.cup[1]) >= HOLE_R) { s.passed = false; return }
  if (speed >= SLOW_ENOUGH) { if (!s.passed) tell('fast', speed); s.passed = true; return }
  const came = { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy }
  Object.assign(ball, { x: s.cup[0], y: s.cup[1], vx: 0, vy: 0 })
  s.holed = true
  s.total += s.strokes
  s.card.push(s.strokes)
  tell('cup', s.strokes, came)
}
