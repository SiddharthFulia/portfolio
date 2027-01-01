// The rounds of a run that sends its curves only: how many there are, how many are over, and what share was right after each.
const HELD = 0.2, LEAST = 400, BARS = 40 // rows kept back for the test; pictures a mean is made of at least; bars that fit beside the curve

/**
 * What is known before the first report: { rounds, per (steps of one), of: 'aside' | 'own' | null, aside (rows) }, or null for a run without rounds.
 * 'aside': measured after every round on rows kept aside. 'own': the mean over the batches of a round, so on rows it learns from.
 */
export function planOfRounds({ model, params = {}, way, rows, large, task }) {
  const has = (id) => model?.params?.some((p) => p.id === id && (!p.ways || p.ways.includes(way))), rounds = params.rounds
  if (large || !has('rounds') || !has('size') || !(rounds > 0) || !(rows > 0)) return null
  const learns = rows - Math.round(rows * HELD), aside = has('aside') ? Math.round(learns * params.aside) : 0, per = Math.ceil((learns - aside) / params.size)
  if (per < 2) return null // every step sees all rows: then steps are counted, not rounds
  const seen = Math.min(per, 400 / rounds) * params.size // a run reports about 400 batches
  return { rounds, per, aside, of: task !== 'classification' ? null : aside ? 'aside' : seen >= LEAST ? 'own' : null }
}

/** At frame `at`: { rounds, over, now (the one that runs), shares: [after round 1, …], null where nothing is known }. */
export function roundsAt(plan, frames, at) {
  const { per, of } = plan, last = frames[Math.min(at, frames.length - 1)], step = last?.step ?? 0, sums = []
  const rounds = last?.of > 0 ? Math.min(plan.rounds, Math.max(1, Math.ceil(last.of / per))) : plan.rounds, over = Math.min(rounds, Math.floor(step / per)) // a run whose time is short has fewer
  for (let i = 0; i <= at && i < frames.length; i++) {
    const { step: s, values: v } = frames[i]
    if (v?.right === undefined || !of) continue
    const r = of === 'aside' ? Math.round(s / per) - 1 : Math.ceil(s / per) - 1
    if (r < 0 || (of === 'aside' && v.held === undefined)) continue
    if (of === 'aside' || !sums[r]) sums[r] = { sum: v.right, n: 1 }; else { sums[r].sum += v.right; sums[r].n++ }
  }
  return { rounds, over, now: Math.min(rounds, over + 1), shares: Array.from({ length: over }, (_, r) => (sums[r] ? sums[r].sum / sums[r].n : null)) }
}

/** One bar a round, or a few rounds in one when they are many: [{ share, done: 0 to 1 }]. */
export function barsOf({ rounds, over, shares }) {
  const each = Math.ceil(rounds / BARS)
  return Array.from({ length: Math.ceil(rounds / each) }, (_, b) => { const from = b * each, to = Math.min(rounds, from + each), done = Math.max(0, Math.min(over, to) - from) / (to - from); return { done, share: shares.slice(from, to).findLast((v) => v !== null) ?? null } })
}
