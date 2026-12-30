// Nurikabe: sea (shaded) and land (kept). Each number sits in its own island of
// that many cells, islands never touch by a side, the sea is one piece and holds
// no 2x2 block. Puzzle: { n, clues, answer }, all flat arrays.
import { KEPT as LAND, SHADED as SEA, cutOff, neighbours, nextStep, orient, parts } from '../../../components/arcade/puzzle/shade/shading.js'
import pickFresh from '../../../components/arcade/puzzle/pickFresh.js'
import { BANK } from './bank.js'

export { LAND, SEA }

// Bank strings hold clue and solution together: # sea, . land, 1-9 a number.
export function read(text) {
  const n = Math.sqrt(text.length)
  return { n, clues: Array.from(text, (ch) => Number(ch) || 0), answer: Array.from(text, (ch) => (ch === '#' ? SEA : LAND)) }
}
export const size = (mode) => BANK[mode].length
// Puzzle no. `id` of a level, turned or mirrored in one of eight ways.
export function open(mode, id, turn = 0) {
  const { n, clues, answer } = read(BANK[mode][id])
  return { n, clues: orient(n, clues, turn), answer: orient(n, answer, turn) }
}
export const deal = (mode, random = Math.random) => open(mode, pickFresh('nurikabe', mode, size(mode), random), Math.floor(random() * 8))
export const start = (p) => p.clues.map((k) => (k ? LAND : 0))

// 2x2 blocks with at least three cells of sea.
const pools = (n, s) => {
  const out = []
  for (let i = 0; i < n * n - n; i++) {
    if (i % n === n - 1) continue
    const count = (s[i] === SEA) + (s[i + 1] === SEA) + (s[i + n] === SEA) + (s[i + n + 1] === SEA)
    if (count > 2) out.push({ four: [i, i + 1, i + n, i + n + 1], count })
  }
  return out
}

// Judged by the rules only; an unmarked cell counts as land.
export function solved(p, s) {
  const { n, clues } = p
  if (parts(n, (i) => s[i] === SEA).length !== 1 || pools(n, s).some((q) => q.count === 4)) return false
  return parts(n, (i) => s[i] !== SEA).every((land) => { const own = land.filter((i) => clues[i]); return own.length === 1 && clues[own[0]] === land.length })
}

// The state of the board as the player sees it: broken rules, and the islands
// that are finished (right size, sea all around).
export function survey(p, s) {
  const { n, clues } = p, faults = [], done = new Uint8Array(n * n)
  let islands = 0
  for (const { four, count } of pools(n, s)) if (count === 4) faults.push({ kind: 'pool', cells: four })
  for (const land of parts(n, (i) => s[i] === LAND)) {
    const own = land.filter((i) => clues[i])
    if (own.length > 1) faults.push({ kind: 'joined', cells: land })
    else if (own.length && land.length > clues[own[0]]) faults.push({ kind: 'big', cells: land, clue: clues[own[0]] })
  }
  for (const room of parts(n, (i) => s[i] !== SEA)) {
    const own = room.filter((i) => clues[i]), need = own.reduce((a, i) => a + clues[i], 0)
    if (own.length === 1 && need === room.length) { islands++; for (const i of room) done[i] = 1 }
    else if (need > room.length) faults.push({ kind: 'small', cells: room, clue: Math.max(...own.map((i) => clues[i])) })
    else if (!own.length && room.some((i) => s[i] === LAND)) faults.push({ kind: 'lonely', cells: room })
  }
  const seas = parts(n, (i) => s[i] !== LAND && !done[i]).map((sea) => sea.filter((i) => s[i] === SEA)).filter((sea) => sea.length)
  if (seas.length > 1) for (const sea of seas.sort((a, b) => a.length - b.length).slice(0, -1)) faults.push({ kind: 'cut', cells: sea })
  return { faults, done, islands, total: clues.filter(Boolean).length }
}

// Where an island can still grow: land without a number counts in full when
// entered; other islands and the cells beside them (`shore`) are closed.
function reach(n, s, g, group, shore) {
  const near = neighbours(n), dist = new Int8Array(s.length).fill(-1), spare = g.clue - g.cells.length
  const queue = Array.from({ length: spare + 1 }, () => [])
  for (const i of g.cells) { dist[i] = 0; queue[0].push(i) }
  for (let d = 0; d <= spare; d++) for (const i of queue[d]) {
    if (dist[i] !== d) continue
    for (const j of near[i]) {
      if (s[j] === SEA || dist[j] === 0) continue
      const land = group[j]
      if (land ? land.clue : shore[j] && shore[j] !== g) continue
      const cost = d + (land ? land.cells.length : 1)
      if (cost > spare || (dist[j] >= 0 && dist[j] <= cost)) continue
      for (const k of land ? land.cells : [j]) { dist[k] = cost; queue[cost].push(k) }
    }
  }
  return dist
}

