// Logic shared by puzzles where every cell of a square board ends up shaded or
// kept (Nurikabe, Hitori). Boards are flat arrays of 0 unknown, 1 shaded, 2 kept.
//
// A game brings deduce(puzzle, cells) -> { flaw } when a rule is already broken,
// or { steps: [{ cells, value, kind, from }] }: everything that follows directly,
// simplest first. A `kind` names the rule that the other colour would break.
export const SHADED = 1, KEPT = 2

const memo = {}
export const neighbours = (n) => (memo[n] ||= Array.from({ length: n * n }, (_, i) => {
  const c = i % n
  return [i >= n && i - n, c < n - 1 && i + 1, i < n * n - n && i + n, c > 0 && i - 1].filter((j) => j !== false)
}))

// The connected groups of cells for which open(i) holds.
export function parts(n, open) {
  const near = neighbours(n), seen = new Uint8Array(n * n), out = []
  for (let i = 0; i < n * n; i++) {
    if (seen[i] || !open(i)) continue
    const part = [i]
    seen[i] = 1
    for (const a of part) for (const b of near[a]) if (!seen[b] && open(b)) { seen[b] = 1; part.push(b) }
    out.push(part)
  }
  return out
}

// For each open cell x: how much weight could no longer reach `root` if x were
// closed (one depth-first walk, low-link numbers). total is all root reaches.
export function cutOff(n, open, root, weight) {
  const near = neighbours(n), seen = new Int16Array(n * n), lost = new Float64Array(n * n)
  let count = 0
  const walk = (x, parent) => {
    const at = seen[x] = ++count
    let low = at, sum = weight(x)
    for (const y of near[x]) {
      if (y === parent || !open(y)) continue
      if (seen[y]) { low = Math.min(low, seen[y]); continue }
      const below = walk(y, x)
      low = Math.min(low, below.low)
      sum += below.sum
      if (below.low >= at) lost[x] += below.sum
    }
    return { low, sum }
  }
  return { lost, total: walk(root, -1).sum }
}

// Writes the steps into cells; returns a flaw if two of them disagree.
export function apply(cells, steps) {
  for (const step of steps) for (const i of step.cells) {
    if (cells[i] && cells[i] !== step.value) return step
    cells[i] = step.value
  }
  return null
}

// The next thing that can be proven. When nothing follows directly, suppose one
// cell has the wrong colour and follow the consequences until a rule breaks:
// `rounds` is how far one had to look (0 = direct). null if nothing is found.
export function nextStep(deduce, p, cells, maxRounds = 12) {
  const { flaw, steps } = deduce(p, cells)
  if (flaw) return null
  if (steps.length) return { ...steps[0], rounds: 0 }
  let trials = []
  cells.forEach((v, i) => { if (!v) for (const value of [SHADED, KEPT]) { const s = cells.slice(); s[i] = value; trials.push({ i, value, s }) } })
  for (let rounds = 1; rounds <= maxRounds && trials.length; rounds++) {
    const going = []
    for (const t of trials) {
      const now = deduce(p, t.s)
      const flaw = now.flaw || apply(t.s, now.steps)
      if (flaw) return { cells: [t.i], value: 3 - t.value, kind: flaw.kind, from: flaw.from || flaw.cells, clue: flaw.clue, rounds }
      if (now.steps.length) going.push(t)
    }
    trials = going
  }
  return null
}

export const wrongMarks = ({ answer }, cells) => cells.flatMap((v, i) => (v && v !== answer[i] ? [i] : []))

// What Hint answers: { wrong } for marks that can't be right, else the next step.
export function advise({ hint }, p, cells) {
  const wrong = wrongMarks(p, cells)
  if (wrong.length) return { wrong }
  const step = hint(p, cells)
  return { step, next: cells.map((v, i) => (step.cells.includes(i) ? step.value : v)) }
}

// Solves by logic alone. Every step is forced, so finishing proves that the
// puzzle has exactly one solution. `trials` lists the rounds of each what-if.
export function solveByLogic(deduce, p, start, maxRounds) {
  const cells = start.slice(), trials = []
  while (cells.includes(0)) {
    const now = deduce(p, cells)
    if (now.flaw || apply(cells, now.steps)) return { cells, done: false, trials, flaw: true }
    if (now.steps.length) continue
    const step = nextStep(deduce, p, cells, maxRounds)
    if (!step) return { cells, done: false, trials }
    trials.push(step.rounds)
    cells[step.cells[0]] = step.value
  }
  return { cells, done: !deduce(p, cells).flaw, trials }
}

// One of the eight ways to turn and mirror a board.
export function orient(n, cells, turn) {
  return cells.map((_, i) => {
    let r = Math.floor(i / n), c = i % n
    if (turn & 1) c = n - 1 - c
    if (turn & 2) r = n - 1 - r
    if (turn & 4) [r, c] = [c, r]
    return cells[r * n + c]
  })
}
