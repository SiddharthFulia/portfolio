// Pac-Man, the rules: one eater, four chasers, a maze of 28 x 31 tiles. No
// picture and no React in here.
//
//   const s = newRun(cfg, rand)
//   step(s, tell)        one step of 1/60 s; the board counts them
//   s.pac.next = 'up'    where it turns as soon as it can
//   nextLevel(s)         a full maze again, one level on
//   tell('dot') · tell('power') · tell('fruit') · tell('caught', chaser, points) · tell('life')
//   tell('lost', chaser) · tell('again') · tell('end') · tell('clear') · tell('go')
//
// A place is counted in tiles, the middle of a tile is a whole number.
export const GOAL = 2 // so many clean rooms are the win; it goes on after that
export const COLS = 28, ROWS = 31
export const STEP = 1 / 60

// Whether each of them can be won is played out in scripts/test-pacman.mjs.
export const DIFFICULTIES = {
  Easy:   { ghostSpeed: 5.0, powerDuration: 12, houseRelease: 60, wander: 30, lives: 4 },
  Medium: { ghostSpeed: 5.6, powerDuration: 9,  houseRelease: 40, wander: 25, lives: 4 },
  Hard:   { ghostSpeed: 6.2, powerDuration: 7,  houseRelease: 20, wander: 15 },
}
export const CUSTOM_SCHEMA = {
  ghostSpeed:    { label: 'Speed of the cleaners',     min: 3.5, max: 9.0, step: 0.1, default: 6.5 },
  powerDuration: { label: 'How long a battery lasts (s)', min: 2, max: 20, step: 1,   default: 8 },
  houseRelease:  { label: 'Crumbs until the next one leaves', min: 0, max: 100, step: 5, default: 30 },
  wander:        { label: 'Wrong turns of the cleaners (%)', min: 0, max: 60, step: 5, default: 0 },
}

// # wall, . crumb, o battery, - the door of the house
export const MAZE = [
  '############################',
  '#............##............#',
  '#.####.#####.##.#####.####.#',
  '#o####.#####.##.#####.####o#',
  '#.####.#####.##.#####.####.#',
  '#..........................#',
  '#.####.##.########.##.####.#',
  '#.####.##.########.##.####.#',
  '#......##....##....##......#',
  '######.##### ## #####.######',
  '     #.##### ## #####.#     ',
  '     #.##          ##.#     ',
  '     #.## ###--### ##.#     ',
  '######.## #      # ##.######',
  '      .   #      #   .      ',
  '######.## #      # ##.######',
  '     #.## ######## ##.#     ',
  '     #.##          ##.#     ',
  '     #.## ######## ##.#     ',
  '######.## ######## ##.######',
  '#............##............#',
  '#.####.#####.##.#####.####.#',
  '#.####.#####.##.#####.####.#',
  '#o..##................##..o#',
  '###.##.##.########.##.##.###',
  '###.##.##.########.##.##.###',
  '#......##....##....##......#',
  '#.##########.##.##########.#',
  '#.##########.##.##########.#',
  '#..........................#',
  '############################',
]
export const DIRS = { up: [0, -1], left: [-1, 0], down: [0, 1], right: [1, 0] }
const BACK = { up: 'down', down: 'up', left: 'right', right: 'left' }
const TRY = ['up', 'left', 'down', 'right'], CHANCE = ['up', 'down', 'left', 'right']
export const DOOR = { x: 13.5, y: 11 } // the corridor above the door
export const TREAT = { x: 13.5, y: 17 }

// rusher goes straight for the eater, cutter for the place 4 tiles ahead of it,
// pincer mirrors the rusher at a point 2 tiles ahead, and shy turns away to its
// corner as soon as it is within 8 tiles.
export const CHASERS = [
  { name: 'rusher', x: 13.5, y: 11, corner: { x: 25, y: 0 }, waits: 0 },
  { name: 'cutter', x: 13.5, y: 14, corner: { x: 2, y: 0 }, waits: 0 },
  { name: 'pincer', x: 11.5, y: 14, corner: { x: 27, y: 30 }, waits: 1 },
  { name: 'shy',    x: 15.5, y: 14, corner: { x: 0, y: 30 }, waits: 2 },
]
export const MOST = 5              // lives, however well it goes
const READY = 90, READY_AGAIN = 60 // steps
export const GONE = 1.4            // seconds from being caught to the next try

