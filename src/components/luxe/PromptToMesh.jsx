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
// What's new (2026-05-23 enrichment):
//   - 9 material modes, 11 HDRI presets, 7 backgrounds, 5 camera views.
//   - Quality presets (Draft/Balanced/High/Ultra) + raw steps slider.
//   - Advanced: seed, guidance, negative prompt (forwarded; the worker
//     silently ignores unknown fields until it learns to honour them).
//   - Auto-rotate w/ speed, lighting intensity, contact shadows + grid,
//     wireframe overlay, smooth-shading toggle, polygon decimation.
//   - One-click multi-format export: GLB, OBJ, STL, PLY + PNG screenshot.
//   - Fullscreen toggle, camera view chips, stats panel.

import { useEffect, useMemo, useRef, useState } from 'react'
import { BulbOutlined } from '@ant-design/icons'
import { submitMeshJob, getMeshStatus, uploadSourceImage } from '../../api/ai'
import notify from '../../utils/notify'
import { watchJob } from '../../lib/jobWatcher'
import JobLogsAgentPlan from '../JobLogsAgentPlan'
import PromptHelper from '../PromptHelper'
import useQueryState from '../../hooks/useQueryState'
import { WorkerPulse, WorkerWait } from '../ui'
import { Arrive, Result, Roll, send } from '../redesign/motion'
import MeshViewerCanvas, {
  MATERIAL_MODES, ENV_PRESETS, BACKGROUND_PRESETS, CAMERA_VIEWS,
} from './MeshViewerCanvas'

const HISTORY_KEY = 'sid:mesh:history'
const POLL_MS     = 1500
const MAX_HISTORY = 12

const SAMPLE_PROMPTS = [
  'a low-poly fox',
  'a stylised teapot',
  'a chess knight, marble',
  'a small wooden boat',
  'a crystal mushroom',
  'a tiny robot toy',
  'a coiled dragon, gold',
  'a treasure chest, oak',
]

const QUALITY_PRESETS = [
  { id: 'draft',    label: 'Draft',     steps: 16, hint: '~15s · scout' },
  { id: 'balanced', label: 'Balanced',  steps: 32, hint: '~30s · default' },
  { id: 'high',     label: 'High',      steps: 48, hint: '~45s · sharper' },
  { id: 'ultra',    label: 'Ultra',     steps: 64, hint: '~60s · max' },
]

// Model catalog. `quality: true` means the engine accepts the rich mesh
// + texture quality knobs (TRELLIS family + Hunyuan3D). Shap-E / TripoSR
// only use `steps`. Order matters — fastest first so the picker reads as
// a quality ramp left → right.
const MODELS = [
  {
    id: 'shap-e', name: 'Shap-E', tag: 'Fast',
    eta: '~30-60s',
    blurb: 'OpenAI · pure text → 3D, abstract-friendly',
    quality: false,
  },
  {
    id: 'tripo', name: 'TripoSR', tag: 'Speed',
    eta: '~10-15s',
    blurb: 'Flux image → TripoSR, recognisable objects',
    quality: false,
  },
  {
    id: 'trellis', name: 'TRELLIS', tag: 'Quality',
    eta: '~2-3m',
    blurb: 'Microsoft · sparse-structure + structured-latent flow',
    quality: true,
  },
  {
    id: 'trellis-v2', name: 'TRELLIS v2', tag: 'Quality+',
    eta: '~3-5m',
    blurb: 'Larger SLAT decoder · cleaner texture seams',
    quality: true,
  },
  {
    id: 'hunyuan3d', name: 'Hunyuan3D', tag: 'Studio',
    eta: '~4-6m',
    blurb: 'Tencent · DiT shape + texture · biggest detail',
    quality: true,
  },
]

const TEXTURE_RES_OPTIONS = [512, 1024, 2048]
const POLYGON_PRESETS = [
  { value: 5000,   label: 'Low (5k)' },
  { value: 20000,  label: 'Med (20k)' },
  { value: 80000,  label: 'High (80k)' },
  { value: 200000, label: 'Ultra (200k)' },
]

