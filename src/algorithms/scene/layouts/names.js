// A name belongs to its place and still has to be read. Names at the edge of a picture
// move inwards, neighbours make way for each other, and a name that is wider than its
// band stands above it. The numbers this adds move from step to step like all others:
//   tag   [x, y, how far the name stands beside its place, and the foot of the tip, which leans]
//   band  [x, y, w, h, place of the name in the band, and of its line]
import { clamp, wide } from './parts.js'

export const TAG_SIZE = 13, BAND_SIZE = 12.5
const BETWEEN = 7, CAP = 20

/** Moves names of one line as little as possible, short ones less than long ones. */
function spread(names, w) {
  names.sort((a, b) => a.x - b.x)
  let sum = 0
  const from = names.map((q, i) => (sum += i ? names[i - 1].half + q.half + BETWEEN : 0))
  const groups = []
  names.forEach((q, i) => {
    let g = { at: q.x - from[i], pull: 1 / q.half, n: 1 }
    while (groups.length && groups.at(-1).at > g.at) {
      const a = groups.pop(), pull = a.pull + g.pull
      g = { at: (a.at * a.pull + g.at * g.pull) / pull, pull, n: a.n + g.n }
    }
    groups.push(g)
  })
  const low = names[0].half + 1, high = Math.max(low, w - 1 - names.at(-1).half - from.at(-1))
  groups.flatMap((g) => Array(g.n).fill(clamp(g.at, low, high))).forEach((at, i) => { names[i].x = at + from[i] })
}

export function withNames(shapes, w) {
  const lines = new Map()
  for (const s of shapes) if (s.t === 'tag') { const y = Math.round(s.v[1]); lines.set(y, [...(lines.get(y) ?? []), { s, x: s.v[0], half: Math.max(4, wide(s.text, TAG_SIZE) / 2) }]) }
  const beside = new Map()
  for (const names of lines.values()) { spread(names, w); for (const q of names) { const by = q.x - q.s.v[0]; beside.set(q.s, [by, clamp(0, by - q.half + 4, by + q.half - 4)]) } }
  return shapes.map((s) => {
    if (s.t === 'tag') return { ...s, v: [...s.v, ...beside.get(s)] }
    if (s.t !== 'band') return s
    const [x, y, bw, h] = s.v, long = wide(s.text ?? '', BAND_SIZE)
    if (long + 18 <= bw || !s.text) return { ...s, v: [x, y, bw, h, 9, 14] }
    return { ...s, v: [x, y + CAP, bw, h - CAP, clamp(x + (bw - long) / 2, 1, Math.max(1, w - 1 - long)) - x, 14 - CAP] }
  })
}
