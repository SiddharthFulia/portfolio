import { useState, useEffect, useRef, useCallback } from 'react'
import { detectObjects, checkFaceHealth } from '../../api/face'
import { Slider } from '../ui'
import { cssVar, onThemeChange } from '../redesign/theme'
import CameraPermission from './CameraPermission'
import { Arrive, Result, Roll, still } from '../redesign/motion'

const CLASS_EMOJIS = {
  person: '🧑', cat: '🐱', dog: '🐶', car: '🚗', bottle: '🍶', cup: '☕',
  'cell phone': '📱', laptop: '💻', book: '📖', chair: '🪑', tv: '📺',
  bicycle: '🚲', bird: '🐦', backpack: '🎒', clock: '🕐', scissors: '✂️',
  keyboard: '⌨️', mouse: '🖱️', 'potted plant': '🪴', remote: '📱',
  'wine glass': '🍷', 'teddy bear': '🧸', pizza: '🍕', banana: '🍌',
}
// Box colors come from the design-token category hues, resolved once per
// theme (canvas can't read CSS vars per draw cheaply).
const BOX_TOKEN_NAMES = ['--rose', '--cat-eng', '--cat-ai', '--cat-game', '--cat-sim', '--accent', '--cat-tool', '--fuchsia']

function GlassCard({ title, children, className = '' }) {
  return (
    <div className={`glass-surface rounded-card p-4 ${className}`}>
      {title && <div className='eyebrow font-mono text-[10px] mb-2'>{title}</div>}
      {children}
    </div>
  )
}

