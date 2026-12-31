// Hitori: shade cells until no number repeats among the rest in any row or
// column. Shaded cells never touch by a side and the rest stays in one piece.
// Puzzle: { n, nums, answer }, flat arrays.
import { KEPT, SHADED, cutOff, neighbours, nextStep, orient, parts } from '../../../components/arcade/puzzle/shade/shading.js'
import pickFresh from '../../../components/arcade/puzzle/pickFresh.js'
import { BANK } from './bank.js'

export { KEPT, SHADED }

// Bank strings hold numbers and solution together: 1-9 stays, a-i is a shaded 1-9.
export function read(text) {
  const n = Math.sqrt(text.length)
  return { n, nums: Array.from(text, (ch) => Number(ch) || ch.charCodeAt(0) - 96), answer: Array.from(text, (ch) => (Number(ch) ? KEPT : SHADED)) }
}
export const size = (mode) => BANK[mode].length
// Puzzle no. `id` of a level as it stands in the bank.
export const open = (mode, id) => read(BANK[mode][id])
export function deal(mode, random = Math.random) {
  const { n, nums, answer } = open(mode, pickFresh('hitori', mode, size(mode), random))
  const turn = Math.floor(random() * 8)
  // Which number is which makes no difference, so shuffle those too.
  const as = Array.from({ length: n }, (_, i) => i + 1)
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [as[i], as[j]] = [as[j], as[i]] }
  return { n, nums: orient(n, nums, turn).map((k) => as[k - 1]), answer: orient(n, answer, turn) }
}
export const start = (p) => p.nums.map(() => 0)

// Every row and column, as lists of cells.
const memo = {}
const lines = (n) => (memo[n] ||= Array.from({ length: 2 * n }, (_, k) => Array.from({ length: n }, (_, j) => (k < n ? k * n + j : j * n + k - n))))

// Pairs of equal numbers in one line where both cells pass `open`.
function repeats({ n, nums }, open) {
  const out = []
  for (const line of lines(n)) for (let a = 0; a < n; a++) if (open(line[a])) for (let b = a + 1; b < n; b++) if (nums[line[a]] === nums[line[b]] && open(line[b])) out.push([line[a], line[b]])
  return out
}

// Judged by the rules only; an unmarked cell counts as staying.
export function solved(p, s) {
  const stays = (i) => s[i] !== SHADED, near = neighbours(p.n)
  return !repeats(p, stays).length && parts(p.n, stays).length === 1 && s.every((v, i) => v !== SHADED || !near[i].some((j) => s[j] === SHADED))
}

// The board as the player sees it: broken rules, and the numbers that still
// repeat among the cells that are not shaded.
export function survey(p, s) {
  const { n } = p, near = neighbours(n), faults = [], again = new Uint8Array(n * n)
  s.forEach((v, i) => { if (v === SHADED) for (const j of near[i]) if (j > i && s[j] === SHADED) faults.push({ kind: 'touch', cells: [i, j] }) })
  for (const pair of repeats(p, (i) => s[i] !== SHADED)) {
    if (pair.every((i) => s[i] === KEPT)) faults.push({ kind: 'repeat', cells: pair })
    for (const i of pair) again[i] = 1
  }
  const rooms = parts(n, (i) => s[i] !== SHADED).sort((a, b) => a.length - b.length)
  for (const room of rooms.slice(0, -1)) faults.push({ kind: 'cut', cells: room })
  return { faults, again, left: again.reduce((a, b) => a + b, 0) }
}

export function deduce(p, s) {
  const { n, nums } = p, near = neighbours(n)
  const flaw = survey(p, s).faults[0]
  if (flaw) return { flaw }
  const beside = [], same = [], shape = [], cut = []
  s.forEach((v, i) => {
    if (v === SHADED) {
      const cells = near[i].filter((j) => !s[j])
      if (cells.length) beside.push({ kind: 'touch', cells, value: KEPT, from: [i] })
    } else if (v === KEPT) {
      const at = Math.floor(i / n), cells = [...lines(n)[at], ...lines(n)[n + (i % n)]].filter((j) => !s[j] && nums[j] === nums[i])
      if (cells.length) same.push({ kind: 'repeat', cells, value: SHADED, from: [i] })
    }
  })
  for (const line of lines(n)) line.forEach((i, k) => {
    const next = line[k + 1], after = line[k + 2]
    // 5 ? 5: one of the two goes, and it touches the cell between them.
    if (after != null && nums[i] === nums[after] && !s[next]) shape.push({ kind: 'between', cells: [next], value: KEPT, from: [i, after] })
    // 5 5: they cannot both go, so one stays and every other 5 in the line goes.
    if (next != null && nums[i] === nums[next]) for (const j of line) if (j !== i && j !== next && nums[j] === nums[i] && !s[j]) shape.push({ kind: 'pair', cells: [j], value: SHADED, from: [i, next] })
  })
  const root = s.indexOf(KEPT)
  if (root >= 0) {
    const { lost } = cutOff(n, (i) => s[i] !== SHADED, root, () => 1)
    s.forEach((v, i) => { if (!v && lost[i]) cut.push({ kind: 'cut', cells: [i], value: KEPT, from: [] }) })
  }
  return { steps: [...beside, ...same, ...shape, ...cut] }
}

export const hint = (p, s) => nextStep(deduce, p, s)
