// /hand — MediaPipe HandLandmarker runs in WebAssembly on the visitor's
// machine, nothing is sent anywhere. Five modes:
//   view     the 21-point skeleton over the camera
//   draw     pinch index + thumb to lay down a stroke
//   cursor   the index fingertip moves a pointer over the page; pinch = click
//   filters  50 effects that follow the fingertip or a gesture
//   laser    the standalone page public/laserhands.html
// Until a camera runs, HandSample shows every mode on a known picture.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { VideoCameraOutlined, DownloadOutlined, ReloadOutlined, SwapOutlined, FullscreenOutlined } from '@ant-design/icons'
import { Button, Slider } from '../components/ui'
import notify from '../utils/notify'
import { FILTERS, GESTURE_DEFAULTS, FAMILY_ORDER, FAMILY_LABELS } from '../components/luxe/HandFilters'
import { cssVar, onThemeChange } from '../components/redesign/theme'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import { Result } from '../components/redesign/motion'
import CameraPermission from '../components/vision/CameraPermission'
import CursorVisual, { CURSORS } from '../components/vision/CursorVisual'
import HandSample from '../components/vision/HandSample'
import HandTwin, { FINGERS, FINGER_HUES, GESTURE_HANDS } from '../components/vision/HandTwin'
import { Bench, Panel, Stage, Toggle } from '../components/vision/Stage'
import { drawHand } from '../components/vision/drawHand'
import { GESTURE_NAMES, classifyGesture, fingersUp, isPinching } from '../components/vision/handReading'

// The MediaPipe wasm bundle + the .task model are loaded from Google's
// jsDelivr CDN. ~5 MB on first hit, cached aggressively afterwards.
const MEDIAPIPE_WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm'
const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'

const MODES = [
  { key: 'view',    label: 'Skeleton', hue: 'var(--cat-game)', blurb: 'Finds 21 points on every hand.' },
  { key: 'draw',    label: 'Draw',     hue: 'var(--cat-ai)',   blurb: 'Pinch thumb and index finger and you hold a pen.' },
  { key: 'cursor',  label: 'Cursor',   hue: 'var(--cat-eng)',  blurb: 'Your fingertip moves a pointer, a pinch clicks.' },
  { key: 'filters', label: 'Filters',  hue: 'var(--cat-tool)', blurb: '50 effects that follow your fingertip.' },
  { key: 'laser',   label: 'Laser AR', hue: 'var(--rose)',     blurb: 'Neon light between your hands, with sound.' },
]
const COLORS = [
  ['#22d3ee', 'Cyan'], ['#a78bfa', 'Violet'], ['#f472b6', 'Pink'], ['#fbbf24', 'Amber'], ['#34d399', 'Green'],
  ['#f87171', 'Red'], ['#60a5fa', 'Blue'], ['#ffffff', 'White'], ['#0f172a', 'Ink'],
]
const POSES = ['fist', 'peace', 'point', 'open']
const HINTS = {
  view: 'The camera picture never leaves this device.',
  draw: 'Or draw on the picture with the mouse or a finger.',
  cursor: 'Move over the picture to try it.',
  filters: 'Move over the picture to steer it.',
}
const mount = 'min-h-[44px]'

// Lookup map for quick `id → filter` access from the RAF loop.
const FILTERS_BY_ID = FILTERS.reduce((m, f) => { m[f.id] = f; return m }, {})

const OPENING = FILTERS_BY_ID[GESTURE_DEFAULTS.point]   // the painted hand is pointing too

// Paint the active filter onto the overlay canvas. Coordinates are in
// canvas pixels in the MIRRORED frame (so they line up with what the
// user sees on-screen). `t` is millis since the page mounted.
// `id` is a filter id from the FILTERS catalog.
function drawFilter(ctx, id, tipX, tipY, W, H, t) {
  const f = FILTERS_BY_ID[id]
  if (!f) return
  f.render(ctx, tipX, tipY, W, H, t)
}

