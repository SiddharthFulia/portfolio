// The numbers under both the Upload and the Live tab while a session runs:
// people in the picture with the last 60 answers as a curve, how far the job
// is, who and what was found, alerts (with a banner that stays only while an
// alert is under 5 s old) and the worker's own log. Pure render: all state
// comes from useSentinelFeed at page level. `done` leaves the progress out.

import { useEffect, useRef, useState } from 'react'
import { FireOutlined, CloudOutlined } from '@ant-design/icons'
import { fmtPts, PRESETS } from './constants'
import { Panel } from '../vision/Stage'
import { Arrive, Fill, Roll } from '../redesign/motion'

const ALERT_FRESH_MS = 5000
const ALERT_NAME = { fire: 'Fire', smoke: 'Smoke' }
const presetName = (id) => PRESETS.find((p) => p.id === id)?.label || id

function fmtS(s) {
  if (!s && s !== 0) return '—'
  s = Math.max(0, Math.round(s))
  const m = Math.floor(s / 60)
  const r = s - m * 60
  return m > 0 ? `${m}m ${String(r).padStart(2, '0')}s` : `${r}s`
}

const Title = ({ children }) => <h3 className='text-[18px] font-bold tracking-tight'>{children}</h3>

/** The count over the last answers; the newest is at the right edge. */
function Curve({ series }) {
  if (series.length < 2) return <p className='flex h-full items-end text-[15px] text-ink-2'>The curve starts with the next answer.</p>
  const most = Math.max(1, ...series.map((s) => s.count))
  const line = series.map((s, i) => `${(i / (series.length - 1)) * 1000},${96 - (s.count / most) * 84}`).join(' L')
  return (
    <svg viewBox='0 0 1000 100' preserveAspectRatio='none' className='h-full w-full' role='img' aria-label={`People over the last ${series.length} answers, at most ${most}`}>
      <path d={`M0,100 L${line} L1000,100 Z`} fill='var(--accent)' fillOpacity='.2' />
      <path d={`M${line}`} fill='none' stroke='var(--accent)' strokeWidth='2.5' strokeLinejoin='round' vectorEffect='non-scaling-stroke' />
    </svg>
  )
}

