// How the snakes learn, without a picture. Each has a small net that sees eight ways
// and answers with one of four moves; the best of a generation are the parents of the next.
//
//   newWorld(cfg)            { pop, gen, history, averages, best: { genome, score, gen } }
//   round(w, cfg)            everybody alive takes one step → false when nobody is left
//   nextGeneration(w, cfg)   → { score, average, record }
//   newSnake(genome, foods)  stepSnake(s, vision)   look(s, vision)   think(genome, seen)
export const BOARD = 15, STARVE = 220                  // steps without an apple
export const INPUT = 24, HIDDEN = 12, OUTPUT = 4       // 8 ways x (wall, apple, own body)
const B1 = INPUT * HIDDEN, W2 = B1 + HIDDEN, B2 = W2 + HIDDEN * OUTPUT
export const GENOME = B2 + OUTPUT
export const WAYS = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]]
export const MOVES = [[0, -1], [1, 0], [0, 1], [-1, 0]] // up, right, down, left

const { floor, random } = Math
const newGenome = () => { const g = new Float32Array(GENOME); for (let i = 0; i < GENOME; i++) g[i] = (random() * 2 - 1) * 0.7; return g }
const cross = (a, b) => { const c = new Float32Array(GENOME), cut = floor(random() * GENOME); for (let i = 0; i < GENOME; i++) c[i] = i < cut ? a[i] : b[i]; return c }
const mutate = (g, rate) => { for (let i = 0; i < GENOME; i++) if (random() < rate) g[i] = Math.max(-1.5, Math.min(1.5, g[i] + (random() * 2 - 1) * 0.35)); return g }

// A free cell for a new apple, or null when the snake fills the board.
function freeCell(s) {
  for (let tries = 0; tries < 100; tries++) {
    const x = floor(random() * BOARD), y = floor(random() * BOARD)
    if (!s.body.some((q) => q[0] === x && q[1] === y) && !s.foods.some((q) => q && q[0] === x && q[1] === y)) return [x, y]
  }
  return null
}
export function newSnake(genome, foods) {
  const m = floor(BOARD / 2), s = { genome, body: [[m, m], [m - 1, m], [m - 2, m]], dir: 1, foods: [], alive: true, steps: 0, hungry: 0, score: 0, fitness: 0, end: null }
  for (let i = 0; i < foods; i++) s.foods.push(freeCell(s))
  return s
}

const seen = new Float32Array(INPUT), grid = new Uint8Array(BOARD * BOARD)
export function look(s, vision) {
  grid.fill(0)
  for (let i = 1; i < s.body.length; i++) grid[s.body[i][1] * BOARD + s.body[i][0]] = 2
  for (const f of s.foods) if (f) grid[f[1] * BOARD + f[0]] |= 1
  for (let d = 0; d < 8; d++) {
    const [dx, dy] = WAYS[d]
    let [x, y] = s.body[0], far = 1, all = 0
    for (; far <= vision; far++) { x += dx; y += dy; if (x < 0 || y < 0 || x >= BOARD || y >= BOARD) break; all |= grid[y * BOARD + x] }
    seen[d * 3] = 1 / far; seen[d * 3 + 1] = all & 1; seen[d * 3 + 2] = all >> 1
  }
  return seen
}
// The net: what the hidden cells make of it, and the move with the highest answer.
export const mind = { hidden: new Float32Array(HIDDEN), out: new Float32Array(OUTPUT) }
export function think(g, input) {
  const { hidden, out } = mind
  for (let h = 0; h < HIDDEN; h++) { let sum = g[B1 + h]; for (let i = 0; i < INPUT; i++) sum += input[i] * g[i * HIDDEN + h]; hidden[h] = Math.tanh(sum) }
  let best = 0
  for (let o = 0; o < OUTPUT; o++) { let sum = g[B2 + o]; for (let h = 0; h < HIDDEN; h++) sum += hidden[h] * g[W2 + h * OUTPUT + o]; out[o] = sum; if (sum > out[best]) best = o }
  return best
}
export const pull = (g, i, h) => g[i * HIDDEN + h]          // from an input to a hidden cell
export const push = (g, h, o) => g[W2 + h * OUTPUT + o]     // from there to a move

// → 'ate' when there was an apple. `end` says why it is over: wall, self, hunger, full.
export function stepSnake(s, vision) {
  const move = think(s.genome, look(s, vision))
  if (move !== (s.dir + 2) % 4) s.dir = move // it cannot turn on the spot
  const x = s.body[0][0] + MOVES[s.dir][0], y = s.body[0][1] + MOVES[s.dir][1]
  if (x < 0 || y < 0 || x >= BOARD || y >= BOARD) { s.alive = false; s.end = 'wall'; return null }
  if (s.body.some((q) => q[0] === x && q[1] === y)) { s.alive = false; s.end = 'self'; return null }
  s.body.unshift([x, y])
  const i = s.foods.findIndex((f) => f && f[0] === x && f[1] === y)
  if (i >= 0) {
    s.score++; s.hungry = 0
    const cell = freeCell(s)
    if (!cell) { s.alive = false; s.end = 'full'; return 'ate' }
    s.foods[i] = cell
  } else s.body.pop()
  s.steps++
  if (++s.hungry > STARVE) { s.alive = false; s.end = 'hunger' }
  return i >= 0 ? 'ate' : null
}

export function newWorld({ popSize, foodCount }) {
  const pop = []
  for (let i = 0; i < popSize; i++) pop.push(newSnake(newGenome(), foodCount))
  return { pop, gen: 1, history: [], averages: [], best: { genome: pop[0].genome, score: 0, gen: 1 } }
}
export function round(w, { visionDist }) {
  let any = false
  for (const s of w.pop) if (s.alive) { stepSnake(s, visionDist); any = true }
  return any
}
export function nextGeneration(w, { foodCount, mutationRate }) {
  for (const s of w.pop) s.fitness = 2 ** s.score + s.steps * 0.02 - s.hungry * 0.005
  w.pop.sort((a, b) => b.fitness - a.fitness)
  const [first] = w.pop, average = w.pop.reduce((n, s) => n + s.score, 0) / w.pop.length, record = first.score > w.best.score
  if (record) w.best = { genome: first.genome.slice(), score: first.score, gen: w.gen }
  w.history.push(first.score); w.averages.push(average)
  if (w.history.length > 40) { w.history.shift(); w.averages.shift() }
  // The first six are the parents, and the first two go on as they are.
  const parents = w.pop.slice(0, 6).map((s) => s.genome), next = w.pop.slice(0, 2).map((s) => newSnake(s.genome.slice(), foodCount)), one = () => parents[floor(random() * parents.length)]
  w.leader = first.genome
  while (next.length < w.pop.length) { const a = one(), b = one(); next.push(newSnake(mutate(cross(a, b), mutationRate), foodCount)) }
  w.pop = next
  w.gen++
  return { score: first.score, average, record }
}
