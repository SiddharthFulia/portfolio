import { useState, useEffect, useRef, lazy, Suspense } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Input, Select, Tabs, Modal, Upload } from 'antd'

import { notice } from '../lib/notice'
import { pollBeside, sseSupported, watchJob, watchJobEvents } from '../lib/jobWatcher'
// Cinema lives inside this page as a tab. Lazy-loaded so the Cinema
// bundle only ships when the user actually opens the tab.
const Cinema = lazy(() => import('./Cinema'))
import {
  VideoCameraOutlined, ThunderboltOutlined, CopyOutlined, CheckOutlined,
  DownloadOutlined, ReloadOutlined, LinkOutlined, AppstoreOutlined,
  PlayCircleOutlined, CaretRightOutlined, BulbOutlined,
  GlobalOutlined, LockOutlined, PictureOutlined,
} from '@ant-design/icons'
import {
  generateVideo, getJobStatus, getTodayVideo, listVideos, deleteVideo, videoBulkAction,
  uploadSourceImage, listJobs, listEnhancedImages,
} from '../api/ai'
import { getVaultToken } from '../components/VaultGate'
import { UploadOutlined } from '@ant-design/icons'
import { DeleteOutlined } from '@ant-design/icons'
import PromptHelper from '../components/PromptHelper'
import useQueryState from '../hooks/useQueryState'
import { useWorkerBusy } from '../hooks/useWorkerStatus'
import { workerForProvider } from '../lib/workerStatus'
import { AutoLoad, Bone, Button, WorkerPulse, WorkerPanel, useAutoLoad } from '../components/ui'
import VideoCombiner from '../components/aiVideo/VideoCombiner'
import StudioTheme from '../components/aiVideo/StudioTheme'
import RenderStatus from '../components/aiVideo/RenderStatus'
import Monitor, { MonitorClip } from '../components/aiVideo/Monitor'
import { Choice, Field, ShapePick, SwitchRow } from '../components/aiVideo/fields'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import EmptyState from '../components/redesign/studio/EmptyState'
import saveVideo from '../components/aiVideo/saveVideo'
import { bulk } from '../lib/bulk'
import { TOUCH } from '../components/aiVideo/touch'
import { Result } from '../components/redesign/motion'
import { useLenis } from '../components/redesign/motion/SmoothScroll'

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
    desc: 'Runs in the cloud',
    time: '60 to 90 seconds',
  },
  {
    id: 'worker',
    label: 'GPU Worker',
    desc: 'ComfyUI on Lightning',
    time: 'a few minutes',
    disabled: true, // not running at the moment, so not offered
  },
  {
    id: 'optimized',
    label: 'Studio Turbo',
    desc: 'Tuned for speed',
  },
  {
    id: 'local',
    label: 'Studio Max',
    desc: 'Pick the model',
    time: 'one minute, longer with the big models',
  },
]