const wallAt = (s, x, y) => y < 0 || y >= ROWS || (x >= 0 && x < COLS && s.grid[y][x] === '#')
const doorAt = (s, x, y) => s.grid[y]?.[x] === '-'
const shutFor = (s, x, y) => wallAt(s, x, y) || doorAt(s, x, y) // the eater does not fit through the door

function placeAll(s) {
  s.pac = { x: 13.5, y: 23, dir: 'left', next: 'left', alive: true, gone: 0 }
  s.chasers = CHASERS.map(({ name, x, y, waits }) => ({ name, x, y, dir: name === 'rusher' ? 'left' : 'up', mode: 'normal', home: name !== 'rusher', leaves: waits * s.cfg.houseRelease, tile: null }))
  s.mode = 'chase'
  s.clock = 0
  s.eaten = 0
}
function fill(s) {
  s.grid = MAZE.map((row) => [...row])
  s.total = s.left = s.grid.flat().filter((c) => c === '.' || c === 'o').length
  s.power = 0
  s.treat = null
  s.treatAt = 0
  placeAll(s)
  s.ready = READY
}
export function newRun(cfg, rand = Math.random) {
  const s = { cfg, rand, score: 0, level: 1, lives: cfg.lives || 3, chain: 1, extra: false, clear: false, over: false, caught: 0, longest: 0 }
  fill(s)
  return s
}
export function nextLevel(s) {
  s.level++
  s.lives = Math.min(MOST, s.lives + 1) // a clean room brings one back
  s.clear = false
  fill(s)
}

// Whether the eater could go that way from the tile it is on.
export const canGo = (s, way) => !shutFor(s, Math.round(s.pac.x) + DIRS[way][0], Math.round(s.pac.y) + DIRS[way][1])

const turnBack = (g) => { g.dir = BACK[g.dir]; g.tile = null }
const leaveHouse = (g) => { g.home = false; g.mode = 'normal'; g.x = DOOR.x; g.y = DOOR.y; g.dir = 'left'; g.tile = null }

function aim(s, g) {
  if (g.mode === 'eyes') return DOOR
  const { pac } = s, [dx, dy] = DIRS[pac.dir], corner = CHASERS.find((c) => c.name === g.name).corner
  if (s.mode === 'scatter') return corner
  if (g.name === 'cutter') return { x: pac.x + dx * 4, y: pac.y + dy * 4 }
  if (g.name === 'pincer') { const r = s.chasers[0]; return { x: 2 * (pac.x + dx * 2) - r.x, y: 2 * (pac.y + dy * 2) - r.y } }
  if (g.name === 'shy' && !(Math.hypot(g.x - pac.x, g.y - pac.y) > 8)) return corner
  return pac
}
// One choice for each tile it comes to, and never back the way it came.
function choose(s, g) {
  const open = (k) => { const x = g.x + DIRS[k][0], y = g.y + DIRS[k][1]; return k !== BACK[g.dir] && !wallAt(s, x, y) && (g.mode === 'eyes' || !doorAt(s, x, y)) }
  if (g.mode === 'frightened') {
    const ways = CHANCE.filter(open)
    if (ways.length) g.dir = ways[Math.floor(s.rand() * ways.length)]
    return
  }
  if (g.mode === 'normal' && s.cfg.wander && s.rand() * 100 < s.cfg.wander) { // a wrong turn
    const ways = CHANCE.filter(open)
    if (ways.length) g.dir = ways[Math.floor(s.rand() * ways.length)]
    return
  }
  const to = aim(s, g)
  let near = Infinity, way = g.dir
  for (const k of TRY.filter(open)) {
    const far = (g.x + DIRS[k][0] - to.x) ** 2 + (g.y + DIRS[k][1] - to.y) ** 2
    if (far < near) { near = far; way = k }
  }
  g.dir = way
}
const through = (o) => { if (o.x < -0.5) o.x = COLS - 0.5; if (o.x > COLS - 0.5) o.x = -0.5 } // the tunnel

