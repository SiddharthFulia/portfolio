// The rules of Bullet Hell: what the big paper figure throws, how the plane
// flies, what hits and what only grazes, and when the flight is won. No picture
// and no sound in here, so that scripts/test-bullets.mjs can play it.
//
//   const s = newRun(cfg)
//   step(s, hands, tell)      one sixtieth of a second
//   splash(s, tell)           the clear water that washes the ink away
//   flyOn(s)                  after the win: on without an end
//
// hands: { left, right, up, down, focus, to: [x, y] | null, drag: [dx, dy] }
//   `to` is where a mouse points: the plane flies there no faster than with the
//   keys. `drag` is how far a finger has moved: the plane moves with it.
// tell(what, …): shot, aims, warns, volley, struck, felled, mended, arrives, grazed,
//   hit, turns, washed, rains, caught, home, won, over
// The gun shoots all the time. No key can stop it.

export const W = 480, H = 720, MOST = 1024, SHOTS = 64
export const GRAZE_R = 24, BODY = [54, 34], BEAM_W = 60, DT = 1000 / 60
export const PATTERNS = ['spiral', 'wave', 'aimed', 'beam'], LASTS = 4000
export const FAST = 4.2, SLOW = 1.8
export const GOAL = 5, HOME = 1000 // figures to bring down, points for each plane that comes home
export const CATCH_R = 30, CORE = 0.75 // the rim of a drop does not count
export const SHOT_SPEED = 13 // fast enough that a plane below the figure hits it
const COOLDOWN = 90, NEXT_BOSS = 48, ENDS = 6, FINALE = 190, FALLS = 1.25

// How much ink there is. Times are in ms, speeds in units a step.
//   rest   nothing flies when the kind of ink changes    warn   the brush is announced
//   safe   after a hit      rain   from one water drop to the next
//   learn  so many kinds more than landscapes are thrown at first
//   aimed.warn   it takes aim, and only then it throws    beam.drift   how the lane wanders
const INK = [
  { size: 1.5, rest: 1400, warn: 1500, safe: 3000, rain: 12000, learn: 0, hp: 1,
    spiral: { arms: 4, every: 400, speed: 1.1, turn: 0.9 }, wave: { arms: 2, every: 520, speed: 0.6 }, aimed: { fan: 1, gap: 0.36, every: 1900, speed: 1.9, warn: 800 }, beam: { drops: 1, every: 700, speed: 1.6, drift: 0 } },
  { size: 1.2, rest: 1000, warn: 1300, safe: 2500, rain: 16000, learn: 1, hp: 1.15,
    spiral: { arms: 4, every: 300, speed: 1.5, turn: 1.1 }, wave: { arms: 2, every: 380, speed: 0.75 }, aimed: { fan: 1, gap: 0.32, every: 1300, speed: 2.3, warn: 600 }, beam: { drops: 1, every: 480, speed: 2, drift: 0.2 } },
  { size: 1.1, rest: 800, warn: 1150, safe: 2200, rain: 17000, learn: 2, hp: 1.15,
    spiral: { arms: 5, every: 270, speed: 1.7, turn: 1.4 }, wave: { arms: 2, every: 300, speed: 0.8 }, aimed: { fan: 2, gap: 0.34, every: 1200, speed: 2.4, warn: 500 }, beam: { drops: 1, every: 400, speed: 2.1, drift: 0.3 } },
]

export const DIFFICULTIES = {
  Easy:   { hitboxR: 2, bombCount: 5, patternsUnlocked: 3, grazeMult: 2.0, planes: 5, ink: 1 },
  Medium: { hitboxR: 3, bombCount: 3, patternsUnlocked: 4, grazeMult: 1.0, planes: 4, ink: 2 },
  Hard:   { hitboxR: 3, bombCount: 2, patternsUnlocked: 4, grazeMult: 0.5, planes: 3, ink: 3 },
}
export const CUSTOM_SCHEMA = {
  hitboxR:          { label: 'Size of the red dot', min: 1, max: 8, step: 1, default: 3 },
  bombCount:        { label: 'Splashes', min: 0, max: 6, step: 1, default: 2 },
  patternsUnlocked: { label: 'Kinds of ink, 1 to 4', min: 1, max: 4, step: 1, default: 3 },
  grazeMult:        { label: 'Points for grazing, times', min: 0.2, max: 3.0, step: 0.1, default: 1.0 },
  planes:           { label: 'Planes', min: 1, max: 6, step: 1, default: 3 },
  ink:              { label: 'How much ink, 1 to 3', min: 1, max: 3, step: 1, default: 2 },
}

