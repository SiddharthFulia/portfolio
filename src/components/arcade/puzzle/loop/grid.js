// The board both loop puzzles are drawn on: points in rows and columns, each
// joined to its neighbours. Slitherlink's points are the dots, Masyu's are the
// middles of the cells. A mark per edge: 0 empty, 1 line, 2 cross.
export const LINE = 1, CROSS = 2
export const UP = 0, RIGHT = 1, DOWN = 2, LEFT = 3
export const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]]

const cache = {}
export function grid(rows, cols) {
  const name = `${rows}x${cols}`
  if (cache[name]) return cache[name]
  const across = rows * (cols - 1) // the horizontal edges come first
  const ends = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols - 1; c++) ends.push([r * cols + c, r * cols + c + 1])
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols; c++) ends.push([r * cols + c, (r + 1) * cols + c])
  // out[v][d]: the edge that leaves point v in direction d, or -1 at the border.
  const out = Array.from({ length: rows * cols }, (_, v) => {
    const r = Math.floor(v / cols), c = v % cols
    return [r ? across + (r - 1) * cols + c : -1, c < cols - 1 ? r * (cols - 1) + c : -1, r < rows - 1 ? across + r * cols + c : -1, c ? r * (cols - 1) + c - 1 : -1]
  })
  return (cache[name] = { rows, cols, ends, out, points: rows * cols, size: ends.length })
}

export const across = (g, e, v) => (g.ends[e][0] === v ? g.ends[e][1] : g.ends[e][0])

// What the lines look like right now: how many meet at each point, every closed
// ring (its points in order), and whether they are exactly one loop and no more.
export function trace(g, marks) {
  const degree = new Uint8Array(g.points)
  let lines = 0
  for (let e = 0; e < g.size; e++) if (marks[e] === LINE) { degree[g.ends[e][0]]++; degree[g.ends[e][1]]++; lines++ }
  const rings = [], seen = new Uint8Array(g.points)
  for (let v = 0; v < g.points; v++) {
    if (seen[v] || degree[v] !== 2) continue
    const ring = []
    let at = v, came = -1
    while (degree[at] === 2 && !seen[at]) {
      seen[at] = 1
      ring.push(at)
      came = g.out[at].find((e) => e >= 0 && e !== came && marks[e] === LINE)
      at = across(g, came, at)
    }
    if (at === v && ring.length > 2) rings.push(ring)
  }
  return { degree, lines, rings, single: rings.length === 1 && rings[0].length === lines }
}

// The outline of a set of cells, as marks on the (n + 1) x (n + 1) points around them.
export function outline(n, inside) {
  const g = grid(n + 1, n + 1), has = (r, c) => r >= 0 && c >= 0 && r < n && c < n && inside[r * n + c]
  return g.ends.map(([a, b]) => {
    const r = Math.floor(a / g.cols), c = a % g.cols
    return b === a + 1 ? +(!has(r - 1, c) !== !has(r, c)) : +(!has(r, c - 1) !== !has(r, c))
  })
}
