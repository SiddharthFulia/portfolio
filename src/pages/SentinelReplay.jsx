// SentinelReplay — /ai/vision/sentinel/r/:id
//
// Post-session review for one Sentinel recording. Loads the recording row
// (raw/annotated/events URLs + stats), then plays either:
//   · "Raw + overlay" — raw.mp4 with the canvas overlay re-drawing boxes,
//     names, fire banners and trails live from events.jsonl (default), or
//   · "Annotated" — the worker's burned-in annotated.mp4, overlay off.
// Alert dots on a custom timeline + the alert list + the people-count
// chart all click-to-seek into the same <video>.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Segmented, Modal, Empty } from 'antd'
import {
  ArrowLeftOutlined, DeleteOutlined, FireOutlined, TeamOutlined,
  ClockCircleOutlined, VideoCameraOutlined, AlertOutlined,
} from '@ant-design/icons'
import {
  AreaChart, Area, XAxis, YAxis, Tooltip as ChartTooltip,
  ReferenceLine, ResponsiveContainer,
} from 'recharts'
import { get, del } from '../api/request'
import { ENDPOINTS } from '../api/endpoints'
import { loadEvents, createOverlay } from '../lib/sentinel'
import { notice } from '../lib/notice'
import { Button } from '../components/ui'
import LuxeLoader from '../components/loaders/LuxeLoader'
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
  { key: 'custom', label: 'Custom' },
  { key: 'trails', label: 'Trails' },
]

function Stat({ icon, label, value }) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-card bg-surface-1/60 border border-line">
      <span className="text-accent text-sm">{icon}</span>
      <div className="leading-tight">
        <div className="text-[10px] uppercase tracking-wider text-ink-3">{label}</div>
        <div className="text-sm font-mono text-ink-1"><Roll value={value} /></div>
      </div>
    </div>
  )
}

