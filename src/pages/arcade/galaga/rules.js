// The game itself, without a picture and without React, so that
// scripts/test-galaga.mjs can play it. Lengths are units of the field
// (480 x 640), one step() is 1/60 second.
//
//   const s = newRun(cfg)          cfg: DIFFICULTIES.Medium, or a custom one
//   step(s, hands, tell)           hands: { left, right, to, fire }
//   tell(what, …)                  what has just happened, for eyes and ears
export const W = 480, H = 640, MID = W / 2
export const COLS = 10, ROWS = 5
export const SHIP_Y = H - 60, LIVES = 3
export const SAFE = 60, ROOM = 150 // steps in which nothing can hurt a new ship; from nearer above nobody shoots, there would be no time to step aside
export const BESIDE = 20, SECOND_FOR = 20 // the freed ship: how far beside the other, and for how many seconds
export const INTRO = 90 // steps in which a stage shows its name
export const GOAL = 15 // so many stages are a win; then it goes on

// `temper`: how much more they shoot from stage to stage.
export const DIFFICULTIES = {
  Easy:   { diveChance: 0.003, dualChance: 0.004, challengeEvery: 3, attackComplex: 0.7, temper: 1 },
  Medium: { diveChance: 0.005, dualChance: 0.008, challengeEvery: 4, attackComplex: 1.0, temper: 8 },
  Hard:   { diveChance: 0.008, dualChance: 0.02, challengeEvery: 8, attackComplex: 1.5, temper: 10 },
}
export const CUSTOM_SCHEMA = {
  diveChance:     { label: 'Dive frequency',   min: 0.001, max: 0.015, step: 0.001, default: 0.005 },
  dualChance:     { label: 'Tractor-beam chance', min: 0.001, max: 0.05, step: 0.001, default: 0.008 },
  challengeEvery: { label: 'Challenge every',  min: 2,   max: 10,  step: 1, default: 4 },
  attackComplex:  { label: 'Attack complexity', min: 0.5, max: 2.0, step: 0.1, default: 1.0 },
}

const DT = 1 / 60, CELL_W = 36, CELL_H = 32, LEFT = 60, TOP = 90
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const slot = (row, col, sway) => ({ x: LEFT + col * CELL_W + Math.sin(sway + row * 0.4) * 20, y: TOP + row * CELL_H })
export const kindOf = (e) => (e.boss ? (e.hurt ? 'hurt' : 'boss') : e.row < 3 ? 'moth' : 'bee')

const bezier = (t, p0, p1, p2, p3) => {
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t
  return { x: a * p0.x + b * p1.x + c * p2.x + d * p3.x, y: a * p0.y + b * p1.y + c * p2.y + d * p3.y }
}

/* ── The ways they fly ───────────────────────────── */
// In from a side, one swoop, then up into their place.
const wayIn = (s, row, col, side) => {
  const to = slot(row, col, s.sway), left = side === 'left', turn = { x: left ? W * 0.75 : W * 0.25, y: 240 }, out = left ? 1 : -1
  return [
    [{ x: left ? -30 : W + 30, y: 40 + s.any() * 100 }, { x: left ? 60 : W - 60, y: 100 }, { x: turn.x, y: 180 }, turn],
    [turn, { x: to.x + 80 * out, y: 120 }, { x: to.x - 40 * out, y: 90 }, to],
  ]
}
// Down past the ship, a loop below it, and home.
const wayDown = (s, from, x) => {
  const near = (far) => x + (s.any() - 0.5) * far
  const first = { x: from.x + (s.any() - 0.5) * 200, y: from.y + 100 }, then = { x: near(120), y: 340 }, low = { x: near(60), y: 460 }
  return [[from, first, then, low], [low, { x: x - 180, y: 640 }, { x: from.x - 40, y: 520 }, { ...from }]]
}

const enemy = (s, { row, col, side }) => ({
  row, col,
  x: side === 'left' ? -30 : W + 30, y: 40,
  state: 'entering', // entering | formation | attacking
  way: wayIn(s, row, col, side), part: 0, t: 0,
  speed: 0.008 + s.any() * 0.004,
  boss: row === 0, hurt: false, captor: false,
  angle: 0,
  wait: s.any() * 2 + 1,
})

