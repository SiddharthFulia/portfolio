// The game itself, without a picture and without React, so that
// scripts/test-breakout.mjs can play it: sizes, speeds, what a hit does.
// Lengths are units of the field (800 x 600), a step of 1 is 1/60 second.
import { COLS, LEVELS, hitsAt, rowsOf, timeFor } from './levels.js'

export const W = 800, H = 600
export const PADDLE_Y = H - 40, PADDLE_H = 14, BALL_R = 7
export const BRICK_W = 58, BRICK_H = 22, BRICK_GAP = 4, BRICK_TOP = 70
export const BRICK_LEFT = (W - (COLS * (BRICK_W + BRICK_GAP) - BRICK_GAP)) / 2
export const FLOOR = H + 4 // here a ball goes out
export const LIVES = 3, MOST_LIVES = 6

export const DIFFICULTIES = {
  Easy:   { paddleW: 140, ballSpeedMax: 7,  brickRows: 5, powerChance: 0.20 },
  Medium: { paddleW: 100, ballSpeedMax: 9,  brickRows: 6, powerChance: 0.14 },
  Hard:   { paddleW: 70,  ballSpeedMax: 11, brickRows: 8, powerChance: 0.08 },
}
export const CUSTOM_SCHEMA = {
  paddleW:      { label: 'Paddle width',    min: 40,  max: 200, step: 10,   default: 100 },
  ballSpeedMax: { label: 'Ball speed cap',  min: 4,   max: 14,  step: 1,    default: 9 },
  brickRows:    { label: 'Brick rows',      min: 3,   max: 10,  step: 1,    default: 6 },
  powerChance:  { label: 'Power-up chance', min: 0,   max: 0.5, step: 0.02, default: 0.14 },
}
export const POWERS = ['multi', 'wide', 'laser', 'slow', 'life', 'points']
export const LASTS = { wide: 12, laser: 10, slow: 10 } // seconds

const wallOf = (level, cfg) => {
  const bricks = []
  for (let r = 0; r < rowsOf(cfg); r++) {
    for (let c = 0; c < COLS; c++) {
      const hp = hitsAt(level, r, c)
      if (hp) bricks.push({ r, c, x: BRICK_LEFT + c * (BRICK_W + BRICK_GAP), y: BRICK_TOP + r * (BRICK_H + BRICK_GAP), w: BRICK_W, h: BRICK_H, hp, maxHp: hp, alive: true })
    }
  }
  return bricks
}

export function toPaddle(s) {
  const w = s.cfg.paddleW
  s.paddle = { x: W / 2 - w / 2, w, laserCd: 0, wideT: 0, laserT: 0 }
  s.balls = [{ x: W / 2, y: PADDLE_Y - BALL_R - 1, vx: 0, vy: 0, stuck: true, run: 0 }]
  s.powers = []
  s.lasers = []
  s.slowT = 0
}

// Score and lives go on from level to level, what counts for the stars does not.
export function toLevel(s, level) {
  Object.assign(s, { level, bricks: wallOf(level, s.cfg), left: 0, time: 0, clean: true, cleared: false })
  s.left = s.bricks.length
  toPaddle(s)
}

export function newRun(level, cfg, any = Math.random) {
  const s = { cfg, any, score: 0, lives: LIVES, longest: 0, down: 0, over: false }
  toLevel(s, level)
  return s
}

export const starsNow = (s) => 1 + (s.clean ? 1 : 0) + (s.time <= timeFor(s.level, s.cfg) ? 1 : 0)
export const waiting = (s) => !!s.balls[0]?.stuck

function take(s, type, tell) {
  const p = s.paddle
  if (type === 'multi') {
    const more = []
    for (const b of s.balls) {
      if (b.stuck) continue
      const speed = Math.hypot(b.vx, b.vy)
      for (const turn of [-0.4, 0.4]) {
        const a = Math.atan2(b.vy, b.vx) + turn
        more.push({ x: b.x, y: b.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, run: b.run })
      }
    }
    s.balls.push(...more.slice(0, 6))
  } else if (type === 'wide') { wide(s, s.cfg.paddleW * 1.7); p.wideT = LASTS.wide }
  else if (type === 'laser') p.laserT = LASTS.laser
  else if (type === 'slow') s.slowT = LASTS.slow
  else if (type === 'life') s.lives = Math.min(s.lives + 1, MOST_LIVES)
  else if (type === 'points') s.score += 500
  tell('take', type)
}
// It grows and shrinks from its middle.
const wide = ({ paddle: p }, w) => { p.x = Math.max(0, Math.min(W - w, p.x + (p.w - w) / 2)); p.w = w }

function hit(s, brick, x, y, chance, run, tell) {
  brick.hp -= 1
  if (brick.hp > 0) { tell('crack', brick, x, y, run); return }
  brick.alive = false
  s.left -= 1
  s.down += 1
  s.score += 20 * brick.maxHp
  if (s.any() < chance) {
    const power = { x: brick.x + brick.w / 2, y: brick.y + brick.h / 2, vy: 1.6, type: POWERS[Math.floor(s.any() * POWERS.length)], t: 0 }
    s.powers.push(power)
  }
  tell('break', brick, x, y, run)
}

