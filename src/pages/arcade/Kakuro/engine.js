// Kakuro: a crossword of sums. White cells take 1 to 9; each run adds up to
// its clue and never repeats a digit. The grid includes the black top row and
// left column that hold the clues: `sol` has 0 for black, the answer elsewhere.
// marks = { d: digit per cell (0 empty), p: pencil marks per cell as bits }.
export const LEVELS = { Easy: { cols: 6, rows: 6 }, Medium: { cols: 7, rows: 7 }, Hard: { cols: 8, rows: 9 } }

// Digit sets are bit masks: digit d is bit d.
export const bit = (d) => 1 << d
export const digitsIn = (m) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => m & bit(d))
export const size = (m) => { let n = 0; for (; m; m &= m - 1) n++; return n }

// SETS[length][sum]: every set of different digits with that length and sum.
const SETS = Array.from({ length: 10 }, () => ({}))
for (let m = 2; m < 1024; m += 2) {
  const all = digitsIn(m), sum = all.reduce((a, d) => a + d, 0)
  ;(SETS[all.length][sum] ??= []).push(m)
}

// The runs of a puzzle, and for each white cell its [across, down] pair.
const known = new WeakMap()
export function layout(p) {
  if (known.has(p.sol)) return known.get(p.sol)
  const { w, h, sol } = p, runs = [], runsAt = sol.map(() => [])
  for (const down of [false, true]) {
    const step = down ? w : 1
    sol.forEach((x, i) => {
      if (x || (down ? i + w >= w * h : (i + 1) % w === 0) || !sol[i + step]) return
      const cells = []
      for (let j = i + step; j < w * h && sol[j] && (down || j % w); j += step) cells.push(j)
      const run = { id: runs.length, down, at: i, cells, sum: cells.reduce((a, j) => a + sol[j], 0) }
      runs.push(run)
      for (const j of cells) runsAt[j][down ? 1 : 0] = run
    })
  }
  const l = { w, h, runs, runsAt, white: sol.map((_, i) => i).filter((i) => sol[i]) }
  known.set(p.sol, l)
  return l
}

// What a run says, given the digits in it: the sets that still fit, and
// whether it is finished or can no longer be finished.
export function readRun(run, d) {
  let used = 0, sum = 0, filled = 0, twice = 0
  for (const i of run.cells) {
    if (!d[i]) continue
    if (used & bit(d[i])) twice |= bit(d[i])
    used |= bit(d[i]); sum += d[i]; filled++
  }
  const sets = twice ? [] : (SETS[run.cells.length][run.sum] ?? []).filter((m) => (m & used) === used)
  return { used, sum, filled, twice, sets, broken: !sets.length, done: filled === run.cells.length && sets.length === 1 }
}

export const start = ({ sol }) => ({ d: sol.map(() => 0), p: sol.map(() => 0) })
export const solved = (p, { d }) => { const l = layout(p); return l.white.every((i) => d[i]) && l.runs.every((r) => readRun(r, d).done) }

// Writing a digit also rubs its pencil mark out of both runs. The same digit
// again clears the cell.
export function write(p, m, i, digit) {
  if (!digit && !m.d[i] && !m.p[i]) return m
  const d = m.d.slice(), pencil = m.p.slice(), set = m.d[i] === digit ? 0 : digit
  d[i] = set
  pencil[i] = 0
  if (set) for (const run of layout(p).runsAt[i]) for (const j of run.cells) pencil[j] &= ~bit(set)
  return { d, p: pencil }
}
export function note(m, i, digit) {
  if (m.d[i]) return m
  const p = m.p.slice()
  p[i] ^= bit(digit)
  return { d: m.d, p }
}

// The same puzzle seen another way: mirrored, turned (when square), and with
// every digit x as 10 - x. All keep one solution and the same steps to it.
export function vary(text, { cols, rows }, turn) {
  const w = cols + 1, h = rows + 1, sol = Array(w * h).fill(0)
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const [y, x] = turn & 8 && rows === cols ? [c, r] : [r, c]
    const v = Number(text[(turn & 1 ? rows - 1 - y : y) * cols + (turn & 2 ? cols - 1 - x : x)])
    sol[(r + 1) * w + c + 1] = v && turn & 4 ? 10 - v : v
  }
  return { w, h, sol }
}
