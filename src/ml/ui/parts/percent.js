/** 0.985 → 98.5%. Never 100% when something is missing, and never 0% when there is something. */
export function percent(v, digits = 1) {
  if (!Number.isFinite(v)) return 'unknown'
  const p = v * 100, by = 10 ** digits, r = Math.round(p * by) / by
  if (r >= 100 && v < 1) return `${(100 - 1 / by).toFixed(digits)}%`
  if (r <= 0 && v > 0) return `under ${1 / by}%`
  return `${Math.abs(p) >= 10 && Math.abs(r - Math.round(r)) < 1e-9 ? Math.round(r) : r}%`
}