const ObjectDetect = () => {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const overlayRef = useRef(null)
  const streamRef = useRef(null)
  const pendingRef = useRef(false)
  const intervalRef = useRef(null)
  const fpsRef = useRef({ frames: 0, lastTime: Date.now() })
  const colorMapRef = useRef({})
  const colorIdxRef = useRef(0)
  const smoothedRef = useRef([])  // smoothed bounding boxes
  const drawingRef = useRef(0)    // frame of a box that is still being drawn

  const [started, setStarted] = useState(false)
  const [serviceOnline, setServiceOnline] = useState(null)
  const [predictions, setPredictions] = useState([])
  const [fps, setFps] = useState(0)
  const [processMs, setProcessMs] = useState(0)
  const [threshold, setThreshold] = useState(0.5)
  const [paused, setPaused] = useState(false)
  const [cameraError, setCameraError] = useState(null)
  const [failed, setFailed] = useState(false)
  const [videoDims, setVideoDims] = useState({ w: 0, h: 0 })

  useEffect(() => { checkFaceHealth().then(setServiceOnline) }, [])

  // Resolved token palette for canvas boxes — re-resolved on theme flip.
  const paletteRef = useRef({ boxes: [], chip: '' })
  useEffect(() => {
    const resolve = () => {
      paletteRef.current = {
        boxes: BOX_TOKEN_NAMES.map(n => cssVar(n)),
        chip: `rgb(${cssVar('--surface-1-c')})`,
      }
      colorMapRef.current = {}
      colorIdxRef.current = 0
    }
    resolve()
    return onThemeChange(resolve)
  }, [])

  const getColor = useCallback((cls) => {
    const boxes = paletteRef.current.boxes
    if (!colorMapRef.current[cls]) { colorMapRef.current[cls] = boxes[colorIdxRef.current % boxes.length]; colorIdxRef.current++ }
    return colorMapRef.current[cls]
  }, [])

  // Camera starts only after the user hits Start on the permission card.
  useEffect(() => {
    if (!started) return
    let cancelled = false
    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false })
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return }
        streamRef.current = stream
        if (videoRef.current) videoRef.current.srcObject = stream
      } catch (err) { setCameraError(err.message); setStarted(false) }   // false, so Try again restarts
    }
    start()
    return () => { cancelled = true; streamRef.current?.getTracks().forEach(t => t.stop()) }
  }, [started])

  // Detection loop — sends frames to server
  useEffect(() => {
    if (!started || paused || !serviceOnline) return
    intervalRef.current = setInterval(() => {
      if (pendingRef.current) return
      const video = videoRef.current, canvas = canvasRef.current
      if (!video || !canvas || video.readyState < 2) return
      const vw = video.videoWidth, vh = video.videoHeight
      if (!vw || !vh) return

      // Downscale for speed
      const scale = Math.min(1, 320 / Math.max(vw, vh))
      canvas.width = Math.round(vw * scale)
      canvas.height = Math.round(vh * scale)
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
      const base64 = canvas.toDataURL('image/jpeg', 0.6)

      pendingRef.current = true
      const t0 = performance.now()

      detectObjects(base64, threshold).then(({ data, error }) => {
        setFailed(!!error)
        setProcessMs(Math.round(performance.now() - t0))
        fpsRef.current.frames++
        const now = Date.now()
        if (now - fpsRef.current.lastTime >= 1000) { setFps(fpsRef.current.frames); fpsRef.current = { frames: 0, lastTime: now } }

        if (data?.objects) {
          setPredictions(data.objects)
          // Smooth: lerp towards new positions instead of snapping
          const newSmoothed = data.objects.map(obj => {
            const prev = smoothedRef.current.find(s => s.class === obj.class)
            if (prev) {
              const lerp = 0.4 // smoothing factor (0=frozen, 1=instant)
              return {
                ...obj,
                since: prev.since,
                bbox: obj.bbox.map((v, i) => Math.round(prev.bbox[i] + (v - prev.bbox[i]) * lerp)),
              }
            }
            return { ...obj, since: still() ? 0 : performance.now() }
          })
          smoothedRef.current = newSmoothed
          // A new find is drawn from its corners, boxes that stay just move.
          cancelAnimationFrame(drawingRef.current)
          const show = () => {
            if (!drawBoxes(newSmoothed, data.imageSize?.width || canvas.width, data.imageSize?.height || canvas.height)) return
            drawingRef.current = requestAnimationFrame(show)
          }
          show()
        }
      }).catch(() => {}).finally(() => { pendingRef.current = false })
    }, 400)
    return () => { clearInterval(intervalRef.current); cancelAnimationFrame(drawingRef.current) }
  }, [started, paused, serviceOnline, threshold])

  // Draw bounding boxes (mirrored to match selfie video)
  const drawBoxes = (objects, imgW, imgH) => {
    const overlay = overlayRef.current
    if (!overlay) return
    const w = overlay.width, h = overlay.height
    const ctx = overlay.getContext('2d')
    ctx.clearRect(0, 0, w, h)
    const scaleX = w / imgW, scaleY = h / imgH
    let growing = false

    objects.forEach(obj => {
      const [bx, by, bw, bh] = obj.bbox
      // Mirror X to match the scaleX(-1) on the video
      const x = w - (bx + bw) * scaleX, y = by * scaleY, ow = bw * scaleX, oh = bh * scaleY
      const color = getColor(obj.class)
      const k = Math.min(1, (performance.now() - (obj.since || 0)) / 380)
      const ease = 1 - (1 - k) ** 3
      if (k < 1) growing = true
      const rest = Math.min(14, ow * 0.15, oh * 0.15)
      // The four corners reach along the sides until they meet, then settle back.
      const reach = k < 1 ? Math.sin(ease * Math.PI) : 0
      const cx = rest + (ow / 2 - rest) * reach, cy = rest + (oh / 2 - rest) * reach

      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.globalAlpha = 0.6 * ease; ctx.strokeRect(x, y, ow, oh); ctx.globalAlpha = 1
      ctx.fillStyle = color; ctx.globalAlpha = 0.06 + 0.3 * (1 - ease); ctx.fillRect(x, y, ow, oh); ctx.globalAlpha = 1
      ctx.lineWidth = 3
      ctx.beginPath(); ctx.moveTo(x, y + cy); ctx.lineTo(x, y); ctx.lineTo(x + cx, y); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(x + ow - cx, y); ctx.lineTo(x + ow, y); ctx.lineTo(x + ow, y + cy); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(x, y + oh - cy); ctx.lineTo(x, y + oh); ctx.lineTo(x + cx, y + oh); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(x + ow - cx, y + oh); ctx.lineTo(x + ow, y + oh); ctx.lineTo(x + ow, y + oh - cy); ctx.stroke()

      const emoji = CLASS_EMOJIS[obj.class] || '📦'
      const label = `${emoji} ${obj.class} ${Math.round(obj.score * 100)}%`
      ctx.font = 'bold 13px system-ui'
      const tw = ctx.measureText(label).width
      ctx.fillStyle = paletteRef.current.chip; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.roundRect(x, y - 24, tw + 12, 22, 4); ctx.fill(); ctx.globalAlpha = 1
      ctx.fillStyle = color; ctx.fillText(label, x + 6, y - 8)
    })
    return growing
  }

  // Resize overlay
  useEffect(() => {
    const overlay = overlayRef.current
    if (!overlay) return
    const container = overlay.parentElement
    if (!container || typeof ResizeObserver === 'undefined') return
    const sync = () => { const r = container.getBoundingClientRect(); overlay.width = r.width; overlay.height = r.height }
    sync()
    const ro = new ResizeObserver(sync); ro.observe(container)
    return () => ro.disconnect()
  }, [videoDims])

  return (
    <div className='flex flex-wrap justify-center gap-6 max-w-[900px] mx-auto'>
      <div className='w-full max-w-[640px] flex-none'>
        <div className={`relative w-full rounded-card overflow-hidden border border-line-strong bg-surface-1 ${!started || cameraError ? 'min-h-[30rem]' : ''}`} style={{ aspectRatio: '4/3' }}>
          <Result on={started && videoDims.w > 0} how='shutter'>
          <video ref={videoRef} autoPlay playsInline muted onLoadedMetadata={() => { const v = videoRef.current; if (v) setVideoDims({ w: v.videoWidth, h: v.videoHeight }) }}
            className='w-full h-full object-cover' style={{ transform: 'scaleX(-1)' }} />
          </Result>
          <canvas ref={overlayRef} className='absolute inset-0 w-full h-full pointer-events-none' />
          <canvas ref={canvasRef} className='hidden' />

          {(!started || cameraError) && serviceOnline !== false && (
            <CameraPermission
              icon='face'
              hue='var(--cat-eng)'
              title='Real-time object detection'
              note='Small downscaled frames are sent to the backend YOLOv8 service for detection — nothing is stored.'
              buttonLabel='Start camera'
              error={cameraError}
              onStart={() => { setCameraError(null); setStarted(true) }}
            />
          )}

          {!serviceOnline && serviceOnline !== null && (
            <div className='absolute inset-0 z-20 grid place-items-center bg-bg/70 backdrop-blur-sm p-4'>
              <div className='glass-surface rounded-card px-6 py-5 text-center max-w-[280px]'>
                <div className='text-4xl mb-3' aria-hidden>🔧</div>
                <div className='text-[15px] font-semibold text-ink-1 mb-1'>Detection service offline</div>
                <div className='text-xs text-ink-3'>The YOLOv8 service on the backend isn't reachable right now.</div>
              </div>
            </div>
          )}
        </div>
        <div className='flex flex-wrap items-center gap-3 mt-3 justify-center'>
          <button
            onClick={() => setPaused(p => !p)}
            aria-pressed={!paused}
            className={`min-h-[44px] px-4 rounded-full text-xs font-semibold border transition-colors ${
              !paused
                ? 'border-transparent bg-accent text-accent-ink'
                : 'border-line-strong text-ink-2 hover:text-ink-1 hover:border-accent'
            }`}>
            {paused ? 'Resume' : 'Pause'}
          </button>
          <div className='flex items-center gap-2'>
            <span className='text-xs text-ink-3'>Threshold</span>
            <Slider
              accent='rose'
              min={0.1} max={0.9} step={0.05} value={threshold}
              onChange={setThreshold}
              className='w-24'
              tooltip={{ formatter: v => `${Math.round(v * 100)}%` }}
            />
            <span className='text-xs text-rose-brand font-mono'>{Math.round(threshold * 100)}%</span>
          </div>
          <div className='flex items-center text-xs text-ink-3 px-3 rounded-full border border-line bg-surface-2/60 min-h-[44px]'>
            <span className='font-semibold text-accent mr-1'>{fps}</span> FPS
            <span className='text-ink-3 ml-2'>{processMs}ms</span>
          </div>
        </div>
      </div>

      <div className='flex-1 basis-[240px] max-w-[300px] flex flex-col gap-3'>
        <GlassCard title={<>Detected (<Roll quiet value={predictions.length} />)</>}>
          {predictions.length === 0 ? (
            <p className='text-ink-3 text-xs'>{failed ? 'The detection service stopped answering. Retrying…' : 'Point camera at objects...'}</p>
          ) : (
            <Arrive how='row' watch={predictions.length}>
            <div className='space-y-2 max-h-80 overflow-y-auto'>
              {predictions.map((p, i) => (
                <div key={i} className='flex items-center gap-2 p-2 rounded-lg border border-line bg-surface-2/60'>
                  <span className='text-lg' aria-hidden>{CLASS_EMOJIS[p.class] || '📦'}</span>
                  <span className='text-ink-1 text-sm capitalize flex-1'>{p.class}</span>
                  <span className='text-xs font-mono' style={{ color: getColor(p.class) }}>{Math.round(p.score * 100)}%</span>
                </div>
              ))}
            </div>
            </Arrive>
          )}
        </GlassCard>
        <GlassCard>
          <p className='text-ink-3 text-[11px] leading-relaxed'>YOLOv8-nano on server. 80 classes. No download needed on your device.</p>
        </GlassCard>
      </div>
    </div>
  )
}

export default ObjectDetect
