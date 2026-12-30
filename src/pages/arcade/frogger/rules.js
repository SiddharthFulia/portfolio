// Frogger, the rules: hop by hop over a road and a river into one of five
// homes. No picture and no React in here.
//
//   const s = newRun(cfg, rand)
//   step(s, dt, tell)            dt in frames of 1/60 s, at most 3; drift(s, dt) moves only road and river
//   hop(s, 'up', tell)           false while it is in the air, down, or at the edge
//   tell('hop', dir) · tell('new', row) · tell('lost', 'hit' | 'water' | 'wall' | 'time', item)
//   tell('home', i, points) · tell('level') · tell('next')   the next frog · tell('end')
//
// The world is 16 x 16 cells of 40. Rows from the top: 1 the homes, 2 to 6 the
// river, 7 grass, 8 to 12 the road, 13 to 15 the bank where it starts.
export const CELL = 40, COLS = 16, ROWS = 16
export const W = COLS * CELL, H = ROWS * CELL
export const HOMES = [1, 4, 7, 10, 13]
export const HOP = 8, DOWN = 60 // frames of one hop, and until the next frog comes
export const WAY = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }

// Whether each of them can be won is played out in scripts/test-frogger.mjs.
export const DIFFICULTIES = {
  Easy:   { carSpeed: 0.7, carDensity: 0.7, riverSpeed: 0.8, timer: 90, lives: 5 },
  Medium: { carSpeed: 1.0, carDensity: 1.0, riverSpeed: 1.0, timer: 60 },
  Hard:   { carSpeed: 1.4, carDensity: 1.1, riverSpeed: 1.3, timer: 40 },
}
export const CUSTOM_SCHEMA = {
  carSpeed:   { label: 'Speed of the road',  min: 0.4, max: 2.5, step: 0.1, default: 1.0 },
  carDensity: { label: 'Cars on the road',   min: 0.4, max: 2.0, step: 0.1, default: 1.0 },
  riverSpeed: { label: 'Speed of the river', min: 0.4, max: 2.0, step: 0.1, default: 1.0 },
  timer:      { label: 'Time per frog (s)',  min: 20,  max: 120, step: 5,   default: 60 },
}

// row, what goes along it, its way, speed, cells from one to the next, cells long
const LANES = [
  [8, 'truck', 1, 0.8, 5.5, 2], [9, 'car', -1, 1.4, 4, 1], [10, 'car', 1, 1.9, 4.5, 1], [11, 'truck', -1, 1.0, 6, 2], [12, 'car', 1, 2.2, 3.5, 1],
  [2, 'log', -1, 1.0, 5, 3], [3, 'carp', 1, 0.9, 3.4, 1], [4, 'log', 1, 1.4, 5.5, 4], [5, 'carp', -1, 1.0, 3, 1], [6, 'log', -1, 1.2, 4.5, 3],
]
export const isRoad = (row) => row >= 8 && row <= 12
export const isRiver = (row) => row >= 2 && row <= 6

// Carps swim in threes, one behind the other, and dive one after the other.
export const depth = (item, i) => Math.sin(item.phase - i * 0.5)
export const UNDER = -0.7

function makeLanes(s) {
  const faster = 1 + (s.level - 1) * 0.12
  s.lanes = LANES.map(([row, kind, dir, speed, apart, w]) => {
    const gap = (isRoad(row) ? apart / s.cfg.carDensity : apart) * CELL, count = Math.ceil(W / gap) + 2, shift = s.rand() * gap
    return {
      row, kind, dir, gap, speed: speed * (isRoad(row) ? s.cfg.carSpeed : s.cfg.riverSpeed) * faster,
      items: Array.from({ length: count }, (_, i) => ({ n: i, x: dir > 0 ? W - shift - i * gap : shift + i * gap, w: w * CELL, phase: s.rand() * Math.PI * 2 })),
    }
  })
}
function nextFrog(s) {
  s.x = COLS / 2 * CELL
  s.y = (ROWS - 2) * CELL + CELL / 2
  s.dir = 'up'
  s.air = 0
  s.rides = null
  s.furthest = ROWS - 2
  s.timer = s.cfg.timer
}
export function newRun(cfg, rand = Math.random) {
  const s = { cfg, rand, score: 0, level: 1, lives: cfg.lives || 3, homes: HOMES.map(() => false), down: 0, why: null, over: false, time: 0, saved: 0 }
  makeLanes(s)
  nextFrog(s)
  return s
}

