const LINE = 28, WIDE = 110, EDGE = 4 // px: a line of names, a name that can be read, room at the sides

/**
 * Where the names go in a picture of w by h px; heads: see stage/headAt.js.
 * Heads close together: the names stand in two or three lines, each over its own
 * head, over every face it reaches and over the names beside it in the lines below.
 * None is wider than its place, and at the sides they move inwards (--side, room.css).
 */
export default function namePlaces(heads, w, h) {
  const row = heads.map((_, i) => i).sort((a, b) => heads[a].x - heads[b].x), X = heads.map((p) => p.x * w)
  const gap = Math.min(...row.slice(1).map((i, n) => X[i] - X[row[n]])), lines = Math.min(3, Math.max(1, Math.ceil(WIDE / gap)))
  const foot = [], most = []
  row.forEach((i, n) => {
    const next = Math.min(...[n - lines, n + lines].filter((k) => k in row).map((k) => Math.abs(X[row[k]] - X[i]))) // in the same line
    most[i] = Math.min(152, w - 2 * EDGE, next - EDGE, Math.min(X[i], w - X[i]) - EDGE + next / 2)
  })
  for (let l = 0; l < lines; l++) for (let n = l; n < row.length; n += lines) {
    const i = row[n], half = Math.min(most[i], WIDE) / 2, middle = Math.min(Math.max(X[i], EDGE + half), w - EDGE - half)
    const faces = heads.filter((p, k) => k !== i && Math.abs(X[k] - middle) < half + p.half * w).map((p) => p.brow * h)
    const beside = row.slice(Math.max(0, n - lines + 1), n + lines).filter((k) => k in foot).map((k) => foot[k] - LINE)
    foot[i] = Math.max(LINE * (lines - l) + 6, Math.min(heads[i].y * h, ...faces, ...beside))
  }
  return heads.map((_, i) => ({ left: X[i], top: foot[i], maxWidth: Math.floor(most[i]), '--side': `min(max(-50%, ${EDGE - X[i]}px), calc(${w - X[i] - EDGE}px - 100%))` }))
}