const EXPORT_FORMATS = [
  { id: 'glb', label: 'GLB',  hint: 'best fidelity (binary glTF)' },
  { id: 'obj', label: 'OBJ',  hint: 'Blender · classic' },
  { id: 'stl', label: 'STL',  hint: '3D printing' },
  { id: 'ply', label: 'PLY',  hint: 'point cloud / mesh' },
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

// ── small UI atoms ───────────────────────────────────────────────────
function Chip({ active, onClick, children, disabled, tint = 'amber' }) {
  const tintMap = {
    amber:   'border-amber-400/60   bg-amber-500/10   ring-amber-400/40   text-accent',
    violet:  'border-violet-400/60  bg-violet-500/10  ring-violet-400/40  text-ink-1',
    cyan:    'border-cyan-400/60    bg-cyan-500/10    ring-cyan-400/40    text-ink-1',
    fuchsia: 'border-fuchsia-400/60 bg-fuchsia-500/10 ring-fuchsia-400/40 text-ink-1',
    rose:    'border-rose-400/60    bg-rose-500/10    ring-rose-400/40    text-ink-1',
  }
  return (
    <button
      type="button" onClick={onClick} disabled={disabled} aria-pressed={active}
      className={`max-sm:min-h-[44px] px-2.5 py-1.5 rounded-md text-[11px] font-semibold border transition-[background-color,border-color,color,box-shadow] ${
        active
          ? `${tintMap[tint]} ring-1`
          : 'border-line bg-surface-1/40 text-ink-2 hover:text-ink-1 hover:border-gray-700'
      } disabled:opacity-40 disabled:cursor-not-allowed`}
    >
      {children}
    </button>
  )
}

function Slider({ label, value, min, max, step = 1, onChange, accent = 'amber-400', suffix = '', disabled }) {
  return (
    <div className="mt-3">
      <div className="flex items-center justify-between mb-1">
        <label className="text-[11px] font-semibold uppercase tracking-wider text-ink-2">{label}</label>
        <span className="text-xs font-mono text-ink-1">{value}{suffix}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        disabled={disabled}
        onChange={e => onChange(parseFloat(e.target.value))}
        className={`w-full accent-${accent}`}
      />
    </div>
  )
}

function Section({ title, eyebrow, children, collapsible = false, defaultOpen = true, tint = 'amber' }) {
  const [open, setOpen] = useState(defaultOpen)
  const eyebrowTint = {
    amber: 'text-accent', violet: 'text-ink-2', cyan: 'text-ink-2',
    fuchsia: 'text-ink-2', rose: 'text-rose-brand',
  }[tint] || 'text-accent'
  return (
    <div className="luxe-card p-4">
      <button
        type="button"
        onClick={() => collapsible && setOpen(o => !o)}
        className="w-full flex items-center justify-between text-left"
        disabled={!collapsible}
      >
        <p className={`luxe-eyebrow ${eyebrowTint}`}>{eyebrow}</p>
        {collapsible && (
          <span className="text-xs text-ink-3">{open ? '−' : '+'}</span>
        )}
      </button>
      {title && <h3 className="text-sm font-semibold text-ink-1 mt-1">{title}</h3>}
      {open && <div className={collapsible ? 'mo-unfold mt-2' : 'mt-2'}>{children}</div>}
    </div>
  )
}

// ── CanvasOverlay (idle / loading / error) ───────────────────────────
function CanvasOverlay({ kind, progressMessage, elapsedMs, error, status }) {
  if (kind === 'idle') {
    return (
      <div data-theme="dark" className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="flex flex-col items-center gap-3 text-center px-6">
          <WorkerPulse pill />
          <p className="text-sm text-ink-2 max-w-xs">
            Type a description on the right and hit Generate to spin up a
            real mesh on the GPU.
          </p>
        </div>
      </div>
    )
  }
  if (kind === 'loading') {
    return (
      <div data-theme="dark" className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-center px-6">
          <WorkerWait working={status === 'processing'} sign={progressMessage} />
          <p className="text-sm text-gray-200">
            {progressMessage || 'Usually takes 30 to 60 seconds.'}
          </p>
          {elapsedMs > 0 && (
            <p className="text-[11px] text-ink-3 font-mono">
              {(elapsedMs / 1000).toFixed(1)}s elapsed
            </p>
          )}
        </div>
      </div>
    )
  }
  if (kind === 'error') {
    return (
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm flex items-center justify-center">
        <div className="mo-rise luxe-card border border-rose-500/40 p-4 max-w-sm text-center">
          <p className="text-rose-brand text-sm font-medium mb-1">Generation failed</p>
          <p className="text-[12px] text-ink-2 break-words">{error}</p>
        </div>
      </div>
    )
  }
  return null
}

// ── main ─────────────────────────────────────────────────────────────
export default function PromptToMesh({ presetGlbUrl = '', clearPreset } = {}) {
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

  // When the Library tab hands a historical glbUrl down via the preset
  // prop, load it into the viewer (and reset the in-flight status fields
  // so the empty-state overlay doesn't appear). One-shot — we call
  // clearPreset so a later state change in the parent doesn't re-fire.
  useEffect(() => {
    if (!presetGlbUrl) return
    setGlbUrl(presetGlbUrl)
    setStatus('completed')
    setError('')
    setProgressMessage('')
    setElapsedMs(0)
    clearPreset?.()
  }, [presetGlbUrl, clearPreset])
  const [error, setError]                     = useState('')
  const [elapsedMs, setElapsedMs]             = useState(0)
  const [history, setHistory]                 = useState(() => readHistory())

  // ── render-side state ──
  const [materialMode, setMaterialMode]         = useState('original')
  const [envPreset, setEnvPreset]               = useState('city')
  const [background, setBackground]             = useState('#06060a')
  const [showGrid, setShowGrid]                 = useState(false)
  const [showShadows, setShowShadows]           = useState(true)
  const [autoRotate, setAutoRotate]             = useState(false)
  const [autoRotateSpeed, setAutoRotateSpeed]   = useState(1.0)
  const [lightIntensity, setLightIntensity]     = useState(1.0)
  const [decimation, setDecimation]             = useState(1.0)
  const [wireframeOverlay, setWireframeOverlay] = useState(false)
  const [smoothShading, setSmoothShading]       = useState(true)
  const [fullscreen, setFullscreen]             = useState(false)
  const [stats, setStats]                       = useState(null)

  const pollRef      = useRef(null)
  const startedAtRef = useRef(0)
  const viewerRef    = useRef(null)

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
      fetchStatus: async () => {
        const { data, error: pollErr } = await getMeshStatus(id)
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
          setSubmitting(false)
          notify.success('Mesh ready · drag to rotate', { title: '3D mesh generated' })
          pushHistory({
            jobId: id,
            prompt: data.prompt || prompt,
            model: data.model || model,
            glbUrl: data.glbUrl,
            at: Date.now(),
          })
        } else if (data.status === 'failed') {
          pollRef.current = null
          const msg = data.error || 'Worker reported failure'
          setError(msg); setSubmitting(false)
          notify.error(msg, { title: 'Mesh generation failed' })
        }
      },
      onError: (msg) => {
        pollRef.current = null
        setError(msg); setSubmitting(false)
        notify.error(msg, { title: 'Mesh generation failed' })
      },
    })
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
      notify.error(uploadError || 'Upload returned no URL', { title: 'Reference image upload failed' })
      return
    }
    setReferenceImageUrl(data.url)
  }

  const generate = async () => {
    const text = prompt.trim()
    if (!text || isWorking) return
    setSubmitting(true); setError(''); setGlbUrl('')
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
      const msg = subErr || 'Failed to queue mesh job'
      setError(msg); setStatus('failed'); setSubmitting(false)
      notify.error(msg, { title: 'Mesh generation failed' })
      return
    }
    setJobId(data.jobId); setStatus(data.status || 'queued')
    startPolling(data.jobId)
  }

  const onKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !isWorking) {
      e.preventDefault(); generate()
    }
  }

  const applyQualityPreset = (presetId) => {
    const p = QUALITY_PRESETS.find(x => x.id === presetId)
    if (p) setSteps(p.steps)
  }

  const restoreFromHistory = (entry) => {
    if (isWorking) return
    setPrompt(entry.prompt || ''); setGlbUrl(entry.glbUrl || '')
    setJobId(entry.jobId || ''); setStatus('completed')
    setError(''); setProgressMessage(''); setElapsedMs(0)
  }

  const screenshot = () => {
    const dataUrl = viewerRef.current?.takeScreenshot?.()
    if (!dataUrl) { notify.error('Screenshot failed'); return }
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = `mesh-${Date.now()}.png`
    document.body.appendChild(a); a.click(); a.remove()
    notify.success('Screenshot saved')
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
    if (ok) notify.success(`Exported${exportUntextured ? ' (untextured)' : ''} as .${format}`)
    else notify.error(`Could not export .${format}`)
  }

  let overlayKind = null
  if (error)           overlayKind = 'error'
  else if (isWorking)  overlayKind = 'loading'
  else if (!glbUrl)    overlayKind = 'idle'

  const activeQuality = QUALITY_PRESETS.find(q => q.steps === steps)?.id || null

  // ── render ──
  return (
    <div className="space-y-3">
      <div className={`grid grid-cols-1 ${fullscreen ? '' : 'lg:grid-cols-5'} gap-4`}>

        {/* ── LEFT: viewer + studio strip ───────────────────────── */}
        <div className={`${fullscreen ? 'col-span-1' : 'lg:col-span-3'} space-y-3`}>

          {/* Canvas */}
          <div className="luxe-card overflow-hidden">
            <div
              className="relative w-full"
              style={{ height: fullscreen ? 'calc(100vh - 220px)' : 'min(60vh, 540px)' }}
            >
              <MeshViewerCanvas
                ref={viewerRef}
                glbUrl={glbUrl}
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

              <CanvasOverlay
                kind={overlayKind}
                progressMessage={progressMessage}
                elapsedMs={elapsedMs}
                error={error}
                status={status}
              />

              {/* ── Floating toolbar (top-right) ── */}
              {glbUrl && !overlayKind && (
                <div className="mo-rise absolute top-3 right-3 flex flex-col items-end gap-2">
                  <div className="luxe-card px-2 py-1.5 flex items-center gap-1">
                    {CAMERA_VIEWS.map(v => (
                      <button key={v.id}
                        onClick={() => viewerRef.current?.setCameraView(v.id)}
                        className="max-sm:min-h-[44px] text-[10px] font-semibold uppercase tracking-wider text-ink-2 hover:text-accent px-1.5 py-0.5 rounded transition-colors">
                        {v.label}
                      </button>
                    ))}
                  </div>
                  <div className="luxe-card px-2 py-1.5 flex items-center gap-2">
                    <button onClick={() => setAutoRotate(r => !r)}
                      title="Auto-rotate"
                      className={`text-[12px] ${autoRotate ? 'text-accent' : 'text-ink-2 hover:text-ink-1'}`}>
                      {autoRotate ? '⏸' : '↻'}
                    </button>
                    <button onClick={() => viewerRef.current?.resetCamera()}
                      title="Reset camera"
                      className="text-[12px] text-ink-2 hover:text-ink-1">⊕</button>
                    <button onClick={screenshot}
                      title="Save PNG screenshot"
                      className="text-[12px] text-ink-2 hover:text-ink-1">📷</button>
                    <button onClick={() => setFullscreen(f => !f)}
                      title="Fullscreen"
                      className="text-[12px] text-ink-2 hover:text-ink-1">
                      {fullscreen ? '⤡' : '⤢'}
                    </button>
                  </div>
                </div>
              )}

              {/* ── Status pill (bottom-left) ── */}
              <div className="!absolute bottom-3 left-3 luxe-card px-3 py-1.5 text-[11px] text-ink-2 pointer-events-none">
                <span className="flex items-center gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${isWorking ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
                  {isWorking
                    ? (status || 'working') + (jobId ? ` · ${jobId.slice(0, 8)}` : '')
                    : (glbUrl ? 'Drag · scroll · drag to rotate' : 'Idle')}
                </span>
              </div>

              {/* ── Stats pill (bottom-right) ── */}
              {glbUrl && stats && (
                <div className="!absolute bottom-3 right-3 luxe-card px-3 py-1.5 text-[10px] text-ink-2 font-mono pointer-events-none">
                  <Roll quiet value={stats.vertices.toLocaleString()} /> v · <Roll quiet value={stats.triangles.toLocaleString()} /> t · {stats.meshes} mesh
                </div>
              )}
            </div>
          </div>

          {/* ── Studio strip — material / env / background ── */}
          {glbUrl && (
            <div className="mo-unfold luxe-card p-3 space-y-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-accent mb-1.5">Material</p>
                <div data-mo-tabs="frame" className="flex flex-wrap gap-1.5">
                  {MATERIAL_MODES.map(m => (
                    <Chip key={m.id}
                      active={materialMode === m.id}
                      onClick={() => setMaterialMode(m.id)}
                      tint="amber">
                      <span className="inline-block w-2 h-2 rounded-full mr-1.5 align-middle" style={{ background: m.tint }} />
                      {m.label}
                    </Chip>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-2 mb-1.5">Environment</p>
                <div data-mo-tabs="frame" className="flex flex-wrap gap-1.5">
                  {ENV_PRESETS.map(e => (
                    <Chip key={e.id} active={envPreset === e.id} onClick={() => setEnvPreset(e.id)} tint="violet">
                      {e.label}
                    </Chip>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-2 mb-1.5">Background</p>
                <div className="flex flex-wrap gap-1.5 items-center">
                  {BACKGROUND_PRESETS.map(b => (
                    <button key={b.id}
                      onClick={() => setBackground(b.value)}
                      title={b.label}
                      className={`w-7 h-7 rounded-md border transition-[border-color,box-shadow] ${
                        background === b.value
                          ? 'border-cyan-400 ring-2 ring-cyan-400/40'
                          : 'border-gray-700 hover:border-gray-500'
                      }`}
                      style={{ background: b.value }}
                    />
                  ))}
                  <label className="inline-flex items-center gap-1.5 ml-1">
                    <input
                      type="color"
                      value={background}
                      onChange={e => setBackground(e.target.value)}
                      className="w-7 h-7 rounded-md cursor-pointer border border-gray-700 bg-transparent"
                    />
                    <span className="text-[10px] text-ink-3 font-mono">{background}</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* ── Render controls + export ── */}
          {glbUrl && (
            <Section eyebrow="Studio" tint="fuchsia" collapsible defaultOpen={false}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-2">
                <Slider label="Auto-rotate speed" value={autoRotateSpeed} min={0.1} max={5} step={0.1}
                        accent="amber-400" onChange={setAutoRotateSpeed} disabled={!autoRotate} />
                <Slider label="Light intensity" value={lightIntensity} min={0.1} max={3} step={0.1}
                        accent="amber-400" onChange={setLightIntensity} />
                <Slider label="Polygon decimation" value={decimation} min={0.1} max={1} step={0.05}
                        accent="fuchsia-400" onChange={setDecimation}
                        suffix={` (${Math.round(decimation * 100)}%)`} />
                <div className="mt-3 flex flex-wrap gap-3 items-center">
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-ink-2">
                    <input type="checkbox" checked={showGrid} onChange={e => setShowGrid(e.target.checked)} />
                    Grid
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-ink-2">
                    <input type="checkbox" checked={showShadows} onChange={e => setShowShadows(e.target.checked)} />
                    Shadows
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-ink-2">
                    <input type="checkbox" checked={wireframeOverlay} onChange={e => setWireframeOverlay(e.target.checked)} />
                    Wire overlay
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-ink-2">
                    <input type="checkbox" checked={smoothShading} onChange={e => setSmoothShading(e.target.checked)} />
                    Smooth
                  </label>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-line/60">
                <div className="flex items-center justify-between mb-1.5 gap-3 flex-wrap">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-2">Export</p>
                  <label className="inline-flex items-center gap-1.5 text-[10px] text-ink-2 cursor-pointer">
                    <input type="checkbox"
                      checked={exportUntextured}
                      onChange={e => setExportUntextured(e.target.checked)} />
                    Untextured / clay
                  </label>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {EXPORT_FORMATS.map(f => (
                    <button key={f.id}
                      onClick={() => exportAs(f.id)}
                      title={f.hint}
                      className="max-sm:min-h-[44px] px-2.5 py-1.5 rounded-md text-[11px] font-semibold border border-emerald-400/30 bg-emerald-500/10 text-ink-1 hover:bg-emerald-500/20 transition-[background-color]">
                      Download .{f.label}
                    </button>
                  ))}
                  <button onClick={screenshot}
                    className="max-sm:min-h-[44px] px-2.5 py-1.5 rounded-md text-[11px] font-semibold border border-cyan-400/30 bg-cyan-500/10 text-ink-1 hover:bg-cyan-500/20 transition-[background-color]">
                    Screenshot PNG
                  </button>
                </div>
                <p className="text-[10px] text-ink-3 mt-1.5">
                  {exportUntextured
                    ? 'Strips textures + bakes a flat white-clay material — useful for 3D printing or repainting elsewhere.'
                    : 'Keeps every texture / material the engine baked in. Toggle on for a raw geometry-only export.'}
                </p>
              </div>
            </Section>
          )}
        </div>

        {/* ── RIGHT: prompt + advanced + history ─────────────────── */}
        {!fullscreen && (
          <div className="lg:col-span-2 space-y-3">

            {/* Prompt */}
            <div className="luxe-card p-4">
              <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                <p className="luxe-eyebrow text-accent">Real mesh on the 5090</p>
                <button type="button"
                  onClick={() => setHelperOpen(true)}
                  disabled={isWorking}
                  title="Open the Groq-powered prompt helper (knows the 3D-mesh writing style)"
                  className="max-sm:min-h-[44px] inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded border border-amber-400/40 bg-amber-500/10 text-accent hover:bg-amber-500/20 disabled:opacity-50">
                  <BulbOutlined /> Help me write
                </button>
              </div>
              <textarea
                id="mesh-prompt"
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                onKeyDown={onKey}
                placeholder='e.g. "a low-poly fox"'
                rows={3}
                className="luxe-textarea text-sm"
                disabled={isWorking}
              />

              {/* Model picker — five engines, fastest to most-detailed.
                  TRELLIS / TRELLIS v2 / Hunyuan3D additionally expose the
                  Mesh & Texture Quality section below. */}
              <div className="mt-3">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-ink-2 mb-1.5 block">
                  Engine
                </label>
                <div data-mo-tabs="frame" className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {MODELS.map(m => {
                    const active = model === m.id
                    return (
                      <button key={m.id} type="button" aria-pressed={active}
                        onClick={() => setModel(m.id)}
                        disabled={isWorking}
                        className={`text-left p-2.5 rounded-lg border transition-colors ${
                          active
                            ? 'border-amber-400/60 bg-amber-500/12'
                            : 'border-line bg-surface-1/40 hover:border-gray-700'
                        }`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-ink-1">{m.name}</span>
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-accent shrink-0">
                            {m.tag}
                          </span>
                        </div>
                        <div className="text-[11.5px] text-ink-1 mt-1 leading-snug">
                          {m.blurb}
                        </div>
                        <div className="text-[10px] font-mono text-ink-3 mt-1">{m.eta}</div>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Reference image — optional input for image-conditioned 3D
                  on TRELLIS / TRELLIS v2 / Hunyuan3D. Paste a URL or upload
                  a local file; the file roundtrips through the existing
                  upload-image endpoint that AIVideo uses, so any image
                  the worker can fetch is fair game. Leave blank for pure
                  text-to-3D. */}
              {MODELS.find(m => m.id === model)?.quality && (
                <div className="mt-4 pt-3 border-t border-line/60">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-accent mb-1.5">
                    Reference image · optional
                  </p>
                  <p className="text-[10px] text-ink-3 mb-2">
                    Pure text-to-3D if left blank. Add an image to do image-to-3D — the engine uses it as the structural conditioning signal.
                  </p>
                  <div className="flex gap-1.5 items-start">
                    <input
                      type="text"
                      value={referenceImageUrl}
                      onChange={e => setReferenceImageUrl(e.target.value)}
                      placeholder="https://… (paste an image URL)"
                      disabled={isWorking}
                      className="luxe-input text-xs flex-1 font-mono"
                    />
                    <label className={`px-3 py-2 rounded-md text-[11px] font-semibold border border-amber-400/40 bg-amber-500/10 text-accent hover:bg-amber-500/20 cursor-pointer whitespace-nowrap ${
                      isWorking || imageUploading ? 'opacity-50 cursor-not-allowed' : ''
                    }`}>
                      {imageUploading ? 'Uploading…' : 'Upload'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleReferenceImageFile}
                        disabled={isWorking || imageUploading}
                        className="hidden"
                      />
                    </label>
                    {referenceImageUrl && (
                      <button type="button"
                        onClick={() => setReferenceImageUrl('')}
                        disabled={isWorking}
                        className="max-sm:min-h-[44px] px-2 py-2 rounded-md text-[11px] text-ink-2 hover:text-rose-brand border border-transparent">
                        Clear
                      </button>
                    )}
                  </div>
                  {referenceImageUrl && (
                    <div className="mt-2 rounded-md overflow-hidden border border-line bg-surface-1/40 inline-block max-w-[160px]">
                      <Result on={referenceImageUrl} how="focus"><img
                        src={referenceImageUrl}
                        alt="Reference"
                        className="w-full h-auto block"
                        onError={(e) => { e.currentTarget.style.display = 'none' }}
                      /></Result>
                    </div>
                  )}
                </div>
              )}

              {/* Mesh & Texture Quality — only meaningful for TRELLIS /
                  TRELLIS v2 / Hunyuan3D. Each slider maps to engine-
                  specific params on the worker (see HOW_IT_WORKS §36):
                    meshQuality   → TRELLIS ss_steps / Hunyuan3D octree_resolution
                    texQuality    → TRELLIS slat_steps / Hunyuan3D texture_steps
                    texResolution → texture map output size (512/1024/2048)
                    polygonTarget → decimation target (TRELLIS mesh_simplify,
                                    Hunyuan3D target_face_num)
                  Sliders default to 50 / 1024 / 80k — sensible "looks great
                  without melting the GPU for 10 minutes" presets. */}
              {MODELS.find(m => m.id === model)?.quality && (
                <div className="mt-4 pt-3 border-t border-line/60 space-y-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                    Mesh & texture quality
                  </p>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-ink-2">
                        Mesh quality
                      </label>
                      <span className="text-xs font-mono text-accent">{meshQuality}</span>
                    </div>
                    <input type="range" min={0} max={100} step={1}
                      value={meshQuality}
                      disabled={isWorking}
                      onChange={e => setMeshQuality(parseInt(e.target.value, 10))}
                      className="w-full accent-amber-400" />
                    <p className="text-[10px] text-ink-3 mt-0.5">
                      Sparse-structure flow steps · octree resolution. Higher = more geometric detail (slower).
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-ink-2">
                        Texture quality
                      </label>
                      <span className="text-xs font-mono text-accent">{textureQuality}</span>
                    </div>
                    <input type="range" min={0} max={100} step={1}
                      value={textureQuality}
                      disabled={isWorking}
                      onChange={e => setTextureQuality(parseInt(e.target.value, 10))}
                      className="w-full accent-amber-400" />
                    <p className="text-[10px] text-ink-3 mt-0.5">
                      Structured-latent flow steps · texture DiT steps. Higher = crisper materials + fewer seams.
                    </p>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-ink-2 mb-1.5 block">
                      Texture map resolution
                    </label>
                    <div data-mo-tabs="frame" className="grid grid-cols-3 gap-1.5">
                      {TEXTURE_RES_OPTIONS.map(res => (
                        <button key={res} type="button" aria-pressed={textureResolution === res}
                          onClick={() => setTextureResolution(res)}
                          disabled={isWorking}
                          className={`text-center p-1.5 rounded-md border text-[11px] font-semibold font-mono transition-colors ${
                            textureResolution === res
                              ? 'border-amber-400/60 bg-amber-500/12 text-accent'
                              : 'border-line bg-surface-1/40 text-ink-2 hover:text-ink-1 hover:border-gray-700'
                          }`}>
                          {res}px
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-ink-2 mb-1.5 block">
                      Polygon target
                    </label>
                    <div data-mo-tabs="frame" className="grid grid-cols-4 gap-1.5">
                      {POLYGON_PRESETS.map(p => (
                        <button key={p.value} type="button" aria-pressed={polygonTarget === p.value}
                          onClick={() => setPolygonTarget(p.value)}
                          disabled={isWorking}
                          className={`text-center p-1.5 rounded-md border text-[10.5px] font-semibold transition-colors ${
                            polygonTarget === p.value
                              ? 'border-amber-400/60 bg-amber-500/12 text-accent'
                              : 'border-line bg-surface-1/40 text-ink-2 hover:text-ink-1 hover:border-gray-700'
                          }`}>
                          {p.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-[10px] text-ink-3 mt-1">
                      Higher = more triangles in the exported mesh. Studio quality wants 80k+.
                    </p>
                  </div>
                </div>
              )}

              {/* Quality preset chips (Shap-E only — TripoSR ignores steps) */}
              {model === 'shap-e' && (
                <div className="mt-3">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-ink-2 mb-1.5 block">
                    Quality preset
                  </label>
                  <div data-mo-tabs="frame" className="grid grid-cols-4 gap-1.5">
                    {QUALITY_PRESETS.map(q => (
                      <button key={q.id} aria-pressed={activeQuality === q.id}
                        onClick={() => applyQualityPreset(q.id)}
                        disabled={isWorking}
                        className={`text-center p-1.5 rounded-md border text-[10.5px] font-semibold transition-[background-color,border-color,color,box-shadow] ${
                          activeQuality === q.id
                            ? 'border-amber-400/60 bg-amber-500/10 text-accent ring-1 ring-amber-400/40'
                            : 'border-line bg-surface-1/40 text-ink-2 hover:text-ink-1 hover:border-gray-700'
                        }`}
                        title={q.hint}>
                        <div>{q.label}</div>
                        <div className="text-[9px] font-mono text-ink-3 mt-0.5">{q.steps}</div>
                      </button>
                    ))}
                  </div>
                  <Slider label="Steps · raw" value={steps} min={16} max={64} step={1}
                          accent="amber-400" onChange={setSteps} disabled={isWorking} />
                </div>
              )}

              <div className="flex items-center justify-between mt-3 gap-2">
                <span className="text-[11px] text-ink-2">
                  Enter to generate · Shift+Enter for newline
                </span>
                <button
                  onClick={generate}
                  disabled={isWorking || !prompt.trim()}
                  className={`luxe-btn luxe-btn-primary ${isWorking ? 'opacity-60 cursor-wait' : ''}`}>
                  {isWorking ? 'Generating…' : 'Generate'}
                </button>
              </div>
            </div>

            {/* Advanced */}
            <Section eyebrow="Advanced" tint="violet" collapsible defaultOpen={false}>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-ink-2 mb-1.5 block">
                  Negative prompt
                </label>
                <textarea
                  value={negativePrompt}
                  onChange={e => setNegativePrompt(e.target.value)}
                  placeholder='e.g. "blurry, low-poly, broken topology"'
                  rows={2}
                  className="luxe-textarea text-xs"
                  disabled={isWorking}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 mt-3">
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-ink-2 mb-1.5 block">
                    Seed
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      value={seed}
                      onChange={e => setSeed(parseInt(e.target.value, 10) || 0)}
                      disabled={isWorking}
                      className="luxe-input text-xs flex-1 font-mono"
                    />
                    <button
                      onClick={() => setSeed(randomSeed())}
                      disabled={isWorking}
                      title="Random seed"
                      className="max-sm:min-h-[44px] px-2 py-1.5 rounded-md text-[11px] border border-line bg-surface-1/40 text-ink-2 hover:text-ink-1 hover:border-gray-700">
                      🎲
                    </button>
                  </div>
                </div>
                <Slider
                  label="Guidance (CFG)"
                  value={guidance}
                  min={1} max={30} step={0.5}
                  accent="violet-400"
                  onChange={setGuidance}
                  disabled={isWorking}
                />
              </div>

              <p className="text-[10px] text-ink-3 mt-3">
                Seed + guidance + negative prompt are forwarded to the worker. Honoured on Shap-E; ignored elsewhere until wired.
              </p>
            </Section>

            {/* Live logs */}
            {jobId && (
              <JobLogsAgentPlan
                lane="mesh" jobId={jobId} status={status}
                progressMessage={progressMessage} error={error}
              />
            )}

            {/* Sample prompts when idle */}
            {!isWorking && !glbUrl && (
              <Section eyebrow="Try one" tint="cyan">
                <div className="flex flex-wrap gap-1.5">
                  {SAMPLE_PROMPTS.map(s => (
                    <button key={s}
                      onClick={(e) => { setPrompt(s); send(e.currentTarget, document.getElementById('mesh-prompt'), { nudge: false }) }}
                      className="luxe-btn luxe-btn-ghost text-[11px] px-2.5 py-1.5">
                      {s}
                    </button>
                  ))}
                </div>
              </Section>
            )}

            {/* History */}
            {history.length > 0 && (
              <Section eyebrow={`Recent meshes (${history.length})`} tint="fuchsia">
                <Arrive how="row" watch={history.map((h) => h.jobId).join()}>
                <ul className="space-y-1.5">
                  {history.map((h) => (
                    <li key={h.jobId}>
                      <button
                        onClick={() => restoreFromHistory(h)}
                        title={h.prompt}
                        disabled={isWorking}
                        className="max-sm:min-h-[44px] w-full text-left text-xs text-ink-2 hover:text-ink-1 truncate px-2 py-1.5 rounded-md hover:bg-ink-1/[0.04] transition-colors disabled:opacity-50">
                        <span className="text-accent mr-1.5">●</span>
                        {h.prompt}
                        {h.model === 'tripo' && (
                          <span className="ml-1.5 text-[9px] text-ink-2">tripo</span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
                </Arrive>
              </Section>
            )}
          </div>
        )}
      </div>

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