export default function HandTracking() {
  const videoRef    = useRef(null)
  const overlayRef  = useRef(null)   // skeleton — cleared every frame
  const canvasRef   = useRef(null)   // drawing  — persistent
  const cursorRef   = useRef(null)   // virtual cursor element
  const landmarkerRef = useRef(null)
  const rafRef      = useRef(null)
  const streamRef   = useRef(null)
  // Per-hand previous draw point so both hands can paint independently
  // without snapping a stroke from hand-A's last position to hand-B's
  // current position. Indexed by the hand index reported by MediaPipe.
  const lastDrawPt  = useRef([null, null])
  const lastClickAt = useRef(0)

  const drawnRef    = useRef('')     // '' | 'example' | 'own': what is on the drawing canvas

  const [ready, setReady]   = useState(false)
  const [running, setRunning] = useState(false)
  const [starting, setStarting] = useState(false)
  const { pathname } = useLocation()
  const [mode, setMode] = useState(pathname.startsWith('/draw') ? 'draw' : 'view')
  const [finger, setFinger] = useState(-1)        // brought out on the painted hands
  const [family, setFamily] = useState(OPENING.family)
  const [color, setColor] = useState(COLORS[0][0])
  const [brush, setBrush] = useState(6)
  const [fps, setFps] = useState(0)
  const [gestures, setGestures] = useState(null)  // { handed, fingers, pinch }
  const [activeFilter, setActiveFilter] = useState(null) // detected gesture in filters mode
  // The actual filter id being rendered. Starts with the one for a
  // pointing finger; flips to a gesture-driven id when the user hasn't manually
  // picked anything yet, OR to whatever chip the user clicked.
  const [activeFilterId, setActiveFilterId] = useState(OPENING.id)
  // Tracks whether the user has explicitly clicked a chip. While false
  // (default), the active filter follows the detected gesture. After a
  // click, gestures stop overriding until the user toggles Auto back on.
  const [userPickedFilter, setUserPickedFilter] = useState(false)
  const [cursorStyle, setCursorStyle] = useState('bullseye')

  // Canvas overlay palette — resolved from design tokens once, then
  // re-resolved whenever the site theme flips (canvas can't read CSS
  // vars natively, and per-frame getComputedStyle would be too slow).
  // A layout effect: the example hand below draws in an effect of its own,
  // and those of children run first.
  const paletteRef = useRef(null)
  useLayoutEffect(() => {
    const resolve = () => {
      paletteRef.current = {
        joint:  cssVar('--accent'),                                   // landmark dots
        bone:   cssVar('--cat-game'),                                 // skeleton connections
        pinch:  cssVar('--rose'),                                     // pinch highlight
        marker: `rgb(${cssVar('--ink-1-c')})`,                        // neutral dot over video
        markerSoft: `rgb(${cssVar('--ink-1-c')} / 0.7)`,
        pinchSoft:  `rgb(${cssVar('--accent-c')} / 0.6)`,
        tips: [cssVar('--cat-ai'), cssVar('--cat-eng'), cssVar('--cat-sim'), cssVar('--cat-tool'), cssVar('--cat-game')],
      }
    }
    resolve()
    return onThemeChange(resolve)
  }, [])
  const [whiteboard, setWhiteboard] = useState(false)  // hide video → canvas-only
  const [facingMode, setFacingMode] = useState('user') // 'user' (front) | 'environment' (back) — relevant on phones
  const [error, setError] = useState(null)
  // Coarse touch / narrow viewport detection — Cursor mode doesn't make
  // sense on a touchscreen device, so we hide it there. Pure CSS media
  // queries also stack the layout for us; this gate is just for the
  // mode chip row.
  const [isTouch, setIsTouch] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(hover: none), (max-width: 640px)')
    const sync = () => setIsTouch(mq.matches)
    sync()
    mq.addEventListener?.('change', sync)
    return () => mq.removeEventListener?.('change', sync)
  }, [])
  useEffect(() => { if (isTouch) setMode(m => (m === 'cursor' ? 'view' : m)) }, [isTouch])
  // Used by the spotlight filter — needs the most recent index-tip in
  // canvas pixel coords; updated each frame inside the RAF loop.
  const filterStateRef = useRef({ tip: null, openCenter: null, t0: performance.now() })

  // ── Hot-path refs ──
  // setState fires React re-renders. Calling it every animation frame
  // (60×/sec) tanks performance — went from 6fps before this refactor.
  // We mirror the relevant state into refs so the RAF loop never
  // touches React; an interval flushes refs → state at ~5Hz so the UI
  // stays responsive without the re-render storm.
  const modeRef         = useRef(mode)
  const colorRef        = useRef(color)
  const brushRef        = useRef(brush)
  const gesturesRef     = useRef(null)
  const fpsRef          = useRef(0)
  const activeFilterRef = useRef(null)
  // Filter selection refs — mirrored from state so the RAF loop can
  // read them without re-rendering. activeFilterIdRef holds the id we
  // actually paint; userPickedFilterRef gates the gesture override.
  const activeFilterIdRef = useRef(OPENING.id)
  const userPickedFilterRef = useRef(false)
  useEffect(() => { modeRef.current = mode }, [mode])
  useEffect(() => { colorRef.current = color }, [color])
  useEffect(() => { brushRef.current = brush }, [brush])
  useEffect(() => { activeFilterIdRef.current = activeFilterId }, [activeFilterId])
  useEffect(() => { userPickedFilterRef.current = userPickedFilter }, [userPickedFilter])

  // The model (5 MB) is fetched when somebody reaches for the camera, not
  // when the page opens. A failed load can be tried again.
  const goneRef = useRef(false)
  const modelRef = useRef(null)
  const loadModel = () => (modelRef.current ??= (async () => {
    const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision')
    const filesetResolver = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM)
    const lm = await HandLandmarker.createFromOptions(filesetResolver, {
      baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate: 'GPU' },
      runningMode: 'VIDEO',
      // MediaPipe HandLandmarker accepts up to 4 hands. Bumped from 2
      // so users can experiment with all-fingers-up gesture combos
      // or pair up for 2-person "interaction" demos.
      numHands: 4,
      minHandDetectionConfidence: 0.6,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    })
    if (goneRef.current) { lm.close?.(); return }
    landmarkerRef.current = lm
    setReady(true)
  })().catch((e) => { modelRef.current = null; throw e }))

  useEffect(() => {
    goneRef.current = false
    return () => {
      goneRef.current = true
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      streamRef.current?.getTracks().forEach(t => t.stop())
      landmarkerRef.current?.close?.()
      landmarkerRef.current = null; modelRef.current = null
    }
  }, [])

  // Resize the canvases when the video frame metadata arrives so the
  // overlay pixels line up 1:1 with the camera feed.
  const syncCanvasSize = () => {
    const v = videoRef.current
    if (!v) return
    const w = v.videoWidth, h = v.videoHeight
    for (const c of [overlayRef.current, canvasRef.current]) {
      if (!c) continue
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
    }
  }

  // Guards on the live stream, not on `running`: restart() calls this from
  // a timeout, where `running` is still the value from before stop().
  const openCamera = async (facing) => {
    if (streamRef.current) return
    setStarting(true); setError(null)
    try {
      const model = loadModel()
      model.catch(() => {})   // reported below, once the camera has answered
      // Camera capture target. Bumped to 60fps so a 5090 / modern GPU
      // can actually push 60 — the previous 30fps cap was the real
      // bottleneck on capable hardware, not MediaPipe inference.
      // Only `ideal`, no `min`: a camera that can't reach a minimum is
      // refused outright instead of falling back to what it can do.
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facing,
          width:     { ideal: 1280 },
          height:    { ideal: 720 },
          frameRate: { ideal: 60 },
        },
        audio: false,
      })
      if (goneRef.current) { stream.getTracks().forEach(t => t.stop()); return }
      streamRef.current = stream
      videoRef.current.srcObject = stream
      // iOS Safari requires playsInline (set in JSX) + a user gesture
      // before play(). The Start button is that gesture; awaiting play()
      // surfaces autoplay rejection cleanly.
      await videoRef.current.play()
      setRunning(true)   // the effect on `running` starts the loop
      if (drawnRef.current === 'example') drawnRef.current = ''
      await model.catch(() => { throw new Error('The hand model could not be loaded. Check the connection and try again.') })
    } catch (e) {
      if (goneRef.current) return
      stop()
      setError(e.message || String(e))
    } finally { setStarting(false) }
  }

  const stop = () => {
    setRunning(false)
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    gesturesRef.current = null; setGestures(null)
  }

  const start = () => openCamera(facingMode)
  const restart = (facing = facingMode) => {
    stop()
    setTimeout(() => openCamera(facing), 250)
  }

  const clearDrawing = () => {
    const c = canvasRef.current; if (!c) return
    c.getContext('2d').clearRect(0, 0, c.width, c.height)
    lastDrawPt.current = [null, null]
    drawnRef.current = 'own'
  }

  const saveDrawing = () => {
    const c = canvasRef.current; if (!c) return
    // The canvas is flipped with CSS to match the selfie view, so flip the
    // pixels too or the PNG comes out as a mirror image of what was drawn.
    const out = document.createElement('canvas')
    out.width = c.width; out.height = c.height
    const ctx = out.getContext('2d')
    ctx.translate(out.width, 0); ctx.scale(-1, 1)
    ctx.drawImage(c, 0, 0)
    const url = out.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = url; a.download = `hand-drawing-${Date.now()}.png`
    document.body.appendChild(a); a.click(); a.remove()
    notify.success('Drawing saved as PNG', { title: 'Downloaded' })
  }

  // Cursor mode: dispatch a synthetic click at viewport coords.
  const fireClickAt = (clientX, clientY) => {
    const now = Date.now()
    if (now - lastClickAt.current < 600) return   // debounce 600ms
    lastClickAt.current = now
    const el = document.elementFromPoint(clientX, clientY)
    if (el && el !== cursorRef.current) {
      el.dispatchEvent(new MouseEvent('click', {
        bubbles: true, cancelable: true, view: window,
        clientX, clientY,
      }))
    }
  }

  // Main per-frame work: detect → draw skeleton → handle mode-specific
  // interactions. Re-schedules itself via requestAnimationFrame.
  // CRITICAL: this function MUST NOT call setState — every call would
  // trigger a re-render at 60Hz. Read from *Ref.current, write to
  // *Ref.current. State sync happens via the flush interval below.
  const lastTRef = useRef(performance.now())
  const loop = () => {
    rafRef.current = requestAnimationFrame(loop)
    const lm = landmarkerRef.current
    const v = videoRef.current
    if (!lm || !v || v.readyState < 2) return
    syncCanvasSize()

    const now = performance.now()
    const dt = now - lastTRef.current
    lastTRef.current = now
    if (dt > 0) fpsRef.current = fpsRef.current * 0.85 + (1000 / dt) * 0.15

    let res
    try { res = lm.detectForVideo(v, now) } catch { return }
    const overlay = overlayRef.current?.getContext('2d')
    if (!overlay) return
    overlay.clearRect(0, 0, overlay.canvas.width, overlay.canvas.height)
    // Mirror — webcam feed is mirrored visually so the overlay must be
    // too. We mirror the canvas instead of flipping every coord.
    overlay.save()
    overlay.translate(overlay.canvas.width, 0)
    overlay.scale(-1, 1)

    const hands = res?.landmarks || []
    const W = overlay.canvas.width, H = overlay.canvas.height
    const mode = modeRef.current

    const pal = paletteRef.current
    const summary = hands.map((pts, i) => {
      const fingers = fingersUp(pts)
      const pinch = isPinching(pts, W / H)
      if (mode === 'filters') {
        // Filters mode shows ONLY a single dot on the index tip —
        // no skeleton, no fingertip dots. The visual focus belongs to
        // the gesture-driven filter overlay drawn below.
        overlay.fillStyle = pal.marker
        overlay.beginPath()
        overlay.arc(pts[8].x * W, pts[8].y * H, 9, 0, Math.PI * 2)
        overlay.fill()
        overlay.lineWidth = 2.5
        overlay.strokeStyle = pal.markerSoft
        overlay.beginPath()
        overlay.arc(pts[8].x * W, pts[8].y * H, 15, 0, Math.PI * 2)
        overlay.stroke()
      } else if (mode === 'draw') {
        // Draw mode: skip the full skeleton + knuckle dots — the user
        // just needs a clear pen-tip marker. Halves the per-frame canvas
        // work which is the biggest fps win when both hands are tracked.
        const tipX = ((pts[4].x + pts[8].x) / 2) * W
        const tipY = ((pts[4].y + pts[8].y) / 2) * H
        overlay.fillStyle = pinch ? pal.joint : pal.marker
        overlay.beginPath()
        overlay.arc(tipX, tipY, pinch ? 9 : 6, 0, Math.PI * 2)
        overlay.fill()
        if (pinch) {
          overlay.lineWidth = 2
          overlay.strokeStyle = pal.pinchSoft
          overlay.beginPath()
          overlay.arc(tipX, tipY, 16, 0, Math.PI * 2)
          overlay.stroke()
        }
      } else {
        drawHand(overlay, pts, pal, { pinch })
      }
      return { hand: res?.handednesses?.[i]?.[0]?.categoryName || 'Hand', fingers, pinch }
    })

    overlay.restore()
    gesturesRef.current = summary[0] || null

    // Filters mode → classify the gesture + paint the matching effect
    // OUTSIDE the mirror transform (so coords match what the user sees).
    if (mode === 'filters') {
      const g = hands.length > 0 ? classifyGesture(summary[0].fingers) : null
      activeFilterRef.current = g
      // Decide which filter id to paint:
      // - If user picked one manually, honour that (gestures don't override).
      // - Otherwise follow the gesture's default filter for this frame.
      let filterId = activeFilterIdRef.current
      if (!userPickedFilterRef.current && g && GESTURE_DEFAULTS[g]) {
        filterId = GESTURE_DEFAULTS[g]
        // Reflect into the ref so the chip strip can highlight it.
        if (activeFilterIdRef.current !== filterId) {
          activeFilterIdRef.current = filterId
        }
      }
      // Tip coords default to the visual center when no hand is in
      // frame — so static (non-tip-driven) filters keep looking right.
      let tipX = W / 2, tipY = H / 2
      if (hands.length > 0) {
        tipX = (1 - hands[0][8].x) * W
        tipY = hands[0][8].y * H
      }
      const t = performance.now() - filterStateRef.current.t0
      drawFilter(overlay, filterId, tipX, tipY, W, H, t)
    } else {
      activeFilterRef.current = null
    }

    // ── Mode-specific behaviour ──
    // DRAW supports both hands — each tracked independently. Pinch the
    // index + thumb of either (or both) hands to lay down a stroke.
    if (mode === 'draw') {
      const ctx = canvasRef.current.getContext('2d')
      ctx.strokeStyle = colorRef.current
      ctx.lineWidth = brushRef.current
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      // Up to 2 hands. We index by detection order, not handedness, so
      // a hand swap doesn't reset the pen mid-stroke (close enough for
      // a freehand drawing UX).
      for (let i = 0; i < 2; i++) {
        const lm = hands[i]
        if (!lm) { lastDrawPt.current[i] = null; continue }
        if (!isPinching(lm, W / H)) { lastDrawPt.current[i] = null; continue }
        // Pen tip = midpoint of thumb + index. Canvas has CSS scaleX(-1)
        // so we DON'T mirror in JS — it would double-mirror.
        const px = ((lm[4].x + lm[8].x) / 2) * canvasRef.current.width
        const py = ((lm[4].y + lm[8].y) / 2) * canvasRef.current.height
        const prev = lastDrawPt.current[i]
        if (prev) {
          ctx.beginPath()
          ctx.moveTo(prev.x, prev.y)
          ctx.lineTo(px, py)
          ctx.stroke()
          drawnRef.current = 'own'
        }
        lastDrawPt.current[i] = { x: px, y: py }
      }
    } else {
      // Reset both pens when leaving Draw mode so the next entry starts clean
      lastDrawPt.current[0] = null
      lastDrawPt.current[1] = null
    }

    if (mode === 'cursor' && hands.length > 0 && cursorRef.current) {
      const lm0 = hands[0]
      // Index fingertip = cursor position, mirrored to feel natural. The
      // middle 70% of the camera frame covers the whole viewport, so every
      // button on the page is within reach without leaving the frame.
      const reach = (n) => Math.min(1, Math.max(0, (n - 0.15) / 0.7))
      const x = reach(1 - lm0[8].x) * (window.innerWidth - 1)
      const y = reach(lm0[8].y) * (window.innerHeight - 1)
      cursorRef.current.style.transform = `translate(calc(${x}px - 50%), calc(${y}px - 50%))`
      if (isPinching(lm0, W / H)) {
        cursorRef.current.dataset.state = 'click'
        fireClickAt(x, y)
      } else {
        cursorRef.current.dataset.state = 'idle'
      }
    }
  }

  // Start / stop the RAF loop on running flips ONLY. Mode / color /
  // brush changes don't need a loop restart because the loop reads them
  // from refs each frame.
  useEffect(() => {
    if (!running) return
    lastTRef.current = performance.now()
    loop()
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running])

  // Sync refs → React state at 5Hz. This keeps the UI bits that depend
  // on `gestures` / `fps` / `activeFilter` responsive without paying
  // for a re-render every animation frame. 5Hz is fast enough that
  // the FPS counter and the gesture chip feel live but slow enough
  // that React's re-render cost is negligible.
  useEffect(() => {
    if (!running) return
    const iv = setInterval(() => {
      setGestures(gesturesRef.current)
      setFps(fpsRef.current)
      setActiveFilter((prev) => prev === activeFilterRef.current ? prev : activeFilterRef.current)
      // Mirror the ref-driven filter id back into state so the chip
      // strip highlights the gesture-selected filter when in Auto mode.
      setActiveFilterId((prev) => prev === activeFilterIdRef.current ? prev : activeFilterIdRef.current)
    }, 200)
    return () => clearInterval(iv)
  }, [running])

  const reading = running ? gestures : null
  const upCount = reading ? FINGERS.filter(f => reading.fingers[f]).length : 0
  const headline = !running ? '2 hands found' : !reading ? 'No hand yet' : reading.pinch ? 'Pinching'
    : GESTURE_NAMES[classifyGesture(reading.fingers)] || `${upCount} finger${upCount === 1 ? '' : 's'} out`

  const current = MODES.find(m => m.key === mode)
  const rail = useMemo(() => MODES.filter(m => !(isTouch && m.key === 'cursor')).map(({ key, label, hue }) => ({ key, label, hue })), [isTouch])
  const cursor = CURSORS.find(c => c.id === cursorStyle) || CURSORS[0]
  const pickFilter = (id) => { setActiveFilterId(id); setUserPickedFilter(true) }
  const sample = !running && !error

  const startButton = (
    <Button variant="primary" icon={<VideoCameraOutlined />} onClick={start} loading={starting} onPointerEnter={() => loadModel().catch(() => {})}
      className="min-h-[48px] px-6 text-base font-semibold">
      Start camera
    </Button>
  )

  return (
    <div className="relative min-h-screen overflow-hidden bg-bg pb-24 page-top text-ink-1">
      <AmbientBackdrop hues={['var(--cat-game)', 'var(--cat-eng)']} />
      <div className="sight-font relative mx-auto max-w-container px-5 sm:px-6">
        <header>
          <SplitHeading as="h1" text="Track hands, *draw with a pinch*"
            className="text-[clamp(2.4rem,4.6vw,3.75rem)] font-extrabold leading-[1.02] tracking-tight" />
          <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <CategoryRail kind="tabs" label="What your hand does" panelId="hand-mode" marks={false} options={rail} value={mode} onChange={setMode} className="min-w-0" />
            <p className="text-[16px] leading-snug text-ink-2">{current.blurb}</p>
          </div>
        </header>

        {/* SVG filter defs — used by the VHS filter to slightly shift the
            picture's RGB channels for that chromatic-aberration look. The CSS
            filter URL below references it. */}
        <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
          <defs>
            <filter id="hand-vhs" x="-5%" y="-5%" width="110%" height="110%">
              <feColorMatrix in="SourceGraphic" type="matrix" result="r"
                values="1 0 0 0 0   0 0 0 0 0   0 0 0 0 0   0 0 0 1 0" />
              <feColorMatrix in="SourceGraphic" type="matrix" result="g"
                values="0 0 0 0 0   0 1 0 0 0   0 0 0 0 0   0 0 0 1 0" />
              <feColorMatrix in="SourceGraphic" type="matrix" result="b"
                values="0 0 0 0 0   0 0 0 0 0   0 0 1 0 0   0 0 0 1 0" />
              <feOffset in="r" dx="3"  dy="0" result="ro" />
              <feOffset in="b" dx="-3" dy="0" result="bo" />
              <feBlend in="g" in2="ro" mode="screen" result="rg" />
              <feBlend in="rg" in2="bo" mode="screen" />
            </filter>
          </defs>
        </svg>

        <div id="hand-mode" role="tabpanel" aria-label={current.label} className="mt-5">
          {/* The laser page is a page of its own with its own camera. The stage
              below stays mounted meanwhile, so coming back is instant. */}
          {mode === 'laser' && (
            <Stage ratio="16 / 9" aria-label="Laser AR" className="mo-rise"
              dock={
                <>
                  <Button variant="secondary" icon={<FullscreenOutlined />} href="/laserhands.html" target="_blank" rel="noopener noreferrer" className={`${mount} px-5`}>Open full screen</Button>
                  <p className="px-1 text-[13px] text-ink-3">Turn the sound up. It asks for the camera itself.</p>
                </>
              }>
              <iframe title="Laser Hands AR" src="/laserhands.html" allow="camera; microphone; autoplay" className="sight-fill min-h-[420px] border-0" />
            </Stage>
          )}

          <div hidden={mode === 'laser'}>
            <Bench
              stage={
                <Stage ratio="16 / 10" aria-label={running ? 'Your camera' : 'Example: the Creation of Adam'}
                  dock={
                    <>
                      {running ? (
                        <>
                          <Button variant="secondary" onClick={stop} className={`${mount} px-5`}>Stop camera</Button>
                          <Button variant="ghost" icon={<SwapOutlined />} className={`${mount} px-4`}
                            onClick={() => {
                              const next = facingMode === 'user' ? 'environment' : 'user'
                              setFacingMode(next)
                              restart(next)
                            }}>Switch camera</Button>
                          <Button variant="ghost" icon={<ReloadOutlined />} onClick={() => restart()} className={`${mount} px-4`}>Restart</Button>
                        </>
                      ) : error ? (
                        <Button variant="secondary" onClick={() => setError(null)} className={`${mount} px-5`}>Back to the painting</Button>
                      ) : startButton}
                      {mode === 'draw' && <span className="sm:ml-auto"><Toggle on={whiteboard} onChange={setWhiteboard}>{running ? 'Hide the camera' : 'Hide the picture'}</Toggle></span>}
                      {sample && <p className={`px-1 text-[13px] leading-snug text-ink-3 ${mode === 'draw' ? 'w-full' : ''}`}>{HINTS[mode]}</p>}
                    </>
                  }>
                {!running && (
                  <HandSample mode={mode} overlayRef={overlayRef} canvasRef={canvasRef} paletteRef={paletteRef} filterId={activeFilterId}
                    color={color} brush={brush} blank={whiteboard} cursor={cursor} drawnRef={drawnRef} only={finger} />
                )}
                {/* The video keeps playing while it is hidden, so MediaPipe still gets its frames. */}
                <Result on={running} how="shutter">
                  <video ref={videoRef} hidden={!running} className="object-cover"
                    style={{
                      transform: 'scaleX(-1)',
                      filter: (mode === 'filters' && activeFilterId === 'vhs-aberration') ? 'url(#hand-vhs)' : 'none',
                      opacity: (mode === 'draw' && whiteboard) ? 0 : 1,
                      transition: 'opacity 200ms',
                    }}
                    playsInline muted />
                </Result>
                {/* object-cover, like the video: otherwise a 16:9 camera is cropped
                    but its overlay is squeezed, and the skeleton slides off the hand. */}
                <canvas ref={canvasRef} aria-hidden className="sight-fill pointer-events-none object-cover"
                  style={{ transform: 'scaleX(-1)', visibility: mode === 'draw' ? 'visible' : 'hidden' }} />
                <canvas ref={overlayRef} aria-hidden className="sight-fill pointer-events-none object-cover" />

                {running && (
                  <p role="status" className="sight-note">
                    {!ready ? 'Getting the hand model…' : gestures ? `${gestures.hand} hand${gestures.pinch ? ', pinching' : ''} · ${fps.toFixed(0)} fps` : 'Hold a hand in front of the camera'}
                  </p>
                )}
                {sample && mode === 'view' && <p className="sight-note">Michelangelo, 1512, read by this tool</p>}
                {error && !running && <CameraPermission icon="hand" error={error} loading={starting} onStart={start} />}
              </Stage>
              }
              panel={
                <Panel aria-label={current.label}>
                  {mode === 'view' && (
                    <>
                      <div className="flex items-center gap-5">
                        <HandTwin fingers={running ? reading?.fingers : finger < 0 ? GESTURE_HANDS.open : { [FINGERS[finger]]: true }} pinch={reading?.pinch} label={headline} className="h-[150px] w-[120px] flex-none" />
                        <div className="min-w-0">
                          <p key={headline} className="mo-pop text-[30px] font-bold leading-[1.05] tracking-tight">{headline}</p>
                          <p className="mt-2 text-[15px] text-ink-2">{running ? (reading ? `${reading.hand} hand` : 'Hold one up to the camera') : '21 points on each'}</p>
                        </div>
                      </div>
                      <dl className="mt-6 border-t border-line text-[16px]">
                        {FINGERS.map((f, i) => (
                          <div key={f} className="flex items-center gap-3 border-b border-line py-3"
                            onPointerEnter={() => setFinger(i)} onPointerLeave={() => setFinger(-1)}>
                            <span aria-hidden className="h-3 w-3 flex-none rounded-full" style={{ background: FINGER_HUES[f] }} />
                            <dt className="flex-1 text-ink-2">{f === 'pinky' ? 'Little finger' : `${f[0].toUpperCase()}${f.slice(1)}${f === 'thumb' ? '' : ' finger'}`}</dt>
                            <dd className="font-semibold text-ink-1">{!running ? '4 points' : !reading ? '–' : reading.fingers[f] ? 'Out' : 'Folded'}</dd>
                          </div>
                        ))}
                      </dl>
                      <p className="mt-auto pt-5 text-[13px] leading-snug text-ink-3">
                        {running ? 'Up to four hands at once. The panel reads the first one.' : 'The last point is the wrist. With the camera on, the drawn hand copies yours.'}
                      </p>
                    </>
                  )}

                  {mode === 'draw' && (
                    <>
                      <h2 className="text-[22px] font-bold tracking-tight">Your pen</h2>
                      <div role="group" aria-label="Colour" className="mt-4 flex flex-wrap gap-x-0.5 gap-y-2 sm:-mx-1">
                        {COLORS.map(([c, name]) => (
                          <Button key={c} variant="subtle" aria-label={name} aria-pressed={color === c} title={name} onClick={() => setColor(c)} className="sight-paint" style={{ '--paint': c }}><span /></Button>
                        ))}
                      </div>
                      <div className="mt-6 flex items-baseline justify-between text-[15px]">
                        <span id="hand-brush" className="text-ink-2">Line width</span>
                        <span className="font-semibold tabular-nums">{brush} px</span>
                      </div>
                      <Slider min={2} max={24} value={brush} onChange={setBrush} ariaLabelledByForHandle="hand-brush" tooltip={{ formatter: (v) => `${v} px` }} />
                      <svg viewBox="0 0 320 70" className="mt-3 w-full rounded-2xl bg-[#0b0b10]" aria-hidden>
                        <path d="M28 42c26-30 50-30 66-6s34 26 52 2 36-28 56-6 48 26 90-6" fill="none" stroke={color} strokeWidth={brush} strokeLinecap="round" />
                      </svg>
                      <p className="mt-5 text-[15px] leading-snug text-ink-2">Pinch to put the pen down, open the fingers to lift it. Both hands can draw.</p>
                      <div className="mt-auto flex flex-wrap gap-2 pt-6">
                        <Button variant="primary" icon={<DownloadOutlined />} onClick={saveDrawing} className="min-h-[48px] flex-1 px-5 text-base font-semibold">Save as PNG</Button>
                        <Button variant="secondary" onClick={clearDrawing} className="min-h-[48px] px-5">Clear</Button>
                      </div>
                    </>
                  )}

                  {mode === 'cursor' && (
                    <>
                      <h2 className="text-[22px] font-bold tracking-tight">Your pointer</h2>
                      <ul className="mt-4 grid grid-cols-4 gap-2.5">
                        {CURSORS.map(c => (
                          <li key={c.id}>
                            <Button variant="subtle" aria-pressed={cursorStyle === c.id} onClick={() => setCursorStyle(c.id)} className="sight-choice">
                              <span className="grid h-14 place-items-center"><CursorVisual id={c.id} accent={c.accent} state="idle" /></span>
                              <span>{c.label}</span>
                            </Button>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-auto pt-6 text-[15px] leading-snug text-ink-2">With the camera on it floats over the whole page: point at any button and pinch to press it.</p>
                    </>
                  )}

                  {mode === 'filters' && (
                    <>
                      <div className="flex items-center justify-between gap-3">
                        <h2 className="text-[22px] font-bold tracking-tight">{FILTERS_BY_ID[activeFilterId]?.name}</h2>
                        <Toggle on={!userPickedFilter} onChange={(on) => setUserPickedFilter(!on)}>By gesture</Toggle>
                      </div>
                      <ul className="mt-4 grid grid-cols-2 gap-2">
                        {POSES.map(g => (
                          <li key={g}>
                            <Button variant="subtle" className="sight-pose"
                              data-on={!userPickedFilter && (running ? activeFilter === g : activeFilterId === GESTURE_DEFAULTS[g])}
                              onClick={() => { setUserPickedFilter(false); setActiveFilterId(GESTURE_DEFAULTS[g]) }}>
                              <HandTwin fingers={GESTURE_HANDS[g]} className="h-12 w-9 flex-none" />
                              <span className="min-w-0 leading-tight">
                                <span className="block text-[14px] font-semibold text-ink-1">{GESTURE_NAMES[g]}</span>
                                <span className="mt-0.5 block text-[13px] text-ink-2">{FILTERS_BY_ID[GESTURE_DEFAULTS[g]].name}</span>
                              </span>
                            </Button>
                          </li>
                        ))}
                      </ul>
                      <CategoryRail small marks={false} label="Kind of filter" unit={['filter', 'filters']} value={family} onChange={setFamily} className="mt-5"
                        options={FAMILY_ORDER.map(k => ({ key: k, label: FAMILY_LABELS[k], count: FILTERS.filter(f => f.family === k).length }))} />
                      <ul className="mt-4 grid grid-cols-4 gap-2.5 sm:grid-cols-5 lg:grid-cols-4">
                        {FILTERS.filter(f => f.family === family).map(f => (
                          <li key={f.id}><FilterPicture filter={f} on={activeFilterId === f.id} onPick={() => pickFilter(f.id)} /></li>
                        ))}
                      </ul>
                    </>
                  )}
                </Panel>
              }
            />
          </div>
        </div>
      </div>

      {/* Virtual cursor — only meaningful in cursor mode. */}
      {mode === 'cursor' && running && (
        <div ref={cursorRef}
          data-state="idle"
          className="fixed top-0 left-0 z-[60] pointer-events-none flex items-center justify-center
                     -translate-x-1/2 -translate-y-1/2 w-10 h-10">
          <CursorVisual id={cursor.id} accent={cursor.accent}
            state={cursorRef.current?.dataset?.state || 'idle'} />
        </div>
      )}
    </div>
  )
}

/** A filter as a small picture of itself on the painted hands. */
function FilterPicture({ filter, on, onPick }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current, ctx = c.getContext('2d'), img = new Image()
    img.onload = () => {
      // The effects count in pixels, so they are drawn at half the size of the stage and shrunk.
      const W = 480, H = 480, k = c.width / W
      ctx.setTransform(k, 0, 0, k, 0, 0)
      ctx.drawImage(img, 220, 60, 620, 620, 0, 0, W, H)
      const top = document.createElement('canvas'); top.width = W; top.height = H
      filter.render(top.getContext('2d'), W * 0.52, H * 0.6, W, H, 1400)
      ctx.drawImage(top, 0, 0)
    }
    img.src = '/samples/hands.webp'
    return () => { img.onload = null }
  }, [filter])
  return (
    <Button variant="subtle" aria-pressed={on} onClick={onPick} className="sight-filter">
      <canvas ref={ref} width="176" height="176" aria-hidden />
      <span>{filter.name}</span>
    </Button>
  )
}
