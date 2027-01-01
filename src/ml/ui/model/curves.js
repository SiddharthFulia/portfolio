// The numbers of several runs as curves over the steps.

/** Every value named `key` over the steps of a run, the last one of each step. */
export function curveOf(frames, key) {
  const x = [], y = []
  for (const f of frames) { const v = f.values?.[key]; if (!Number.isFinite(v)) continue; if (x.at(-1) === f.step) y[y.length - 1] = v; else { x.push(f.step); y.push(v) } }
  return { x, y }
}
// The names of all values a run has shown. Not every one is there from the first step: before the first row is read there may be no loss.
const read = new WeakMap()
function namesIn(frames) {
  let to = read.get(frames)
  if (!to || to.count > frames.length) read.set(frames, to = { count: 0, names: new Set() })
  for (; to.count < frames.length; to.count++) for (const [name, v] of Object.entries(frames[to.count].values ?? {})) if (Number.isFinite(v)) to.names.add(name)
  return to.names
}
/** The value to compare by: the loss, or the first one that all runs have. */
export function valueOf(runs) {
  const all = runs.map((r) => namesIn(r.frames)), common = (name) => all.every((names) => names.has(name))
  return common('loss') && all.length ? 'loss' : [...(all[0] ?? [])].find(common) ?? null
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
