// Live-updating stats strip under both the Upload and Live tabs:
// big people count + 60-sample sparkline, recognised-face chips, a
// sticky fire/smoke banner (only while an alert is <5s fresh), the
// alert timeline and a telemetry row. Pure render — all state comes
// from useSentinelFeed at page level.

import { useEffect, useRef, useState } from 'react'
import { AreaChart, Area, ResponsiveContainer, YAxis } from 'recharts'
import { TeamOutlined, FireOutlined, DashboardOutlined, SmileOutlined, AimOutlined } from '@ant-design/icons'
import { fmtPts } from './constants'
import { Arrive, Fill, Roll } from '../redesign/motion'

const ALERT_FRESH_MS = 5000

function fmtS(s) {
  if (!s && s !== 0) return '—'
  s = Math.max(0, Math.round(s))
  const m = Math.floor(s / 60)
  const r = s - m * 60
  return m > 0 ? `${m}m ${String(r).padStart(2, '0')}s` : `${r}s`
}

export default function LiveStats({ feed, chosenPreset }) {
  const { last, series, names, alerts, lastAlertAt, progress, logs } = feed
  const logBox = useRef(null)
  useEffect(() => {
    // Scroll the box itself: scrollIntoView would drag the whole page along.
    if (logBox.current) logBox.current.scrollTop = logBox.current.scrollHeight
  }, [logs])

  // The banner expires on a clock, not on an event — tick while fresh so
  // it disappears 5s after the last alert even if no new events arrive.
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!lastAlertAt) return
    const id = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(id)
  }, [lastAlertAt])
  const alertFresh = lastAlertAt > 0 && now - lastAlertAt < ALERT_FRESH_MS

  if (!last && !alerts.length && !progress && !logs?.length) return null

  const count = last?.people?.count ?? 0
  const runningPreset = last?.preset

  // Current custom detections grouped by label ("drone ×2") — custom only
  // runs every 2nd analysed frame, so this reflects the latest event.
  const customGroups = []
  if (last?.custom?.length) {
    const byLabel = new Map()
    for (const c of last.custom) {
      const key = c.label || 'object'
      byLabel.set(key, (byLabel.get(key) || 0) + 1)
    }
    for (const [label, n] of byLabel) customGroups.push({ label, n })
  }

  return (
    <div className='space-y-4'>
      {alertFresh && (
        <div
          role='alert'
          className='sticky top-20 z-20 rounded-card border border-red-500/60 bg-red-500/15 px-4 py-3 flex items-center gap-3 motion-safe:animate-pulse'>
          <FireOutlined aria-hidden className='text-xl text-red-500' />
          <div className='min-w-0'>
            <p className='text-sm font-bold text-ink-1'>
              {alerts[0]?.type === 'smoke' ? 'Smoke detected' : 'Fire detected'}
            </p>
            <p className='text-[11px] text-ink-2 tabular-nums'>
              confidence {Math.round((alerts[0]?.conf || 0) * 100)}% · at {fmtPts(alerts[0]?.pts)}
            </p>
          </div>
        </div>
      )}

      <div className='grid grid-cols-1 md:grid-cols-[220px_minmax(0,1fr)] gap-4'>
        <div className='glass-surface rounded-card p-4'>
          <p className='text-[10px] uppercase tracking-wider text-ink-3 font-mono inline-flex items-center gap-1.5'>
            <TeamOutlined aria-hidden /> People in frame
          </p>
          <p className='text-5xl font-extrabold text-ink-1 tabular-nums mt-1'><Roll quiet value={count} /></p>
        </div>

        <div className='glass-surface rounded-card p-4'>
          <p className='text-[10px] uppercase tracking-wider text-ink-3 font-mono mb-1'>Last 60 samples</p>
          <div className='h-16'>
            {series.length > 1 ? (
              <ResponsiveContainer width='100%' height='100%'>
                <AreaChart data={series} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id='sentinelPeopleFill' x1='0' y1='0' x2='0' y2='1'>
                      <stop offset='0%' stopColor='rgb(var(--accent-c))' stopOpacity={0.45} />
                      <stop offset='100%' stopColor='rgb(var(--accent-c))' stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <YAxis hide domain={[0, 'dataMax + 1']} allowDecimals={false} />
                  <Area
                    type='monotone'
                    dataKey='count'
                    stroke='rgb(var(--accent-c))'
                    strokeWidth={1.5}
                    fill='url(#sentinelPeopleFill)'
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p className='text-[11px] text-ink-3 h-full flex items-center'>Waiting for events…</p>
            )}
          </div>
        </div>
      </div>

      {names.length > 0 && (
        <div className='glass-surface rounded-card p-4'>
          <p className='text-[10px] uppercase tracking-wider text-ink-3 font-mono mb-2 inline-flex items-center gap-1.5'>
            <SmileOutlined aria-hidden /> Recognised
          </p>
          <Arrive watch={names.join()}>
          <div className='flex flex-wrap gap-1.5'>
            {names.map(n => (
              <span key={n} className='px-2.5 py-1 rounded-full border border-accent-rose/40 bg-accent-rose/10 text-xs font-semibold text-rose-brand'>
                {n}
              </span>
            ))}
          </div>
          </Arrive>
        </div>
      )}

      {customGroups.length > 0 && (
        <div className='glass-surface rounded-card p-4'>
          <p className='text-[10px] uppercase tracking-wider text-ink-3 font-mono mb-2 inline-flex items-center gap-1.5'>
            <AimOutlined aria-hidden /> Custom objects · {last.custom.length}
          </p>
          <Arrive watch={customGroups.map(g => g.label).join()}>
          <div className='flex flex-wrap gap-1.5'>
            {customGroups.map(({ label, n }) => (
              <span key={label} className='px-2.5 py-1 rounded-full border border-violet-400/40 bg-violet-500/10 text-xs font-semibold text-violet-500 tabular-nums'>
                {label}{n > 1 ? ` ×${n}` : ''}
              </span>
            ))}
          </div>
          </Arrive>
        </div>
      )}

      {alerts.length > 0 && (
        <div className='glass-surface rounded-card p-4'>
          <p className='text-[10px] uppercase tracking-wider text-ink-3 font-mono mb-2 inline-flex items-center gap-1.5'>
            <FireOutlined aria-hidden /> Alert timeline · <Roll quiet value={alerts.length} />
          </p>
          <Arrive how='row' watch={alerts.length}>
          <ul className='space-y-1.5'>
            {alerts.slice(0, 20).map((a, i) => (
              <li key={`${a.pts}-${a.type}-${alerts.length - i}`} className='flex items-center gap-3 text-xs'>
                <span className='font-mono text-ink-3 tabular-nums w-10 shrink-0'>{fmtPts(a.pts)}</span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider ${
                  a.type === 'fire'
                    ? 'bg-red-500/15 text-red-500 border border-red-500/40'
                    : 'bg-ink-1/10 text-ink-2 border border-line-strong'
                }`}>
                  {a.type}
                </span>
                <span className='text-ink-3 tabular-nums'>{Math.round((a.conf || 0) * 100)}%</span>
              </li>
            ))}
          </ul>
          </Arrive>
          {alerts.length > 20 && (
            <p className='text-[10px] text-ink-3 mt-2'>+ {alerts.length - 20} earlier — all land in the recording's event log.</p>
          )}
        </div>
      )}

      {progress && (
        <div className='glass-surface rounded-card p-4'>
          <div className='flex flex-wrap items-baseline justify-between gap-2 mb-2'>
            <p className='text-[10px] uppercase tracking-wider text-ink-3 font-mono inline-flex items-center gap-1.5'>
              <DashboardOutlined aria-hidden /> Processing
              {progress.crowd && (
                <span className='ml-2 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-accent-rose/15 text-accent-rose border border-accent-rose/40'>
                  crowd mode
                </span>
              )}
            </p>
            <p className='text-[11px] font-mono text-ink-3 tabular-nums'>
              {progress.framesAnalyzed} frames
              {progress.framesDropped > 0 ? ` · ${progress.framesDropped} dropped` : ' · 0 dropped'}
            </p>
          </div>
          {typeof progress.pct === 'number' && (
            <div className='h-2 w-full rounded-full bg-ink-1/10 overflow-hidden mb-2'>
              <Fill pct={progress.pct * 100} className='bg-gradient-to-r from-accent to-accent-rose' />
            </div>
          )}
          <div className='grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] font-mono text-ink-2 tabular-nums'>
            <div>
              <p className='text-[10px] uppercase tracking-wider text-ink-3'>elapsed</p>
              <p>{fmtS(progress.elapsedS)}</p>
            </div>
            <div>
              <p className='text-[10px] uppercase tracking-wider text-ink-3'>eta</p>
              <p>{typeof progress.etaS === 'number' ? fmtS(progress.etaS) : '—'}</p>
            </div>
            <div>
              <p className='text-[10px] uppercase tracking-wider text-ink-3'>peak</p>
              <p><Roll quiet value={progress.peakPeople} /> ppl</p>
            </div>
            <div>
              <p className='text-[10px] uppercase tracking-wider text-ink-3'>alerts</p>
              <p><Roll quiet value={progress.alerts} /></p>
            </div>
          </div>
        </div>
      )}

      {logs?.length > 0 && (
        <div className='glass-surface rounded-card p-4'>
          <p className='text-[10px] uppercase tracking-wider text-ink-3 font-mono mb-2 inline-flex items-center gap-1.5'>
            <DashboardOutlined aria-hidden /> Worker log · {logs.length}
          </p>
          <div ref={logBox} className='max-h-48 overflow-y-auto rounded border border-line bg-surface-2/60 p-2 font-mono text-[11px] leading-snug'>
            {logs.map((l, i) => (
              <div key={`${l.ts}-${i}`} className='flex gap-2'>
                <span className='shrink-0 text-ink-3 tabular-nums'>
                  {new Date(l.ts * 1000).toLocaleTimeString('en-GB', { hour12: false })}
                </span>
                <span className={`shrink-0 uppercase tracking-wider text-[10px] self-center ${
                  l.level === 'error' ? 'text-red-500'
                  : l.level === 'warning' ? 'text-accent'
                  : 'text-ink-3'
                }`}>
                  {l.level.slice(0, 4)}
                </span>
                <span className='shrink-0 text-rose-brand'>{l.name}</span>
                <span className='text-ink-1 break-all'>{l.msg}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {last && (
        <div className='glass-surface rounded-card px-4 py-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] font-mono text-ink-2 tabular-nums'>
          <span className='inline-flex items-center gap-1.5 text-ink-3'>
            <DashboardOutlined aria-hidden /> telemetry
          </span>
          <span>{(last.fps ?? 0).toFixed ? (last.fps || 0).toFixed(1) : last.fps} fps</span>
          <span>{last.latencyMs ?? '—'} ms</span>
          {last.gpu && <span>gpu {last.gpu.util}% · {last.gpu.temp}°C</span>}
          <span className='text-accent'>
            {chosenPreset === 'auto' && runningPreset && runningPreset !== 'auto'
              ? `auto → ${runningPreset}`
              : (runningPreset || chosenPreset)}
          </span>
        </div>
      )}
    </div>
  )
}
