import { useState, useEffect, useRef, lazy, Suspense } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Input, Button, Select, Switch, Tabs, Modal, Upload, Alert } from 'antd'

import { notice } from '../lib/notice'
import { pollBeside, sseSupported, watchJob, watchJobEvents } from '../lib/jobWatcher'
// Cinema lives inside this page as a tab. Lazy-loaded so the Cinema
// bundle only ships when the user actually opens the tab.
const Cinema = lazy(() => import('./Cinema'))
import {
  VideoCameraOutlined, ThunderboltOutlined, CopyOutlined, CheckOutlined,
  DownloadOutlined, ReloadOutlined, LinkOutlined, InfoCircleOutlined, AppstoreOutlined,
  PlayCircleOutlined, LeftOutlined, RightOutlined, ExpandAltOutlined, PauseOutlined,
  CaretRightOutlined, BulbOutlined, CustomerServiceOutlined, BookOutlined, ToolOutlined,
  FullscreenOutlined, GlobalOutlined, LockOutlined, PictureOutlined,
} from '@ant-design/icons'
import {
  generateVideo, getJobStatus, getTodayVideo, getVideoProviders, listVideos, deleteVideo, videoBulkAction,
  uploadSourceImage, listJobs, listEnhancedImages,
} from '../api/ai'
import { getVaultToken } from '../components/VaultGate'
import { UploadOutlined } from '@ant-design/icons'
import { DeleteOutlined } from '@ant-design/icons'
import PromptHelper from '../components/PromptHelper'
import useQueryState from '../hooks/useQueryState'
import JobLogsAgentPlan from '../components/JobLogsAgentPlan'
import VideoCombiner from '../components/aiVideo/VideoCombiner'
import { ThinkingOrb } from 'thinking-orbs'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import EmptyState from '../components/redesign/studio/EmptyState'
import saveVideo from '../components/aiVideo/saveVideo'
import { TOUCH } from '../components/aiVideo/touch'

const BE_URL = import.meta.env.VITE_BE_URL || 'http://localhost:4001'

// localStorage key for an in-flight job id. We persist this on /generate so
// that a page refresh can resume the live spinner + log feed instead of
// orphaning the user mid-render. Cleared on completion, failure, or manual
// cancel.
const INFLIGHT_JOB_KEY = 'sid-aivideo-inflight-job'

const PROVIDERS = [
  {
    id: 'zsky',
    label: 'ZSky AI',
    desc: 'Hosted • ~60-90s',
    badge: 'Default',
    accent: 'from-sky-500 to-accent-cyan',
    border: 'border-sky-500/60',
    glow: 'shadow-sky-500/20',
  },
  {
    id: 'worker',
    label: 'GPU Worker',
    desc: 'ComfyUI on Lightning • offline for now',
    badge: 'Off',
    accent: 'from-accent-emerald to-accent-cyan',
    border: 'border-accent-emerald/60',
    glow: 'shadow-accent-emerald/20',
    disabled: true,
  },
  {
    id: 'optimized',
    label: 'Studio Turbo',
    desc: 'Speed-tuned RTX 5090 • LTX distilled / Wan 2.2 / cache acceleration',
    badge: 'Fast',
    accent: 'from-accent-cyan via-accent-fuchsia to-accent-fuchsia',
    border: 'border-accent-cyan/60',
    glow: 'shadow-accent-cyan/30',
    luxe: true,
  },
  {
    id: 'local',
    label: 'Studio Max',
    desc: 'My RTX 5090, full power • text + image-to-video • ~30-60s',
    badge: 'Luxury',
    accent: 'from-accent via-accent-rose to-accent-fuchsia',
    border: 'border-accent/60',
    glow: 'shadow-accent/30',
    luxe: true,
  },
]

// Model options per provider. Each option gets a 2-line render: name + tagline.
const modelOpt = (value, name, tagline, disabled = false) => ({
  value,
  disabled,
  search: `${name} ${tagline}`,
  label: (
    <div className="leading-tight py-0.5">
      <div className="text-sm">{name}</div>
      <div className="text-[10px] text-ink-3">{tagline}</div>
    </div>
  ),
})

// Per-provider capability map — drives which form fields show.
// imageUrl: provider can animate a still photo (image-to-video)
// audio:    provider can attach generated audio
// style:    provider exposes an explicit style preset (drawing/cinematic/etc.)
// caption:  provider can auto-write a Reel caption (uses Groq, available everywhere)
const CAPABILITIES = {
  zsky:      { imageUrl: true,  audio: true,  style: true,  caption: true },
  worker:    { imageUrl: false, audio: false, style: false, caption: true },
  local:     { imageUrl: true,  audio: false, style: false, caption: true },
  optimized: { imageUrl: true,  audio: false, style: false, caption: true },
}

// Per-model overrides for the local provider — finer control than the
// provider-level CAPABILITIES because individual models have very different
// requirements (SVD has no prompt, Wan I2V needs an image, etc.).
//   t2v:           supports text-only generation
//   i2v:           supports image conditioning
//   imageRequired: image is mandatory (model is image-only)
//   prompt:        accepts a text prompt at all
const MODEL_CAPS = {
  'ltx-distilled': { t2v: true, i2v: true, imageRequired: false, prompt: true },
  'ltx-video':   { t2v: true,  i2v: true,  imageRequired: false, prompt: true  },
  'wan-2.1':     { t2v: true,  i2v: false, imageRequired: false, prompt: true  },
  'wan-2.1-i2v': { t2v: false, i2v: true,  imageRequired: true,  prompt: true  },
  'wan-2.2':     { t2v: true,  i2v: true,  imageRequired: false, prompt: true  },
  'svd':         { t2v: false, i2v: true,  imageRequired: true,  prompt: false },
  'hunyuan':     { t2v: true,  i2v: true,  imageRequired: false, prompt: true  },
  'mochi':       { t2v: true,  i2v: false, imageRequired: false, prompt: true  },
}

// Speed modes for the '5090 Optimized' provider — each picks a model + sane defaults.
const OPTIMIZED_MODES = [
  {
    id: 'preview',
    label: 'Fast Preview',
    desc: 'LTX distilled • 8 steps • ~10-25 sec',
    target: '~15s',
    accent: 'from-accent-cyan to-accent-cyan',
  },
  {
    id: 'balanced',
    label: 'Balanced',
    desc: 'Wan 2.2 5B • 14 steps • ~30-90 sec',
    target: '~60s',
    accent: 'from-accent-fuchsia to-accent-fuchsia',
  },
  {
    id: 'quality',
    label: 'Quality',
    desc: 'HunyuanVideo • 16 steps • slow but premium output',
    target: '~30min',
    accent: 'from-accent via-accent-rose to-accent-fuchsia',
  },
]

// Recommended step counts per model. Auto-applied when the user picks a model;
// the user can still override via the Steps dropdown.
const MODEL_DEFAULT_STEPS = {
  'ltx-video':   30,   // template default
  'wan-2.1':     30,
  'wan-2.1-i2v': 30,
  'wan-2.2':     20,   // Wan 2.2 official template uses 20
  'svd':         25,
  'hunyuan':     20,   // Hunyuan template default; higher hurts a lot
  'mochi':       30,
}

const MODELS_BY_PROVIDER = {
  zsky: [
    modelOpt('cinematic', 'Cinematic', 'film grade, soft motion'),
    modelOpt('realistic', 'Realistic', 'natural lighting, photo-real'),
    modelOpt('anime',     'Anime',     'illustrated, stylized'),
    modelOpt('cartoon',   'Cartoon',   'flat shading, vibrant'),
  ],
  worker: [
    modelOpt('ltx-video', 'LTX-Video 2B', 'balanced quality + speed'),
  ],
  local: [
    modelOpt('ltx-video',   'LTX-Video 2B',     'fast all-rounder • text + image-to-video'),
    modelOpt('wan-2.1',     'Wan 2.1 1.3B',     'cinematic motion, T2V only'),
    modelOpt('wan-2.1-i2v', 'Wan 2.1 I2V 14B',  'top quality I2V • 14B model'),
    modelOpt('hunyuan',     'HunyuanVideo',     'Tencent • highest fidelity T2V + I2V'),
    modelOpt('wan-2.2',     'Wan 2.2 5B',       'newest gen TI2V • text + image'),
    modelOpt('mochi',       'Mochi 1',          'Apache-2 license • distinctive style'),
    modelOpt('svd',         'SVD-XT 1.1',       'image-only animation, no prompt'),
  ],
}

const LOCAL_MODELS = MODELS_BY_PROVIDER.local.map(m => m.value)

const PROMPT_PRESETS = [
  'a cat dancing',
  'a panda eating bamboo',
  'ocean waves at sunset',
  'snow falling in a forest',
  'a hot air balloon over mountains',
  'cherry blossoms in the wind',
  'a butterfly landing on a flower',
  'northern lights over a frozen lake',
  'desert dunes at golden hour',
  'a sailboat on calm water',
  'rain falling on a window',
  'autumn leaves swirling in the wind',
]

const STATUS_COPY = {
  zsky_running: { label: 'Generating', hint: 'ZSky is rendering on hosted GPUs. ~60-90s.', tone: 'fuchsia' },
  local_queued: { label: 'Queued',     hint: 'Waiting for the 5090 to wake up and pick up.', tone: 'amber' },
  queued:       { label: 'Queued',     hint: 'Waiting for the GPU worker to pick up.',     tone: 'cyan' },
  processing:   { label: 'Generating', hint: 'On a GPU now.',                              tone: 'fuchsia' },
  completed:    { label: 'Done',       hint: '',                                           tone: 'emerald' },
  failed:       { label: 'Failed',     hint: '',                                           tone: 'rose' },
}

const resolveVideoUrl = (url) => (url?.startsWith('http') ? url : `${BE_URL}${url}`)

