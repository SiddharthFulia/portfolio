// What the materials of Powder do to each other, one step at a time. No picture.
//   const box = newBox(160, 100)     box.grid holds a material for every grain
//   step(box, 1)                     gravity 1; box.did counts what could be heard

export const EMPTY = 0, SAND = 1, WATER = 2, FIRE = 3, STEAM = 4, PLANT = 5, SALT = 6, WALL = 7, POWDER = 8, OIL = 9, WOOD = 10
export const MATERIALS = [
  { id: SAND,   name: 'Sand',   base: [236, 201, 128] },
  { id: WATER,  name: 'Water',  base: [72, 160, 220] },
  { id: FIRE,   name: 'Fire',   base: [255, 128, 48] },
  { id: STEAM,  name: 'Steam',  base: [214, 222, 230] },
  { id: PLANT,  name: 'Plant',  base: [92, 178, 78] },
  { id: SALT,   name: 'Salt',   base: [238, 240, 246] },
  { id: WALL,   name: 'Wall',   base: [134, 128, 122] },
  { id: POWDER, name: 'Powder', base: [70, 66, 74] },
  { id: OIL,    name: 'Oil',    base: [150, 96, 24] },
  { id: WOOD,   name: 'Wood',   base: [156, 100, 56] },
]
// Small first tasks. box.did counts what they need, `many` of it is enough; `from`
// is the number of materials it takes.
export const TASKS = [
  { id: 'douse', text: 'put out a fire with water.', counts: 'hiss', many: 15, from: 3 },
  { id: 'rain', text: 'make steam and wait until it rains.', counts: 'rain', many: 25, from: 3 },
  { id: 'slick', text: 'burn oil that floats on water.', counts: 'slick', many: 30, from: 9 },
]
// What sinks in what: the heavier one goes down.
const WEIGHT = { [SAND]: 3, [SALT]: 3, [POWDER]: 2, [WATER]: 2, [OIL]: 1 }
const BURNS = 40    // steps a flame lives
const EMBER = 150   // steps a piece of wood glows until it is gone

export const newBox = (cols, rows) => ({ cols, rows, grid: new Uint8Array(cols * rows), age: new Uint8Array(cols * rows), tick: 0, did: { fire: 0, water: 0, grains: 0, hiss: 0, rain: 0, slick: 0 }, moved: new Uint8Array(cols * rows) })
export function empty(box) {
  box.grid.fill(EMPTY)
  box.age.fill(0)
  box.tick = 0
  for (let x = 0; x < box.cols; x++) box.grid[(box.rows - 1) * box.cols + x] = WALL
}

// What a visitor finds: sand that runs out of a funnel, a pond with plants, a jetty.
export function startScene(box) {
  const { cols, rows, grid } = box
  empty(box)
  const put = (x0, y0, x1, y1, m) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) grid[y * cols + x] = m }
  const [left, right, high, water, plants, x0, x1, y0, deep] = cols > rows
    ? [10, 74, 60, 74, [[24, 10], [27, 17], [31, 7], [54, 13], [58, 20], [61, 9]], 92, 152, 14, 26]
    : [4, 58, 118, 131, [[14, 10], [17, 17], [21, 7], [40, 13], [44, 20], [47, 9]], 50, 98, 42, 20]
  put(left, high, left + 2, rows - 1, WALL)
  put(right - 2, high, right, rows - 1, WALL)
  put(left + 3, water, right - 3, rows - 2, WATER)
  for (const [x, h] of plants) put(x, rows - 1 - h, x + 1, rows - 2, PLANT)
  put(right - 22, water - 7, right - 3, water - 5, WOOD)
  for (const x of [right - 21, right - 11]) put(x, water - 4, x + 1, rows - 2, WOOD)
  for (let i = 0; i < deep; i++) {
    put(x0 + i, y0 + i, x0 + 2 + i, y0 + 1 + i, WALL)
    put(x1 - 2 - i, y0 + i, x1 - i, y0 + 1 + i, WALL)
    if (i > 3) put(x0 + 3 + i, y0 + i, x1 - 3 - i, y0 + i, SAND)
  }
}

export function brush(box, cx, cy, r, mat) {
  const { cols, rows, grid, age } = box
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = cx + dx, y = cy + dy
    if (dx * dx + dy * dy > r * r || x < 0 || y < 0 || x >= cols || y >= rows) continue
    const i = y * cols + x
    if (mat === EMPTY || grid[i] === EMPTY || mat === WALL || Math.random() < 0.8) { grid[i] = mat; age[i] = 0 }
  }
}

