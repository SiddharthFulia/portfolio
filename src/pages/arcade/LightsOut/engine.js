// Lights Out: pressing a cell flips it and its neighbours. Pressing twice does
// nothing and order never matters, so a solution is a set of cells: a linear
// system over GF(2). Rows are kept as bit masks (at most 36 cells, so BigInt).
export const LEVELS = { Easy: { n: 4, presses: 4 }, Medium: { n: 5, presses: 7 }, Hard: { n: 6, presses: 12 } }

const around = (n, i) => {
  const r = Math.floor(i / n), c = i % n
  return [[r, c], [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([y, x]) => y >= 0 && x >= 0 && y < n && x < n).map(([y, x]) => y * n + x)
}

export function press(n, lights, i) {
  const out = lights.slice()
  for (const j of around(n, i)) out[j] ^= 1
  return out
}

// The cell whose press leads from one board to the other, or -1. It is the
// first cell that differs, or one beside it.
export function centreOf(n, before, after) {
  const first = before.findIndex((on, i) => on !== after[i])
  return first < 0 ? -1 : around(n, first).find((i) => press(n, before, i).every((on, k) => on === after[k])) ?? -1
}

// Gauss-Jordan once per size: `free` spans the press sets that change nothing.
const systems = {}
function system(n) {
  if (systems[n]) return systems[n]
  const size = n * n, one = 1n
  // Each row: the cells that affect light i, and which equations made it up.
  const rows = Array.from({ length: size }, (_, i) => ({ m: around(n, i).reduce((a, j) => a | (one << BigInt(j)), 0n), from: one << BigInt(i) }))
  const pivot = []
  let r = 0
  for (let c = 0; c < size; c++) {
    const bit = one << BigInt(c), p = rows.findIndex((x, k) => k >= r && x.m & bit)
    if (p < 0) continue
    ;[rows[r], rows[p]] = [rows[p], rows[r]]
    for (let k = 0; k < size; k++) if (k !== r && rows[k].m & bit) { rows[k].m ^= rows[r].m; rows[k].from ^= rows[r].from }
    pivot[r++] = c
  }
  const free = []
  for (let c = 0; c < size; c++) if (!pivot.includes(c)) free.push(pivot.reduce((a, pc, k) => (rows[k].m & (one << BigInt(c)) ? a | (one << BigInt(pc)) : a), one << BigInt(c)))
  return (systems[n] = { size, rows, pivot, free })
}

const count = (b) => { let k = 0; while (b) { b &= b - 1n; k++ } return k }

// The shortest list of presses that turns every light off, or null.
export function solve(n, lights) {
  const { size, rows, pivot, free } = system(n)
  const want = lights.reduce((a, on, i) => (on ? a | (1n << BigInt(i)) : a), 0n)
  let base = 0n
  for (let k = 0; k < size; k++) {
    const odd = count(rows[k].from & want) & 1
    if (odd && k >= pivot.length) return null
    if (odd) base |= 1n << BigInt(pivot[k])
  }
  let best = base
  for (let mask = 1; mask < 1 << free.length; mask++) {
    const x = free.reduce((a, f, k) => (mask & (1 << k) ? a ^ f : a), base)
    if (count(x) < count(best)) best = x
  }
  return Array.from({ length: size }, (_, i) => i).filter((i) => best & (1n << BigInt(i)))
}

// Scrambled by real presses, so there is always a way back, and never a board
// that falls in fewer presses than the level promises.
export function deal(mode, random = Math.random) {
  const { n, presses } = LEVELS[mode]
  for (;;) {
    const cells = Array.from({ length: n * n }, (_, i) => i)
    let lights = cells.map(() => 0)
    for (let k = 0; k < presses; k++) lights = press(n, lights, cells.splice(Math.floor(random() * cells.length), 1)[0])
    const fewest = solve(n, lights).length
    if (fewest >= presses - 1) return { n, lights, fewest }
  }
}
export const start = (puzzle) => puzzle.lights
export const solved = (_, lights) => lights.every((x) => !x)
