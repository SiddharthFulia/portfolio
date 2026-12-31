// What the layouts share. A layout turns the state of a view into shapes with
// plain numbers; Canvas.jsx draws them and moves them from step to step.
//
//   plan(states, W, look, rows)  what stays the same over all steps: sizes, scales, h.
//                          `rows` are the states of all rows in the picture
//   draw(state, plan)      the shapes of one step. names.js finds room for the names
//
// Shape: { k key, t type, v numbers that move, text, tone, … }
//   cell  [x, y, w, h]          a box, x y is its corner
//   node  [x, y, r]             a circle with its middle
//   edge  [x1, y1, x2, y2, bend]
//   band  [x, y, w, h]          a soft field behind things
//   tag   [x, y]                a name with a tip that points up at x y, in a mono font
//   text  [x, y]
//   pill  [x, y]                a number on a line, on a ground of its own
import { word } from '../words.js'

export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const CHAR = 0.6 // width of a letter of the mono font, in em
export const wide = (text, size = 14) => String(text).length * size * CHAR
export const most = (list, f) => list.reduce((m, x) => Math.max(m, f(x)), 0)
export const longest = (values) => most(values, (v) => word(v).length)

/** id → tone, from { now: [ids], good: [ids] }. The later one wins. */
export function tones(tone = {}) {
  const of = new Map()
  for (const [name, ids] of Object.entries(tone)) for (const id of ids ?? []) of.set(Array.isArray(id) ? id.join() : String(id), name)
  return (id) => of.get(String(id))
}

/** Pointers that stand at the same place go below each other: [name, place, lane]. With a
    `scale` so do those that are too near for two names, seen that none may leave the picture. */
export function lanes(at = {}, scale) {
  const half = (name) => wide(name, 13) / 2, spot = (name, i) => clamp(scale.at(i), half(name) + 1, scale.w - half(name) - 1)
  const out = []
  for (const [name, i] of Object.entries(at)) {
    if (i === null || i === undefined) continue
    const meets = ([other, j]) => (scale ? half(name) + half(other) + 3 - Math.abs(spot(name, i) - spot(other, j)) > Math.min(half(name), half(other)) : String(i) === String(j))
    let lane = 0
    while (out.some((o) => o[2] === lane && meets(o))) lane++
    out.push([name, i, lane])
  }
  return out
}
export const laneCount = (states, scale) => most(states, (s) => most(lanes(s.at, scale), ([, , l]) => l + 1))

export const TAG = 23 // height of one line of pointer names

/** The size at which `letters` fit into a box of that width, never above `size`. */
export const fitting = (size, letters, width) => Math.min(size, (width - 7) / (letters * CHAR))

/** Room for a word beside each place, clear of lines, numbers, other places and the words
    before it: the first way of `order` with the least in its way.
      spots   [{ x, y, r, half, first }], half the width of the word, `first` is tried before all
      busy    shapes of the picture
      → [{ way, dx, dy, start, end }] from the middle of the place to the line of the word */
export function beside(spots, busy, { w, h = Infinity, order = ['below', 'above', 'right', 'left'], size = 12.5 }) {
  const dots = busy.filter((s) => s.t === 'edge').flatMap(({ v: [x1, y1, x2, y2, bend = 0] }) => {
    const d = Math.hypot(x2 - x1, y2 - y1) || 1, n = Math.ceil(d / 4)
    return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, out = bend * 3 * t * (1 - t); return [x1 + (x2 - x1) * t + ((y2 - y1) / d) * out, y1 + (y2 - y1) * t - ((x2 - x1) / d) * out, 1] })
  })
  const rounds = [...busy.filter((s) => s.t === 'pill').map(({ v, text }) => [v[0], v[1], 10 + Math.max(0, wide(text, 13) / 2 - 7)]), ...spots.map((q) => [q.x, q.y, q.r])]
  const words = []
  return spots.map(({ x, y, r, half, first }) => {
    const near = r * 0.7 + 2
    const ways = {
      below: { dx: 0, dy: r + 14 }, above: { dx: 0, dy: -r - 6 }, right: { dx: r + 5, dy: 4.5, start: true }, left: { dx: -r - 5, dy: 4.5, end: true },
      aboveRight: { dx: near, dy: -near, start: true }, aboveLeft: { dx: -near, dy: -near, end: true }, belowRight: { dx: near, dy: near + 9, start: true }, belowLeft: { dx: -near, dy: near + 9, end: true },
      farAbove: { dx: 0, dy: -r - 13 }, farBelow: { dx: 0, dy: r + 21 }, farRight: { dx: r + 13, dy: 4.5, start: true }, farLeft: { dx: -r - 13, dy: 4.5, end: true },
    }
    const box = ({ dx, dy, start, end }) => { const a = x + dx - (start ? 0 : end ? 2 * half : half), foot = y + dy + 1; return [a, foot - size * 0.8, a + 2 * half, foot] }
    const cost = (way) => {
      const [a, head, b, foot] = box(way)
      const meets = ([X, Y, R]) => Math.hypot(X - Math.max(a, Math.min(b, X)), Y - Math.max(head, Math.min(foot, Y))) < R + 1
      const covered = words.filter((q) => a < q[2] + 2 && b > q[0] - 2 && head < q[3] + 1 && foot > q[1] - 1).length
      return (a < 1 || b > w - 1 || head < 0 || foot > h ? 1000 : 0) + (rounds.filter(meets).length + covered) * 50 + dots.filter(meets).length
    }
    const best = (first ? [first, ...order] : order).reduce((a, b) => (cost(ways[b]) < cost(ways[a]) ? b : a))
    words.push(box(ways[best]))
    return { way: best, ...ways[best] }
  })
}

/** From the rim of one circle to the rim of another. */
export function between(a, b, ra, rb = ra) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1
  return [a.x + (dx / d) * ra, a.y + (dy / d) * ra, b.x - (dx / d) * rb, b.y - (dy / d) * rb]
}