export const inkOf = (s) => INK[Math.max(1, Math.min(3, s.cfg.ink || 2)) - 1]
export const planesOf = (cfg) => cfg.planes || 3
// The kinds this figure throws, in turn. Each landscape adds one until all are known.
const kindsOf = (s) => PATTERNS.slice(0, Math.max(1, Math.min(4, s.cfg.patternsUnlocked, s.wave + inkOf(s).learn)))
export const nextKind = (s) => { const all = kindsOf(s); return all[(all.indexOf(s.boss.pattern) + 1) % all.length] }
// Behind the fifth landscape the ink comes a little faster with every figure.
const paceOf = (s) => 1 + Math.min(1, Math.max(0, s.wave - GOAL) * 0.08)

const newBoss = (hp) => ({ x: W / 2, y: 120, hp, hpMax: hp, spin: 0, pattern: 'spiral', patternT: 0, alive: true, last: 0, aim: null })
const hpOf = (s, wave) => Math.round((400 + wave * 200) * inkOf(s).hp)

export const newRun = (cfg) => {
  const s = {
    cfg, t: 0, score: 0, graze: 0, lives: planesOf(cfg), bombs: cfg.bombCount, wave: 1, ends: 0, next: 0,
    over: false, finale: 0, won: false, far: false, // far: on past the win
    px: W / 2, py: H - 90, invuln: 1000, cool: 0,
    beam: { on: false, soon: false, x: W / 2, drift: 0 }, dry: 0, rain: null, // a drop of clear water: { x, y, t }
    x: new Float32Array(MOST), y: new Float32Array(MOST), vx: new Float32Array(MOST), vy: new Float32Array(MOST), r: new Float32Array(MOST),
    kind: new Uint8Array(MOST), live: new Uint8Array(MOST), near: new Uint8Array(MOST),
    sx: new Float32Array(SHOTS), sy: new Float32Array(SHOTS), shot: new Uint8Array(SHOTS),
  }
  s.boss = newBoss(hpOf(s, 1))
  return s
}
export const flyOn = (s) => { s.won = false; s.far = true; s.next = NEXT_BOSS }

// kind: 0 aimed, 1 spiral, 2 wave, 3 splatter of the beam
export const SIZES = [4, 5, 4, 3]
const drop = (s, x, y, vx, vy, kind) => {
  const i = s.live.indexOf(0)
  if (i < 0) return
  s.x[i] = x; s.y[i] = y; s.vx[i] = vx; s.vy[i] = vy; s.r[i] = SIZES[kind] * inkOf(s).size; s.kind[i] = kind; s.live[i] = 1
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
  if (s.over || s.won || s.finale || s.bombs <= 0) return false
  s.bombs--
  tell('washed')
  washOff(s)
  s.boss.hp = Math.max(0, s.boss.hp - 80)
  s.invuln = Math.max(s.invuln, 1500)
  return true
}

const hurt = (s, tell, how) => {
  tell('hit', how)
  s.invuln = inkOf(s).safe
  s.lives--
  if (s.lives <= 0) { s.lives = 0; s.ends = ENDS }
}

