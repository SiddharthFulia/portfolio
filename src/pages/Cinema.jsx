import { useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Input, Select, Modal, Alert, Popover } from 'antd'
import { notice } from '../lib/notice'
import { pollBeside, sseSupported, watchJobEvents } from '../lib/jobWatcher'
import { VideoCameraOutlined, ThunderboltOutlined, ReloadOutlined, BulbOutlined, DeleteOutlined, DownloadOutlined, LockOutlined, UnlockOutlined, PictureOutlined, UploadOutlined, InfoCircleOutlined } from '@ant-design/icons'
import { submitCinema, listCinemaProjects, cinemaBulkAction, createCinemaRender, patchCinemaProject, reviewCinemaShot, getCinemaDiskStats, uploadSourceImage, enhanceImage, getImageStatus, promptCoach, cinemaFixAction, listCinemaRenders, cancelCinemaRender, deleteCinemaRender, getCinemaStatus } from '../api/ai'
import PromptHelper from '../components/PromptHelper'
import JobLogsAgentPlan from '../components/JobLogsAgentPlan'
import StudioLibrary, { SelectCheckbox } from '../components/StudioLibrary'
import { Button, NearVideo, Slider, WorkerPulse } from '../components/ui'
import { workerForProvider } from '../lib/workerStatus'
import useQueryState from '../hooks/useQueryState'
import { TOUCH } from '../components/aiVideo/touch'
import { Arrive, Result, Roll } from '../components/redesign/motion'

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
            <PlannedShotsPanel project={project} navigate={navigate}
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

// PlannedShotsPanel — read-only preview of the Groq-split shot prompts
// + the "Render all shots" button. Clicking creates a cinema_renders
// row on the BE + navigates to /ai/video/cinema/render/<renderId> where the
// chain actually runs (refresh-safe, live logs, persistent state).
// PROVIDER + MODE pickers for the Cinema chain. The render row stores
// whichever the user picked here; CinemaRenderer reads them when it
// fires generateVideo per shot. Default is Studio Turbo · Balanced
// (Wan 2.2 5B, 14 steps, ~60-90s per shot — what the chain has always
// used). 'Preview' swaps to LTX-distilled for a fast scout (~15s),
// 'Quality' bumps Wan 2.2 to 30 steps for hero-grade output (~3-4m).
const CINEMA_PROVIDERS = [
  { id: 'optimized', label: 'Studio Turbo', blurb: 'Wan 2.2 5B · image-to-video, fastest RTX 5090 lane' },
  { id: 'local',     label: 'Studio Max',   blurb: 'Full Wan 2.2 14B + Hunyuan, max fidelity, longer' },
  { id: 'zsky',      label: 'ZSky Cloud',     blurb: 'Hosted GPU pool, no 5090 needed (paid lane)' },
]
const CINEMA_MODES = [
  { id: 'preview',  label: 'Preview',  blurb: 'LTX-distilled · ~15s per shot · scout quality' },
  { id: 'balanced', label: 'Balanced', blurb: 'Wan 2.2 5B · 14 steps · ~60-90s per shot' },
  { id: 'quality',  label: 'Quality',  blurb: 'Wan 2.2 5B · 30 steps · ~3-4m per shot · hero output' },
]
// Mirrors the local-provider model list on AI Video Generate so the
// Cinema planner exposes the same Studio Max models per shot. Order
// matches that page's antd <Select> dropdown.
const BEAST_MODELS = [
  { id: 'ltx-video',   label: 'LTX-Video 2B',     blurb: 'fast all-rounder · text + image' },
  { id: 'wan-2.1',     label: 'Wan 2.1 1.3B',     blurb: 'cinematic motion · T2V only' },
  { id: 'wan-2.1-i2v', label: 'Wan 2.1 I2V 14B',  blurb: 'top quality I2V · 14B model' },
  { id: 'hunyuan',     label: 'HunyuanVideo',     blurb: 'Tencent · highest fidelity' },
  { id: 'wan-2.2',     label: 'Wan 2.2 5B',       blurb: 'newest gen TI2V (default)' },
  { id: 'mochi',       label: 'Mochi 1',          blurb: 'Apache-2 · distinctive style' },
  { id: 'svd',         label: 'SVD-XT 1.1',       blurb: 'image-only · no prompt' },
]
const DEFAULT_BEAST_MODEL = 'wan-2.2'

