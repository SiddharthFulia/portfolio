import { useRef, useState } from 'react'
import { Input, Select } from 'antd'
import { DeleteOutlined, EditOutlined, LockOutlined, PlusOutlined, ReloadOutlined, VideoCameraOutlined } from '@ant-design/icons'
import { createCinemaRender, patchCinemaProject, uploadSourceImage } from '../../api/ai'
import { notice } from '../../lib/notice'
import { workerForProvider } from '../../lib/workerStatus'
import useQueryState from '../../hooks/useQueryState'
import { Button, Slider, WorkerPulse } from '../ui'
import { Arrive, Roll } from '../redesign/motion'
import { useLenis } from '../redesign/motion/SmoothScroll'
import CategoryRail from '../redesign/ui/CategoryRail'
import { useDialog } from '../aiVideo/StudioTheme'
import { Choice, Field, SwitchRow } from '../aiVideo/fields'
import FilmStrip from './FilmStrip'
import FirstPicture from './FirstPicture'
import ShotRow from './ShotRow'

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
  { id: 'optimized', label: 'Studio Turbo', blurb: 'Wan 2.2 on my RTX 5090, the fastest way there' },
  { id: 'local',     label: 'Studio Max',   blurb: 'Every model on the RTX 5090, one for the whole film' },
  { id: 'zsky',      label: 'ZSky Cloud',   blurb: 'Rented cards, for when the 5090 is offline' },
]
const CINEMA_MODES = [
  { id: 'preview',  label: 'Preview',  blurb: 'About 15 s a shot' },
  { id: 'balanced', label: 'Balanced', blurb: '60 to 90 s a shot' },
  { id: 'quality',  label: 'Quality',  blurb: '3 to 4 min a shot' },
]
// Mirrors the local-provider model list on AI Video Generate so the
// Cinema planner exposes the same Studio Max models per shot. Order
// matches that page's antd <Select> dropdown.
const BEAST_MODELS = [
  { id: 'ltx-video',   label: 'LTX-Video 2B',     blurb: 'Fast, from text or a picture' },
  { id: 'wan-2.1',     label: 'Wan 2.1 1.3B',     blurb: 'Cinematic motion, from text only' },
  { id: 'wan-2.1-i2v', label: 'Wan 2.1 I2V 14B',  blurb: 'The best from a picture' },
  { id: 'hunyuan',     label: 'HunyuanVideo',     blurb: 'The most detail, and the slowest' },
  { id: 'wan-2.2',     label: 'Wan 2.2 5B',       blurb: 'The default, from text or a picture' },
  { id: 'mochi',       label: 'Mochi 1',          blurb: 'A look of its own' },
  { id: 'svd',         label: 'SVD-XT 1.1',       blurb: 'Moves a picture, takes no prompt' },
]
const DEFAULT_BEAST_MODEL = 'wan-2.2'

// The facts every shot shares: [field, name, example].
const FACTS = [
  { key: 'world', label: 'World' }, { key: 'physicalState', label: 'Movement' }, { key: 'cameraState', label: 'Camera' },
  { key: 'emotionArc', label: 'Mood' }, { key: 'rules', label: 'Never' },
]
const FIELDS = {
  world: [
    ['subject', 'Who', 'young woman astronaut, athletic, mid-twenties'],
    ['wardrobe', 'Clothes', 'white damaged suit, orange stripe, gold visor'],
    ['environment', 'Place', 'wet black sand, cyan crystals, twin red suns'],
    ['lighting', 'Light', 'warm sunset from the right, cool cyan from the left'],
    ['camera', 'Look', 'anamorphic 50mm, soft halation, fine grain'],
    ['palette', 'Colours', 'obsidian, cyan, amber, ember red'],
  ],
  physicalState: [
    ['screenDirection', 'Direction on screen', 'left_to_right'],
    ['subjectMotion', 'How they move', 'walking forward slowly'],
    ['windDirection', 'Wind', 'left_to_right'],
    ['snowDirection', 'Snow', 'left_to_right or not_applicable'],
    ['weatherIntensity', 'Weather', 'light, medium, heavy or none'],
    ['terrain', 'Ground', 'snow-covered rocky mountain pass'],
    ['timeOfDay', 'Time of day', 'golden hour'],
  ],
  cameraState: [
    ['lens', 'Lens', '35mm anamorphic'],
    ['height', 'Height', 'eye level'],
    ['movement', 'Move', 'slow forward tracking'],
    ['energy', 'Energy', 'calm, tense'],
    ['stabilization', 'Steadiness', 'slightly handheld'],
  ],
  emotionArc: [
    ['start', 'At the start', 'searching and alert'],
    ['middle', 'In the middle', 'the leader senses something'],
    ['end', 'At the end', 'reveal and recognition'],
  ],
}

