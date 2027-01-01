// One row beside all the others: where the values of a column lie, and which columns of a row tell the most.
import * as S from './say.js'

const BINS = 16

/** Where the values of a column lie, for all rows and for each class: { lo, hi, mean, sd, all, of: [{ n, mean, counts }] }. Kept for each table. */
const spreads = new WeakMap()
export function spreadOf(data, j) {
  if (!spreads.has(data)) spreads.set(data, new Map())
  const kept = spreads.get(data)
  if (kept.has(j)) return kept.get(j)
  const { X, y, n, d, classes } = data, options = data.columns?.[j]?.kind === 'class' ? data.columns[j].classes?.map(S.shown) ?? [] : null, k = Array.isArray(classes) && y ? classes.length : 0
  let lo = Infinity, hi = -Infinity
  for (let i = 0; i < n; i++) { const v = X[i * d + j]; if (v < lo) lo = v; if (v > hi) hi = v }
  const m = options ? Math.max(1, options.length) : BINS, place = (v) => (options ? v : hi > lo ? Math.min(m - 1, Math.floor(((v - lo) / (hi - lo)) * m)) : Math.floor(m / 2)), make = () => ({ n: 0, mean: 0, sum: 0, counts: new Float64Array(m) })
  const all = make(), of = Array.from({ length: k }, make)
  const add = (g, v) => { g.n++; const e = v - g.mean; g.mean += e / g.n; g.sum += e * (v - g.mean); const b = place(v); if (b >= 0 && b < m) g.counts[b]++ }
  for (let i = 0; i < n; i++) { const v = X[i * d + j]; if (!Number.isFinite(v)) continue; add(all, v); if (k && of[y[i]]) add(of[y[i]], v) }
  const out = { lo, hi, options, all, of, sd: Math.sqrt(all.sum / Math.max(1, all.n)), at: (v) => (options ? (v + 0.5) / m : hi > lo ? (v - lo) / (hi - lo) : 0.5) }
  kept.set(j, out)
  return out
}

/** The columns of one row, the most telling first. Classes: where it looks most like the class it was taken for. Numbers: where it is most unusual. */
export function tellingColumns(f, w) {
  const { data } = f, r = f.at.rows[w.i], sure = f.k > 0
  return f.columns.map((name, j) => {
    const s = spreadOf(data, j), v = data.X[r * data.d + j], real = s.of[w.real], said = s.of[w.said]
    let pull = 0
    if (sure && real?.n && said?.n) pull = s.options ? (said.counts[v] ?? 0) / said.n - (real.counts[v] ?? 0) / real.n : s.sd > 0 ? (Math.abs(v - real.mean) - Math.abs(v - said.mean)) / s.sd : 0
    else if (!sure) pull = s.options ? 1 - (s.all.counts[v] ?? 0) / s.all.n : s.sd > 0 ? Math.abs(v - s.all.mean) / s.sd : 0
    return { j, name, v, pull: Number.isFinite(pull) ? pull : 0, s, real, said }
  }).sort((a, b) => b.pull - a.pull || a.j - b.j)
}
