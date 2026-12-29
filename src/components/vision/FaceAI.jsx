import { useState, useEffect, useRef, useCallback } from 'react'
import { VideoCameraOutlined, PauseOutlined, CaretRightOutlined, ReloadOutlined } from '@ant-design/icons'
import { analyzeFace, checkFaceHealth } from '../../api/face'
import { Button } from '../ui'
import { cssVar, onThemeChange } from '../redesign/theme'
import CameraPermission from './CameraPermission'
import FaceTwin from './FaceTwin'
import { Bench, Meter, Panel, Stage, Toggle } from './Stage'
import { drawFaces } from './drawFace'
import SAMPLE from './samples/face.json'
import { Result, Roll, still } from '../redesign/motion'

const MOOD_COLORS = {
  happy: 'var(--cat-game)', sad: 'var(--cat-eng)', surprised: 'var(--cat-ai)',
  angry: 'var(--rose)', neutral: 'rgb(var(--ink-3-c))', sleepy: 'var(--cat-sim)',
}
const SWEEP = 1100   // ms: the painting is read once, from top to bottom

const FaceAI = () => {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const overlayRef = useRef(null)
  const pendingRef = useRef(false)
  const intervalRef = useRef(null)
  const streamRef = useRef(null)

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
  const [size, setSize] = useState(0)   // bumped when the stage changes size
  const fpsCounter = useRef({ frames: 0, lastTime: Date.now() })

  // Theme-aware canvas palette, cached in a ref and re-resolved on flip.
  const paletteRef = useRef(null)
  const palette = () => (paletteRef.current ??= {
    jaw:  cssVar('--cat-eng'),
    brow: cssVar('--cat-ai'),
    nose: cssVar('--cat-sim'),
    eye:  cssVar('--cat-game'),
    lip:  cssVar('--rose'),
    box:  cssVar('--cat-ai'),
    mesh: '#ffffff',
  })
  useEffect(() => onThemeChange(() => { paletteRef.current = null }), [])

  const askHealth = useCallback(() => { setServiceOnline(null); checkFaceHealth().then(v => setServiceOnline(!!v)) }, [])
  useEffect(() => { askHealth() }, [askHealth])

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

  const live = started && !cameraError
  const data = live ? faceData : SAMPLE

  // The painting is read once when the page opens; after that, and for the
  // camera, every new reading and every switch is drawn at once.
  const sweptRef = useRef(false)
  useEffect(() => {
    const canvas = overlayRef.current
    if (!canvas) return
    const draw = (upTo) => drawFaces(canvas, data, { mirror: live, mesh: showLandmarks, box: showBox, pal: palette(), upTo })
    if (live || sweptRef.current || still()) { draw(1); return }
    let frame, t0
    const step = (t) => {
      t0 ??= t
      const k = Math.min(1, (t - t0) / SWEEP)
      draw(k < 1 ? k * k * (3 - 2 * k) : 1)
      if (k < 1) frame = requestAnimationFrame(step)
      else sweptRef.current = true
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [data, live, showLandmarks, showBox, size])

  useEffect(() => {
    const el = overlayRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    let first = true
    const ro = new ResizeObserver(() => { if (first) first = false; else setSize(n => n + 1) })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const stop = () => {
    setStarted(false); setFaceData(null); setNoFace(false); setFailed(false); setMoodHistory([]); setVideoDims({ w: 0, h: 0 }); setIsPaused(false)
  }

  const face = data?.faces?.[0]
  const mood = typeof face?.mood === 'string' ? face.mood : face?.mood?.label || ''
  const moodConf = Math.round((face?.moodConfidence ?? 0) * 100)
  const features = face?.features
  const offline = serviceOnline === false

  const dock = live ? (
    <>
      <Button variant="secondary" onClick={() => setIsPaused(p => !p)} icon={isPaused ? <CaretRightOutlined /> : <PauseOutlined />} className="min-h-[44px] px-5">
        {isPaused ? 'Resume' : 'Pause'}
      </Button>
      <Button variant="ghost" onClick={stop} className="min-h-[44px] px-4">Stop camera</Button>
    </>
  ) : cameraError ? (
    <Button variant="secondary" onClick={() => setCameraError(null)} className="min-h-[44px] px-5">Back to the painting</Button>
  ) : offline ? (
    <Button variant="secondary" onClick={askHealth} icon={<ReloadOutlined />} className="min-h-[44px] px-5">Check again</Button>
  ) : (
    <Button variant="primary" onClick={() => { setCameraError(null); setStarted(true) }} icon={<VideoCameraOutlined />} className="min-h-[48px] px-6 text-base font-semibold">
      Start camera
    </Button>
  )

  return (
    <Bench
      stage={
        <Stage
          aria-label={live ? 'Your camera' : 'Example: Girl with a Pearl Earring'}
          dock={
            <>
              {dock}
              <span className="flex flex-wrap sm:ml-auto">
                <Toggle on={showLandmarks} onChange={setShowLandmarks}>Landmarks</Toggle>
                <Toggle on={showBox} onChange={setShowBox}>Box</Toggle>
                <Toggle on={showAge} onChange={setShowAge}>Age</Toggle>
              </span>
              <p className="w-full px-1 text-[13px] leading-snug text-ink-3">
                {offline
                  ? 'The face service is offline right now, so the camera has to wait. The painting shows a real reading.'
                  : 'Small frames go to the server to be read. Nothing is stored.'}
              </p>
            </>
          }
        >
          <img src="/samples/pearl.webp" alt="Girl with a Pearl Earring by Johannes Vermeer, with the face points drawn on her face" className="object-cover" hidden={live} fetchpriority="high" />
          <Result on={live && videoDims.w > 0} how="shutter">
            <video ref={videoRef} autoPlay playsInline muted onLoadedMetadata={handleVideoReady} hidden={!live}
              className="object-cover" style={{ transform: 'scaleX(-1)' }} />
          </Result>
          <canvas ref={canvasRef} hidden />
          <Result on={moodHistory.length > 0} how="scan" quiet>
            <canvas ref={overlayRef} aria-hidden className="sight-fill pointer-events-none" />
          </Result>
          {!live && !cameraError && <p className="sight-note">Vermeer, 1665, read by this tool</p>}
          {live && (noFace || failed || offline) && (
            <p role="status" className="sight-note mo-rise">
              {offline ? 'The face service is offline right now.' : failed ? 'The face service stopped answering. Retrying…' : 'No face yet. Look at the camera.'}
            </p>
          )}
          {cameraError && (
            <CameraPermission icon="face" error={cameraError} onStart={() => { setCameraError(null); setStarted(true) }} />
          )}
        </Stage>
      }
      panel={
        <Panel aria-label="Reading">
          <div className="flex items-center gap-5">
            <FaceTwin face={face} mirror={live} className="h-[132px] w-[118px] flex-none text-ink-1" />
            <div className="min-w-0">
              <p key={mood} className="mo-pop text-[34px] font-bold capitalize leading-none tracking-tight text-ink-1">{mood || (live ? 'Looking…' : '')}</p>
              <p className="mt-2 text-[15px] text-ink-2">{mood ? `${moodConf}% sure of the mood` : 'Waiting for the first reading'}</p>
              <p className="mt-0.5 text-[15px] text-ink-2">{face ? `${Math.round((face.confidence ?? 0) * 100)}% sure it is a face` : ''}</p>
            </div>
          </div>

          <div className="mt-6 grid gap-4">
            <Meter label="Mouth open" value={features?.mouthOpen ?? 0} hue="var(--rose)" />
            <Meter label="Left eye open" value={features?.leftEyeOpen ?? 0} hue="var(--cat-game)" />
            <Meter label="Right eye open" value={features?.rightEyeOpen ?? 0} hue="var(--cat-game)" />
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-x-6 border-t border-line text-[15px]">
            {[
              ['Smiling', face ? (features?.smiling ? 'Yes' : 'No') : '–'],
              ['Head tilt', face ? `${Number(face.faceAngle ?? 0).toFixed(1)}°` : '–'],
              ['Faces', <Roll key="n" quiet value={data?.faceCount ?? 0} />],
              showAge && ['Age guess', face?.age?.band ? face.age.band.replace('-', ' to ') : '–'],
            ].filter(Boolean).map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-3 border-b border-line py-3">
                <dt className="text-ink-2">{k}</dt>
                <dd className="font-semibold tabular-nums text-ink-1">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-auto pt-5">
            {live ? (
              <>
                <div className="flex h-10 items-end gap-1" aria-hidden>
                  {moodHistory.map((m, i) => (
                    <span key={i} className="flex-1 rounded-t" style={{ height: `${Math.max(10, m.confidence * 100)}%`, background: MOOD_COLORS[m.mood] || MOOD_COLORS.neutral, opacity: 0.5 + (i / moodHistory.length) * 0.5 }} />
                  ))}
                </div>
                <p className="mt-2 text-[13px] text-ink-3">{moodHistory.length ? `Mood over the last ${moodHistory.length} readings. ` : ''}{processMs ? `${processMs} ms each, ${fps} per second.` : ''}</p>
              </>
            ) : (
              <p className="text-[13px] leading-snug text-ink-3">The age comes from the proportions of the face alone, so it is often wrong. Start the camera and the drawn face copies yours.</p>
            )}
          </div>
        </Panel>
      }
    />
  )
}

export default FaceAI
