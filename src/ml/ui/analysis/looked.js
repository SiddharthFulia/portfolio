// lookAt of a table, once for each table, in pieces: the page before the training and the report use the same one.
import { lookAt } from '../../core/analysis.js'
import { someRows } from '../../core/fit.js'

const known = new WeakMap()
export function* looked(data) {
  const key = data.X
  if (!known.has(key)) known.set(key, yield* lookAt(data))
  return known.get(key)
}

/** The columns of a small picture, split by the classes of the answer: [counts for each class] over the same places. */
export function splitOf(c, { X, y, n, d, classes }) {
  const k = classes?.length ?? 0, class_ = c.kind === 'class', { edges } = c.shape ?? {}, m = class_ ? Math.min(40, c.counts.length) : edges.length - 1
  if (!y || k < 2 || k > 5 || !c.n) return null
  const out = Array.from({ length: k }, () => new Float64Array(m)), wide = class_ ? 1 : (edges[m] - edges[0]) / m || 1
  for (const i of someRows(n, 20000)) {
    const v = X[i * d + c.j], g = out[y[i]], b = class_ ? v : Math.min(m - 1, Math.floor((v - edges[0]) / wide))
    if (g && b >= 0 && b < m) g[b]++
  }
  return out
}
