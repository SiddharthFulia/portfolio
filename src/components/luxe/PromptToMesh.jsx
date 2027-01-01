// PromptToMesh — type a description → BE Shap-E / TripoSR worker on the
// 5090 → poll until done → render the resulting .glb in react-three-fiber
// with a rich studio toolkit (materials, environments, decimation, multi-
// format export, screenshots, presets, history).
//
// Flow (unchanged from the original):
//   1) POST /api/mesh/generate { prompt, model, steps, ... } → { jobId }
//   2) Poll GET /api/mesh/status/:jobId every 1500ms
//   3) When status == 'completed', drei loads glbUrl in <MeshViewerCanvas>.
//
// Until something was made here a marble bust stands on the stage, so every
// control works from the start.

import { Fragment, useEffect, useRef, useState } from 'react'
import { BulbOutlined, DownOutlined, RetweetOutlined, UploadOutlined } from '@ant-design/icons'
import { submitMeshJob, getMeshStatus, uploadSourceImage } from '../../api/ai'
import notify from '../../utils/notify'
import { watchJob } from '../../lib/jobWatcher'
import JobLogsAgentPlan from '../JobLogsAgentPlan'
import OrderLog from '../order/OrderLog'
import PromptHelper from '../PromptHelper'
import useQueryState from '../../hooks/useQueryState'
import PcOff from '../ai/PcOff'
import { Button, WorkerPulse, WorkerWait } from '../ui'
import CategoryRail from '../redesign/ui/CategoryRail'
import { Arrive, Result, Roll, send, still } from '../redesign/motion'
import { Panel, Stage, Toggle } from '../vision/Stage'
import Composer from './Composer'
import MeshViewerCanvas from './MeshViewerCanvas'
import { BUST, Backdrops, Dial, Lighting, MadeBy, SaveAs, StageTools, Surfaces, Title } from './MeshLook'
import { STUDIO } from './studioBackdrop'
import { whyFailed } from './modelWords'
import { plain, UNREADABLE } from '../../lib/plainError'
import '../../styles/scene3d.css'

const HISTORY_KEY = 'sid:mesh:history'
const POLL_MS     = 1500
const MAX_HISTORY = 12

const SAMPLE_PROMPTS = [
  'a low-poly fox',
  'a stylised teapot',
  'a marble chess knight',
  'a small wooden boat',
  'a crystal mushroom',
  'a tiny robot toy',
  'a golden coiled dragon',
  'an oak treasure chest',
]

const QUALITY_PRESETS = [
  { id: 'draft',    label: 'Draft',    steps: 16 },
  { id: 'balanced', label: 'Balanced', steps: 32 },
  { id: 'high',     label: 'High',     steps: 48 },
  { id: 'ultra',    label: 'Ultra',    steps: 64 },
]

// Fastest first. `quality: true` means the engine takes a reference picture and
// the mesh and texture settings (TRELLIS family + Hunyuan3D); Shap-E only uses
// `steps`. `load` is how long it takes, against the longest.
const MODELS = [
  { id: 'tripo',      name: 'TripoSR',    eta: '10 to 15 s',  load: 0.05, blurb: 'Draws a picture first. Good for things you know.', quality: false },
  { id: 'shap-e',     name: 'Shap-E',     eta: '30 to 60 s',  load: 0.15, blurb: 'From the words alone. Soft, simple forms.', quality: false },
  { id: 'trellis',    name: 'TRELLIS',    eta: '2 to 3 min',  load: 0.45, blurb: 'Clean form with a texture.', quality: true },
  { id: 'trellis-v2', name: 'TRELLIS v2', eta: '3 to 5 min',  load: 0.75, blurb: 'The same with fewer seams.', quality: true },
  { id: 'hunyuan3d',  name: 'Hunyuan3D',  eta: '4 to 6 min',  load: 1,    blurb: 'The most detail.', quality: true },
]

const TEXTURE_RES_OPTIONS = [512, 1024, 2048]
const POLYGON_PRESETS = [
  { value: 5000,   label: '5k' },
  { value: 20000,  label: '20k' },
  { value: 80000,  label: '80k' },
  { value: 200000, label: '200k' },
]

