import { useState, useEffect, useRef, useCallback } from 'react'
import { analyzeFace, checkFaceHealth } from '../../api/face'
import { cssVar, onThemeChange } from '../redesign/theme'
import CameraPermission from './CameraPermission'
import { Arrive, Result, Roll } from '../redesign/motion'

// Landmark groups reference palette keys — resolved colors live in a
// theme-aware ref (canvas can't read CSS vars per-frame cheaply).
const LANDMARK_GROUPS = {
  jaw: { indices: Array.from({ length: 17 }, (_, i) => i), key: 'jaw' },
  leftEyebrow: { indices: [17, 18, 19, 20, 21], key: 'brow' },
  rightEyebrow: { indices: [22, 23, 24, 25, 26], key: 'brow' },
  noseBridge: { indices: [27, 28, 29, 30], key: 'nose' },
  noseBottom: { indices: [31, 32, 33, 34, 35], key: 'nose' },
  leftEye: { indices: [36, 37, 38, 39, 40, 41, 36], key: 'eye' },
  rightEye: { indices: [42, 43, 44, 45, 46, 47, 42], key: 'eye' },
  outerLips: { indices: [48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 48], key: 'lip' },
  innerLips: { indices: [60, 61, 62, 63, 64, 65, 66, 67, 60], key: 'lip' },
}

const MOOD_EMOJIS = { happy: '😊', sad: '😢', surprised: '😮', angry: '😠', neutral: '😐', sleepy: '😴' }
// JSX-side mood colors can use CSS vars directly (DOM resolves them).
const MOOD_COLORS = {
  happy: 'var(--cat-game)', sad: 'var(--cat-eng)', surprised: 'var(--cat-ai)',
  angry: 'var(--rose)', neutral: 'rgb(var(--ink-3-c))', sleepy: 'var(--cat-sim)',
}

function landmarkKey(i) {
  if (i <= 16) return 'jaw'
  if (i <= 26) return 'brow'
  if (i <= 35) return 'nose'
  if (i <= 47) return 'eye'
  return 'lip'
}

function GlassCard({ title, children, className = '' }) {
  return (
    <div className={`glass-surface rounded-card p-4 ${className}`}>
      {title && <div className='eyebrow font-mono text-[10px] mb-2'>{title}</div>}
      {children}
    </div>
  )
}

function FeatureBar({ label, value, color }) {
  const pct = Math.min(100, Math.max(0, Math.round((value <= 1 ? value * 100 : value))))
  return (
    <div className='mb-2'>
      <div className='flex justify-between text-xs mb-0.5'>
        <span className='text-ink-2'>{label}</span>
        <span className='font-semibold' style={{ color }}>{pct}%</span>
      </div>
      <div className='h-[5px] rounded-full bg-surface-2 overflow-hidden'>
        <div
          className='h-full rounded-full transition-[width] duration-300'
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  )
}

function ToggleBtn({ active, onClick, label }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`min-h-[44px] px-4 rounded-full text-xs font-semibold border transition-colors ${
        active
          ? 'border-transparent bg-accent text-accent-ink'
          : 'border-line-strong text-ink-2 hover:text-ink-1 hover:border-accent'
      }`}>
      {label}
    </button>
  )
}

