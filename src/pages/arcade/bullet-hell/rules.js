// The rules of Bullet Hell: what the big paper figure throws, how the plane
// flies, what hits and what only grazes. No picture and no sound in here, so
// that scripts/test-bullets.mjs can play it.
//
//   const s = newRun(cfg)
//   step(s, hands, tell)      one sixtieth of a second
//   splash(s, tell)           the clear water that washes the ink away
//
// hands: { left, right, up, down, focus, to: [x, y] | null, drag: [dx, dy] }
//   `to` is where a mouse points: the plane flies there no faster than with the
//   keys. `drag` is how far a finger has moved: the plane moves with it.
// tell(what, …): shot, volley, struck, felled, arrives, grazed, hit, turns,
//   washed, over
// The gun shoots all the time. No key can stop it.

export const W = 480, H = 720, MOST = 1024, SHOTS = 64
export const GRAZE_R = 24, BOSS_R = 34, LIVES = 3, BEAM_W = 60, DT = 1000 / 60
export const PATTERNS = ['spiral', 'wave', 'aimed', 'beam'], LASTS = 4000
export const FAST = 4.2, SLOW = 1.8
const SHOT_SPEED = 8, COOLDOWN = 90, NEXT_BOSS = 48, ENDS = 6, EVERY = 35

export const DIFFICULTIES = {
  Easy:   { hitboxR: 4, bombCount: 5, patternsUnlocked: 2, grazeMult: 2.0 },
  Medium: { hitboxR: 3, bombCount: 2, patternsUnlocked: 3, grazeMult: 1.0 },
  Hard:   { hitboxR: 2, bombCount: 1, patternsUnlocked: 4, grazeMult: 0.5 },
}
export const CUSTOM_SCHEMA = {
  hitboxR:          { label: 'Size of the red dot', min: 1, max: 8, step: 1, default: 3 },
  bombCount:        { label: 'Splashes', min: 0, max: 6, step: 1, default: 2 },
  patternsUnlocked: { label: 'Kinds of ink, 1 to 4', min: 1, max: 4, step: 1, default: 3 },
  grazeMult:        { label: 'Points for grazing, times', min: 0.2, max: 3.0, step: 0.1, default: 1.0 },
}

const newBoss = (hp) => ({ x: W / 2, y: 120, hp, hpMax: hp, spin: 0, pattern: 'spiral', patternT: 0, alive: true, last: 0 })

export const newRun = (cfg) => ({
  cfg, t: 0, score: 0, graze: 0, lives: LIVES, bombs: cfg.bombCount, wave: 1, over: false, ends: 0, next: 0,
  px: W / 2, py: H - 90, invuln: 1000, cool: 0,
  boss: newBoss(600), beam: { on: false, x: W / 2, phase: 0 },
  x: new Float32Array(MOST), y: new Float32Array(MOST), vx: new Float32Array(MOST), vy: new Float32Array(MOST), r: new Float32Array(MOST),
  kind: new Uint8Array(MOST), live: new Uint8Array(MOST), near: new Uint8Array(MOST),
  sx: new Float32Array(SHOTS), sy: new Float32Array(SHOTS), shot: new Uint8Array(SHOTS),
})

// kind: 0 aimed, 1 spiral, 2 wave, 3 splatter of the beam
const drop = (s, x, y, vx, vy, r, kind) => {
  const i = s.live.indexOf(0)
  if (i < 0) return
  s.x[i] = x; s.y[i] = y; s.vx[i] = vx; s.vy[i] = vy; s.r[i] = r; s.kind[i] = kind; s.live[i] = 1
}
const fire = (s, x, y) => {
  const i = s.shot.indexOf(0)
  if (i < 0) return
  s.sx[i] = x; s.sy[i] = y; s.shot[i] = 1
}
const washOff = (s) => { s.live.fill(0); s.near.fill(0) }

// Where the figure is at a time of the game, in steps.
export const bossAt = (t) => { const a = t * DT * 0.0005; return [W / 2 + Math.sin(a) * 140, 100 + Math.sin(a * 2) * 30] }

export function splash(s, tell) {
  if (s.over || s.bombs <= 0) return false
  s.bombs--
  tell('washed')
  washOff(s)
  s.boss.hp = Math.max(0, s.boss.hp - 80)
  s.invuln = 1500
  return true
}

const hurt = (s, tell, how) => {
  tell('hit', how)
  s.invuln = 2000
  s.lives--
  if (s.lives <= 0) { s.lives = 0; s.ends = ENDS }
}

