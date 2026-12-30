import { CENTRE, HOLES, JUMPS } from './engine.js'

// Can this position still end with one peg in the centre, and how?
//
// A position is a 33-bit number kept as two halves. The board looks the same
// turned or mirrored, so only the smallest of its eight views is remembered.
// Every position of up to LOW pegs that can be won is worked out once,
// backwards from the last peg. The search then runs forwards from the player's
// position, gives up a branch as soon as a weight rule says it is lost, and
// ends when it meets that table. Dead ends are remembered between questions.
//
// It works in short turns (`work`), so the page never freezes.
const LOW = 10
const GIVE_UP = 2e6 // positions looked at, a second or two of work
const SPLIT = 2 ** 17
const bit = (h) => 2 ** h
const popcount = (x) => { let n = 0; for (; x; x &= x - 1) n++; return n }

const MOVES = JUMPS.map(([from, over, to]) => {
  const all = bit(from) + bit(over) + bit(to), had = bit(from) + bit(over)
  return { from, to, lo: all % SPLIT, hi: Math.floor(all / SPLIT), wasLo: had % SPLIT, wasHi: Math.floor(had / SPLIT) }
})

// Where each hole lands in the eight views of the board.
const TURNS = Array.from({ length: 8 }, (_, w) => HOLES.map(([r, c]) => {
  for (let t = w & 3; t; t--) [r, c] = [c, 6 - r]
  if (w & 4) c = 6 - c
  return HOLES.findIndex(([y, x]) => y === r && x === c)
}))
// Sums over the filled holes, looked up eleven holes at a time.
const table = (Type, value) => [0, 11, 22].map((base) => Type.from({ length: 2048 }, (_, v) => {
  let sum = 0
  for (let k = 0; k < 11; k++) if (v & (1 << k)) sum += value(base + k)
  return sum
}))
const VIEWS = TURNS.map((map) => table(Float64Array, (h) => bit(map[h])))
function smallest(lo, hi) {
  const a = lo & 2047, b = ((lo >> 11) | (hi << 6)) & 2047, c = hi >> 5
  let best = Infinity
  for (const v of VIEWS) { const k = v[0][a] + v[1][b] + v[2][c]; if (k < best) best = k }
  return best
}

// Weights for which no jump can ever raise the total (from + over >= to), with
// 1 on the centre. A position worth less than 1 is lost. Row by row.
const WEIGHTS = [
  [-1, 0, -1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, -1, 0, -1],
  [0, 1, -1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, -1],
  [-1, 1, -1, 1, 0, 1, -1, 1, 0, 1, 0, 1, -1, 0, 1, 1, 1, 1, 1, 0, -1, 1, 0, 1, 0, 1, -1, 1, 1, 1, -1, 0, -1],
]
const LOADS = [...new Set(WEIGHTS.flatMap((w) => TURNS.map((map) => map.map((h) => w[h]).join())))].map((t) => { const w = t.split(',').map(Number); return table(Int8Array, (h) => w[h]) })
function lost(lo, hi) {
  const a = lo & 2047, b = ((lo >> 11) | (hi << 6)) & 2047, c = hi >> 5
  for (const t of LOADS) if (t[0][a] + t[1][b] + t[2][c] < 1) return true
  return false
}
// Pegs far from the centre are the hard ones, so jumps that bring them in go first.
const FAR = table(Int16Array, (h) => (HOLES[h][0] - 3) ** 2 + (HOLES[h][1] - 3) ** 2)
const far = (lo, hi) => FAR[0][lo & 2047] + FAR[1][((lo >> 11) | (hi << 6)) & 2047] + FAR[2][hi >> 5]

// A set of positions: much lighter than a Set for numbers this big.
class Positions {
  constructor(size = 1 << 16) { this.at = new Float64Array(size); this.count = 0 }
  slot(k) {
    const mask = this.at.length - 1
    let i = Math.imul((k % 4294967296) ^ (k / 65536), 0x9e3779b1) >>> 8 & mask
    while (this.at[i] && this.at[i] !== k) i = (i + 1) & mask
    return i
  }
  has(k) { return this.at[this.slot(k)] === k }
  add(k) {
    const i = this.slot(k)
    if (this.at[i]) return false
    this.at[i] = k
    if (++this.count * 2 > this.at.length) { const old = this.at; this.at = new Float64Array(old.length * 2); for (const x of old) if (x) this.at[this.slot(x)] = x }
    return true
  }
}

const winning = new Positions(1 << 19), dead = new Positions()
const next = new Map() // position -> the jump a found solution makes there
let ring = [bit(CENTRE)], size = 1, spot = 0, grown = []
winning.add(bit(CENTRE))

