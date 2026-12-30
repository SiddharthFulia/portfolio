// The next step on a shortest way to the solution, [x, y] of the worker after it,
// or null when there is none or it is not found within `most` positions. Every
// step is tried in the same order (up, right, down, left), so the answer is
// always the same one. It runs in think.worker.js.
export const MOST = 200000
export default function nextStep({ grid, cols, rows, player, boxes }, most = MOST) {
  // One ring of wall around the drawing saves every check of the edge.
  const w = cols + 2, at = (x, y) => (y + 1) * w + x + 1, wall = new Uint8Array(w * (rows + 2)).fill(1), place = new Uint8Array(wall.length)
  grid.forEach((row, y) => row.forEach((c, x) => { wall[at(x, y)] = c === '#' ? 1 : 0; place[at(x, y)] = c === '.' ? 1 : 0 }))
  const ways = [-w, 1, w, -1], n = boxes.length
  // A position: the worker, then the crates from the smallest number to the largest.
  const first = [at(...player), ...boxes.map((b) => at(...b)).sort((a, b) => a - b)], text = (s) => String.fromCharCode(...s)
  const queue = [first], from = [-1], seen = new Set([text(first)])
  for (let q = 0; q < queue.length && q < most; q++) {
    const s = queue[q]
    let home = 0
    for (let i = 1; i <= n; i++) home += place[s[i]]
    if (home === n) {
      if (!q) return null
      let i = q
      while (from[i] > 0) i = from[i]
      const p = queue[i][0]
      return [(p % w) - 1, Math.floor(p / w) - 1]
    }
    for (const way of ways) {
      const to = s[0] + way
      if (wall[to]) continue
      let next
      const box = s.indexOf(to, 1)
      if (box < 0) { next = s.slice(); next[0] = to } else {
        const far = to + way
        if (wall[far] || s.indexOf(far, 1) >= 0) continue
        next = s.slice(); next[0] = to
        // Keep them in order: the pushed one moves up or down the row.
        let i = box
        while (i < n && next[i + 1] < far) { next[i] = next[i + 1]; i++ }
        while (i > 1 && next[i - 1] > far) { next[i] = next[i - 1]; i-- }
        next[i] = far
      }
      const k = text(next)
      if (seen.has(k)) continue
      seen.add(k); queue.push(next); from.push(q)
    }
  }
  return null
}
