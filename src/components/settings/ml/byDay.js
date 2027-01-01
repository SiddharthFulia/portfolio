// The days of GET /api/admin/ml as the chart wants them: every day of the time, also those on which
// nobody trained anything, and what stands beside it. No JSX: scripts/ml/test-owner.mjs counts after it.
const DAY = 864e5
const day = (at) => new Date(at).toISOString().slice(0, 10)
const wrong = (ending) => ending !== 'done' && ending !== 'stopped'

/** rows: { day, model, lane, ending, runs, ms, waitedMs, memory, temperature } */
export function daysOf(rows, span, now = Date.now()) {
  const by = new Map(Array.from({ length: span }, (_, i) => { const d = day(now - (span - 1 - i) * DAY); return [d, { day: d, runs: 0, seconds: 0, failed: 0 }] }))
  const all = { runs: 0, seconds: 0, failed: 0, waitedMs: 0, server: 0, gpu: 0, serverSeconds: 0, gpuSeconds: 0, memory: 0, temperature: null }, models = new Map()
  for (const r of rows) {
    const d = by.get(r.day)
    if (!d) continue
    for (const sum of [d, all]) { sum.runs += r.runs; sum.seconds += r.ms / 1000; if (wrong(r.ending)) sum.failed += r.runs }
    all.waitedMs += r.waitedMs ?? 0; all[r.lane] += r.runs; all[`${r.lane}Seconds`] += r.ms / 1000
    if (r.lane === 'server') all.memory = Math.max(all.memory, r.memory ?? 0)
    if (r.temperature != null) all.temperature = Math.max(all.temperature ?? 0, r.temperature)
    models.set(r.model, (models.get(r.model) ?? 0) + r.runs)
  }
  return { days: [...by.values()], all, models: [...models].map(([model, runs]) => ({ model, runs })).sort((a, b) => b.runs - a.runs || (a.model < b.model ? -1 : 1)) }
}