export function step(s, tell) {
  if (s.over || s.clear) return
  if (s.ready > 0) { if (--s.ready === 0) tell('go'); return }
  s.clock += STEP
  if (s.mode === 'frightened') {
    s.power -= STEP
    if (s.power <= 0) {
      s.mode = 'chase'
      s.chain = 1
      for (const g of s.chasers) if (g.mode === 'frightened') g.mode = 'normal'
    }
  } else {
    // To the corners for 7 s, after the eater for 20, the corners once more for 7.
    const mode = s.clock < 7 ? 'scatter' : s.clock < 27 ? 'chase' : s.clock < 34 ? 'scatter' : 'chase'
    if (s.mode !== mode) { s.mode = mode; for (const g of s.chasers) if (g.mode === 'normal') turnBack(g) }
  }
  const { pac } = s
  if (!pac.alive) {
    pac.gone += STEP
    if (pac.gone <= GONE) return
    if (--s.lives <= 0) { s.over = true; tell('end'); return }
    placeAll(s)
    s.ready = READY_AGAIN
    tell('again')
    return
  }
  run(s, pac)
  eat(s, pac, tell)
  if (s.treat) {
    if ((s.treat.left -= STEP) <= 0) s.treat = null
    else if (Math.hypot(pac.x - TREAT.x, pac.y - TREAT.y) < 0.7) { s.score += s.treat.value; tell('fruit', s.treat.value); s.treat = null }
  }
  if (!s.extra && s.score >= 10000) { s.extra = true; s.lives = Math.min(MOST, s.lives + 1); tell('life') }
  for (const g of s.chasers) chase(s, g, tell)
  if (!s.left) { s.clear = true; tell('clear') }
}

function run(s, pac) {
  const pace = (8 + s.level * 0.15) * STEP, cx = Math.round(pac.x), cy = Math.round(pac.y)
  if (pac.next !== pac.dir && Math.abs(pac.x - cx) < 0.15 && Math.abs(pac.y - cy) < 0.15) {
    const [dx, dy] = DIRS[pac.next]
    if (!shutFor(s, cx + dx, cy + dy)) { pac.dir = pac.next; pac.x = cx; pac.y = cy }
  }
  const [dx, dy] = DIRS[pac.dir], x = pac.x + dx * pace, y = pac.y + dy * pace
  pac.stands = shutFor(s, Math.round(x + dx * 0.4), Math.round(y + dy * 0.4))
  if (pac.stands) { pac.x = Math.round(pac.x); pac.y = Math.round(pac.y) } else { pac.x = x; pac.y = y }
  through(pac)
}
function eat(s, pac, tell) {
  const x = Math.round(pac.x), y = Math.round(pac.y), what = x >= 0 && x < COLS && s.grid[y]?.[x]
  if (what === '.') { s.grid[y][x] = ' '; s.left--; s.score += 10; s.eaten++; tell('dot', x, y) }
  if (what === 'o') {
    s.grid[y][x] = ' '
    s.left--
    s.score += 50
    s.mode = 'frightened'
    s.power = s.full = Math.max(2, s.cfg.powerDuration - (s.level - 1) * 0.5)
    s.chain = 1
    for (const g of s.chasers) if (g.mode === 'normal') { g.mode = 'frightened'; turnBack(g) }
    tell('power', x, y)
  }
  const n = s.total - s.left // something sweet after 70 and after 170, once each
  if ((n === 70 || n === 170) && !s.treat && s.treatAt !== n) { s.treatAt = n; s.treat = { value: Math.min(500, 100 * s.level), left: 10 } }
}
function chase(s, g, tell) {
  if (g.home) { if (s.eaten < g.leaves) return; leaveHouse(g) }
  const pace = (g.mode === 'frightened' ? Math.max(3, s.cfg.ghostSpeed * 0.65) : g.mode === 'eyes' ? 12 : s.cfg.ghostSpeed + s.level * 0.12) * STEP
  g.x += DIRS[g.dir][0] * pace
  g.y += DIRS[g.dir][1] * pace
  through(g)
  const x = Math.round(g.x), y = Math.round(g.y), tile = `${x},${y}`
  if (Math.abs(g.x - x) < 0.12 && Math.abs(g.y - y) < 0.12 && tile !== g.tile) {
    g.tile = tile; g.x = x; g.y = y
    choose(s, g)
    if (g.mode === 'eyes' && Math.hypot(g.x - DOOR.x, g.y - DOOR.y) < 0.6) leaveHouse(g)
  }
  if (Math.hypot(g.x - s.pac.x, g.y - s.pac.y) >= 0.7) return
  if (g.mode === 'frightened') {
    const points = 200 * s.chain
    s.score += points
    s.chain = Math.min(8, s.chain * 2)
    s.caught++
    s.longest = Math.max(s.longest, Math.round(Math.log2(points / 100)))
    g.mode = 'eyes'
    tell('caught', g, points)
  } else if (g.mode === 'normal' && s.pac.alive) { s.pac.alive = false; s.pac.gone = 0; tell('lost', g) }
}
