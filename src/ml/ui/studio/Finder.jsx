// "Find good settings for me": the small search of core/tune.js in the worker. Every try appears as it is done: its score, and how
// much the score changes from part to part of the table. The best is marked; a press on a try takes its settings.
import { useEffect, useRef, useState } from 'react'
import { Button } from '../../../components/ui'
import { startSearch } from '../../core/client.js'
import { SCORES } from '../../core/metrics.js'
import { valuesOf } from '../../core/tune.js'
import { shown } from '../parts/Param'
import { percent } from '../parts/percent'
import { plural } from './facts.js'
import { sampleOf } from './sample.js'

const MOST = 18, ROWS = 2000, SECONDS = 60
const text = (p, v) => (p.kind === 'switch' ? (v ? 'on' : 'off') : p.kind === 'choice' ? p.choices.find(([id]) => id === v)?.[1] ?? v : shown(v))

export default function Finder({ plan, settings }) {
  const { slug, way, params, model, seed } = plan, run = useRef(null)
  const [s, set] = useState({ state: 'idle', tries: [], of: 0, best: null, at: null, score: null, error: null })
  const tried = settings.filter((p) => p.kind !== 'switch').slice(0, 3), base = useRef(params)
  useEffect(() => () => run.current?.drop(), [])

  const begin = () => {
    let data
    try { data = sampleOf(plan.numbers().data, Math.min(ROWS, model.needs?.rows?.[1] ?? ROWS), seed) } catch (e) { set((o) => ({ ...o, state: 'failed', error: e.message })); return }
    run.current?.drop()
    base.current = params
    const grid = Object.fromEntries(tried.map((p) => [p.id, valuesOf(p, tried.length > 2 ? 3 : tried.length > 1 ? 4 : 9)]))
    set({ state: 'running', tries: [], of: 0, best: null, at: null, score: null, error: null })
    run.current = startSearch(slug, { data, grid, most: MOST, k: 3, params, way, seed, budget: { ms: SECONDS * 1000 } }, {
      onTry: (now) => set((o) => ({ ...o, of: now.of, tries: [...o.tries, now], best: now.best })),
      onResult: (r) => { set((o) => ({ ...o, state: 'done', score: r.score, best: r.best ?? o.best, stopped: r.stopped })); if (r.best) plan.set(r.best.params) },
      onError: (e) => set((o) => ({ ...o, state: 'failed', error: e.message })),
    })
  }
  const score = SCORES[s.score ?? { regression: 'r2', classification: 'accuracy', clustering: 'silhouette' }[plan.task]], show = (v) => (score?.form === 'percent' ? percent(v) : shown(v))
  const good = s.tries.filter((t) => Number.isFinite(t.mean)), low = Math.min(...good.map((t) => t.mean - t.deviation)), high = Math.max(...good.map((t) => t.mean + t.deviation)), span = high - low || 1
  const y = (v) => 8 + (1 - (v - low) / span) * 104, now = s.at !== null ? s.tries[s.at] : s.best, isBest = (t) => s.best && JSON.stringify(t.params) === JSON.stringify(s.best.params)
  const nowText = now && tried.map((p) => `${p.label} ${text(p, now.params[p.id])}`).join(', ')

  return (
    <div className="ml-well mlst-finder">
      <p className="ml-small">It tries up to {MOST} settings. For each one the rows are split three times into a part to learn from and a part to test on, so luck counts less.</p>
      {s.state !== 'idle' && (
        <div className="mlst-tries" role="group" aria-label={`${plural(s.tries.length, 'try', 'tries')} of ${s.of || MOST}`}>
          {Array.from({ length: Math.max(s.of || MOST, s.tries.length) }, (_, i) => {
            const t = s.tries[i]
            if (!t || !Number.isFinite(t.mean)) return <span key={i} className="mlst-try" data-empty />
            return (
              <Button key={i} variant="bare" className="mlst-try" data-best={isBest(t) || undefined} aria-pressed={s.at === i} aria-label={`${tried.map((p) => `${p.label} ${text(p, t.params[p.id])}`).join(', ')}: ${show(t.mean)}${isBest(t) ? ', the best' : ''}`}
                onPointerEnter={() => set((o) => ({ ...o, at: i }))} onPointerLeave={() => set((o) => ({ ...o, at: null }))} onFocus={() => set((o) => ({ ...o, at: i }))} onBlur={() => set((o) => ({ ...o, at: null }))} onClick={() => plan.set(t.params)}>
                <i style={{ top: y(t.mean + t.deviation), height: Math.max(2, y(t.mean - t.deviation) - y(t.mean + t.deviation)) }} /><b style={{ top: y(t.mean) }} />
              </Button>
            )
          })}
        </div>
      )}
      {now && <p className="mlst-found" aria-live="polite"><b className="ml-num">{show(now.mean)}</b> <span>{score?.label ? `${score.label} ` : ''}with {nowText}{isBest(now) ? '. The best so far.' : '.'}</span></p>}
      {s.state === 'done' && <p className="ml-small">{s.stopped === 'time' ? 'The minute is over. ' : ''}The best settings are set above. Press a try to take its settings instead.</p>}
      {s.error && <p className="ml-small" role="alert">{s.error}</p>}
      <div className="mlst-row">
        {s.state === 'running' ? <Button className="!min-h-[44px]" onClick={() => run.current?.stop()}>Stop the search</Button> : <Button variant="tonal" className="!min-h-[44px]" disabled={!tried.length || !!plan.progress} onClick={begin}>{s.state === 'idle' ? 'Start the search' : 'Search again'}</Button>}
        {s.state === 'done' && <Button className="!min-h-[44px]" onClick={() => plan.set(base.current)}>Back to my settings</Button>}
        {s.state === 'running' && <span className="ml-small ml-num">{s.tries.length} of {s.of || MOST}</span>}
      </div>
    </div>
  )
}
