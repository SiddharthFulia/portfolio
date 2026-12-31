// The game itself, without a picture and without React, so that
// scripts/test-centipede.mjs can play it. Lengths are cells of the field,
// COLS x ROWS; whole numbers are the middle of a cell. One step() is 1/60 s.
//
//   const s = newRun(cfg)          cfg: DIFFICULTIES.Medium, or a custom one
//   step(s, hands, tell)           hands: { left, right, up, down, fire, to }
//                                  to: [x, y] to walk to, as fast as with the keys
//   tell(what, …)                  what has just happened, for eyes and ears
//
//   s.field[y][x]   0 nothing, 1 to 4 a mushroom that takes so many shots yet,
//                   below 0 the same, poisoned
//   s.worms         each a list of parts, the head first
export const COLS = 30, ROWS = 32, ZONE = 26 // from row ZONE down it is yours
export const LIVES = 3, SPEED = 0.22, EXTRA_AT = 12000, FEW = 25, SAFE = 90
export const GOAL = 10 // so many centipedes are a win; then it goes on
export const PAYS = { head: 100, body: 10, mushroom: 1, flea: 200, scorpion: 1000, spider: [900, 600, 300] }

export const DIFFICULTIES = {
  Easy:   { centLength: 8,  moveEvery: 14, spiderDelay: 700, mushroomRespawn: 0.3 },
  Medium: { centLength: 10, moveEvery: 8,  spiderDelay: 400, mushroomRespawn: 0.5 },
  Hard:   { centLength: 14, moveEvery: 5,  spiderDelay: 200, mushroomRespawn: 0.8 },
}
export const CUSTOM_SCHEMA = {
  centLength:      { label: 'Centipede length', min: 6,   max: 18,  step: 1,  default: 10 },
  moveEvery:       { label: 'Step interval',    min: 3,   max: 16,  step: 1,  default: 8 },
  spiderDelay:     { label: 'Spider delay',     min: 100, max: 900, step: 50, default: 400 },
  mushroomRespawn: { label: 'Shroom respawn',   min: 0.0, max: 1.0, step: 0.05, default: 0.5 },
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const inside = (x, y) => x >= 0 && x < COLS && y >= 0 && y < ROWS
const near = (a, b, r, down = r) => Math.abs(a.x - b.x) < r && Math.abs(a.y - b.y) < down
// Steps for one cell. Five of them are a little slower than the beetle, which
// can always get away; only a custom game that asks for less is faster.
export const every = (s) => Math.max(Math.min(5, s.cfg.moveEvery), 3, s.cfg.moveEvery - Math.floor(s.wave / 2))
export const parts = (s) => s.worms.reduce((n, w) => n + w.length, 0)

const newWorm = (s) => {
  const n = s.cfg.centLength + Math.min(4, s.wave - 1)
  return Array.from({ length: n }, (_, i) => ({ x: n - i - 1, y: 0, dir: 1, head: i === 0, plunge: false }))
}
const start = { x: COLS / 2, y: ROWS - 2 }

export function newRun(cfg, any = Math.random) {
  const s = { cfg, any, field: Array.from({ length: ROWS }, () => Array(COLS).fill(0)), me: { ...start }, shots: [], spider: null, spiderIn: 300, flea: null, fleaIn: 900, scorpion: null, scorpionIn: 1500, score: 0, lives: LIVES, wave: 1, tick: 0, reload: 0, wait: 0, safe: 0, extra: false, over: false, won: false, fired: 0, hits: 0, shot: 0 }
  for (let i = 0; i < 60; i++) { const x = Math.floor(any() * COLS); s.field[Math.floor(any() * (ZONE - 2)) + 1][x] = 4 }
  s.worms = [newWorm(s)]
  return s
}

// One hit costs one beetle, and nothing can hurt the next one as it comes in.
function lose(s, tell, why) {
  if (s.safe > 0) return
  s.safe = SAFE
  s.lives--
  s.why = why
  tell('lose', why, { ...s.me })
  if (s.lives <= 0) { s.over = true; return }
  Object.assign(s.me, start)
  s.wait = 40
}

function walk(s, hands) {
  const { me } = s
  if (hands.to) {
    me.x += clamp(hands.to[0] - me.x, -SPEED, SPEED)
    me.y += clamp(hands.to[1] - me.y, -SPEED, SPEED)
  } else {
    if (hands.left) me.x -= SPEED
    if (hands.right) me.x += SPEED
    if (hands.up) me.y -= SPEED
    if (hands.down) me.y += SPEED
  }
  me.x = clamp(me.x, 0, COLS - 1)
  me.y = clamp(me.y, ZONE + 0.5, ROWS - 1.5)
}

/* ── What a shot does ────────────────────────────── */
const spend = (s) => { s.shots = s.shots.filter((b) => !b.dead) }
function shots(s, tell) {
  for (const b of s.shots) b.y -= 0.9
  s.shots = s.shots.filter((b) => b.y > -1)
  for (const b of s.shots) {
    const x = Math.round(b.x), y = Math.round(b.y), v = inside(x, y) ? s.field[y][x] : 0
    if (!v) continue
    s.field[y][x] = v - Math.sign(v)
    b.dead = true
    if (!s.field[y][x]) s.score += PAYS.mushroom
    tell('chip', x, y, v)
  }
  spend(s)

  for (const b of s.shots) for (let n = 0; n < s.worms.length && !b.dead; n++) {
    const worm = s.worms[n], i = worm.findIndex((p) => near(p, b, 0.5))
    if (i < 0) continue
    const p = worm[i], pays = p.head ? PAYS.head : PAYS.body, front = worm.slice(0, i), rest = worm.slice(i + 1)
    s.score += pays
    s.shot++
    s.hits++
    s.field[p.y][p.x] = 4
    if (rest.length) rest[0].head = true
    s.worms.splice(n, 1, ...[front, rest].filter((w) => w.length))
    b.dead = true
    tell('part', p, pays, front.length > 0 && rest.length > 0)
  }
  spend(s)

  const hit = (o, r, down) => o && s.shots.find((b) => near(o, b, r, down))
  let b = hit(s.spider, 0.7)
  if (b) {
    const o = s.spider, d = Math.hypot(o.x - s.me.x, o.y - s.me.y), pays = PAYS.spider[d < 2 ? 0 : d < 4 ? 1 : 2]
    s.score += pays; s.hits++; s.spider = null; b.dead = true
    tell('spider', o, pays)
  }
  b = hit(s.flea, 0.5, 0.6)
  if (b) {
    const o = s.flea
    s.hits++; b.dead = true
    if (++o.hits >= 2) { s.score += PAYS.flea; s.flea = null; tell('flea', o, PAYS.flea) } else { o.speed *= 2; tell('faster', o) }
  }
  b = hit(s.scorpion, 0.7)
  if (b) { const o = s.scorpion; s.score += PAYS.scorpion; s.hits++; s.scorpion = null; b.dead = true; tell('scorpion', o, PAYS.scorpion) }
  spend(s)
}

/* ── What crawls ─────────────────────────────────── */
function crawl(s, tell) {
  if (++s.tick < every(s)) return
  s.tick = 0
  for (const worm of s.worms) {
    const was = worm.map(({ x, y, dir }) => ({ x, y, dir })), head = worm[0]
    if (head.plunge) {
      head.y++
      if (head.y >= ROWS - 2) head.plunge = false
    } else {
      const x = head.x + head.dir, wall = x < 0 || x >= COLS, ahead = wall ? 1 : s.field[head.y][x]
      if (!ahead) head.x = x
      else if (ahead < 0) { head.plunge = true; head.y++; tell('plunge', head) } else {
        // At the bottom it turns and climbs back to the top of your zone.
        if (head.y >= ROWS - 2) head.up = true
        else if (head.y <= ZONE) head.up = false
        head.y += head.up ? -1 : 1
        head.dir *= -1
      }
      if (head.y >= ROWS - 2) head.y = ROWS - 2
    }
    for (let i = 1; i < worm.length; i++) Object.assign(worm[i], was[i - 1])
  }
  tell('tread')
}

function visitors(s, tell) {
  const { any, me } = s
  s.spiderIn--
  if (!s.spider && s.spiderIn <= 0) {
    // From the side further away: at the near one it would come in on top of the beetle.
    const left = me.x > COLS / 2 || (me.x === COLS / 2 && any() < 0.5)
    s.spider = { x: left ? 0 : COLS - 1, y: ZONE + any() * (ROWS - ZONE - 2), vx: left ? 0.09 : -0.09, vy: (any() - 0.5) * 0.09, munch: 0 }
    s.spiderIn = s.cfg.spiderDelay + any() * s.cfg.spiderDelay
    tell('spiderComes')
  }
  if (s.spider) {
    const o = s.spider
    o.x += o.vx
    o.y += o.vy
    if (o.y < ZONE) o.vy = Math.abs(o.vy)
    if (o.y > ROWS - 1.5) o.vy = -Math.abs(o.vy)
    if (o.x < -1 || o.x > COLS + 1) s.spider = null
    else {
      const x = Math.round(o.x), y = Math.round(o.y)
      if (inside(x, y) && s.field[y][x] && ++o.munch > 8) { tell('eaten', x, y, s.field[y][x]); s.field[y][x] = 0; o.munch = 0 }
      if (near(o, me, 0.7)) lose(s, tell, 'spider')
    }
  }

  s.fleaIn--
  const healthy = s.field.slice(0, ZONE).reduce((n, row) => n + row.filter((v) => v > 0).length, 0)
  if (!s.flea && s.fleaIn <= 0 && healthy < FEW) { s.flea = { x: any() * COLS, y: -1, speed: 0.12, hits: 0 }; s.fleaIn = 700; tell('fleaComes') }
  if (s.flea) {
    const o = s.flea
    o.y += o.speed
    const x = Math.round(o.x), y = Math.round(o.y)
    if (y >= 0 && y < ZONE && x >= 0 && x < COLS && any() < 0.25 && !s.field[y][x]) { s.field[y][x] = 4; tell('grows', x, y) }
    if (o.y > ROWS) s.flea = null
    else if (near(o, me, 0.7)) lose(s, tell, 'flea')
  }

  s.scorpionIn--
  if (!s.scorpion && s.scorpionIn <= 0) { s.scorpion = { x: -1, y: 4 + Math.floor(any() * (ZONE - 6)), vx: 0.12 }; s.scorpionIn = 1200; tell('scorpionComes') }
  if (s.scorpion) {
    const o = s.scorpion
    o.x += o.vx
    const x = Math.round(o.x)
    if (inside(x, o.y) && s.field[o.y][x] > 0) { s.field[o.y][x] *= -1; tell('poison', x, o.y) }
    if (o.x > COLS + 1) s.scorpion = null
  }
}

function nextWave(s, tell) {
  s.wave++
  s.worms = [newWorm(s)]
  for (let i = Math.round(s.cfg.mushroomRespawn * 20); i > 0; i--) {
    const x = Math.floor(s.any() * COLS), y = 1 + Math.floor(s.any() * (ZONE - 1))
    if (!s.field[y][x]) { s.field[y][x] = 4; tell('grows', x, y) }
  }
  s.wait = 60
  if (s.wave > GOAL) s.won = true
  tell('wave')
}

export function step(s, hands, tell) {
  if (s.wait > 0) { s.wait--; return }
  s.safe = Math.max(0, s.safe - 1)
  s.reload = Math.max(0, s.reload - 1)
  if (hands.fire && !s.reload) { s.shots.push({ x: s.me.x, y: s.me.y - 0.4 }); s.reload = 6; s.fired++; tell('shoot') }
  walk(s, hands)
  shots(s, tell)
  if (!s.extra && s.score >= EXTRA_AT) { s.extra = true; s.lives++; tell('extra') }
  crawl(s, tell)
  for (const worm of s.worms) if (worm.some((p) => near(p, s.me, 0.7))) lose(s, tell, 'centipede')
  if (!s.worms.length) nextWave(s, tell)
  visitors(s, tell)
  if (s.over) tell('over')
}