export default function LiveStats({ feed, chosenPreset, done = false }) {
  const { last, series, names, alerts, lastAlertAt, progress, logs } = feed
  const logBox = useRef(null)
  useEffect(() => {
    // Scroll the box itself: scrollIntoView would drag the whole page along.
    if (logBox.current) logBox.current.scrollTop = logBox.current.scrollHeight
  }, [logs])

  // The banner expires on a clock, not on an event: tick while fresh so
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
  const running = last?.preset

  // Current custom detections grouped by label ("drone ×2"). Custom only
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

  const facts = [
    progress && ['Running for', fmtS(progress.elapsedS)],
    progress && ['Time left', typeof progress.etaS === 'number' ? fmtS(progress.etaS) : '—'],
    progress && ['Most people at once', <Roll key='p' quiet value={progress.peakPeople} />],
    progress && ['Pictures read', `${progress.framesAnalyzed}${progress.framesDropped > 0 ? `, ${progress.framesDropped} skipped` : ''}`],
    last && ['Speed', `${Number(last.fps || 0).toFixed(1)} a second, ${last.latencyMs ?? '—'} ms behind`],
    last?.gpu && ['Graphics card', `${last.gpu.util}% busy, ${last.gpu.temp}°C`],
    last && ['Looking closely', chosenPreset === 'auto' && running && running !== 'auto' ? `Auto, now ${presetName(running)}` : presetName(running || chosenPreset)],
  ].filter(Boolean)

  const alertList = alerts.length > 0 && (
    <Panel className={done || logs?.length ? 'lg:col-span-5' : 'lg:col-span-12'}>
      <Title><Roll quiet value={alerts.length} /> {alerts.length === 1 ? 'alert' : 'alerts'}</Title>
      <Arrive how='row' watch={alerts.length}>
        <ul className='mt-2 max-h-[264px] overflow-y-auto pr-1' data-lenis-prevent>
          {alerts.slice(0, 20).map((a, i) => (
            <li key={`${a.pts}-${a.type}-${alerts.length - i}`} className='flex items-center gap-3 border-b border-line py-2.5 text-[15px] last:border-0'>
              <span aria-hidden className='h-2.5 w-2.5 shrink-0 rounded-full' style={{ background: a.type === 'fire' ? '#ef4444' : '#f97316' }} />
              <b className='font-semibold'>{ALERT_NAME[a.type] || a.type}</b>
              <span className='tabular-nums text-ink-2'>{Math.round((a.conf || 0) * 100)}% sure</span>
              <span className='ml-auto tabular-nums text-ink-2'>{fmtPts(a.pts)}</span>
            </li>
          ))}
        </ul>
      </Arrive>
      {alerts.length > 20 && <p className='mt-2 text-[14px] text-ink-2'>{alerts.length - 20} earlier ones are in the recording.</p>}
    </Panel>
  )

  return (
    <div className='space-y-4 lg:space-y-5'>
      {alertFresh && (
        <div role='alert' className='film-alert mo-pop'>
          {alerts[0]?.type === 'smoke' ? <CloudOutlined aria-hidden /> : <FireOutlined aria-hidden />}
          <p>
            <b>{alerts[0]?.type === 'smoke' ? 'Smoke detected' : 'Fire detected'}</b>
            <span>{Math.round((alerts[0]?.conf || 0) * 100)}% sure, at {fmtPts(alerts[0]?.pts)}</span>
          </p>
        </div>
      )}

      <div className='grid gap-4 lg:grid-cols-12 lg:gap-5'>
        <Panel className={done && !alerts.length ? 'lg:col-span-12' : 'lg:col-span-7'}>
          <Title>{done ? 'People at the end' : 'People in the picture'}</Title>
          <p className='mt-1 text-[clamp(4rem,8vw,6.5rem)] font-extrabold leading-none tracking-tight tabular-nums'><Roll quiet value={count} /></p>
          <div className='mt-4 h-[120px] flex-auto'><Curve series={series} /></div>
          {(names.length > 0 || customGroups.length > 0) && (
            <Arrive watch={[...names, ...customGroups.map((g) => g.label)].join()}>
              <ul className='mt-5 flex flex-wrap gap-2'>
                {names.map((n) => <li key={`n-${n}`} className='film-tag' style={{ '--h': 'var(--rose)' }}>{n}</li>)}
                {customGroups.map(({ label, n }) => <li key={`c-${label}`} className='film-tag' style={{ '--h': 'var(--cat-sim)' }}>{label}{n > 1 ? ` ×${n}` : ''}</li>)}
              </ul>
            </Arrive>
          )}
        </Panel>

        {!done && <Panel className='lg:col-span-5'>
          <Title>{progress?.crowd ? 'Progress, in crowd mode' : 'Progress'}</Title>
          {typeof progress?.pct === 'number' && (
            <div className='mt-3 h-2 w-full overflow-hidden rounded-full bg-ink-1/10'>
              <Fill pct={progress.pct * 100} className='bg-accent' />
            </div>
          )}
          <dl className='mt-3 divide-y divide-line'>
            {facts.map(([name, value]) => (
              <div key={name} className='flex items-baseline justify-between gap-4 py-2 text-[15px]'>
                <dt className='shrink-0 text-ink-2'>{name}</dt>
                <dd className='text-right font-semibold tabular-nums'>{value}</dd>
              </div>
            ))}
            {!facts.length && <p className='py-2 text-[15px] text-ink-2'>Waiting for the first answer.</p>}
          </dl>
        </Panel>}
        {done && alertList}
      </div>

      {((!done && alerts.length > 0) || logs?.length > 0) && (
        <div className='grid gap-4 lg:grid-cols-12 lg:gap-5'>
          {!done && alertList}
          {logs?.length > 0 && (
            <Panel className={!done && alerts.length ? 'lg:col-span-7' : 'lg:col-span-12'}>
              <Title>What my graphics card says</Title>
              <div ref={logBox} data-lenis-prevent className='mt-3 max-h-56 overflow-y-auto font-mono text-[13px] leading-relaxed'>
                {logs.map((l, i) => (
                  <div key={`${l.ts}-${i}`} className='flex gap-3'>
                    <span className='shrink-0 tabular-nums text-ink-3'>{new Date(l.ts * 1000).toLocaleTimeString('en-GB', { hour12: false })}</span>
                    <span className={`break-words ${l.level === 'error' ? 'text-red-500' : l.level === 'warning' ? 'text-ink-1' : 'text-ink-2'}`}>
                      <b className='font-semibold text-ink-1'>{l.name}</b> {l.level === 'error' ? 'Error: ' : l.level === 'warning' ? 'Warning: ' : ''}{l.msg}
                    </span>
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </div>
      )}
    </div>
  )
}
