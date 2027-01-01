// The numbers of several runs as curves over the steps.

/** Every value named `key` over the steps of a run, the last one of each step. */
export function curveOf(frames, key) {
  const x = [], y = []
  for (const f of frames) { const v = f.values?.[key]; if (!Number.isFinite(v)) continue; if (x.at(-1) === f.step) y[y.length - 1] = v; else { x.push(f.step); y.push(v) } }
  return { x, y }
}
/** The value to compare by: the loss, or the first one that all runs have. */
export function valueOf(runs) {
  const keys = runs.map((r) => Object.keys(r.frames[0]?.values ?? {}))
  return keys[0]?.find((k) => k === 'loss' && keys.every((l) => l.includes(k))) ?? keys[0]?.find((k) => keys.every((l) => l.includes(k))) ?? null
}
/** The step from which on a curve only stays where it ends, give or take a hundredth of its way. */
export function restsAt({ x, y }) {
  const end = y.at(-1), near = (Math.max(...y) - Math.min(...y)) / 100
  let i = y.length - 1
  while (i > 0 && Math.abs(y[i - 1] - end) <= near) i--
  return x[i] ?? 0
}
/** Where the axis of several curves ends: a little after the last one has come to rest, or null where that is not much earlier than the end. */
export function endOf(lines) {
  const last = Math.max(...lines.map((l) => l.x.at(-1) ?? 0)), rest = Math.max(...lines.map(restsAt)), end = Math.max(10, Math.ceil(rest * 1.3))
  return end < last * 0.7 ? end : null
}
