// Makes bank.js. Not part of the site: run it with node when more puzzles are
// wanted.   node generate.mjs Easy 60 [seed]   prints one puzzle per line.
import { KEPT, SHADED, deduce, start } from './engine.js'
import { neighbours, parts, solveByLogic } from '../../../components/arcade/puzzle/shade/shading.js'

// Difficulty is the logic a puzzle asks for, then size. A `trial` is a what-if:
// how many, and how far the longest one has to be followed.
export const LEVELS = {
  Easy: { n: 6, rounds: 0, fits: (t) => t.length === 0 },
  Medium: { n: 8, rounds: 2, fits: (t) => t.length >= 2 && t.length <= 5 },
  Hard: { n: 9, rounds: 5, fits: (t) => t.length >= 5 && t.length <= 12 && Math.max(...t) >= 3 },
}

let seed = 1
export const setSeed = (x) => { seed = x >>> 0 || 1 }
export const random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const any = (list) => list[Math.floor(random() * list.length)]
const shuffle = (list) => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]] } return list }

// Shade in random order wherever the rules allow, until nothing more fits:
// a cell that could still be shaded would mean a second solution.
function pattern(n) {
  const s = new Array(n * n).fill(KEPT), near = neighbours(n)
  for (const i of shuffle([...s.keys()])) {
    if (near[i].some((j) => s[j] === SHADED)) continue
    s[i] = SHADED
    if (parts(n, (j) => s[j] === KEPT).length > 1) s[i] = KEPT
  }
  return s
}

// A random Latin square: no number repeats, whatever is shaded.
function latin(n) {
  const rows = []
  const fill = () => {
    if (rows.length === n) return true
    const row = []
    const next = () => {
      if (row.length === n) { rows.push(row.slice()); if (fill()) return true; rows.pop(); return false }
      for (const k of shuffle(Array.from({ length: n }, (_, i) => i + 1))) {
        if (row.includes(k) || rows.some((r) => r[row.length] === k)) continue
        row.push(k)
        if (next()) return true
        row.pop()
      }
      return false
    }
    return next()
  }
  fill()
  return rows.flat()
}

export function make(mode) {
  const { n, rounds, fits } = LEVELS[mode], near = neighbours(n)
  for (;;) {
    const s = pattern(n), dark = [...s.keys()].filter((i) => s[i] === SHADED)
    let nums = latin(n), left = Infinity, stuck = null
    // A shaded cell must copy a number that stays in its row or column.
    const copy = (i) => nums[any([...s.keys()].filter((j) => j !== i && s[j] === KEPT && (j % n === i % n || Math.floor(j / n) === Math.floor(i / n))))]
    for (const i of dark) nums[i] = copy(i)
    for (let tries = 0; tries < 150; tries++) {
      const next = nums.slice()
      if (stuck) {
        // Change what a shaded cell copies near where the solver got stuck.
        const at = any(stuck), some = dark.filter((i) => i === at || near[at].includes(i) || stuck.includes(i))
        for (const i of random() < 0.6 ? [any(some.length ? some : dark)] : [any(dark), any(some.length ? some : dark)]) next[i] = copy(i)
      }
      const p = { n, nums: next }, got = solveByLogic(deduce, p, start(p), rounds)
      if (got.flaw) throw new Error('The solver is not sound')
      const open = got.cells.flatMap((v, i) => (v ? [] : [i]))
      if (open.length > left) continue
      nums = next; left = open.length; stuck = open
      if (left) continue
      if (fits(got.trials)) return { text: nums.map((k, i) => (s[i] === SHADED ? String.fromCharCode(96 + k) : k)).join(''), trials: got.trials }
      break
    }
  }
}

if (process.argv[1]?.endsWith('generate.mjs')) {
  const [mode, count, from] = process.argv.slice(2)
  setSeed(Number(from) || Date.now())
  for (let k = 0; k < Number(count); k++) { const { text, trials } = make(mode); console.log(text, trials.join(',')) }
}