function fly(s, b, dt, speed, tell) {
  const p = s.paddle
  b.x += b.vx * dt * speed
  b.y += b.vy * dt * speed
  if (b.x < BALL_R) { b.x = BALL_R; b.vx *= -1; tell('wall', 0, b.y, b) }
  if (b.x > W - BALL_R) { b.x = W - BALL_R; b.vx *= -1; tell('wall', W, b.y, b) }
  if (b.y < BALL_R) { b.y = BALL_R; b.vy *= -1; tell('wall', b.x, 0, b) }

  if (b.vy > 0 && b.y + BALL_R > PADDLE_Y && b.y - BALL_R < PADDLE_Y + PADDLE_H && b.x > p.x - BALL_R && b.x < p.x + p.w + BALL_R) {
    const at = (b.x - (p.x + p.w / 2)) / (p.w / 2)
    const speed = Math.min(s.cfg.ballSpeedMax, Math.hypot(b.vx, b.vy) * 1.02)
    const angle = at * 1.05 - Math.PI / 2
    b.vx = Math.cos(angle) * speed
    b.vy = Math.sin(angle) * speed
    b.y = PADDLE_Y - BALL_R - 1
    b.run = 0
    tell('paddle', b, at)
  }

  for (const br of s.bricks) {
    if (!br.alive || b.x + BALL_R <= br.x || b.x - BALL_R >= br.x + br.w || b.y + BALL_R <= br.y || b.y - BALL_R >= br.y + br.h) continue
    // Only a side the ball flies towards turns it round. One that is on its way out
    // again was hit a second time before, and drilled through.
    const inX = (b.x < br.x + br.w / 2) === (b.vx > 0), inY = (b.y < br.y + br.h / 2) === (b.vy > 0)
    if (!inX && !inY) continue
    const dx = Math.min(b.x - br.x, br.x + br.w - b.x), dy = Math.min(b.y - br.y, br.y + br.h - b.y)
    if (inX && (!inY || dx < dy)) b.vx *= -1
    else b.vy *= -1
    b.run += 1
    s.longest = Math.max(s.longest, b.run)
    hit(s, br, b.x, b.y, s.cfg.powerChance, b.run, tell)
    break
  }
}

export function steer(s, dt, { left, right, to }) {
  const p = s.paddle
  if (left) p.x -= 8 * dt
  if (right) p.x += 8 * dt
  if (to !== null) p.x += (to - p.w / 2 - p.x) * Math.min(1, 0.3 * dt)
  p.x = Math.max(0, Math.min(W - p.w, p.x))
  if (waiting(s)) s.balls[0].x = p.x + p.w / 2
}

// `hands`: { left, right, to, fire, go }. `fire` is held down, `go` is one press.
// `tell(what, …)` says what happened, for the picture and the sound.
export function step(s, dt, hands, tell) {
  const p = s.paddle
  steer(s, dt, hands)
  if (p.wideT > 0) { p.wideT -= dt / 60; if (p.wideT <= 0) wide(s, s.cfg.paddleW) }
  if (p.laserT > 0) p.laserT -= dt / 60
  if (s.slowT > 0) s.slowT -= dt / 60
  if (p.laserCd > 0) p.laserCd -= dt

  if (p.laserT > 0 && (hands.fire || hands.go) && p.laserCd <= 0) {
    s.lasers.push({ x: p.x + 10, y: PADDLE_Y - 10, vy: -9 }, { x: p.x + p.w - 10, y: PADDLE_Y - 10, vy: -9 })
    p.laserCd = 8
    tell('laser')
  }
  if (hands.go && waiting(s)) {
    const b = s.balls[0]
    Object.assign(b, { stuck: false, vx: (s.any() - 0.5) * 3, vy: -5 })
    tell('launch', b)
  }
  if (!s.cleared && !waiting(s)) s.time += dt / 60

  const speed = s.slowT > 0 ? 0.6 : 1
  for (const b of s.balls) if (!b.stuck) fly(s, b, dt, speed, tell)

  s.balls = s.balls.filter((b) => {
    if (b.y < FLOOR) return true
    tell('floor', b)
    return false
  })
  if (!s.balls.length && !s.cleared) {
    s.lives -= 1
    s.clean = false
    s.over = s.lives < 1
    toPaddle(s)
    tell(s.over ? 'over' : 'life')
  }

  s.powers = s.powers.filter((q) => {
    q.y += q.vy * dt
    q.t += dt
    if (q.y > H + 20) return false
    if (q.y + 8 > PADDLE_Y && q.y - 8 < PADDLE_Y + PADDLE_H && q.x > p.x && q.x < p.x + p.w) { take(s, q.type, tell); return false }
    return true
  })
  s.lasers = s.lasers.filter((l) => {
    l.y += l.vy * dt
    if (l.y < 0) return false
    const br = s.bricks.find((b) => b.alive && l.x > b.x && l.x < b.x + b.w && l.y > b.y && l.y < b.y + b.h)
    if (br) hit(s, br, l.x, l.y, s.cfg.powerChance * 0.6, 0, tell)
    return !br
  })

  if (!s.left && !s.cleared) { s.cleared = true; tell('clear') }
}

export const LAST = LEVELS.length - 1
