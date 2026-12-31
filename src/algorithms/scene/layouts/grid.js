// A grid, a table of dynamic programming or a board:
//   { rows: [[…]], top: [names], left: [names], tone: { now: [[r, c]] }, arrows: [[[r, c], [r, c]]] }
// look  "table" (default)   "map": "#" is a wall   "board": chequered, "Q" is a queen
import { word } from '../words.js'
import { CHAR, clamp, fitting, longest, most, tones } from './parts.js'

export const grid = {
  plan(states, W, { look = 'table' } = {}) {
    const cols = Math.max(1, most(states, (s) => most(s.rows, (r) => r.length)))
    const lines = Math.max(1, most(states, (s) => s.rows.length))
    const names = states.flatMap((s) => s.left ?? [])
    const left = names.length ? longest(names) * 8 + 12 : 0
    const top = states.some((s) => s.top) ? 22 : 2
    const gap = look === 'board' ? 0 : look === 'map' ? 2 : 3
    const letters = Math.max(1, longest(states.flatMap((s) => s.rows.flat()))), least = Math.max(look === 'board' ? 30 : 26, letters * 7.6 + 8)
    const size = clamp((W - left - (cols - 1) * gap) / cols, least, Math.max(least, look === 'board' ? 52 : 44))
    const tall = look === 'table' ? clamp(size, 28, lines > 8 ? 34 : 38) : size
    const total = left + cols * size + (cols - 1) * gap
    // Names above narrow columns get a little smaller, so that they stay apart.
    const head = clamp((size + gap - 3) / (Math.max(1, longest(states.flatMap((s) => s.top ?? []))) * CHAR), 11, 13)
    const w = Math.max(W, total)
    return { w, look, head, left: (w - total) / 2 + left, side: left, top, size, tall, gap, font: fitting(clamp(size * 0.42, 12, 15), letters, size), h: top + lines * (tall + gap) + 4 }
  },
  draw(s, p) {
    const tone = tones(s.tone), out = []
    const x = (c) => p.left + c * (p.size + p.gap), y = (r) => p.top + r * (p.tall + p.gap)
    const now = (s.tone?.now ?? [])
    s.top?.forEach((name, c) => out.push({ k: `t${c}`, t: 'text', text: word(name), size: p.head, strong: now.some((q) => q[1] === c), v: [x(c) + p.size / 2, p.top - 7] }))
    s.left?.forEach((name, r) => out.push({ k: `l${r}`, t: 'text', text: word(name), size: 13, end: true, strong: now.some((q) => q[0] === r), v: [p.left - 9, y(r) + p.tall / 2 + 4.5] }))
    s.rows.forEach((cells, r) => cells.forEach((value, c) => {
      const wall = p.look === 'map' && value === '#'
      const queen = p.look === 'board' && value === 'Q'
      out.push({
        k: `${r},${c}`, t: 'cell', tone: tone(`${r},${c}`), size: p.font, v: [x(c), y(r), p.size, p.tall], queen,
        text: wall || queen || (p.look !== 'table' && value === '.') ? '' : word(value),
        ground: wall ? 'wall' : p.look === 'board' ? ((r + c) % 2 ? 'dark' : 'light') : undefined, flat: p.look === 'board',
      })
    }))
    s.arrows?.forEach(([a, b], n) => {
      const from = { x: x(a[1]) + p.size / 2, y: y(a[0]) + p.tall / 2 }, to = { x: x(b[1]) + p.size / 2, y: y(b[0]) + p.tall / 2 }
      const dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy) || 1, off = Math.min(p.size, p.tall) * 0.36
      out.push({ k: `a${n}`, t: 'edge', tone: 'now', arrow: true, v: [from.x + (dx / d) * off, from.y + (dy / d) * off, to.x - (dx / d) * off, to.y - (dy / d) * off, d > p.size * 1.8 ? 16 : 0] })
    })
    return out
  },
}