// Model options per provider. Each option gets a 2-line render: name + tagline.
const modelOpt = (value, name, tagline, disabled = false) => ({
  value,
  name,
  disabled,
  search: `${name} ${tagline}`,
  label: (
    <div className="leading-tight py-0.5">
      <div className="text-sm">{name}</div>
      <div className="text-[13px] text-ink-2">{tagline}</div>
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
    label: 'Preview',
    desc: 'LTX, 8 steps',
    target: '15 s',
    time: '10 to 25 seconds',
  },
  {
    id: 'balanced',
    label: 'Balanced',
    desc: 'Wan 2.2, 14 steps',
    target: '1 min',
    time: '30 to 90 seconds',
  },
  {
    id: 'quality',
    label: 'Quality',
    desc: 'Hunyuan, 16 steps',
    target: '30 min',
    time: 'half an hour',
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

const SHAPES = [
  { key: '9:16', label: 'Reel' },
  { key: '16:9', label: 'Wide' },
  { key: '1:1', label: 'Square' },
]

// Clips this studio made, one per shape, to show the frame until there is a render.
const clip = (name, prompt, file = name) => ({ src: `/media/showreel/${file}.webm`, poster: `/media/showreel/${name}.webp`, prompt })
const SAMPLES = {
  '9:16': clip('panda', 'panda eating bamboo, shallow depth of field, soft natural light, close-up, gentle chewing motion'),
  '16:9': clip('samurai-walk', 'samurai walks forward, slow dolly follows, misty trees occlude frame', 'samurai-walk.sm'),
  '1:1': clip('surfer', 'Surfer paddles out to sea at sunrise, silhouetted against vibrant orange sky, low-angle wide shot, warm lighting.', 'surfer.sm'),
}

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

const PROVIDER_NAME = { zsky: 'ZSky', optimized: 'Studio Turbo', local: 'Studio Max', worker: 'GPU Worker' }

// The finished video as a player, with what it was asked for.
const VideoCard = ({ video, fresh = false }) => {
  if (!video?.videoUrl) return null
  const url = resolveVideoUrl(video.videoUrl)
  const aspect = video.aspectRatio || (video.width && video.height ? `${video.width}:${video.height}` : '16:9')
  return (
    <div>
      <Monitor aspect={aspect} marks={false}
        left={PROVIDER_NAME[video.provider] || video.provider || 'Video'}
        right={[aspect.length < 6 && aspect, video.duration && `${video.duration} s`].filter(Boolean).join(', ')}
        media={
          <Result on={fresh && url} how="letterbox">
            <video key={url} src={url} poster={thumbFromVideo(url, { width: 800, startOffset: 0 }) || undefined} controls playsInline loop autoPlay={fresh} muted={fresh} />
          </Result>
        } />
      {video.prompt && <p className="mt-4 line-clamp-4 text-[15px] leading-relaxed text-ink-1" title={video.prompt}>{video.prompt}</p>}
      {video.caption && (
        <p className="mt-3 whitespace-pre-line border-l-2 border-accent pl-3 text-sm leading-relaxed text-ink-2">{video.caption}</p>
      )}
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
  const [copied, setCopied] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [logsPaused, setLogsPaused] = useState(false)
  const [watching, setWatching] = useState(false) // the latest video as a player
  const [missing, setMissing] = useState('')
  const [link, setLink] = useState('') // a picture address while it is typed
  const promptBox = useRef(null)
  const preview = useRef(null)
  const showRender = useRef(false)
  const lenis = useLenis()
  const jobWorker = workerForProvider(job?.provider || provider)
  useWorkerBusy(loading && job?.status === 'processing', `${job?.logs?.length}${job?.progressMessage}`, jobWorker)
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

  const copyCaption = (of) => {
    if (!of?.caption) return
    navigator.clipboard?.writeText(of.caption).then(
      () => { setCopied(true); setTimeout(() => setCopied(false), 1800) },
      () => notice.error('Copy was blocked by the browser'),
    )
  }

  const downloadVideo = (of) => {
    if (!of?.videoUrl) return
    saveVideo(resolveVideoUrl(of.videoUrl), `${of.videoId || 'ai-video'}.mp4`)
      .catch((e) => notice.error(e.message))
  }

  const isPolicy = error && /safety filter|flagged|rephrasing|prompt was/i.test(error)

  const caps = CAPABILITIES[provider] || {}
  const modelCaps = provider === 'local' ? MODEL_CAPS[model] : null
  const needsPrompt = modelCaps?.prompt !== false
  const imageRequired = !!modelCaps?.imageRequired
  const showImage = caps.imageUrl && (!modelCaps || modelCaps.i2v)
  const onOwnGpu = provider === 'local' || provider === 'optimized'
  const shown = video || (watching ? today : null)
  const todayThumb = today?.videoUrl && thumbFromVideo(resolveVideoUrl(today.videoUrl), { width: 320 })
  const sample = SAMPLES[aspectRatio] || SAMPLES['9:16']

  const takeLink = (text) => {
    const url = text.trim()
    setLink(/^https?:\/\/\S+$/i.test(url) ? '' : url)
    if (/^https?:\/\/\S+$/i.test(url)) { setImageUrl(url); setMissing('') }
  }

  // Says what is missing next to the button and puts the cursor there.
  const start = () => {
    if (needsPrompt && !prompt.trim()) { setMissing('First write what should happen.'); promptBox.current?.focus(); return }
    if (imageRequired && !imageUrl.trim()) { setMissing('This model needs a picture to start from.'); return }
    setMissing(''); setWatching(false)
    showRender.current = true
    generate()
  }

  // On a phone the monitor is far below the button: go there once the render starts.
  useEffect(() => {
    if (!loading || !showRender.current) return undefined
    showRender.current = false
    const id = setTimeout(() => {
      const el = preview.current
      if (!el || el.getBoundingClientRect().top < window.innerHeight * 0.6) return
      if (lenis) lenis.scrollTo(el)
      else el.scrollIntoView()
    }, 60)
    return () => clearTimeout(id)
  }, [loading, lenis])

  const generateButton = (
    <Button variant="primary" className="vs-go w-full sm:ml-auto sm:w-auto" onClick={start} loading={loading} icon={<ThunderboltOutlined />}>
      {loading ? 'Generating…' : 'Generate video'}
    </Button>
  )
  const hint = (
    <p role="status" className={missing ? 'font-semibold text-accent' : 'text-ink-2'}>
      {missing || `Usually ready in ${provider === 'optimized' ? OPTIMIZED_MODES.find(m => m.id === optimizedMode)?.time : PROVIDERS.find(p => p.id === provider)?.time}.`}
    </p>
  )

  return (
    <>
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:gap-x-8">
      <div className="min-w-0">
        <section className="vs-panel" aria-label="New video">
          {needsPrompt ? (
            <div className="vs-part vs-write">
              <Input.TextArea ref={promptBox} value={prompt} onChange={e => { setPrompt(e.target.value); setMissing('') }}
                aria-label="Describe your video"
                placeholder="A panda eating bamboo, close up, soft morning light"
                className="vs-prompt" variant="borderless"
                autoSize={{ minRows: 3, maxRows: 7 }} maxLength={400} />
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button size="large" variant="tonal" className="flex-1 sm:flex-none" icon={<BulbOutlined />} onClick={() => setHelperOpen(true)}>
                  Help me write
                </Button>
                <Select
                  size="large" showSearch allowClear
                  aria-label="Saved prompts"
                  placeholder="Saved prompts"
                  className="min-w-0 flex-1 sm:w-44 sm:flex-none"
                  value={PROMPT_PRESETS.includes(prompt) ? prompt : undefined}
                  onChange={(value) => { setPrompt(value || ''); setMissing('') }}
                  options={PROMPT_PRESETS.map(presetText => ({ value: presetText, label: presetText }))}
                  filterOption={(input, option) =>
                    (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                  }
                  popupMatchSelectWidth={false}
                />
                {generateButton}
              </div>
              <div className="mt-3 flex min-h-[24px] items-center justify-between gap-4 text-sm">
                {hint}
                <span className="shrink-0 tabular-nums text-ink-2">{prompt.length} / 400</span>
              </div>
            </div>
          ) : (
            <div className="vs-part">
              <p className="text-lg font-semibold text-ink-1">SVD-XT moves a picture on its own</p>
              <p className="mt-1 text-[15px] leading-relaxed text-ink-2">It takes no prompt. Choose the picture below.</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">{generateButton}{hint}</div>
            </div>
          )}

          <div className="vs-part space-y-5">
            <div data-mo-tabs="frame" role="group" aria-label="Where it is made" className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {PROVIDERS.filter(p => !p.disabled).map(p => {
                const gpu = workerForProvider(p.id)
                return (
                  <button key={p.id} type="button" onClick={() => setProvider(p.id)} aria-pressed={provider === p.id} className="vs-pick">
                    <span className="block text-base font-semibold text-ink-1">{p.label}</span>
                    <span className="mt-0.5 block text-sm leading-snug text-ink-2">{p.desc}</span>
                    {gpu && <WorkerPulse source={gpu} className="mt-2.5" />}
                  </button>
                )
              })}
            </div>

            {provider === 'local' && (
              <div className="mo-unfold grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,13rem)]">
                <Field label="Model">
                  <Select size="large" value={model} onChange={pickModel} className="w-full"
                    popupMatchSelectWidth={false}
                    showSearch={{ optionFilterProp: 'search' }}
                    aria-label="Model"
                    placeholder="Search model…"
                    optionLabelProp="name"
                    options={MODELS_BY_PROVIDER.local} />
                </Field>
                <Field label="Steps">
                  <Select size="large" value={steps} onChange={setSteps} className="w-full"
                    aria-label="Steps"
                    popupMatchSelectWidth={false}
                    options={[
                      { value: 20, label: '20, fast' },
                      { value: 25, label: '25, SVD default' },
                      { value: 30, label: '30, default' },
                      { value: 40, label: '40, sharper' },
                      { value: 50, label: '50, slow, best quality' },
                    ]} />
                </Field>
              </div>
            )}

            {provider === 'optimized' && (
              <Field group label="Speed" note="Sets the model and the steps" className="mo-unfold">
                <div data-mo-tabs="frame" role="group" aria-label="Speed" className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {OPTIMIZED_MODES.map(m => (
                    <button key={m.id} type="button" onClick={() => setOptimizedMode(m.id)} aria-pressed={optimizedMode === m.id} className="vs-pick">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="text-[15px] font-semibold text-ink-1">{m.label}</span>
                        <span className="text-sm tabular-nums text-ink-1">{m.target}</span>
                      </span>
                      <span className="mt-0.5 block text-sm leading-snug text-ink-2">{m.desc}</span>
                    </button>
                  ))}
                </div>
              </Field>
            )}
          </div>

          {showImage && (
            <div className="vs-part">
              <Field group label="Start from a picture" note={imageRequired ? 'This model needs one' : 'Optional'}>
                {imageUrl ? (
                  <div className="flex items-center gap-4">
                    <img src={imageUrl} alt="The picture your video starts from"
                      className="h-16 w-16 shrink-0 rounded-2xl object-cover"
                      onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-ink-1" title={imageUrl}>{imageUrl.split('/').pop()}</p>
                      {sourceIsVault && (
                        <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-ink-2"><LockOutlined /> From the Vault, so the video goes there too</p>
                      )}
                    </div>
                    <Button size="large" onClick={() => { setImageUrl(''); setSourceIsVault(false) }}>Remove</Button>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <Upload
                      accept="image/*,.heic,.heif"
                      showUploadList={false}
                      beforeUpload={(file) => { setSourceIsVault(false); return handleImageUpload(file) }}>
                      <Button size="large" icon={<UploadOutlined />} loading={uploadingImage}>
                        {uploadingImage ? 'Uploading' : 'Upload'}
                      </Button>
                    </Upload>
                    <Button size="large" onClick={() => setLibraryOpen(true)} icon={<PictureOutlined />}>
                      From library
                    </Button>
                    <Input size="large" value={link} className="min-w-[12rem] flex-1"
                      aria-label="Picture link"
                      onChange={e => setLink(e.target.value)}
                      onPaste={e => { e.preventDefault(); takeLink(e.clipboardData.getData('text')) }}
                      onPressEnter={() => takeLink(link)} onBlur={() => takeLink(link)}
                      placeholder="or paste a link" />
                  </div>
                )}
              </Field>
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
            </div>
          )}

          <div className="vs-part flex flex-wrap gap-x-4 gap-y-5 sm:gap-x-7">
            <Field group label="Shape" className="w-full sm:w-auto">
              <ShapePick value={aspectRatio} onChange={setAspectRatio} options={SHAPES} />
            </Field>
            <Field group label="Length">
              <Choice label="Length" value={duration} onChange={setDuration} options={[5, 7, 10].map(s => ({ key: s, label: `${s} s` }))} />
            </Field>
            <Field group label="Quality">
              <Choice label="Quality" value={resolution} onChange={setResolution} options={['720p', '1080p']} />
            </Field>
            {caps.style && (
              <Field label="Style" className="w-full sm:w-44">
                <Select size="large" value={style} onChange={setStyle} className="w-full"
                  aria-label="Style"
                  popupMatchSelectWidth={false}
                  options={[
                    { value: 'cinematic', label: 'Cinematic' },
                    { value: 'realistic', label: 'Realistic' },
                    { value: 'anime', label: 'Anime' },
                    { value: '3d render', label: '3D render' },
                    { value: 'cyberpunk', label: 'Cyberpunk' },
                    { value: 'oil painting', label: 'Oil painting' },
                  ]} />
              </Field>
            )}
          </div>

          <div className="vs-part !py-3 grid gap-x-10 sm:grid-cols-2">
            {caps.audio && <SwitchRow label="Sound" checked={audio} onChange={setAudio} />}
            {onOwnGpu && <SwitchRow label="Background music" note="Adds 10 to 30 seconds" checked={withMusic} onChange={setWithMusic} />}
            <SwitchRow label="Write a caption for it" checked={withCaption} onChange={setWithCaption} />
            {onOwnGpu && withMusic && (
              <div className="mo-unfold pb-3 sm:col-span-2">
                <Input.TextArea
                  value={musicPrompt} onChange={e => setMusicPrompt(e.target.value)}
                  aria-label="Describe the music"
                  autoSize={{ minRows: 2, maxRows: 4 }}
                  placeholder="Slow cellos, hopeful, building up. Left empty, it follows the video prompt."
                  maxLength={400}
                />
              </div>
            )}
          </div>

        </section>

      </div>

      {/* The monitor: the frame you are setting up, then the render, then the video */}
      <div ref={preview} className="min-w-0 scroll-mt-28 lg:row-span-2">
        <div className="space-y-4 lg:sticky lg:top-28">
          {!loading && error && (
            <div role="alert" className="mo-unfold rounded-[22px] bg-accent-rose/10 p-5">
              <p className="text-base font-semibold text-ink-1">{isPolicy ? 'This prompt was refused' : 'That did not work'}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-1 break-words">{error}</p>
              <Button size="large" className="mt-3" icon={<ReloadOutlined />} onClick={generate}>Try again</Button>
            </div>
          )}

          {/* After "Stop watching": follow it again, or open its own page, which survives a refresh. */}
          {!loading && job && !video && !error && (
            <div className="mo-unfold rounded-[22px] bg-accent-cyan/10 p-5">
              <p className="text-base font-semibold text-ink-1">Your video is still being made</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-1">You stopped watching. The job goes on without this page.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="large" variant="primary" onClick={resumeWatching} icon={<CaretRightOutlined />}>Watch again</Button>
                <Button size="large" onClick={openJobDetail}>Open its page</Button>
              </div>
            </div>
          )}

          {loading ? (
            <>
              <RenderStatus
                worker={jobWorker}
                aspect={job?.aspectRatio || aspectRatio}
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
                onTogglePause={onOwnGpu ? () => setLogsPaused(p => !p) : undefined}
              />
              {(job?.jobId || job?.videoId) && (
                <div>
                  <div className="grid grid-cols-2 gap-2">
                    <Button size="large" onClick={cancel}>Stop watching</Button>
                    <Button size="large" onClick={openJobDetail}>Open its page</Button>
                  </div>
                  <p className="mt-2 text-center text-[13px] text-ink-2">It keeps rendering when you stop watching.</p>
                </div>
              )}
            </>
          ) : shown ? (
            <>
              <VideoCard video={shown} fresh={!!video} />
              <div className="flex flex-wrap gap-2">
                <Button size="large" onClick={() => downloadVideo(shown)} icon={<DownloadOutlined />}>Save MP4</Button>
                {shown.caption && (
                  <Button size="large" onClick={() => copyCaption(shown)} icon={copied ? <CheckOutlined className="mo-pop" /> : <CopyOutlined />}>
                    {copied ? 'Copied' : 'Copy caption'}
                  </Button>
                )}
                <Button size="large" variant="subtle" href={resolveVideoUrl(shown.videoUrl)} target="_blank" rel="noreferrer" icon={<LinkOutlined />}>Open file</Button>
                {watching && <Button size="large" variant="subtle" onClick={() => setWatching(false)}>Back to the frame</Button>}
              </div>
            </>
          ) : (
            <Monitor
              aspect={aspectRatio}
              left={`${SHAPES.find(s => s.key === aspectRatio)?.label || ''} ${aspectRatio}`}
              right={`${duration} s, ${resolution}`}
              media={imageUrl && showImage
                ? <img key={imageUrl} src={imageUrl} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />
                : <MonitorClip key={sample.src} src={sample.src} poster={sample.poster} />}
            >
              {!(imageUrl && showImage) && (
                <div className="mon-note">
                  <p className="min-w-0 text-[15px] leading-snug">{sample.prompt}</p>
                  {needsPrompt && prompt !== sample.prompt && (
                    <Button size="large" aria-label="Use this prompt" className="glass shrink-0 !border-0 !text-white" onClick={() => { setPrompt(sample.prompt); setMissing('') }}>Use it</Button>
                  )}
                </div>
              )}
            </Monitor>
          )}

          {!loading && !shown && today?.videoUrl && (
            <button type="button" onClick={() => setWatching(true)} className="vs-latest group">
              <span className="vs-latest-pic">
                {todayThumb ? <img src={todayThumb} alt="" loading="lazy" decoding="async" /> : <video src={resolveVideoUrl(today.videoUrl)} preload="metadata" muted playsInline />}
                <PlayCircleOutlined className="vs-latest-play" />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold text-ink-1">Watch the latest video</span>
                <span className="mt-0.5 line-clamp-2 text-sm leading-snug text-ink-2">{today.prompt}</span>
              </span>
            </button>
          )}
        </div>
      </div>

      <div className="vs-panel vs-part self-start">
        <WorkerPanel size="md"
          online="It picks up a video the moment you send it."
          working="It is on a job now. A new video starts after it."
          offline="You can still send a video. It waits in line and starts when the 5090 is back. ZSky doesn't need it." />
        <p className="mt-3 max-w-[62ch] text-sm leading-relaxed text-ink-2">
          Studio Turbo and Studio Max run on this card, in my home studio. It is held at {`${import.meta.env.VITE_GPU_POWER_LIMIT_W || 525} W`} to
          stay cool, and its progress streams to this page.
        </p>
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
          <div className={`absolute top-2 left-2 max-w-[calc(100%-4rem)] break-words px-2 py-0.5 rounded-lg text-[9px] font-bold uppercase tracking-wider ${provColor} text-accent-ink`}>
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
          <p className="text-xs text-ink-2 line-clamp-2 break-words leading-snug min-h-[2.4em]" title={video.prompt}>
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
        <p className="text-xs text-ink-2 line-clamp-2 break-words leading-snug min-h-[2.4em]" title={job.prompt}>
          {job.prompt || '(no prompt)'}
        </p>
        <div className="flex items-center justify-between text-[10px] text-ink-3 font-mono">
          <span>{job.model || '?'} · {job.duration ?? '?'}s · {job.resolution}</span>
          <span>{ago}</span>
        </div>
        {job.status === 'failed' && errShort && (
          <p className="text-[10px] text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] font-mono line-clamp-2 break-words pt-1 border-t border-accent-rose/20" title={errShort}>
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

const isLiveJob = (j) => j.status === 'queued' || j.status === 'processing'
const jobKey = (j) => `${j.src}-${j.videoId}`

const JobsTab = ({ refreshKey }) => {
  const [statusFilter, setStatusFilter] = useQueryState('jobStatus', 'all', { allowed: ['all', 'queued', 'processing', 'completed', 'failed'] })
  // Multi-select state for bulk delete. Set of videoIds; reset on
  // filter / refresh change.
  const [selected, setSelected] = useState(new Set())
  const [bulkActing, setBulkActing] = useState(false)
  // Consecutive list-refresh failures — one friendly message at 5 instead
  // of failing silently forever; resets on the next successful refresh.
  const listFailsRef = useRef(0)
  const feed = useAutoLoad({
    key: statusFilter, id: jobKey, size: 24, live: isLiveJob, again: refreshKey, remember: 'video jobs',
    load: async ({ page, limit }) => {
      const { data, error } = await listJobs({ status: statusFilter, page, limit })
      listFailsRef.current = error ? listFailsRef.current + 1 : 0
      if (listFailsRef.current === 5) notice.error("Can't reach the server — retrying in the background.")
      return error ? { error } : { items: data.items, total: data.total, meta: data.counts }
    },
  })
  const { items, meta: counts, refresh } = feed

  useEffect(() => { setSelected(new Set()) }, [statusFilter, refreshKey])

  // The rows are gone from the server: from the list and the selection too.
  const forget = (vids) => {
    const gone = new Set(vids)
    feed.remove(items.filter(j => gone.has(j.videoId)).map(jobKey))
    setSelected(prev => new Set([...prev].filter(v => !gone.has(v))))
    refresh() // for the counts on the filters
  }

  const toggleSelect = (vid) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(vid)) next.delete(vid); else next.add(vid)
      return next
    })
  }
  const allSelected = items.length > 0 && selected.size === items.length
  const selectAll = () => setSelected(new Set(allSelected ? [] : items.map(j => j.videoId)))
  const onBulkDelete = () => {
    if (selected.size === 0) return
    const ids = Array.from(selected)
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
        const { data: resp, error, done } = await bulk(videoBulkAction, 'delete', ids)
        setBulkActing(false)
        forget(done)
        if (error) { notice.error(`Bulk delete failed: ${error}`); return }
        notice.success(`${resp?.affected ?? ids.length} job(s) deleted`)
      },
    })
  }

  // Auto-refresh ONLY if there are active (queued/processing) jobs — otherwise
  // idle. When SSE is available we also subscribe to each loaded active job's
  // event stream and refresh (debounced) on every event — the fast interval
  // relaxes from 4s → 20s and stays only as a safety net.
  const hasActive = (counts?.queued || 0) + (counts?.processing || 0) > 0
  const liveIds = items.filter(isLiveJob).map(j => j.videoId || j.jobId).join(' ')
  useEffect(() => {
    if (!hasActive) return undefined
    const load = () => refresh({ quiet: true })
    let pingId = null
    const ping = () => {
      if (pingId) clearTimeout(pingId)
      pingId = setTimeout(load, 300)
    }
    const subs = sseSupported() && liveIds
      ? liveIds.split(' ').map(id => watchJobEvents(id, ping)).filter(Boolean)
      : []
    const stopPoll = pollBeside(subs, load, 4000, 20000)
    return () => {
      stopPoll()
      if (pingId) clearTimeout(pingId)
      subs.forEach(stop => stop())
    }
  }, [hasActive, liveIds, refresh])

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
        forget([job.videoId])
      },
    })
  }

  const filters = [
    { key: 'all',        label: 'All',        count: counts ? (counts.queued + counts.processing + counts.completed + counts.failed) : undefined },
    { key: 'queued',     label: 'Queued',     count: counts?.queued },
    { key: 'processing', label: 'Processing', count: counts?.processing, hue: 'var(--cat-eng)' },
    { key: 'completed',  label: 'Completed',  count: counts?.completed },
    { key: 'failed',     label: 'Failed',     count: counts?.failed, hue: 'var(--rose)' },
  ]

  return (
    <div className="space-y-5">
      <CategoryRail small marks={false} label="Job status" unit={['job', 'jobs']} options={filters} value={statusFilter} onChange={(v) => setStatusFilter(v)} />

      {/* Multi-select action bar — only when there's at least one
          selected, so the bar doesn't clutter the page on a fresh
          load. "Select all" + bulk delete chip. */}
      {items.length > 0 && (
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={selectAll}
              className="min-h-[44px] sm:min-h-[32px] text-[11px] font-semibold px-3 py-1 rounded-lg border border-line hover:border-line-strong text-ink-2 inline-flex items-center gap-1">
              {allSelected ? '☐ Clear selection' : '☑ Select all'}
            </button>
            <span className="text-[10px] font-mono text-ink-3">
              {selected.size} selected · {items.length} loaded
            </span>
          </div>
          {selected.size > 0 && (
            <button onClick={onBulkDelete} disabled={bulkActing}
              className="mo-from-right min-h-[44px] sm:min-h-[32px] text-[11px] font-semibold px-3 py-1.5 rounded-lg border border-accent-rose/40 bg-accent-rose/10 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] hover:bg-accent-rose/20 inline-flex items-center gap-1.5 disabled:opacity-40">
              <DeleteOutlined /> Delete {selected.size} job{selected.size === 1 ? '' : 's'}
            </button>
          )}
        </div>
      )}

      {/* Cards grid */}
      <AutoLoad
        feed={feed} unit={['job', 'jobs']} first={6} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        skeleton={<><Bone className="aspect-video w-full !rounded-none" /><div className="space-y-2 p-3"><Bone className="h-3 w-1/3" /><Bone className="h-3 w-full" /><Bone className="h-3 w-2/3" /></div></>}
        empty={
          <EmptyState
            icon={<VideoCameraOutlined />}
            title={statusFilter === 'all' ? 'No jobs yet' : `No ${statusFilter} jobs yet`}
            hint="Start one in the Generate tab. Every job shows up here with live status."
            example={statusFilter === 'all' ? 'Try: "a slow dolly through a neon market at dusk"' : undefined}
          />
        }
      >
          {items.map(j => (
            <JobCard key={jobKey(j)} job={j}
              onDelete={requestDelete}
              checked={selected.has(j.videoId)}
              selecting={selected.size > 0}
              onToggleSelect={() => toggleSelect(j.videoId)} />
          ))}
      </AutoLoad>
    </div>
  )
}

