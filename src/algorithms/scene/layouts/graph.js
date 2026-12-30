// Where the nodes of a graph stand when nobody said so. Nodes come to rest as far
// apart as the number of edges between them; of a few starts the tidiest wins:
// fewest crossings, no node on an edge of others. The same graph always gets the
// same picture.
const known = new Map()

export function place(n, edges, aspect = 1.6) {
  const key = `${n}|${edges.map(([a, b]) => `${a},${b}`).join(' ')}|${aspect.toFixed(1)}`
  if (!known.has(key)) known.set(key, settle(n, edges, aspect))
  return known.get(key)
}

function settle(n, edges, aspect) {
  if (n < 2) return Array.from({ length: n }, () => [0, 0])
  const hop = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)))
  for (const [a, b] of edges) if (a !== b) hop[a][b] = hop[b][a] = 1
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) hop[i][j] = Math.min(hop[i][j], hop[i][k] + hop[k][j])
  const far = Math.max(1, ...hop.flat().filter(Number.isFinite))
  const want = hop.map((r) => r.map((d) => (Number.isFinite(d) ? d : far + 0.6)))
  let best = null, least = Infinity
  for (let start = 0; start < 14; start++) {
    const turn = 1 + (start % Math.max(1, n - 1))
    let at = Array.from({ length: n }, (_, i) => {
      const a = (2 * Math.PI * ((i * (coprime(turn, n) ? turn : 1) + start * 0.31) % n)) / n + start * 0.4
      return [Math.cos(a) * far * 0.6 * Math.sqrt(aspect), Math.sin(a) * far * 0.6]
    })
    for (let round = 0; round < 90; round++) {
      at = at.map(([x, y], i) => {
        let sx = 0, sy = 0, sum = 0
        for (let j = 0; j < n; j++) {
          if (j === i) continue
          const d = want[i][j], w = 1 / (d * d), dx = x - at[j][0], dy = y - at[j][1], l = Math.hypot(dx, dy) || 0.01
          sx += w * (at[j][0] + (d * dx) / l); sy += w * (at[j][1] + (d * dy) / l); sum += w
        }
        return [sx / sum, sy / sum]
      })
    }
    at = level(at)
    const cost = untidy(at, edges, want)
    if (cost < least - 1e-6) { least = cost; best = at }
  }
  return best
}
const coprime = (a, b) => (b ? coprime(b, a % b) : a === 1)

// Turned so that the longest side lies flat, and the first node is on the left and high.
function level(at) {
  const n = at.length, mx = at.reduce((s, q) => s + q[0], 0) / n, my = at.reduce((s, q) => s + q[1], 0) / n
  let xx = 0, xy = 0, yy = 0
  for (const [x, y] of at) { xx += (x - mx) ** 2; yy += (y - my) ** 2; xy += (x - mx) * (y - my) }
  const a = 0.5 * Math.atan2(2 * xy, xx - yy), c = Math.cos(a), s = Math.sin(a)
  let out = at.map(([x, y]) => [(x - mx) * c + (y - my) * s, -(x - mx) * s + (y - my) * c])
  if (out[0][0] > 0) out = out.map(([x, y]) => [-x, y])
  if (out[0][1] > 0) out = out.map(([x, y]) => [x, -y])
  return out
}

function untidy(at, edges, want) {
  let cost = 0
  const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]))
  edges.forEach(([a, b], i) => {
    for (const [c, d] of edges.slice(i + 1)) {
      if (a === c || a === d || b === c || b === d) continue
      if (side(at[a], at[b], at[c]) !== side(at[a], at[b], at[d]) && side(at[c], at[d], at[a]) !== side(at[c], at[d], at[b])) cost += 1
    }
    at.forEach((q, k) => {
      if (k === a || k === b) return
      const dx = at[b][0] - at[a][0], dy = at[b][1] - at[a][1], l = dx * dx + dy * dy || 1
      const t = Math.max(0, Math.min(1, ((q[0] - at[a][0]) * dx + (q[1] - at[a][1]) * dy) / l))
      const d = Math.hypot(q[0] - at[a][0] - t * dx, q[1] - at[a][1] - t * dy)
      if (d < 0.36) cost += 4 * (0.36 - d) + 1
    })
  })
  at.forEach((p, i) => at.forEach((q, j) => { if (j > i) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); cost += 0.02 * (d - want[i][j]) ** 2 / want[i][j] ** 2 + (d < 0.6 ? (0.6 - d) * 5 : 0) } }))
  return cost
}
