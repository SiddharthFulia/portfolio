// SentinelReplay — /ai/vision/sentinel/r/:id
//
// Post-session review for one Sentinel recording. Loads the recording row
// (raw/annotated/events URLs + stats), then plays either:
//   · "Raw + overlay" — raw.mp4 with the canvas overlay re-drawing boxes,
//     names, fire banners and trails live from events.jsonl (default), or
//   · "Annotated" — the worker's burned-in annotated.mp4, overlay off.
// Under it runs one curve: how many people were in the picture at each moment,
// with a mark at every alert. Dragging it, a mark or a row of the alert list
// all seek in the same <video>.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Modal } from 'antd'
import { ArrowLeftOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons'
import { get, del } from '../api/request'
import { ENDPOINTS } from '../api/endpoints'
import { loadEvents, createOverlay } from '../lib/sentinel'
import { notice } from '../lib/notice'
import { useVault } from '../contexts/VaultContext'
import { Button } from '../components/ui'
import LuxeLoader from '../components/loaders/LuxeLoader'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import { Bench, Panel, Toggle } from '../components/vision/Stage'
import { Arrive, Roll } from '../components/redesign/motion'

// BE row columns are snake_case (§7) but the worker's `end` message is
// camelCase (§3) — accept both until B2 confirms the response shape
// (flagged in sentinel/REQUESTS.md).
const pick = (obj, ...keys) => {
  for (const k of keys) if (obj?.[k] != null) return obj[k]
  return null
}
const normalizeRecording = (r) => ({
  id: pick(r, 'id'),
  sessionId: pick(r, 'session_id', 'sessionId'),
  rawUrl: pick(r, 'raw_url', 'rawUrl'),
  annotatedUrl: pick(r, 'annotated_url', 'annotatedUrl'),
  eventsUrl: pick(r, 'events_url', 'eventsUrl'),
  durationS: pick(r, 'duration_s', 'durationS', 'duration'),
  frames: pick(r, 'frames'),
  peakPeople: pick(r, 'peak_people', 'peakPeople'),
  alertCount: pick(r, 'alert_count', 'alertCount'),
  createdAt: pick(r, 'created_at', 'createdAt'),
  mine: r?.mine !== false,   // made in this browser
})

const fmtClock = (ms) => {
  if (ms == null || Number.isNaN(ms)) return '—'
  const total = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

const LAYER_DEFS = [
  { key: 'people', label: 'People' },
  { key: 'faces', label: 'Faces' },
  { key: 'fire', label: 'Fire' },
  { key: 'custom', label: 'Things' },
  { key: 'trails', label: 'Trails' },
]
const ALERT = { fire: ['Fire', '#ef4444'], smoke: ['Smoke', '#f97316'] }
const alertOf = (type) => ALERT[type] || [type, '#f97316']

function when(iso) {
  const d = iso ? new Date(iso) : null
  if (!d || Number.isNaN(+d)) return 'Play it *again*'
  return `${d.toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}, *${d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }).replace(' ', '\u00a0')}*`
}

// People over time. Drag it, or use the arrow keys, to move through the video.
function Course({ counts, alerts, length, at, onSeek }) {
  const strip = useRef(null)
  const most = Math.max(1, ...counts.map((c) => c.count))
  const line = useMemo(() => counts.map((c) => `${(c.pts / length) * 1000},${94 - (c.count / most) * 78}`).join(' L'), [counts, length, most])
  const now = useMemo(() => {
    let n = null
    for (const c of counts) { if (c.pts > at) break; n = c.count }
    return n ?? counts[0]?.count
  }, [counts, at])

  const seekTo = (e) => {
    if (e.type === 'pointermove' && !e.buttons) return
    const box = strip.current.getBoundingClientRect()
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    onSeek(Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)) * length)
  }
  const onKeyDown = (e) => {
    const step = { ArrowRight: 1000, ArrowUp: 1000, ArrowLeft: -1000, ArrowDown: -1000 }[e.key]
    if (!step) return
    e.preventDefault()
    onSeek(Math.min(length, Math.max(0, at + step)))
  }

  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 px-4 pt-4 text-[15px] sm:px-5">
        <span className="font-semibold">{counts.length ? <><b className="tabular-nums">{now}</b> {now === 1 ? 'person' : 'people'} in the picture</> : 'No curve for this recording'}</span>
        <span className="tabular-nums text-ink-2">{fmtClock(at)} of {fmtClock(length)}</span>
      </div>
      <div className="film-course">
        <div ref={strip} role="slider" tabIndex={0} aria-label="Move through the video" aria-valuemin={0} aria-valuemax={Math.round(length / 1000)} aria-valuenow={Math.round(at / 1000)} aria-valuetext={fmtClock(at)}
          onPointerDown={seekTo} onPointerMove={seekTo} onKeyDown={onKeyDown}>
          {counts.length > 1 && (
            <svg aria-hidden viewBox="0 0 1000 100" preserveAspectRatio="none">
              <path d={`M${(counts[0].pts / length) * 1000},100 L${line} L${(counts[counts.length - 1].pts / length) * 1000},100 Z`} fill="var(--accent)" fillOpacity=".2" />
              <path d={`M${line}`} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </svg>
          )}
          <i aria-hidden style={{ left: `${Math.min(100, (at / length) * 100)}%` }} />
        </div>
        {alerts.map((a, i) => (
          <Button key={`${a.pts}-${i}`} variant="subtle" className="film-mark" title={`${alertOf(a.type)[0]}, ${fmtClock(a.pts)}`} aria-label={`Jump to the ${a.type} alert at ${fmtClock(a.pts)}`}
            onClick={() => onSeek(a.pts)} style={{ left: `${Math.min(100, (a.pts / length) * 100)}%`, '--h': alertOf(a.type)[1] }}><span /></Button>
        ))}
      </div>
    </div>
  )
}