const dive = (s, e, tell) => {
  e.state = 'attacking'
  e.way = wayDown(s, { x: e.x, y: e.y }, s.ship.x)
  e.part = 0
  e.t = 0
  e.wait = 3 + s.any() * 3
  tell('dive', e)
}

/* ── A run ───────────────────────────────────────── */
export function toStage(s, stage) {
  s.stage = stage
  s.bonus = stage % s.cfg.challengeEvery === 0
  s.intro = INTRO
  s.down = 0
  const all = []
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (row === 0 && (col < 4 || col >= 6)) continue // two bosses
      all.push({ row, col, side: col < COLS / 2 ? 'left' : 'right' })
    }
  }
  s.queue = all.sort(() => s.any() - 0.5)
  s.all = all.length
}

export function newRun(cfg, any = Math.random) {
  const s = {
    cfg, any,
    ship: { x: MID, alive: true, gone: 0, second: 0, taken: false, safe: 0 },
    shots: [], drops: [], enemies: [],
    score: 0, lives: LIVES, over: false, won: false,
    sway: 0, gap: 0, cooldown: 0, beam: null,
    fired: 0, hits: 0, run: 0, longest: 0, // for the words at the end
  }
  toStage(s, 1)
  return s
}
export const left = (s) => s.queue.length + s.enemies.length

function shoot(s, tell) {
  if (s.cooldown > 0) return
  for (const x of s.ship.second > 0 ? [s.ship.x, s.ship.x + BESIDE] : [s.ship.x]) { s.shots.push({ x, y: SHIP_Y - 20 }); s.fired++ }
  s.cooldown = 8
  tell('shoot')
}

function lose(s, tell) {
  if (!s.ship.alive) return
  s.ship.alive = false
  s.ship.gone = 0
  tell('lose')
}

// The world waits while a ship is lost, then the next one takes over.
function wait(s, tell) {
  s.ship.gone += DT
  if (s.ship.gone <= 1.2) return
  s.lives--
  if (s.lives <= 0) { s.over = true; tell('over'); return }
  s.ship = { x: MID, alive: true, gone: 0, second: 0, taken: false, safe: SAFE }
  tell('next')
}

function fly(s, e, tell) {
  e.t += e.speed
  const part = e.way[e.part]
  if (part) {
    // Its place sways on meanwhile: the way ends where the place is now.
    if (e.part === e.way.length - 1) Object.assign(part[3], slot(e.row, e.col, s.sway))
    const p = bezier(Math.min(1, e.t), ...part), q = bezier(Math.min(1, e.t + 0.02), ...part)
    e.x = p.x; e.y = p.y
    e.dx = q.x - p.x; e.dy = q.y - p.y
  }
  if (e.t >= 1) {
    e.t = 0
    e.part++
    if (e.part >= e.way.length) e.state = 'formation'
  }
  // A boss right above the ship may open its beam.
  if (e.state === 'attacking' && e.boss && !e.captor && Math.abs(e.x - s.ship.x) < 30 && e.y < SHIP_Y - 40 && !s.beam && s.any() < s.cfg.dualChance) {
    s.beam = { boss: e, open: 0 }
    tell('beam', e)
  }
}

function hover(s, e, tell) {
  const at = slot(e.row, e.col, s.sway)
  e.x = at.x; e.y = at.y
  e.wait -= DT
  if (s.bonus || e.wait > 0 || s.any() >= s.cfg.diveChance + s.stage * 0.001) return
  dive(s, e, tell)
  const mate = s.enemies.find((o) => o !== e && o.state === 'formation' && Math.abs(o.col - e.col) <= 1 && Math.abs(o.row - e.row) <= 1)
  if (mate && s.any() < 0.3 * s.cfg.attackComplex) dive(s, mate, tell)
}

function pull(s, tell) {
  const { beam, ship } = s, { boss } = beam
  beam.open = Math.min(1, beam.open + DT * 2)
  if (boss.dead || boss.state !== 'attacking' || Math.hypot(boss.x - ship.x, boss.y - SHIP_Y) > 400) { s.beam = null; tell('shut'); return }
  if (beam.open < 0.5 || Math.abs(boss.x - ship.x) >= 22 || boss.y >= SHIP_Y - 30 || ship.taken || !ship.alive || ship.safe > 0) return
  Object.assign(ship, { taken: true, alive: false, gone: 0.6 })
  boss.captor = true
  s.beam = null
  tell('taken', boss)
}

