import { useRef, useState } from 'react'
import { Input, Modal, Select } from 'antd'
import { DeleteOutlined, LockOutlined, UnlockOutlined } from '@ant-design/icons'
import { createCinemaRender, patchCinemaProject, uploadSourceImage } from '../../api/ai'
import { notice } from '../../lib/notice'
import { workerForProvider } from '../../lib/workerStatus'
import useQueryState from '../../hooks/useQueryState'
import { Button, Slider, WorkerPulse } from '../ui'
import { Arrive, Roll } from '../redesign/motion'
import FirstPicture from './FirstPicture'
import ShotRow, { DirectorModesLegendButton } from './ShotRow'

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

export default function Storyboard({ project, navigate, onShotsChange }) {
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
    // Use the project's resolution (This panel doesn't have the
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
        <FirstPicture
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
          <ShotRow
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
