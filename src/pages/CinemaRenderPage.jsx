// CinemaRenderPage — /ai/video/cinema/render/:renderId
//
// Resumable live-logs view for one Cinema render attempt. Loads:
//   1. The render row from /api/cinema/render/:renderId (status, phase,
//      currentShotIndex, shotJobIds, combineJobId, finalDownloadHref).
//   2. The parent project (shotPrompts + duration + aspect + resolution)
//      — included in the same response so the page renders with one
//      round-trip on cold load.
// Then renders <CinemaRenderer> with both hydrated as props. The chain
// orchestrator inside CinemaRenderer reads shotJobIds to mark already-
// completed shots as such, and the user clicks Start/Resume to continue
// from `currentShotIndex` — completed shots are skipped so we don't
// burn GPU re-generating what's already on Cloudinary.
//
// Refresh-safety: this whole page is read-only on mount. The chain only
// runs after the user clicks Start/Resume. Two tabs open on the same
// renderId can't cause duplicate generations (the second tab sees the
// shotJobIds populated and the chain skips them).

import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Modal } from 'antd'
import { ArrowLeftOutlined, SlidersOutlined, UnorderedListOutlined } from '@ant-design/icons'
import { getCinemaRender, getCinemaRenderLogs } from '../api/ai'
import { pollBeside, watchJobEvents } from '../lib/jobWatcher'
import CinemaRenderer from '../components/cinema/CinemaRenderer'
import { FIELDS } from '../components/cinema/facts'
import { JobLog } from '../components/aiVideo/JobParts'
import StudioTheme from '../components/aiVideo/StudioTheme'
import { Bone, Button } from '../components/ui'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'

const POLL_INTERVAL_MS = 3000