// ── helpers ───────────────────────────────────────────────────────────
function readHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY) : []
  } catch { return [] }
}
function writeHistory(items) {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, MAX_HISTORY))) }
  catch { /* private mode / quota — non-fatal */ }
}
function randomSeed() { return Math.floor(Math.random() * 2 ** 31) }

// What lies on the stage while the worker is busy or after it gave up.
function StageState({ kind, progressMessage, elapsedMs, error, status, onAgain }) {
  if (kind === 'loading') {
    return (
      <div className="absolute inset-0 z-[3] grid place-items-center bg-black/70 px-6 text-center backdrop-blur-sm">
        <div className="flex flex-col items-center gap-3">
          <WorkerWait source="model3d" working={status === 'processing'} sign={progressMessage} />
          <p className="text-[16px] font-medium">{progressMessage || 'Waiting for my PC'}</p>
          {elapsedMs > 0 && <p className="text-[15px] tabular-nums text-ink-2">{Math.round(elapsedMs / 1000)} s</p>}
        </div>
      </div>
    )
  }
  if (kind === 'error') {
    return (
      <div role="alert" className="absolute inset-0 z-[3] grid place-items-center bg-black/75 px-6 text-center backdrop-blur-sm">
        <div className="mo-rise max-w-md">
          <p className="text-[20px] font-bold">That model didn't work out</p>
          <p className="mt-2 break-words text-[15px] leading-relaxed text-ink-2">{error}</p>
          {onAgain && <Button variant="ghost" className="on-stage mt-5" onClick={onAgain}>Try again</Button>}
        </div>
      </div>
    )
  }
  return null
}