const throwInk = (s, any) => {
  const b = s.boss, p = inkOf(s)[b.pattern], { cos, sin, PI } = Math
  if (b.pattern === 'spiral') {
    for (let a = 0; a < p.arms; a++) { const at = b.spin * p.turn + (PI * 2 / p.arms) * a; drop(s, b.x, b.y, cos(at) * p.speed, sin(at) * p.speed, 1) }
  } else if (b.pattern === 'wave') {
    for (let r = 0; r < p.arms; r++) {
      const off = (r / p.arms) * PI * 2
      drop(s, b.x + sin(b.spin * 4 + off) * 40, b.y + 10, cos(b.spin * 2 + off) * 2 * p.speed, (2 + sin(b.spin * 4 + off) * 0.8) * p.speed, 2)
    }
  } else if (b.pattern === 'aimed') {
    for (let k = -p.fan; k <= p.fan; k++) drop(s, b.x, b.y + 10, cos(b.aim + k * p.gap) * p.speed, sin(b.aim + k * p.gap) * p.speed, 0)
  } else {
    const lean = sin(b.spin * 0.8) * 0.6
    for (let k = 0; k < p.drops; k++) { const at = lean + (any() - 0.5) * 0.8; drop(s, b.x + sin(lean) * 30, b.y + 20, sin(at) * p.speed, cos(at) * p.speed, 3) }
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
  const b = s.boss, ink = inkOf(s)
  if (!b.alive) return
  b.patternT += DT
  b.spin += DT * 0.001
  ;[b.x, b.y] = bossAt(s.t)
  if (b.patternT > LASTS) {
    b.pattern = nextKind(s)
    b.patternT = b.last = 0
    b.aim = null
    s.beam.on = b.pattern === 'beam'; s.beam.soon = false
    tell('turns', b.pattern)
  }
  // The brush comes down where the figure will be, and wanders to the wider side.
  if (!s.beam.on && !s.beam.soon && LASTS - b.patternT <= ink.warn && nextKind(s) === 'beam') {
    const x = Math.max(80, Math.min(W - 80, bossAt(s.t + ink.warn / DT)[0]))
    s.beam = { on: false, soon: true, x, drift: x > W / 2 ? -ink.beam.drift : ink.beam.drift }
    tell('warns')
  }
  if (s.beam.on) s.beam.x += s.beam.drift; else if (b.patternT < ink.rest) return
  const { every, warn } = ink[b.pattern], wait = every / paceOf(s)
  b.last += DT
  if (warn && b.aim === null && b.last >= wait - warn) { b.aim = Math.atan2(s.py - b.y - 10, s.px - b.x); tell('aims') }
  if (b.last < wait) return
  b.last = 0
  throwInk(s, any)
  b.aim = null
  tell('volley', b.pattern)
}

// Clear water falls now and then: the plane that flies into it is washed free.
const rain = (s, tell, any) => {
  if (!s.rain) {
    if (!s.boss.alive || (s.dry += DT) < inkOf(s).rain) return
    s.dry = 0
    s.rain = { x: 70 + any() * (W - 140), y: -20, t: 0 }
    tell('rains')
    return
  }
  s.rain.t++; s.rain.y += FALLS
  if (Math.hypot(s.rain.x - s.px, s.rain.y - s.py) < CATCH_R) { tell('caught', s.rain.x, s.rain.y); s.rain = null; washOff(s); s.invuln = Math.max(s.invuln, 1500) } else if (s.rain.y > H + 24) s.rain = null
}

const fell = (s, tell) => {
  s.boss.alive = false; s.beam.on = s.beam.soon = false; s.score += 3000
  s.ends = 0 // the plane it gives back saves a flight that was just ending
  tell('felled')
  washOff(s)
  if (s.lives < planesOf(s.cfg)) { s.lives++; tell('mended') }
  if (s.wave === GOAL && !s.far) { s.finale = FINALE; s.rain = null; s.score += s.lives * HOME; tell('home', s.lives) } else s.next = NEXT_BOSS
}

export function step(s, hands, tell, any = Math.random) {
  if (s.over || s.won) return
  s.t++
  if (s.ends && --s.ends === 0) { s.over = true; tell('over'); return }
  if (s.finale && --s.finale === 0) { s.won = true; tell('won'); return }
  if (s.next && --s.next === 0) { s.wave++; s.boss = newBoss(hpOf(s, s.wave)); tell('arrives', s.wave) }
  s.invuln = Math.max(0, s.invuln - DT)
  fly(s, hands)

  s.cool -= DT
  if (s.cool <= 0) { fire(s, s.px - 6, s.py - 4); fire(s, s.px + 6, s.py - 4); s.cool = COOLDOWN; tell('shot') }

  moveBoss(s, tell, any)
  if (!s.finale) rain(s, tell, any)
  const b = s.boss
  for (let i = 0; i < SHOTS; i++) {
    if (!s.shot[i]) continue
    s.sy[i] -= SHOT_SPEED
    if (s.sy[i] < -10) { s.shot[i] = 0; continue }
    if (!b.alive || Math.hypot((s.sx[i] - b.x) / BODY[0], (s.sy[i] - b.y) / BODY[1]) >= 1) continue
    s.shot[i] = 0
    b.hp -= 3
    s.score += 5
    tell('struck', s.sx[i], s.sy[i])
    if (b.hp <= 0) fell(s, tell)
  }

  let grazed = 0
  for (let i = 0; i < MOST; i++) {
    if (!s.live[i]) continue
    s.x[i] += s.vx[i]; s.y[i] += s.vy[i]
    if (s.x[i] < -20 || s.x[i] > W + 20 || s.y[i] > H + 20 || s.y[i] < -40) { s.live[i] = 0; s.near[i] = 0; continue }
    const d = Math.hypot(s.x[i] - s.px, s.y[i] - s.py)
    if (d < s.r[i] * CORE + s.cfg.hitboxR && s.invuln <= 0) { hurt(s, tell, 'drop'); washOff(s) }
    else if (d < GRAZE_R && !s.near[i]) { s.near[i] = 1; grazed++ }
  }
  if (grazed) { s.graze += grazed; s.score += grazed * 2 * s.cfg.grazeMult; tell('grazed', grazed) }

  if (s.beam.on && s.invuln <= 0 && Math.abs(s.px - s.beam.x) < BEAM_W / 2 && s.py > b.y) hurt(s, tell, 'beam')
}
