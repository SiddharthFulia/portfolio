// Makes bank.js. Not part of the site: run it with node when more puzzles are
// wanted.   node generate.mjs Easy 60 [seed]   prints one puzzle per line.
import { LAND, SEA, deduce, start } from './engine.js'
import { KEPT, SHADED, apply, neighbours, parts, solveByLogic } from '../../../components/arcade/puzzle/shade/shading.js'

// Difficulty is the logic a puzzle asks for, then size. A `trial` is a what-if:
// how many, and how far the longest one has to be followed.
export const LEVELS = {
  Easy: { n: 6, most: 6, quick: 0, rounds: 0, fits: (t) => t.length === 0 },
  Medium: { n: 8, most: 7, quick: 1, rounds: 1, fits: (t) => t.length >= 1 && t.length <= 4 },
  Hard: { n: 9, most: 9, quick: 1, rounds: 4, fits: (t) => t.length >= 4 && t.length <= 16 && Math.max(...t) >= 2 },
}

let seed = 1
export const setSeed = (x) => { seed = x >>> 0 || 1 }
export const random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const any = (list) => list[Math.floor(random() * list.length)]

const pooled = (n, s) => s.some((_, i) => i % n < n - 1 && i < n * n - n && [i, i + 1, i + n, i + n + 1].every((j) => s[j] === SEA))
const islandsOf = (n, s) => parts(n, (i) => s[i] === LAND)
const legal = (n, s, most) => parts(n, (i) => s[i] === SEA).length === 1 && islandsOf(n, s).every((land) => land.length <= most)
// A few islands of one are fine, many are dull.
const dull = (n, s) => { const all = islandsOf(n, s); return all.length < n / 2 || all.filter((land) => land.length === 1).length > n / 4 }

// Random islands: turn sea into land until no 2x2 pool is left, while the sea
// stays whole and no island outgrows the level.
function landscape(n, most) {
  const s = new Array(n * n).fill(SEA), near = neighbours(n)
  for (let tries = 0; tries < 400 && pooled(n, s); tries++) {
    const i = Math.floor(random() * n * n)
    // Mostly grow what is there, so islands of one stay rare.
    if (s[i] === LAND || (random() < 0.6 && !near[i].some((j) => s[j] === LAND))) continue
    s[i] = LAND
    if (!legal(n, s, most)) s[i] = SEA
  }
  return pooled(n, s) || dull(n, s) ? null : s
}

// One number per island; an island that still holds just one keeps it there.
function place(n, s, old, move) {
  const clues = new Array(n * n).fill(0)
  for (const land of islandsOf(n, s)) {
    const had = land.filter((i) => old[i])
    clues[had.length === 1 && !(move && move(land)) ? had[0] : any(land)] = land.length
  }
  return clues
}

// How far the solver gets, without counting how: a much faster stand-in for
// solveByLogic while a puzzle is still taking shape.
function sift(p, rounds) {
  const cells = start(p)
  const direct = () => { for (;;) { const now = deduce(p, cells); if (now.flaw || apply(cells, now.steps)) throw new Error('The solver is not sound'); if (!now.steps.length) return } }
  direct()
  for (let news = rounds > 0; news;) {
    news = false
    for (let i = 0; i < cells.length; i++) for (const value of [SHADED, KEPT]) {
      if (cells[i]) continue
      const s = cells.slice()
      s[i] = value
      for (let k = 0; k < rounds; k++) {
        const now = deduce(p, s)
        if (now.flaw || apply(s, now.steps)) { cells[i] = 3 - value; direct(); news = true; break }
        if (!now.steps.length) break
      }
    }
  }
  return cells
}

export function make(mode) {
  const { n, most, quick, rounds, fits } = LEVELS[mode], near = neighbours(n)
  for (;;) {
    let land = landscape(n, most)
    if (!land) continue
    let clues = place(n, land, []), left = Infinity, stuck = null
    // Change a coast or move a number where the solver got stuck, and keep what
    // does not make it worse, until logic alone gets through.
    for (let tries = 0; tries < 250; tries++) {
      const s = land.slice()
      let next = clues
      if (stuck) {
        const i = any(stuck)
        if (random() < 0.5) next = place(n, s, clues, (part) => part.includes(i) || part.some((j) => near[j].includes(i)))
        else {
          for (const j of random() < 0.5 ? [i] : [i, any(near[i])]) s[j] = 3 - s[j]
          if (pooled(n, s) || !legal(n, s, most) || dull(n, s)) continue
          next = place(n, s, clues)
        }
      }
      const p = { n, clues: next }, open = sift(p, quick).flatMap((v, i) => (v ? [] : [i]))
      if (open.length > left) continue
      land = s; clues = next; left = open.length; stuck = open
      // Graded in full only when close: what is left then is what makes it hard.
      if (left > (rounds > quick ? n * n * 0.6 : 0)) continue
      const got = solveByLogic(deduce, p, start(p), rounds)
      if (got.done && fits(got.trials)) return { text: clues.map((k, i) => k || (land[i] === SEA ? '#' : '.')).join(''), trials: got.trials }
      if (!left) break
    }
  }
}

if (process.argv[1]?.endsWith('generate.mjs')) {
  const [mode, count, from] = process.argv.slice(2)
  setSeed(Number(from) || Date.now())
  for (let k = 0; k < Number(count); k++) { const { text, trials } = make(mode); console.log(text, trials.join(',')) }
}