export default function Storyboard({ project, navigate, onShotsChange, onDiscard }) {
  const dialog = useDialog()
  const lenis = useLenis()
  const listRef = useRef(null)
  const [facts, setFacts] = useState('world')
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
    if (!Number.isFinite(n) || n < 4) { notice.error('At least 4 steps'); setStepsOverride('30'); return }
    const clamped = Math.min(200, n)
    if (clamped !== n) notice.warning('200 steps is the most')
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
    ? `${Math.floor(stepsEtaSec / 60)} min ${stepsEtaSec % 60} s`
    : `${stepsEtaSec} s`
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
    if (!/^image\//i.test(file.type)) { notice.warning('Pick an image'); return }
    setHeroUploading(true)
    const { data, error: err } = await uploadSourceImage(file)
    setHeroUploading(false)
    if (err) { notice.error(`Upload failed: ${err}`); return }
    const url = data?.url || data?.secure_url || ''
    if (!url) { notice.error('The upload gave no address back'); return }
    setHeroImageUrl(url)
    patchProject({ heroImageUrl: url })
    notice.success('The film now starts from this picture')
  }

  const onStart = () => {
    dialog.confirm({
      title: `Render ${project.shotPrompts.length} shots?`,
      content: `They are made one after the other with ${CINEMA_PROVIDERS.find(p => p.id === renderProvider)?.label}${showModePicker ? `, ${CINEMA_MODES.find(m => m.id === renderMode)?.label}` : ''}, then joined into one film. You can close the page and come back.`,
      okText: 'Start',
      cancelText: 'Back',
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
          notice.error(error || 'The render could not be started. Try again.')
          return
        }
        navigate(`/ai/video/cinema/render/${data.renderId}`)
      },
    })
  }

  const setField = (group, key, value) => (group === 'world' ? updateBibleField(key, value) : updateDirectorField(group, key, value))
  const valueOf = (group, key) => (group === 'world' ? bible[key] : directorState[group]?.[key]) || ''
  const rules = directorState.negativeContinuityRules || []
  const seconds = project.durationPerShot || 5
  const aspect = project.aspectRatio || '16:9'
  const totalMin = Math.ceil(stepsEtaSec * shotCount / 60)
  const musicCount = shotMusic.filter(Boolean).length
  const goToShot = (i) => {
    const box = listRef.current?.querySelectorAll('textarea')[i]
    if (!box) return
    if (lenis) lenis.scrollTo(box, { offset: -170 })
    box.focus({ preventScroll: !!lenis })
  }

  return (
    <section aria-label="Storyboard" className="mt-14">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div className="min-w-0">
          <h2 className="text-[clamp(2.25rem,4.6vw,3.5rem)] font-semibold leading-none tracking-tight text-ink-1">
            Your <span className="serif-accent text-grad">storyboard</span>
          </h2>
          <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed text-ink-2">
            <Roll value={shotCount} /> shots, {shotCount * seconds} seconds, {project.resolution || '720p'}. Each shot starts from the last frame of the one before. Changes are saved as you make them.
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <Button size="large" variant="subtle" className="!h-12" onClick={onDiscard}>Discard draft</Button>
          <Button variant="primary" className="vs-go flex-1 sm:flex-none" onClick={onStart} loading={creating} icon={<VideoCameraOutlined />}>Render the film</Button>
        </div>
      </header>

      <FilmStrip count={shotCount} seconds={seconds} aspect={aspect} shots={project.shotPrompts} first={heroImageUrl} onPick={goToShot} />

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:gap-x-8">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xl font-semibold text-ink-1">Shots</h3>
            <div className="flex items-center gap-1" role="group" aria-label="Music on every shot">
              <span className="mr-2 text-sm text-ink-2">Music on <Roll quiet value={musicCount} /> of {shotCount}</span>
              <Button size="large" variant="subtle" disabled={allMusicOn} onClick={() => bulkMusic(true)}>All</Button>
              <Button size="large" variant="subtle" disabled={!anyMusicOn} onClick={() => bulkMusic(false)}>None</Button>
            </div>
          </div>
          <Arrive how="right" watch={project.projectId}>
            <ol ref={listRef} className="space-y-3">
              {project.shotPrompts.map((prompt, idx) => (
                <ShotRow
                  key={idx}
                  projectId={project.projectId}
                  shotIndex={idx}
                  durationPerShot={seconds}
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
        </div>

        <div className="min-w-0 space-y-6">
          <FirstPicture
            heroImageUrl={heroImageUrl}
            setHeroImageUrl={(url) => { setHeroImageUrl(url); patchProject({ heroImageUrl: url }) }}
            heroUploading={heroUploading}
            onPickFile={onPickHeroFile}
            fileInputRef={heroFileInputRef}
            bible={bible}
            firstShotPrompt={project.shotPrompts?.[0] || ''}
            aspectRatio={aspect}
            masterPrompt={project.masterPrompt || ''}
          />

          <section aria-label="Where it is made" className="vs-panel vs-part">
            <h3 className="mb-4 text-xl font-semibold text-ink-1">Where it is made</h3>
            <div data-mo-tabs="frame" role="group" aria-label="Engine" className="grid gap-2">
              {CINEMA_PROVIDERS.map(p => (
                <button key={p.id} type="button" aria-pressed={renderProvider === p.id} onClick={() => setRenderProvider(p.id)} className="vs-pick">
                  <span className="text-[15px] font-semibold text-ink-1">{p.label}</span>
                  <span className="mt-0.5 text-sm leading-snug text-ink-2">{p.blurb}</span>
                  {workerForProvider(p.id) && <WorkerPulse source={workerForProvider(p.id)} className="mt-2" />}
                </button>
              ))}
            </div>
            {showModePicker && (
              <Field group label="Quality" note={CINEMA_MODES.find(m => m.id === renderMode)?.blurb} className="mo-from-right mt-5">
                <Choice label="Quality" options={CINEMA_MODES.map(m => ({ key: m.id, label: m.label }))} value={renderMode} onChange={setRenderMode} />
              </Field>
            )}
            {showBeastModelPicker && (
              <Field label="Model" note="The same for every shot" className="mo-from-right mt-5">
                <Select size="large" value={beastModel} onChange={setBeastModel} className="w-full" aria-label="Model"
                  optionLabelProp="name"
                  options={BEAST_MODELS.map(m => ({
                    value: m.id, name: m.label,
                    label: <span className="block py-1"><span className="block text-[15px] font-semibold">{m.label}</span><span className="block text-sm text-ink-2">{m.blurb}</span></span>,
                  }))} />
              </Field>
            )}
          </section>
        </div>
      </div>

      <section aria-label="One world for all shots" className="vs-panel mt-6">
        <div className="vs-part grid gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <h3 className="text-xl font-semibold text-ink-1">One world for all shots</h3>
            <p className="mt-1.5 max-w-[52ch] text-[15px] leading-relaxed text-ink-2">
              These facts go in front of every prompt, so the people, the place and the light stay the same from cut to cut.
            </p>
          </div>
          <div className="space-y-2">
            <SwitchRow label="Continuity" note="Uses the facts below and takes out words that change the scene" checked={continuityMode}
              onChange={(v) => { setContinuityMode(v); patchProject({ continuityMode: v }) }} />
            <SwitchRow label="Realism" note="Asks for natural motion and a real lens, not a smooth computer look" checked={realismMode}
              onChange={(v) => { setRealismMode(v); patchProject({ realismMode: v }) }} />
          </div>
        </div>

        <div className="vs-part">
          <CategoryRail kind="tabs" small marks={false} label="Facts" value={facts} onChange={setFacts} options={FACTS} panelId="film-facts" />
          <div id="film-facts" role="tabpanel" aria-label={FACTS.find((f) => f.key === facts).label} className="mt-6 lg:min-h-[190px]">
            {facts === 'rules' ? (
              <div className="space-y-2">
                {rules.map((rule, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input size="large" value={rule} aria-label={`Rule ${i + 1}`}
                      onChange={(e) => updateNegativeRule(i, e.target.value)}
                      placeholder="do not change the subject" />
                    <Button size="large" variant="subtle" className="!w-11 !px-0" onClick={() => removeNegativeRule(i)} aria-label={`Remove rule ${i + 1}`} icon={<DeleteOutlined />} />
                  </div>
                ))}
                {rules.length === 0 && <p className="text-[15px] text-ink-2">No rules yet. A rule names something that must not happen in any shot.</p>}
                <Button size="large" className="!mt-4" onClick={addNegativeRule} disabled={rules.length >= 16} icon={<PlusOutlined />}>Add a rule</Button>
              </div>
            ) : facts === 'world' && bibleLocked ? (
              <div className="flex flex-col items-start gap-6">
                <dl className="grid w-full gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                  {FIELDS.world.map(([key, label]) => (
                    <div key={key}>
                      <dt className="text-sm text-ink-2">{label}</dt>
                      <dd className="mt-0.5 text-base font-medium leading-snug text-ink-1">{bible[key] || 'Not set'}</dd>
                    </div>
                  ))}
                </dl>
                <Button size="large" icon={<EditOutlined />} onClick={() => setBibleLocked(false)}>Edit</Button>
              </div>
            ) : (
              <>
                <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                  {FIELDS[facts].map(([key, label, example]) => (
                    <Field key={key} label={label}>
                      <Input size="large" value={valueOf(facts, key)} onChange={(e) => setField(facts, key, e.target.value)} placeholder={example} />
                    </Field>
                  ))}
                </div>
                {facts === 'world' && <Button size="large" className="mt-6" icon={<LockOutlined />} onClick={() => setBibleLocked(true)}>Done</Button>}
              </>
            )}
          </div>
        </div>

        <div className="vs-part grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
          <Guarded label="Steps per shot" value={stepsNum} locked={stepsLocked} onLock={setStepsLocked}
            note={`About ${stepsEtaLabel} a shot${stepsEtaSec >= 1800 ? `. That is slow: ${totalMin} minutes for the film` : ''}. From 4 to 200.`}>
            <Input size="large" inputMode="numeric" value={stepsOverride} aria-label="Steps per shot"
              onChange={(e) => setStepsOverride(e.target.value.replace(/[^0-9]/g, ''))} onBlur={commitSteps} />
          </Guarded>
          <Guarded label="Seed" value={seed} locked={seedLocked} onLock={setSeedLocked}
            note="Every shot starts from the same noise. Leave it alone while the film renders.">
            <div className="flex gap-2">
              <Input size="large" inputMode="numeric" value={seed} aria-label="Seed" onChange={(e) => setSeed(e.target.value.replace(/\D/g, ''))} onBlur={commitSeed} />
              <Button size="large" className="!w-11 !px-0" onClick={rerollSeed} title="New random seed" aria-label="New random seed" icon={<ReloadOutlined />} />
            </div>
          </Guarded>
          <Field group label="Motion" note={motion.toFixed(2)}>
            <Slider min={0.1} max={1.0} step={0.05} value={motion} disabled={!motionApplies} ariaLabelForHandle="Motion"
              onChange={(v) => setMotion(Number(v))} onChangeComplete={(v) => commitMotion(Number(v))} />
            <p className="mt-2 text-sm leading-snug text-ink-2">
              {motionApplies ? 'Less keeps faces the same. More moves further and changes more.' : 'Only the Wan and Hunyuan models in Studio Max use this.'}
            </p>
          </Field>
        </div>
      </section>
    </section>
  )
}

/** A value that is shown as text until Edit is pressed, so a stray key can't change it. */
function Guarded({ label, value, locked, onLock, note, children }) {
  return (
    <div>
      <p className="text-sm font-medium text-ink-1">{label}</p>
      <div className="mt-1 flex min-h-[48px] items-center gap-2">
        {locked ? <span className="text-2xl font-semibold tabular-nums text-ink-1">{value}</span> : <div className="min-w-0 flex-1">{children}</div>}
        <Button size="large" variant="subtle" onClick={() => onLock(!locked)} aria-label={`${locked ? 'Edit' : 'Done with'} ${label.toLowerCase()}`}>{locked ? 'Edit' : 'Done'}</Button>
      </div>
      <p className="mt-1 text-sm leading-snug text-ink-2">{note}</p>
    </div>
  )
}
