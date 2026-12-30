// Flappy, the rules: a bird that falls, flaps, and has to pass the gaps between
// lanterns. No picture and no React in here, so it can be played in node.
//
//   const s = newRun(cfg, seed)
//   step(s, dt, ahead, tell)     dt in seconds, `ahead` how far to the right of
//                                the world lanterns are seen, in units
//   tell('pass', gate) · tell('end', 'gate' | 'water' | 'top', gate)
//
// Lanterns stand on a belt: `at` is their place on it, `s.far` how far the bird
// has come, so on screen they are at at - far. A scout runs ahead along the same
// belt, or on a wide screen they would appear in the middle of the picture.
export const GOAL = 50 // pairs until the day breaks: the win; it goes on after that
export const W = 480, H = 640
export const WATER = 550
export const BIRD = { x: 130, r: 18, y: 240 }
export const GATE_W = 68
const COMES = W + 40, MAX_FALL = 720, SPEED = 190, FRAME = 1 / 60

// Whether each of them can be won is played out in scripts/test-flappy.mjs.
export const DIFFICULTIES = {
  Easy:   { pipeGap: 210, pipeInterval: 2.0, gravity: 1200, flap: -380 },
  Medium: { pipeGap: 185, pipeInterval: 1.7, gravity: 1350, flap: -400 },
  Hard:   { pipeGap: 170, pipeInterval: 1.5, gravity: 1450, flap: -410 },
}
export const CUSTOM_SCHEMA = {
  pipeGap:      { label: 'Gap (px)',              min: 100, max: 260, step: 5,  default: 165 },
  pipeInterval: { label: 'Seconds between pairs', min: 0.9, max: 3.0, step: 0.1, default: 1.55 },
  gravity:      { label: 'Gravity (px/s²)',       min: 800, max: 2400, step: 50, default: 1500 },
  flap:         { label: 'Flap (lower = stronger)', min: -600, max: -260, step: 10, default: -420 },
}

const mulberry32 = (a) => () => {
  a |= 0; a = (a + 0x6D2B79F5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const speedAt = (score) => SPEED * (1 + Math.min(0.9, score * 0.018))
const passedAt = BIRD.x - BIRD.r - GATE_W

export const newRun = (cfg, seed) => ({
  cfg, rand: mulberry32(seed),
  y: BIRD.y, vy: 0,
  far: 0, time: 0, score: 0, over: null,
  gates: [], made: 0,
  scout: { far: 0, score: 0, timer: 0, gates: [] },
})

function scoutOn(s) {
  const o = s.scout, { cfg } = s
  o.timer += FRAME
  if (o.timer > Math.max(0.9, cfg.pipeInterval - o.score * 0.008)) {
    o.timer = 0
    const gap = Math.max(90, cfg.pipeGap - Math.min(50, o.score * 0.5))
    const top = 70 + s.rand() * (WATER - 130 - gap)
    const gate = { n: s.made++, at: o.far + COMES, top, low: top + gap, passed: false }
    s.gates.push(gate)
    o.gates.push(gate)
  }
  o.far += speedAt(o.score) * FRAME
  while (o.gates.length && o.gates[0].at - o.far < passedAt) { o.gates.shift(); o.score++ }
}

export const flap = (s) => { s.vy = s.cfg.flap }

export function step(s, dt, ahead, tell) {
  if (s.over) return
  const { gravity } = s.cfg, was = s.vy
  // The same fall at every frame rate, and exactly the one of old at 60 a second.
  s.vy = Math.min(MAX_FALL, was + gravity * dt)
  s.y += (s.vy < MAX_FALL ? (was + s.vy + gravity * FRAME) / 2 : MAX_FALL) * dt
  s.far += speedAt(s.score) * dt
  s.time += dt
  while (s.scout.far < s.far + Math.max(0, ahead)) scoutOn(s)

  const top = s.y - BIRD.r, foot = s.y + BIRD.r
  for (const g of s.gates) {
    const x = g.at - s.far
    if (x < BIRD.x + BIRD.r && x + GATE_W > BIRD.x - BIRD.r) {
      g.near = Math.min(g.near ?? 99, top - g.top, g.low - foot)
      if (g.near < 0) { s.over = 'gate'; tell('end', 'gate', g); return }
    }
    if (!g.passed && x < passedAt) { g.passed = true; s.score++; tell('pass', g) }
  }
  if (foot > WATER) { s.over = 'water'; tell('end', 'water') } else if (top < -20) { s.over = 'top'; tell('end', 'top') }
}

export const MEDALS = [
  { at: 4,  name: 'Bronze',   tint: '#dc8a4a', dark: '#7a4a1a' },
  { at: 12, name: 'Silver',   tint: '#dfe7f1', dark: '#64748b' },
  { at: 25, name: 'Gold',     tint: '#ffc93c', dark: '#a05a08' },
  { at: 40, name: 'Platinum', tint: '#bfeaf0', dark: '#3f7f94' },
  { at: GOAL, name: 'Daybreak', tint: '#ffb0a0', dark: '#a8405f' },
]
export const medalOf = (score) => MEDALS.findLast((m) => score >= m.at) ?? null