// Build a Cloudinary thumbnail (single JPG frame) URL from a stored video URL.
// Works only for Cloudinary-hosted assets; returns null otherwise.
const thumbFromVideo = (videoUrl, opts = {}) => {
  if (!videoUrl || !/cloudinary\.com\/.+\/video\/upload\//.test(videoUrl)) return null
  const w = opts.width || 400
  const so = opts.startOffset != null ? opts.startOffset : 1
  const transform = `so_${so},w_${w},c_fill,q_auto,f_jpg`
  return videoUrl
    .replace('/video/upload/', `/video/upload/${transform}/`)
    .replace(/\.(mp4|webm|mov)$/i, '.jpg')
}

const Tag = ({ children, tone = 'gray' }) => {
  const tones = {
    gray: 'bg-[color:var(--luxe-surface-hi)] text-ink-2 border-line-strong',
    sky: 'bg-sky-900/40 text-[color-mix(in_srgb,theme(colors.sky.400)_55%,rgb(var(--ink-1-c)))] border-sky-700/60',
    emerald: 'bg-accent-emerald/40 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] border-accent-emerald/60',
  }
  return (
    <span className={`px-2 py-0.5 text-[10px] uppercase tracking-wider rounded-md border ${tones[tone] || tones.gray}`}>
      {children}
    </span>
  )
}

const VideoCard = ({ video, label = 'Latest', tone = 'cyan', compact = false }) => {
  const tones = {
    cyan: 'bg-accent-cyan',
    pink: 'bg-accent',
  }
  if (!video?.videoUrl) return null
  return (
    <div className="rounded-lg overflow-hidden border border-line bg-surface-1/60">
      <div className="relative bg-bg">
        <video src={resolveVideoUrl(video.videoUrl)} controls playsInline loop muted={compact}
          className={`w-full ${compact ? 'aspect-[9/16] object-cover' : 'max-h-[70vh] object-contain'}`} />
        <div className={`absolute top-2 left-2 px-2.5 py-1 rounded-lg text-[10px] font-semibold uppercase tracking-wider ${tones[tone]} text-accent-ink`}>
          {label}
        </div>
      </div>
      <div className="p-3 space-y-2">
        <p className={`text-ink-2 ${compact ? 'text-xs line-clamp-2' : 'text-sm'} leading-relaxed`}>{video.prompt}</p>
        {!compact && video.caption && (
          <p className="text-ink-3 text-xs italic border-l-2 border-line-strong pl-3 whitespace-pre-line">{video.caption}</p>
        )}
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          <Tag tone={video.provider === 'zsky' ? 'sky' : 'emerald'}>{video.provider}</Tag>
          {video.aspectRatio && <Tag>{video.aspectRatio}</Tag>}
          {video.duration && <Tag>{video.duration}s</Tag>}
        </div>
      </div>
    </div>
  )
}

// Tick every second so countdown / elapsed display updates smoothly
const useTick = (active) => {
  const [, set] = useState(0)
  useEffect(() => {
    if (!active) return undefined
    const id = setInterval(() => set(n => n + 1), 1000)
    return () => clearInterval(id)
  }, [active])
}

const fmtSec = (s) => {
  if (!Number.isFinite(s) || s < 0) s = 0
  const m = Math.floor(s / 60)
  const r = Math.floor(s % 60)
  return m > 0 ? `${m}m ${r}s` : `${r}s`
}

// Pretty timestamp for the modal: hh:mm:ss with millis
const fmtTs = (ts) => {
  if (!ts) return ''
  const d = new Date(ts)
  const pad = (n, w = 2) => String(n).padStart(w, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`
}

// Tone-from-text — same rules used in the inline feed and the modal so the
// expanded view shows the exact same colour coding the user saw in-card.
const logTone = (text) => {
  if (text.startsWith('✗')) return 'text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]'
  if (text.startsWith('🎬')) return 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'
  if (text.startsWith('✓')) return 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'
  if (text.startsWith('⚡')) return 'text-accent'
  if (text.startsWith('⏱')) return 'text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]'
  if (text.startsWith('→') || text.startsWith('↑')) return 'text-accent'
  if (text.startsWith('sampler')) return 'text-[color-mix(in_srgb,theme(colors.sky.400)_55%,rgb(var(--ink-1-c)))]'
  return 'text-ink-2'
}

const Skeleton = ({ jobId, status, job, paused = false, onTogglePause }) => {
  const [logsOpen, setLogsOpen] = useState(false)
  // Toggle between the classic flat log list and the AgentPlan tree view.
  // Default is 'plan' — same tree the deepfake / mesh / voice clones use,
  // which scans cleanly and never cuts off content like the flat view did.
  const [logsView, setLogsView] = useState('plan')
  // Auto-scroll the modal log list to the latest line whenever new entries arrive
  const modalScrollRef = useRef(null)
  useEffect(() => {
    if (logsOpen && modalScrollRef.current) {
      modalScrollRef.current.scrollTop = modalScrollRef.current.scrollHeight
    }
  }, [logsOpen, job?.logs?.length])

  const allLogs = Array.isArray(job?.logs) ? job.logs : []
  const copy = STATUS_COPY[status] || STATUS_COPY.queued
  const ringColor = {
    cyan: 'border-accent-cyan/40 border-t-accent-cyan',
    fuchsia: 'border-accent/40 border-t-accent',
    amber: 'border-accent/40 border-t-accent',
  }[copy.tone] || 'border-accent-cyan/40 border-t-accent-cyan'
  // queued/local_queued sit behind the render worker → weaving (merging
  // sources / long job). Anything actually running maps to shaping
  // (transforming pixels).
  const orbState = (status === 'queued' || status === 'local_queued')
    ? 'weaving'
    : 'shaping'

  // Tick once per second so the live ETA / elapsed values refresh
  useTick(true)

  // Progress math — startedAt + estimatedSeconds come from BE/worker
  const startedAt = job?.startedAt ? new Date(job.startedAt).getTime() : null
  const estTotal = Number(job?.estimatedSeconds) || null
  const elapsed = startedAt ? Math.max(0, (Date.now() - startedAt) / 1000) : 0
  const remaining = estTotal ? Math.max(0, estTotal - elapsed) : null
  const pct = (estTotal && elapsed > 0)
    ? Math.min(99, Math.round((elapsed / estTotal) * 100))
    : null

  const barColor = {
    cyan: 'bg-accent-cyan',
    fuchsia: 'bg-accent',
    amber: 'bg-accent',
  }[copy.tone] || 'bg-accent-cyan'

  return (
    <div className="rounded-lg border border-line bg-surface-1/40 overflow-hidden">
      <div className="aspect-[9/16] sm:aspect-video bg-surface-2/60 flex items-center justify-center relative overflow-hidden">
        <div className="relative text-center space-y-3 px-6 max-w-sm w-full">
          <div className="flex items-center justify-center">
            <ThinkingOrb state={orbState} size={64} theme="auto" aria-label={`${copy.label} — ${orbState}`} />
          </div>
          <p className="text-ink-2 text-sm font-semibold">{copy.label}…</p>

          {job?.progressMessage ? (
            <p className="text-ink-2 text-xs leading-relaxed">{job.progressMessage}</p>
          ) : (
            <p className="text-ink-3 text-xs">{copy.hint}</p>
          )}

          {pct != null && (
            <>
              <div className="w-full h-1.5 rounded-full bg-[color:var(--luxe-surface-hi)] overflow-hidden">
                <div className={`h-full ${barColor} transition-[width,background-color] duration-1000 ease-linear`}
                  style={{ width: `${pct}%` }} />
              </div>
              <div className="flex justify-between text-[10px] text-ink-3 font-mono">
                <span>elapsed {fmtSec(elapsed)}</span>
                <span className="text-ink-2">{pct}%</span>
                <span>~{fmtSec(remaining)} left</span>
              </div>
            </>
          )}

          {pct == null && estTotal && (
            <p className="text-[10px] text-ink-3">
              ETA ~{fmtSec(estTotal)} once it picks up
            </p>
          )}

          {jobId && <p className="text-ink-3 text-[10px] font-mono break-all pt-1">{jobId}</p>}

          {/* Live log feed — fills the otherwise-empty bottom of the spinner card
              with a tall, scrollable, terminal-style activity stream. Click anywhere
              in the panel (or the Expand button) to open a full-height modal that
              shows the entire log history with timestamps. Pause/Resume halts the
              polling but the elapsed timer keeps running. */}
          {(allLogs.length > 0) || onTogglePause ? (
            <div className="mt-4 w-full">
              {onTogglePause && (
                <div className="flex items-center justify-between mb-2 px-1">
                  <span className={`flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider ${paused ? 'text-accent' : 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${paused ? 'bg-accent' : 'bg-accent-emerald motion-safe:animate-pulse'}`} />
                    {paused ? 'paused' : 'live'} · {allLogs.length} {allLogs.length === 1 ? 'event' : 'events'}
                  </span>
                  <div className="flex items-center gap-1">
                    {/* Logs view toggle — flips between the flat tail and the AgentPlan tree. */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setLogsView(v => v === 'flat' ? 'plan' : 'flat')
                      }}
                      className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-lg border border-accent/40 hover:border-accent bg-accent/10 hover:bg-accent/20 text-accent hover:text-accent transition-colors"
                      title={logsView === 'flat' ? 'Switch to Plan view' : 'Switch to Logs view'}
                    >
                      {logsView === 'flat' ? 'Plan' : 'Logs'}
                    </button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); onTogglePause() }}
                      className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-lg border border-line-strong hover:border-accent/40 text-ink-2 hover:text-ink-1 transition-colors">
                      {paused ? <><CaretRightOutlined className="text-[9px]" /> Resume</>
                              : <><PauseOutlined className="text-[9px]" /> Pause</>}
                    </button>
                    {allLogs.length > 0 && logsView === 'flat' && (
                      <button type="button" onClick={(e) => { e.stopPropagation(); setLogsOpen(true) }}
                        className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-lg border border-accent-cyan/40 hover:border-accent-cyan bg-accent-cyan/10 hover:bg-accent-cyan/20 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] hover:text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] transition-colors">
                        <ExpandAltOutlined className="text-[9px]" /> Expand
                      </button>
                    )}
                  </div>
                </div>
              )}
              {/* Plan view — synthesised AgentPlan tree powered by /api/job-logs. */}
              {logsView === 'plan' && jobId && (
                <div onClick={(e) => e.stopPropagation()}>
                  <JobLogsAgentPlan
                    lane="video"
                    jobId={jobId}
                    status={status}
                    progressMessage={job?.progressMessage}
                    error={job?.error}
                  />
                </div>
              )}
              {logsView === 'flat' && allLogs.length > 0 && (
                <button type="button" onClick={() => setLogsOpen(true)}
                  className="block w-full text-left rounded-lg bg-bg/60 border border-line hover:border-accent-cyan/40 transition-colors overflow-hidden group">
                  {/* Bumped max-h so 22 lines breathe. Old 72/80 (288/320px)
                      cut off mid-message on long ComfyUI status lines. */}
                  <div className="max-h-[28rem] sm:max-h-[34rem] overflow-y-auto p-3">
                    <ul className="space-y-1">
                      {allLogs.slice(-40).map((entry, i) => (
                        <li key={`${entry?.ts || i}-${i}`}
                            className={`text-[11px] font-mono leading-relaxed break-all ${logTone(entry?.msg || '')}`}>
                          {entry?.msg || ''}
                        </li>
                      ))}
                    </ul>
                    {allLogs.length > 40 && (
                      <p className="text-[10px] text-ink-3 mt-2 text-center group-hover:text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] transition-colors">
                        + {allLogs.length - 40} earlier events — click to view all
                      </p>
                    )}
                  </div>
                </button>
              )}
            </div>
          ) : null}

          {/* Full-history modal — opens when the user clicks the log panel or
              the Expand button. Auto-scrolls to the newest line when more
              events arrive while it's open. */}
          <Modal open={logsOpen} onCancel={() => setLogsOpen(false)} footer={null}
            width={760}
            styles={{
              content: { padding: 0, borderRadius: 16, overflow: 'hidden' },
              body: { padding: 0 },
              header: { display: 'none' },
              mask: { backdropFilter: 'blur(6px)' },
            }}
            closeIcon={null}
            centered>
            <div className="flex items-center justify-between px-5 py-3 border-b border-line bg-accent-cyan/8">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${paused ? 'bg-accent' : 'bg-accent-emerald motion-safe:animate-pulse'}`} />
                <h3 className="text-sm font-semibold text-ink-1 tracking-wide">
                  Worker activity · <span className="font-mono text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]">{jobId}</span>
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase tracking-wider text-ink-3">
                  {allLogs.length} {allLogs.length === 1 ? 'event' : 'events'}
                </span>
                {onTogglePause && (
                  <button type="button" onClick={onTogglePause}
                    className="flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-lg border border-line-strong hover:border-accent/40 text-ink-2 hover:text-ink-1 transition-colors">
                    {paused ? <><CaretRightOutlined className="text-[9px]" /> Resume</>
                            : <><PauseOutlined className="text-[9px]" /> Pause</>}
                  </button>
                )}
                <button type="button" onClick={() => setLogsOpen(false)}
                  className="text-ink-2 hover:text-ink-1 text-xs px-2 py-1 rounded inline-flex items-center"
                  aria-label="Close">
                  ×
                </button>
              </div>
            </div>
            <div ref={modalScrollRef} className="max-h-[65vh] overflow-y-auto p-5 bg-surface-overlay">
              {allLogs.length === 0 ? (
                <p className="text-ink-3 text-sm text-center py-12">Waiting for the worker to emit its first event…</p>
              ) : (
                <ul className="space-y-1.5">
                  {allLogs.map((entry, i) => (
                    <li key={`${entry?.ts || i}-${i}`} className="flex gap-3 items-start">
                      <span className="text-[10px] font-mono text-ink-3 shrink-0 pt-0.5 select-none">
                        {fmtTs(entry?.ts)}
                      </span>
                      <span className={`text-[12px] font-mono leading-relaxed break-all ${logTone(entry?.msg || '')}`}>
                        {entry?.msg || ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Modal>
        </div>
      </div>
    </div>
  )
}

// ─── Generate tab ─────────────────────────────────────────
const GenerateTab = ({ today, setToday, onJobCompleted }) => {
  const location = useLocation()
  const navigate = useNavigate()
  const [prompt, setPrompt] = useState('')
  // All the card-style selectors below mirror to the URL via useQueryState
  // so a refresh keeps the user on the same "5090 Optimized · Balanced ·
  // 9:16 · 720p" combo they picked, instead of snapping back to the
  // hardcoded defaults. Default values are omitted from the URL by the
  // hook so /ai/video stays clean when nothing's customised.
  const [provider, setProvider]         = useQueryState('provider',   'zsky',       { allowed: ['zsky', 'local', 'optimized'] })
  const [model, setModel]               = useQueryState('model',      'ltx-video',  { allowed: LOCAL_MODELS })
  const [duration, setDuration]         = useQueryState('duration',   5,            { parse: Number })
  const [resolution, setResolution]     = useQueryState('resolution', '720p',       { allowed: ['720p', '1080p'] })
  const [aspectRatio, setAspectRatio]   = useQueryState('aspect',     '9:16',       { allowed: ['9:16', '16:9', '1:1'] })
  const [style, setStyle]               = useQueryState('style',      'cinematic')
  const [audio, setAudio]               = useQueryState('audio',      true,         { parse: (s) => s === '1', serialize: (v) => v ? '1' : '0' })
  const [steps, setSteps]               = useQueryState('steps',      30,           { parse: Number })
  const [withCaption, setWithCaption]   = useQueryState('caption',    true,         { parse: (s) => s === '1', serialize: (v) => v ? '1' : '0' })
  const [imageUrl, setImageUrl]         = useState('')
  // sourceIsVault — true when the source image came from a Vault library
  // item (or arrived with ?vault=1). Propagated to the generate call so
  // the resulting video lands in Vault rather than the public library.
  // Auto-resets to false when the user clears the imageUrl.
  const [sourceIsVault, setSourceIsVault] = useState(false)
  const [optimizedMode, setOptimizedMode] = useQueryState('mode', 'balanced', { allowed: ['preview', 'balanced', 'quality'] })

  const [withMusic, setWithMusic] = useQueryState('music', false, { parse: (s) => s === '1', serialize: (v) => v ? '1' : '0' })
  const [musicPrompt, setMusicPrompt] = useState('')
  // Image Studio library picker modal — opens from the "🖼 From Library"
  // button next to the source-image Upload control.
  const [libraryOpen, setLibraryOpen] = useState(false)

  // Prompt helper modal — same Groq coach the other lanes use (Cinema, Audio).
  // State lives here so the user can close + reopen without losing context.
  const [helperOpen, setHelperOpen] = useState(false)
  const [coachIdea, setCoachIdea] = useState('')
  const [coachResult, setCoachResult] = useState(null)
  const [coachError, setCoachError] = useState('')

  const [loading, setLoading] = useState(false)
  const [job, setJob] = useState(null)
  const [video, setVideo] = useState(null)
  const [error, setError] = useState(null)
  const [workerOnline, setWorkerOnline] = useState(false)
  const [localOnline, setLocalOnline] = useState(false)
  const [copied, setCopied] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [logsPaused, setLogsPaused] = useState(false)
  const pollTimer = useRef(null)
  // Ref mirrors logsPaused so the setInterval closure reads fresh state
  // without needing to recreate the timer when the user toggles.
  const pausedRef = useRef(false)
  useEffect(() => { pausedRef.current = logsPaused }, [logsPaused])

  // Cinema → AI Video hand-off. When the user clicks "Render in AI Video" in
  // /cinema we redirect with ?prompt=...&provider=optimized&mode=balanced&music=1.
  // Apply those once on mount, then scrub the URL so a manual refresh doesn't
  // re-apply (otherwise the user's later tweaks to provider/prompt would be
  // silently overwritten on every reload).
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    if (!params.toString()) return
    const qPrompt   = params.get('prompt')
    const qProvider = params.get('provider')
    const qMode     = params.get('mode')
    const qMusic    = params.get('music')
    const qMusicPrompt = params.get('musicPrompt')
    // Hand-offs: Deepfake + Image Studio both navigate here with the
    // generated image's URL pre-filled. fromDeepfake / fromImage toast
    // confirms which lane sent us. vault=1 marks the source as Vault so
    // the resulting video lands in the private library.
    const qImage      = params.get('image')
    const fromDeepfake = params.get('fromDeepfake') === '1'
    const fromImage    = params.get('fromImage') === '1'
    const qVault       = params.get('vault') === '1'
    if (qPrompt) setPrompt(qPrompt)
    if (qProvider && ['zsky', 'local', 'optimized'].includes(qProvider)) setProvider(qProvider)
    if (qMode && ['preview', 'balanced', 'quality'].includes(qMode)) setOptimizedMode(qMode)
    if (qMusic === '1' || qMusic === 'true') setWithMusic(true)
    if (qMusicPrompt) setMusicPrompt(qMusicPrompt)
    if (qImage) setImageUrl(qImage)
    if (qVault) setSourceIsVault(true)
    if (fromDeepfake) {
      notice.info('Imported from Persona Studio — image pre-filled.')
    } else if (fromImage) {
      notice.info(qVault
        ? 'Imported from Image Studio (Vault) — output will save to Vault.'
        : 'Imported from Image Studio — image pre-filled.')
    } else if (qPrompt) {
      notice.success('Prompt loaded — review and hit Generate Video')
    }
    // Strip one-shot hand-off flags (fromDeepfake / fromImage) so a refresh
    // doesn't re-toast. Keep prompt / provider / mode / music / model in the
    // URL so the current configuration is visible + shareable.
    const stripped = new URLSearchParams(location.search)
    stripped.delete('fromDeepfake')
    stripped.delete('fromImage')
    stripped.delete('vault')
    navigate({ search: stripped.toString() ? `?${stripped.toString()}` : '' }, { replace: true })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Upload a local file → BE → Cloudinary → set imageUrl to the returned URL.
  // Cloudinary auto-converts HEIC, WEBP, BMP, etc. to JPG when delivered, so any
  // browser-readable image works with the worker downstream.
  const handleImageUpload = async (file) => {
    if (!file) return false
    if (file.size > 25 * 1024 * 1024) {
      notice.error('Image too large (max 25 MB)')
      return false
    }
    setUploadingImage(true)
    setError(null)
    const { data, error: err } = await uploadSourceImage(file)
    setUploadingImage(false)
    if (err) {
      notice.error(`Upload failed: ${err}`)
      return false
    }
    setImageUrl(data.url)
    notice.success('Image uploaded')
    return false   // false = don't let antd Upload also do its own POST
  }

  useEffect(() => {
    getVideoProviders().then(({ data }) => {
      if (!data) return
      setWorkerOnline(!!(data.workers?.worker?.online ?? data.workerOnline))
      setLocalOnline(!!data.workers?.local?.online)
    })

    // Resume an in-flight job after a page refresh. If the BE has it as
    // queued/processing → reattach the spinner + start polling. If it already
    // completed → show the finished video. If failed → surface the error.
    // If gone (404) → silently clear; the BE may have already evicted it.
    let inflight
    try { inflight = localStorage.getItem(INFLIGHT_JOB_KEY) } catch {}
    if (inflight) {
      getJobStatus(inflight).then(({ data, error: err }) => {
        if (err || !data) {
          try { localStorage.removeItem(INFLIGHT_JOB_KEY) } catch {}
          return
        }
        if (data.status === 'completed' && data.videoUrl) {
          try { localStorage.removeItem(INFLIGHT_JOB_KEY) } catch {}
          setVideo(data)
          if (!today) setToday(data)
        } else if (data.status === 'failed') {
          try { localStorage.removeItem(INFLIGHT_JOB_KEY) } catch {}
          setError(data.error || 'Generation failed')
        } else {
          // queued or processing — reattach
          setJob(data); setLoading(true); startPolling(inflight)
        }
      })
    }

    return () => { if (pollTimer.current) { pollTimer.current(); pollTimer.current = null } }
  }, [])

  // Picking a model also picks its recommended step count (still editable in
  // the Steps dropdown). Done on click, not in an effect, so a shared link
  // keeps the model and steps it carries.
  const pickModel = (v) => {
    setModel(v)
    if (MODEL_DEFAULT_STEPS[v]) setSteps(MODEL_DEFAULT_STEPS[v])
  }

  const startPolling = (jobId) => {
    if (pollTimer.current) { pollTimer.current(); pollTimer.current = null }
    // SSE-first watcher (1.5s poll fallback). User-controlled pause mirrors
    // the old pausedRef semantics: while paused, fetchStatus returns a
    // sentinel that onUpdate/isTerminal ignore, so no state updates land —
    // the elapsed timer keeps ticking via its own clock.
    const PAUSED = { paused: true }
    pollTimer.current = watchJob(jobId, {
      fetchStatus: async () => {
        if (pausedRef.current) return PAUSED
        const { data, error: err } = await getJobStatus(jobId)
        if (err) throw new Error(err)
        return data
      },
      pollMs: 1500,
      maxMs: 30 * 60 * 1000,
      timeoutMessage: 'Timed out waiting for the job',
      isTerminal: (d) => !!d && d !== PAUSED && ['completed', 'failed'].includes(d.status),
      onUpdate: (d) => {
        if (!d || d === PAUSED) return
        setJob(d)
        if (d.status === 'completed') {
          pollTimer.current = null
          try { localStorage.removeItem(INFLIGHT_JOB_KEY) } catch {}
          setVideo(d); setLoading(false)
          if (!today) setToday(d)
          onJobCompleted?.()
        } else if (d.status === 'failed') {
          pollTimer.current = null
          try { localStorage.removeItem(INFLIGHT_JOB_KEY) } catch {}
          setLoading(false); setError(d.error || 'Generation failed')
        }
      },
      onError: (msg) => {
        pollTimer.current = null
        setLoading(false); setError(msg)
      },
    })
  }

  const generate = async () => {
    if (loading) return
    const caps = CAPABILITIES[provider] || {}
    const mc = provider === 'local' ? MODEL_CAPS[model] : null
    const promptNeeded = !mc || mc.prompt !== false
    const imageNeeded = !!mc?.imageRequired
    if (promptNeeded && !prompt.trim()) {
      setError('Prompt is required for this model')
      return
    }
    if (imageNeeded && !imageUrl.trim()) {
      setError(`This model is image-only — paste a source image URL above`)
      return
    }
    setLoading(true); setError(null); setVideo(null); setJob(null)
    const { data, error: err } = await generateVideo(prompt.trim() || `(${model} animating image)`, {
      provider,
      model: provider === 'local' ? model : MODELS_BY_PROVIDER[provider]?.[0].value || 'ltx-video',
      duration,
      resolution,
      aspectRatio,
      steps,
      style: caps.style ? style : '',
      audio: caps.audio ? audio : false,
      imageUrl: caps.imageUrl ? imageUrl.trim() : '',
      generateCaption: withCaption,
      mode: provider === 'optimized' ? optimizedMode : undefined,
      withMusic: (provider === 'optimized' || provider === 'local') ? withMusic : false,
      musicPrompt: withMusic ? musicPrompt.trim() : '',
      // Inherits the Vault flag from the source image (if it came from
      // Image Studio's vault library) so the output video lands in
      // Vault too. Honoured by the BE only when a Vault token is present.
      vault: sourceIsVault && !!imageUrl.trim(),
    })
    if (err) { setLoading(false); setError(err); return }

    if (data?.status === 'completed' && data?.videoUrl) {
      // ZSky sync path
      setVideo(data); setLoading(false)
      if (!today) setToday(data)
      onJobCompleted?.()
    } else if (data?.jobId) {
      // Worker async path — persist the jobId so a page refresh can resume the
      // spinner + log feed instead of dropping the user mid-flight.
      try { localStorage.setItem(INFLIGHT_JOB_KEY, data.jobId) } catch {}
      setJob(data); startPolling(data.jobId)
    } else {
      setLoading(false); setError('Unexpected backend response')
    }
  }

  const cancel = () => {
    if (pollTimer.current) pollTimer.current()
    pollTimer.current = null
    // Keep jobId in localStorage so "Watch logs again" + page refresh both
    // know where to re-attach. We just stop polling; the job is still
    // running on the worker and will eventually complete.
    setLoading(false)
    // job state stays so the Watch-again button can read job.jobId
  }

  // Re-attach to the inflight job after a Stop-watching. Or hop over to the
  // dedicated detail page for the full history view — `/ai/video/:videoId`
  // renders status + complete log feed + back link.
  const resumeWatching = () => {
    const jobId = job?.jobId || job?.videoId
    if (!jobId) return
    setError(null); setLoading(true)
    startPolling(jobId)
  }
  const openJobDetail = () => {
    const jobId = job?.jobId || job?.videoId
    if (!jobId) return
    navigate(`/ai/video/${encodeURIComponent(jobId)}`)
  }

  const copyCaption = () => {
    if (!video?.caption) return
    navigator.clipboard?.writeText(video.caption).then(
      () => { setCopied(true); setTimeout(() => setCopied(false), 1800) },
      () => notice.error('Copy was blocked by the browser'),
    )
  }

  const downloadVideo = () => {
    if (!video?.videoUrl) return
    saveVideo(resolveVideoUrl(video.videoUrl), `${video.videoId || 'ai-video'}.mp4`)
      .catch((e) => notice.error(e.message))
  }

  const isPolicy = error && /safety filter|flagged|rephrasing|prompt was/i.test(error)

  return (
    <>
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* Form */}
      <div className="lg:col-span-3 space-y-5">
        <div>
          <p className="text-ink-3 text-[10px] font-semibold uppercase tracking-wider mb-2">1 — Pick a provider</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {PROVIDERS.map(p => {
              const active = provider === p.id
              const isOnline = p.id === 'worker' ? workerOnline : p.id === 'local' ? localOnline : null
              return (
                <button key={p.id} onClick={() => { if (p.disabled) return; setProvider(p.id) }} type="button"
                  aria-pressed={active}
                  aria-disabled={!!p.disabled}
                  disabled={!!p.disabled}
                  className={`luxe-card luxe-card-hover relative p-4 text-left overflow-hidden ${
                    p.disabled
                      ? 'opacity-75 cursor-not-allowed grayscale'
                      : active
                        ? `ring-2 ${p.border.replace('border-', 'ring-').replace('/60', '/70')}`
                        : ''
                  }`}>
                  {active && (
                    <div className="absolute bottom-1.5 right-1.5 w-5 h-5 rounded-lg bg-accent flex items-center justify-center text-accent-ink z-10">
                      <CheckOutlined className="text-[9px] font-bold" />
                    </div>
                  )}
                  <div className="relative flex items-start justify-between gap-1 mb-1">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-sm font-bold ${active ? 'text-ink-1' : 'text-ink-2'}`}>{p.label}</span>
                      {isOnline === true && (
                        <span title="Worker online" className="w-1.5 h-1.5 rounded-full bg-accent-emerald motion-safe:animate-pulse" />
                      )}
                      {isOnline === false && (
                        <span title="Worker offline" className="w-1.5 h-1.5 rounded-full bg-gray-600" />
                      )}
                    </div>
                    <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-lg bg-accent/10 border border-accent/40 text-accent whitespace-nowrap">
                      {p.badge}
                    </span>
                  </div>
                  <p className={`relative text-[11px] leading-snug ${active ? 'text-ink-2' : 'text-ink-3'}`}>{p.desc}</p>
                </button>
              )
            })}
          </div>

          {provider === 'local' && (
            <div className="mt-3">
              <label className="text-[10px] text-ink-3 block mb-1 uppercase tracking-wider">Model</label>
              <Select size="middle" value={model} onChange={pickModel} style={{ width: '100%' }}
                popupMatchSelectWidth={false}
                showSearch={{ optionFilterProp: 'search' }}
                aria-label="Model"
                placeholder="Search model…"
                options={MODELS_BY_PROVIDER.local} />
              <p className="text-[10px] text-ink-3 mt-1">
                7 models live: LTX, Wan 2.1, Wan 2.1 I2V, Wan 2.2, Hunyuan, Mochi, SVD-XT.
              </p>
            </div>
          )}

          {provider === 'optimized' && (
            <div className="mt-3 space-y-2">
              <label className="text-[10px] text-ink-3 block uppercase tracking-wider">
                Speed mode
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {OPTIMIZED_MODES.map(m => {
                  const active = optimizedMode === m.id
                  return (
                    <button key={m.id} onClick={() => setOptimizedMode(m.id)} type="button"
                      className={`p-2.5 rounded-lg border text-left transition-colors ${
                        active
                          ? 'border-accent-cyan/70 bg-accent-cyan/10'
                          : 'border-line bg-surface-1/40 hover:border-line-strong hover:bg-surface-1'
                      }`}>
                      <div className="flex items-baseline justify-between mb-0.5">
                        <span className={`text-xs font-semibold ${active ? 'text-ink-1' : 'text-ink-2'}`}>
                          {m.label}
                        </span>
                        <span className={`text-[9px] font-mono ${active ? 'text-ink-1/80' : 'text-ink-3'}`}>
                          {m.target}
                        </span>
                      </div>
                      <p className={`text-[10px] leading-snug ${active ? 'text-ink-1/70' : 'text-ink-3'}`}>
                        {m.desc}
                      </p>
                    </button>
                  )
                })}
              </div>
              <p className="text-[10px] text-ink-3">
                Mode picks the model + step count for you (the "speed" knobs).
                Duration / resolution / aspect ratio stay yours — set them below.
              </p>
            </div>
          )}

          {/* Background music — 5090 lanes only. Worker generates audio via
              MusicGen on the local GPU and ffmpeg-muxes it into the mp4. */}
          {(provider === 'local' || provider === 'optimized') && (
            <div className="mt-4 p-3 rounded-lg border border-line bg-surface-1/40">
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="flex items-center gap-2">
                  <CustomerServiceOutlined className="text-base text-accent" />
                  <span className="text-xs font-semibold text-ink-2">Add background music</span>
                  <span className="text-[10px] text-ink-3">+10-30s · MusicGen on 5090</span>
                </span>
                <Switch size="small" aria-label="Add background music" checked={withMusic} onChange={setWithMusic} />
              </label>
              {withMusic && (
                <div className="mt-2 space-y-1">
                  <Input.TextArea
                    value={musicPrompt} onChange={e => setMusicPrompt(e.target.value)}
                    autoSize={{ minRows: 2, maxRows: 4 }}
                    placeholder="e.g. 'cinematic orchestral build, slow cellos, hopeful' — leave blank to auto-derive from the video prompt"
                    maxLength={400}
                  />
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          {provider === 'local' && MODEL_CAPS[model]?.prompt === false ? (
            <div className="p-4 rounded-lg bg-accent/8 border border-accent/20 text-xs text-ink-2">
              <p className="font-semibold text-accent mb-1">No prompt needed for SVD-XT</p>
              <p className="text-ink-2 leading-relaxed">
                SVD-XT animates the source image directly using motion priors. Skip the prompt and
                paste an image URL below.
              </p>
            </div>
          ) : (
            <>
              {/* flex-wrap so the Help button drops below the label on narrow
                  screens instead of overflowing the row. */}
              <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
                <p className="text-ink-3 text-[10px] font-semibold uppercase tracking-wider">2 — Describe your video</p>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button type="button" onClick={() => setHelperOpen(true)}
                    title="AI prompt helper + sample prompts"
                    className="flex min-h-[44px] sm:min-h-0 items-center gap-1 text-[11px] font-semibold px-3 py-1 rounded-lg border border-accent/40 hover:border-accent bg-accent/10 hover:bg-accent/20 text-accent transition-colors">
                    <BulbOutlined className="text-[10px]" /> Help me write
                  </button>
                  {prompt && (
                    <button type="button" onClick={() => setPrompt('')}
                      className="min-h-[44px] min-w-[44px] sm:min-h-0 text-[11px] text-ink-3 hover:text-ink-2 transition-colors">
                      clear
                    </button>
                  )}
                </div>
              </div>
              <Input.TextArea value={prompt} onChange={e => setPrompt(e.target.value)}
                placeholder="a cat dancing"
                className="luxe-textarea"
                autoSize={{ minRows: 3, maxRows: 6 }} maxLength={400} showCount />

              {/* Saved prompts — searchable Antd Select. Replaces the 12-tile
                  grid that ate vertical space and the cartoony green "✓ pass
                  safety filter" tag. Pick to set the textarea; clear to wipe.
                  Type to filter — handy as the preset list grows. */}
              <div className="mt-3">
                <label className="text-[10px] text-ink-3 font-semibold uppercase tracking-wider mb-1.5 block">
                  Saved prompts
                </label>
                <Select
                  showSearch
                  allowClear
                  placeholder="Search a saved prompt…"
                  value={PROMPT_PRESETS.includes(prompt) ? prompt : undefined}
                  onChange={(value) => setPrompt(value || '')}
                  options={PROMPT_PRESETS.map(presetText => ({ value: presetText, label: presetText }))}
                  filterOption={(input, option) =>
                    (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                  }
                  style={{ width: '100%' }}
                />
              </div>
            </>
          )}

          {(() => {
            const mc = provider === 'local' ? MODEL_CAPS[model] : null
            const provImg = CAPABILITIES[provider]?.imageUrl
            const showImage = provImg && (!mc || mc.i2v)
            if (!showImage) return null
            const required = mc?.imageRequired
            return (
              <div className="mt-3">
                <label className="text-[10px] text-ink-3 block mb-1 uppercase tracking-wider">
                  Source image
                  <span className={`normal-case ml-1 ${required ? 'text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]' : 'text-ink-3'}`}>
                    — {required ? 'required' : 'optional, animates a still photo'}
                  </span>
                </label>
                <div className="flex gap-2 flex-wrap">
                  <Input value={imageUrl}
                    onChange={e => { setImageUrl(e.target.value); if (!e.target.value) setSourceIsVault(false) }}
                    placeholder="paste a URL · upload · pick from Image Studio →" allowClear
                    status={required && !imageUrl.trim() ? 'warning' : undefined} />
                  <Upload
                    accept="image/*,.heic,.heif"
                    showUploadList={false}
                    beforeUpload={(file) => { setSourceIsVault(false); return handleImageUpload(file) }}>
                    <Button icon={<UploadOutlined />} loading={uploadingImage}>
                      {uploadingImage ? 'Uploading' : 'Upload'}
                    </Button>
                  </Upload>
                  <Button onClick={() => setLibraryOpen(true)} icon={<PictureOutlined />}>
                    From Library
                  </Button>
                </div>
                {imageUrl && (
                  <div className="mt-2 flex items-center gap-2 flex-wrap">
                    <img src={imageUrl} alt="source preview"
                      className="w-16 h-16 object-cover rounded-md border border-line-strong"
                      onError={(e) => { e.currentTarget.style.display = 'none' }} />
                    <span className="text-[10px] text-ink-3 break-all">{imageUrl.slice(0, 80)}{imageUrl.length > 80 ? '…' : ''}</span>
                    {sourceIsVault && (
                      <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-lg border border-accent/50 bg-accent/10 text-accent inline-flex items-center gap-1">
                        <LockOutlined /> Vault · output → Vault
                      </span>
                    )}
                  </div>
                )}
                {libraryOpen && (
                  <LibraryPickerModal
                    open={libraryOpen}
                    onClose={() => setLibraryOpen(false)}
                    onPick={(item) => {
                      setImageUrl(item.outputUrl || item.sourceUrl || '')
                      setSourceIsVault(item.vault === 1 || item.vault === true)
                      setLibraryOpen(false)
                    }}
                  />
                )}
                <p className="text-[10px] text-ink-3 mt-1">
                  Accepts JPG, PNG, WEBP, HEIC, BMP — any image your browser can read.
                </p>
              </div>
            )
          })()}
        </div>

        <div>
          <p className="text-ink-3 text-[10px] font-semibold uppercase tracking-wider mb-2">3 — Tune it</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div>
              <label className="text-[10px] text-ink-3 block mb-1 uppercase tracking-wider">Aspect</label>
              <Select size="middle" value={aspectRatio} onChange={setAspectRatio} style={{ width: '100%' }}
                popupMatchSelectWidth={false}
                options={[
                  { value: '9:16', label: '9:16 Reel' },
                  { value: '16:9', label: '16:9 Wide' },
                  { value: '1:1', label: '1:1 Square' },
                ]} />
            </div>
            <div>
              <label className="text-[10px] text-ink-3 block mb-1 uppercase tracking-wider">Resolution</label>
              <Select size="middle" value={resolution} onChange={setResolution} style={{ width: '100%' }}
                popupMatchSelectWidth={false}
                options={[
                  { value: '720p', label: '720p' },
                  { value: '1080p', label: '1080p' },
                ]} />
            </div>
            {CAPABILITIES[provider]?.style && (
              <div>
                <label className="text-[10px] text-ink-3 block mb-1 uppercase tracking-wider">Style</label>
                <Select size="middle" value={style} onChange={setStyle} style={{ width: '100%' }}
                  popupMatchSelectWidth={false}
                  options={[
                    { value: 'cinematic', label: 'Cinematic' },
                    { value: 'realistic', label: 'Realistic' },
                    { value: 'anime', label: 'Anime' },
                    { value: '3d render', label: '3D Render' },
                    { value: 'cyberpunk', label: 'Cyberpunk' },
                    { value: 'oil painting', label: 'Oil Painting' },
                  ]} />
              </div>
            )}
            <div>
              <label className="text-[10px] text-ink-3 block mb-1 uppercase tracking-wider">Duration</label>
              <Select size="middle" value={duration} onChange={setDuration} style={{ width: '100%' }}
                popupMatchSelectWidth={false}
                options={[
                  { value: 5, label: '5s' },
                  { value: 7, label: '7s' },
                  { value: 10, label: '10s' },
                ]} />
            </div>
            {provider === 'local' && (
              <div>
                <label className="text-[10px] text-ink-3 block mb-1 uppercase tracking-wider">Steps</label>
                <Select size="middle" value={steps} onChange={setSteps} style={{ width: '100%' }}
                  popupMatchSelectWidth={false}
                  options={[
                    { value: 20, label: '20 — fast' },
                    { value: 25, label: '25 — SVD default' },
                    { value: 30, label: '30 — default' },
                    { value: 40, label: '40 — sharper' },
                    { value: 50, label: '50 — slow, max quality' },
                  ]} />
              </div>
            )}
            {CAPABILITIES[provider]?.audio && (
              <div className="col-span-2 sm:col-span-1">
                <label className="text-[10px] text-ink-3 block mb-1 uppercase tracking-wider">Audio</label>
                <div className="h-[36px] max-md:h-[44px] flex items-center px-3 rounded-md bg-surface-1/60 border border-line">
                  <Switch aria-label="Audio" checked={audio} onChange={setAudio} size="small" />
                  <span className="ml-2 text-xs text-ink-2">{audio ? 'on' : 'off'}</span>
                </div>
              </div>
            )}
          </div>

          <label className="flex min-h-[44px] items-center justify-between p-3 rounded-lg bg-surface-1/60 border border-line cursor-pointer mt-3">
            <span className="text-xs text-ink-2">Auto-write Reel caption (Groq)</span>
            <Switch aria-label="Auto-write Reel caption" checked={withCaption} onChange={setWithCaption} size="small" />
          </label>
        </div>

        <Button type="primary" size="large" block onClick={generate} loading={loading}
          disabled={(() => {
            const mc = provider === 'local' ? MODEL_CAPS[model] : null
            const promptNeeded = !mc || mc.prompt !== false
            const imageNeeded = !!mc?.imageRequired
            if (promptNeeded && !prompt.trim()) return true
            if (imageNeeded && !imageUrl.trim()) return true
            return false
          })()}
          icon={<ThunderboltOutlined />}
          className="luxe-btn luxe-btn-primary"
          style={{ height: 52, fontSize: 15, width: '100%' }}>
          {loading ? 'Generating…' : 'Generate Video'}
        </Button>

        <div className="relative overflow-hidden rounded-lg border border-accent/25 bg-accent/8">
          <div className="relative p-3.5 flex items-start gap-3">
            <div className="shrink-0 mt-0.5 w-7 h-7 rounded-lg bg-accent flex items-center justify-center">
              <ThunderboltOutlined className="text-accent-ink text-xs" />
            </div>
            <div className="text-[11px] leading-relaxed">
              <p className="mb-0.5">
                <span className="font-semibold text-accent tracking-wide">
                  Studio Max
                </span>
                <span className="text-ink-3"> · the personal lane</span>
              </p>
              <p className="text-ink-2">
                A real RTX 5090 in Siddharth's home studio — it picks jobs off the queue the moment they land. Renders the same workflows that ship in ComfyUI's official examples — LTX, Wan, Hunyuan, Mochi, SVD —
                with thermal-managed power capping and progress streamed live to this page.
              </p>
              <p className="text-[10px] text-ink-3 mt-1 flex flex-wrap gap-x-2 gap-y-0.5">
                <span>· status dot on each card shows live availability</span>
                <span>· capped at {`${import.meta.env.VITE_GPU_POWER_LIMIT_W || 525}W`} for cool-running stability</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Preview */}
      <div className="lg:col-span-2">
        <div className="lg:sticky lg:top-28 space-y-5">
          {loading && (
            <div className="space-y-3">
              <Skeleton
                jobId={job?.jobId || job?.videoId}
                job={job}
                status={
                  job?.status ||
                  (provider === 'zsky'      ? 'zsky_running' :
                   provider === 'local'     ? 'local_queued' :
                   provider === 'optimized' ? 'local_queued' :
                   'queued')
                }
                paused={logsPaused}
                onTogglePause={
                  // Only show the pause button for the 5090 lanes — ZSky is so
                  // fast (sub-30s) that pausing is meaningless, and Lightning's
                  // worker doesn't emit logs.
                  (provider === 'local' || provider === 'optimized')
                    ? () => setLogsPaused(p => !p)
                    : undefined
                }
              />
              {(job?.jobId || job?.videoId) && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <Button onClick={cancel} icon={<PauseOutlined />}>
                      Stop watching
                    </Button>
                    <Button onClick={openJobDetail} icon={<ExpandAltOutlined />}>
                      Open detail page
                    </Button>
                  </div>
                  <p className="text-[10px] text-ink-3 text-center">
                    Job continues in the background even after you stop watching.
                  </p>
                </>
              )}
            </div>
          )}

          {/* After Stop-watching: re-attach polling OR open the dedicated
              detail page. The detail page survives refreshes — useful when
              the user wants to close this tab and check progress later. */}
          {!loading && job && !video && !error && (
            <div className="rounded-2xl border border-accent-cyan/30 bg-accent-cyan/5 p-4 space-y-2">
              <p className="text-sm text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] font-semibold">
                Job <span className="font-mono">{job.jobId || job.videoId}</span> still running
              </p>
              <p className="text-xs text-ink-2 leading-relaxed">
                You stopped watching but the worker is still rendering. Re-attach the
                live log feed below, or open the standalone detail page that survives
                a refresh.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button onClick={resumeWatching} icon={<CaretRightOutlined />} type="primary"
                  style={{ backgroundImage: 'var(--grad)', border: 'none' }}>
                  Watch logs again
                </Button>
                <Button onClick={openJobDetail} icon={<ExpandAltOutlined />}>
                  Open detail page
                </Button>
              </div>
            </div>
          )}

          {!loading && video && (
            <div className="space-y-3">
              <VideoCard video={video} label={`via ${video.provider}`} tone="cyan" />
              <div className="grid grid-cols-2 gap-2">
                <Button onClick={downloadVideo} icon={<DownloadOutlined />} block>Save MP4</Button>
                <Button onClick={copyCaption} icon={copied ? <CheckOutlined /> : <CopyOutlined />} block disabled={!video.caption}>
                  {copied ? 'Copied' : 'Copy caption'}
                </Button>
              </div>
              <a href={resolveVideoUrl(video.videoUrl)} target="_blank" rel="noreferrer"
                className="flex items-center gap-1.5 text-[11px] text-ink-3 hover:text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] transition-colors break-all">
                <LinkOutlined /><span className="truncate">{video.videoUrl}</span>
              </a>
            </div>
          )}

          {!loading && error && (
            <div className={`p-4 rounded-xl ${isPolicy ? 'bg-accent/40 border border-accent/50' : 'bg-surface-1/60 border border-accent/40'}`}>
              <p className={`text-sm font-semibold mb-1 ${isPolicy ? 'text-accent' : 'text-accent'}`}>
                {isPolicy ? 'Prompt flagged' : 'Generation failed'}
              </p>
              <p className="text-ink-2 text-xs leading-relaxed mb-3">{error}</p>
              <div className="flex flex-wrap gap-2">
                <Button size="small" icon={<ReloadOutlined />} onClick={generate}>Try again</Button>
              </div>
            </div>
          )}

          {!loading && !video && !error && (
            <>
              <div className="text-[10px] uppercase tracking-wider text-ink-3 font-semibold">Latest video</div>
              {today ? (
                <VideoCard video={today} label="Latest" tone="pink" />
              ) : (
                <div className="aspect-[9/16] sm:aspect-video rounded-2xl border-2 border-dashed border-line flex items-center justify-center">
                  <div className="text-center text-ink-3 px-6">
                    <VideoCameraOutlined style={{ fontSize: 36 }} />
                    <p className="text-sm mt-2">No videos yet</p>
                    <p className="text-[11px] mt-1">Generate the first one →</p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>

    <PromptHelper
      open={helperOpen} onClose={() => setHelperOpen(false)}
      family="video" currentPrompt={prompt}
      idea={coachIdea} setIdea={setCoachIdea}
      coachResult={coachResult} setCoachResult={setCoachResult}
      coachError={coachError} setCoachError={setCoachError}
      onApply={(text) => { setPrompt(text); setHelperOpen(false) }}
      onAppend={(text) => setPrompt(prompt.trim() ? `${prompt.trim()}, ${text}` : text)}
    />
    </>
  )
}

// ─── Library tab — paginated, no eager video loads ─────────
const LibraryCard = ({ video, onClick, onDelete, selectMode, isSelected, onToggleSelect }) => {
  const navigate = useNavigate()
  const provColor =
    video.provider === 'zsky'  ? 'bg-sky-500' :
    video.provider === 'local' ? 'bg-accent' :
                                 'bg-accent-emerald'
  const date = new Date(video.createdAt)
  const dateLabel = isNaN(date.getTime()) ? '' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  const thumb = thumbFromVideo(resolveVideoUrl(video.videoUrl))
  const isActive = video.status && video.status !== 'completed'

  const handleClick = () => {
    if (selectMode) { onToggleSelect?.(video.videoId); return }
    // In-flight / failed → standalone detail page with live logs.
    // Completed → existing in-page play modal.
    if (isActive) { navigate(`/ai/video/${encodeURIComponent(video.videoId)}`); return }
    onClick?.()
  }

  return (
    <div className={`luxe-card luxe-card-hover group relative overflow-hidden ${
      isSelected
        ? 'ring-2 ring-accent-cyan/60'
        : ''
    }`}>
      <button onClick={handleClick} className="w-full text-left">
        <div className="relative aspect-[9/16] bg-surface-1 overflow-hidden">
          {thumb ? (
            <img src={thumb} alt={video.prompt} loading="lazy"
              className={`w-full h-full object-cover transition-transform duration-300 ${
                isSelected ? 'scale-95 opacity-80' : 'group-hover:scale-105'
              }`} />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <PlayCircleOutlined className="text-4xl text-ink-3" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-black/30 opacity-100" />
          {!selectMode && (
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <PlayCircleOutlined className="text-5xl text-white" />
            </div>
          )}
          <div className={`absolute top-2 left-2 px-2 py-0.5 rounded-lg text-[9px] font-bold uppercase tracking-wider ${provColor} text-accent-ink`}>
            {video.provider}
          </div>
          {dateLabel && (
            <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-lg text-[9px] bg-bg/60 text-ink-2 border border-line">
              {dateLabel}
            </div>
          )}
          {selectMode && (
            <div className={`absolute top-2 right-2 w-6 h-6 flex items-center justify-center rounded-md border-2 transition-colors ${
              isSelected
                ? 'bg-accent-cyan border-accent-cyan text-accent-ink'
                : 'bg-bg/60 border-line-strong text-ink-1/0'
            }`}>
              <CheckOutlined className="text-[12px] font-bold" />
            </div>
          )}
        </div>
        <div className="p-2.5">
          <p className="text-xs text-ink-2 line-clamp-2 leading-snug min-h-[2.4em]">
            {video.prompt}
          </p>
        </div>
      </button>
      {!selectMode && (
        <button
          onClick={(e) => { e.stopPropagation(); onDelete?.(video) }}
          title="Delete video" aria-label="Delete video"
          className="absolute top-2 right-2 w-11 h-11 sm:w-8 sm:h-8 flex items-center justify-center rounded-lg bg-bg/70 hover:bg-accent-rose text-ink-1 [@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity z-10">
          <DeleteOutlined className="text-xs" />
        </button>
      )}
    </div>
  )
}

// ─── Jobs tab ─────────────────────────────────────────────
// Unified view across queued / processing / completed / failed.
// Reads from `GET /api/ai-video/jobs` (SQLite-backed, paginated, gzipped).
// Cards stream live updates only while user is on this tab — refresh on
// status filter change, page change, or every 4s if there are still active
// jobs (queued/processing). Completed-only view = no polling at all.
const JOB_STATUS_META = {
  queued:     { tone: 'amber',   ring: 'border-accent/60',   chip: 'bg-accent/15 text-accent border-accent/40',   label: 'Queued' },
  processing: { tone: 'cyan',    ring: 'border-accent-cyan/70',    chip: 'bg-accent-cyan/15 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] border-accent-cyan/40',     label: 'Processing' },
  completed:  { tone: 'emerald', ring: 'border-accent-emerald/50', chip: 'bg-accent-emerald/15 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] border-accent-emerald/40', label: 'Completed' },
  failed:     { tone: 'rose',    ring: 'border-accent-rose/60',    chip: 'bg-accent-rose/15 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] border-accent-rose/40',     label: 'Failed' },
}

const LANE_COPY = {
  optimized: { label: 'Studio Turbo', bg: 'bg-accent-cyan' },
  local:     { label: 'Studio Max',   bg: 'bg-accent' },
  worker:    { label: 'GPU Worker',     bg: 'bg-accent-emerald' },
  zsky:      { label: 'ZSky',           bg: 'bg-sky-500' },
}

const JobCard = ({ job, onDelete, checked = false, selecting = false, onToggleSelect }) => {
  const meta = JOB_STATUS_META[job.status] || JOB_STATUS_META.queued
  const lane = LANE_COPY[job.lane] || { label: job.lane || '?', bg: 'bg-surface-2' }
  const created = job.createdAt ? new Date(job.createdAt) : null
  const ago = created ? timeAgo(created) : ''
  const errShort = (job.error || '').slice(0, 120)
  const isLive = job.status === 'queued' || job.status === 'processing'
  const selectable = typeof onToggleSelect === 'function'

  return (
    <div className={`luxe-card luxe-card-hover group relative overflow-hidden ring-1 transition-shadow ${
      checked ? 'ring-accent' : meta.ring.replace('border-', 'ring-')
    }`}>
      <div className="aspect-video bg-bg/40 relative overflow-hidden">
        <Link to={`/ai/video/${encodeURIComponent(job.videoId)}`}
          aria-label={`Open job: ${job.prompt || job.videoId}`}
          className="block w-full h-full">
          {job.status === 'completed' && job.videoUrl ? (
            <video src={resolveVideoUrl(job.videoUrl)} poster={thumbFromVideo(resolveVideoUrl(job.videoUrl)) || undefined}
              preload="none" muted loop playsInline
              onMouseEnter={(e) => e.currentTarget.play().catch(()=>{})}
              onMouseLeave={(e) => { e.currentTarget.pause(); e.currentTarget.currentTime = 0 }}
              className="w-full h-full object-cover" />
          ) : (
            <span className={`block w-full h-full ${lane.bg} opacity-25`} />
          )}
        </Link>
        {/* Once a selection is going, a tap on the picture toggles instead of
            opening the job, so picking many cards doesn't need the checkbox. */}
        {selecting && (
          <button type="button" tabIndex={-1} aria-hidden onClick={onToggleSelect} className="absolute inset-0 w-full h-full" />
        )}
        {selectable && (
          <button
            type="button"
            onClick={onToggleSelect}
            aria-label={checked ? 'Deselect job' : 'Select job'}
            className={`absolute bottom-2 left-2 z-10 w-11 h-11 sm:w-7 sm:h-7 rounded-md grid place-items-center border transition ${
              checked
                ? 'border-accent bg-accent text-accent-ink'
                : 'border-line-strong bg-bg/70 text-ink-1 [@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
            }`}>
            {checked ? '✓' : '☐'}
          </button>
        )}
        <div className={`glass pointer-events-none absolute top-2 left-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${meta.chip}`}>
          {meta.label}
        </div>
        <div className={`pointer-events-none absolute top-2 right-2 px-2 py-0.5 rounded-lg text-[9px] font-semibold uppercase tracking-wider ${lane.bg} text-accent-ink`}>
          {lane.label}
        </div>
        {/* Delete / cancel — top-right corner, only renders if a handler
            was passed (the JobsTab passes one; other consumers might not).
            Tooltip swaps label based on whether the row is live or
            terminal. e.stopPropagation so the card's hover-play doesn't
            grab the click. */}
        {onDelete && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onDelete(job) }}
            title={isLive ? 'Cancel this job' : 'Delete this job'}
            aria-label={isLive ? 'Cancel job' : 'Delete job'}
            className="absolute bottom-2 right-2 w-11 h-11 sm:w-8 sm:h-8 rounded-md grid place-items-center
                       border border-accent-rose/40 bg-bg/80 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]
                       hover:bg-accent-rose/25 hover:text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] transition-colors
                       [@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus-visible:opacity-100">
            <DeleteOutlined className="text-xs" />
          </button>
        )}
      </div>
      <div className="p-3 space-y-1.5">
        <p className="text-xs text-ink-2 line-clamp-2 leading-snug min-h-[2.4em]">
          {job.prompt || '(no prompt)'}
        </p>
        <div className="flex items-center justify-between text-[10px] text-ink-3 font-mono">
          <span>{job.model || '?'} · {job.duration ?? '?'}s · {job.resolution}</span>
          <span>{ago}</span>
        </div>
        {job.status === 'failed' && errShort && (
          <p className="text-[10px] text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] font-mono line-clamp-2 pt-1 border-t border-accent-rose/20">
            {errShort}
          </p>
        )}
      </div>
    </div>
  )
}

const timeAgo = (date) => {
  const sec = Math.floor((Date.now() - date.getTime()) / 1000)
  if (sec < 60) return `${sec}s ago`
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`
  return `${Math.floor(sec / 86400)}d ago`
}

const JobsTab = ({ refreshKey }) => {
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ items: [], total: 0, pages: 1, counts: { queued: 0, processing: 0, completed: 0, failed: 0 } })
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [internalReload, setInternalReload] = useState(0)
  // Multi-select state for bulk delete. Set of videoIds; reset on
  // filter / page / refresh change so the user doesn't accidentally
  // delete from a different page.
  const [selected, setSelected] = useState(new Set())
  const [bulkActing, setBulkActing] = useState(false)
  // Consecutive list-refresh failures — one friendly message at 5 instead
  // of failing silently forever; resets on the next successful refresh.
  const listFailsRef = useRef(0)
  const fetchSeqRef = useRef(0)

  // Clear multi-select when the visible page changes so the user
  // can't accidentally delete a row they're no longer looking at.
  useEffect(() => { setSelected(new Set()) }, [statusFilter, page, refreshKey, internalReload])

  const toggleSelect = (vid) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(vid)) next.delete(vid); else next.add(vid)
      return next
    })
  }
  const selectAllOnPage = () => {
    if (selected.size === data.items.length && data.items.length > 0) setSelected(new Set())
    else setSelected(new Set(data.items.map(j => j.videoId)))
  }
  const onBulkDelete = () => {
    if (selected.size === 0) return
    const ids = Array.from(selected).slice(0, 100)
    Modal.confirm({
      title: `Delete ${ids.length} job${ids.length === 1 ? '' : 's'}?`,
      content: (
        <div className="text-xs space-y-2">
          <p>Removes the row(s) + Cloudinary asset(s) for completed videos. In-flight jobs are cancelled (the GPU may still finish the current one but the row is gone).</p>
          <p className="text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]">Cannot be undone.</p>
        </div>
      ),
      okText: 'Delete', cancelText: 'Back',
      okType: 'danger', okButtonProps: { danger: true },
      centered: true,
      onOk: async () => {
        setBulkActing(true)
        const { data: resp, error } = await videoBulkAction('delete', ids)
        setBulkActing(false)
        if (error) { notice.error(`Bulk delete failed: ${error}`); return }
        notice.success(`${resp?.affected ?? ids.length} job(s) deleted`)
        setSelected(new Set())
        setInternalReload(n => n + 1)
      },
    })
  }

  // Fetch on mount + on dependency change. Auto-refresh ONLY if there are
  // active (queued/processing) jobs visible — otherwise idle. When SSE is
  // available we also subscribe to each visible active job's event stream
  // and refetch (debounced) on every event — the fast interval relaxes
  // from 4s → 20s and stays only as a safety net.
  const fetchPage = async () => {
    const seq = ++fetchSeqRef.current
    const { data: result, error: err } = await listJobs({ status: statusFilter, page, limit: 24 })
    if (seq !== fetchSeqRef.current) return   // a newer request (or another filter) took over
    if (err) {
      listFailsRef.current += 1
      if (listFailsRef.current === 5) notice.error("Can't reach the server — retrying in the background.")
    } else {
      listFailsRef.current = 0
    }
    setLoadError(err || '')
    if (result) {
      setData(result)
      // the last row of the last page was deleted
      if (!result.items.length && page > 1) setPage(Math.max(1, Math.min(page - 1, result.pages || 1)))
    }
    setLoading(false)
  }

  useEffect(() => {
    setLoading(prev => (data.items.length === 0 ? true : prev))
    fetchPage()
    return () => { fetchSeqRef.current += 1 }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, page, refreshKey, internalReload])

  useEffect(() => {
    // Tick if active work is in flight
    const hasActive = (data.counts?.queued || 0) + (data.counts?.processing || 0) > 0
    if (!hasActive) return undefined
    let pingId = null
    const ping = () => {
      if (pingId) clearTimeout(pingId)
      pingId = setTimeout(fetchPage, 300)
    }
    const subs = sseSupported()
      ? (data.items || [])
          .filter(j => j.status === 'queued' || j.status === 'processing')
          .map(j => watchJobEvents(j.videoId || j.jobId, ping))
          .filter(Boolean)
      : []
    const stopPoll = pollBeside(subs, fetchPage, 4000, 20000)
    return () => {
      stopPoll()
      if (pingId) clearTimeout(pingId)
      subs.forEach(stop => stop())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, page, refreshKey, internalReload, data.counts?.queued, data.counts?.processing])

  // Per-row delete. The BE endpoint (`DELETE /api/ai-video/:videoId`)
  // already handles BOTH inflight jobs AND completed videos — the
  // controller checks the inflight `jobs` table first, then falls
  // through to Cloudinary cleanup for completed `videos` rows. So one
  // button does the right thing whether the row is queued, processing,
  // failed, or completed.
  const requestDelete = (job) => {
    const isLive = job.status === 'queued' || job.status === 'processing'
    Modal.confirm({
      title: isLive ? `Cancel job ${job.videoId.slice(-8)}?` : `Delete job ${job.videoId.slice(-8)}?`,
      content: isLive
        ? "This removes the row before the worker finishes. If the worker has already started, the result lands in the database orphaned — you'll see it in Library and can delete it from there too."
        : "This removes the row + Cloudinary asset. Can't be undone.",
      okText:  isLive ? 'Cancel job' : 'Delete',
      okType:  'danger',
      okButtonProps: { danger: true },
      cancelText: 'Back',
      autoFocusButton: 'cancel',
      centered: true,
      onOk: async () => {
        const { error } = await deleteVideo(job.videoId)
        if (error) { notice.error(`Delete failed: ${error}`); return }
        notice.success(isLive ? 'Job cancelled' : 'Deleted')
        setInternalReload(n => n + 1)
      },
    })
  }

  const filters = [
    { v: 'all',        label: 'All',        n: data.counts ? (data.counts.queued + data.counts.processing + data.counts.completed + data.counts.failed) : null },
    { v: 'queued',     label: 'Queued',     n: data.counts?.queued },
    { v: 'processing', label: 'Processing', n: data.counts?.processing },
    { v: 'completed',  label: 'Completed',  n: data.counts?.completed },
    { v: 'failed',     label: 'Failed',     n: data.counts?.failed },
  ]

  return (
    <div className="space-y-5">
      {/* Filter chips */}
      <div className="flex items-center gap-2 flex-wrap">
        {filters.map(f => {
          const active = statusFilter === f.v
          const meta = JOB_STATUS_META[f.v]
          return (
            <button key={f.v} type="button" aria-pressed={active} onClick={() => { setStatusFilter(f.v); setPage(1) }}
              className={`flex min-h-[44px] sm:min-h-[32px] items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                active
                  ? meta ? meta.chip : 'bg-accent-cyan/20 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] border-accent-cyan/40'
                  : 'bg-[color:var(--luxe-surface-hi)]/60 hover:bg-[color:var(--luxe-surface-hi)] text-ink-2 border-transparent hover:border-line-strong'
              }`}>
              <span>{f.label}</span>
              {f.n != null && <span className="text-[10px] opacity-70 font-mono">({f.n})</span>}
            </button>
          )
        })}
      </div>

      {/* Multi-select action bar — only when there's at least one
          selected, so the bar doesn't clutter the page on a fresh
          load. "Select all on page" + bulk delete chip. */}
      {!loading && data.items.length > 0 && (
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={selectAllOnPage}
              className="min-h-[44px] sm:min-h-[32px] text-[11px] font-semibold px-3 py-1 rounded-lg border border-line hover:border-line-strong text-ink-2 inline-flex items-center gap-1">
              {selected.size === data.items.length && data.items.length > 0 ? '☐ Clear selection' : '☑ Select all on page'}
            </button>
            <span className="text-[10px] font-mono text-ink-3">
              {selected.size} selected · {data.items.length} on this page
            </span>
          </div>
          {selected.size > 0 && (
            <button onClick={onBulkDelete} disabled={bulkActing}
              className="min-h-[44px] sm:min-h-[32px] text-[11px] font-semibold px-3 py-1.5 rounded-lg border border-accent-rose/40 bg-accent-rose/10 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] hover:bg-accent-rose/20 inline-flex items-center gap-1.5 disabled:opacity-40">
              <DeleteOutlined /> Delete {selected.size} job{selected.size === 1 ? '' : 's'}
            </button>
          )}
        </div>
      )}

      {/* Cards grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => (
            <div key={i} className="aspect-[4/3] rounded-2xl bg-surface-1/40 motion-safe:animate-pulse" />
          ))}
        </div>
      ) : loadError && data.items.length === 0 ? (
        <EmptyState icon={<VideoCameraOutlined />} title="Couldn't load the jobs" hint={loadError}
          action={<Button size="large" onClick={() => { setLoading(true); setInternalReload(n => n + 1) }}>Try again</Button>} />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={<VideoCameraOutlined />}
          title={statusFilter === 'all' ? 'No jobs yet' : `No ${statusFilter} jobs yet`}
          hint="Start one in the Generate tab. Every job shows up here with live status."
          example={statusFilter === 'all' ? 'Try: "a slow dolly through a neon market at dusk"' : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.items.map(j => (
            <JobCard key={`${j.src}-${j.videoId}-${j.ts}`} job={j}
              onDelete={requestDelete}
              checked={selected.has(j.videoId)}
              selecting={selected.size > 0}
              onToggleSelect={() => toggleSelect(j.videoId)} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {data.pages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button type="button" aria-label="Previous page" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
            className="min-h-[44px] min-w-[44px] sm:min-h-[32px] px-3 py-1.5 text-xs rounded-lg bg-[color:var(--luxe-surface-hi)] hover:bg-surface-2 text-ink-2 disabled:opacity-30 disabled:cursor-not-allowed">
            <LeftOutlined />
          </button>
          <span className="text-xs text-ink-3 font-mono">{page} / {data.pages}</span>
          <button type="button" aria-label="Next page" onClick={() => setPage(p => Math.min(data.pages, p + 1))} disabled={page >= data.pages}
            className="min-h-[44px] min-w-[44px] sm:min-h-[32px] px-3 py-1.5 text-xs rounded-lg bg-[color:var(--luxe-surface-hi)] hover:bg-surface-2 text-ink-2 disabled:opacity-30 disabled:cursor-not-allowed">
            <RightOutlined />
          </button>
        </div>
      )}
    </div>
  )
}

const LibraryTab = ({ refreshKey }) => {
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ items: [], total: 0, pages: 1, page: 1 })
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [selected, setSelected] = useState(null)
  const [internalReload, setInternalReload] = useState(0)
  // Multi-select state
  const [selectMode, setSelectMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState(() => new Set())
  const [bulkDeleting, setBulkDeleting] = useState(false)

  // Reset selection when leaving select mode or paging
  useEffect(() => { if (!selectMode) setSelectedIds(new Set()) }, [selectMode])
  useEffect(() => { setSelectedIds(new Set()) }, [page, filter, refreshKey])

  const toggleSelect = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const selectAllOnPage = () => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      data.items.forEach(it => next.add(it.videoId))
      return next
    })
  }

  const clearSelection = () => setSelectedIds(new Set())

  const askDeleteSelected = () => {
    const ids = [...selectedIds]
    if (ids.length === 0) return
    Modal.confirm({
      title: `Delete ${ids.length} video${ids.length === 1 ? '' : 's'}?`,
      content: (
        <p className="text-xs text-ink-3">
          Permanently removes them from Cloudinary. Can't be undone.
        </p>
      ),
      okText: `Delete ${ids.length}`,
      okButtonProps: { danger: true },
      cancelText: 'Keep',
      centered: true,
      onOk: async () => {
        setBulkDeleting(true)
        const { data: resp, error } = await videoBulkAction('delete', ids)
        setBulkDeleting(false)
        if (error) { notice.error(`Delete failed: ${error}`); return }
        notice.success(`${resp?.affected ?? ids.length} video(s) deleted`)
        setSelectedIds(new Set())
        setSelectMode(false)
        setInternalReload(n => n + 1)
      },
    })
  }

  useEffect(() => {
    let cancelled = false
    setLoading(prev => (data.items.length === 0 ? true : prev))
    const opts = { page, limit: 12 }
    if (filter !== 'all') opts.provider = filter
    listVideos(opts).then(({ data: next, error: err }) => {
      if (cancelled) return
      setLoadError(err || '')
      if (!err) {
        setData(next)
        // the last row of the last page was deleted
        if (!next.items.length && page > 1) setPage(Math.max(1, Math.min(page - 1, next.pages)))
      }
      setLoading(false)
    })
    return () => { cancelled = true }
  }, [filter, page, refreshKey, internalReload])

  const askDelete = (video) => {
    Modal.confirm({
      title: 'Delete this video?',
      content: (
        <div className="text-sm text-ink-2">
          <p className="mb-2 italic">"{video.prompt}"</p>
          <p className="text-xs text-ink-3">This permanently removes the video from Cloudinary. Can't be undone.</p>
        </div>
      ),
      okText: 'Delete',
      okButtonProps: { danger: true },
      cancelText: 'Keep',
      centered: true,
      onOk: async () => {
        const { error: err } = await deleteVideo(video.videoId)
        if (err) {
          Modal.error({ title: 'Delete failed', content: err })
          return
        }
        if (selected?.videoId === video.videoId) setSelected(null)
        setInternalReload(n => n + 1)
      },
    })
  }

  // Library provider filters. 'optimized' and 'local' both run on the same
  // physical 5090, but the BE now persists the original FE provider on the
  // job's Cloudinary context so we can split them visually here.
  const filters = [
    { v: 'all',       label: 'All' },
    { v: 'zsky',      label: 'ZSky' },
    { v: 'optimized', label: 'Studio Turbo' },
    { v: 'local',     label: 'Studio Max' },
    { v: 'worker',    label: 'GPU Worker' },
  ]

  const allOnPageSelected = data.items.length > 0 && data.items.every(it => selectedIds.has(it.videoId))

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          {filters.map(f => (
            <button key={f.v} type="button" aria-pressed={filter === f.v} onClick={() => { setFilter(f.v); setPage(1) }}
              className={`min-h-[44px] sm:min-h-[32px] px-3 py-1.5 text-xs rounded-lg transition-colors ${
                filter === f.v ? 'bg-accent-cyan/20 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] border border-accent-cyan/40'
                                : 'bg-[color:var(--luxe-surface-hi)] hover:bg-surface-2 text-ink-2 border border-transparent'
              }`}>
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {!selectMode ? (
            <>
              <span className="text-[11px] text-ink-3">
                {data.total > 0 ? `${data.total} video${data.total === 1 ? '' : 's'}` : ''}
              </span>
              {data.items.length > 0 && (
                <Button size="small" onClick={() => setSelectMode(true)}>Select</Button>
              )}
            </>
          ) : (
            <>
              <span className="text-[11px] text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]">
                {selectedIds.size} selected
              </span>
              <Button size="small" onClick={allOnPageSelected ? clearSelection : selectAllOnPage}>
                {allOnPageSelected ? 'Clear' : 'Select all on page'}
              </Button>
              <Button size="small" danger
                disabled={selectedIds.size === 0}
                loading={bulkDeleting}
                icon={<DeleteOutlined />}
                onClick={askDeleteSelected}>
                Delete ({selectedIds.size})
              </Button>
              <Button size="small" type="text" onClick={() => setSelectMode(false)}>
                Cancel
              </Button>
            </>
          )}
        </div>
      </div>

      {loading && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="rounded-xl overflow-hidden border border-line">
              <div className="aspect-[9/16] bg-surface-2/60 motion-safe:animate-pulse" />
              <div className="p-2.5 space-y-1.5 bg-surface-1/40">
                <div className="h-3 w-full rounded bg-[color:var(--luxe-surface-hi)] motion-safe:animate-pulse" />
                <div className="h-3 w-2/3 rounded bg-[color:var(--luxe-surface-hi)] motion-safe:animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && loadError && (
        <EmptyState icon={<AppstoreOutlined />} title="Couldn't load your videos" hint={loadError}
          action={<Button size="large" onClick={() => setInternalReload(n => n + 1)}>Try again</Button>} />
      )}

      {!loading && !loadError && data.items.length === 0 && (
        <EmptyState
          icon={<AppstoreOutlined />}
          title={filter !== 'all' ? `No videos yet for ${filters.find(f => f.v === filter)?.label}` : 'No videos yet'}
          hint="Generated videos appear here with thumbnails the moment a render finishes."
          example={'Try: "cinematic drone shot over a misty coastline"'}
        />
      )}

      {!loading && data.items.length > 0 && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {data.items.map(item => (
              <LibraryCard
                key={item.videoId}
                video={item}
                onClick={() => setSelected(item)}
                onDelete={askDelete}
                selectMode={selectMode}
                isSelected={selectedIds.has(item.videoId)}
                onToggleSelect={toggleSelect}
              />
            ))}
          </div>

          {data.pages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-3">
              <Button
                icon={<LeftOutlined />}
                disabled={page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}>
                Prev
              </Button>
              <span className="text-xs text-ink-2">
                Page <span className="text-ink-1 font-semibold">{data.page}</span> of {data.pages}
              </span>
              <Button
                disabled={page >= data.pages}
                onClick={() => setPage(p => Math.min(data.pages, p + 1))}>
                Next <RightOutlined />
              </Button>
            </div>
          )}
        </>
      )}

      <Modal open={!!selected} onCancel={() => setSelected(null)} footer={null} title="Video"
        centered width={520} destroyOnHidden>
        {selected && (
          <>
            <VideoCard video={selected} label={`via ${selected.provider}`}
              tone={selected.provider === 'zsky' ? 'cyan' : 'pink'} />
            <div className="mt-3 flex items-center justify-between gap-2">
              <Link to={`/ai/video/${encodeURIComponent(selected.videoId)}`} className="inline-flex min-h-[44px] items-center text-sm text-ink-2 underline underline-offset-4">Job page</Link>
              <Button size="large" icon={<DownloadOutlined />}
                onClick={() => saveVideo(resolveVideoUrl(selected.videoUrl), `${selected.videoId}.mp4`).catch((e) => notice.error(e.message))}>
                Save MP4
              </Button>
            </div>
          </>
        )}
      </Modal>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────
const AIVideo = () => {
  const [today, setToday] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)
  // Active tab is mirrored to the URL (?tab=cinema) so links + browser
  // back-button work intuitively. Default to 'generate' when nothing
  // is in the URL.
  const [searchParams, setSearchParams] = useSearchParams()
  const activeKey = ['generate', 'jobs', 'library', 'cinema', 'cinema-library', 'combine'].includes(searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'generate'
  const onTabChange = (k) => {
    const next = new URLSearchParams(searchParams)
    if (k === 'generate') next.delete('tab')
    else next.set('tab', k)
    setSearchParams(next, { replace: false })
    // Bump the shared refreshKey so the newly-active card re-fetches its
    // list. Without this, deleting in Combine and switching to Cinema
    // Library would leave the old (now-stale) disk-stats / counts
    // sitting until the user manually hits Refresh.
    setRefreshKey(k => k + 1)
  }

  useEffect(() => {
    getTodayVideo().then(({ data }) => setToday(data))
  }, [])

  const onCompleted = () => setRefreshKey(k => k + 1)

  return (
    <div className="relative min-h-screen bg-bg text-ink-1">
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />
      <div className="relative overflow-hidden">
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 page-top pb-8 min-w-0">
          <div className="eyebrow mb-3 inline-flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-accent motion-safe:animate-pulse" />
            {activeKey.startsWith('cinema') ? 'Studio · Multi-shot orchestrator · 5090' : 'Studio · Multi-provider · 5090'}
          </div>
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-semibold tracking-tight leading-tight text-ink-1 mb-2 break-words">
            {activeKey.startsWith('cinema')
              ? <>Cinema · <span className="serif-accent text-grad">multi-shot</span></>
              : <>Prompt to <span className="serif-accent text-grad">motion</span></>}
          </h1>
          <p className="text-ink-2 text-[15px] sm:text-base max-w-xl leading-relaxed">
            {activeKey.startsWith('cinema')
              ? 'One master prompt becomes a shot list, each shot is rendered, then stitched into one film.'
              : 'Type a prompt, get a Reel-style video. ZSky answers in about a minute. Studio Turbo and Studio Max render on my own RTX 5090.'
            }
          </p>
        </div>
      </div>

      <div className={`max-w-6xl mx-auto px-4 sm:px-6 pb-24 min-w-0 ${TOUCH}`}>
        <Tabs
          activeKey={activeKey}
          onChange={onTabChange}
          size="large"
          items={[
            {
              key: 'generate',
              label: <span><ThunderboltOutlined /> Generate</span>,
              children: <GenerateTab today={today} setToday={setToday} onJobCompleted={onCompleted} />,
            },
            {
              key: 'library',
              label: <span><AppstoreOutlined /> Library</span>,
              children: <LibraryTab refreshKey={refreshKey} />,
            },
            {
              key: 'cinema',
              label: <span><VideoCameraOutlined /> Cinema</span>,
              children: (
                <Suspense fallback={
                  <div className="py-10 flex items-center justify-center text-ink-3 text-sm">
                    Loading Cinema…
                  </div>
                }>
                  <Cinema embedded view="planner" refreshKey={refreshKey} />
                </Suspense>
              ),
            },
            {
              key: 'cinema-library',
              label: <span><VideoCameraOutlined /> Cinema Library</span>,
              children: (
                <Suspense fallback={
                  <div className="py-10 flex items-center justify-center text-ink-3 text-sm">
                    Loading Cinema Library…
                  </div>
                }>
                  <Cinema embedded view="library" refreshKey={refreshKey} />
                </Suspense>
              ),
            },
            {
              key: 'combine',
              label: <span><ToolOutlined /> Combine</span>,
              children: <VideoCombiner refreshKey={refreshKey} />,
            },
            {
              key: 'jobs',
              label: <span><InfoCircleOutlined /> Jobs</span>,
              children: <JobsTab refreshKey={refreshKey} />,
            },
          ]}
        />
      </div>
    </div>
  )
}

// ── Image Studio library picker ─────────────────────────────────────
// Opens from the "From Library" button next to the source-image
// Upload control. Shows tiles from /api/image-enhance/list. Vault items
// are only included when the user has a Vault token (the BE downgrades
// visibility to 'public' otherwise); each tile carries its vault flag
// so picking a Vault image marks sourceIsVault=true on the parent,
// which propagates to the generated video.
function LibraryPickerModal({ open, onClose, onPick }) {
  const [tab, setTab] = useState('public')        // 'public' | 'vault' | 'all'
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState(null)
  const hasVault = !!getVaultToken()

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setLoading(true)
    setErr(null)
    listEnhancedImages({ status: 'completed', visibility: tab, limit: 48 })
      .then(({ data, error }) => {
        if (cancelled) return
        setLoading(false)
        if (error) { setErr(error); setItems([]); return }
        setItems(Array.isArray(data?.items) ? data.items : [])
      })
    return () => { cancelled = true }
  }, [open, tab])

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      title="Pick an image from your library"
      width={920}
      centered
    >
      <div className='space-y-3'>
        <Tabs
          activeKey={tab}
          onChange={setTab}
          items={[
            { key: 'public', label: <span className='inline-flex items-center gap-1.5'><GlobalOutlined /> Public</span> },
            ...(hasVault ? [
              { key: 'vault', label: <span className='inline-flex items-center gap-1.5'><LockOutlined /> Vault</span> },
              { key: 'all',   label: 'All' },
            ] : []),
          ]}
        />
        {!hasVault && (
          <p className='text-[11px] text-ink-3 inline-flex items-center gap-1.5'>
            <LockOutlined /> Vault images are hidden — unlock the Vault on the Image Studio page first to see your private items here.
          </p>
        )}
        {err && <Alert type='error' showIcon title={err} className='!mb-1' />}
        {loading && <p className='text-xs text-ink-3'>Loading…</p>}
        {!loading && !err && !items.length && (
          <p className='text-xs text-ink-3 py-6 text-center'>No images in this tab yet.</p>
        )}
        <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[60vh] overflow-y-auto'>
          {items.map(item => {
            const url = item.outputUrl || item.sourceUrl
            if (!url) return null
            const isVault = item.vault === 1 || item.vault === true
            return (
              <button
                key={item.imageId || url}
                type='button'
                onClick={() => onPick(item)}
                aria-label={`Use image: ${(item.prompt || 'untitled').slice(0, 60)}`}
                className='group relative aspect-square rounded-lg overflow-hidden border border-line-strong hover:border-accent transition-colors'
              >
                <img src={url} alt='' className='w-full h-full object-cover' onError={(e) => { e.currentTarget.style.opacity = 0.2 }} />
                {isVault && (
                  <span className='absolute top-1 right-1 text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded-lg bg-accent text-accent-ink inline-flex items-center gap-1'>
                    <LockOutlined /> Vault
                  </span>
                )}
                <span className='absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent text-[10px] px-2 py-1 text-ink-2 opacity-0 group-hover:opacity-100 transition-opacity truncate'>
                  {(item.prompt || '').slice(0, 60) || 'pick'}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </Modal>
  )
}

export default AIVideo
