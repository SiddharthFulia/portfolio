import { useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Input, Select, Modal, Alert } from 'antd'
import { notice } from '../lib/notice'
import { VideoCameraOutlined, ThunderboltOutlined, ReloadOutlined, BulbOutlined, DeleteOutlined } from '@ant-design/icons'
import { submitCinema, listCinemaProjects, cinemaBulkAction, getCinemaStatus } from '../api/ai'
import PromptHelper from '../components/PromptHelper'
import StudioLibrary from '../components/StudioLibrary'
import Storyboard from '../components/cinema/Storyboard'
import { ActiveRendersPanel, CinemaCard, CinemaDiskStatsBanner } from '../components/cinema/CinemaLibrary'
import { Button, Slider } from '../components/ui'
import useQueryState from '../hooks/useQueryState'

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
  const [coachIdea, setCoachIdea] = useState('')
  const [coachResult, setCoachResult] = useState(null)
  const [coachError, setCoachError] = useState('')
  const [libraryRefresh, setLibraryRefresh] = useState(0)
  const prevRefreshKeyRef = useRef(refreshKey)

  useEffect(() => {
    if (!embedded) document.title = 'Cinema · Sid'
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
        // Bookmark points at a deleted/missing project — clean up.
        try { localStorage.removeItem(CINEMA_ACTIVE_KEY) } catch {}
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
      notice.info(`Resuming draft · ${data.shotPrompts?.length || data.shotCount || 0} shots`)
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
    notice.info('Draft cleared.')
  }

  const plan = async () => {
    if (!masterPrompt.trim() || masterPrompt.trim().length < 5) {
      setError('Master prompt must be at least 5 characters'); return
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
    notice.success(`Planned ${data.shotCount} shots — review and render below.`)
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
      title: 'Clear the master prompt?',
      content: 'You\'ll lose what you\'ve written. This can\'t be undone.',
      okText: 'Clear',
      okType: 'danger',
      okButtonProps: { danger: true },
      cancelText: 'Keep',
      autoFocusButton: 'cancel',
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

  const content = (
    <div className={embedded ? '' : 'max-w-5xl mx-auto'}>
        {!embedded && (
          <header className="mb-8">
            <div className="flex items-center gap-3">
              <VideoCameraOutlined className="text-accent text-2xl" />
              <h1 className="text-3xl sm:text-5xl font-bold leading-tight text-ink-1">
                Cinema
              </h1>
            </div>
            <p className="mt-3 text-sm text-fg-secondary max-w-2xl leading-relaxed">
              Multi-shot orchestration. Type one master prompt → Groq breaks it
              into N shot prompts → render each via the AI Video lane → stitch.
              <span className="text-accent"> Beta — planning works; rendering is manual via Reel for now.</span>
            </p>
          </header>
        )}

        {/* Master prompt — wrapped in luxe-card so the form has surface
            chrome on the bare page; matches YoutubeDl + AI Video. */}
        {showPlanner && (
        <section className="mb-6">
          <div className="luxe-card p-5 sm:p-6 space-y-5">
            <div>
              {/* flex-wrap so on narrow screens the action buttons drop to a
                  new line below the label instead of overflowing. tap-44 on
                  the action chips so the hit area meets WCAG on phone. */}
              <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
                <label className="text-[11px] uppercase tracking-wider text-ink-2 font-mono">Master prompt</label>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button type="button" onClick={() => setHelperOpen(true)}
                    title="AI helper + sample stories"
                    className="tap-44 px-3 py-1.5 text-[11px] font-semibold rounded-full border border-amber-500/40 hover:border-amber-400 bg-amber-500/10 hover:bg-amber-500/20 text-accent transition-colors inline-flex items-center gap-1.5">
                    <BulbOutlined className="text-[11px]" /> Help me write
                  </button>
                  {masterPrompt && (
                    <button type="button" onClick={requestClearPrompt}
                      className="tap-44 px-2 text-[11px] text-ink-3 hover:text-ink-2 transition-colors">
                      clear
                    </button>
                  )}
                </div>
              </div>
              <Input.TextArea value={masterPrompt} onChange={e => setMasterPrompt(e.target.value)}
                autoSize={{ minRows: 3, maxRows: 8 }}
                placeholder='e.g. "A samurai walking through a misty bamboo forest at dawn, finding an abandoned shrine"'
                maxLength={500} showCount />
            </div>

            {/* Settings — stacks on phone, 2-col on tablet, 4-col on desktop.
                Numeric values get tabular-nums so the slider readout doesn't
                jitter as the user drags. */}
            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-surface-elevated border border-line"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              <div>
                <label className="text-[11px] uppercase tracking-wider text-ink-2 font-mono mb-2 block">
                  Shot count · <span className="text-accent">{shotCount}</span>
                </label>
                <Slider accent="amber" min={2} max={12} value={shotCount} onChange={setShotCount} />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-ink-2 font-mono mb-2 block">
                  Sec per shot · <span className="text-accent">{durationPerShot}s</span>
                </label>
                <Slider accent="amber" min={3} max={10} value={durationPerShot} onChange={setDurationPerShot} />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-ink-2 font-mono mb-2 block">Aspect</label>
                <Select className="w-full" value={aspectRatio} onChange={setAspectRatio}
                  options={['16:9','9:16','1:1','21:9'].map(v => ({ value: v, label: v }))}
                  style={{ width: '100%' }} />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-ink-2 font-mono mb-2 block">Resolution</label>
                <Select className="w-full" value={resolution} onChange={setResolution}
                  options={['480p','720p','1080p'].map(v => ({ value: v, label: v }))}
                  style={{ width: '100%' }} />
              </div>
            </div>

            {/* Plan button — full-width on phone, right-aligned auto on
                tablet+. Min height 48 = comfortable thumb target. */}
            <div className="flex justify-end pt-1">
              <Button
                variant="primary"
                size="large"
                onClick={plan}
                disabled={working || !masterPrompt.trim()}
                loading={working}
                icon={!working && <ThunderboltOutlined />}
                className="w-full sm:w-auto !min-h-[48px] !rounded-lg !font-bold"
              >
                {working ? 'Planning…' : `Plan ${shotCount} shots`}
              </Button>
            </div>
          </div>
        </section>
        )}

        {/* Output — antd Alert with retry instead of the hand-rolled rose
            card; reads as "real error" to assistive tech now. */}
        {error && (
          <div className="mo-unfold mb-6">
            <Alert
              type="error"
              showIcon
              title="Planning failed"
              description={error}
              action={
                <button onClick={plan}
                  className="text-[11px] font-semibold px-3 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-accent hover:bg-amber-500/20 inline-flex items-center gap-1">
                  <ReloadOutlined /> Retry
                </button>
              }
            />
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

        {/* Planned shots — preview + the Render all button that creates
            a cinema_renders row + navigates to /ai/video/cinema/render/:renderId.
            The chain itself runs on that page (refresh-safe, live logs
            per shot, persistent state). Render button is the only thing
            that fires across pages — no inline chain anymore. */}
        {showPlanner && project && Array.isArray(project.shotPrompts) && project.shotPrompts.length > 0 && (
          <>
            {/* Resume banner — visible whenever a project is hydrated.
                The "× Discard" button clears the URL + localStorage
                bookmark + resets local state so the user can start a
                completely fresh draft. */}
            <div className="mo-unfold luxe-card p-2.5 mb-3 flex items-center justify-between gap-3 flex-wrap border-cyan-500/30 bg-cyan-500/[0.04]">
              <p className="text-[11px] text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] font-mono">
                <span className="text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]">●</span> Resuming draft <span className="text-accent">{project.projectId.slice(-12)}</span> · {project.shotPrompts.length} shots
                {project.heroImageUrl ? ' · hero set' : ' · no hero yet'}
                {' · auto-save on'}
              </p>
              <button type="button" onClick={discardDraft}
                className="text-[10px] font-semibold px-2 py-1 rounded border border-rose-500/40 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] hover:bg-rose-500/10 inline-flex items-center gap-1">
                <DeleteOutlined /> Discard draft
              </button>
            </div>
            <Storyboard project={project} navigate={navigate}
              onShotsChange={(shotPrompts) => setProject(p => ({ ...p, shotPrompts }))} />
          </>
        )}

        {showLibrary && (
          <>
            <CinemaDiskStatsBanner refreshKey={libraryRefresh} />
            <ActiveRendersPanel refreshKey={libraryRefresh}
              onChanged={() => setLibraryRefresh(k => k + 1)} />
            <StudioLibrary
              refreshKey={libraryRefresh}
              title="Your Cinema projects"
              listFn={({ status, page, limit }) => listCinemaProjects({ status, page, limit })}
              bulkFn={cinemaBulkAction}
              getId={(it) => it.projectId}
              bulkAccent="amber"
              statuses={['completed', 'rendering', 'planning', 'failed', 'all']}
              renderCard={(it, { selectMode, checked, onToggleSelect, onDelete }) => (
                <CinemaCard key={it.projectId} item={it}
                  selectMode={selectMode} checked={checked}
                  onToggleSelect={onToggleSelect} onDelete={onDelete} />
              )}
            />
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
