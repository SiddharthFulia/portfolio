// 2048, the game itself: no picture, no clock. scripts/test-2048.mjs plays it.
//
//   const s = newGame({ size: 4, undoBudget: 5, target: 2048 })
//   const said = move(s, 'left')   null when nothing can go that way, else
//     slides  [{ id, value, from, to }]   every tile that was there; two that meet have the same `to`
//     made    [{ id, value, at }]         what they became
//     fresh   { id, value, at }           the new tile
//     won     sum of the tiles made       reached  true once, when the target is there
//   undo(s)   one move back, as far as the difficulty allows      stuck(s)   no move is left
//   s.ms      how long it has been played, over all visits; the board counts it
//   pack(s)   a running game as plain JSON      unpack(kept, cfg)   the game again, null when it does not fit
//
// A place is a number: row * size + column.
export const DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }

function spawn(s) {
  const free = s.cells.flatMap((t, i) => (t ? [] : [i]))
  const at = free[Math.floor(s.any() * free.length)], tile = { id: ++s.count, value: s.any() < 0.9 ? 2 : 4 }
  s.cells[at] = tile
  return { ...tile, at }
}

export function newGame(cfg, any = Math.random, size = cfg.size || 4) {
  const s = { cfg, any, size, count: 0, cells: Array(size * size).fill(null), score: 0, past: [], reached: false, moves: 0, ms: 0 }
  spawn(s); spawn(s)
  return s
}

export const most = (s) => s.cells.reduce((m, t) => Math.max(m, t?.value ?? 0), 2)

export function move(s, dir) {
  const n = s.size, [dx, dy] = DIRS[dir], cells = Array(n * n).fill(null), slides = [], made = []
  for (let line = 0; line < n; line++) {
    // From the side the tiles go to, back to the other one.
    let put = 0, wait = null
    for (let i = 0; i < n; i++) {
      const place = (k) => { const a = dx + dy > 0 ? n - 1 - k : k; return dx ? line * n + a : a * n + line }
      const from = place(i), tile = s.cells[from]
      if (!tile) continue
      if (wait && wait.value === tile.value) {
        const to = place(put - 1), sum = { id: ++s.count, value: tile.value * 2 }
        slides.push({ ...tile, from, to })
        cells[to] = sum; made.push({ ...sum, at: to }); wait = null
      } else {
        const to = place(put++)
        slides.push({ ...tile, from, to })
        cells[to] = wait = tile
      }
    }
  }
  if (!made.length && slides.every((t) => t.from === t.to)) return null
  s.past = [{ cells: s.cells, score: s.score }, ...s.past].slice(0, Math.max(0, s.cfg.undoBudget ?? 5))
  s.cells = cells
  s.moves++
  const won = made.reduce((sum, t) => sum + t.value, 0), fresh = spawn(s)
  s.score += won
  const reached = !s.reached && most(s) >= (s.cfg.target || 2048)
  s.reached ||= reached
  return { slides, made, fresh, won, reached }
}

export function undo(s) {
  if (!s.past.length) return false
  const [{ cells, score }, ...past] = s.past
  Object.assign(s, { cells, score, past })
  return true
}

const values = (cells) => cells.map((t) => t?.value ?? 0)
export const pack = (s) => ({ size: s.size, cells: values(s.cells), score: s.score, moves: s.moves, ms: Math.round(s.ms), reached: s.reached, past: s.past.map((p) => ({ cells: values(p.cells), score: p.score })) })

export function unpack(kept, cfg, any = Math.random) {
  const n = kept?.size, count = (v) => Number.isInteger(v) && v >= 0
  const fits = (p) => Array.isArray(p?.cells) && p.cells.length === n * n && count(p.score) && p.cells.some(Boolean) && p.cells.every((v) => v === 0 || (count(v) && v > 1 && Number.isInteger(Math.log2(v))))
  if (!(n >= 3 && n <= 6) || !fits(kept) || !Array.isArray(kept.past) || !kept.past.every(fits)) return null
  const moves = count(kept.moves) ? kept.moves : 0
  // A game from before the time was kept: half a second for each move.
  const s = { cfg, any, size: n, count: 0, score: kept.score, moves, ms: count(kept.ms) ? kept.ms : moves * 500, reached: Boolean(kept.reached) }
  const tiles = (cells) => cells.map((value) => (value ? { id: ++s.count, value } : null))
  s.cells = tiles(kept.cells)
  s.past = kept.past.slice(0, Math.max(0, cfg.undoBudget ?? 5)).map((p) => ({ cells: tiles(p.cells), score: p.score }))
  return s
}

export function stuck({ cells, size: n }) {
  return cells.every((t, i) => t && !((i + 1) % n && cells[i + 1]?.value === t.value) && !(cells[i + n]?.value === t.value))
}