// ── main ─────────────────────────────────────────────────────────────
export default function PromptToMesh({ presetGlbUrl = '', presetMaker = '', clearPreset } = {}) {
  // ── generation state ──
  const [prompt, setPrompt]                       = useState('')
  // Card-style selectors mirrored to URL via useQueryState so refresh
  // keeps the same engine + quality + reference combo selected. seed
  // randomises per session — stays plain useState (no point freezing a
  // random seed into the URL on first mount).
  const [model, setModel]                         = useQueryState('model', 'shap-e', { allowed: ['shap-e', 'tripo', 'trellis', 'trellis-v2', 'hunyuan3d'] })
  const [steps, setSteps]                         = useQueryState('steps', 32, { parse: Number })
  const [seed, setSeed]                           = useState(() => randomSeed())
  const [guidance, setGuidance]                   = useQueryState('cfg',   15, { parse: Number })
  const [negativePrompt, setNegativePrompt]       = useState('')
  // Advanced quality knobs — forwarded to the worker on TRELLIS family +
  // Hunyuan3D. The worker maps each slider to engine-specific params
  // (see HOW_IT_WORKS §36 in local-gpu-worker for the mapping table).
  const [meshQuality, setMeshQuality]             = useQueryState('meshQ',     50,   { parse: Number })
  const [textureQuality, setTextureQuality]       = useQueryState('texQ',      50,   { parse: Number })
  const [textureResolution, setTextureResolution] = useQueryState('texRes',    1024, { parse: Number, allowed: [512, 1024, 2048] })
  const [polygonTarget, setPolygonTarget]         = useQueryState('poly',      80000, { parse: Number })
  // Reference image for image-conditioned 3D (TRELLIS / TRELLIS v2 / Hunyuan3D).
  // Null = pure text-to-3D path. URL = image-to-3D — the worker downloads the
  // image and uses it as the structural conditioning signal. Either pasted as
  // a URL or uploaded as a file (the file goes via /api/ai-video/upload-image
  // first to get a public URL the worker can fetch).
  const [referenceImageUrl, setReferenceImageUrl] = useState('')
  const [imageUploading, setImageUploading]       = useState(false)

  const [submitting, setSubmitting]           = useState(false)
  const [jobId, setJobId]                     = useState('')
  const [status, setStatus]                   = useState('')
  const [progressMessage, setProgressMessage] = useState('')
  const [glbUrl, setGlbUrl]                   = useState(presetGlbUrl || '')
  const [maker, setMaker]                     = useState(presetMaker) // whose file it is: they don't all stand upright

  // When the Library tab hands a historical glbUrl down via the preset
  // prop, load it into the viewer (and reset the in-flight status fields
  // so the empty-state overlay doesn't appear). One-shot — we call
  // clearPreset so a later state change in the parent doesn't re-fire.
  useEffect(() => {
    if (!presetGlbUrl) return
    setGlbUrl(presetGlbUrl)
    setMaker(presetMaker)
    setStatus('completed')
    setError('')
    setProgressMessage('')
    setElapsedMs(0)
    clearPreset?.()
  }, [presetGlbUrl, presetMaker, clearPreset])
  const [error, setError]                     = useState('')
  const [lost, setLost]                       = useState(false) // the server could not be asked about the job
  const [elapsedMs, setElapsedMs]             = useState(0)
  const [history, setHistory]                 = useState(() => readHistory())

  // ── render-side state ──
  const [materialMode, setMaterialMode]         = useState('original')
  const [envPreset, setEnvPreset]               = useState('softbox')
  const [background, setBackground]             = useState(STUDIO)
  const [showGrid, setShowGrid]                 = useState(false)
  const [showShadows, setShowShadows]           = useState(true)
  const [autoRotate, setAutoRotate]             = useState(() => !still())
  const [autoRotateSpeed, setAutoRotateSpeed]   = useState(1.0)
  const [lightIntensity, setLightIntensity]     = useState(1.0)
  const [decimation, setDecimation]             = useState(1.0)
  const [wireframeOverlay, setWireframeOverlay] = useState(false)
  const [smoothShading, setSmoothShading]       = useState(true)
  const [fullscreen, setFullscreen]             = useState(false)
  const [stats, setStats]                       = useState(null)
  const [tuning, setTuning]                     = useState(false) // the panel is long then: the stage keeps its size and stays in view

  const pollRef      = useRef(null)
  const startedAtRef = useRef(0)
  const viewerRef    = useRef(null)
  const pictureInput = useRef(null)

  useEffect(() => { writeHistory(history) }, [history])

  useEffect(() => () => { if (pollRef.current) { pollRef.current(); pollRef.current = null } }, [])

  const isWorking = submitting || status === 'queued' || status === 'processing'

  // Keep the timer running between status events
  useEffect(() => {
    if (!isWorking) return
    const t = setInterval(() => setElapsedMs(Date.now() - startedAtRef.current), 1000)
    return () => clearInterval(t)
  }, [isWorking])

  const stopPolling = () => {
    if (pollRef.current) { pollRef.current(); pollRef.current = null }
  }

  const pushHistory = (entry) => {
    setHistory(h => {
      const dedup = h.filter(x => x.jobId !== entry.jobId)
      return [entry, ...dedup].slice(0, MAX_HISTORY)
    })
  }

  const startPolling = (id) => {
    stopPolling()
    // SSE-first watcher — refetches the status GET on job events, falls back
    // to the original POLL_MS interval when SSE is unavailable.
    pollRef.current = watchJob(id, {
      fetchStatus: async (how) => {
        const { data, error: pollErr } = await getMeshStatus(id, how)
        if (pollErr) throw new Error(pollErr)
        return data
      },
      pollMs: POLL_MS,
      isTerminal: (data) =>
        !!data && ((data.status === 'completed' && data.glbUrl) || data.status === 'failed'),
      onUpdate: (data) => {
        if (!data) return
        setStatus(data.status || '')
        setProgressMessage(data.progressMessage || '')
        setElapsedMs(data.elapsedMs || (Date.now() - startedAtRef.current))
        if (data.status === 'completed' && data.glbUrl) {
          pollRef.current = null
          setGlbUrl(data.glbUrl)
          setMaker(data.model || model)
          setSubmitting(false)
          notify.success('Turn it around', { title: 'Your model is here' })
          pushHistory({
            jobId: id,
            prompt: data.prompt || prompt,
            model: data.model || model,
            glbUrl: data.glbUrl,
            at: Date.now(),
          })
        } else if (data.status === 'failed') {
          pollRef.current = null
          const msg = whyFailed(data.error)
          setError(msg); setSubmitting(false)
          notify.error(msg, { title: "The model didn't work out" })
        }
      },
      onError: (raw) => {
        const msg = plain(raw)
        pollRef.current = null
        setStatus('failed'); setLost(true)
        setError(msg); setSubmitting(false)
        notify.error(msg, { title: "The model didn't work out" })
      },
    })
  }

  // Out of sight, not failed: the 5090 may still be on it, so it is only looked at again.
  const lookAgain = () => {
    setLost(false); setError(''); setStatus('queued'); setSubmitting(true)
    startPolling(jobId)
  }

  // Upload a local image file to /api/ai-video/upload-image (reusable —
  // the same endpoint is used by AIVideo's image-to-video source image)
  // and fill `referenceImageUrl` with the returned Cloudinary URL.
  const handleReferenceImageFile = async (event) => {
    const fileList = event.target?.files
    const file = fileList && fileList[0]
    if (!file) return
    setImageUploading(true)
    const { data, error: uploadError } = await uploadSourceImage(file)
    setImageUploading(false)
    event.target.value = ''
    if (uploadError || !data?.url) {
      notify.error(uploadError || UNREADABLE, { title: 'The picture could not be uploaded' })
      return
    }
    setReferenceImageUrl(data.url)
  }

  const generate = async () => {
    const text = prompt.trim()
    if (!text || isWorking) return
    setSubmitting(true); setError(''); setLost(false); setGlbUrl('')
    setStatus('queued'); setProgressMessage('Submitting…')
    setElapsedMs(0); startedAtRef.current = Date.now()

    // Quality knobs are only meaningful for the high-fidelity engines
    // (TRELLIS family + Hunyuan3D). For Shap-E / TripoSR we keep the
    // payload lean — BE clamps + ignores extras, but sending only what
    // matters keeps the logs readable.
    const modelDef = MODELS.find(m => m.id === model)
    const sendsQuality = !!modelDef?.quality
    const payload = {
      prompt: text, model, steps,
      seed, guidance,
      negativePrompt: negativePrompt.trim() || undefined,
      ...(sendsQuality ? {
        meshQuality,
        textureQuality,
        textureResolution,
        polygonTarget,
      } : {}),
      // Reference image is only valid on the quality models. The BE
      // 400s if you send it for shap-e / tripo, so omit it explicitly.
      ...(sendsQuality && referenceImageUrl.trim() ? {
        imageUrl: referenceImageUrl.trim(),
      } : {}),
    }
    const { data, error: subErr } = await submitMeshJob(payload)
    if (subErr || !data?.jobId) {
      const msg = plain(subErr) || UNREADABLE
      setError(msg); setStatus('failed'); setSubmitting(false)
      notify.error(msg, { title: "The model didn't work out" })
      return
    }
    setJobId(data.jobId); setStatus(data.status || 'queued')
    startPolling(data.jobId)
  }

  const applyQualityPreset = (presetId) => {
    const p = QUALITY_PRESETS.find(x => x.id === presetId)
    if (p) setSteps(p.steps)
  }

  const restoreFromHistory = (entry) => {
    if (isWorking) return
    setPrompt(entry.prompt || ''); setGlbUrl(entry.glbUrl || ''); setMaker(entry.model || '')
    setJobId(entry.jobId || ''); setStatus('completed')
    setError(''); setProgressMessage(''); setElapsedMs(0)
  }

  const screenshot = () => {
    const dataUrl = viewerRef.current?.takeScreenshot?.()
    if (!dataUrl) { notify.error('The picture could not be saved'); return }
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = `mesh-${Date.now()}.png`
    document.body.appendChild(a); a.click(); a.remove()
    notify.success('Picture saved')
  }

  // Untextured-export toggle. When ON, the exporter strips all baked
  // materials and bakes a flat white-clay material instead — useful for
  // 3D printing or as a "raw geometry" handoff to a sculpting/painting
  // tool elsewhere. Toggle persists for the page session.
  const [exportUntextured, setExportUntextured] = useState(false)

  // PromptHelper modal state — the helper is shared across lanes
  // (music / cinema / video / mesh) and the parent owns the coach state
  // so it survives open/close. `family="mesh"` tells the BE to use the
  // mesh-tuned system prompt (single-object, material-first, no
  // lighting/camera chatter — engines bake geometry, not photos).
  const [helperOpen,   setHelperOpen]   = useState(false)
  const [coachIdea,    setCoachIdea]    = useState('')
  const [coachResult,  setCoachResult]  = useState(null)
  const [coachError,   setCoachError]   = useState('')

  const exportAs = async (format) => {
    if (!glbUrl) return
    const ok = await viewerRef.current?.exportMesh?.(format, {
      untextured: exportUntextured,
      filename: exportUntextured ? `mesh-clay` : `mesh`,
    })
    if (ok) notify.success(`Saved as ${format.toUpperCase()}${exportUntextured ? ', plain' : ''}`)
    else notify.error(`Saving as ${format.toUpperCase()} did not work`)
  }

  const stageState = error ? 'error' : isWorking ? 'loading' : null
  const activeQuality = QUALITY_PRESETS.find(q => q.steps === steps)?.id || ''
  const engine = MODELS.find((m) => m.id === model) || MODELS[0]
  const own = !!glbUrl

  // ── render ──
  return (
    <div className="space-y-5">
      <div className="grid items-stretch gap-4 lg:grid-cols-12 lg:gap-5">
        <div className={`min-w-0 ${fullscreen ? 'lg:col-span-12' : 'lg:col-span-8'} ${!fullscreen && (tuning || engine.quality) ? 'lg:sticky lg:top-24 lg:self-start' : ''}`}>
          <Stage ratio={fullscreen ? 'auto' : '16 / 10'} className={fullscreen ? 'scene-large' : 'model-stage'}
            dock={
              <>
                <Composer id="mesh-prompt" label="Describe one object" value={prompt} onChange={setPrompt} onSend={generate} busy={isWorking}
                  placeholder="Describe one object" action={isWorking ? 'Making it' : 'Make it'}>
                  <Button variant="ghost" size="large" icon={<BulbOutlined />} disabled={isWorking} onClick={() => setHelperOpen(true)}>Help me write</Button>
                </Composer>
                <p className="px-2 pt-1 text-[15px] leading-7 text-ink-2 max-sm:leading-[44px]">
                  Try {SAMPLE_PROMPTS.map((p, i) => (
                    <Fragment key={p}>
                      <span className="whitespace-nowrap">
                        <Button variant="subtle" className="idea" disabled={isWorking}
                          onClick={(e) => { setPrompt(p); send(e.currentTarget, document.getElementById('mesh-prompt'), { nudge: false }) }}>{p}</Button>
                        {i < SAMPLE_PROMPTS.length - 2 ? ',' : i === SAMPLE_PROMPTS.length - 2 ? ' or' : '.'}
                      </span>{' '}
                    </Fragment>
                  ))}
                </p>
                {!stageState && !own && <MadeBy under example={BUST} />}
              </>
            }>
            <MeshViewerCanvas
              ref={viewerRef}
              glbUrl={glbUrl || BUST.url}
              maker={own ? maker : ''}
              materialMode={materialMode}
              envPreset={envPreset}
              background={background}
              showGrid={showGrid}
              showShadows={showShadows}
              autoRotate={autoRotate}
              autoRotateSpeed={autoRotateSpeed}
              lightIntensity={lightIntensity}
              decimation={decimation}
              wireframeOverlay={wireframeOverlay}
              smoothShading={smoothShading}
              onStats={setStats}
            />
            {!stageState && <StageTools viewer={viewerRef} turning={autoRotate} onTurn={() => setAutoRotate(r => !r)} onShot={screenshot} large={fullscreen} onLarge={() => setFullscreen(f => !f)} />}
            {!stageState && !own && <MadeBy example={BUST} />}
            <StageState kind={stageState} progressMessage={progressMessage} elapsedMs={elapsedMs} error={error} status={status} onAgain={lost ? lookAgain : prompt.trim() ? generate : null} />
          </Stage>
        </div>

        {!fullscreen && (
          <div className="min-w-0 lg:col-span-4">
            <Panel>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[20px] font-bold tracking-tight">Who makes it</h2>
                <WorkerPulse source="model3d" pill className="max-lg:[&_.wp]:ml-auto xl:[&_.wp]:ml-auto" />
              </div>
              <PcOff source="model3d" className="mt-3 !text-left [&_.flex]:!justify-start" ways={[{ label: 'Build a scene', to: '/ai/3d?tab=generate' }]} />
              <div role="group" aria-label="Engine" className="mt-4 grid gap-2">
                {MODELS.map((m) => (
                  <Button key={m.id} variant="ghost" className="engine picked-glass" aria-pressed={model === m.id} disabled={isWorking} onClick={() => setModel(m.id)}>
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="text-[16px] font-semibold text-ink-1">{m.name}</span>
                      <span className="shrink-0 text-[14px] tabular-nums text-ink-2">{m.eta}</span>
                    </span>
                    <span className="mt-0.5 block text-[14px] leading-snug text-ink-2">{m.blurb}</span>
                    <span aria-hidden className="engine-time"><i style={{ transform: `scaleX(${m.load})` }} /></span>
                  </Button>
                ))}
              </div>

              {/* Only these engines can start from a picture. */}
              {engine.quality && (
                <div className="mo-unfold mt-5">
                  <label className="shape-field" htmlFor="mesh-ref">Start from a picture, if you have one</label>
                  <div className="shape-field shape-row">
                    <input id="mesh-ref" type="text" inputMode="url" value={referenceImageUrl} onChange={e => setReferenceImageUrl(e.target.value)}
                      placeholder="https://" disabled={isWorking} className="min-w-0 flex-1" />
                    <input ref={pictureInput} type="file" accept="image/*" aria-label="Picture file" onChange={handleReferenceImageFile} disabled={isWorking || imageUploading} className="!hidden" />
                    <Button className="!mt-1.5 !min-h-[44px]" icon={<UploadOutlined />} loading={imageUploading} disabled={isWorking} onClick={() => pictureInput.current?.click()}>Upload</Button>
                  </div>
                  {referenceImageUrl && (
                    <div className="mt-3 flex items-center gap-3">
                      <div className="w-24 shrink-0 overflow-hidden rounded-xl">
                        <Result on={referenceImageUrl} how="focus">
                          <img src={referenceImageUrl} alt="The picture to start from" className="block h-auto w-full" onError={(e) => { e.currentTarget.style.display = 'none' }} />
                        </Result>
                      </div>
                      <Button variant="ghost" className="!min-h-[44px]" disabled={isWorking} onClick={() => setReferenceImageUrl('')}>Take it away</Button>
                    </div>
                  )}
                </div>
              )}

              <details className="fine mt-4 border-t border-line pt-2" onToggle={(e) => setTuning(e.currentTarget.open)}>
                <summary>Fine tuning <DownOutlined aria-hidden /></summary>
                <div className="grid gap-5 pb-1 pt-3">
                  {model === 'shap-e' && (
                    <div>
                      <CategoryRail small marks={false} cell={76} label="Quality" value={activeQuality} onChange={applyQualityPreset}
                        options={QUALITY_PRESETS.map((q) => ({ key: q.id, label: q.label }))} />
                      <div className="mt-4"><Dial label="Steps" value={steps} min={16} max={64} step={1} disabled={isWorking} onChange={setSteps} /></div>
                    </div>
                  )}
                  {engine.quality && (
                    <>
                      <Dial label="Detail of the form" value={meshQuality} min={0} max={100} step={1} disabled={isWorking} onChange={setMeshQuality} />
                      <Dial label="Detail of the texture" value={textureQuality} min={0} max={100} step={1} disabled={isWorking} onChange={setTextureQuality} />
                      <div>
                        <p className="mb-2 text-[14px] font-medium text-ink-2">Texture size in pixels</p>
                        <CategoryRail small marks={false} cell={76} label="Texture size in pixels" value={String(textureResolution)} onChange={(v) => !isWorking && setTextureResolution(Number(v))}
                          options={TEXTURE_RES_OPTIONS.map((n) => ({ key: String(n), label: String(n) }))} />
                      </div>
                      <div>
                        <p className="mb-2 text-[14px] font-medium text-ink-2">Triangles, at most</p>
                        <CategoryRail small marks={false} cell={60} label="Triangles, at most" value={String(polygonTarget)} onChange={(v) => !isWorking && setPolygonTarget(Number(v))}
                          options={POLYGON_PRESETS.map((p) => ({ key: String(p.value), label: p.label }))} />
                      </div>
                    </>
                  )}
                  <label className="shape-field">What it should not be
                    <textarea rows={2} value={negativePrompt} onChange={e => setNegativePrompt(e.target.value)} placeholder="blurry, broken edges" disabled={isWorking} />
                  </label>
                  <div>
                    <label className="shape-field" htmlFor="mesh-seed">Seed, for the same result again</label>
                    <div className="shape-field shape-row">
                      <input id="mesh-seed" type="number" value={seed} onChange={e => setSeed(parseInt(e.target.value, 10) || 0)} disabled={isWorking} className="min-w-0 flex-1" />
                      <Button className="!mt-1.5 !min-h-[44px]" icon={<RetweetOutlined />} disabled={isWorking} onClick={() => setSeed(randomSeed())}>New</Button>
                    </div>
                  </div>
                  <Dial label="How closely it follows the words" value={guidance} min={1} max={30} step={0.5} disabled={isWorking} onChange={setGuidance} />
                  <p className="text-[14px] leading-snug text-ink-2">Shap-E follows the last three. Other engines may ignore them.</p>
                </div>
              </details>
            </Panel>
          </div>
        )}
      </div>

      <OrderLog queue="mesh" job={jobId} state={status} />
      {jobId && (
        <JobLogsAgentPlan
          lane="mesh" jobId={jobId} status={status}
          progressMessage={progressMessage} error={error}
        />
      )}

      {/* How it looks, and what to do with it */}
      <Panel className="!h-auto">
        <div className="grid gap-x-10 gap-y-7 lg:grid-cols-3">
          <Surfaces value={materialMode} onChange={setMaterialMode} />
          <div className="grid content-start gap-7">
            <Lighting value={envPreset} onChange={setEnvPreset} />
            <Backdrops value={background} onChange={setBackground} />
          </div>
          <div className="grid content-start gap-7">
            <div>
              <Title>View</Title>
              <div className="grid gap-4">
                <Dial label="Brightness" value={lightIntensity} show={lightIntensity.toFixed(1)} min={0.1} max={3} step={0.1} onChange={setLightIntensity} />
                <Dial label="Triangles kept" value={decimation} show={`${Math.round(decimation * 100)}%`} min={0.1} max={1} step={0.05} onChange={setDecimation} />
                {autoRotate && <Dial label="Turning speed" value={autoRotateSpeed} show={autoRotateSpeed.toFixed(1)} min={0.1} max={5} step={0.1} onChange={setAutoRotateSpeed} />}
                <div className="-mx-2 grid grid-cols-2 justify-items-start">
                  <Toggle on={smoothShading} onChange={setSmoothShading}>Smooth</Toggle>
                  <Toggle on={wireframeOverlay} onChange={setWireframeOverlay}>Edges</Toggle>
                  <Toggle on={showShadows} onChange={setShowShadows}>Shadow</Toggle>
                  <Toggle on={showGrid} onChange={setShowGrid}>Floor grid</Toggle>
                </div>
                {stats && (
                  <p className="text-[14px] text-ink-2">
                    <Roll quiet value={stats.triangles.toLocaleString()} /> triangles, <Roll quiet value={stats.vertices.toLocaleString()} /> corners
                  </p>
                )}
              </div>
            </div>
            {own && !stageState && <SaveAs onExport={exportAs} plain={exportUntextured} setPlain={setExportUntextured} />}
          </div>
        </div>
      </Panel>

      {history.length > 0 && (
        <Panel className="!h-auto">
          <Title>You made</Title>
          <Arrive how="row" watch={history.map((h) => h.jobId).join()}>
            <ul className="-mx-3 grid sm:grid-cols-2 lg:grid-cols-3">
              {history.map((h) => (
                <li key={h.jobId} className="min-w-0">
                  <Button variant="ghost" size="large" block className="scene-made" title={h.prompt} disabled={isWorking} onClick={() => restoreFromHistory(h)}>{h.prompt}</Button>
                </li>
              ))}
            </ul>
          </Arrive>
        </Panel>
      )}

      {/* Groq-powered prompt helper — knows the 3D-mesh writing style
          (single object, material-first, no lighting/camera chatter).
          Same modal pattern Cinema / Music / AI Video use. */}
      <PromptHelper
        open={helperOpen} onClose={() => setHelperOpen(false)}
        family="mesh"
        currentPrompt={prompt}
        idea={coachIdea} setIdea={setCoachIdea}
        coachResult={coachResult} setCoachResult={setCoachResult}
        coachError={coachError} setCoachError={setCoachError}
        onApply={(text) => { setPrompt(text); setHelperOpen(false) }}
        onAppend={(text) => setPrompt(prompt.trim() ? `${prompt.trim()} ${text}` : text)}
      />
    </div>
  )
}