export default function SentinelReplay() {
  const { id } = useParams()
  const navigate = useNavigate()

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

  useEffect(() => { document.title = 'Sentinel replay · Sid' }, [])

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

  // Snap the chart playhead to the nearest sampled pts so the
  // ReferenceLine always lands on the numeric domain.
  const playheadPts = useMemo(() => {
    if (!counts.length) return null
    return Math.min(currentMs, counts[counts.length - 1].pts)
  }, [counts, currentMs])

  if (loading) {
    return <LuxeLoader variant="cosmos" size="xl" label="Loading recording…" />
  }

  if (loadError || !rec) {
    return (
      <div className="min-h-screen bg-bg text-ink-1 page-top pb-16 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto space-y-4">
          <Link to="/ai/vision/sentinel?tab=recordings" className="text-xs text-ink-2 hover:text-ink-1 inline-flex items-center gap-1 min-h-[44px]">
            <ArrowLeftOutlined /> Back to recordings
          </Link>
          <h1 className="sr-only">Recording replay</h1>
          <Empty description={<span className="text-ink-2">{loadError || 'Recording not found'}</span>}>
            <Button onClick={() => setAttempt((n) => n + 1)} className="min-h-[44px]">Try again</Button>
          </Empty>
        </div>
      </div>
    )
  }

  const videoSrc = source === 'raw' ? (rec.rawUrl || rec.annotatedUrl) : (rec.annotatedUrl || rec.rawUrl)

  return (
    <div className="min-h-screen bg-bg text-ink-1 page-top pb-16 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-4">

        <div className="flex items-center justify-between flex-wrap gap-2">
          <Link to="/ai/vision/sentinel?tab=recordings" className="text-xs text-ink-2 hover:text-ink-1 inline-flex items-center gap-1 min-h-[44px]">
            <ArrowLeftOutlined /> Back to recordings
          </Link>
          <Button
            variant="danger"
            icon={<DeleteOutlined />}
            loading={deleting}
            onClick={confirmDelete}
            className="min-h-[44px]"
          >
            Delete
          </Button>
        </div>

        <h1 className="text-h2 font-semibold bg-gradient-to-r from-accent-amber via-accent-rose to-accent-fuchsia bg-clip-text text-transparent">
          Recording replay
        </h1>

        <div className="flex flex-wrap gap-2">
          <Stat icon={<ClockCircleOutlined />} label="Duration" value={fmtClock(timelineMs)} />
          <Stat icon={<VideoCameraOutlined />} label="Frames" value={rec.frames ?? '—'} />
          <Stat icon={<TeamOutlined />} label="Peak people" value={rec.peakPeople ?? '—'} />
          <Stat icon={<FireOutlined />} label="Alerts" value={rec.alertCount ?? alerts.length} />
        </div>

        <div className="luxe-card p-3 sm:p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:justify-between">
            <Segmented
              value={source}
              onChange={switchSource}
              options={[
                { label: 'Raw + overlay', value: 'raw', disabled: !rec.rawUrl },
                { label: 'Annotated', value: 'annotated', disabled: !rec.annotatedUrl },
              ]}
            />
            {source === 'raw' && (
              <div className="flex flex-wrap gap-2">
                {LAYER_DEFS.map(({ key, label }) => (
                  <Button
                    key={key}
                    size="small"
                    variant={layers[key] ? (key === 'custom' ? 'accent' : 'tonal') : 'ghost'}
                    disabled={!eventsIndex}
                    onClick={() => setLayers((l) => ({ ...l, [key]: !l[key] }))}
                    className={`min-h-[44px] min-w-[64px] ${
                      key === 'custom' && layers[key]
                        ? '!bg-violet-500/15 !border-violet-400/50 !text-violet-500 hover:!bg-violet-500/25'
                        : ''
                    }`}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            )}
          </div>

          <div className="relative w-full rounded-card overflow-hidden bg-black">
            <video
              ref={videoRef}
              src={videoSrc}
              controls
              playsInline
              preload="metadata"
              className="w-full max-h-[70vh] block"
              onTimeUpdate={onTimeUpdate}
              onLoadedMetadata={onLoadedMetadata}
            />
            {overlayActive && (
              <canvas
                ref={overlayCanvasRef}
                className="absolute inset-0 w-full h-full pointer-events-none"
              />
            )}
          </div>

          {timelineMs > 0 && (
            <div className="relative h-8 rounded bg-surface-2/80 border border-line">
              <div
                className="absolute top-0 bottom-0 w-px bg-ink-1/60"
                style={{ left: `${Math.min(100, (currentMs / timelineMs) * 100)}%` }}
              />
              {alerts.map((a, i) => (
                <button
                  key={`${a.pts}-${i}`}
                  type="button"
                  title={`${a.type} · ${fmtClock(a.pts)}`}
                  aria-label={`Jump to ${a.type} alert at ${fmtClock(a.pts)}`}
                  onClick={() => seek(a.pts)}
                  className="absolute top-0 bottom-0 w-6 -translate-x-1/2 flex items-center justify-center cursor-pointer bg-transparent border-0"
                  style={{ left: `${Math.min(100, (a.pts / timelineMs) * 100)}%` }}
                >
                  <span className={`block w-2.5 h-2.5 rounded-full ${a.type === 'fire' ? 'bg-red-500' : 'bg-orange-400'}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="luxe-card p-3 sm:p-4 md:col-span-3">
            <div className="text-xs uppercase tracking-wider text-ink-3 mb-2">People over time</div>
            {counts.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart
                  data={counts}
                  onClick={(e) => { if (e?.activeLabel != null) seek(Number(e.activeLabel)) }}
                >
                  <defs>
                    <linearGradient id="sentinelCount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#fbbf24" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#fb7185" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="pts"
                    type="number"
                    domain={[0, 'dataMax']}
                    tickFormatter={fmtClock}
                    tick={{ fontSize: 10, fill: 'rgb(var(--ink-3-c))' }}
                    stroke="var(--line)"
                  />
                  <YAxis
                    allowDecimals={false}
                    width={28}
                    tick={{ fontSize: 10, fill: 'rgb(var(--ink-3-c))' }}
                    stroke="var(--line)"
                  />
                  <ChartTooltip
                    labelFormatter={(v) => fmtClock(Number(v))}
                    formatter={(v) => [v, 'people']}
                    contentStyle={{
                      background: 'rgb(var(--surface-1-c))',
                      border: '1px solid var(--line)',
                      borderRadius: 8,
                      color: 'rgb(var(--ink-1-c))',
                      fontSize: 12,
                    }}
                  />
                  {playheadPts != null && (
                    <ReferenceLine x={playheadPts} stroke="#fb7185" strokeDasharray="4 3" />
                  )}
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#fbbf24"
                    strokeWidth={1.5}
                    fill="url(#sentinelCount)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[180px] flex items-center justify-center text-xs text-ink-3">
                No event data for this recording.
              </div>
            )}
          </div>

          <div className="luxe-card p-3 sm:p-4 md:col-span-2">
            <div className="text-xs uppercase tracking-wider text-ink-3 mb-2 flex items-center gap-1">
              <AlertOutlined /> Alerts ({alerts.length})
            </div>
            {alerts.length > 0 ? (
              <Arrive how="right">
              <ul className="space-y-1 max-h-[180px] overflow-y-auto pr-1">
                {alerts.map((a, i) => (
                  <li key={`${a.pts}-${i}`}>
                    <button
                      type="button"
                      onClick={() => seek(a.pts)}
                      className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-card bg-surface-2/60 border border-line hover:border-accent-rose/50 text-left cursor-pointer"
                    >
                      <span className={`text-xs font-mono font-semibold uppercase ${a.type === 'fire' ? 'text-red-500' : 'text-accent'}`}>
                        {a.type}
                      </span>
                      <span className="text-xs text-ink-2 font-mono">
                        {Math.round((a.conf || 0) * 100)}% · {fmtClock(a.pts)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              </Arrive>
            ) : (
              <div className="h-[180px] flex items-center justify-center text-xs text-ink-3">
                No fire or smoke alerts. All clear.
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  )
}