function strike(s, shot, e, tell) {
  shot.dead = true
  s.hits++
  s.longest = Math.max(s.longest, ++s.run)
  if (e.boss && !e.hurt) { e.hurt = true; tell('hurt', e, shot); return }
  const diving = e.state === 'attacking', points = (e.boss ? (diving ? 400 : 150) : diving ? 100 : 50) * (s.bonus ? 2 : 1)
  s.score += points
  s.down++
  e.dead = true
  tell('hit', e, points, shot)
  // The captured ship outlives the wait that follows its capture.
  if (e.captor && s.ship.alive) { s.ship.second = SECOND_FOR; tell('freed', e) }
}

export function step(s, hands, tell) {
  const { ship } = s
  s.intro = Math.max(0, s.intro - 1)
  s.sway += DT * 0.6
  if (!ship.alive) { wait(s, tell); return }

  ship.safe = Math.max(0, ship.safe - 1)
  s.cooldown = Math.max(0, s.cooldown - 1)
  if (hands.fire) shoot(s, tell)

  const far = 240 * DT
  if (hands.to !== null) ship.x += clamp(hands.to - ship.x, -far, far)
  if (hands.left) ship.x -= far
  if (hands.right) ship.x += far
  ship.x = clamp(ship.x, 24, W - 24 - (ship.second > 0 ? BESIDE : 0))
  if (ship.second > 0) { ship.second -= DT; if (ship.second <= 0) { ship.second = 0; tell('alone') } }

  if (s.queue.length && s.intro === 0) {
    s.gap -= DT
    if (s.gap <= 0) {
      const e = enemy(s, s.queue.shift())
      s.enemies.push(e)
      s.gap = 0.35
      tell('enter', e)
    }
  }

  for (const d of s.drops) d.y += d.vy
  s.drops = s.drops.filter((d) => d.y < H + 10 && !d.dead)
  for (const b of s.shots) { b.y -= 9; if (b.y <= -10) s.run = 0 }
  s.shots = s.shots.filter((b) => b.y > -10 && !b.dead)

  for (const e of s.enemies) {
    if (e.state === 'formation') hover(s, e, tell)
    else fly(s, e, tell)
    // Now and then one shoots, a diver much more often.
    if (!s.bonus && e.state !== 'entering' && (e.y < SHIP_Y - ROOM || e.y > SHIP_Y) && s.any() < (e.state === 'attacking' ? 0.008 : 0.0015) + 0.0003 * (1 + (s.stage - 1) * (s.cfg.temper ?? 1))) {
      s.drops.push({ x: e.x, y: e.y + 12, vy: 4 + s.any() * 2 })
      tell('drop', e)
    }
  }

  if (s.beam) pull(s, tell)

  for (const b of s.shots) {
    const e = s.enemies.find((o) => !o.dead && Math.abs(o.x - b.x) < 14 && Math.abs(o.y - b.y) < 14)
    if (e) strike(s, b, e, tell)
  }
  s.enemies = s.enemies.filter((e) => !e.dead)
  s.shots = s.shots.filter((b) => !b.dead)

  if (ship.alive && !ship.safe) {
    const drop = s.drops.find((d) => Math.abs(d.x - ship.x) < 12 && Math.abs(d.y - SHIP_Y) < 14)
    if (drop) { drop.dead = true; lose(s, tell) }
    const ram = s.enemies.find((e) => e.state === 'attacking' && Math.abs(e.x - ship.x) < 16 && Math.abs(e.y - SHIP_Y) < 16)
    if (ram) { ram.dead = true; tell('ram', ram); lose(s, tell) }
    s.enemies = s.enemies.filter((e) => !e.dead)
  }

  if (!s.queue.length && !s.enemies.length && !s.beam) {
    const swept = s.bonus && s.down === s.all
    if (swept) s.score += 10000
    toStage(s, s.stage + 1)
    if (s.stage > GOAL) s.won = true
    tell('stage', swept)
  }
}
