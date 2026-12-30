import pickFresh from '../../../components/arcade/puzzle/pickFresh.js'
import { LEVELS } from './levels.js'
import { solve } from './solver.js'

const SIZE = { Easy: 7, Medium: 9, Hard: 10 }

export const pack = ({ n, isles }) => {
  const at = new Map(isles.map(([r, c, k]) => [r * n + c, k]))
  let text = '', water = 0
  const flush = () => { while (water) { const w = Math.min(26, water); text += String.fromCharCode(96 + w); water -= w } }
  for (let i = 0; i < n * n; i++) { if (at.has(i)) { flush(); text += at.get(i) } else water++ }
  flush()
  return text
}

export function unpack(n, text) {
  const isles = []
  let i = 0
  for (const ch of text) {
    if (ch >= 'a') i += ch.charCodeAt(0) - 96
    else { isles.push([Math.floor(i / n), i % n, Number(ch)]); i++ }
  }
  return { n, isles }
}

// Turned and mirrored, one stored map gives eight.
export function turn({ n, isles }, way) {
  const m = n - 1
  const spin = ([r, c, k]) => { for (let t = way & 3; t; t--) [r, c] = [c, m - r]; return [r, way & 4 ? m - c : c, k] }
  return { n, isles: isles.map(spin).sort((a, b) => a[0] - b[0] || a[1] - b[1]) }
}

// Map no. `id` of a level, turned or mirrored in one of eight ways.
export function open(mode, id, way) {
  const puzzle = turn(unpack(SIZE[mode], LEVELS[mode][id]), way)
  return { ...puzzle, answer: solve(puzzle).answer }
}
export const deal = (mode, random = Math.random) => open(mode, pickFresh('bridges-hashi', mode, LEVELS[mode].length, random), Math.floor(random() * 8))
