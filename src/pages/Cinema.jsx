import { useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Input, Modal } from 'antd'
import { notice } from '../lib/notice'
import { ThunderboltOutlined, ReloadOutlined, BulbOutlined } from '@ant-design/icons'
import { submitCinema, listCinemaProjects, cinemaBulkAction, getCinemaStatus } from '../api/ai'
import PromptHelper from '../components/PromptHelper'
import StudioLibrary from '../components/StudioLibrary'
import FilmStrip from '../components/cinema/FilmStrip'
import Storyboard from '../components/cinema/Storyboard'
import { ActiveRendersPanel, CinemaCard, CinemaDiskStatsBanner } from '../components/cinema/CinemaLibrary'
import { Button, Slider } from '../components/ui'
import { Choice, Field, ShapePick } from '../components/aiVideo/fields'
import useQueryState from '../hooks/useQueryState'
import '../styles/video-studio.css'
import { followText } from '../components/effects/follow-text'

// `embedded` mode (passed when Cinema lives inside the AI Video tabs):
//   - drops the outer page wrapper (no extra pt-20 / min-h-screen)
//   - skips the document.title bump so AIVideo's title stays in charge
//   - tightens the header since AIVideo already shows its own hero
//
// `view` mode partitions what's rendered:
//   - 'all'     (default) — planner section + renderer + library, the
//                            standalone page experience
//   - 'planner' — header + planner section + inline renderer only
//   - 'library' — past projects only (StudioLibrary)
//
// This is what lets AIVideo expose two clean sibling tabs ("Cinema" and
// "Cinema Library") instead of embedding the whole standalone Cinema
// page as one nested-feeling tab.
// localStorage key — bookmark of the in-progress project so a fresh
// page-load can resume it. Only written after a "real" trigger
// (heroImageUrl set OR render-all clicked) so casual visitors who
// type a prompt + bounce don't litter the page.
const CINEMA_ACTIVE_KEY = 'sid-cinema-active-project'

const SHAPES = [{ key: '16:9', label: 'Wide' }, { key: '9:16', label: 'Reel' }, { key: '1:1', label: 'Square' }, { key: '21:9', label: 'Cinema' }]

