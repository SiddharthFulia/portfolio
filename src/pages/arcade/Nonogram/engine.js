// Nonogram: fill cells so that every row and column holds runs of the given
// lengths, in order, with a gap between them. A picture is a w x h grid;
// marks are 0 (unknown), 1 (filled) or 2 (crossed, known to be empty).
export const EMPTY = 0, FILL = 1, CROSS = 2

export function runsOf(line) {
  const out = []
  let n = 0
  for (const x of line) { if (x === FILL) n++; else if (n) { out.push(n); n = 0 } }
  if (n) out.push(n)
  return out.length ? out : [0]
}

// Lines are numbered rows first, then columns.
export const cellsOf = ({ w, h }, l) => (l < h ? Array.from({ length: w }, (_, c) => l * w + c) : Array.from({ length: h }, (_, r) => r * w + l - h))
export const lineName = ({ h }, l) => (l < h ? `Row ${l + 1}` : `Column ${l - h + 1}`)
export const cluesOf = (size, on) => Array.from({ length: size.h + size.w }, (_, l) => runsOf(cellsOf(size, l).map((i) => (on[i] ? FILL : 0))))

// One line of pictures.js as a puzzle. Mirrored it is still a fair puzzle, with
// the same steps, and still the same picture.
export function unpack(text, mirrored) {
  const [name, paper, rows] = text.split('|'), art = rows.split(' ').map((r) => (mirrored ? [...r].reverse().join('') : r)), size = { w: art[0].length, h: art.length }
  return { ...size, name, paper, art: art.join(''), clues: cluesOf(size, answer(art.join(''))) }
}
export const answer = (art) => [...art].map((c) => /[A-Z]/.test(c))

export const start = ({ w, h }) => Array(w * h).fill(EMPTY)
export const solved = (p, marks) => p.clues.every((clue, l) => String(runsOf(cellsOf(p, l).map((i) => marks[i]))) === String(clue))

// before[j][i]: the first j runs can be laid in the first i cells.
function layouts(clue, line) {
  const n = line.length, out = [[true]]
  for (let i = 1; i <= n; i++) out[0][i] = out[0][i - 1] && line[i - 1] !== FILL
  for (let j = 1; j <= clue.length; j++) {
    const len = clue[j - 1], row = [false]
    let free = 0
    for (let i = 1; i <= n; i++) {
      free = line[i - 1] === CROSS ? 0 : free + 1
      const s = i - len
      const ends = free >= len && (j === 1 ? out[0][s] : s > 0 && line[s - 1] !== FILL && out[j - 1][s - 1])
      row[i] = Boolean(ends || (line[i - 1] !== FILL && row[i - 1]))
    }
    out[j] = row
  }
  return out
}

// Everything one line says on its own, given its marks. null when no layout is
// left; otherwise which cells can be filled, which can be empty, and the first
// and last place each run can start.
export function readLine(clues, line) {
  const clue = clues[0] === 0 ? [] : clues, n = line.length, k = clue.length
  const before = layouts(clue, line)
  if (!before[k][n]) return null
  const back = layouts([...clue].reverse(), [...line].reverse())
  const after = (j, i) => back[j][n - i]
  const fill = Array(n).fill(false), empty = Array(n).fill(false), first = [], last = []
  for (let c = 0; c < n; c++) {
    if (line[c] !== FILL) for (let j = 0; j <= k && !empty[c]; j++) empty[c] = before[j][c] && after(k - j, c + 1)
  }
  clue.forEach((len, j) => {
    for (let s = 0; s + len <= n; s++) {
      const e = s + len
      if (j ? !(s > 0 && line[s - 1] !== FILL && before[j][s - 1]) : !before[0][s]) continue
      if (j < k - 1 ? !(e < n && line[e] !== FILL && after(k - j - 1, e + 1)) : !after(0, e)) continue
      let free = true
      for (let c = s; c < e; c++) if (line[c] === CROSS) { free = false; break }
      if (!free) continue
      first[j] ??= s
      last[j] = s
      for (let c = s; c < e; c++) fill[c] = true
    }
  })
  return { fill, empty, first, last }
}

// For the clue numbers: which runs are finished, and whether the line is broken.
export function clueState(clue, line) {
  if (clue[0] === 0) return { broken: line.includes(FILL), done: [true] }
  if (String(runsOf(line)) === String(clue)) return { broken: false, done: clue.map(() => true) }
  const at = readLine(clue, line)
  if (!at) return { broken: true, done: clue.map(() => false) }
  return { broken: false, done: clue.map((len, j) => at.first[j] === at.last[j] && line.slice(at.first[j], at.first[j] + len).every((x) => x === FILL)) }
}

// Follows single lines until nothing new comes out. `marks` is changed.
// Returns the line that broke, or -1. `rounds` counts the sweeps it took.
export function follow(p, marks, from) {
  let todo = new Set(from ?? p.clues.map((_, l) => l)), rounds = 0
  while (todo.size) {
    const next = new Set()
    rounds++
    for (const l of todo) {
      const cells = cellsOf(p, l), at = readLine(p.clues[l], cells.map((i) => marks[i]))
      if (!at) return { broke: l, rounds }
      cells.forEach((i, c) => {
        if (marks[i] || (at.fill[c] && at.empty[c])) return
        marks[i] = at.fill[c] ? FILL : CROSS
        next.add(l < p.h ? p.h + (i % p.w) : Math.floor(i / p.w))
      })
    }
    todo = next
  }
  return { broke: -1, rounds }
}

const linesOf = (p, i) => [Math.floor(i / p.w), p.h + (i % p.w)]

// How many pictures fit the clues, counted up to `limit`.
export function count(p, limit = 2, marks = start(p), from) {
  if (follow(p, marks, from).broke >= 0) return 0
  const i = marks.indexOf(EMPTY)
  if (i < 0) return 1
  let n = 0
  for (const v of [FILL, CROSS]) {
    const m = marks.slice()
    m[i] = v
    n += count(p, limit - n, m, linesOf(p, i))
    if (n >= limit) break
  }
  return n
}

// A cell that single lines cannot settle, but one "what if" can: suppose it is
// one way, follow the lines, and some line can no longer be finished.
export function whatIf(p, marks) {
  let best = null
  for (let i = 0; i < marks.length; i++) {
    if (marks[i]) continue
    for (const v of [FILL, CROSS]) {
      const m = marks.slice()
      m[i] = v
      const { broke, rounds } = follow(p, m, linesOf(p, i))
      if (broke >= 0 && (!best || rounds < best.rounds)) best = { i, value: v === FILL ? CROSS : FILL, broke, rounds }
    }
  }
  return best
}

// Solves by logic only, and says how hard that was.
export function rate(p) {
  const marks = start(p)
  let { rounds } = follow(p, marks), ifs = 0
  const open = marks.filter((x) => !x).length
  while (marks.includes(EMPTY)) {
    const step = whatIf(p, marks)
    if (!step) return null
    ifs++
    marks[step.i] = step.value
    rounds += follow(p, marks, linesOf(p, step.i)).rounds
  }
  return { rounds, ifs, open }
}