const MANY = {} // a cell beside two islands
export function deduce(p, s) {
  const { n, clues } = p, near = neighbours(n)
  const flaw = survey(p, s).faults[0]
  if (flaw) return { flaw }
  const group = new Array(s.length).fill(null), shore = new Array(s.length).fill(null)
  const groups = parts(n, (i) => s[i] === LAND).map((cells) => {
    const at = cells.find((i) => clues[i]), g = { cells, at, clue: at == null ? 0 : clues[at], by: [] }
    for (const i of cells) group[i] = g
    if (g.clue) for (const i of cells) for (const j of near[i]) if (!s[j]) shore[j] = shore[j] && shore[j] !== g ? MANY : g
    return g
  })
  const empty = [], biggest = Math.max(...clues)
  for (let i = 0; i < s.length; i++) if (!s[i]) empty.push(i)
  const full = [], joined = [], pool = [], cut = [], big = [], tight = [], far = []

  for (const g of groups) if (g.clue === g.cells.length) {
    const cells = empty.filter((i) => shore[i] && g.cells.some((j) => near[j].includes(i)))
    if (cells.length) full.push({ kind: 'full', cells, value: SEA, clue: g.clue, from: g.cells })
  }
  for (const i of empty) {
    const own = shore[i]
    if (own === MANY) { joined.push({ kind: 'joined', cells: [i], value: SEA, from: near[i].filter((j) => group[j]?.clue) }); continue }
    if (own && own.clue === own.cells.length) continue // already in `full`
    // Land here would join everything beside it.
    let size = 1, from = []
    for (const j of near[i]) if (group[j] && !from.includes(group[j])) { from.push(group[j]); size += group[j].cells.length }
    if (size > (own?.clue || biggest)) big.push({ kind: 'big', cells: [i], value: SEA, clue: own?.clue || biggest, from: from.flatMap((g) => g.cells) })
  }
  for (const { four } of pools(n, s)) { const rest = four.find((i) => !s[i]); if (rest != null) pool.push({ kind: 'pool', cells: [rest], value: LAND, from: four.filter((i) => i !== rest) }) }

  // The sea must stay in one piece.
  const water = s.indexOf(SEA)
  if (water >= 0) {
    const { lost } = cutOff(n, (i) => s[i] !== LAND, water, (i) => (s[i] === SEA ? 1 : 0))
    for (const i of empty) if (lost[i]) cut.push({ kind: 'cut', cells: [i], value: SEA, from: [] })
  }

  // Each number needs room, and all land needs a number.
  const reached = new Uint8Array(s.length), mine = groups.filter((g) => g.clue)
  for (const g of mine) {
    g.dist = reach(n, s, g, group, shore)
    g.dist.forEach((d, i) => { if (d >= 0) { reached[i] = 1; if (group[i] && !group[i].clue && !group[i].by.includes(g)) group[i].by.push(g) } })
  }
  for (const g of groups) if (!g.clue && !g.by.length) return { flaw: { kind: 'lonely', cells: g.cells } }
  for (const g of mine) {
    if (g.clue === g.cells.length) continue
    // Land that only this number can reach belongs to it.
    const wards = groups.filter((x) => x.by.length === 1 && x.by[0] === g)
    const owed = g.cells.length + wards.reduce((a, x) => a + x.cells.length, 0)
    if (owed > g.clue) return { flaw: { kind: 'big', cells: g.cells, clue: g.clue } }
    const open = (i) => g.dist[i] >= 0
    const { lost, total } = cutOff(n, open, g.at, () => 1)
    if (total < g.clue) return { flaw: { kind: 'small', cells: g.cells, clue: g.clue } }
    const ward = wards.length ? cutOff(n, open, g.at, (i) => (wards.includes(group[i]) ? 1 : 0)).lost : lost
    for (const i of empty) {
      if (!open(i)) continue
      if (total - lost[i] - 1 < g.clue) tight.push({ kind: 'small', cells: [i], value: LAND, clue: g.clue, from: g.cells })
      else if (wards.length && ward[i]) tight.push({ kind: 'lonely', cells: [i], value: LAND, from: wards.flatMap((x) => x.cells) })
    }
  }
  for (const g of groups) if (g.by.length > 1) {
    const ways = [...new Set(g.cells.flatMap((i) => near[i]))].filter((i) => !s[i] && reached[i])
    if (ways.length === 1) tight.push({ kind: 'lonely', cells: ways, value: LAND, from: g.cells })
  }
  for (const i of empty) if (!reached[i]) far.push({ kind: 'far', cells: [i], value: SEA, from: [] })
  return { steps: [...full, ...joined, ...pool, ...tight, ...far, ...big, ...cut] }
}

export const hint = (p, s) => nextStep(deduce, p, s)
