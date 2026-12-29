import { useState, useEffect, useRef, useCallback } from 'react'
import { VideoCameraOutlined, PauseOutlined, CaretRightOutlined, ReloadOutlined } from '@ant-design/icons'
import { detectObjects, checkFaceHealth } from '../../api/face'
import { Button, Slider } from '../ui'
import { cssVar, onThemeChange } from '../redesign/theme'
import CameraPermission from './CameraPermission'
import { Bench, Panel, Stage } from './Stage'
import { cover, fit } from './drawFace'
import SAMPLE from './samples/objects.json'
import { Result, Roll, still } from '../redesign/motion'

// Box colors come from the design-token category hues, resolved once per
// theme (canvas can't read CSS vars per draw cheaply).
const BOX_TOKEN_NAMES = ['--rose', '--cat-eng', '--cat-ai', '--cat-game', '--cat-sim', '--cat-tool', '--fuchsia']
const pct = (v) => `${Math.round(v * 100)}%`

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
  const liveRef = useRef(false)   // an answer that comes after Stop is dropped
  const litRef = useRef(null)     // kind of thing the mouse is on in the list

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
  const [size, setSize] = useState(0)   // bumped when the stage changes size

  const askHealth = useCallback(() => { setServiceOnline(null); checkFaceHealth().then(v => setServiceOnline(!!v)) }, [])
  useEffect(() => { askHealth() }, [askHealth])

  // Colours of the boxes, resolved once per theme.
  const paletteRef = useRef(null)
  useEffect(() => onThemeChange(() => { paletteRef.current = null; colorMapRef.current = {}; colorIdxRef.current = 0 }), [])

  const getColor = useCallback((cls) => {
    const boxes = (paletteRef.current ??= BOX_TOKEN_NAMES.map(n => cssVar(n)))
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

        if (data?.objects && liveRef.current) {
          setPredictions(data.objects)
          // Smooth: lerp towards new positions instead of snapping
          const left = [...smoothedRef.current]
          const newSmoothed = data.objects.map(obj => {
            // the closest box of the same kind, so two dogs don't share one box
            const far = (s) => Math.hypot(s.bbox[0] - obj.bbox[0], s.bbox[1] - obj.bbox[1])
            const prev = left.filter(s => s.class === obj.class).sort((a, b) => far(a) - far(b))[0]
            if (prev) left.splice(left.indexOf(prev), 1)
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
          paint(newSmoothed, data.imageSize || { width: canvas.width, height: canvas.height }, true)
        }
      }).catch(() => {}).finally(() => { pendingRef.current = false })
    }, 400)
    return () => { clearInterval(intervalRef.current); cancelAnimationFrame(drawingRef.current) }
  }, [started, paused, serviceOnline, threshold])

  // Draw the boxes. A new find is drawn from its corners, boxes that stay just move.
  function drawBoxes(objects, image, mirror) {
    const overlay = overlayRef.current
    if (!overlay) return false
    const { ctx, w, h } = fit(overlay)
    const at = cover(image.width, image.height, w, h, mirror)
    let growing = false
    for (const obj of objects) {
      const [bx, by, bw, bh] = obj.bbox
      const x = Math.max(2, Math.min(at.x(bx), at.x(bx + bw))), y = Math.max(2, at.y(by))
      const ow = Math.min(w - 2, Math.max(at.x(bx), at.x(bx + bw))) - x, oh = Math.min(h - 2, at.y(by + bh)) - y
      const color = getColor(obj.class)
      const k = Math.min(1, (performance.now() - (obj.since || 0)) / 380)
      const ease = 1 - (1 - k) ** 3
      if (k < 1) growing = true
      const rest = Math.min(18, ow * 0.18, oh * 0.18)
      // The four corners reach along the sides until they meet, then settle back.
      const reach = k < 1 ? Math.sin(ease * Math.PI) : 0
      const cx = rest + (ow / 2 - rest) * reach, cy = rest + (oh / 2 - rest) * reach
      const lit = obj.class === litRef.current

      ctx.strokeStyle = ctx.fillStyle = color; ctx.lineCap = ctx.lineJoin = 'round'
      ctx.lineWidth = 1.5; ctx.globalAlpha = 0.55 * ease; ctx.strokeRect(x, y, ow, oh)
      ctx.globalAlpha = (lit ? 0.3 : 0.07) + 0.3 * (1 - ease); ctx.fillRect(x, y, ow, oh)
      ctx.globalAlpha = 1; ctx.lineWidth = 3.5
      ctx.beginPath()
      for (const [px, py, sx, sy] of [[x, y, 1, 1], [x + ow, y, -1, 1], [x, y + oh, 1, -1], [x + ow, y + oh, -1, -1]]) {
        ctx.moveTo(px, py + sy * cy); ctx.lineTo(px, py); ctx.lineTo(px + sx * cx, py)
      }
      ctx.stroke()

      const label = `${obj.class} ${pct(obj.score)}`
      ctx.font = '600 13px "Work Sans", system-ui, sans-serif'; ctx.textBaseline = 'middle'
      const tw = ctx.measureText(label).width + 16
      const tx = Math.min(x, w - tw - 4), ty = y > 28 ? y - 26 : y + oh + 30 < h ? y + oh + 4 : y + 6
      ctx.beginPath(); ctx.roundRect(tx, ty, tw, 22, 11); ctx.fill()
      ctx.fillStyle = '#0a0a0e'; ctx.fillText(label, tx + 8, ty + 11.5)
    }
    return growing
  }
  function paint(objects, image, mirror) {
    cancelAnimationFrame(drawingRef.current)
    const show = () => { if (drawBoxes(objects, image, mirror)) drawingRef.current = requestAnimationFrame(show) }
    show()
  }

  const live = started && !cameraError
  liveRef.current = live
  const offline = serviceOnline === false
  // The painting's finds are recorded with their scores, so the slider can
  // answer at once: what falls under it leaves the picture.
  const all = live ? predictions : SAMPLE.objects
  const found = live ? predictions : all.filter(o => o.score >= threshold)
  const under = live ? [] : all.filter(o => o.score < threshold)

  useEffect(() => {
    if (live) { smoothedRef.current = []; drawBoxes([], { width: 4, height: 3 }, true); return }
    const seen = smoothedRef.current
    smoothedRef.current = SAMPLE.objects.filter(o => o.score >= threshold)
      .map((o, i) => ({ ...o, since: seen.find(s => s.bbox === o.bbox)?.since ?? (still() ? 0 : performance.now() + i * 90) }))
    paint(smoothedRef.current, SAMPLE.imageSize, false)
    return () => cancelAnimationFrame(drawingRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, threshold, size])

  const light = (cls) => { litRef.current = cls; if (!live) paint(smoothedRef.current, SAMPLE.imageSize, false) }

  useEffect(() => {
    const el = overlayRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    let first = true
    const ro = new ResizeObserver(() => { if (first) first = false; else setSize(n => n + 1) })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const stop = () => { setStarted(false); setPredictions([]); setFailed(false); setPaused(false); setVideoDims({ w: 0, h: 0 }) }

  const row = (p, i, dim) => (
    <li key={`${p.class}${i}`} onMouseEnter={() => light(p.class)} onMouseLeave={() => light(null)}
      className={`flex min-h-[40px] items-center gap-3 border-b border-line text-[15px] ${dim ? 'opacity-55' : ''}`}>
      <span aria-hidden className="h-3 w-3 flex-none rounded-[4px]" style={{ background: getColor(p.class) }} />
      <span className="flex-1 capitalize text-ink-1">{p.class}</span>
      <span className="font-semibold tabular-nums text-ink-1">{pct(p.score)}</span>
    </li>
  )

  return (
    <Bench
      stage={
        <Stage
          aria-label={live ? 'Your camera' : 'Example: A Friend in Need'}
          dock={
            <>
              {live ? (
                <>
                  <Button variant="secondary" onClick={() => setPaused(p => !p)} icon={paused ? <CaretRightOutlined /> : <PauseOutlined />} className="min-h-[44px] px-5">
                    {paused ? 'Resume' : 'Pause'}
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
              )}
              <p className="min-w-[14rem] flex-1 px-1 text-[13px] leading-snug text-ink-3">
                {live && processMs
                  ? `${processMs} ms for each picture, ${fps} per second.`
                  : offline
                    ? 'The detection service is offline right now, so the camera has to wait. The painting shows real finds.'
                    : 'Small frames go to the server to be checked. Nothing is stored.'}
              </p>
            </>
          }
        >
          <img src="/samples/poker.webp" alt="A Friend in Need by C. M. Coolidge: seven dogs playing poker" className="object-cover" hidden={live} />
          <Result on={live && videoDims.w > 0} how="shutter">
            <video ref={videoRef} autoPlay playsInline muted hidden={!live} onLoadedMetadata={() => { const v = videoRef.current; if (v) setVideoDims({ w: v.videoWidth, h: v.videoHeight }) }}
              className="object-cover" style={{ transform: 'scaleX(-1)' }} />
          </Result>
          <canvas ref={overlayRef} aria-hidden className="sight-fill pointer-events-none" />
          <canvas ref={canvasRef} hidden />
          {!live && !cameraError && <p className="sight-note">Coolidge, 1903, checked by this tool</p>}
          {live && offline && <p role="status" className="sight-note">The detection service is offline right now.</p>}
          {cameraError && <CameraPermission icon="face" error={cameraError} onStart={() => { setCameraError(null); setStarted(true) }} />}
        </Stage>
      }
      panel={
        <Panel aria-label="What was found">
          <p className="text-[34px] font-bold leading-none tracking-tight text-ink-1">
            <Roll quiet value={found.length} /> {found.length === 1 ? 'thing' : 'things'} found
          </p>

          <div className="mt-6">
            <div className="flex items-baseline justify-between gap-3 text-[15px]">
              <label id="sure" className="text-ink-2">How sure it has to be</label>
              <span className="font-semibold tabular-nums text-ink-1">{pct(threshold)}</span>
            </div>
            {/* Every find is a mark at its own score; the knob decides which count. */}
            <div aria-hidden className="relative mx-1.5 mt-3 h-4">
              {all.map((o, i) => (
                <span key={i} className="absolute bottom-0 w-[3px] -translate-x-1/2 rounded-full transition-opacity duration-200"
                  style={{ left: `${Math.min(100, Math.max(0, (o.score - 0.1) / 0.8 * 100))}%`, height: o.score >= threshold ? 16 : 8, background: getColor(o.class), opacity: o.score >= threshold ? 1 : 0.4 }} />
              ))}
            </div>
            <Slider accent="amber" min={0.1} max={0.9} step={0.05} value={threshold} onChange={setThreshold} ariaLabelledByForHandle="sure"
              className="!mt-0" tooltip={{ formatter: v => pct(v) }} />
          </div>

          <ul data-lenis-prevent className="mt-3 max-h-[340px] overflow-y-auto border-t border-line lg:max-h-none lg:min-h-[180px] lg:flex-1 lg:basis-0">
            {found.map((p, i) => row(p, i, false))}
            {under.length > 0 && <li className="pb-1 pt-4 text-[13px] text-ink-3">Not sure enough</li>}
            {under.map((p, i) => row(p, i + 100, true))}
            {live && found.length === 0 && (
              <li className="py-4 text-[15px] text-ink-2">{failed ? 'The detection service stopped answering. Retrying…' : 'Nothing yet. Hold something up to the camera.'}</li>
            )}
          </ul>
          <p className="pt-4 text-[13px] leading-snug text-ink-3">
            {live ? 'YOLOv8-nano on the server knows 80 kinds of things.' : 'Turn it down and it starts to guess: it takes one of the dogs for a person.'}
          </p>
        </Panel>
      }
    />
  )
}

export default ObjectDetect
