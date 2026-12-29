import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CopyOutlined, EditOutlined, ReloadOutlined, VideoCameraOutlined } from '@ant-design/icons'
import { notice } from '../lib/notice'
import { pollBeside, watchJobEvents } from '../lib/jobWatcher'
import JobDetailPage from '../components/JobDetailPage'
import { Button } from '../components/ui'
import { Arrive } from '../components/redesign/motion'
import { Film, JobLog } from '../components/aiVideo/JobParts'
import FilmStrip from '../components/cinema/FilmStrip'
import { getCinemaStatus, listCinemaRenders, getCinemaRenderLogs } from '../api/ai'

// /ai/video/cinema/:projectId. A cinema project is not one worker job: its lines
// are spread over the shots and the joining. So the log of JobDetailPage is
// switched off (hideLogs) and the latest render's lines are shown here.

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

  const page = `/ai/video/cinema/render/${encodeURIComponent(latestRender?.renderId || '')}`
  const planner = job.projectId && (
    <Button size="large" variant={downloadHref ? undefined : 'primary'} icon={<EditOutlined />}
      onClick={() => navigate(`/ai/video?tab=cinema&p=${encodeURIComponent(job.projectId)}`)}>Open in the planner</Button>
  )
  const render = latestRender && <Button size="large" onClick={() => navigate(page)}>Open the render</Button>
  const seconds = job.durationPerShot || 5

  return (
    <div>
      {job.masterPrompt && <p className="-mt-4 mb-8 max-w-[68ch] text-[17px] leading-relaxed text-ink-2">{job.masterPrompt}</p>}

      {downloadHref ? (
        <Film url={downloadHref} name={`cinema-${job.projectId}.mp4`}
          facts={[['Shots', job.shotCount || shots.length], ['Length', `${(job.shotCount || shots.length) * seconds} seconds`], ['Shape', job.aspectRatio], ['Resolution', job.resolution]]}>
          {render}
          {planner}
        </Film>
      ) : (
        <>
          {shots.length > 0 && <FilmStrip count={shots.length} seconds={seconds} aspect={job.aspectRatio} shots={shots} first={job.heroImageUrl} />}
          <div className="mt-5 flex flex-wrap gap-2">{planner}{render}</div>
        </>
      )}

      {shots.length > 0 && (
        <section aria-label="Shots" className="mt-14">
          <h2 className="mb-2 text-2xl font-semibold tracking-tight text-ink-1">{shots.length} shots</h2>
          <Arrive how="right">
            <ol className="divide-y divide-line">
              {shots.map((text, i) => (
                <li key={i} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-5">
                  <span className="shot-no w-9 text-ink-1">{i + 1}</span>
                  <p className="min-w-0 flex-1 basis-64 text-[17px] leading-relaxed text-ink-1">{text}</p>
                  <div className="-ml-3 flex sm:ml-0">
                    <Button size="large" variant="subtle" icon={<CopyOutlined />} onClick={() => copy(text)}>Copy</Button>
                    <Button size="large" variant="subtle" icon={<VideoCameraOutlined />} title="Opens Generate with this text" onClick={() => sendToAIVideo(text)}>Render alone</Button>
                  </div>
                </li>
              ))}
            </ol>
          </Arrive>
        </section>
      )}

      {/* the lines of all shots, by the time they were written */}
      {latestRender && (
        <div className="mt-10">
          <JobLog logs={logs} live={!['completed', 'failed', 'cancelled'].includes(latestRender.status)} empty="Nothing yet. Lines appear as each shot runs.">
            <Button size="large" variant="subtle" onClick={refreshLogs} icon={<ReloadOutlined />}>Refresh</Button>
          </JobLog>
        </div>
      )}
    </div>
  )
}

export default function CinemaDetail() {
  return <JobDetailPage
    lane="cinema"
    title="Cinema"
    backTo="/ai/video?tab=cinema"
    getStatus={getCinemaStatus}
    idKey="projectId"
    workerOf={() => null}
    hideLogs
    renderOutput={(job) => <CinemaOutput job={job} />}
  />
}