export default function CinemaRenderPage() {
  const { renderId } = useParams()
  const navigate = useNavigate()
  const [render, setRender] = useState(null)
  const [project, setProject] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  // §69 — read-only "everything we sent to the model" panel. Pulls
  // from `project` + `render` already on this page; never edits.
  const [specsOpen, setSpecsOpen] = useState(false)
  // One list of every line across all shots and the joining.
  const [unifiedLogsOpen, setUnifiedLogsOpen] = useState(false)
  const [unifiedLogs, setUnifiedLogs] = useState([])
  const unifiedSinceRef = useRef(0)
  const finishedRef = useRef(false)

  useEffect(() => {
    document.title = `Cinema render · ${renderId?.slice(-8) || ''}`
  }, [renderId])

  // Cold load + lightweight poll. Polls every 3s as long as the render
  // is not in a terminal state — keeps the page state in sync with any
  // ANOTHER tab running the chain. When the chain runs in THIS tab,
  // CinemaRenderer PATCHes the row inline; the poll is the catch-all.
  useEffect(() => {
    let cancelled = false
    const fetchOnce = async () => {
      const { data, error: fetchError } = await getCinemaRender(renderId)
      if (cancelled) return
      if (fetchError) {
        // shown only while there is no render yet; one bad poll must not
        // replace a page that is already up
        setError(fetchError)
        setLoading(false)
        return
      }
      setError(null)
      if (data) {
        finishedRef.current = data.status === 'completed'
        setRender(data)
        if (data.project) setProject(data.project)
      }
      setLoading(false)
    }
    fetchOnce()
    // SSE events on the renderId refresh immediately; the interval is the
    // catch-all (15s with SSE live, 3s without). A finished film never
    // changes; a failed or cancelled one can be resumed, so keep watching.
    const sub = watchJobEvents(renderId, fetchOnce)
    const stopPoll = pollBeside([sub], () => { if (!finishedRef.current) fetchOnce() }, POLL_INTERVAL_MS, 15000)
    return () => { cancelled = true; stopPoll(); if (sub) sub() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderId])

  // Unified log poller — runs only when the user has the panel open.
  // Cursor-based via `since` so each tick only fetches new lines.
  useEffect(() => {
    if (!unifiedLogsOpen || !renderId) return undefined
    let cancelled = false
    const fetchTail = async () => {
      const since = unifiedSinceRef.current
      const { data } = await getCinemaRenderLogs(renderId, since, 500)
      if (cancelled || !data || since !== unifiedSinceRef.current) return
      const incoming = Array.isArray(data.logs) ? data.logs : []
      if (incoming.length > 0) {
        setUnifiedLogs(prev => [...prev, ...incoming].slice(-2000))
        unifiedSinceRef.current = data.nextSince || unifiedSinceRef.current
      }
    }
    fetchTail()
    const sub = watchJobEvents(renderId, fetchTail)
    const stopPoll = pollBeside([sub], fetchTail, 1500, 15000)
    return () => { cancelled = true; stopPoll(); if (sub) sub() }
  }, [unifiedLogsOpen, renderId])

  const page = (children) => (
    <StudioTheme>
      <div className="relative min-h-screen bg-bg text-ink-1 page-top pb-24 px-4 sm:px-6">
        <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />
        <div className="max-w-5xl mx-auto">{children}</div>
      </div>
    </StudioTheme>
  )
  const back = <Button size="large" variant="subtle" className="-ml-3" icon={<ArrowLeftOutlined />} onClick={() => navigate('/ai/video?tab=cinema')}>Cinema</Button>
  const heading = 'mt-3 text-[clamp(2.5rem,5.4vw,4.25rem)] font-semibold leading-none tracking-tight text-ink-1'

  if (loading) {
    return page(
      <div role="status" aria-label="Loading the render">
        {back}
        <Bone className="mt-3 h-16 w-2/3" />
        <Bone className="mt-5 h-5 w-full max-w-[60ch]" />
        <Bone className="mt-10 h-[min(460px,60vh)] w-full !rounded-[30px]" />
      </div>
    )
  }

  if (!render) {
    return page(
      <>
        {back}
        <h1 className={heading}>No such <span className="serif-accent text-grad">render</span></h1>
        <div role="alert" className="mt-8 rounded-[28px] bg-accent-rose/10 p-6 sm:p-8">
          <p className="max-w-[62ch] text-[17px] leading-relaxed text-ink-1">{/not found/i.test(error || '') || !error ? 'It may have been deleted, or the link is wrong.' : error}</p>
          <Button size="large" variant="primary" className="mt-5" onClick={() => navigate('/ai/video?tab=cinema-library')}>To your films</Button>
        </div>
      </>
    )
  }

  // CinemaRenderer reads `initialRender.shotJobIds` for the state of each shot
  // and PATCHes the row by `renderId` after every step.
  return page(
    <>
      <div className="mb-3 flex items-center justify-between gap-2">
        {back}
        <Button size="large" variant="subtle" className="-mr-3" icon={<SlidersOutlined />} onClick={() => setSpecsOpen(true)}>Settings</Button>
      </div>

      {project?.shotPrompts?.length
        ? <CinemaRenderer project={project} renderId={renderId} initialRender={render} />
        : <h1 className={heading}>This render has no <span className="serif-accent text-grad">shots</span></h1>}

      {/* Every line of all shots in one list, asked for once it is open. */}
      <div className="mt-6">
        {unifiedLogsOpen
          ? (
            <div className="mo-unfold">
              <JobLog logs={unifiedLogs} live={!['completed', 'failed', 'cancelled'].includes(render.status)} empty="Nothing yet. Lines appear as each shot runs.">
                <Button size="large" variant="subtle" aria-expanded onClick={() => setUnifiedLogsOpen(false)}>Close</Button>
              </JobLog>
            </div>
          )
          : <Button size="large" aria-expanded={false} icon={<UnorderedListOutlined />} onClick={() => setUnifiedLogsOpen(true)}>One log for all shots</Button>}
      </div>

      <p className="mt-6 text-sm text-ink-2 break-all">Render {renderId}</p>

      <RenderSpecsModal
        open={specsOpen}
        onClose={() => setSpecsOpen(false)}
        project={project}
        render={render}
      />
    </>
  )
}

const ENGINE = { optimized: 'Studio Turbo', local: 'Studio Max', zsky: 'ZSky Cloud' }

/** Everything this render was given: read only, from the project and the render row. */
function RenderSpecsModal({ open, onClose, project, render }) {
  if (!project && !render) return null
  const director = project?.directorState || {}
  const rules = Array.isArray(director.negativeContinuityRules) ? director.negativeContinuityRules : []
  const shots = Array.isArray(project?.shotPrompts) ? project.shotPrompts : []
  const jobs = Array.isArray(render?.shotJobIds) ? render.shotJobIds : []
  const facts = (list, values = {}) => list.map(([key, label]) => [label, values[key]])

  return (
    <Modal open={open} onCancel={onClose} footer={null} centered width={800} title="What this render was given">
      <div className="max-h-[70vh] space-y-9 overflow-y-auto pr-2 pt-2" data-lenis-prevent>
        {project?.masterPrompt && <p className="max-w-[62ch] text-[17px] leading-relaxed text-ink-1">{project.masterPrompt}</p>}
        <Given title="Film" facts={[
          ['Shots', render?.shotCount ?? project?.shotCount],
          ['Each', project?.durationPerShot && `${project.durationPerShot} seconds`],
          ['Shape', project?.aspectRatio],
          ['Resolution', project?.resolution],
          ['Engine', ENGINE[render?.provider] || render?.provider],
          ['Quality', render?.provider === 'optimized' && render.optimizedMode],
          ['Model', render?.provider === 'local' && (render.beastModel || 'wan-2.2')],
          ['Seed', project?.lockedSeed],
          ['Motion', project?.motionStrength],
          ['Continuity', project?.continuityMode === false ? 'off' : 'on'],
          ['Realism', project?.realismMode === false ? 'off' : 'on'],
        ]} />
        <section>
          <h3 className="mb-3 text-lg font-semibold text-ink-1">First picture</h3>
          {project?.heroImageUrl
            ? <img src={project.heroImageUrl} alt="The picture the film starts from" className="aspect-video w-full max-w-md rounded-[20px] object-cover" />
            : <p className="text-[15px] text-ink-2">None. The first shot was made from its words alone.</p>}
        </section>
        <Given title="World" facts={facts(FIELDS.world, project?.continuityBible)} />
        <Given title="Movement" facts={facts(FIELDS.physicalState, director.physicalState)} />
        <Given title="Camera" facts={facts(FIELDS.cameraState, director.cameraState)} />
        <Given title="Mood" facts={facts(FIELDS.emotionArc, director.emotionArc)} />
        {rules.length > 0 && (
          <section>
            <h3 className="mb-3 text-lg font-semibold text-ink-1">Never</h3>
            <ul className="list-disc space-y-1 pl-5 text-[15px] leading-relaxed text-ink-1">{rules.map((rule, i) => <li key={i}>{rule}</li>)}</ul>
          </section>
        )}
        <section>
          <h3 className="mb-3 text-lg font-semibold text-ink-1">Shots</h3>
          <ol className="divide-y divide-line">
            {shots.map((action, i) => (
              <li key={i} className="flex gap-4 py-3">
                <span className="w-6 shrink-0 text-xl font-semibold tabular-nums text-ink-1">{i + 1}</span>
                <div className="min-w-0">
                  <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink-1">{action}</p>
                  {(project.shotMusic?.[i] || jobs[i]) && <p className="mt-1 break-all text-sm text-ink-2">{[project.shotMusic?.[i] && 'with music', jobs[i] && `job ${jobs[i]}`].filter(Boolean).join(', ')}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
        <p className="break-all text-sm text-ink-2">Project {project?.projectId || render?.projectId}, render {render?.renderId}</p>
      </div>
    </Modal>
  )
}

function Given({ title, facts }) {
  const shown = facts.filter(([, value]) => value != null && value !== '' && value !== false)
  if (!shown.length) return null
  return (
    <section>
      <h3 className="mb-3 text-lg font-semibold text-ink-1">{title}</h3>
      <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3">
        {shown.map(([name, value]) => (
          <div key={name} className="min-w-0">
            <dt className="text-sm text-ink-2">{name}</dt>
            <dd className="mt-0.5 break-words text-[15px] font-medium leading-snug text-ink-1">{String(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