export default function Cinema({ embedded = false, view = 'all', refreshKey = 0 }) {
  const navigate = useNavigate()
  // URL param `?p=<projectId>` is the source of truth for "which
  // project is the planner editing right now". When set, the planner
  // hydrates state from /api/cinema/status/:projectId on mount.
  const [searchParams, setSearchParams] = useSearchParams()
  const projectIdFromUrl = searchParams.get('p') || null
  const [masterPrompt, setMasterPrompt] = useState('')
  // Card-style selectors mirrored to URL so refresh restores the user's
  // choice. Free-text masterPrompt stays plain useState — too long for
  // URL, and the textarea is fine to start blank after refresh.
  const [shotCount, setShotCount]             = useQueryState('shots',     4,      { parse: Number })
  const [durationPerShot, setDurationPerShot] = useQueryState('dur',       5,      { parse: Number })
  const [aspectRatio, setAspectRatio]         = useQueryState('cAspect',   '16:9', { allowed: ['16:9', '9:16', '1:1', '21:9'] })
  const [resolution, setResolution]           = useQueryState('cRes',      '720p', { allowed: ['480p', '720p', '1080p'] })
  const [working, setWorking] = useState(false)
  const [project, setProject] = useState(null)
  const [error, setError] = useState(null)
  const [helperOpen, setHelperOpen] = useState(false)
  const [missing, setMissing] = useState(false)
  const promptBox = useRef(null)
  const [coachIdea, setCoachIdea] = useState('')
  const [coachResult, setCoachResult] = useState(null)
  const [coachError, setCoachError] = useState('')
  const [libraryRefresh, setLibraryRefresh] = useState(0)
  const prevRefreshKeyRef = useRef(refreshKey)

  useEffect(() => {
    if (!embedded) document.title = 'Cinema · Siddharth Fulia'
  }, [embedded])

  // Parent (AIVideo Tabs) bumps `refreshKey` on every tab change so the
  // newly-active tab reloads its lists. Without this, deleting in
  // Combine + switching to Cinema Library leaves stale counts +
  // disk-stats sitting on screen.
  useEffect(() => {
    if (refreshKey && refreshKey !== prevRefreshKeyRef.current) setLibraryRefresh(k => k + 1)
    prevRefreshKeyRef.current = refreshKey
  }, [refreshKey])

  // ─── Resume an in-progress planner session ─────────────────────────
  // On mount, look for a projectId to hydrate from. Priority order:
  //   1. ?p=<projectId> URL param (shareable, takes precedence)
  //   2. localStorage `sid-cinema-active-project` (only set after a
  //      "real" trigger fires — hero generated/uploaded, or render-all
  //      clicked. So casual visitors don't get a stale resume banner.)
  // Fetches the project row + sets master prompt + project state. The
  // existing child components (PlannedShotsPanel) already PATCH every
  // edit through patchCinemaProject, so the user just continues from
  // where they left off.
  useEffect(() => {
    if (view === 'library') return   // the library tab has no planner to fill
    let cancelled = false
    let candidate = projectIdFromUrl
    if (!candidate) {
      try { candidate = localStorage.getItem(CINEMA_ACTIVE_KEY) || null } catch {}
    }
    if (!candidate) return
    getCinemaStatus(candidate).then(({ data, error: err }) => {
      if (cancelled) return
      if (err || !data) {
        // Bookmark points at a deleted/missing project: clean up. Without an
        // answer nobody knows, so then it stays.
        if (/not found/i.test(err || '')) { try { localStorage.removeItem(CINEMA_ACTIVE_KEY) } catch {} }
        return
      }
      // A plan somebody shared can be looked at; it is changed in the browser it was made in.
      if (data.mine === false) {
        if (projectIdFromUrl) navigate(`/ai/video/cinema/${encodeURIComponent(candidate)}`, { replace: true })
        return
      }
      setProject(data)
      setMasterPrompt(data.masterPrompt || '')
      // Stamp the URL if it wasn't already set, so refresh = resume.
      if (!projectIdFromUrl) {
        const next = new URLSearchParams(searchParams)
        next.set('p', candidate)
        setSearchParams(next, { replace: true })
      }
      notice.info(`Your draft is back: ${data.shotPrompts?.length || data.shotCount || 0} shots`)
    })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // When the project's heroImageUrl gets set (Groq-gen or upload),
  // promote the projectId from "ephemeral draft" to "bookmarked draft"
  // by writing it into localStorage. This is the gate the user asked
  // for — drafts don't get auto-saved until they did real work.
  // Render-all clicks navigate to /ai/video/cinema/render/:renderId so the
  // bookmark also doubles as "where I was". Discarding the draft
  // clears localStorage (handled in requestClearPrompt below).
  useEffect(() => {
    if (project?.projectId && project?.heroImageUrl) {
      try { localStorage.setItem(CINEMA_ACTIVE_KEY, project.projectId) } catch {}
    }
  }, [project?.projectId, project?.heroImageUrl])

  // Discard the in-progress draft — clears the URL param + the
  // localStorage bookmark + resets local state. Used by the "Start
  // over" link in the resume banner.
  const discardDraft = () => {
    try { localStorage.removeItem(CINEMA_ACTIVE_KEY) } catch {}
    const next = new URLSearchParams(searchParams)
    next.delete('p')
    setSearchParams(next, { replace: true })
    setProject(null)
    setMasterPrompt('')
    notice.info('Draft discarded')
  }

  // Says what is missing next to the button and puts the cursor there.
  const start = () => {
    if (!masterPrompt.trim()) { setMissing(true); promptBox.current?.focus(); return }
    plan()
  }

  const plan = async () => {
    if (!masterPrompt.trim() || masterPrompt.trim().length < 5) {
      setError('Write at least five letters about the film.'); return
    }
    setError(null); setProject(null); setWorking(true)
    const { data, error: err } = await submitCinema({
      masterPrompt: masterPrompt.trim(), shotCount, durationPerShot, aspectRatio, resolution,
    })
    setWorking(false)
    if (err) { setError(err); return }
    setProject(data)
    setLibraryRefresh(k => k + 1)
    // Stamp the new project's id into the URL so refresh resumes the
    // draft right where the user left off. The localStorage bookmark
    // is held back until the user clears a higher gate (hero set or
    // render-all clicked) so we don't pollute the dashboard with
    // abandoned drafts. The URL alone is enough for a refresh-resume.
    if (data?.projectId) {
      const next = new URLSearchParams(searchParams)
      next.set('p', data.projectId)
      setSearchParams(next, { replace: false })
    }
    notice.success(`${data.shotCount} shots planned`)
  }

  // Confirm before clearing a master prompt that has real content. Tiny
  // friction is worth it — losing 200 chars of careful prose to a stray
  // tap on a 12px chip is exactly the kind of micro-tragedy the new
  // design system is supposed to prevent.
  const requestClearPrompt = () => {
    const trimmed = masterPrompt.trim()
    if (!trimmed) { setMasterPrompt(''); return }
    if (trimmed.length < 40) { setMasterPrompt(''); return }
    Modal.confirm({
      title: 'Clear what you wrote?',
      content: 'It can not be brought back.',
      okText: 'Clear',
      okType: 'danger',
      okButtonProps: { danger: true },
      cancelText: 'Keep',
      focusable: { autoFocusButton: 'cancel' },
      centered: true,
      onOk: () => setMasterPrompt(''),
    })
  }

  // Page wrapper: standalone gets the full cinematic backdrop with ambient
  // orbs + max-width cap so 1440p+ doesn't sprawl; embedded (inside the
  // AIVideo tabs) just renders the inner content so the host tab pane
  // controls layout.
  //
  // WARNING: Do NOT define `Outer` as a fresh component inside the render
  // body. React reads a new function reference on every render as "a
  // different component type at this position" and tears down + remounts
  // the entire subtree below — which, on this page, fires StudioLibrary's
  // mount effect (= a /api/cinema/list refetch) on every slider drag.
  // Inline the wrapper element instead of wrapping in a synthetic component.
  const showPlanner = view === 'all' || view === 'planner'
  const showLibrary = view === 'all' || view === 'library'
  const hasPlan = Array.isArray(project?.shotPrompts) && project.shotPrompts.length > 0

  const content = (
    <div className={embedded ? '' : 'max-w-5xl mx-auto'}>
        {!embedded && (
          <header className="mb-8">
            <h1 ref={followText} className="text-h1 text-ink-1">Cinema</h1>
            <p className="mt-3 max-w-[52ch] text-[17px] leading-relaxed text-ink-2">One idea becomes a list of shots, each shot is rendered, and they are joined into one film.</p>
          </header>
        )}

        {showPlanner && (
        <section aria-label="Plan a film" className="vs-panel">
          <div className="vs-part vs-write">
            <Input.TextArea ref={promptBox} value={masterPrompt} onChange={e => { setMasterPrompt(e.target.value); setMissing(false) }}
              aria-label="Describe the film"
              autoSize={{ minRows: 2, maxRows: 7 }} maxLength={500}
              className="vs-prompt" variant="borderless"
              placeholder="A samurai walks through a misty bamboo forest at dawn and finds an abandoned shrine" />
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button size="large" variant="tonal" className="vs-beside flex-1 sm:flex-none" icon={<BulbOutlined />} onClick={() => setHelperOpen(true)}>Help me write</Button>
              {masterPrompt && <Button size="large" variant="subtle" className="vs-beside" onClick={requestClearPrompt}>Clear</Button>}
              <Button variant="primary" className="vs-go w-full sm:ml-auto sm:w-auto" onClick={start} loading={working} icon={<ThunderboltOutlined />}>
                {working ? 'Planning' : `Plan ${shotCount} shots`}
              </Button>
            </div>
            <div className="mt-3 flex min-h-[24px] items-center justify-between gap-4 text-sm">
              <p role="status" className={missing ? 'font-semibold text-accent' : 'text-ink-2'}>{missing ? 'First write what the film is about.' : 'Planning writes one prompt per shot. Nothing is rendered yet.'}</p>
              <span className="shrink-0 tabular-nums text-ink-2">{masterPrompt.length} / 500</span>
            </div>
          </div>

          {!hasPlan && (
            <div className="vs-part !pb-0">
              <FilmStrip count={shotCount} seconds={durationPerShot} aspect={aspectRatio} />
            </div>
          )}

          <div className={`vs-part grid gap-x-10 gap-y-6 sm:grid-cols-2 ${hasPlan ? '' : '!border-t-0'}`}>
            <Field group label={`${shotCount} shots`} note={`${shotCount * durationPerShot} seconds in all`}>
              <Slider min={2} max={12} value={shotCount} onChange={setShotCount} ariaLabelForHandle="Shots" />
            </Field>
            <Field group label={`${durationPerShot} seconds each`}>
              <Slider min={3} max={10} value={durationPerShot} onChange={setDurationPerShot} ariaLabelForHandle="Seconds per shot" />
            </Field>
            <Field group label="Shape">
              <ShapePick options={SHAPES} value={aspectRatio} onChange={setAspectRatio} />
            </Field>
            <Field group label="Resolution">
              <Choice label="Resolution" options={['480p', '720p', '1080p']} value={resolution} onChange={setResolution} />
            </Field>
          </div>
        </section>
        )}

        {error && (
          <div role="alert" className="mo-unfold mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-accent-rose/10 p-6">
            <div className="min-w-0">
              <p className="text-lg font-semibold text-ink-1">The film could not be planned</p>
              <p className="mt-1 text-[15px] text-ink-1 break-words">{error}</p>
            </div>
            <Button size="large" variant="primary" onClick={plan} icon={<ReloadOutlined />}>Try again</Button>
          </div>
        )}

        <PromptHelper
          open={helperOpen} onClose={() => setHelperOpen(false)}
          family="cinema" currentPrompt={masterPrompt}
          idea={coachIdea} setIdea={setCoachIdea}
          coachResult={coachResult} setCoachResult={setCoachResult}
          coachError={coachError} setCoachError={setCoachError}
          onApply={(text) => { setMasterPrompt(text); setHelperOpen(false) }}
          onAppend={(text) => setMasterPrompt(masterPrompt.trim() ? `${masterPrompt.trim()} ${text}` : text)}
        />

        {/* The storyboard creates a cinema_renders row and goes to
            /ai/video/cinema/render/:renderId, where the chain runs. */}
        {showPlanner && hasPlan && (
          <Storyboard key={project.projectId} project={project} navigate={navigate} onDiscard={discardDraft}
            onShotsChange={(shotPrompts) => setProject(p => ({ ...p, shotPrompts }))} />
        )}

        {showLibrary && (
          <>
            <ActiveRendersPanel refreshKey={libraryRefresh}
              onChanged={() => setLibraryRefresh(k => k + 1)} />
            <StudioLibrary
              refreshKey={libraryRefresh}
              title="Your films"
              large
              listFn={({ status, page, limit }) => listCinemaProjects({ status, page, limit })}
              bulkFn={cinemaBulkAction}
              getId={(it) => it.projectId}
              statuses={['completed', 'rendering', 'planning', 'failed', 'all']}
              renderCard={(it, { selectMode, checked, onToggleSelect, onDelete }) => (
                <CinemaCard key={it.projectId} item={it}
                  selectMode={selectMode} checked={checked}
                  onToggleSelect={onToggleSelect} onDelete={onDelete} />
              )}
            />
            <CinemaDiskStatsBanner refreshKey={libraryRefresh} />
          </>
        )}
      </div>
  )

  if (embedded) return <div>{content}</div>
  return (
    <section className="relative min-h-screen bg-bg text-ink-1 page-top pb-16 px-4 sm:px-6 overflow-hidden">
      <div aria-hidden className="ambient-orb -top-32 left-1/2 -translate-x-1/2" />
      <div aria-hidden className="ambient-orb ambient-orb-cool -bottom-40 -right-32" />
      <div className="relative">{content}</div>
    </section>
  )
}