const FaceAI = () => {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const overlayRef = useRef(null)
  const pendingRef = useRef(false)
  const intervalRef = useRef(null)
  const streamRef = useRef(null)
  const bounceRef = useRef(0)

  const [started, setStarted] = useState(false)
  const [serviceOnline, setServiceOnline] = useState(null)
  const [isPaused, setIsPaused] = useState(false)
  const [showLandmarks, setShowLandmarks] = useState(true)
  const [showBox, setShowBox] = useState(true)
  const [showAge, setShowAge] = useState(true)
  const [faceData, setFaceData] = useState(null)
  const [noFace, setNoFace] = useState(false)
  const [failed, setFailed] = useState(false)
  const [moodHistory, setMoodHistory] = useState([])
  const [fps, setFps] = useState(0)
  const [processMs, setProcessMs] = useState(0)
  const [cameraError, setCameraError] = useState(null)
  const [videoDims, setVideoDims] = useState({ w: 0, h: 0 })
  const fpsCounter = useRef({ frames: 0, lastTime: Date.now() })

  // Theme-aware canvas palette, cached in a ref and re-resolved on flip.
  const paletteRef = useRef(null)
  useEffect(() => {
    const resolve = () => {
      paletteRef.current = {
        jaw:  cssVar('--cat-eng'),
        brow: cssVar('--cat-ai'),
        nose: cssVar('--cat-sim'),
        eye:  cssVar('--cat-game'),
        lip:  cssVar('--rose'),
        box:  cssVar('--accent'),
      }
    }
    resolve()
    return onThemeChange(resolve)
  }, [])

  useEffect(() => { checkFaceHealth().then(v => setServiceOnline(!!v)) }, [])

  // Camera starts only after the user hits Start on the permission card.
  useEffect(() => {
    if (!started) return
    let cancelled = false
    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 400 }, height: { ideal: 533 } }, audio: false })
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return }
        streamRef.current = stream
        if (videoRef.current) videoRef.current.srcObject = stream
      } catch (err) { setCameraError(err.message); setStarted(false) }   // false, so Try again restarts
    }
    start()
    return () => { cancelled = true; streamRef.current?.getTracks().forEach(t => t.stop()) }
  }, [started])

  const handleVideoReady = useCallback(() => {
    const v = videoRef.current
    if (v) setVideoDims({ w: v.videoWidth, h: v.videoHeight })
  }, [])

  // Detection loop
  useEffect(() => {
    if (!started || isPaused || !serviceOnline) return
    intervalRef.current = setInterval(() => {
      if (pendingRef.current) return
      const video = videoRef.current, canvas = canvasRef.current
      if (!video || !canvas || video.readyState < 2) return
      const vw = video.videoWidth, vh = video.videoHeight
      if (!vw || !vh) return
      // Downscale for speed — send smaller image to backend
      const scale = Math.min(1, 320 / Math.max(vw, vh))
      canvas.width = Math.round(vw * scale)
      canvas.height = Math.round(vh * scale)
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
      const base64 = canvas.toDataURL('image/jpeg', 0.5)
      pendingRef.current = true
      const t0 = performance.now()
      analyzeFace(base64).then(({ data: res, error }) => {
        setFailed(!!error)
        if (error) { setFaceData(null); setNoFace(false); return }
        setProcessMs(Math.round(performance.now() - t0))
        fpsCounter.current.frames++
        const now = Date.now()
        if (now - fpsCounter.current.lastTime >= 1000) {
          setFps(fpsCounter.current.frames)
          fpsCounter.current = { frames: 0, lastTime: now }
        }
        const d = res?.data || res
        if (d?.faces?.length > 0) {
          setFaceData(d); setNoFace(false)
          const mood = d.faces[0].mood
          if (mood) setMoodHistory(prev => [...prev, { mood, confidence: d.faces[0].moodConfidence || 0 }].slice(-10))
        } else { setFaceData(d); setNoFace(true) }
      }).finally(() => { pendingRef.current = false })
    }, 100)   // 100 ms → up to 10 fps. pendingRef guard skips ticks while a
              // request is in flight, so effective fps is min(10, 1000/processMs).
    return () => clearInterval(intervalRef.current)
  }, [started, isPaused, serviceOnline])

  // Draw overlay
  useEffect(() => {
    const overlay = overlayRef.current
    if (!overlay) return
    const ctx = overlay.getContext('2d')
    const w = overlay.width, h = overlay.height
    ctx.clearRect(0, 0, w, h)
    if (!faceData?.faces?.length) return
    const pal = paletteRef.current || {}
    // Use imageSize from backend (the actual dimensions it processed)
    const vw = faceData.imageSize?.width || videoRef.current?.videoWidth || 400
    const vh = faceData.imageSize?.height || videoRef.current?.videoHeight || 533
    const scaleX = w / vw, scaleY = h / vh
    const mirrorX = (x) => w - x * scaleX
    const mapY = (y) => y * scaleY

    faceData.faces.forEach(face => {
      const bb = face.boundingBox
      if (showBox && bb) {
        ctx.strokeStyle = pal.box; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4])
        ctx.strokeRect(mirrorX(bb.x + bb.width), mapY(bb.y), bb.width * scaleX, bb.height * scaleY)
        ctx.setLineDash([])
      }
      const pts = face.landmarks?.points
      const groups = face.landmarks?.groups
      if (showLandmarks && pts?.length >= 68) {
        const mapped = pts.map(p => [mirrorX(p.x ?? p[0]), mapY(p.y ?? p[1])])

        // Draw 68-point connected lines
        Object.values(LANDMARK_GROUPS).forEach(group => {
          ctx.beginPath(); ctx.strokeStyle = pal[group.key]; ctx.globalAlpha = 0.73; ctx.lineWidth = 1.5
          group.indices.forEach((idx, i) => { const [px, py] = mapped[idx]; i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py) })
          ctx.stroke(); ctx.globalAlpha = 1
        })

        // Draw detailed contour groups if available (lips, eyes)
        const drawContour = (groupPts, color, fillAlpha) => {
          if (!groupPts?.length) return
          const mp = groupPts.map(p => [mirrorX(p.x), mapY(p.y)])
          ctx.beginPath(); ctx.strokeStyle = color; ctx.globalAlpha = 0.8; ctx.lineWidth = 2
          mp.forEach(([px, py], i) => { i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py) })
          ctx.closePath(); ctx.stroke()
          if (fillAlpha) { ctx.globalAlpha = fillAlpha; ctx.fillStyle = color; ctx.fill() }
          ctx.globalAlpha = 1
        }

        if (groups) {
          drawContour(groups.outerLip, pal.lip, face.features?.smiling ? 0.13 : 0)
          drawContour(groups.innerLip, pal.lip, 0.07)
          drawContour(groups.leftEye, pal.eye, 0.08)
          drawContour(groups.rightEye, pal.eye, 0.08)
        }

        // Dots
        mapped.forEach(([px, py], idx) => { ctx.beginPath(); ctx.arc(px, py, 2, 0, Math.PI * 2); ctx.fillStyle = pal[landmarkKey(idx)]; ctx.fill() })
      }
      const mood = typeof face.mood === 'string' ? face.mood : face.mood?.label
      if (mood && bb) {
        bounceRef.current = (bounceRef.current + 1) % 60
        const bY = Math.sin((bounceRef.current / 60) * Math.PI * 2) * 4
        ctx.font = '40px serif'; ctx.textAlign = 'center'
        ctx.fillText(MOOD_EMOJIS[mood] || '😐', mirrorX(bb.x + bb.width / 2), mapY(bb.y) - 20 + bY)
      }
    })
  }, [faceData, showLandmarks, showBox])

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

  const face = faceData?.faces?.[0]
  const confidence = Math.round((face?.confidence ?? 0) * 100)
  const moodLabel = typeof face?.mood === 'string' ? face.mood : face?.mood?.label || ''
  const moodConf = Math.round((face?.moodConfidence ?? 0) * 100)
  const features = face?.features
  const faceAngle = face?.faceAngle ?? 0
  const faceCount = faceData?.faceCount ?? 0
  const confColor = confidence > 90 ? 'var(--cat-game)' : confidence > 70 ? 'var(--cat-ai)' : 'var(--rose)'

  return (
    <div className='flex flex-wrap justify-center gap-6 max-w-[900px] mx-auto'>
      {/* Camera */}
      <div className='w-full max-w-[400px] flex-none'>
        <div className='relative w-full rounded-card overflow-hidden border border-line-strong bg-surface-1' style={{ paddingBottom: '133.33%' }}>
          <Result on={started && videoDims.w > 0} how='shutter'>
          <video ref={videoRef} autoPlay playsInline muted onLoadedMetadata={handleVideoReady}
            className='absolute top-0 left-0 w-full h-full object-cover' style={{ transform: 'scaleX(-1)' }} />
          </Result>
          <canvas ref={canvasRef} className='hidden' />
          {/* The first face is read from top to bottom. */}
          <Result on={moodHistory.length > 0} how='scan'>
          <canvas ref={overlayRef} className='absolute top-0 left-0 w-full h-full pointer-events-none' />
          </Result>

          {(!started || cameraError) && serviceOnline !== false && (
            <CameraPermission
              icon='face'
              hue='var(--cat-ai)'
              title='Live face analysis'
              note='Small downscaled frames are sent to the backend face service (MediaPipe) for analysis — nothing is stored.'
              buttonLabel='Start camera'
              error={cameraError}
              onStart={() => { setCameraError(null); setStarted(true) }}
            />
          )}

          {started && (noFace || failed) && serviceOnline && (
            <div className='absolute bottom-4 inset-x-0 flex justify-center px-3'>
              <div role='status' className='mo-rise glass-surface rounded-full px-4 py-2 text-[13px] text-ink-1 text-center'>
                {failed ? 'The face service stopped answering. Retrying…' : 'No face detected — look at the camera!'}
              </div>
            </div>
          )}
          {serviceOnline === false && (
            <div className='absolute inset-0 z-20 grid place-items-center bg-bg/70 backdrop-blur-sm p-4'>
              <div className='glass-surface rounded-card px-6 py-5 text-center max-w-[280px]'>
                <div className='text-4xl mb-3' aria-hidden>🔧</div>
                <div className='text-[15px] font-semibold text-ink-1 mb-1'>Face service offline</div>
                <div className='text-xs text-ink-3'>The Python face service on the backend isn't reachable right now.</div>
              </div>
            </div>
          )}
        </div>
        <div className='flex flex-wrap gap-2 mt-3 justify-center'>
          <ToggleBtn active={!isPaused} onClick={() => setIsPaused(p => !p)} label={isPaused ? 'Resume' : 'Pause'} />
          <ToggleBtn active={showLandmarks} onClick={() => setShowLandmarks(l => !l)} label='Landmarks' />
          <ToggleBtn active={showBox} onClick={() => setShowBox(b => !b)} label='Box' />
          <ToggleBtn active={showAge} onClick={() => setShowAge(a => !a)} label='Age' />
          <div className='flex items-center gap-1 text-xs text-ink-3 px-3 rounded-full border border-line bg-surface-2/60 min-h-[44px]'>
            <span className='font-semibold text-accent'>{fps}</span> FPS
          </div>
        </div>
      </div>

      {/* Stats */}
      <Arrive how='right' watch={showAge}>
      <div className='flex-1 basis-[280px] max-w-[420px] flex flex-col gap-3' style={{ fontVariantNumeric: 'tabular-nums' }}>
        <GlassCard title='Confidence'>
          <div className='flex items-baseline gap-2 mb-2'>
            <span className='text-4xl font-bold leading-none' style={{ color: confColor }}>{confidence}%</span>
            <span className='text-xs text-ink-3'>detection</span>
          </div>
          <div className='h-1.5 rounded-full bg-surface-2 overflow-hidden'>
            <div className='h-full rounded-full transition-[width] duration-300' style={{ width: `${confidence}%`, background: confColor }} />
          </div>
        </GlassCard>

        <GlassCard title='Mood'>
          <div className='flex items-center gap-3 mb-3'>
            <span key={moodLabel} className='mo-pop text-4xl' aria-hidden>{moodLabel ? (MOOD_EMOJIS[moodLabel] || '😐') : '—'}</span>
            <div>
              <div className='text-base font-semibold capitalize' style={{ color: moodLabel ? (MOOD_COLORS[moodLabel] || 'rgb(var(--ink-1-c))') : 'rgb(var(--ink-3-c))' }}>{moodLabel || 'Unknown'}</div>
              <div className='text-xs text-ink-3'>{moodLabel ? `${moodConf}% confident` : 'Waiting...'}</div>
            </div>
          </div>
          <div className='flex items-end gap-[3px] h-10'>
            {moodHistory.length === 0 && <span className='text-[11px] text-ink-3'>No mood history yet</span>}
            {moodHistory.map((m, i) => (
              <div key={i} title={`${m.mood} (${Math.round(m.confidence * 100)}%)`}
                className='flex-1 min-w-2 rounded-t transition-[height] duration-300'
                style={{ height: `${Math.max(10, m.confidence * 100)}%`, background: MOOD_COLORS[m.mood] || 'rgb(var(--ink-3-c))', opacity: 0.5 + (i / moodHistory.length) * 0.5 }} />
            ))}
          </div>
          <div className='text-[10px] text-ink-3 mt-1'>Last {moodHistory.length} readings</div>
        </GlassCard>

        {showAge && (
          <GlassCard title='Age (heuristic)'>
            <div className='flex items-center gap-3'>
              <span className='text-3xl' aria-hidden>🎂</span>
              <div>
                <div className='text-[22px] font-bold leading-none text-accent'>
                  {face?.age?.band || '—'}
                </div>
                <div className='text-[11px] text-ink-3 mt-1'>
                  {face?.age?.estimate ? `~${face.age.estimate} yrs · ${face.age.method || 'heuristic'}` : 'Waiting...'}
                </div>
              </div>
            </div>
            <div className='text-[10px] text-ink-3 mt-2 leading-relaxed'>
              Estimated from face proportions (landmark geometry). ML-based age
              detection (DeepFace) is planned — band-only output for now to keep
              the UI honest about precision.
            </div>
          </GlassCard>
        )}

        <GlassCard title='Face Angle'>
          <div className='flex items-center gap-4'>
            <div className='w-[50px] h-[50px] rounded-full border-2 border-line-strong grid place-items-center'>
              <div className='w-[22px] h-0.5 rounded-full bg-accent transition-transform duration-300' style={{ transform: `rotate(${faceAngle}deg)` }} />
            </div>
            <div>
              <span className='text-2xl font-bold text-accent'>{typeof faceAngle === 'number' ? faceAngle.toFixed(1) : '0.0'}°</span>
              <div className='text-[11px] text-ink-3'>rotation</div>
            </div>
          </div>
        </GlassCard>

        <GlassCard title='Features'>
          <FeatureBar label='Mouth Open' value={features?.mouthOpen ?? 0} color='var(--rose)' />
          <FeatureBar label='Left Eye' value={features?.leftEyeOpen ?? 0} color='var(--cat-game)' />
          <FeatureBar label='Right Eye' value={features?.rightEyeOpen ?? 0} color='var(--cat-game)' />
          <div className='flex items-center gap-2 mt-1.5'>
            <span className='inline-block w-2 h-2 rounded-full' style={{ background: features?.smiling ? 'var(--cat-game)' : 'rgb(var(--ink-3-c))' }} />
            <span className='text-[13px] text-ink-2'>Smiling</span>
            <span className='text-xs ml-auto' style={{ color: features?.smiling ? 'var(--cat-game)' : 'rgb(var(--ink-3-c))' }}>{features?.smiling ? 'Yes' : 'No'}</span>
          </div>
        </GlassCard>

        <div className='flex gap-3'>
          <GlassCard title='Face Count' className='flex-1'>
            <span className='text-[28px] font-bold text-ink-1'><Roll quiet value={faceCount} /></span>
          </GlassCard>
          <GlassCard title='Processing' className='flex-1'>
            <span className='text-[28px] font-bold text-ink-1'>{processMs}</span>
            <span className='text-[13px] text-ink-3 ml-1'>ms</span>
          </GlassCard>
        </div>
      </div>
      </Arrive>
    </div>
  )
}

export default FaceAI
