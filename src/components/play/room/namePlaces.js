const LINE = 28, WIDE = 110, EDGE = 4 // px: a line of names, a name that can be read, room at the sides

/**
 * Where the names go over the heads: spots [{ x, y }] in parts of a picture of w by h px.
 * Heads close together: the names stand in two or three lines, each over its own
 * head and over the names beside it in the lines below. None is wider than its place,
 * and at the sides of the picture they move inwards (--side, room.css).
 */
export default function namePlaces(spots, w, h) {
  const row = spots.map((_, i) => i).sort((a, b) => spots[a].x - spots[b].x)
  const gap = Math.min(...row.slice(1).map((i, n) => (spots[i].x - spots[row[n]].x) * w))
  const lines = Math.min(3, Math.max(1, Math.ceil(WIDE / gap))), foot = []
  for (let l = 0; l < lines; l++) for (let n = l; n < row.length; n += lines) {
    const beside = row.slice(Math.max(0, n - lines + 1), n + lines).filter((i) => i in foot).map((i) => foot[i] - LINE)
    foot[row[n]] = Math.max(LINE * (lines - l) + 6, Math.min(spots[row[n]].y * h, ...beside))
  }
  return spots.map(({ x }, i) => {
    const left = x * w - EDGE, right = w - x * w - EDGE, most = Math.min(lines * gap - EDGE, Math.min(left, right) + (lines * gap) / 2)
    return { left: `${x * 100}%`, top: foot[i], maxWidth: row.length > 1 ? `min(9.5rem, ${Math.floor(most)}px)` : undefined, '--side': `min(max(-50%, ${-left}px), calc(${right}px - 100%))` }
  })
}