function prepare(until) {
  while (size < LOW) {
    for (; spot < ring.length; spot++) {
      if (!(spot & 127) && performance.now() > until) return false
      const lo = ring[spot] % SPLIT, hi = Math.floor(ring[spot] / SPLIT)
      for (const m of MOVES) {
        if ((lo & m.lo) !== m.lo - m.wasLo || (hi & m.hi) !== m.hi - m.wasHi) continue
        const k = smallest(lo ^ m.lo, hi ^ m.hi)
        if (winning.add(k)) grown.push(k)
      }
    }
    ring = grown; grown = []; spot = 0; size++
  }
  ring = []
  return true
}

const toKey = (on) => on.reduce((k, x, h) => (x ? k + bit(h) : k), 0)
const child = (key, m) => { const lo = key % SPLIT, hi = Math.floor(key / SPLIT); return (lo & m.lo) === m.wasLo && (hi & m.hi) === m.wasHi ? (hi ^ m.hi) * SPLIT + (lo ^ m.lo) : 0 }
const pegs = (key) => popcount(key % SPLIT) + popcount(Math.floor(key / SPLIT))
const view = (key) => smallest(key % SPLIT, Math.floor(key / SPLIT))

// Jumps still to try, best last: one block of room for each depth.
const WIDE = JUMPS.length
const move = new Uint8Array(WIDE * 32), key = new Float64Array(WIDE * 32), seenAs = new Float64Array(WIDE * 32), away = new Int16Array(WIDE * 32)
const left = new Int32Array(32)
let owner = null // the question these belong to

function list(depth, from) {
  const lo = from % SPLIT, hi = Math.floor(from / SPLIT), base = depth * WIDE
  let end = base
  for (let j = 0; j < WIDE; j++) {
    const m = MOVES[j]
    if ((lo & m.lo) !== m.wasLo || (hi & m.hi) !== m.wasHi) continue
    const l = lo ^ m.lo, h = hi ^ m.hi
    if (lost(l, h)) continue
    const f = far(l, h)
    let i = end++
    for (; i > base && away[i - 1] < f; i--) { away[i] = away[i - 1]; move[i] = move[i - 1]; key[i] = key[i - 1]; seenAs[i] = seenAs[i - 1] }
    away[i] = f; move[i] = j; key[i] = h * SPLIT + l; seenAs[i] = smallest(l, h)
  }
  left[depth] = end
}

// One question. Call work(ms) until it returns true, then read `path`: a list
// of [from, to] that wins, false when nothing does, or null if it gave up.
// Asking a new question drops the old one.
export function ask(on, limit = GIVE_UP) {
  const root = toKey(on), total = pegs(root), taken = []
  let state = 'start', depth = -1, looked = 0
  const q = { path: undefined, work }
  owner = q

  const finish = (path) => { q.path = path; state = 'done'; return true }
  // The jumps taken, then known answers to the end. Each is written down.
  const win = () => {
    const path = []
    let k = root
    for (let n = total; n > 1; n--) {
      const m = path.length < taken.length ? MOVES[move[taken[path.length]]] : next.get(k) || MOVES.find((x) => { const c = child(k, x); return c && winning.has(view(c)) })
      next.set(k, m)
      path.push([m.from, m.to])
      k = child(k, m)
    }
    return finish(path)
  }

  function work(ms) {
    if (state === 'done') return true
    if (owner !== q) return finish(null)
    const until = performance.now() + ms
    if (state === 'start') {
      if (next.has(root)) return win()
      if (!prepare(until)) return false
      if (total <= LOW) return winning.has(view(root)) ? win() : finish(false)
      if (dead.has(view(root)) || lost(root % SPLIT, Math.floor(root / SPLIT))) return finish(false)
      list((depth = 0), root)
      state = 'search'
    }
    while (depth >= 0) {
      if (!(++looked & 255)) { if (looked > limit) return finish(null); if (performance.now() > until) return false }
      if (left[depth] === depth * WIDE) { // nothing left here: a dead end
        depth--
        if (taken.length) dead.add(seenAs[taken.pop()])
        continue
      }
      const i = --left[depth], low = total - depth - 1 <= LOW
      if (low ? winning.has(seenAs[i]) : next.has(key[i])) { taken.push(i); return win() }
      if (low || dead.has(seenAs[i])) continue
      taken.push(i)
      list(++depth, key[i])
    }
    dead.add(view(root))
    return finish(false)
  }
  return q
}

// The answer at once, for tests and scripts.
export function answer(on, limit) { const q = ask(on, limit); while (!q.work(1e9)); return q.path }
