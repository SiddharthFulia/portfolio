import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { Button, Modal } from 'antd'
import { notice } from '../lib/notice'
import { watchJob } from '../lib/jobWatcher'
import {
  ArrowLeftOutlined, ReloadOutlined, PauseOutlined, CaretRightOutlined,
  ExpandAltOutlined, ClockCircleOutlined, ThunderboltOutlined,
  CheckCircleOutlined, CloseCircleOutlined,
} from '@ant-design/icons'
import AmbientBackdrop from './redesign/ui/AmbientBackdrop'
import { WorkerWait } from './ui'
import { Fill, Result, Roll } from './redesign/motion'

// Shared detail page for any single job/asset in the studio stack. URL pattern:
//   <tool>/:id    →  /ai/video/<videoId>, /ai/image/<imageId>, /ai/audio/<jobId>,
//                    /ai/video/lipsync/<jobId>, /ai/video/cinema/<projectId>
//
// Each lane wraps this component with the right `getStatus` API caller +
// `renderOutput` lane-specific output card. Polling, log feed, pause/resume,
// expand-modal, back link are all shared.
//
// Why a dedicated page (and not just a modal):
//   • survives a hard refresh — the URL is enough to re-attach
//   • shareable links — paste /ai/video/<id> to a friend to show progress
//   • avoids the "stop watching → lost track of job" trap
//
// Props:
//   lane         — 'ai-video' | 'image-enhancer' | 'lipsync' | 'audio' | 'cinema'
//   title        — Section heading ("AI Video", "Lip Sync Studio", ...)
//   accentClass  — Tailwind text gradient for the heading
//   backTo       — Library route to return to ("/ai/video", "/ai/video/lipsync", ...)
//   getStatus    — async (id) => { data, error }; returns the job row
//   renderOutput — (job) => JSX; lane-specific completed/output card
//   renderError? — optional (job) => JSX for failed jobs (default: generic)
//   workerOf?    — (job) => 'local' | 'cloud' | null; which GPU runs it (default: the 5090)
//   idKey        — id field on the job ('videoId' | 'jobId' | 'imageId' | 'projectId')

// Status tones — token layer only (semantic accent scale), so the chip
// reads correctly in both themes. queued = neutral, processing = brand
// accent, completed = emerald, failed = rose.
const TONE_COLORS = {
  queued:     'border-line bg-surface-2/80 text-ink-2',
  processing: 'border-accent/40 bg-accent/10 text-accent',
  completed:  'border-accent-emerald/40 bg-accent-emerald/10 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]',
  failed:     'border-accent-rose/40 bg-accent-rose/10 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]',
}

const STATUS_ICON = {
  queued:     <ClockCircleOutlined />,
  processing: <ThunderboltOutlined className="motion-safe:animate-pulse" />,
  completed:  <CheckCircleOutlined />,
  failed:     <CloseCircleOutlined />,
}

const logTone = (text) => {
  if (!text) return 'text-ink-2'
  if (text.startsWith('✗')) return 'text-rose-400'
  if (text.startsWith('🎬') || text.startsWith('🖼') || text.startsWith('🔊')) return 'text-emerald-300'
  if (text.startsWith('✓')) return 'text-emerald-400/80'
  if (text.startsWith('⚡')) return 'text-amber-300'
  if (text.startsWith('⏱')) return 'text-cyan-300'
  if (text.startsWith('→') || text.startsWith('↑')) return 'text-fuchsia-300'
  if (text.startsWith('sampler') || text.startsWith('step')) return 'text-sky-300'
  return 'text-ink-2'
}