const LibraryTab = ({ refreshKey }) => {
  const [filter, setFilter] = useQueryState('lane', 'all', { allowed: ['all', 'zsky', 'optimized', 'local', 'worker'] })
  const [selected, setSelected] = useState(null)
  const feed = useAutoLoad({
    key: filter, id: (v) => v.videoId, size: 24, again: refreshKey, remember: 'video library',
    load: async ({ page, limit }) => {
      const { data, error } = await listVideos({ page, limit, ...(filter !== 'all' && { provider: filter }) })
      return error ? { error } : { items: data.items, total: data.total }
    },
  })
  const { items, total } = feed
  // Multi-select state
  const [selectMode, setSelectMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState(() => new Set())
  const [bulkDeleting, setBulkDeleting] = useState(false)

  // Reset selection when leaving select mode or changing the filter
  useEffect(() => { if (!selectMode) setSelectedIds(new Set()) }, [selectMode])
  useEffect(() => { setSelectedIds(new Set()) }, [filter, refreshKey])

  const toggleSelect = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const selectAll = () => setSelectedIds(new Set(items.map(it => it.videoId)))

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
        const { data: resp, error, done } = await bulk(videoBulkAction, 'delete', ids)
        setBulkDeleting(false)
        feed.remove(done)
        if (error) { notice.error(`Delete failed: ${error}`); return }
        notice.success(`${resp?.affected ?? ids.length} video(s) deleted`)
        setSelectedIds(new Set())
        setSelectMode(false)
      },
    })
  }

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
        feed.remove(video.videoId)
      },
    })
  }

  // Library provider filters. 'optimized' and 'local' both run on the same
  // physical 5090, but the BE now persists the original FE provider on the
  // job's Cloudinary context so we can split them visually here.
  const filters = [
    { key: 'all',       label: 'All' },
    { key: 'zsky',      label: 'ZSky' },
    { key: 'optimized', label: 'Studio Turbo' },
    { key: 'local',     label: 'Studio Max' },
    { key: 'worker',    label: 'GPU Worker' },
  ]

  const allSelected = items.length > 0 && items.every(it => selectedIds.has(it.videoId))

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <CategoryRail small label="Made with" options={filters} value={filter} onChange={(v) => setFilter(v)} />
        <div className="flex items-center gap-2 flex-wrap">
          {!selectMode ? (
            <>
              <span className="text-[11px] text-ink-3">
                {total > 0 ? `${total} video${total === 1 ? '' : 's'}` : ''}
              </span>
              {items.length > 0 && (
                <Button size="small" onClick={() => setSelectMode(true)}>Select</Button>
              )}
            </>
          ) : (
            <>
              <span className="text-[11px] text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]">
                {selectedIds.size} selected
              </span>
              <Button size="small" onClick={allSelected ? clearSelection : selectAll}>
                {allSelected ? 'Clear' : 'Select all'}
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

      <AutoLoad
        feed={feed} how="photo" unit={['video', 'videos']} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3"
        skeleton={<><Bone className="aspect-[9/16] w-full !rounded-none" /><div className="space-y-1.5 p-2.5"><Bone className="h-3 w-full" /><Bone className="h-3 w-2/3" /></div></>}
        empty={
          <EmptyState
            icon={<AppstoreOutlined />}
            title={filter !== 'all' ? `No videos yet for ${filters.find(f => f.key === filter)?.label}` : 'No videos yet'}
            hint="Generated videos appear here with thumbnails the moment a render finishes."
            example={'Try: "cinematic drone shot over a misty coastline"'}
          />
        }
      >
            {items.map(item => (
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
      </AutoLoad>

      <Modal open={!!selected} onCancel={() => setSelected(null)} footer={null} title="Video"
        centered width={520} destroyOnHidden>
        {selected && (
          <>
            <VideoCard video={selected} />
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
const TABS = [
  { key: 'generate', label: 'Generate' },
  { key: 'library', label: 'Library' },
  { key: 'cinema', label: 'Cinema' },
  { key: 'cinema-library', label: 'Cinema Library' },
  { key: 'combine', label: 'Combine' },
  { key: 'jobs', label: 'Jobs' },
]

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
    <StudioTheme>
    <div className="relative min-h-screen bg-bg text-ink-1">
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />
      <header className="max-w-6xl mx-auto px-4 sm:px-6 page-top min-w-0 lg:flex lg:items-end lg:justify-between lg:gap-12">
        <h1 className="shrink-0 text-[clamp(2.5rem,5.4vw,4.25rem)] font-semibold tracking-tight leading-none text-ink-1">
          {activeKey.startsWith('cinema')
            ? <>One idea, many <span className="serif-accent text-grad">shots</span></>
            : <>Prompt to <span className="serif-accent text-grad">motion</span></>}
        </h1>
        <p className="mt-3 max-w-md text-base leading-relaxed text-ink-2 lg:mt-0 lg:pb-1">
          {activeKey.startsWith('cinema')
            ? 'Describe the film. It becomes a shot list, every shot is rendered and all of them are joined.'
            : 'Write a sentence, get a clip. Rendered in the cloud or on the RTX 5090 at my desk.'}
        </p>
      </header>

      <div className={`max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-24 min-w-0 ${TOUCH}`}>
        {/* antd keeps every opened tab mounted, so a render goes on being followed
            from the other tabs. Only its bar is replaced. */}
        <Tabs
          id="video"
          activeKey={activeKey}
          onChange={onTabChange}
          renderTabBar={() => (
            <CategoryRail kind="tabs" label="Video studio" panelId={`video-panel-${activeKey}`} options={TABS} value={activeKey} onChange={onTabChange} className="mb-6 sm:mb-8" />
          )}
          items={[
            {
              key: 'generate',
              label: 'Generate',
              children: <GenerateTab today={today} setToday={setToday} onJobCompleted={onCompleted} />,
            },
            {
              key: 'library',
              label: 'Library',
              children: <LibraryTab refreshKey={refreshKey} />,
            },
            {
              key: 'cinema',
              label: 'Cinema',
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
              label: 'Cinema Library',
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
              label: 'Combine',
              children: <VideoCombiner refreshKey={refreshKey} />,
            },
            {
              key: 'jobs',
              label: 'Jobs',
              children: <JobsTab refreshKey={refreshKey} />,
            },
          ]}
        />
      </div>
    </div>
    </StudioTheme>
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
  const hasVault = !!getVaultToken()
  const feed = useAutoLoad({
    key: open ? tab : null, id: (it) => it.imageId, size: 48,
    load: async ({ page, limit }) => {
      const { data, error } = await listEnhancedImages({ status: 'completed', visibility: tab, page, limit })
      return error ? { error } : { items: data?.items || [], total: data?.total }
    },
  })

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
        <div className='max-h-[60vh] overflow-y-auto' data-lenis-prevent>
        <AutoLoad
          feed={feed} how='photo' unit={['image', 'images']} first={12} className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3'
          skeleton={<Bone className='aspect-square w-full' />}
          empty={<p className='text-xs text-ink-3 py-6 text-center'>No images in this tab yet.</p>}
        >
          {feed.items.map(item => {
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
        </AutoLoad>
        </div>
      </div>
    </Modal>
  )
}

export default AIVideo
