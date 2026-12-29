import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CopyOutlined, SendOutlined, DownloadOutlined, ReloadOutlined } from '@ant-design/icons'
import { notice } from '../lib/notice'
import { pollBeside, watchJobEvents } from '../lib/jobWatcher'
import JobDetailPage from '../components/JobDetailPage'
import { Button } from '../components/ui'
import { Arrive, Roll } from '../components/redesign/motion'
import { getCinemaStatus, listCinemaRenders, getCinemaRenderLogs } from '../api/ai'

// CinemaDetail renders /ai/video/cinema/:projectId. The cinema project itself
// isn't a single worker job — its logs are spread across N shot jobIds
// and the combine step, all tagged by cinemaRenderId in job_logs. So
// instead of the generic JobDetailPage worker transcript (which always
// shows "Worker transcript · 0 events" for cinema projects), we pull
// the latest render's unified-by-render log stream + add a Download
// button when the combine has finished.
//
// JobDetailPage's worker transcript section is hidden via hideLogs prop
// — we pass our own rich panel through renderOutput instead.

function CinemaOutput({ job }) {
  const navigate = useNavigate()
  const shots = Array.isArray(job?.shotPrompts) ? job.shotPrompts : []
  const copy = async (t) => {
    try { await navigator.clipboard.writeText(t); notice.success('Copied') }
    catch { notice.error('Copy was blocked by the browser') }
  }
  const sendToAIVideo = (t) => {
    if (!t || !t.trim()) return
    const qs = new URLSearchParams({
      prompt: t.trim(),
      provider: 'optimized',
      mode: 'balanced',
      music: '1',
    }).toString()
    navigate(`/ai/video?${qs}`)
  }

  // ── Resolve the download URL — set onto cinema_projects.outputUrl by
  //     the BE orchestrator when the combine completes. Falls back to
  //     null when the project hasn't finished yet.
  const beBase = import.meta.env.VITE_BE_URL || ''
  const downloadHref = job?.outputUrl
    ? (job.outputUrl.startsWith('http') ? job.outputUrl : `${beBase}${job.outputUrl}`)
    : null

  // ── Latest-render unified logs. The cinema_renders table tracks one
  //     row per render attempt; we ask for the most recent and stream
  //     its logs. If the user has never rendered this project, this
  //     stays empty — that's accurate (there really are no logs yet).
  const [latestRender, setLatestRender] = useState(null)
  const [logs, setLogs] = useState([])
  const sinceRef = useRef(0)

  useEffect(() => {
    if (!job?.projectId) return
    let cancelled = false
    listCinemaRenders({ projectId: job.projectId, page: 1, pageSize: 1 }).then(({ data }) => {
      if (cancelled) return
      const row = Array.isArray(data?.items) ? data.items[0] : null
      setLatestRender(row || null)
    })
    return () => { cancelled = true }
  }, [job?.projectId])

  // Log tail: SSE events on the renderId pull fresh lines immediately; the
  // interval is just a safety net (15s with SSE live, 1.5s without). Once
  // terminal, drop to a slow refresh (10s) so an already-completed
  // render still gets the occasional sync if the user leaves the tab open.
  useEffect(() => {
    if (!latestRender?.renderId) return undefined
    let cancelled = false
    const tick = async () => {
      if (cancelled) return
      const since = sinceRef.current
      const { data } = await getCinemaRenderLogs(latestRender.renderId, since, 500)
      if (cancelled || !data || since !== sinceRef.current) return
      const incoming = Array.isArray(data.logs) ? data.logs : []
      if (incoming.length) {
        setLogs(prev => [...prev, ...incoming].slice(-2000))
        sinceRef.current = data.nextSince || sinceRef.current
      }
    }
    tick()
    const terminal = ['completed', 'failed', 'cancelled'].includes(latestRender.status)
    const sub = terminal ? null : watchJobEvents(latestRender.renderId, tick)
    const stopPoll = pollBeside([sub], tick, terminal ? 10000 : 1500, 15000)
    return () => { cancelled = true; stopPoll(); if (sub) sub() }
  }, [latestRender?.renderId, latestRender?.status])

  // Manual refresh — useful when the user just hit Render in another
  // tab and wants to pull the new log lines without waiting for the
  // next poll tick.
  const refreshLogs = async () => {
    if (!latestRender?.renderId) return
    sinceRef.current = 0
    setLogs([])
    const { data } = await getCinemaRenderLogs(latestRender.renderId, 0, 500)
    if (!data) return
    setLogs(Array.isArray(data.logs) ? data.logs : [])
    sinceRef.current = data.nextSince || 0
  }

  return (
    <div className="space-y-3">
      {/* Download + render-status banner. Shown only when there's a
          combine artifact to download or a render in flight worth
          tracking — keeps the page tidy for fresh, never-rendered
          projects. */}
      {(downloadHref || latestRender) && (
        <div className="rounded-2xl border border-accent-emerald/30 bg-gradient-to-br from-accent-emerald/10 to-accent/10 p-4 flex flex-wrap items-center gap-3 justify-between">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]">Latest render</p>
            <p className="text-sm text-ink-1 mt-1">
              {latestRender
                ? <>render <span className="font-mono text-accent">{latestRender.renderId.slice(-12)}</span> · status <span className="font-mono text-accent">{latestRender.status}</span></>
                : 'No render attempts yet — hit "Render" on a shot to start.'}
            </p>
          </div>
          {latestRender && (
            <Link to={`/ai/video/cinema/render/${encodeURIComponent(latestRender.renderId)}`}
              className="inline-flex min-h-[44px] items-center text-xs font-semibold text-ink-1 underline underline-offset-4">
              Open render
            </Link>
          )}
          {downloadHref && (
            <a href={downloadHref}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-accent-emerald/50 bg-accent-emerald/15 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] hover:bg-accent-emerald/25">
              <DownloadOutlined /> Download combined mp4
            </a>
          )}
        </div>
      )}

      {/* Per-shot list + per-shot Render-in-AI-Video shortcut */}
      {shots.length > 0 && (
        <div className="glass-surface rounded-card p-4 space-y-3">
          {job.projectId && (
            <Button size="large" variant="tonal" className="w-full sm:w-auto !min-h-[44px]"
              onClick={() => navigate(`/ai/video?tab=cinema&p=${encodeURIComponent(job.projectId)}`)}>
              Open in the planner to edit or render
            </Button>
          )}
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-accent">{shots.length} planned shots</h3>
            <span className="text-[10px] font-mono text-ink-3">
              {job.shotCount || shots.length} · {job.aspectRatio} · {job.resolution}
            </span>
          </div>
          {job.masterPrompt && (
            <p className="text-[11px] text-ink-2 leading-relaxed italic border-l-2 border-accent/40 pl-3">
              {job.masterPrompt}
            </p>
          )}
          <Arrive how="right">
          <ol className="mo-chain space-y-2">
            {shots.map((p, i) => (
              <li key={i} className="relative rounded-lg border border-line bg-surface-elevated p-3 hover:border-accent/40 transition-colors">
                <div className="flex items-center justify-between mb-1 gap-2 flex-wrap">
                  <span className="text-[10px] font-mono text-accent font-bold">SHOT {i + 1}</span>
                  <div className="flex items-center gap-1">
                    <button onClick={() => copy(p)}
                      className="text-[10px] flex items-center gap-1 px-2 py-0.5 rounded bg-surface-2 hover:bg-surface-2/70 text-ink-2 min-h-[44px] sm:min-h-[32px]">
                      <CopyOutlined /> Copy
                    </button>
                    <button onClick={() => sendToAIVideo(p)}
                      className="text-[10px] flex items-center gap-1 px-2 py-0.5 rounded bg-accent/10 hover:bg-accent/20 text-accent border border-accent/40 min-h-[44px] sm:min-h-[32px]">
                      <SendOutlined /> Render
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-ink-2 font-mono leading-relaxed">{p}</p>
              </li>
            ))}
          </ol>
          </Arrive>
        </div>
      )}

      {/* Unified logs — replaces the generic "Worker transcript · 0
          events" panel (hidden via JobDetailPage's hideLogs prop). Logs
          come from job_logs filtered by cinemaRenderId, ordered ASC by
          ts, with `shotIndex` computed server-side. */}
      {latestRender && (
        <section className="glass-surface rounded-card overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-line bg-gradient-to-r from-accent/5 to-transparent">
            <div className="flex items-center gap-2">
              <span className={`w-1.5 h-1.5 rounded-full ${
                latestRender.status === 'completed' ? 'bg-accent-emerald'
                : latestRender.status === 'failed' ? 'bg-accent-rose'
                : 'bg-accent motion-safe:animate-pulse'
              }`} />
              <span className="text-[10px] uppercase tracking-wider font-semibold text-ink-2">
                Combined logs · <Roll quiet value={logs.length} /> {logs.length === 1 ? 'event' : 'events'}
              </span>
            </div>
            <button onClick={refreshLogs}
              className="flex min-h-[44px] sm:min-h-[32px] items-center gap-1 text-[10px] font-semibold px-3 py-0.5 rounded-full border border-line hover:border-line-strong text-ink-2 hover:text-ink-1 transition-colors">
              <ReloadOutlined className="text-[9px]" /> Refresh
            </button>
          </div>
          <div data-theme="dark" className="max-h-96 overflow-y-auto p-3 bg-surface-1" data-lenis-prevent>
            {logs.length === 0 ? (
              <p className="text-center text-ink-3 text-xs py-6">
                No logs yet — they stream in as each shot runs.
              </p>
            ) : (
              <ul className="space-y-0.5 text-[11px] font-mono leading-snug">
                {logs.slice(-200).map((line, idx) => {
                  const shotLabel = line.shotIndex === -1
                    ? 'COMBINE'
                    : (line.shotIndex != null ? `SHOT ${String(line.shotIndex + 1).padStart(2, '0')}` : '─')
                  const shotTone = line.shotIndex === -1
                    ? 'text-[color-mix(in_srgb,theme(colors.violet.400)_55%,rgb(var(--ink-1-c)))]'
                    : (line.shotIndex != null ? 'text-accent' : 'text-ink-3')
                  return (
                    <li key={`${line.ts}-${idx}`} className="grid grid-cols-[80px_minmax(0,1fr)] gap-2 items-baseline">
                      <span className={`${shotTone} text-[9px] uppercase tracking-wider`}>{shotLabel}</span>
                      <span className="text-ink-2 break-words">{line.msg}</span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  )
}

export default function CinemaDetail() {
  return <JobDetailPage
    lane="cinema"
    title="Cinema"
    accentClass="text-ink-1"
    backTo="/ai/video?tab=cinema"
    getStatus={getCinemaStatus}
    idKey="projectId"
    workerOf={() => null}
    hideLogs
    renderOutput={(job) => <CinemaOutput job={job} />}
  />
}