// From the bottom up, and in every row now from the left, now from the right, so
// nothing drifts to one side. `moved` keeps a grain from going twice in one step.
export function step(box, gravity) {
  const { cols: COLS, rows: ROWS, grid: g, age, moved, did } = box, tick = ++box.tick
  moved.fill(0)
  did.fire = did.water = did.grains = did.hiss = did.rain = did.slick = 0
  // Below 1 grains hang back at random, above 1 some drop two places at a time.
  const fall = (i, y) => {
    if (y >= ROWS - 1 || g[i + COLS] !== EMPTY) return -1
    return y < ROWS - 2 && Math.random() < gravity - 1 && g[i + 2 * COLS] === EMPTY ? i + 2 * COLS : i + COLS
  }
  const go = (from, to, m, left = EMPTY) => { g[to] = m; g[from] = left; moved[to] = 1 }
  const light = (i) => { g[i] = FIRE; age[i] = 0; moved[i] = 1 }
  const onWater = (i) => { while (g[i] === OIL) i += COLS; return g[i] === WATER }

  for (let y = ROWS - 1; y >= 0; y--) {
    const ltr = (y + tick) & 1, end = ltr ? COLS : -1, by = ltr ? 1 : -1
    for (let x = ltr ? 0 : COLS - 1; x !== end; x += by) {
      const i = y * COLS + x, m = g[i]
      if (m === EMPTY || moved[i] || m === WALL) continue

      if (m === PLANT) { // grows into an empty place when it has water beside it
        if ((tick & 15) === 0 && Math.random() < 0.35) {
          let wet = false, room = -1
          for (let k = 0; k < 4; k++) {
            const nx = x + (k === 0 ? -1 : k === 1 ? 1 : 0), ny = y + (k === 2 ? -1 : k === 3 ? 1 : 0)
            if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue
            const n = ny * COLS + nx
            if (g[n] === WATER) wet = true
            else if (g[n] === EMPTY && room < 0) room = n
          }
          if (wet && room >= 0) { g[room] = PLANT; moved[room] = 1; age[room] = 0 }
        }
        continue
      }

      if (m === WOOD) { // once alight it glows for long, throws flames and passes it on
        if (!age[i]) continue
        did.fire++
        age[i]++
        if (age[i] > EMBER) { g[i] = EMPTY; age[i] = 0; continue }
        for (let k = 0; k < 4; k++) {
          const nx = x + (k === 0 ? -1 : k === 1 ? 1 : 0), ny = y + (k === 2 ? -1 : k === 3 ? 1 : 0)
          if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue
          const n = ny * COLS + nx
          if (g[n] === WATER) { g[n] = STEAM; age[n] = 0; moved[n] = 1; age[i] = 0; did.hiss++; break }
          if (g[n] === EMPTY && ny <= y && Math.random() < 0.07) light(n)
          else if (g[n] === WOOD && !age[n] && Math.random() < 0.035) age[n] = 1
        }
        continue
      }

      if (m === FIRE) {
        did.fire++
        age[i]++
        if (age[i] > BURNS) { g[i] = EMPTY; continue }
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy
          if ((dx === 0 && dy === 0) || nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue
          const n = ny * COLS + nx, nm = g[n]
          if (nm === PLANT && Math.random() < 0.28) light(n)
          else if (nm === POWDER && Math.random() < 0.35) light(n)
          else if (nm === WATER && Math.random() < 0.55) { g[n] = STEAM; age[n] = 0; moved[n] = 1; g[i] = EMPTY; did.hiss++ }
          else if (nm === OIL && Math.random() < 0.1) { if (onWater(n)) did.slick++; light(n) }
          else if (nm === WOOD && !age[n] && Math.random() < 0.05) age[n] = 1
        }
        if (g[i] !== FIRE) continue
        if (y > 0 && Math.random() < 0.85) {
          const nx = x + (Math.random() < 0.4 ? (Math.random() < 0.5 ? -1 : 1) : 0)
          if (nx >= 0 && nx < COLS) {
            const up = (y - 1) * COLS + nx
            if (g[up] === EMPTY) { age[up] = age[i]; go(i, up, FIRE); continue }
          }
        }
        moved[i] = 1
        continue
      }

      if (m === STEAM) { // rises, and turns to drops again after a while
        age[i]++
        if (age[i] > 200 && Math.random() < 0.02) { g[i] = WATER; age[i] = 0; did.rain++; continue }
        if (y > 0) for (const nx of [x, Math.max(0, x - 1), Math.min(COLS - 1, x + 1)]) {
          const c = (y - 1) * COLS + nx
          if (g[c] === EMPTY) { age[c] = age[i]; go(i, c, STEAM); break }
        }
        continue
      }

      if (m === WATER || m === OIL) { // falls, and spreads to the sides
        if (Math.random() > gravity) continue
        if (y < ROWS - 1) {
          const land = fall(i, y)
          if (land >= 0) { go(i, land, m); did.water++; continue }
          const below = g[i + COLS]
          if (m === WATER && below === SALT && Math.random() < 0.05) { go(i, i + COLS, WATER); continue }
          if (m === WATER && below === OIL) { go(i, i + COLS, WATER, OIL); moved[i] = 1; continue }
          const first = Math.random() < 0.5 ? -1 : 1
          for (const d of [first, -first]) {
            const nx = x + d
            if (nx < 0 || nx >= COLS) continue
            const n = g[i + COLS + d]
            if (n === EMPTY) { go(i, i + COLS + d, m); did.water++; break }
            if (m === WATER && n === OIL) { go(i, i + COLS + d, WATER, OIL); moved[i] = 1; break }
          }
          if (g[i] !== m) continue
        }
        const first = Math.random() < 0.5 ? -1 : 1
        for (const d of [first, -first]) {
          const nx = x + d
          if (nx >= 0 && nx < COLS && g[i + d] === EMPTY) { go(i, i + d, m); break }
        }
        continue
      }

      // Sand, salt and powder fall straight or slide off to a side.
      if (y < ROWS - 1 && Math.random() < (m === POWDER ? 0.75 : 1) * Math.min(1, gravity)) {
        const sinks = (n) => (n === WATER || n === OIL) && WEIGHT[m] > WEIGHT[n], land = fall(i, y)
        if (land >= 0) { go(i, land, m); did.grains++; continue }
        const below = g[i + COLS]
        if (sinks(below)) { go(i, i + COLS, m, below); continue }
        const first = Math.random() < 0.5 ? -1 : 1
        for (const d of [first, -first]) {
          const nx = x + d
          if (nx < 0 || nx >= COLS) continue
          const n = g[i + COLS + d]
          if (n === EMPTY) { go(i, i + COLS + d, m); did.grains++; break }
          if (sinks(n)) { go(i, i + COLS + d, m, n); break }
        }
      }
    }
  }
}