const fmtTs = (ts) => {
  if (!ts) return ''
  const d = new Date(ts)
  const pad = (n, w = 2) => String(n).padStart(w, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`
}

const fmtSec = (s) => {
  if (!Number.isFinite(s) || s < 0) s = 0
  const m = Math.floor(s / 60)
  const r = Math.floor(s % 60)
  return m > 0 ? `${m}m ${r}s` : `${r}s`
}

// These render frame by frame, so their progress is shown as frames.
const FILM = new Set(['video', 'cinema', 'lipsync', 'realism'])

export default function JobDetailPage({
  lane, title, accentClass, backTo,
  getStatus, renderOutput, renderError, idKey = 'jobId',
  workerOf = () => 'local',
  // hideLogs — for lanes whose logs live in a separate stream (e.g.
  // Cinema, where logs are tagged by cinemaRenderId, not the project's
  // own jobId). The renderOutput callback can show its own log panel
  // instead. Skips the "Worker transcript · 0 events" section entirely.
  hideLogs = false,
}) {
  const params = useParams()
  const navigate = useNavigate()
  const id = params.id || params.jobId || params.videoId || params.imageId || params.projectId
  const [job, setJob] = useState(null)
  const [error, setError] = useState(null)
  const [paused, setPaused] = useState(false)
  const [logsOpen, setLogsOpen] = useState(false)
  const [now, setNow] = useState(Date.now())
  const pollTimer = useRef(null)
  const pausedRef = useRef(false)
  useEffect(() => { pausedRef.current = paused }, [paused])

  useEffect(() => { document.title = `${title} · ${id} · Sid` }, [title, id])

  // 1s tick for the elapsed timer
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  // Initial fetch + SSE-first live updates (1.5s poll fallback) while the
  // job is in-flight. pollTimer stores the watcher's stop() function.
  // Pause mirrors the old pausedRef semantics: while paused, the status
  // fetch is skipped entirely (fetchStatus returns a sentinel that both
  // onUpdate and isTerminal ignore), so no state updates land.
  useEffect(() => {
    if (!id) return
    const PAUSED = { paused: true }

    pollTimer.current = watchJob(id, {
      fetchStatus: async () => {
        if (pausedRef.current) return PAUSED
        const { data, error: err } = await getStatus(id)
        if (err && /not found/i.test(err)) return null // no point retrying a wrong or deleted id
        if (err) throw new Error(err)
        return data
      },
      pollMs: 1500,
      isTerminal: (data) => !!data && data !== PAUSED && ['completed', 'failed'].includes(data.status),
      onUpdate: (data) => {
        if (data === PAUSED) return
        if (!data) {
          setError('Job not found')
          if (pollTimer.current) { pollTimer.current(); pollTimer.current = null }
          return
        }
        setJob(data)
      },
      onError: (msg) => {
        pollTimer.current = null
        setError(msg)
      },
    })

    return () => {
      if (pollTimer.current) { pollTimer.current(); pollTimer.current = null }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const refresh = async () => {
    if (!id) return
    const { data, error: err } = await getStatus(id)
    if (err) { notice.error(err); return }
    if (data) { setJob(data); notice.success('Refreshed') }
  }

  const allLogs = Array.isArray(job?.logs) ? job.logs : []
  const status = job?.status || (error ? 'failed' : 'queued')
  const missing = !job && error === 'Job not found'
  const tone = TONE_COLORS[status] || TONE_COLORS.queued
  const worker = job && !error ? workerOf(job) : null

  // Progress math
  const startedAt = job?.startedAt ? new Date(job.startedAt).getTime() : null
  const completedAt = job?.completedAt ? new Date(job.completedAt).getTime() : null
  const estTotal = Number(job?.estimatedSeconds) || null
  const elapsed = startedAt
    ? Math.max(0, ((completedAt || now) - startedAt) / 1000)
    : 0
  const remaining = estTotal && !completedAt ? Math.max(0, estTotal - elapsed) : null
  const pct = (estTotal && elapsed > 0 && !completedAt)
    ? Math.min(99, Math.round((elapsed / estTotal) * 100))
    : completedAt ? 100 : null

  return (
    /* page-top clears the fixed navbar (or the AI section's sub-nav). */
    <div className="relative min-h-screen bg-bg text-ink-1 page-top pb-16 px-3 sm:px-6">
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <header className="mb-6">
          {/* Pill-style back button with hover affordance — was inline
              text only which felt unfinished. */}
          <button onClick={() => navigate(backTo)}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider px-3 py-1.5 min-h-[44px] rounded-full border border-line hover:border-accent/50 bg-surface-1/60 hover:bg-accent/10 text-ink-2 hover:text-accent mb-4 transition-[border-color,background-color,color]">
            <ArrowLeftOutlined className="text-[10px]" /> Back to {title}
          </button>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
            <h1 className={`text-2xl sm:text-3xl font-bold leading-tight pb-1 ${accentClass}`}>
              {title}
            </h1>
            <span key={status} className={`mo-pop px-3 py-1 rounded-full border text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5 ${tone}`}>
              {STATUS_ICON[status]} {missing ? 'not found' : status}
            </span>
          </div>
          <p className="text-[10px] font-mono text-ink-3 break-all">{id}</p>
        </header>

        {/* Progress bar + ETA — only while active */}
        {pct != null && status !== 'failed' && (
          <section className="glass-surface rounded-card p-4 mb-5">
            <div className="flex items-center justify-between text-[10px] font-mono text-ink-3 mb-2">
              <span>elapsed {fmtSec(elapsed)}</span>
              <span className="text-ink-1 text-xs font-semibold tabular-nums"><Roll quiet value={pct} />%</span>
              <span>{remaining != null ? `~${fmtSec(remaining)} left` : 'done'}</span>
            </div>
            <div className={`w-full h-1.5 rounded-full bg-surface-2 overflow-hidden ${FILM.has(lane) ? 'mo-frames' : ''}`}>
              <Fill pct={pct} className={pct === 100 ? 'bg-accent-emerald' : ''} style={pct === 100 ? undefined : { backgroundImage: 'var(--grad)' }} />
            </div>
            {job?.progressMessage && (
              <p className="text-[11px] text-ink-2 mt-2 leading-relaxed">{job.progressMessage}</p>
            )}
          </section>
        )}

        {/* Output / Error / In-flight body */}
        <Result on={status} quiet how={status === 'completed' && FILM.has(lane) ? 'letterbox' : 'develop'}>
        <section className="mb-5">
          {/* hideLogs lanes show their logs (and plan) inside renderOutput, so not only when done */}
          {(status === 'completed' || (hideLogs && job)) && renderOutput && renderOutput(job)}
          {status === 'failed' && (
            renderError ? renderError(job) : (
              <div className="rounded-card border border-accent-rose/40 bg-accent-rose/10 p-4">
                <p className="text-sm font-semibold text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] mb-1">{missing ? 'Job not found' : 'Generation failed'}</p>
                <p className="text-ink-2 text-xs leading-relaxed">
                  {missing ? 'It may have been deleted, or the link is wrong.' : job?.error || error || 'Unknown error'}
                </p>
              </div>
            )
          )}
          {(status === 'queued' || status === 'processing') && (
            <div className="rounded-card border-2 border-dashed border-line-strong py-12 flex flex-col items-center gap-2">
              {worker ? (
                <WorkerWait size="lg" source={worker} className="px-4"
                  working={status === 'processing'} sign={`${allLogs.length}${job.progressMessage}`} />
              ) : (
                <>
                  <div className="w-12 h-12 rounded-full border-2 border-accent/30 border-t-accent motion-safe:animate-spin" />
                  <p className="text-sm text-ink-2 font-semibold">
                    {status === 'processing' ? 'Generating…' : job ? 'Queued…' : 'Loading…'}
                  </p>
                  <p className="text-[11px] text-ink-3 max-w-sm text-center px-4 leading-relaxed">
                    {error
                      ? `Live updates stopped: ${error}. Reload the page to check again.`
                      : 'This page survives refreshes — close the tab and come back any time. The worker keeps rendering even if you leave.'}
                  </p>
                </>
              )}
            </div>
          )}
        </section>
        </Result>

        {/* Live log feed — always rendered when there are any logs */}
        {!hideLogs && (
        <section className="glass-surface rounded-card overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-line bg-gradient-to-r from-accent/5 to-transparent">
            <div className="flex items-center gap-2">
              <span className={`w-1.5 h-1.5 rounded-full ${
                status === 'completed' ? 'bg-accent-emerald'
                : status === 'failed' ? 'bg-accent-rose'
                : paused ? 'bg-accent' : 'bg-accent-emerald motion-safe:animate-pulse'
              }`} />
              <span className="text-[10px] uppercase tracking-wider font-semibold text-ink-2">
                {status === 'completed' || status === 'failed'
                  ? 'Worker transcript'
                  : (paused ? 'paused' : 'live')} · <Roll quiet value={allLogs.length} /> {allLogs.length === 1 ? 'event' : 'events'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {(status === 'queued' || status === 'processing') && (
                <button type="button" onClick={() => setPaused(p => !p)}
                  className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 min-h-[32px] max-md:min-h-[44px] rounded-full border border-line hover:border-line-strong text-ink-2 hover:text-ink-1 transition-colors">
                  {paused ? <><CaretRightOutlined className="text-[9px]" /> Resume</>
                          : <><PauseOutlined className="text-[9px]" /> Pause</>}
                </button>
              )}
              <button type="button" onClick={refresh}
                className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 min-h-[32px] max-md:min-h-[44px] rounded-full border border-line hover:border-line-strong text-ink-2 hover:text-ink-1 transition-colors">
                <ReloadOutlined className="text-[9px]" /> Refresh
              </button>
              {allLogs.length > 0 && (
                <button type="button" onClick={() => setLogsOpen(true)}
                  className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 min-h-[32px] max-md:min-h-[44px] rounded-full border border-accent/40 hover:border-accent bg-accent/10 hover:bg-accent/20 text-accent transition-colors">
                  <ExpandAltOutlined className="text-[9px]" /> Expand
                </button>
              )}
            </div>
          </div>
          {/* data-theme="dark" — the worker transcript is a terminal; it
              stays a dark island in light mode so the log hue coding
              keeps its contrast (sanctioned nested-island pattern). */}
          <button type="button" data-theme="dark"
            onClick={() => allLogs.length > 0 && setLogsOpen(true)}
            className="block w-full text-left bg-surface-1 hover:bg-surface-2 transition-colors">
            <div className="max-h-80 overflow-y-auto p-4" data-lenis-prevent>
              {allLogs.length === 0 ? (
                <p className="text-center text-ink-3 text-xs py-6">
                  Waiting for the worker to emit its first event…
                </p>
              ) : (
                <ul className="space-y-1">
                  {allLogs.slice(-30).map((entry, i) => (
                    <li key={`${entry?.ts || i}-${i}`}
                        className={`text-[11px] font-mono leading-relaxed break-all ${i === Math.min(30, allLogs.length) - 1 ? 'mo-rise' : ''} ${logTone(entry?.msg || '')}`}>
                      {entry?.msg || ''}
                    </li>
                  ))}
                </ul>
              )}
              {allLogs.length > 30 && (
                <p className="text-[10px] text-ink-3 mt-2 text-center hover:text-accent transition-colors">
                  + {allLogs.length - 30} earlier events — click to view all
                </p>
              )}
            </div>
          </button>
        </section>
        )}

        {/* Full-history modal */}
        <Modal open={logsOpen} onCancel={() => setLogsOpen(false)} footer={null}
          width={760} centered closeIcon={null}
          styles={{
            content: { background: 'var(--surface-1)', padding: 0, borderRadius: 16, border: '1px solid var(--line-strong)' },
            body: { padding: 0 },
            header: { display: 'none' },
            mask: { backdropFilter: 'blur(6px)' },
          }}>
          {/* Dark terminal island — see note on the inline log feed. */}
          <div data-theme="dark" className="rounded-2xl overflow-hidden bg-surface-1">
          <div className="flex items-center justify-between px-5 py-3 border-b border-line bg-gradient-to-r from-accent/10 to-transparent">
            <h3 className="text-sm font-semibold text-ink-1 tracking-wide">
              Worker activity · <span className="font-mono text-accent break-all">{id}</span>
            </h3>
            <button onClick={() => setLogsOpen(false)}
              className="text-ink-2 hover:text-ink-1 text-xs px-2 py-1 min-h-[44px] min-w-[44px] rounded" aria-label="Close">✕</button>
          </div>
          <div className="max-h-[65vh] overflow-y-auto p-5 bg-surface-2" data-lenis-prevent>
            {allLogs.length === 0 ? (
              <p className="text-ink-3 text-sm text-center py-12">No events yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {allLogs.map((entry, i) => (
                  <li key={`${entry?.ts || i}-${i}`} className="flex gap-3 items-start">
                    <span className="text-[10px] font-mono text-ink-3 shrink-0 pt-0.5 select-none">
                      {fmtTs(entry?.ts)}
                    </span>
                    <span className={`text-[12px] font-mono leading-relaxed break-all ${logTone(entry?.msg || '')}`}>
                      {entry?.msg || ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          </div>
        </Modal>

        {/* Footer: back link */}
        <div className="mt-6 flex justify-center">
          <Link to={backTo}
            className="text-xs text-ink-3 hover:text-accent transition-colors flex items-center gap-1.5 min-h-[44px]">
            <ArrowLeftOutlined /> Back to {title} library
          </Link>
        </div>
      </div>
    </div>
  )
}
