import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { notice } from '../lib/notice'
import { watchJob } from '../lib/jobWatcher'
import { ArrowLeftOutlined, ReloadOutlined, PauseOutlined, CaretRightOutlined } from '@ant-design/icons'
import AmbientBackdrop from './redesign/ui/AmbientBackdrop'
import { Button } from './ui'
import { Result } from './redesign/motion'
import { JobLog, JobStage, JobStop } from './aiVideo/JobParts'
import { WORK_OF } from '../lib/pcWork'
import OrderLog from './order/OrderLog'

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
//   backTo       — Library route to return to ("/ai/video", "/ai/video/lipsync", ...)
//   getStatus    — async (id) => { data, error }; returns the job row
//   renderOutput — (job) => JSX; lane-specific completed/output card
//   workerOf?    — (job) => 'video' | 'picture' | … | 'cloud' | null; what runs it (default: my PC)

// What the page says about the job, large.
const HEADINGS = {
  planning:   ['Planned, not yet', 'made'],
  rendering:  ['Being made', 'now'],
  queued:     ['Waiting for its', 'turn'],
  processing: ['Being made', 'now'],
  completed:  ['It is', 'ready'],
  failed:     ['That did not', 'work'],
}

// These render frame by frame, so their progress is shown as frames.
const FILM = new Set(['video', 'cinema', 'lipsync', 'realism'])

export default function JobDetailPage({
  lane, title, backTo,
  getStatus, renderOutput,
  workerOf = () => WORK_OF[lane] ?? 'local',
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
  const [now, setNow] = useState(Date.now())
  const pollTimer = useRef(null)
  const pausedRef = useRef(false)
  useEffect(() => { pausedRef.current = paused }, [paused])

  useEffect(() => { document.title = `${title} · ${id} · Siddharth Fulia` }, [title, id])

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
      fetchStatus: async (how) => {
        if (pausedRef.current) return PAUSED
        const { data, error: err } = await getStatus(id, how)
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
    : null

  // The video form takes its prompt from the address.
  const again = lane === 'video' && job?.prompt ? `${backTo}?prompt=${encodeURIComponent(job.prompt)}` : null
  const live = status === 'queued' || status === 'processing'
  const [head, accent] = missing ? ['No such', 'job'] : HEADINGS[status] || [title, '']

  return (
    <>
    {/* page-top clears the fixed navbar (or the AI section's sub-nav). */}
    <div className="relative min-h-screen bg-bg text-ink-1 page-top pb-24 px-4 sm:px-6">
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />
      <div className="max-w-5xl mx-auto">
        <header className="mb-8">
          <Button size="large" variant="subtle" className="-ml-3" icon={<ArrowLeftOutlined />} onClick={() => navigate(backTo)}>
            {title}
          </Button>
          <h1 key={status} className="mt-3 text-h1 text-ink-1">
            {head}{accent && <> <span className="serif-accent text-grad">{accent}</span></>}
          </h1>
          {job?.prompt && (live || FILM.has(lane)) && (
            <p className="mt-4 line-clamp-4 max-w-[68ch] text-[17px] leading-relaxed text-ink-2" title={job.prompt}>{job.prompt}</p>
          )}
        </header>

        <Result on={status} quiet how={status === 'completed' && FILM.has(lane) ? 'letterbox' : 'develop'}>
        <section className="mb-8">
          {/* hideLogs lanes show their logs (and plan) inside renderOutput, so not only when done */}
          {(status === 'completed' || (hideLogs && job)) && renderOutput && renderOutput(job)}
          {status === 'failed' && (
            <JobStop film={FILM.has(lane)} after={startedAt && completedAt ? elapsed : null}
              pct={startedAt && completedAt && estTotal ? Math.min(96, Math.round((elapsed / estTotal) * 100)) : null}
              reason={missing ? 'It may have been deleted, or the link is wrong.' : job?.error || error || 'The worker gave no reason.'}>
              {again && <Button size="large" variant="primary" onClick={() => navigate(again)}>Use this prompt again</Button>}
              <Button size="large" variant={again ? 'secondary' : 'primary'} onClick={() => navigate(backTo)}>Back to {title}</Button>
            </JobStop>
          )}
          {live && (
            <JobStage film={FILM.has(lane)} pct={pct} elapsed={elapsed} remaining={remaining} message={job?.progressMessage}
              worker={worker} working={status === 'processing'} sign={`${allLogs.length}${job?.progressMessage}`}>
              <div className="mx-auto h-12 w-12 rounded-full border-2 border-white/20 border-t-accent motion-safe:animate-spin" />
              <p className="text-xl font-semibold">{status === 'processing' ? 'Your job is running' : job ? 'Your job is in line' : 'Looking for your job'}</p>
              <p className="text-[15px] leading-relaxed">
                {error
                  ? `Live updates stopped: ${error}. Reload the page to check again.`
                  : 'You can close this page and come back to it later.'}
              </p>
            </JobStage>
          )}
        </section>
        </Result>

        {!hideLogs && worker && <OrderLog className="mb-5" queue={lane} job={id} state={status} />}
        {!hideLogs && !missing && (
          <JobLog logs={allLogs} live={live} paused={paused} empty={live ? undefined : 'No lines were kept for this job.'}>
            {live && (
              <Button size="large" variant="subtle" onClick={() => setPaused(p => !p)} icon={paused ? <CaretRightOutlined /> : <PauseOutlined />}>
                {paused ? 'Resume' : 'Pause'}
              </Button>
            )}
            <Button size="large" variant="subtle" onClick={refresh} icon={<ReloadOutlined />}>Refresh</Button>
          </JobLog>
        )}

        <p className="mt-6 text-sm text-ink-2 break-all">Job {id}</p>
      </div>
    </div>
    </>
  )
}
