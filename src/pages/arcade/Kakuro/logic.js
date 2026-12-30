// How a person solves Kakuro, in three strengths:
//   1  only the digits on the board: which sets still fit each run
//   2  the same, with pencil marks kept from step to step
//   3  the same, and every way to lay each set out along its run
// A puzzle a strength can finish has one solution, because every step is forced.
import { bit, digitsIn, layout, readRun, size, write } from './engine.js'

const either = (sets) => sets.reduce((a, m) => a | m, 0)
const always = (sets) => sets.reduce((a, m) => a & m, 1022)

// Which digits each cell of a run can take when the set `m` is laid along it.
function layOut(m, cand) {
  const n = cand.length, ahead = [new Set([0])], found = Array(n).fill(0)
  for (let k = 0; k < n; k++) {
    ahead[k + 1] = new Set()
    for (const used of ahead[k]) for (let x = cand[k] & m & ~used; x; x &= x - 1) ahead[k + 1].add(used | (x & -x))
  }
  let live = new Set([m].filter((x) => ahead[n].has(x)))
  for (let k = n - 1; k >= 0; k--) {
    const before = new Set()
    for (const after of live) for (let x = cand[k] & after; x; x &= x - 1) { const b = x & -x; if (ahead[k].has(after & ~b)) { before.add(after & ~b); found[k] |= b } }
    live = before
  }
  return found
}

// Candidates for every empty cell. null when some run cannot be finished.
export function candidates(p, d, strength) {
  const l = layout(p), cand = d.map(() => 0), read = l.runs.map((r) => readRun(r, d))
  if (read.some((x) => x.broken)) return null
  for (const i of l.white) if (!d[i]) cand[i] = l.runsAt[i].reduce((a, r) => a & either(read[r.id].sets) & ~read[r.id].used, 1022)
  let rounds = 1
  for (let again = strength > 1; again; rounds++) {
    again = false
    for (const run of l.runs) {
      const open = run.cells.filter((i) => !d[i]), at = open.map((i) => cand[i]), { used, sets } = read[run.id]
      let can = open.map(() => 0)
      for (const set of sets) {
        const m = set & ~used
        if (strength > 2) layOut(m, at).forEach((x, k) => { can[k] |= x })
        else if (at.every((x) => x & m) && (either(at) & m) === m) can = can.map((x) => x | m)
      }
      open.forEach((i, k) => { if (cand[i] & ~can[k]) { cand[i] &= can[k]; again = true } })
    }
  }
  return l.white.some((i) => !d[i] && !cand[i]) ? null : { cand, read, rounds }
}

// Cells that are settled now: one digit left, or the only home for a digit
// its run cannot do without.
export function settled(p, d, strength) {
  const l = layout(p), c = candidates(p, d, strength), out = []
  if (!c) return null
  for (const i of l.white) if (!d[i] && size(c.cand[i]) === 1) out.push({ i, digit: digitsIn(c.cand[i])[0] })
  for (const run of l.runs) {
    const { used, sets } = c.read[run.id]
    for (const digit of digitsIn(always(sets) & ~used)) {
      const homes = run.cells.filter((i) => !d[i] && c.cand[i] & bit(digit))
      if (homes.length === 1 && !out.some((x) => x.i === homes[0])) out.push({ i: homes[0], digit, run })
    }
  }
  return { ...c, out }
}

// Plays every settled cell until none is left. `left` is 0 when that solves it.
export function work(p, strength, from) {
  const d = from ? from.slice() : p.sol.map(() => 0)
  let rounds = 0
  for (;;) {
    const s = settled(p, d, strength)
    if (!s) return { d, left: 99, rounds }
    rounds += s.rounds
    if (!s.out.length) return { d, cand: s.cand, left: d.filter((x, i) => !x && p.sol[i]).length, rounds }
    for (const { i, digit } of s.out) d[i] = digit
  }
}

// How many ways the clues can be met, up to `limit`. Plain search, no logic.
export function count(p, limit = 2, d = p.sol.map(() => 0)) {
  const c = candidates(p, d, 1)
  if (!c) return 0
  let i = -1
  for (const j of layout(p).white) if (!d[j] && (i < 0 || size(c.cand[j]) < size(c.cand[i]))) i = j
  if (i < 0) return 1
  let n = 0
  for (const digit of digitsIn(c.cand[i])) {
    d[i] = digit
    n += count(p, limit - n, d)
    d[i] = 0
    if (n >= limit) break
  }
  return n
}

export const wrongDigits = (p, d) => layout(p).white.filter((i) => d[i] && d[i] !== p.sol[i])

const place = (p, i) => `Row ${Math.floor(i / p.w)}, column ${i % p.w}`
export const runName = (run) => `${run.sum} ${run.down ? 'down' : 'across'}`
const list = (m) => { const a = digitsIn(m); return a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} or ${a[a.length - 1]}` }

// The next digit and why it must be so, easiest reason first, with the
// direction of the run it speaks of. Give it a board without mistakes.
export function nextStep(p, d) {
  for (const strength of [1, 2, 3]) {
    const s = settled(p, d, strength)
    if (!s?.out.length) continue
    // Closest to done first, so hints finish what the player has started.
    const open = ({ i }) => Math.min(...layout(p).runsAt[i].map((r) => r.cells.filter((j) => !d[j]).length))
    const { i, digit, run } = s.out.sort((a, b) => open(a) - open(b))[0]
    const [a, b] = layout(p).runsAt[i], say = `${place(p, i)} is ${digit}: `
    const last = [a, b].find((r) => r.cells.filter((j) => !d[j]).length === 1)
    if (last) return { i, digit, down: last.down, why: `${say}it is the last cell of ${runName(last)}, and ${digit} makes the sum.` }
    if (run) return { i, digit, down: run.down, why: `${say}${runName(run)} needs a ${digit}, and no other cell of that run can take it.` }
    if (strength === 1) {
      const [x, y] = [a, b].map((r) => either(s.read[r.id].sets) & ~s.read[r.id].used)
      if (size(x) === 1 || size(y) === 1) return { i, digit, why: `${say}nothing else fits ${runName(size(x) === 1 ? a : b)}.` }
      const [sx, sy] = size(x) + size(y) > 7 ? ['', ''] : [` (${list(x)})`, ` (${list(y)})`]
      return { i, digit, why: `${place(p, i)} is ${digit}, the only digit that fits both ${runName(a)}${sx} and ${runName(b)}${sy}.` }
    }
    const other = candidates(p, d, 1).cand[i] & ~bit(digit)
    return { i, digit, why: `${say}${size(other) > 3 ? 'any other digit' : `${list(other)}`} there would leave a run near it unable to add up.` }
  }
  return null
}

// What Hint does: a wrong digit goes first, then the next one is written.
// `down` is the direction the player reads in.
export function advise(p, m, down) {
  const [i] = wrongDigits(p, m.d)
  if (i != null) return { wrong: true, i, down, next: write(p, m, i, 0), why: `${place(p, i)} cannot be ${m.d[i]}, so that digit is gone.` }
  const step = nextStep(p, m.d)
  return step && { i: step.i, down: step.down ?? down, next: write(p, m, step.i, step.digit), why: step.why }
}
