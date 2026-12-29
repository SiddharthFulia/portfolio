// Rush Hour on a 6 x 6 car park. A car is [across, length, line, at]: it slides
// along its own row or column (`line`) and starts at `at`. Car 0 is the red one,
// always across, and wins by reaching the right edge. The player's marks are
// just where every car stands now. One slide, however far, is one move.
export const N = 6
export const EXIT = N - 2

export const start = (puzzle) => puzzle.cars.map((c) => c[3])
export function solved(puzzle, spots) {
  if (spots.length !== puzzle.cars.length) throw new Error('marks do not fit this puzzle')
  return spots[0] === EXIT
}

const cell = ([across, , line], at) => (across ? line * N + at : at * N + line)

// Which car stands on each square, or -1.
export function park(cars, spots) {
  const on = new Int8Array(N * N).fill(-1)
  cars.forEach((c, i) => { for (let k = 0; k < c[1]; k++) on[cell(c, spots[i] + k)] = i })
  return on
}

// How far car i can go: [lowest, highest] place it can slide to.
export function room(cars, spots, i, on = park(cars, spots)) {
  const c = cars[i]
  let low = spots[i], high = spots[i]
  while (low > 0 && on[cell(c, low - 1)] < 0) low--
  while (high + c[1] < N && on[cell(c, high + c[1])] < 0) high++
  return [low, high]
}

// Breadth-first search, so the first way out it meets is a shortest one.
// Returns [{ car, to }...] or null when there is no way out. A position is one
// number, five places to a car (exact for far more cars than fit).
export function solve(cars, from) {
  if (from[0] === EXIT) return []
  const unit = cars.map((_, i) => 5 ** i)
  const first = from.reduce((k, p, i) => k + p * unit[i], 0)
  const seen = new Set([first]), queue = [first], prev = [-1], step = [0], spots = from.slice()
  for (let q = 0; q < queue.length; q++) {
    for (let i = 0, k = queue[q]; i < cars.length; i++) { spots[i] = k % 5; k = (k - spots[i]) / 5 }
    const on = park(cars, spots)
    for (let i = 0; i < cars.length; i++) {
      const [low, high] = room(cars, spots, i, on)
      for (let to = low; to <= high; to++) {
        const k = queue[q] + (to - spots[i]) * unit[i]
        if (seen.has(k)) continue
        seen.add(k)
        queue.push(k); prev.push(q); step.push(i * 8 + to)
        if (i || to !== EXIT) continue
        const path = []
        for (let s = queue.length - 1; prev[s] >= 0; s = prev[s]) path.unshift({ car: step[s] >> 3, to: step[s] & 7 })
        return path
      }
    }
  }
  return null
}

// Why the first step of a shortest path matters: the next car on that path
// that needs a square this one leaves.
export function helps(cars, spots, path) {
  const { car, to } = path[0], c = cars[car], left = new Set()
  for (let k = 0; k < c[1]; k++) left.add(cell(c, spots[car] + k))
  for (let k = 0; k < c[1]; k++) left.delete(cell(c, to + k))
  const now = spots.slice(); now[car] = to
  for (const s of path.slice(1)) {
    if (s.car === car) return null
    const d = cars[s.car], a = Math.min(now[s.car], s.to), b = Math.max(now[s.car], s.to) + d[1]
    for (let p = a; p < b; p++) if (left.has(cell(d, p))) return s.car
    now[s.car] = s.to
  }
  return null
}

// Boards are stored as the fewest moves (two digits) and one letter per car:
// the red one and the rest that run across, a dot, then the ones that run down.
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz01234567'
export const pack = (cars, fewest) => String(fewest).padStart(2, '0') + [1, 0].map((way) => cars.filter((c) => c[0] === way).map(([, len, line, at]) => LETTERS[(len - 2) * 30 + line * 5 + at]).join('')).join('.')
export const unpack = (text) => ({
  fewest: Number(text.slice(0, 2)),
  cars: text.slice(2).split('.').flatMap((part, down) => [...part].map((ch) => {
    const v = LETTERS.indexOf(ch)
    return [down ? 0 : 1, v < 30 ? 2 : 3, Math.floor(v / 5) % 6, v % 5]
  })),
})
// Top to bottom, a board plays the same.
export const mirror = (cars) => cars.map(([across, len, line, at]) => (across ? [1, len, N - 1 - line, at] : [0, len, line, N - len - at]))