export default function SentinelReplay() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isUnlocked } = useVault()

  const [rec, setRec] = useState(null)
  const [eventsIndex, setEventsIndex] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [source, setSource] = useState('raw')
  const [layers, setLayers] = useState({ people: true, faces: true, fire: true, custom: true, trails: true })
  const [currentMs, setCurrentMs] = useState(0)
  const [durationMs, setDurationMs] = useState(0)
  const [deleting, setDeleting] = useState(false)

  const videoRef = useRef(null)
  const overlayCanvasRef = useRef(null)
  const overlayRef = useRef(null)
  // Preserves playhead position across the raw ⇄ annotated src swap.
  const pendingSeekRef = useRef(null)

  useEffect(() => { document.title = 'Sentinel replay · Siddharth Fulia' }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setLoadError(null)
    ;(async () => {
      try {
        const data = await get(`${ENDPOINTS.SENTINEL_RECORDINGS}/${id}`)
        if (cancelled) return
        const row = normalizeRecording(data?.recording || data)
        if (!row.rawUrl && !row.annotatedUrl) throw new Error('Recording has no video URLs')
        setRec(row)
        if (row.durationS) setDurationMs(row.durationS * 1000)
        if (row.eventsUrl) {
          try {
            const idx = await loadEvents(row.eventsUrl)
            if (!cancelled) setEventsIndex(idx)
          } catch (e) {
            if (!cancelled) notice.warning(`Overlay data unavailable: ${e.message}`)
          }
        }
      } catch (e) {
        if (!cancelled) {
          setLoadError(e.message || 'Failed to load recording')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [id, attempt])

  const overlayActive = source === 'raw' && !!eventsIndex

  useEffect(() => {
    if (!overlayActive || !videoRef.current || !overlayCanvasRef.current) return undefined
    const ov = createOverlay(videoRef.current, overlayCanvasRef.current, eventsIndex)
    overlayRef.current = ov
    ov.setLayers(layers)
    return () => {
      overlayRef.current = null
      ov.destroy()
    }
    // layers intentionally excluded — toggles flow through the effect below
    // without tearing down the rVFC loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overlayActive, eventsIndex])

  useEffect(() => { overlayRef.current?.setLayers(layers) }, [layers])

  const seek = useCallback((ms) => {
    const v = videoRef.current
    if (!v || ms == null) return
    v.currentTime = Math.max(0, ms / 1000)
    setCurrentMs(ms)
  }, [])

  const onTimeUpdate = useCallback(() => {
    const v = videoRef.current
    if (v) setCurrentMs(v.currentTime * 1000)
  }, [])

  const onLoadedMetadata = useCallback(() => {
    const v = videoRef.current
    if (!v) return
    if (Number.isFinite(v.duration) && v.duration > 0) setDurationMs(v.duration * 1000)
    if (pendingSeekRef.current != null) {
      v.currentTime = pendingSeekRef.current
      pendingSeekRef.current = null
    }
  }, [])

  const switchSource = useCallback((next) => {
    pendingSeekRef.current = videoRef.current?.currentTime ?? null
    setSource(next)
  }, [])

  const confirmDelete = useCallback(() => {
    Modal.confirm({
      title: 'Delete this recording?',
      content: 'Removes the videos, events file and database row. This cannot be undone.',
      okText: 'Delete',
      okButtonProps: { danger: true },
      onOk: async () => {
        setDeleting(true)
        try {
          await del(`${ENDPOINTS.SENTINEL_RECORDINGS}/${id}`)
          notice.success('Recording deleted')
          navigate('/ai/vision/sentinel?tab=recordings')
        } catch (e) {
          notice.error(e.message || 'Delete failed')
          setDeleting(false)
        }
      },
    })
  }, [id, navigate])

  const alerts = eventsIndex?.alerts || []
  const counts = eventsIndex?.counts || []
  const timelineMs = durationMs || (rec?.durationS ? rec.durationS * 1000 : 0)

  if (loading) {
    return <LuxeLoader variant="cosmos" size="xl" label="Loading recording…" />
  }

  const back = (
    <Link to="/ai/vision/sentinel?tab=recordings" className="-ml-1 inline-flex min-h-[44px] items-center gap-2 px-1 text-[15px] font-medium text-ink-2 hover:text-ink-1">
      <ArrowLeftOutlined aria-hidden /> Recordings
    </Link>
  )

  if (loadError || !rec) {
    return (
      <div className="relative min-h-screen overflow-hidden bg-bg pb-24 page-top text-ink-1">
        <AmbientBackdrop />
        <div className="sight-font relative mx-auto max-w-container px-5 sm:px-6">
          {back}
          <h1 className="mt-6 max-w-[16ch] text-h1">This recording didn&apos;t open</h1>
          <p className="mt-4 max-w-[52ch] text-[17px] leading-relaxed text-ink-2">It may have been deleted, or the server didn&apos;t answer. It said: {loadError || 'Recording not found'}</p>
          <Button variant="primary" size="large" icon={<ReloadOutlined />} onClick={() => setAttempt((n) => n + 1)} className="mt-7">Try again</Button>
        </div>
      </div>
    )
  }

  const videoSrc = source === 'raw' ? (rec.rawUrl || rec.annotatedUrl) : (rec.annotatedUrl || rec.rawUrl)
  const sources = [
    rec.rawUrl && { key: 'raw', label: 'Your video, boxes on top' },
    rec.annotatedUrl && { key: 'annotated', label: 'As my graphics card drew it' },
  ].filter(Boolean)
  const facts = [
    ['Length', fmtClock(timelineMs)],
    ['Most people at once', rec.peakPeople ?? '—'],
    ['Pictures read', rec.frames ?? '—'],
  ]

  return (
    <div className="relative min-h-screen overflow-hidden bg-bg pb-24 page-top text-ink-1">
      <AmbientBackdrop />
      <div className="sight-font relative mx-auto max-w-container px-5 sm:px-6">
        {back}
        <SplitHeading as="h1" text={when(rec.createdAt)}
          className="mt-1 text-h1" />
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          {sources.length > 1 && <CategoryRail label="Which video" options={sources} value={source} onChange={switchSource} marks={false} className="min-w-0" />}
          {(rec.mine || isUnlocked) && <Button variant="subtle" icon={<DeleteOutlined />} loading={deleting} onClick={confirmDelete} className="sm:ml-auto !min-h-[44px]">Delete recording</Button>}
        </div>

        <div className="mt-5">
          <Bench
            wide
            stage={
              <section className="sight-card h-full">
                <div className="film-replay" data-theme="dark">
                  <video ref={videoRef} src={videoSrc} controls playsInline preload="metadata" onTimeUpdate={onTimeUpdate} onLoadedMetadata={onLoadedMetadata} aria-label="The recording" />
                  {overlayActive && <canvas ref={overlayCanvasRef} aria-hidden />}
                </div>
                {timelineMs > 0 && <Course counts={counts} alerts={alerts} length={timelineMs} at={currentMs} onSeek={seek} />}
                {source === 'raw' && (
                  <div role="group" aria-label="What to draw" className="flex flex-wrap items-center gap-x-1 gap-y-0 border-t border-line px-2 py-1.5 sm:px-3">
                    {eventsIndex
                      ? LAYER_DEFS.map(({ key, label }) => <Toggle key={key} on={layers[key]} onChange={(on) => setLayers((l) => ({ ...l, [key]: on }))}>{label}</Toggle>)
                      : <p className="px-2.5 py-3 text-[15px] text-ink-2">There are no boxes for this recording.</p>}
                  </div>
                )}
              </section>
            }
            panel={
              <Panel>
                <dl className="divide-y divide-line">
                  {facts.map(([name, value]) => (
                    <div key={name} className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0">
                      <dt className="text-[15px] text-ink-2">{name}</dt>
                      <dd className="text-[22px] font-bold leading-none tabular-nums"><Roll value={value} /></dd>
                    </div>
                  ))}
                </dl>
                <h2 className="mt-6 text-[20px] font-bold tracking-tight">{alerts.length ? `${alerts.length} ${alerts.length === 1 ? 'alert' : 'alerts'}` : 'No fire, no smoke'}</h2>
                {alerts.length > 0 ? (
                  <Arrive how="right">
                    <ul className="mt-3 max-h-[340px] space-y-2 overflow-y-auto pr-1" data-lenis-prevent>
                      {alerts.map((a, i) => (
                        <li key={`${a.pts}-${i}`}>
                          <Button variant="subtle" onClick={() => seek(a.pts)} className="sight-pose">
                            <span aria-hidden className="h-3 w-3 shrink-0 rounded-full" style={{ background: alertOf(a.type)[1] }} />
                            <span className="text-[16px] font-semibold text-ink-1">{alertOf(a.type)[0]}</span>
                            <span className="text-[15px] text-ink-2">{Math.round((a.conf || 0) * 100)}% sure</span>
                            <span className="ml-auto text-[15px] tabular-nums text-ink-1">{fmtClock(a.pts)}</span>
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </Arrive>
                ) : (
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{eventsIndex ? 'Nothing raised an alert in this video.' : 'The alert list of this recording is missing.'}</p>
                )}
              </Panel>
            }
          />
        </div>
      </div>
    </div>
  )
}