const throwInk = (s, any) => {
  const b = s.boss, { cos, sin, PI } = Math
  if (b.pattern === 'spiral') {
    for (let a = 0; a < 6; a++) { const at = b.spin * 3 + (PI * 2 / 6) * a; drop(s, b.x, b.y, cos(at) * 2.2, sin(at) * 2.2, 5, 1) }
  } else if (b.pattern === 'wave') {
    for (let r = 0; r < 5; r++) {
      const off = (r / 5) * PI * 2
      drop(s, b.x + sin(b.spin * 4 + off) * 40, b.y + 10, cos(b.spin * 2 + off) * 2, 2 + sin(b.spin * 4 + off) * 0.8, 4, 2)
    }
  } else if (b.pattern === 'aimed') {
    const dx = s.px - b.x, dy = s.py - b.y, far = Math.hypot(dx, dy) || 1, to = Math.atan2(dy / far, dx / far)
    for (let k = -2; k <= 2; k++) drop(s, b.x, b.y + 10, cos(to + k * 0.25) * 3, sin(to + k * 0.25) * 3, 4, 0)
  } else {
    s.beam.phase += DT * 0.0006
    const lean = sin(s.beam.phase) * 0.6
    s.beam.x = b.x + sin(s.beam.phase) * 120
    for (let k = 0; k < 3; k++) { const at = lean + (any() - 0.5) * 0.8; drop(s, b.x + sin(lean) * 30, b.y + 20, sin(at) * 3.2, cos(at) * 3.2, 3, 3) }
  }
}

const fly = (s, hands) => {
  const speed = hands.focus ? SLOW : FAST
  let dx = hands.right - hands.left, dy = hands.down - hands.up
  if (hands.drag) { dx = hands.drag[0] / speed; dy = hands.drag[1] / speed; hands.drag = null } else {
    if (!dx && !dy && hands.to) { dx = (hands.to[0] - s.px) / speed; dy = (hands.to[1] - s.py) / speed }
    const far = Math.hypot(dx, dy)
    if (far > 1) { dx /= far; dy /= far }
  }
  s.px = Math.max(12, Math.min(W - 12, s.px + dx * speed))
  s.py = Math.max(20, Math.min(H - 20, s.py + dy * speed))
}

const moveBoss = (s, tell, any) => {
  const b = s.boss
  if (!b.alive) return
  b.patternT += DT
  b.spin += DT * 0.001
  ;[b.x, b.y] = bossAt(s.t)
  if (b.patternT > LASTS) {
    const known = PATTERNS.slice(0, Math.max(1, Math.min(4, s.cfg.patternsUnlocked)))
    b.pattern = known[(known.indexOf(b.pattern) + 1) % known.length]
    b.patternT = 0
    s.beam.on = b.pattern === 'beam'
    if (s.beam.on) s.beam.x = b.x + Math.sin(s.beam.phase) * 120
    tell('turns', b.pattern)
  }
  b.last += DT
  if (b.last < EVERY) return
  b.last = 0
  throwInk(s, any)
  tell('volley', b.pattern)
}

export function step(s, hands, tell, any = Math.random) {
  if (s.over) return
  s.t++
  if (s.ends && --s.ends === 0) { s.over = true; tell('over'); return }
  if (s.next && --s.next === 0) { s.wave++; s.boss = newBoss(400 + s.wave * 200); tell('arrives', s.wave) }
  s.invuln = Math.max(0, s.invuln - DT)
  fly(s, hands)

  s.cool -= DT
  if (s.cool <= 0) { fire(s, s.px - 6, s.py - 4); fire(s, s.px + 6, s.py - 4); s.cool = COOLDOWN; tell('shot') }

  moveBoss(s, tell, any)
  const b = s.boss
  for (let i = 0; i < SHOTS; i++) {
    if (!s.shot[i]) continue
    s.sy[i] -= SHOT_SPEED
    if (s.sy[i] < -10) { s.shot[i] = 0; continue }
    if (!b.alive || Math.hypot(s.sx[i] - b.x, s.sy[i] - b.y) >= BOSS_R) continue
    s.shot[i] = 0
    b.hp -= 3
    s.score += 5
    tell('struck', s.sx[i], s.sy[i])
    if (b.hp <= 0) { b.alive = false; s.beam.on = false; s.score += 3000; s.next = NEXT_BOSS; tell('felled') }
  }

  let grazed = 0
  for (let i = 0; i < MOST; i++) {
    if (!s.live[i]) continue
    s.x[i] += s.vx[i]; s.y[i] += s.vy[i]
    if (s.x[i] < -20 || s.x[i] > W + 20 || s.y[i] > H + 20 || s.y[i] < -40) { s.live[i] = 0; s.near[i] = 0; continue }
    const d = Math.hypot(s.x[i] - s.px, s.y[i] - s.py)
    if (d < s.r[i] + s.cfg.hitboxR && s.invuln <= 0) { hurt(s, tell, 'drop'); washOff(s) }
    else if (d < GRAZE_R && !s.near[i]) { s.near[i] = 1; grazed++ }
  }
  if (grazed) { s.graze += grazed; s.score += grazed * 2 * s.cfg.grazeMult; tell('grazed', grazed) }

  if (s.beam.on && s.invuln <= 0 && Math.abs(s.px - s.beam.x) < BEAM_W / 2 && s.py > b.y) hurt(s, tell, 'beam')
}