function PlannedShotsPanel({ project, navigate, onShotsChange }) {
  const [creating, setCreating] = useState(false)
  // Pickers — URL-mirrored so refresh keeps the same choice.
  const [renderProvider, setRenderProvider] = useQueryState('rProv', 'optimized', { allowed: ['optimized', 'local', 'zsky'] })
  const [renderMode, setRenderMode]         = useQueryState('rMode', 'balanced',  { allowed: ['preview', 'balanced', 'quality'] })
  const [beastModel, setBeastModel]         = useQueryState('rModel', DEFAULT_BEAST_MODEL, {
    allowed: BEAST_MODELS.map(m => m.id),
  })
  // 'mode' only meaningfully changes the chain output for the optimized
  // provider — the other two ignore it on the BE.
  const showModePicker  = renderProvider === 'optimized'
  // Studio Max picks ONE model for the whole render. Per-shot mixing
  // was removed because it broke continuity (different models =
  // different face/lighting/lens interpretations).
  const showBeastModelPicker = renderProvider === 'local'
  // Motion strength slider — only Wan / Hunyuan honour it. LTX ignores.
  const motionApplies = renderProvider === 'local'
    && ['wan-2.1', 'wan-2.1-i2v', 'wan-2.2', 'hunyuan'].includes(beastModel)

  // Per-shot music array — same as before. Default OFF everywhere.
  const shotCount = project.shotPrompts.length
  const [shotMusic, setShotMusic] = useState(() =>
    Array.from({ length: shotCount }, (_, i) => !!project.shotMusic?.[i])
  )

  // Continuity bible — JSON object pre-populated by Groq at project
  // creation. Locked-edit by default (click 🔓 to enable typing); the
  // lock is just a UX guard to avoid mid-render typos. Save debounce
  // is 600ms after the last keystroke per field.
  const [bible, setBible] = useState(() => project.continuityBible || {})
  const [bibleLocked, setBibleLocked] = useState(true)

  // Locked seed — single integer. The chain uses this to init noise on
  // every shot so the model rolls the same starting point each clip.
  // Defaults to whatever the BE stamped at creation (random 0..1e9).
  const [seed, setSeed] = useState(() => Number(project.lockedSeed ?? 0))
  const [seedLocked, setSeedLocked] = useState(true)

  // Motion strength — 0.1..1.0; defaults to 0.6 (Wan/Hunyuan can
  // identity-mutate above ~0.75).
  const [motion, setMotion] = useState(() => Number(project.motionStrength ?? 0.6))

  // Steps per shot — locked at 30 by default. Click 🔓 to edit.
  // Bounded [4, 200] on the BE. Render quality scales with steps
  // (more = sharper but linearly longer). The ETA hint below the
  // input shows how much wall time the current value costs per shot
  // for the chosen model + resolution.
  const [stepsOverride, setStepsOverride] = useState(() => {
    const v = project.stepsPerShot
    return Number.isFinite(v) && v > 0 ? String(v) : '30'
  })
  const [stepsLocked, setStepsLocked] = useState(true)
  const commitSteps = () => {
    const trimmed = (stepsOverride || '').trim()
    if (trimmed === '') {
      setStepsOverride('30')
      patchProject({ stepsPerShot: 30 })
      return
    }
    const n = parseInt(trimmed, 10)
    if (!Number.isFinite(n) || n < 4) { notice.error('Steps must be ≥ 4'); setStepsOverride('30'); return }
    const clamped = Math.min(200, n)
    if (clamped !== n) notice.warning(`Steps clamped to ${clamped} (max 200)`)
    setStepsOverride(String(clamped))
    patchProject({ stepsPerShot: clamped })
  }
  // Per-model seconds-per-step (matches the BE worker's table) so the
  // ETA hint matches what the user will actually wait for.
  const SECONDS_PER_STEP = {
    'ltx-video':   1.7,  'ltx-distilled': 0.5,
    'wan-2.1':     2.6,  'wan-2.1-i2v':  18.0,
    'wan-2.2':    12.0,  'hunyuan':      64.0,
    'mochi':      15.0,  'svd':           2.0,
  }
  const stepsNum = (() => {
    const n = parseInt((stepsOverride || '').trim(), 10)
    return Number.isFinite(n) && n > 0 ? n : 30
  })()
  const stepsEtaSec = (() => {
    const baseSps = renderProvider === 'local' ? (SECONDS_PER_STEP[beastModel] || 3.0) : 3.0
    // Use the project's resolution (PlannedShotsPanel doesn't have the
    // outer `resolution` state in scope; it lives on Cinema's outer
    // component). Default 720p when missing.
    const projRes = (project?.resolution || '720p').toLowerCase()
    const resMult = projRes === '1080p' ? 1.8 : 1.0
    return Math.round(baseSps * stepsNum * resMult + 25)   // +25s overhead (load + VAE + upload)
  })()
  const stepsEtaLabel = stepsEtaSec >= 60
    ? `${Math.floor(stepsEtaSec / 60)}m ${stepsEtaSec % 60}s`
    : `${stepsEtaSec}s`
  // Red-flag tone above ~10 min / shot.
  const stepsEtaTone = stepsEtaSec >= 1800 ? 'text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]'
                      : stepsEtaSec >= 600 ? 'text-accent'
                      : 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'

  // Hero image URL — the master first-frame that anchors the whole
  // render. When set, the chain uses this as shot 1's source image
  // (I2V→I2V→… instead of T2V→I2V→…) so the chain doesn't drift on
  // its first generation.
  const [heroImageUrl, setHeroImageUrl] = useState(() => project.heroImageUrl || '')
  const [heroUploading, setHeroUploading] = useState(false)
  const heroFileInputRef = useRef(null)

  // ─── Cinematic Continuity Director (§69) ──────────────────────────
  // directorState = { physicalState, cameraState, emotionArc,
  //                   negativeContinuityRules }
  // Filled by Groq at project creation; user can edit any sub-field.
  // Three accompanying toggles control how aggressive the director is.
  const [directorState, setDirectorState] = useState(() => project.directorState || {})
  const [continuityMode, setContinuityMode] = useState(() =>
    project.continuityMode === undefined ? true : !!project.continuityMode
  )
  const [realismMode,    setRealismMode]    = useState(() =>
    project.realismMode    === undefined ? true : !!project.realismMode
  )
  const directorSaveTimer = useRef(null)
  const updateDirectorField = (group, key, value) => {
    const next = { ...directorState, [group]: { ...(directorState[group] || {}), [key]: value } }
    setDirectorState(next)
    if (directorSaveTimer.current) clearTimeout(directorSaveTimer.current)
    directorSaveTimer.current = setTimeout(() => patchProject({ directorState: next }), 600)
  }
  const updateNegativeRule = (i, value) => {
    const rules = Array.isArray(directorState.negativeContinuityRules) ? [...directorState.negativeContinuityRules] : []
    rules[i] = value
    const next = { ...directorState, negativeContinuityRules: rules.filter(s => typeof s === 'string') }
    setDirectorState(next)
    if (directorSaveTimer.current) clearTimeout(directorSaveTimer.current)
    directorSaveTimer.current = setTimeout(() => patchProject({ directorState: next }), 600)
  }
  const addNegativeRule = () => {
    const rules = Array.isArray(directorState.negativeContinuityRules) ? [...directorState.negativeContinuityRules] : []
    if (rules.length >= 16) return
    rules.push('')
    const next = { ...directorState, negativeContinuityRules: rules }
    setDirectorState(next)
    patchProject({ directorState: next })
  }
  const removeNegativeRule = (i) => {
    const rules = Array.isArray(directorState.negativeContinuityRules) ? [...directorState.negativeContinuityRules] : []
    rules.splice(i, 1)
    const next = { ...directorState, negativeContinuityRules: rules }
    setDirectorState(next)
    patchProject({ directorState: next })
  }

  const patchProject = async (patch) => {
    const { error: err } = await patchCinemaProject(project.projectId, patch)
    if (err) notice.error(`Save failed: ${err}`)
  }
  const setMusicAt = (idx, v) => {
    const next = [...shotMusic]; next[idx] = !!v; setShotMusic(next)
    patchProject({ shotMusic: next })
  }
  const bulkMusic = (v) => {
    const next = shotMusic.map(() => !!v); setShotMusic(next)
    patchProject({ shotMusic: next })
  }
  const anyMusicOn = shotMusic.some(Boolean)
  const allMusicOn = shotMusic.length > 0 && shotMusic.every(Boolean)

  // Debounced bible save — one timer for all 6 fields so a fast
  // tabbing edit only fires one PATCH.
  const bibleSaveTimer = useRef(null)
  const updateBibleField = (key, value) => {
    const next = { ...bible, [key]: value }
    setBible(next)
    if (bibleSaveTimer.current) clearTimeout(bibleSaveTimer.current)
    bibleSaveTimer.current = setTimeout(() => patchProject({ continuityBible: next }), 600)
  }

  // Seed save — only on blur or when toggling the lock off + back on.
  const commitSeed = () => {
    const n = parseInt(seed, 10)
    if (!Number.isFinite(n) || n < 0) { notice.error('Seed must be a positive integer'); return }
    patchProject({ lockedSeed: n })
  }
  const rerollSeed = () => {
    const n = Math.floor(Math.random() * 1_000_000_000)
    setSeed(n)
    patchProject({ lockedSeed: n })
  }
  const commitMotion = (v) => {
    setMotion(v)
    patchProject({ motionStrength: v })
  }

  // Hero image — upload via the existing /api/ai-video/upload-image
  // endpoint (returns a Cloudinary URL), then PATCH heroImageUrl onto
  // the project so a refresh restores it.
  const onPickHeroFile = async (file) => {
    if (!file) return
    if (!/^image\//i.test(file.type)) { notice.warning('Only image uploads'); return }
    setHeroUploading(true)
    const { data, error: err } = await uploadSourceImage(file)
    setHeroUploading(false)
    if (err) { notice.error(`Upload failed: ${err}`); return }
    const url = data?.url || data?.secure_url || ''
    if (!url) { notice.error('Upload returned no URL'); return }
    setHeroImageUrl(url)
    patchProject({ heroImageUrl: url })
    notice.success('Hero image set — will anchor shot 1')
  }
  const clearHero = () => {
    setHeroImageUrl('')
    patchProject({ heroImageUrl: '' })
  }

  const onStart = () => {
    Modal.confirm({
      title: `Render ${project.shotPrompts.length} shots back-to-back?`,
      content: (
        <div className="text-sm space-y-2">
          <p>
            Generates shot 1 from text, then uses its last frame as the start of shot 2,
            and so on through shot {project.shotPrompts.length}. Final ffmpeg stitch
            into one mp4 at the end.
          </p>
          <p className="text-fg-muted text-xs">
            Provider: <span className="font-semibold text-accent">{CINEMA_PROVIDERS.find(p => p.id === renderProvider)?.label}</span>
            {showModePicker && <> · Mode: <span className="font-semibold text-accent">{CINEMA_MODES.find(m => m.id === renderMode)?.label}</span></>}
            <br />Opens on its own page with live per-shot logs — you can close the tab and
            come back to the same URL to keep watching.
          </p>
        </div>
      ),
      okText: 'Start render',
      cancelText: 'Back',
      autoFocusButton: 'ok',
      centered: true,
      onOk: async () => {
        setCreating(true)
        const { data, error } = await createCinemaRender(project.projectId, {
          provider: renderProvider,
          optimizedMode: renderMode,
          beastModel: renderProvider === 'local' ? beastModel : undefined,
        })
        setCreating(false)
        if (error || !data?.renderId) {
          notice.error(error || 'Failed to create render — try again')
          return
        }
        navigate(`/ai/video/cinema/render/${data.renderId}`)
      },
    })
  }

  return (
    <section className="luxe-card p-5 sm:p-6 mb-6 border-amber-500/30">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-accent">Planned shots</p>
          <h3 className="mt-1 text-lg font-bold text-fg-primary tabular-nums">
            <Roll value={project.shotPrompts.length} /> shots · {project.durationPerShot || 5}s each · {project.aspectRatio || '16:9'} · {project.resolution || '720p'}
          </h3>
          <p className="mt-1 text-xs text-fg-muted">
            Sequential chain — last frame of each shot becomes the first frame of the next.
          </p>
        </div>
        <Button variant="primary" onClick={onStart} loading={creating}>
          Render all shots
        </Button>
      </div>

      {/* Provider + mode pickers — apply to every shot in the chain. */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-wider text-ink-2 mb-1.5">Engine</p>
          <div data-mo-tabs="frame" className="grid grid-cols-1 gap-1.5">
            {CINEMA_PROVIDERS.map(p => (
              <button key={p.id} type="button" aria-pressed={renderProvider === p.id} onClick={() => setRenderProvider(p.id)}
                className={`text-left p-2.5 rounded-md border transition-colors ${
                  renderProvider === p.id
                    ? 'border-amber-400/60 bg-amber-500/10 ring-1 ring-amber-400/40'
                    : 'border-line bg-surface-1/40 hover:border-gray-700'
                }`}>
                <p className="text-xs font-semibold text-ink-1">{p.label}</p>
                <p className="text-[11px] text-ink-2 mt-0.5">{p.blurb}</p>
                {workerForProvider(p.id) && <WorkerPulse source={workerForProvider(p.id)} className="mt-1.5" />}
              </button>
            ))}
          </div>
        </div>
        {showModePicker && (
          <div className="mo-from-right">
            <p className="text-[10px] font-mono uppercase tracking-wider text-ink-2 mb-1.5">Mode</p>
            <div data-mo-tabs="frame" className="grid grid-cols-1 gap-1.5">
              {CINEMA_MODES.map(m => (
                <button key={m.id} type="button" aria-pressed={renderMode === m.id} onClick={() => setRenderMode(m.id)}
                  className={`text-left p-2.5 rounded-md border transition-colors ${
                    renderMode === m.id
                      ? 'border-amber-400/60 bg-amber-500/10 ring-1 ring-amber-400/40'
                      : 'border-line bg-surface-1/40 hover:border-gray-700'
                  }`}>
                  <p className="text-xs font-semibold text-ink-1">{m.label}</p>
                  <p className="text-[11px] text-ink-2 mt-0.5">{m.blurb}</p>
                </button>
              ))}
            </div>
          </div>
        )}
        {showBeastModelPicker && (
          <div className="mo-from-right">
            <p className="text-[10px] font-mono uppercase tracking-wider text-ink-2 mb-1.5">
              Model — applies to ALL shots
            </p>
            <Select
              value={beastModel}
              onChange={setBeastModel}
              style={{ width: '100%' }}
              options={BEAST_MODELS.map(m => ({
                value: m.id,
                label: (
                  <div>
                    <div className="font-semibold text-ink-1 text-xs">{m.label}</div>
                    <div className="text-[10px] text-ink-2">{m.blurb}</div>
                  </div>
                ),
              }))}
            />
            <p className="text-[10px] text-ink-3 font-mono mt-1.5">
              One model · one seed · one bible · across every shot. The key to continuity.
            </p>
          </div>
        )}
      </div>

      {/* ── Cinematic Continuity Director — three modes ─────────────
          §69. Three boolean toggles control how aggressive the
          director layer is. Default all ON for new projects; user
          can opt out at any time. */}
      <div className="luxe-card p-3 mb-4 flex flex-wrap items-center gap-3 border-amber-500/30">
        <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-accent inline-flex items-center gap-1.5">
          — Director modes
          <DirectorModesLegendButton />
        </p>
        {[
          { id: 'continuity', label: 'Continuity', tip: 'Prepend bible + physical + camera state to every shot, sanitize drift words, build a negative prompt',
            value: continuityMode, onChange: (v) => { setContinuityMode(v); patchProject({ continuityMode: v }) } },
          { id: 'realism',    label: 'Realism',    tip: 'Append a documentary-realism layer to each prompt (handheld sway, natural physics, no plastic AI texture)',
            value: realismMode, onChange: (v) => { setRealismMode(v); patchProject({ realismMode: v }) } },
          { id: 'overlap',    label: 'Overlap',    tip: 'Not built yet: will render each shot a little longer and trim the wobbly edges',
            value: false, soon: true },
        ].map(t => (
          <label key={t.id} title={t.tip}
            className={`inline-flex items-center gap-1.5 select-none ${t.soon ? 'opacity-60' : 'cursor-pointer'}`}>
            <input type="checkbox" checked={!!t.value} disabled={t.soon}
              onChange={(e) => t.onChange(e.target.checked)} className="accent-amber-400" />
            <span className={`text-[11px] font-mono ${t.value ? 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]' : 'text-ink-3'}`}>
              {t.label}{t.soon ? ' · soon' : t.value ? ' · ON' : ' · off'}
            </span>
          </label>
        ))}
      </div>

      {/* ── Director state — physicalState / cameraState / emotionArc /
          negativeContinuityRules. Filled by Groq at project creation;
          all fields editable, debounce-saved 600ms after the last
          keystroke. */}
      <div className="luxe-card p-4 mb-4 border-cyan-500/30 bg-cyan-500/[0.03]">
        <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]">
              — Continuity director state
            </p>
            <p className="text-[11px] text-ink-2 mt-0.5">
              Physical + camera state stays locked across every shot. Emotion arc shapes the narrative; negative rules forbid world resets.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* physicalState */}
          <div>
            <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3 mb-1">Physical state</p>
            <div className="space-y-1.5">
              {[
                ['screenDirection', 'left_to_right'],
                ['subjectMotion',    'walking forward slowly'],
                ['windDirection',    'left_to_right'],
                ['snowDirection',    'left_to_right or not_applicable'],
                ['weatherIntensity', 'light | medium | heavy | none'],
                ['terrain',          'snow-covered rocky mountain pass'],
                ['timeOfDay',        'golden hour'],
              ].map(([k, ph]) => (
                <div key={k} className="grid grid-cols-[120px_minmax(0,1fr)] gap-2 items-center">
                  <span className="text-[10px] font-mono text-ink-3 uppercase tracking-wider">{k}</span>
                  <Input size="small" value={directorState.physicalState?.[k] || ''}
                    onChange={(e) => updateDirectorField('physicalState', k, e.target.value)}
                    placeholder={ph} className="!font-mono !text-[11px]" />
                </div>
              ))}
            </div>
          </div>

          {/* cameraState + emotionArc */}
          <div className="space-y-3">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3 mb-1">Camera state</p>
              <div className="space-y-1.5">
                {[
                  ['lens',          '35mm anamorphic'],
                  ['height',        'wolf-eye level'],
                  ['movement',      'slow forward tracking'],
                  ['energy',        'calm tense documentary realism'],
                  ['stabilization', 'slightly handheld with subtle operator sway'],
                ].map(([k, ph]) => (
                  <div key={k} className="grid grid-cols-[120px_minmax(0,1fr)] gap-2 items-center">
                    <span className="text-[10px] font-mono text-ink-3 uppercase tracking-wider">{k}</span>
                    <Input size="small" value={directorState.cameraState?.[k] || ''}
                      onChange={(e) => updateDirectorField('cameraState', k, e.target.value)}
                      placeholder={ph} className="!font-mono !text-[11px]" />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3 mb-1">Emotion arc</p>
              <div className="space-y-1.5">
                {[
                  ['start',  'searching and alert'],
                  ['middle', 'leader senses something'],
                  ['end',    'reveal and recognition'],
                ].map(([k, ph]) => (
                  <div key={k} className="grid grid-cols-[120px_minmax(0,1fr)] gap-2 items-center">
                    <span className="text-[10px] font-mono text-ink-3 uppercase tracking-wider">{k}</span>
                    <Input size="small" value={directorState.emotionArc?.[k] || ''}
                      onChange={(e) => updateDirectorField('emotionArc', k, e.target.value)}
                      placeholder={ph} className="!font-mono !text-[11px]" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* negative continuity rules */}
        <div className="mt-3 pt-3 border-t border-cyan-500/20">
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3">Negative continuity rules</p>
            <button type="button" onClick={addNegativeRule}
              className="text-[10px] font-semibold px-2 py-0.5 rounded border border-line hover:border-line-strong text-fg-muted">
              + Add rule
            </button>
          </div>
          <div className="space-y-1">
            {(directorState.negativeContinuityRules || []).map((rule, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <Input size="small" value={rule}
                  onChange={(e) => updateNegativeRule(i, e.target.value)}
                  placeholder="do not change the subject design"
                  className="!font-mono !text-[11px]" />
                <button type="button" onClick={() => removeNegativeRule(i)} aria-label={`Remove rule ${i + 1}`}
                  className="text-[10px] px-1.5 py-0.5 rounded border border-rose-500/40 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] hover:bg-rose-500/10">
                  <DeleteOutlined />
                </button>
              </div>
            ))}
            {(directorState.negativeContinuityRules || []).length === 0 && (
              <p className="text-[10px] text-ink-3 italic">No rules yet — Groq usually adds 10 by default. Hit "+ Add rule" to start one manually.</p>
            )}
          </div>
        </div>
      </div>

      {/* ── Continuity bible ─────────────────────────────────────────
          Locked world facts prepended to every shot's prompt. Without
          this, each shot is its own world and the character mutates
          between clips. The chain glues these as "same X, same Y, …"
          to the front of every shot's action prompt at submit time. */}
      <div className="luxe-card p-4 mb-4 border-amber-500/30 bg-amber-500/[0.03]">
        <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-accent">
              — Continuity bible
            </p>
            <p className="text-[11px] text-ink-2 mt-0.5">
              Locked world facts. Prepended to every shot's prompt so the model rebuilds the same world each clip.
            </p>
          </div>
          <button type="button" onClick={() => setBibleLocked(l => !l)}
            className={`text-[10px] font-semibold inline-flex items-center gap-1 px-2 py-1 rounded border ${
              bibleLocked
                ? 'border-amber-400/40 bg-amber-500/10 text-accent'
                : 'border-emerald-400/50 bg-emerald-500/10 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'
            }`}>
            {bibleLocked ? <><LockOutlined /> Locked · click to edit</> : <><UnlockOutlined /> Editing · click to lock</>}
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {['subject', 'wardrobe', 'environment', 'lighting', 'camera', 'palette'].map(key => (
            <div key={key}>
              <label className="text-[10px] font-mono uppercase tracking-wider text-ink-3">{key}</label>
              <Input
                size="small"
                value={bible[key] || ''}
                onChange={(e) => updateBibleField(key, e.target.value)}
                disabled={bibleLocked}
                placeholder={
                  key === 'subject'     ? 'young woman astronaut, athletic, mid-twenties'
                  : key === 'wardrobe'   ? 'white damaged NASA suit, orange chest stripe, gold visor'
                  : key === 'environment'? 'wet black alien sand, cyan crystals, twin red suns'
                  : key === 'lighting'   ? 'warm twin-sunset rim right, cool cyan bounce left'
                  : key === 'camera'     ? 'anamorphic 50mm, soft halation, fine grain'
                  : 'obsidian, cyan, amber, ember red'
                }
                className="!font-mono !text-[12px]"
              />
            </div>
          ))}
        </div>
      </div>

      {/* ── Seed + motion + steps + hero image — four small but critical knobs ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {/* Steps per shot — default 30, locked. Unlock to override.
            Live ETA below shows the wall time per shot at the chosen
            value for the chosen model + resolution. */}
        <div className="luxe-card p-3 border-line">
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-ink-2">Steps per shot</p>
            <button type="button" onClick={() => setStepsLocked(l => !l)} aria-label={stepsLocked ? 'Unlock steps' : 'Lock steps'}
              className={`text-[10px] inline-flex items-center gap-1 px-1.5 py-0.5 rounded border ${
                stepsLocked
                  ? 'border-amber-400/40 text-accent'
                  : 'border-emerald-400/50 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'
              }`}>
              {stepsLocked ? <LockOutlined /> : <UnlockOutlined />}
            </button>
          </div>
          <Input
            size="small"
            value={stepsOverride}
            onChange={(e) => setStepsOverride(e.target.value.replace(/[^0-9]/g, ''))}
            onBlur={commitSteps}
            disabled={stepsLocked}
            className="!font-mono"
          />
          <p className={`text-[10px] mt-1 ${stepsEtaTone} font-mono tabular-nums`}>
            ≈ {stepsEtaLabel} per shot
            {stepsEtaSec >= 1800 && <span className="ml-1 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]">⚠ slow — {Math.ceil(stepsEtaSec * (project.shotPrompts?.length || 1) / 60)}m total</span>}
          </p>
          <p className="text-[10px] text-ink-3 mt-1">
            Locked at 30 by default. Same value across every shot. Range 4–200.
          </p>
        </div>
        {/* Seed */}
        <div className="luxe-card p-3 border-line">
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-ink-2">Locked seed</p>
            <button type="button" onClick={() => setSeedLocked(l => !l)} aria-label={seedLocked ? 'Unlock seed' : 'Lock seed'}
              className={`text-[10px] inline-flex items-center gap-1 px-1.5 py-0.5 rounded border ${
                seedLocked
                  ? 'border-amber-400/40 text-accent'
                  : 'border-emerald-400/50 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'
              }`}>
              {seedLocked ? <LockOutlined /> : <UnlockOutlined />}
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <Input
              size="small"
              value={seed}
              onChange={(e) => setSeed(e.target.value.replace(/\D/g, ''))}
              onBlur={commitSeed}
              disabled={seedLocked}
              className="!font-mono"
            />
            <button type="button" onClick={rerollSeed} disabled={seedLocked}
              title="Roll a new random seed" aria-label="Roll a new random seed"
              className="text-[10px] px-1.5 py-1 rounded border border-line hover:border-line-strong text-fg-muted disabled:opacity-40">
              ↻
            </button>
          </div>
          <p className="text-[10px] text-ink-3 mt-1">
            Same seed = same noise init across every shot. Don't change mid-render.
          </p>
        </div>

        {/* Motion strength — only when model honours it */}
        <div className={`luxe-card p-3 border-line ${motionApplies ? '' : 'opacity-40 pointer-events-none'}`}>
          <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-ink-2 mb-1.5">
            Motion strength <span className="text-accent">{motion.toFixed(2)}</span>
          </p>
          <Slider
            accent="amber"
            min={0.1}
            max={1.0}
            step={0.05}
            value={motion}
            onChange={(v) => setMotion(Number(v))}
            onChangeComplete={(v) => commitMotion(Number(v))}
          />
          <p className="text-[10px] text-ink-3 mt-1">
            Lower = subject identity stable. Higher = bigger motion, more mutation. {motionApplies ? '' : 'Pick a Wan/Hunyuan model first.'}
          </p>
        </div>

        {/* Hero image — anchor the look on shot 1. Split into its own
            component because the generator (model picker + prompt
            assist + polling loop) made the inline block unreadable. */}
        <HeroImagePanel
          heroImageUrl={heroImageUrl}
          setHeroImageUrl={(url) => { setHeroImageUrl(url); patchProject({ heroImageUrl: url }) }}
          heroUploading={heroUploading}
          onPickFile={onPickHeroFile}
          fileInputRef={heroFileInputRef}
          bible={bible}
          firstShotPrompt={project.shotPrompts?.[0] || ''}
          aspectRatio={project.aspectRatio || '16:9'}
          masterPrompt={project.masterPrompt || ''}
        />
      </div>

      {/* Bulk music controls (per-shot toggle stays in the card row). */}
      <div className="flex flex-wrap items-center gap-3 mb-3 pt-3 border-t border-line">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono uppercase tracking-wider text-ink-2">Music</span>
          <button type="button" onClick={() => bulkMusic(true)}
            className={`text-[11px] px-2 py-1 rounded border transition-colors ${
              allMusicOn
                ? 'border-emerald-400/60 bg-emerald-500/15 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'
                : 'border-line text-ink-2 hover:border-gray-700'
            }`}>
            All on
          </button>
          <button type="button" onClick={() => bulkMusic(false)}
            className={`text-[11px] px-2 py-1 rounded border transition-colors ${
              !anyMusicOn
                ? 'border-amber-400/60 bg-amber-500/15 text-accent'
                : 'border-line text-ink-2 hover:border-gray-700'
            }`}>
            All off
          </button>
          <span className="text-[10px] text-ink-3 font-mono">
            (<Roll quiet value={shotMusic.filter(Boolean).length} />/{shotCount} on)
          </span>
        </div>
      </div>

      {/* Editable shot list — each row is its own component so its
          local edit + review state doesn't churn the whole panel. */}
      <Arrive how="right" watch={project.projectId}>
      <ol className="mo-chain space-y-2">
        {project.shotPrompts.map((prompt, idx) => (
          <ShotPromptRow
            key={idx}
            projectId={project.projectId}
            shotIndex={idx}
            durationPerShot={project.durationPerShot || 5}
            initialPrompt={prompt}
            allPrompts={project.shotPrompts}
            onShotsChange={onShotsChange}
            musicOn={!!shotMusic[idx]}
            onToggleMusic={(v) => setMusicAt(idx, v)}
            // §69 continuity director context — used for risk
            // scoring + Fix-with-AI prompt.
            bible={bible}
            directorState={directorState}
            model={renderProvider === 'local' ? beastModel : 'wan-2.2'}
            motionStrength={motion}
            hasHeroImage={!!heroImageUrl}
            continuityMode={continuityMode}
            realismMode={realismMode}
          />
        ))}
      </ol>
      </Arrive>
    </section>
  )
}

// ── ShotPromptRow ────────────────────────────────────────────────
// One row in the planner's shot list. Editable textarea with a
// save-on-blur PATCH to /api/cinema/:projectId, plus a "Check with
// AI" button that asks Groq (default) or Gemini to assess the prompt
// against the shot's duration budget. The review opens in a modal
// with the original prompt vs. AI suggestion side-by-side + an Apply
// button that writes the suggestion back into the textarea + saves.
// ── Continuity-risk legend ────────────────────────────────────────
// Hover (desktop) or tap (phone) the (i) next to a risk badge to
// open this. Three-row antd table with the threshold buckets +
// the six contributing factors. Lives outside ShotPromptRow so it
// can be reused on the render page later without duplicating JSX.
const RISK_LEGEND_CONTENT = (
  <div className="text-[12px] leading-relaxed text-fg-secondary max-w-[320px] sm:max-w-[420px]">
    <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-accent mb-2">
      — Continuity risk score
    </p>
    <p className="text-[11px] text-ink-2 mb-3">
      Live-updates as you type. 0–100, higher = more likely to break continuity between shots.
    </p>

    <table className="w-full text-[11px] border-collapse">
      <thead>
        <tr className="border-b border-line">
          <th className="text-left font-mono uppercase tracking-wider text-ink-3 py-1.5 pr-2">Score</th>
          <th className="text-left font-mono uppercase tracking-wider text-ink-3 py-1.5 pr-2">Level</th>
          <th className="text-left font-mono uppercase tracking-wider text-ink-3 py-1.5">What it's saying</th>
        </tr>
      </thead>
      <tbody>
        <tr className="border-b border-line align-top">
          <td className="py-1.5 pr-2 font-mono text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]">0–19</td>
          <td className="py-1.5 pr-2"><span className="text-[10px] font-semibold px-1.5 py-0.5 rounded border border-emerald-500/40 bg-emerald-500/10 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]">safe</span></td>
          <td className="py-1.5 text-ink-2">Continuation-friendly. World locked, action fits budget, model + motion well-matched.</td>
        </tr>
        <tr className="border-b border-line align-top">
          <td className="py-1.5 pr-2 font-mono text-accent">20–44</td>
          <td className="py-1.5 pr-2"><span className="text-[10px] font-semibold px-1.5 py-0.5 rounded border border-amber-500/40 bg-amber-500/10 text-accent">medium</span></td>
          <td className="py-1.5 text-ink-2">Some risk — action a bit too wordy, weaker model, or hero missing. Often still renders OK.</td>
        </tr>
        <tr className="align-top">
          <td className="py-1.5 pr-2 font-mono text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]">45–100</td>
          <td className="py-1.5 pr-2"><span className="text-[10px] font-semibold px-1.5 py-0.5 rounded border border-rose-500/40 bg-rose-500/10 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]">risky</span></td>
          <td className="py-1.5 text-ink-2">Likely to break. Drift words, action too complex, motion too high. Use "Fix with AI".</td>
        </tr>
      </tbody>
    </table>

    <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-accent mt-3 mb-1.5">
      — Six factors that bump the score
    </p>
    <ul className="text-[11px] text-ink-2 space-y-0.5 list-disc pl-4">
      <li>Drift words detected (<span className="font-mono">teleport · surreal · whip pan · transforms · …</span>)</li>
      <li>Action too wordy for the duration (&gt; 6 words/sec)</li>
      <li>Weak model for continuity (LTX) or duration over model's max</li>
      <li>Motion strength too high (&gt; 0.65)</li>
      <li>Shot 1 with no hero image (T2V drift)</li>
      <li>Bible &lt; 3 / 6 fields filled</li>
    </ul>
    <p className="text-[10px] text-ink-3 italic mt-2">Hover the badge itself to see the exact warnings for this shot.</p>
  </div>
)

function RiskLegendButton() {
  return (
    <Popover
      content={RISK_LEGEND_CONTENT}
      trigger={['hover', 'click']}
      placement="bottom"
      classNames={{ root: 'risk-legend-popover' }}
      arrow={{ pointAtCenter: true }}
    >
      <button type="button" aria-label="What does the risk score mean?"
        className="inline-flex items-center justify-center w-4 h-4 rounded-full text-ink-3 hover:text-accent hover:bg-amber-500/10 transition-colors">
        <InfoCircleOutlined className="text-[12px]" />
      </button>
    </Popover>
  )
}

// ── Director modes legend ─────────────────────────────────────────
// Mirrors the RiskLegendButton pattern — (i) icon next to "Director
// modes" header opens a Popover with a tone-colored table explaining
// what each of the three toggles (Continuity / Realism / Overlap)
// actually does + an honesty note that Overlap is still stubbed.
const DIRECTOR_MODES_LEGEND_CONTENT = (
  <div className="text-[12px] leading-relaxed text-fg-secondary max-w-[340px] sm:max-w-[460px]">
    <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-accent mb-2">
      — Director modes
    </p>
    <p className="text-[11px] text-ink-2 mb-3">
      Three toggles that change how aggressive the continuity director is. All persist on the project row.
    </p>

    <table className="w-full text-[11px] border-collapse">
      <thead>
        <tr className="border-b border-line">
          <th className="text-left font-mono uppercase tracking-wider text-ink-3 py-1.5 pr-2">Mode</th>
          <th className="text-left font-mono uppercase tracking-wider text-ink-3 py-1.5">What it does</th>
        </tr>
      </thead>
      <tbody>
        <tr className="border-b border-line align-top">
          <td className="py-1.5 pr-2">
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded border border-emerald-500/40 bg-emerald-500/10 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]">Continuity</span>
            <p className="text-[9px] text-ink-3 mt-0.5">default ON</p>
          </td>
          <td className="py-1.5 text-ink-2">
            Glues the <span className="text-accent">bible + physical state + camera state + continuation language</span> to the front of every shot. Strips drift words like "teleport / surreal / whip pan", builds a tone-aware <span className="text-accent">negative prompt</span>, and shows the live risk badge per shot. Off = chain falls back to the old bible-only path.
          </td>
        </tr>
        <tr className="border-b border-line align-top">
          <td className="py-1.5 pr-2">
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded border border-amber-500/40 bg-amber-500/10 text-accent">Realism</span>
            <p className="text-[9px] text-ink-3 mt-0.5">default ON</p>
          </td>
          <td className="py-1.5 text-ink-2">
            Appends a documentary-cinematography line to every prompt: <span className="font-mono">"natural imperfect motion, subtle camera operator sway, real lens behaviour, no plastic AI texture, no over-smoothed AI look"</span>. Helps the model avoid the slick CGI look. Off = no realism line.
          </td>
        </tr>
        <tr className="align-top">
          <td className="py-1.5 pr-2">
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded border border-cyan-500/40 bg-cyan-500/10 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]">Overlap</span>
            <p className="text-[9px] text-ink-3 mt-0.5">default OFF</p>
          </td>
          <td className="py-1.5 text-ink-2">
            Render each shot a bit <span className="text-accent">longer than needed</span> (say 6s for a 5s budget), then ffmpeg-trim the wobbly first 0.5s + last 0.5s before stitching. AI models tend to jitter at clip starts + drift at clip ends; the trimmed middle is the cleanest part. Costs ~30% more GPU per shot.<br/>
            <span className="text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] text-[10px] italic">Not built yet, so the switch is off.</span>
          </td>
        </tr>
      </tbody>
    </table>

    <p className="text-[10px] text-ink-3 italic mt-2">Hover any of the three labels in the card for a one-line tooltip.</p>
  </div>
)

function DirectorModesLegendButton() {
  return (
    <Popover
      content={DIRECTOR_MODES_LEGEND_CONTENT}
      trigger={['hover', 'click']}
      placement="bottom"
      arrow={{ pointAtCenter: true }}
    >
      <button type="button" aria-label="What do these director modes do?"
        className="inline-flex items-center justify-center w-4 h-4 rounded-full text-ink-3 hover:text-accent hover:bg-amber-500/10 transition-colors">
        <InfoCircleOutlined className="text-[12px]" />
      </button>
    </Popover>
  )
}

function ShotPromptRow({
  projectId, shotIndex, durationPerShot, initialPrompt, allPrompts, onShotsChange,
  // Per-shot music toggle — model is render-level now (single model for
  // the whole chain so continuity holds).
  musicOn = false, onToggleMusic,
  // §69 director context — used for local risk scoring + Fix-with-AI.
  bible = {}, directorState = {},
  model = 'wan-2.2', motionStrength = 0.5,
  hasHeroImage = false, continuityMode = true, realismMode = true,
}) {
  const [text, setText] = useState(initialPrompt)
  const [savedText, setSavedText] = useState(initialPrompt)
  const [saving, setSaving] = useState(false)
  // Review modal state — all local so opening shot 2's review doesn't
  // unmount shot 1's editor.
  const [reviewOpen, setReviewOpen] = useState(false)
  const [reviewLoading, setReviewLoading] = useState(false)
  // engineId is a flat picker covering Groq + the three Gemini sizes AI
  // Chat exposes. We translate it to { engine, model } at submit time.
  const [reviewEngineId, setReviewEngineId] = useState('groq')
  const [reviewResult, setReviewResult] = useState(null)
  // §76 — Gemini disabled to save cost. Groq is the only review engine
  // now. The 3 Gemini entries are kept here as commented references in
  // case the user re-enables Gemini via GEMINI_ENABLED=1 on the BE.
  const ENGINE_OPTIONS = [
    { id: 'groq',              engine: 'groq',   model: 'llama-3.3-70b',   label: 'Groq · 70b (fast)' },
    // { id: 'gemini-flash',      engine: 'gemini', model: 'gemini-flash',    label: 'Gemini 2.5 Flash' },
    // { id: 'gemini-flash-lite', engine: 'gemini', model: 'gemini-flash-lite', label: 'Gemini Flash-Lite' },
    // { id: 'gemini-pro',        engine: 'gemini', model: 'gemini-pro',      label: 'Gemini 2.5 Pro' },
  ]
  const selectedEngine = ENGINE_OPTIONS.find(o => o.id === reviewEngineId) || ENGINE_OPTIONS[0]

  // ─── Fix-with-AI modal state (separate from Review) ──────────────
  const [fixOpen, setFixOpen] = useState(false)
  const [fixLoading, setFixLoading] = useState(false)
  const [fixEngineId, setFixEngineId] = useState('groq')
  const [fixResult, setFixResult] = useState(null)

  // ─── Local continuity risk score (cheap, runs on every keystroke) ─
  // Mirrors the BE's calculateContinuityRisk so the user sees the
  // same number without a round-trip. Re-implemented inline because
  // we can't import a BE module from the FE.
  const riskScore = (() => {
    if (!continuityMode) return { score: 0, level: 'safe', warnings: [] }
    const a = (text || '').toLowerCase()
    let score = 0; const warnings = []
    const DRIFT = [
      'different location','new world','suddenly','transforms','changes into','different animal',
      'new character','teleport','surreal','dreamlike','fantasy transformation','whip pan','crash zoom',
      'rapid zoom','camera flies above','moonlight','new place','different scene',
    ]
    const driftHits = DRIFT.filter(d => a.includes(d))
    if (driftHits.length) { score += 25 + (driftHits.length - 1) * 5; warnings.push(`drift: ${driftHits.join(', ')}`) }
    const wc = a.trim().split(/\s+/).filter(Boolean).length
    if (wc / Math.max(1, durationPerShot) > 6) { score += 15; warnings.push(`action may be too complex for ${durationPerShot}s`) }
    if (model === 'ltx-video' || model === 'ltx-distilled') { score += 15; warnings.push('LTX weak for multi-shot continuity') }
    if (motionStrength > 0.65) { score += 20; warnings.push(`motionStrength ${motionStrength} is high`) }
    else if (motionStrength > 0.55) score += 8
    if (shotIndex === 0 && !hasHeroImage) { score += 12; warnings.push('no hero image — shot 1 will T2V') }
    const filled = ['subject','wardrobe','environment','lighting','camera','palette'].filter(k => bible[k]).length
    if (filled < 3) { score += 15; warnings.push(`bible only ${filled}/6 filled`) }
    score = Math.max(0, Math.min(100, Math.round(score)))
    return { score, level: score >= 45 ? 'risky' : score >= 20 ? 'medium' : 'safe', warnings }
  })()
  const riskTone = riskScore.level === 'risky' ? 'text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] bg-rose-500/10 border-rose-500/40'
                  : riskScore.level === 'medium' ? 'text-accent bg-amber-500/10 border-amber-500/40'
                  : 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] bg-emerald-500/10 border-emerald-500/40'

  // §76 — Gemini disabled (cost). Same comment as ENGINE_OPTIONS.
  const FIX_ENGINE_OPTIONS = [
    { id: 'groq',              engine: 'groq',   model: 'llama-3.3-70b',     label: 'Groq · 70b' },
    // { id: 'gemini-flash',      engine: 'gemini', model: 'gemini-flash',      label: 'Gemini Flash' },
    // { id: 'gemini-flash-lite', engine: 'gemini', model: 'gemini-flash-lite', label: 'Flash-Lite' },
    // { id: 'gemini-pro',        engine: 'gemini', model: 'gemini-pro',        label: 'Gemini Pro' },
  ]
  const selectedFixEngine = FIX_ENGINE_OPTIONS.find(o => o.id === fixEngineId) || FIX_ENGINE_OPTIONS[0]

  // The API replaces the whole list, so hand the edit to the parent too:
  // otherwise saving shot 2 would put back shot 1's old text.
  const withPrompt = (value) => {
    const next = [...allPrompts]
    next[shotIndex] = value
    onShotsChange?.(next)
    return next
  }

  const runFixAction = async () => {
    setFixLoading(true); setFixResult(null)
    const { data, error: err } = await cinemaFixAction(projectId, shotIndex, {
      engine: selectedFixEngine.engine,
      model:  selectedFixEngine.model,
    })
    setFixLoading(false)
    if (err) { notice.error(`Fix failed: ${err}`); return }
    setFixResult(data)
  }
  const applyFix = async () => {
    if (!fixResult?.saferAction) return
    setText(fixResult.saferAction)
    const nextPrompts = withPrompt(fixResult.saferAction)
    const { error: err } = await patchCinemaProject(projectId, { shotPrompts: nextPrompts })
    if (err) { notice.error(`Apply failed: ${err}`); return }
    setSavedText(fixResult.saferAction)
    setFixOpen(false)
    notice.success('Continuity-safe rewrite applied.')
  }

  // Push the edit when the textarea loses focus AND the value differs
  // from what's already on the server. Cuts down PATCH spam while the
  // user is still typing.
  const saveIfChanged = async () => {
    if (text.trim() === savedText.trim()) return
    if (!text.trim()) {
      // the server drops empty shots, which would shift every later one
      setText(savedText)
      notice.warning('A shot needs a prompt, so the last one was kept.')
      return
    }
    setSaving(true)
    const nextPrompts = withPrompt(text.trim())
    const { error: err } = await patchCinemaProject(projectId, { shotPrompts: nextPrompts })
    setSaving(false)
    if (err) {
      notice.error(`Save failed: ${err}`)
      return
    }
    setSavedText(text.trim())
  }

  const runReview = async () => {
    setReviewLoading(true)
    setReviewResult(null)
    const { data, error: err } = await reviewCinemaShot(projectId, shotIndex, {
      currentPrompt: text,
      engine: selectedEngine.engine,
      model:  selectedEngine.model,
    })
    setReviewLoading(false)
    if (err) {
      notice.error(`Review failed: ${err}`)
      return
    }
    setReviewResult(data)
  }

  const applySuggestion = async () => {
    if (!reviewResult?.suggested) return
    setText(reviewResult.suggested)
    // Save immediately so the planner's allPrompts is in sync next
    // time the user opens a review modal.
    const nextPrompts = withPrompt(reviewResult.suggested)
    const { error: err } = await patchCinemaProject(projectId, { shotPrompts: nextPrompts })
    if (err) { notice.error(`Apply failed: ${err}`); return }
    setSavedText(reviewResult.suggested)
    setReviewOpen(false)
    notice.success('Applied AI suggestion')
  }

  const assessmentTone =
    reviewResult?.assessment === 'too_detailed' ? 'text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]'
    : reviewResult?.assessment === 'too_vague'   ? 'text-accent'
    : 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'

  return (
    <li className="luxe-card p-3">
      <div className="flex items-center justify-between mb-1.5 gap-2 flex-wrap">
        <p className="text-[10px] font-mono text-accent font-bold tabular-nums inline-flex items-center gap-2 flex-wrap">
          <span>SHOT {String(shotIndex + 1).padStart(2, '0')} <span className="text-ink-3 font-normal normal-case tracking-normal">· action only</span> <span className="text-ink-3">· {durationPerShot}s budget</span></span>
          {/* Continuity risk badge — live-updates as the user types.
              The (i) next to it opens a Popover with the full
              legend (hover on desktop, tap on phone). */}
          {continuityMode && (
            <span className="inline-flex items-center gap-1">
              <span title={riskScore.warnings.join('\n') || 'continuity looks safe'}
                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${riskTone} inline-flex items-center gap-1`}>
                risk <Roll quiet value={riskScore.score} /> · {riskScore.level}
              </span>
              <RiskLegendButton />
            </span>
          )}
        </p>
        <div className="flex items-center gap-2 flex-wrap">
          {saving && <span className="text-[10px] font-mono text-ink-3">saving…</span>}
          <button type="button" onClick={() => { setFixOpen(true); setFixResult(null) }}
            disabled={!continuityMode}
            title={continuityMode ? 'Rewrite as a continuation-safe action' : 'Turn Continuity mode on to use Fix with AI'}
            className="text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded border border-cyan-400/40 bg-cyan-500/10 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] hover:bg-cyan-500/20 disabled:opacity-40 inline-flex items-center gap-1.5">
            <ThunderboltOutlined /> Fix with AI
          </button>
          <button
            type="button"
            onClick={() => { setReviewOpen(true); setReviewResult(null) }}
            className="text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded border border-amber-400/40 bg-amber-500/10 text-accent hover:bg-amber-500/20 inline-flex items-center gap-1.5">
            <BulbOutlined /> Check with AI
          </button>
        </div>
      </div>
      <Input.TextArea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={saveIfChanged}
        autoSize={{ minRows: 2, maxRows: 6 }}
        className="!font-mono !text-[12px]"
      />

      {/* Per-shot music toggle — model + seed + bible all live at the
          render level so continuity holds across the chain. */}
      <div className="mt-2 flex flex-wrap items-center gap-3 pt-2 border-t border-line">
        <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
          <span className="text-[10px] font-mono uppercase tracking-wider text-ink-3">Music</span>
          <input
            type="checkbox"
            checked={!!musicOn}
            onChange={(e) => onToggleMusic?.(e.target.checked)}
            className="accent-amber-400"
          />
          <span className={`text-[10px] font-mono ${musicOn ? 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]' : 'text-ink-3'}`}>
            {musicOn ? 'ON · MusicGen' : 'off'}
          </span>
        </label>
      </div>

      <Modal
        className={TOUCH}
        title={`Review · Shot ${shotIndex + 1}`}
        open={reviewOpen}
        onCancel={() => setReviewOpen(false)}
        footer={null}
        centered
        width={620}
      >
        {/* Engine + model picker. Groq is the only review engine right
            now — Gemini was previously offered but is disabled on BE per
            §76 (cost). See ENGINE_OPTIONS above for commented entries. */}
        <div data-mo-tabs className="flex items-center gap-2 mb-3 flex-wrap">
          <span className="text-[10px] font-mono uppercase tracking-wider text-ink-3">Engine</span>
          {ENGINE_OPTIONS.map(opt => (
            <button key={opt.id} type="button"
              onClick={() => setReviewEngineId(opt.id)} aria-pressed={reviewEngineId === opt.id}
              disabled={reviewLoading}
              className={`text-[11px] px-2 py-1 rounded border ${
                reviewEngineId === opt.id
                  ? 'border-amber-400/60 bg-amber-500/15 text-accent'
                  : 'border-line text-ink-2 hover:border-gray-700'
              }`}>
              {opt.label}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3 mb-1">Current prompt</p>
            <div className="p-2.5 rounded-md border border-line bg-surface-1/40 text-[12px] font-mono leading-relaxed text-ink-1">
              {text || <span className="text-ink-3 italic">empty</span>}
            </div>
          </div>

          {!reviewResult && (
            <Button variant="primary" loading={reviewLoading} disabled={!(text || '').trim()} onClick={runReview}>
              {reviewLoading ? 'Checking…' : `Check this prompt against ${durationPerShot}s budget`}
            </Button>
          )}

          {reviewResult && (
            <>
              <div className="mo-rise">
                <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3 mb-1">
                  Assessment · <span className={assessmentTone}>{reviewResult.assessment.replace('_', ' ')}</span>
                  <span className="text-ink-3 ml-2">({reviewResult.engine})</span>
                </p>
                <p className="text-[12px] text-ink-2 leading-relaxed">{reviewResult.feedback}</p>
              </div>
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3 mb-1">AI suggestion</p>
                <div className="mo-unfold p-2.5 rounded-md border border-amber-400/40 bg-amber-500/8 text-[12px] font-mono leading-relaxed text-accent">
                  {reviewResult.suggested}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={runReview} disabled={reviewLoading}>
                  Re-run
                </Button>
                <Button variant="primary" onClick={applySuggestion}>
                  Apply suggestion
                </Button>
              </div>
            </>
          )}
        </div>
      </Modal>

      {/* Fix-with-AI modal — rewrites the action as a continuation-safe
          version that respects bible + director state. Shows risk
          before vs after so the user sees the win. */}
      <Modal
        className={TOUCH}
        title={`Fix · Shot ${shotIndex + 1}`}
        open={fixOpen}
        onCancel={() => setFixOpen(false)}
        footer={null}
        centered
        width={640}
      >
        <div data-mo-tabs className="flex items-center gap-2 mb-3 flex-wrap">
          <span className="text-[10px] font-mono uppercase tracking-wider text-ink-3">Engine</span>
          {FIX_ENGINE_OPTIONS.map(opt => (
            <button key={opt.id} type="button"
              onClick={() => setFixEngineId(opt.id)} aria-pressed={fixEngineId === opt.id} disabled={fixLoading}
              className={`text-[11px] px-2 py-1 rounded border ${
                fixEngineId === opt.id
                  ? 'border-cyan-400/60 bg-cyan-500/15 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]'
                  : 'border-line text-ink-2 hover:border-gray-700'
              }`}>
              {opt.label}
            </button>
          ))}
        </div>
        <div className="space-y-3">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3 mb-1">Current action</p>
            <div className="p-2.5 rounded-md border border-line bg-surface-1/40 text-[12px] font-mono leading-relaxed text-ink-1">
              {text || <span className="text-ink-3 italic">empty</span>}
            </div>
          </div>
          {!fixResult && (
            <Button variant="primary" loading={fixLoading} disabled={!(text || '').trim()} onClick={runFixAction}>
              {fixLoading ? 'Rewriting…' : 'Rewrite as continuation-safe'}
            </Button>
          )}
          {fixResult && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] mb-1">Risk before</p>
                  <p className="text-lg font-bold text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] tabular-nums">
                    <Roll value={fixResult.riskBefore?.score ?? '—'} />
                    <span className="text-[10px] text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] ml-1">{fixResult.riskBefore?.level}</span>
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] mb-1">Risk after</p>
                  <p className="text-lg font-bold text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] tabular-nums">
                    <Roll value={fixResult.riskAfter?.score ?? '—'} />
                    <span className="text-[10px] text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] ml-1">{fixResult.riskAfter?.level}</span>
                  </p>
                </div>
              </div>
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3 mb-1">Why</p>
                <p className="text-[12px] text-ink-2 leading-relaxed">{fixResult.reason}</p>
              </div>
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3 mb-1">Safer action</p>
                <div className="mo-unfold p-2.5 rounded-md border border-cyan-400/40 bg-cyan-500/10 text-[12px] font-mono leading-relaxed text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]">
                  {fixResult.saferAction}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={runFixAction} disabled={fixLoading}>Re-run</Button>
                <Button variant="primary" onClick={applyFix}>Apply</Button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </li>
  )
}

// CinemaDiskStatsBanner — pulls /api/cinema/disk-stats and renders a
// thin header strip above the library showing how much disk Cinema is
// using IN TOTAL, separate from the rest of the BE's storage. Per the
// user's ask: "tell me total space used for cinema specifically so I
// know". Stat is computed from combined_videos.fileSize joined against
// cinema_renders.combineJobId, so it only counts Cinema-driven combines
// (ad-hoc Build-tab combines are excluded).
// ── ActiveRendersPanel ────────────────────────────────────────────
// "Manage Cinema" — lists every cinema_render that's NOT completed
// (queued, processing, rendering, combining, failed, cancelled) with
// per-row Cancel (stop the chain) and Purge (delete the render row)
// buttons. Lets the user kill a runaway render that's tying up the
// 5090 — important on Hunyuan where a single shot can crash Windows
// via TDR if VRAM tops out.
//
// Polls every 4s when there's anything active, every 20s when only
// failed/cancelled rows remain. Auto-hides when there's nothing to
// manage (so the card doesn't clutter a clean library view).
function ActiveRendersPanel({ refreshKey, onChanged }) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [acting, setActing] = useState(null)   // renderId mid-action
  const navigate = useNavigate()

  const ACTIVE_STATES = ['queued', 'processing', 'rendering', 'combining', 'extracting', 'uploading']
  const TERMINAL_BAD  = ['failed', 'cancelled']

  // Consecutive refresh failures — one friendly message at 5 instead of
  // failing silently forever; resets on the next successful refresh.
  const failsRef = useRef(0)
  const firstLoadRef = useRef(true)

  const load = async () => {
    if (firstLoadRef.current) setLoading(true)
    // Pull a page big enough for the worst-case "user spammed Render"
    // case. 50 is plenty.
    const { data, error: err } = await listCinemaRenders({ page: 1, pageSize: 50 })
    if (err) {
      failsRef.current += 1
      if (failsRef.current === 5) notice.error("Can't reach the server — retrying in the background.")
      setLoading(false)
      return
    }
    failsRef.current = 0
    const items = Array.isArray(data?.items) ? data.items : []
    // Show only rows the user can act on — completed renders live in
    // the library below, not in the manage panel.
    const filtered = items.filter(r =>
      ACTIVE_STATES.includes(r.status) || TERMINAL_BAD.includes(r.status)
    )
    setRows(filtered)
    firstLoadRef.current = false
    setLoading(false)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey])

  // When SSE is available we also subscribe to each live render's event
  // stream and reload (debounced) on every event — the fast interval can
  // relax from 4s → 20s; it stays only as a safety net.
  useEffect(() => {
    const live = rows.filter(r => ACTIVE_STATES.includes(r.status))
    const anyLive = live.length > 0
    let pingId = null
    const ping = () => {
      if (pingId) clearTimeout(pingId)
      pingId = setTimeout(load, 300)
    }
    const subs = (anyLive && sseSupported())
      ? live.map(r => watchJobEvents(r.renderId, ping)).filter(Boolean)
      : []
    const stopPoll = pollBeside(subs, load, anyLive ? 4000 : 20000, 20000)
    return () => {
      stopPoll()
      if (pingId) clearTimeout(pingId)
      subs.forEach(stop => stop())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows.map(r => `${r.renderId}:${r.status}`).join(',')])

  if (rows.length === 0) return null

  const onCancel = (row) => {
    Modal.confirm({
      title: `Cancel render ${row.renderId.slice(-10)}?`,
      content: (
        <div className="text-xs space-y-2">
          <p>Marks the render as cancelled, drops any queued shot jobs, and tells the chain to stop. The shot the GPU is CURRENTLY rendering will finish on its own — we can't kill ComfyUI mid-shot — but no new shots will be queued.</p>
          <p className="text-fg-muted">After cancel, you can hit <span className="text-accent">Resume</span> on the render page to keep going from the last completed shot.</p>
        </div>
      ),
      okText: 'Cancel render', cancelText: 'Back',
      okType: 'danger', okButtonProps: { danger: true },
      centered: true,
      onOk: async () => {
        setActing(row.renderId)
        const { data, error: err } = await cancelCinemaRender(row.renderId)
        setActing(null)
        if (err) { notice.error(`Cancel failed: ${err}`); return }
        notice.success(`Cancelled · ${data?.cancelledShotJobs?.length || 0} pending shot jobs dropped`)
        load()
        onChanged?.()
      },
    })
  }

  const onPurge = (row) => {
    Modal.confirm({
      title: `Purge render ${row.renderId.slice(-10)}?`,
      content: (
        <div className="text-xs space-y-2">
          <p>Deletes the render row entirely. The parent Cinema project + its planned shots stay; only this render attempt is removed.</p>
          <p className="text-fg-muted">Use Cancel first if the render is still active — Purge alone doesn't stop the chain.</p>
        </div>
      ),
      okText: 'Purge', cancelText: 'Back',
      okType: 'danger', okButtonProps: { danger: true },
      centered: true,
      onOk: async () => {
        setActing(row.renderId)
        const { error: err } = await deleteCinemaRender(row.renderId)
        setActing(null)
        if (err) { notice.error(`Purge failed: ${err}`); return }
        notice.success('Render purged.')
        load()
        onChanged?.()
      },
    })
  }

  const statusTone = (s) =>
    s === 'failed' || s === 'cancelled' ? 'bg-rose-500/15 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] border-rose-500/40'
    : s === 'processing' || s === 'rendering' ? 'bg-cyan-500/15 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] border-cyan-500/40 animate-pulse'
    : s === 'combining' || s === 'extracting' || s === 'uploading' ? 'bg-fuchsia-500/15 text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))] border-fuchsia-500/40'
    : 'bg-amber-500/15 text-accent border-amber-500/40'

  return (
    <div className="luxe-card p-4 mb-3 border-amber-500/30">
      <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-accent">Manage Cinema · {rows.length} render{rows.length === 1 ? '' : 's'}</p>
          <p className="text-[11px] text-fg-muted mt-0.5">
            Running, failed and cancelled renders. Cancel lets the current shot finish and queues no more. Purge deletes the render.
          </p>
        </div>
        <button onClick={load} disabled={loading}
          className="text-[10px] font-semibold px-2 py-1 rounded-full border border-line hover:border-line-strong text-fg-muted inline-flex items-center gap-1">
          <ReloadOutlined /> Refresh
        </button>
      </div>

      <Arrive watch={rows.map((r) => r.renderId).join()}>
      <ul className="space-y-2">
        {rows.map((r) => {
          const completed = r.shotJobIds?.filter(Boolean).length || 0
          const total     = r.shotCount || 0
          return (
            <li key={r.renderId} className="rounded-lg border border-line bg-surface-elevated p-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span key={r.status} className={`mo-pop text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${statusTone(r.status)}`}>
                      {r.status}
                    </span>
                    <span className="text-[10px] font-mono text-ink-3">
                      shot {Math.min(completed, total) || 0}/{total}
                    </span>
                    {r.phase && (
                      <span className="text-[10px] font-mono text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]">
                        · phase {r.phase}
                      </span>
                    )}
                    {r.provider && (
                      <span className="text-[10px] font-mono text-fg-muted">
                        · {r.provider}{r.beastModel ? ` · ${r.beastModel}` : ''}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-mono text-ink-2 truncate" title={r.renderId}>
                    render <span className="text-ink-1">{r.renderId}</span>
                  </p>
                  {r.error && (
                    <p className="text-[10px] font-mono text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] mt-1 break-words">{r.error}</p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  <button onClick={() => navigate(`/ai/video/cinema/render/${r.renderId}`)}
                    className="text-[10px] font-semibold px-2 py-1 rounded border border-cyan-400/40 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] hover:bg-cyan-500/10">
                    Open
                  </button>
                  {ACTIVE_STATES.includes(r.status) && (
                    <button onClick={() => onCancel(r)} disabled={acting === r.renderId}
                      className="text-[10px] font-semibold px-2 py-1 rounded border border-amber-500/40 text-accent hover:bg-amber-500/10 disabled:opacity-40">
                      Cancel
                    </button>
                  )}
                  <button onClick={() => onPurge(r)} disabled={acting === r.renderId}
                    className="text-[10px] font-semibold px-2 py-1 rounded border border-rose-500/40 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] hover:bg-rose-500/10 disabled:opacity-40 inline-flex items-center gap-1">
                    <DeleteOutlined /> Purge
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      </Arrive>
    </div>
  )
}

function CinemaDiskStatsBanner({ refreshKey }) {
  const [stats, setStats] = useState(null)
  useEffect(() => {
    let cancelled = false
    getCinemaDiskStats().then(({ data }) => { if (!cancelled) setStats(data || null) })
    return () => { cancelled = true }
  }, [refreshKey])
  if (!stats) return null
  const total = stats.total || { count: 0, bytes: 0 }
  const fmt = (n) => {
    if (!n) return '0 MB'
    const mb = n / (1024 * 1024)
    return mb < 1024 ? `${mb.toFixed(1)} MB` : `${(mb / 1024).toFixed(2)} GB`
  }
  return (
    <div className="luxe-card p-3 mb-3 flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-accent">Cinema disk usage</p>
        <p className="text-sm text-ink-1 mt-1 tabular-nums">
          <span className="font-mono text-accent"><Roll value={total.count.toLocaleString()} /></span> finished film{total.count === 1 ? '' : 's'} ·{' '}
          <span className="font-mono text-accent"><Roll value={fmt(total.bytes)} /></span> on disk
        </p>
      </div>
      <p className="text-[10px] text-ink-3 font-mono max-w-md text-right">
        Finished Cinema films only. Videos stitched in the Combine tab aren't counted.
      </p>
    </div>
  )
}

// ── HeroImagePanel ────────────────────────────────────────────────
// The card that owns the master first-frame for a Cinema render.
// Three ways in:
//   1) Generate from text — picks Flux Schnell (default, ~8s) /
//      Flux Dev / SDXL JuggernautXL, polls until done, sets URL.
//   2) Upload from disk    — existing flow, kept.
//   3) Toggle off entirely — chain falls back to T2V on shot 1.
//
// Prompt assist: "Suggest with AI" feeds the continuity bible + first
// shot action into Groq's /api/ai/prompt-coach (flux or sdxl family
// based on the picked model) and pastes the polished result into the
// prompt textarea — user can still hand-edit before generating.
const HERO_T2I_MODELS = [
  { id: 'flux-schnell',  label: 'Flux Schnell',  blurb: '4-step distilled · ~8s · fastest',  family: 'flux', defaults: { steps: 4,  cfg: 1.0 } },
  { id: 'flux-dev-t2i',  label: 'Flux Dev',      blurb: 'Flux.1 [dev] · ~40s · top photoreal', family: 'flux', defaults: { steps: 28, cfg: 3.5 } },
  { id: 'sdxl-t2i',      label: 'SDXL (Juggernaut)', blurb: 'JuggernautXL v9 · ~30s · photo-real',  family: 'sdxl', defaults: { steps: 25, cfg: 5.0 } },
]

// Aspect → (width, height) for the T2I workflows. All Flux/SDXL
// workflows on the worker pad to square if width/height aren't sent,
// so explicit is better.
function _heroDims(aspect) {
  if (aspect === '9:16')  return { width: 768,  height: 1344 }
  if (aspect === '16:9')  return { width: 1344, height: 768  }
  if (aspect === '21:9')  return { width: 1536, height: 640  }
  return { width: 1024, height: 1024 }
}

function HeroImagePanel({
  heroImageUrl, setHeroImageUrl,
  heroUploading, onPickFile, fileInputRef,
  bible, firstShotPrompt, aspectRatio, masterPrompt,
}) {
  // useHero = true means the panel is enabled. When false, we hide
  // the generator/upload UI and (if URL was set) clear it. Pure-FE
  // boolean — when off the row's heroImageUrl is empty so the chain
  // T2Vs shot 1 naturally; no extra BE column needed.
  const [useHero, setUseHero] = useState(true)
  const [genOpen, setGenOpen] = useState(false)
  const [model, setModel] = useState('flux-schnell')
  const [prompt, setPrompt] = useState('')
  const [coaching, setCoaching] = useState(false)
  const [generating, setGenerating] = useState(false)
  // Track the running image-enhance imageId + its latest status so the
  // JobLogsAgentPlan can subscribe to /api/job-logs/image/:imageId.
  // We don't paint a progress bar anymore — the agentic log tree
  // shows real per-step activity (sampler X/Y · upload · done).
  const [genImageId, setGenImageId] = useState(null)
  const [genJobStatus, setGenJobStatus] = useState(null)
  // Lightbox for click-to-enlarge on the hero preview.
  const [lightboxOpen, setLightboxOpen] = useState(false)
  // Bumped to end the current poll loop: cancel, a new run, or leaving the page.
  const runRef = useRef(0)
  useEffect(() => () => { runRef.current += 1 }, [])

  const composeBaseIdea = () => {
    // Compose the "starter prompt" from the bible + first shot. The
    // user can edit before generating — this is just a sensible
    // pre-fill so they don't stare at an empty textarea.
    const bibleLine = ['subject', 'wardrobe', 'environment', 'lighting', 'camera', 'palette']
      .map(k => (bible?.[k] || '').trim()).filter(Boolean).join(', ')
    const shot = (firstShotPrompt || masterPrompt || '').trim()
    if (bibleLine && shot) return `${bibleLine}. ${shot}`
    return bibleLine || shot || ''
  }

  const openGenerator = () => {
    setPrompt(composeBaseIdea())
    setGenOpen(true)
  }

  // Polish the auto-composed prompt via Groq → /api/ai/prompt-coach.
  // The `family` param tunes the system prompt (flux vs sdxl).
  const suggestWithAI = async () => {
    const idea = (prompt.trim() || composeBaseIdea())
    if (!idea) { notice.warning('Type a starter idea first'); return }
    setCoaching(true)
    const family = HERO_T2I_MODELS.find(m => m.id === model)?.family || 'flux'
    const { data, error: err } = await promptCoach({ idea, family })
    setCoaching(false)
    if (err) { notice.error(`Suggest failed: ${err}`); return }
    const polished = (data?.prompt || data?.coached || data?.text || '').trim()
    if (polished) { setPrompt(polished); notice.success('Prompt polished — review and Generate.') }
  }

  const startGenerate = async () => {
    const p = prompt.trim()
    if (!p) { notice.warning('Add a prompt first'); return }
    setGenerating(true)
    setGenImageId(null)
    setGenJobStatus('queued')
    const run = ++runRef.current
    const wf = HERO_T2I_MODELS.find(m => m.id === model) || HERO_T2I_MODELS[0]
    const dims = _heroDims(aspectRatio)
    const { data, error: err } = await enhanceImage({
      type: 't2i',
      engine: 'atelier',
      workflow: wf.id,
      prompt: p,
      steps: wf.defaults.steps,
      cfg: wf.defaults.cfg,
      width: dims.width,
      height: dims.height,
    })
    if (runRef.current !== run) return
    if (err || !data?.imageId) {
      setGenerating(false)
      setGenJobStatus(null)
      notice.error(err || 'Failed to start hero generation')
      return
    }
    const imageId = data.imageId
    setGenImageId(imageId)
    // Poll status only (no log scraping — JobLogsAgentPlan does that
    // directly via /api/job-logs/image/:imageId, same as the AI Video
    // detail page). We just watch for completed/failed transitions
    // to capture the outputUrl + close the modal cleanly.
    for (let i = 0; i < 240; i++) {  // 240 × 2s = 8min cap
      await new Promise(r => setTimeout(r, 2000))
      if (runRef.current !== run) return
      const { data: row } = await getImageStatus(imageId)
      if (runRef.current !== run) return
      if (!row) continue
      setGenJobStatus(row.status)
      if (row.status === 'completed' && row.outputUrl) {
        setHeroImageUrl(row.outputUrl)
        setGenerating(false)
        setGenOpen(false)
        notice.success('Hero image ready — will anchor shot 1.')
        return
      }
      if (row.status === 'failed') {
        notice.error(`Hero generation failed: ${row.error || 'unknown'}`)
        setGenerating(false)
        return
      }
    }
    notice.error('Hero generation timed out')
    setGenerating(false)
  }
  const cancelGenerate = () => { runRef.current += 1; setGenerating(false); setGenJobStatus('cancelled') }

  const clearHero = () => setHeroImageUrl('')
  const toggleUseHero = (next) => {
    setUseHero(next)
    if (!next && heroImageUrl) clearHero()   // turning off clears the URL → chain T2Vs shot 1
  }

  return (
    <div className="luxe-card p-3 border-line">
      <div className="flex items-center justify-between mb-1.5">
        <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-ink-2">
          <PictureOutlined /> Hero image
        </p>
        <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={useHero}
            onChange={(e) => toggleUseHero(e.target.checked)}
            className="accent-amber-400"
          />
          <span className={`text-[10px] font-mono ${useHero ? 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]' : 'text-ink-3'}`}>
            {useHero ? 'ON' : 'off'}
          </span>
        </label>
      </div>

      {!useHero ? (
        <p className="text-[11px] text-ink-3">
          Hero disabled — shot 1 will text-to-video from the bible + first shot prompt. Other shots still chain from last-frame.
        </p>
      ) : heroImageUrl ? (
        <div className="space-y-1.5">
          {/* Click the thumb → opens the lightbox modal with the
              full-size image. Cursor-zoom + subtle ring on hover so
              the user knows it's clickable; pointer aria for screen
              readers. */}
          <button type="button" onClick={() => setLightboxOpen(true)}
            aria-label="Enlarge hero image"
            className="block w-full rounded border border-line hover:border-amber-400/60 hover:ring-2 hover:ring-amber-400/20 transition cursor-zoom-in">
            <Result on={heroImageUrl} how="develop"><img src={heroImageUrl} alt="hero"
              className="w-full aspect-video object-cover rounded" /></Result>
          </button>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button type="button" onClick={openGenerator}
              className="text-[10px] flex-1 px-2 py-1 rounded border border-amber-400/40 bg-amber-500/10 text-accent hover:bg-amber-500/20">
              ↻ Regenerate
            </button>
            <button type="button" onClick={() => fileInputRef.current?.click()} disabled={heroUploading}
              className="text-[10px] flex-1 px-2 py-1 rounded border border-line hover:border-line-strong text-fg-muted disabled:opacity-50">
              {heroUploading ? 'Uploading…' : 'Replace'}
            </button>
            <button type="button" onClick={clearHero} aria-label="Remove hero image"
              className="text-[10px] px-2 py-1 rounded border border-rose-500/40 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] hover:bg-rose-500/10">
              <DeleteOutlined />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          <button type="button" onClick={openGenerator}
            className="w-full text-[11px] py-3 rounded border-2 border-dashed border-amber-400/40 hover:border-amber-400 hover:bg-amber-500/5 text-accent inline-flex items-center justify-center gap-1.5">
            ✨ Generate hero image
          </button>
          <button type="button" onClick={() => fileInputRef.current?.click()} disabled={heroUploading}
            className="w-full text-[11px] py-2 rounded border border-line hover:border-line-strong text-fg-muted inline-flex items-center justify-center gap-1.5">
            {heroUploading ? 'Uploading…' : <><UploadOutlined /> Or upload a frame</>}
          </button>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => { onPickFile(e.target.files?.[0]); e.target.value = '' }}
        className="hidden"
      />
      {useHero && (
        <p className="text-[10px] text-ink-3 mt-1">
          Becomes shot 1's source image. Anchors the look so the chain is I2V→I2V→… instead of T2V→I2V→…
        </p>
      )}

      {/* Generator modal — model picker + prompt textarea + AI assist */}
      <Modal
        title="Generate hero image"
        open={genOpen}
        onCancel={() => { if (!generating) setGenOpen(false) }}
        footer={null}
        centered
        width={620}
        mask={{ closable: !generating }}
        className={TOUCH}
      >
        <div className="space-y-3">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3 mb-1.5">Model</p>
            <div data-mo-tabs="frame" className="grid grid-cols-1 gap-1.5">
              {HERO_T2I_MODELS.map(m => (
                <button key={m.id} type="button"
                  aria-pressed={model === m.id}
                  onClick={() => !generating && setModel(m.id)}
                  disabled={generating}
                  className={`text-left p-2 rounded-md border ${
                    model === m.id
                      ? 'border-amber-400/60 bg-amber-500/10 ring-1 ring-amber-400/40'
                      : 'border-line bg-surface-1/40 hover:border-gray-700'
                  }`}>
                  <p className="text-xs font-semibold text-ink-1">{m.label}</p>
                  <p className="text-[10px] text-ink-2">{m.blurb}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3">
                Prompt — auto-filled from bible + first shot
              </p>
              <button type="button" onClick={suggestWithAI} disabled={generating || coaching}
                className="text-[10px] font-semibold inline-flex items-center gap-1 px-2 py-0.5 rounded border border-amber-400/40 bg-amber-500/10 text-accent hover:bg-amber-500/20 disabled:opacity-50">
                <BulbOutlined /> {coaching ? 'Polishing…' : 'Suggest with AI'}
              </button>
            </div>
            <Input.TextArea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={generating}
              autoSize={{ minRows: 3, maxRows: 8 }}
              className="!font-mono !text-[12px]"
            />
          </div>

          {generating && genImageId && (
            // Agentic AI log tree — same component the per-shot Cinema
            // accordion uses, just pointed at lane='image' for the
            // T2I job. Replaces the old "% bar + raw text log tail"
            // pair; this surfaces sampler-step + upload + done lines
            // in the same Setup / Generate / Post-process buckets
            // the rest of the app already uses.
            <JobLogsAgentPlan
              lane="image"
              jobId={genImageId}
              status={genJobStatus}
            />
          )}

          <div className="flex justify-end gap-2 pt-1">
            {generating ? (
              <Button variant="secondary" onClick={cancelGenerate}>Cancel</Button>
            ) : (
              <>
                <Button variant="secondary" onClick={() => setGenOpen(false)}>Close</Button>
                <Button variant="primary" onClick={startGenerate} disabled={!prompt.trim()}>Generate</Button>
              </>
            )}
          </div>
        </div>
      </Modal>

      {/* Lightbox — click the hero thumb to see it at full size.
          Centered Modal with the chrome stripped so the image is the
          subject; click anywhere outside or hit Escape to close. */}
      <Modal
        open={lightboxOpen}
        onCancel={() => setLightboxOpen(false)}
        footer={null}
        centered
        width="auto"
        styles={{
          content: { background: 'transparent', boxShadow: 'none', padding: 0 },
          body: { padding: 0 },
          mask: { backdropFilter: 'blur(8px)', background: 'rgba(0,0,0,0.7)' },
          header: { display: 'none' },
        }}
        closeIcon={null}
      >
        {heroImageUrl && (
          <img src={heroImageUrl} alt="hero (large)"
            className="block max-w-[90vw] max-h-[85vh] object-contain rounded-lg"
            onClick={() => setLightboxOpen(false)} />
        )}
      </Modal>
    </div>
  )
}

function CinemaCard({ item, selectMode, checked, onToggleSelect, onDelete }) {
  const navigate = useNavigate()
  const handleClick = (e) => {
    if (selectMode) { e.preventDefault(); onToggleSelect?.(); return }
    // Anywhere else on the card → open the project detail page so the user
    // sees the master prompt + planned shots + render buttons in one shot.
    if (e.target.closest('button') || e.target.closest('a')) return
    navigate(`/ai/video/cinema/${encodeURIComponent(item.projectId)}`)
  }
  // Resolve the final mp4 download URL. `outputUrl` is patched onto the
  // cinema_projects row by the BE orchestrator on combine-success
  // (`/api/combine/file/<combineId>`). Prepend VITE_BE_URL so the FE
  // doesn't try to fetch from its own domain.
  const beBase = import.meta.env.VITE_BE_URL || ''
  const downloadHref = item.outputUrl
    ? (item.outputUrl.startsWith('http') ? item.outputUrl : `${beBase}${item.outputUrl}`)
    : null
  return (
    <div onClick={handleClick}
      className={`group relative rounded-lg overflow-hidden border transition-colors bg-surface-1/40 cursor-pointer ${
        checked
          ? 'border-amber-400 ring-2 ring-amber-400/40'
          : 'border-line hover:border-amber-400/50'
      }`}>
      {/* Video preview thumb (Cloudinary-style) — completed cinemas
          inline-stream the combined mp4 right in the card. Click to
          play; muted + preload="metadata" so the grid stays cheap on
          first paint. Falls back to a flat gradient for non-completed
          rows so the card height stays consistent across statuses. */}
      {item.status === 'completed' && downloadHref ? (
        <NearVideo
          src={downloadHref}
          className="w-full aspect-video object-cover bg-bg"
          muted
          playsInline
          preload="metadata"
          controls
          onClick={(e) => e.stopPropagation()}
        />
      ) : (
        <div className="w-full aspect-video bg-gradient-to-br from-amber-500/10 to-fuchsia-500/10 flex items-center justify-center">
          <VideoCameraOutlined className="text-3xl text-accent" />
        </div>
      )}

      <div className="p-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-2">
          <VideoCameraOutlined className="text-accent" />
          <span className="text-[10px] uppercase tracking-wider text-ink-3 font-mono">
            {item.shotCount} shots · {item.aspectRatio}
          </span>
          <span className={`ml-auto text-[10px] px-1.5 py-0.5 rounded uppercase font-bold ${
            item.status === 'completed' ? 'bg-emerald-500/20 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'
            : item.status === 'failed' ? 'bg-rose-500/20 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]'
            : 'bg-amber-500/20 text-accent'
          }`}>{item.status}</span>
        </div>
        <p className="text-[11px] text-ink-2 line-clamp-3 leading-snug" title={item.masterPrompt}>{item.masterPrompt}</p>

        {/* Download chip — only on completed renders. Stop-prop so
            clicking it doesn't fire the card's navigate handler. */}
        {downloadHref && item.status === 'completed' && !selectMode && (
          <a href={downloadHref}
            onClick={(e) => e.stopPropagation()}
            className="mt-2 inline-flex items-center justify-center gap-1 w-full max-md:min-h-[44px] text-[11px] font-semibold px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] hover:bg-emerald-500/20 transition-colors">
            <DownloadOutlined /> Download mp4
          </a>
        )}
      </div>

      {selectMode && <SelectCheckbox checked={checked} onToggle={onToggleSelect} />}
      {!selectMode && onDelete && (
        // Always visible (was hover-only). Touch users couldn't find it
        // before; the new contract is "delete is one tap away".
        <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDelete() }}
          title="Delete this Cinema project"
          aria-label="Delete this Cinema project"
          className="absolute top-1.5 right-1.5 w-11 h-11 sm:w-8 sm:h-8 flex items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/15 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] hover:bg-rose-500/30 hover:text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] transition-colors">
          <DeleteOutlined className="text-xs" />
        </button>
      )}
    </div>
  )
}