export function hop(s, dir, tell) {
  if (s.over || s.air > 0 || s.down > 0) return false
  const [dx, dy] = WAY[dir], x = s.x + dx * CELL, y = s.y + dy * CELL
  if (x < CELL / 2 || x > W - CELL / 2 || y < CELL / 2 || y > H - CELL / 2) return false
  s.x = x; s.y = y; s.dir = dir
  s.air = HOP
  s.rides = null
  tell('hop', dir)
  // Only new ground pays, so hopping back and forth earns nothing.
  const row = Math.floor(y / CELL)
  if (row < s.furthest) { s.furthest = row; s.score += 10; tell('new', row) }
  return true
}

function lose(s, why, tell, item) {
  if (s.down > 0) return
  s.down = DOWN
  s.why = why
  tell('lost', why, item)
}

// Road and river go on by themselves, also when nobody plays.
export function drift(s, dt) {
  for (const lane of s.lanes) {
    const round = lane.items.length * lane.gap
    for (const it of lane.items) {
      it.x += lane.dir * lane.speed * dt
      it.phase += 0.06 * dt
      if (lane.dir > 0 && it.x > W + it.w) it.x -= round
      // Of three carps the last one too has to be out of the picture first.
      if (lane.dir < 0 && it.x + (lane.kind === 'carp' ? 3 * CELL : it.w) < 0) it.x += round
    }
  }
}

export function step(s, dt, tell) {
  if (s.over) return
  s.time += dt
  drift(s, dt)
  if (s.air > 0) s.air -= dt
  if (s.down > 0 && (s.down -= dt) <= 0) {
    s.lives--
    if (s.lives <= 0) { s.over = true; tell('end'); return }
    nextFrog(s)
    tell('next')
  }
  if (s.down <= 0) meet(s, dt, tell)
  s.timer -= dt / 60
  if (s.timer <= 0) lose(s, 'time', tell)
}

function meet(s, dt, tell) {
  const row = Math.floor(s.y / CELL), lane = s.lanes.find((l) => l.row === row)
  s.rides = null
  if (lane) for (const it of lane.items) {
    if (lane.kind === 'carp') {
      for (let i = 0; i < 3; i++) if (depth(it, i) >= UNDER && s.air <= 0 && Math.abs(s.x - it.x - i * CELL - CELL / 2) < CELL / 2) s.rides = { item: it, i }
    } else if (s.x > it.x && s.x < it.x + it.w) {
      if (lane.kind === 'log') s.rides = { item: it, i: 0 }
      else { lose(s, 'hit', tell, it); break }
    }
  }
  if (isRiver(row) && !s.rides && s.air <= 0) lose(s, 'water', tell)
  if (s.rides) {
    s.x += lane.dir * lane.speed * dt
    if (s.x < CELL / 2 || s.x > W - CELL / 2) lose(s, 'water', tell)
  }
  if (row !== 1) return
  const i = HOMES.findIndex((c, i) => !s.homes[i] && Math.abs(s.x - c * CELL - CELL / 2) < CELL / 2 - 4)
  if (i < 0) { lose(s, 'wall', tell); return }
  const points = 100 + Math.floor(s.timer) * 10
  s.homes[i] = true
  s.saved++
  s.score += points
  tell('home', i, points)
  if (s.homes.every(Boolean)) {
    s.score += 1000
    s.level++
    s.homes = HOMES.map(() => false)
    makeLanes(s)
    tell('level')
  }
  nextFrog(s)
}
