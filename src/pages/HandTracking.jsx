import { useEffect, useRef, useState } from 'react'
import { Button, Slider } from '../components/ui'
import {
  PlayCircleFilled, PauseCircleFilled, ReloadOutlined, DownloadOutlined,
  EyeOutlined, HighlightOutlined, AimOutlined, ClearOutlined,
  BgColorsOutlined, ThunderboltOutlined, FullscreenOutlined,
} from '@ant-design/icons'
import notify from '../utils/notify'
import { FILTERS, GESTURE_DEFAULTS, FAMILY_ORDER, FAMILY_LABELS } from '../components/luxe/HandFilters'
import { cssVar, onThemeChange } from '../components/redesign/theme'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import { Result } from '../components/redesign/motion'
import CameraPermission from '../components/vision/CameraPermission'

// Hand-tracking page. MediaPipe HandLandmarker runs in WebAssembly on
// the user's machine — no BE round-trip, ~30-60fps on modern hardware.
// Three modes:
//   • View   — just renders the 21-point skeleton over the webcam feed
//   • Draw   — pinch index + thumb to lay down a stroke on the canvas
//   • Cursor — index fingertip moves a virtual cursor; pinch = click

// The MediaPipe wasm bundle + the .task model are loaded from Google's
// jsDelivr CDN. ~5 MB on first hit, cached aggressively afterwards.
const MEDIAPIPE_WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm'
const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'

// Bone-pair connections between the 21 hand landmarks. Used to draw the
// skeleton lines. (MediaPipe's official HAND_CONNECTIONS table.)
const HAND_BONES = [
  [0, 1], [1, 2], [2, 3], [3, 4],          // thumb
  [0, 5], [5, 6], [6, 7], [7, 8],          // index
  [5, 9], [9, 10], [10, 11], [11, 12],     // middle
  [9, 13], [13, 14], [14, 15], [15, 16],   // ring
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],  // pinky + palm
]
const FINGERTIPS = { thumb: 4, index: 8, middle: 12, ring: 16, pinky: 20 }

const COLORS = [
  '#22d3ee', '#a78bfa', '#f472b6', '#fbbf24', '#34d399',
  '#f87171', '#60a5fa', '#ffffff', '#0f172a',
]

// Cursor visual presets — purely CSS / SVG, no model change. Each renders
// inside the same fixed-position element so only `class` + content swap.
const CURSORS = [
  { id: 'bullseye',  label: '🎯 Bullseye', accent: 'var(--accent)' },
  { id: 'dot',       label: '⚪ Dot',       accent: 'var(--cat-eng)' },
  { id: 'ring',      label: '⭕ Ring',      accent: 'var(--cat-sim)' },
  { id: 'crosshair', label: '✚ Crosshair', accent: 'var(--cat-game)' },
  { id: 'star',      label: '⭐ Star',      accent: 'var(--cat-ai)' },
  { id: 'sparkle',   label: '✨ Sparkle',   accent: 'var(--cat-tool)' },
  { id: 'laser',     label: '🔴 Laser',     accent: 'var(--rose)' },
]

// Renders the active cursor's visual. `state` is 'idle' | 'click' so each
// style can react to the pinch (e.g. pulse, recolor, scale).
function CursorVisual({ id, accent, state }) {
  const clicking = state === 'click'
  const common = `transition-transform duration-100 ${clicking ? 'scale-150' : ''}`
  if (id === 'bullseye') {
    return (
      <svg viewBox="0 0 24 24" className={`w-7 h-7 ${common}`}>
        <circle cx="12" cy="12" r="10" fill="none" stroke={accent} strokeWidth="1.5" opacity="0.55" />
        <circle cx="12" cy="12" r="6"  fill="none" stroke={accent} strokeWidth="1.5" />
        <circle cx="12" cy="12" r="2.5" fill={clicking ? 'var(--accent-ink)' : accent} />
      </svg>
    )
  }
  if (id === 'dot') {
    return <div className={`w-5 h-5 rounded-full ${common}`}
      style={{ background: accent, boxShadow: `0 0 12px ${accent}` }} />
  }
  if (id === 'ring') {
    return <div className={`w-7 h-7 rounded-full border-[3px] ${common}`}
      style={{ borderColor: accent, background: clicking ? `color-mix(in srgb, ${accent} 33%, transparent)` : 'transparent' }} />
  }
  if (id === 'crosshair') {
    return (
      <svg viewBox="0 0 24 24" className={`w-8 h-8 ${common}`}>
        <line x1="12" y1="2" x2="12" y2="22" stroke={accent} strokeWidth="1.5" />
        <line x1="2" y1="12" x2="22" y2="12" stroke={accent} strokeWidth="1.5" />
        <circle cx="12" cy="12" r="3" fill="none" stroke={accent} strokeWidth="1.5" />
        {clicking && <circle cx="12" cy="12" r="1.5" fill={accent} />}
      </svg>
    )
  }
  if (id === 'star') {
    return (
      <svg viewBox="0 0 24 24" className={`w-7 h-7 drop-shadow-[0_0_6px_currentColor] ${common}`}
        style={{ color: accent }}>
        <path d="M12 2 L14 9 L22 10 L16 14 L18 22 L12 18 L6 22 L8 14 L2 10 L10 9 Z"
          fill={accent} stroke="rgba(0,0,0,0.4)" strokeWidth="0.5" />
      </svg>
    )
  }
  if (id === 'sparkle') {
    return (
      <svg viewBox="0 0 24 24" className={`w-8 h-8 ${common}`}>
        <path d="M12 3 L13 11 L21 12 L13 13 L12 21 L11 13 L3 12 L11 11 Z"
          fill={accent} />
        {clicking && <circle cx="12" cy="12" r="3" fill="var(--accent-ink)" opacity="0.7" />}
      </svg>
    )
  }
  // laser
  return (
    <div className={`relative w-5 h-5 ${common}`}>
      <div className="absolute inset-0 rounded-full"
        style={{ background: accent, boxShadow: `0 0 18px 6px ${accent}, 0 0 4px 1px var(--glass-hi) inset` }} />
      {clicking && <div className="absolute -inset-2 rounded-full border-2 animate-ping"
        style={{ borderColor: accent }} />}
    </div>
  )
}

// Euclidean distance between two normalized landmarks (x, y in [0,1]).
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

// Detect a pinch — thumb tip + index tip within a small radius.
// Threshold is in normalized image coordinates; ~0.05 is a tight pinch.
const isPinching = (lm) => lm && dist(lm[4], lm[8]) < 0.055

// Classify the 4 hand gestures used by the Filters mode. Returns one of
// 'fist' | 'peace' | 'point' | 'open' | null. Order matters — peace must
// be matched before "point" since both have the index finger up.
const classifyGesture = (fingers) => {
  if (!fingers) return null
  const { thumb, index, middle, ring, pinky } = fingers
  const up = [thumb, index, middle, ring, pinky].filter(Boolean).length
  if (up === 0) return 'fist'
  if (index && middle && !ring && !pinky) return 'peace'
  if (index && !middle && !ring && !pinky) return 'point'
  if (up >= 4) return 'open'
  return null
}

// Lookup map for quick `id → filter` access from the RAF loop.
const FILTERS_BY_ID = FILTERS.reduce((m, f) => { m[f.id] = f; return m }, {})

// Reverse of GESTURE_DEFAULTS: filterId → gesture name. Used to badge
// gesture-activated filters in the chip strip so users see how to swap
// without manually clicking.
const FILTER_GESTURE = Object.entries(GESTURE_DEFAULTS)
  .reduce((m, [gesture, filterId]) => { m[filterId] = gesture; return m }, {})
const GESTURE_GLYPH = { fist: '✊', peace: '✌', point: '☝', open: '✋' }

// Paint the active filter onto the overlay canvas. Coordinates are in
// canvas pixels in the MIRRORED frame (so they line up with what the
// user sees on-screen). `t` is millis since the page mounted.
// `id` is a filter id from the FILTERS catalog.
function drawFilter(ctx, id, tipX, tipY, W, H, t) {
  const f = FILTERS_BY_ID[id]
  if (!f) return
  f.render(ctx, tipX, tipY, W, H, t)
}

// Which fingers are extended? Each finger uses the "tip above the
// middle joint" heuristic in normalized image space.
const fingersUp = (lm) => {
  if (!lm) return { thumb: false, index: false, middle: false, ring: false, pinky: false }
  const tipY = (i, mcp) => lm[i].y < lm[mcp].y
  const tipX = (i, mcp) => Math.abs(lm[i].x - lm[mcp].x) > 0.04
  return {
    thumb:  tipX(4, 2),
    index:  tipY(8, 6),
    middle: tipY(12, 10),
    ring:   tipY(16, 14),
    pinky:  tipY(20, 18),
  }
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

  const [ready, setReady]   = useState(false)
  const [running, setRunning] = useState(false)
  const [mode, setMode] = useState('view')        // view | draw | cursor | filters | laser
  const [color, setColor] = useState(COLORS[0])
  const [brush, setBrush] = useState(6)
  const [fps, setFps] = useState(0)
  const [gestures, setGestures] = useState(null)  // { handed, fingers, pinch }
  const [activeFilter, setActiveFilter] = useState(null) // detected gesture in filters mode
  // The actual filter id being rendered. Defaults to the first catalog
  // entry; flips to a gesture-driven id when the user hasn't manually
  // picked anything yet, OR to whatever chip the user clicked.
  const [activeFilterId, setActiveFilterId] = useState(FILTERS[0].id)
  // Tracks whether the user has explicitly clicked a chip. While false
  // (default), the active filter follows the detected gesture. After a
  // click, gestures stop overriding until the user toggles Auto back on.
  const [userPickedFilter, setUserPickedFilter] = useState(false)
  const [cursorStyle, setCursorStyle] = useState('bullseye')

  // Canvas overlay palette — resolved from design tokens once, then
  // re-resolved whenever the site theme flips (canvas can't read CSS
  // vars natively, and per-frame getComputedStyle would be too slow).
  const paletteRef = useRef(null)
  useEffect(() => {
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
  const [loadTry, setLoadTry] = useState(0)            // bumped by "Try again" when the model didn't load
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
  const activeFilterIdRef = useRef(FILTERS[0].id)
  const userPickedFilterRef = useRef(false)
  useEffect(() => { modeRef.current = mode }, [mode])
  useEffect(() => { colorRef.current = color }, [color])
  useEffect(() => { brushRef.current = brush }, [brush])
  useEffect(() => { activeFilterIdRef.current = activeFilterId }, [activeFilterId])
  useEffect(() => { userPickedFilterRef.current = userPickedFilter }, [userPickedFilter])

  useEffect(() => { document.title = 'Hand Tracking · Sid' }, [])

  // Load MediaPipe HandLandmarker on mount (and again on a retry).
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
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
        if (cancelled) { lm.close?.(); return }
        landmarkerRef.current = lm
        setReady(true)
      } catch (e) {
        if (!cancelled) setError(`Couldn't load MediaPipe: ${e?.message || 'network error'}`)
      }
    })()
    return () => {
      cancelled = true
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      streamRef.current?.getTracks().forEach(t => t.stop())
      landmarkerRef.current?.close?.()
    }
  }, [loadTry])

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
    if (!ready || streamRef.current) return
    try {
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
      // Log the actual capture rate we got so the user can verify the
      // bump took effect — some webcams cap themselves below 60.
      const track = stream.getVideoTracks()[0]
      try {
        const settings = track.getSettings?.()
        if (settings) {
          // eslint-disable-next-line no-console
          console.log(`[HandTracking] camera: ${settings.width}×${settings.height} @ ${settings.frameRate ?? '?'}fps`)
        }
      } catch {}
      streamRef.current = stream
      videoRef.current.srcObject = stream
      // iOS Safari requires playsInline (set in JSX) + a user gesture
      // before play(). The Start button is that gesture; awaiting play()
      // surfaces autoplay rejection cleanly.
      await videoRef.current.play()
      setRunning(true); setError(null)   // the effect on `running` starts the loop
    } catch (e) {
      stop()
      setError(`Camera blocked: ${e.message}`)
      notify.error(e.message, { title: 'Camera unavailable' })
    }
  }

  const stop = () => {
    setRunning(false)
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
  }

  const start = () => {
    if (ready) return openCamera(facingMode)
    setError(null)
    setLoadTry(n => n + 1)
  }
  const restart = (facing = facingMode) => {
    stop()
    setTimeout(() => openCamera(facing), 250)
  }

  const clearDrawing = () => {
    const c = canvasRef.current; if (!c) return
    c.getContext('2d').clearRect(0, 0, c.width, c.height)
    lastDrawPt.current = [null, null]
    notify.info('Canvas cleared', { title: 'Cleared' })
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
      const pinch = isPinching(pts)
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
        // Full skeleton (View / Cursor modes) — emerald connections,
        // accent joints, category-hue fingertips (all design tokens).
        overlay.lineWidth = 3
        overlay.strokeStyle = pinch ? pal.pinch : pal.bone
        overlay.beginPath()
        for (const [a, b] of HAND_BONES) {
          overlay.moveTo(pts[a].x * W, pts[a].y * H)
          overlay.lineTo(pts[b].x * W, pts[b].y * H)
        }
        overlay.stroke()
        overlay.fillStyle = pal.joint
        for (const p of pts) {
          overlay.beginPath()
          overlay.arc(p.x * W, p.y * H, 4, 0, Math.PI * 2)
          overlay.fill()
        }
        Object.values(FINGERTIPS).forEach((idx, i) => {
          overlay.fillStyle = pal.tips[i]
          overlay.beginPath()
          overlay.arc(pts[idx].x * W, pts[idx].y * H, 7, 0, Math.PI * 2)
          overlay.fill()
        })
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
        if (!isPinching(lm)) { lastDrawPt.current[i] = null; continue }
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
      if (isPinching(lm0)) {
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

  return (
    // overflow-x-hidden defensively prevents any overlong row (chips,
    // status pill, gesture chip) from forcing a horizontal scrollbar
    // on narrow phones.
    <div className="relative min-h-screen bg-bg text-ink-1 pt-24 sm:pt-32 pb-12 overflow-x-hidden">
      <AmbientBackdrop hues={['var(--cat-game)', 'var(--cat-eng)']} />
      <div className="relative max-w-5xl mx-auto px-3 sm:px-6">
        {/* Hero — mobile-tuned: shorter body on phone, no horizontal overflow. */}
        <header className="text-center mb-6 sm:mb-8">
          <SplitHeading as="h1" className="text-h2 sm:text-h1 font-extrabold tracking-tight"
            text="Track hands, *draw with a pinch*" />
          <p className="text-ink-2 text-[13px] sm:text-body mt-3 max-w-xl mx-auto leading-relaxed px-2">
            <span className="hidden sm:inline">
              21-point hand skeleton, four modes — inspect the bones, draw on a
              whiteboard by pinching, pilot a cursor, or paint live filters with
              hand gestures.
            </span>
            <span className="sm:hidden">
              4 modes: skeleton, draw, filters &amp; cursor. All in-browser.
            </span>
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2 font-mono text-caption text-ink-3">
            <span className="px-2.5 py-1 rounded-full border border-line bg-surface-1">21 landmarks</span>
            <span className="px-2.5 py-1 rounded-full border border-line bg-surface-1">50 filters</span>
            <span className="px-2.5 py-1 rounded-full border border-line bg-surface-1">
              {running ? `live · ${fps.toFixed(0)} fps` : 'runs in-browser'}
            </span>
          </div>
        </header>

        {/* Mode chips — top-level tabs for the page. Cursor mode is
            hidden on touch devices since pointer-by-finger is pointless
            on a touchscreen. On phone the row scrolls horizontally
            instead of wrapping so the chips stay one neat strip. */}
        <div data-mo-tabs className="flex items-center justify-start sm:justify-center gap-1.5 sm:gap-2 mb-4
                        overflow-x-auto -mx-1 px-1 pb-1
                        snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[
            { id: 'view',    icon: <EyeOutlined />,       label: 'Skeleton' },
            { id: 'draw',    icon: <HighlightOutlined />, label: 'Draw' },
            ...(isTouch ? [] : [{ id: 'cursor', icon: <AimOutlined />, label: 'Cursor' }]),
            { id: 'filters', icon: <BgColorsOutlined />,  label: 'Filters' },
            { id: 'laser',   icon: <ThunderboltOutlined />, label: 'Laser AR' },
          ].map(m => {
            const active = mode === m.id
            return (
              <button key={m.id} onClick={() => setMode(m.id)} aria-pressed={active}
                className={`shrink-0 snap-start inline-flex items-center gap-1.5
                            px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0
                            rounded-lg text-[11px] sm:text-xs font-bold
                            border-2 transition-colors ${
                  active
                    ? 'border-transparent bg-accent text-accent-ink'
                    : 'border-line bg-surface-1/40 text-ink-2 hover:border-line-strong hover:text-ink-1'
                }`}>
                {m.icon} {m.label}
              </button>
            )
          })}
        </div>

        {/* SVG filter defs — used by the VHS gesture (peace sign) to
            slightly shift the camera's RGB channels for that
            chromatic-aberration look. The CSS filter URL below references
            it. Defs only need to exist once in the document. */}
        <svg width="0" height="0" style={{ position: 'absolute' }}>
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

        {/* Laser AR mode — drops in the standalone laserhands page via an
            iframe. The iframe runs its OWN MediaPipe + camera (browser
            grants nested camera access once permission is given), so the
            parent's video/MediaPipe pipeline is irrelevant here. The
            existing video element stays mounted so flipping back to other
            modes is instant. */}
        {mode === 'laser' && (
          <div className="mo-rise relative rounded-lg overflow-hidden border border-emerald-500/40 bg-bg"
            style={{ aspectRatio: '16 / 10' }}>
            <iframe
              title="Laser Hands AR"
              src="/laserhands.html"
              allow="camera; microphone; autoplay"
              className="absolute inset-0 w-full h-full"
              style={{ border: 0 }}
            />
            <div className="absolute top-3 left-3 inline-flex items-center gap-2 px-2.5 py-1
                            rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-[10px] font-mono text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> Laser AR
            </div>
            <a href="/laserhands.html" target="_blank" rel="noopener noreferrer"
              className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1
                         rounded-lg bg-bg/85 border border-line-strong hover:border-emerald-400
                         text-[10px] font-semibold text-ink-2 hover:text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] transition-colors">
              <FullscreenOutlined /> Open fullscreen
            </a>
          </div>
        )}

        {/* Video stage. In whiteboard mode (draw tab only) we hide the
            camera so the canvas is the focal surface — the user paints
            on a clean dark canvas, not over their face. The video keeps
            playing in the background (kept off-screen, not paused) so
            MediaPipe still receives frames. */}
        {/* min-h until the feed is on: on phones 4:3 is shorter than the camera
            prompt and cut off its Start button. */}
        <div className={`relative rounded-lg overflow-hidden border border-line bg-bg ${running ? '' : 'min-h-[28rem]'}`}
          style={{ aspectRatio: '4 / 3', display: mode === 'laser' ? 'none' : 'block' }}>
          <Result on={running} how="shutter">
          <video ref={videoRef}
            className="absolute inset-0 w-full h-full block object-cover"
            style={{
              transform: 'scaleX(-1)',
              filter: (mode === 'filters' && activeFilterId === 'vhs-aberration') ? 'url(#hand-vhs)' : 'none',
              opacity: (mode === 'draw' && whiteboard) ? 0 : 1,
              transition: 'opacity 200ms',
            }}
            playsInline muted />
          </Result>
          {/* Whiteboard background — visible only when the video is hidden */}
          {mode === 'draw' && whiteboard && (
            <div className="absolute inset-0 bg-bg" />
          )}
          {/* object-cover, like the video: otherwise a 16:9 camera is cropped
              but its overlay is squeezed, and the skeleton slides off the hand. */}
          <canvas ref={canvasRef}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            style={{ transform: 'scaleX(-1)' }} />
          <canvas ref={overlayRef}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none" />

          {/* Status pill */}
          <div className="absolute top-3 left-3 inline-flex items-center gap-2 px-2.5 py-1
                          rounded-lg bg-bg/85 border border-line-strong text-[10px] font-mono">
            <span className={`w-2 h-2 rounded-full ${running ? 'bg-emerald-400 animate-pulse' : 'bg-ink-3'}`} />
            {running ? `${fps.toFixed(0)} fps` : ready ? 'ready' : 'loading…'}
          </div>

          {/* Flip-camera button — useful primarily on phones to swap
              between front (selfie) and back camera. Hidden until the
              stream is running. Restart logic stops + starts so the
              new facing mode is picked up by getUserMedia. */}
          {running && (
            <button
              onClick={() => {
                const next = facingMode === 'user' ? 'environment' : 'user'
                setFacingMode(next)
                restart(next)
              }}
              title="Switch camera"
              className="absolute bottom-3 right-3 w-10 h-10 inline-flex items-center justify-center
                         rounded-lg bg-bg/95 hover:bg-cyan-500/30 border border-line-strong
                         hover:border-cyan-400 text-ink-2 hover:text-ink-1
                         transition-colors">
              <ReloadOutlined />
            </button>
          )}

          {/* Live gesture chip — compact, never wider than half the
              stage on phone so it can't push the camera frame around. */}
          {gestures && running && (
            <div className="absolute top-3 right-3 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg
                            bg-bg/95 border border-line-strong
                            text-[10px] sm:text-[11px] max-w-[55%]">
              <div className="text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] font-bold mb-0.5 truncate">
                {gestures.hand}{gestures.pinch && ' · pinch'}
              </div>
              <div className="font-mono text-ink-2 text-[9px] sm:text-[10px] whitespace-nowrap">
                {Object.entries(gestures.fingers).map(([k, up]) => (
                  <span key={k} className={up ? 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]' : 'text-ink-3'}>
                    {k[0]}{up ? '↑' : '·'}{' '}
                  </span>
                ))}
              </div>
            </div>
          )}

          {!running && (
            <CameraPermission
              icon="hand"
              hue="var(--cat-game)"
              title="Camera needed for hand tracking"
              note="The 21-point skeleton is computed in your browser with MediaPipe WebAssembly — no frame ever leaves your device."
              loading={!ready && !error}
              loadingLabel="Loading MediaPipe…"
              error={error}
              onStart={start}
            />
          )}
        </div>

        {/* Toolbar — switches contents based on the active mode */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Mode-specific tool panel */}
          {mode === 'draw' && (
            <div key="draw" className="mo-rise glass-surface rounded-card p-3">
              <div className="text-[10px] uppercase tracking-wider text-ink-3 font-bold mb-2 flex items-center justify-between">
                <span>Drawing — pinch index + thumb to draw</span>
                <button onClick={() => setWhiteboard(w => !w)}
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border transition-colors ${
                    whiteboard
                      ? 'bg-amber-500/20 border-amber-400 text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]'
                      : 'border-line bg-surface-1/60 text-ink-2 hover:border-line-strong'
                  }`}>
                  {whiteboard ? 'Whiteboard ON' : 'Whiteboard'}
                </button>
              </div>
              <div className="flex items-center gap-1.5 mb-2 flex-wrap">
                {COLORS.map(c => (
                  <button key={c} onClick={() => setColor(c)}
                    className={`w-7 h-7 rounded-lg border-2 transition-transform ${
                      color === c ? 'border-accent scale-110' : 'border-line-strong'
                    }`}
                    style={{ background: c }}
                    title={c} />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-ink-3 font-bold shrink-0">Brush</span>
                <Slider accent="amber" min={2} max={24} value={brush} onChange={setBrush} className="flex-1"
                  tooltip={{ formatter: (v) => `${v}px` }} />
                <span className="text-[10px] font-mono text-ink-2 w-8">{brush}px</span>
              </div>
              <div className="flex items-center gap-2 mt-3">
                <Button size="small" icon={<ClearOutlined />} onClick={clearDrawing}>Clear</Button>
                <Button size="small" variant="primary" icon={<DownloadOutlined />} onClick={saveDrawing}>
                  Save PNG
                </Button>
              </div>
            </div>
          )}

          {/* Cursor mode — pick a cursor style */}
          {mode === 'cursor' && (
            <div key="cursor" className="mo-rise glass-surface rounded-card p-3">
              <div className="text-[10px] uppercase tracking-wider text-ink-3 font-bold mb-2 inline-flex items-center gap-1.5">
                <AimOutlined /> Cursor — pick a style
              </div>
              <div data-mo-tabs="frame" className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
                {CURSORS.map(c => {
                  const active = cursorStyle === c.id
                  return (
                    <button key={c.id} onClick={() => setCursorStyle(c.id)} aria-pressed={active}
                      className={`flex flex-col items-center justify-center gap-1 p-2 rounded-lg
                                  border-2 transition-colors ${
                        active
                          ? 'border-amber-400 bg-amber-500/15'
                          : 'border-line bg-surface-1/40 hover:border-line-strong'
                      }`}>
                      <CursorVisual id={c.id} accent={c.accent} state="idle" />
                      <span className="text-[10px] font-semibold text-ink-2">{c.label.split(' ')[1]}</span>
                    </button>
                  )
                })}
              </div>
              <p className="text-[10px] text-ink-3 mt-2 leading-snug">
                Index fingertip = cursor · pinch = click. The cursor floats over
                the whole page so you can hover and click any button.
              </p>
            </div>
          )}

          {/* Filters mode — gesture map + a chip strip for the full catalog.
              Auto mode lets gestures choose; clicking a chip locks in a pick. */}
          {mode === 'filters' && (
            <div key="filters" className="mo-rise glass-surface rounded-card p-3 sm:col-span-2">
              <div className="text-[10px] uppercase tracking-wider text-ink-3 font-bold mb-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5"><BgColorsOutlined /> Filters — {userPickedFilter ? 'manual pick' : 'gesture-driven (Auto)'}</span>
                <div className="flex items-center gap-1.5">
                  {activeFilter && (
                    <span key={activeFilter} className="mo-pop text-[10px] font-mono px-1.5 py-0.5 rounded
                                     bg-cyan-500/15 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] border border-cyan-500/40">
                      gesture: {activeFilter}
                    </span>
                  )}
                  <button
                    onClick={() => setUserPickedFilter(false)}
                    title="Resume gesture-driven filter selection"
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border transition-colors ${
                      !userPickedFilter
                        ? 'bg-cyan-500/20 border-cyan-400 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]'
                        : 'border-line bg-surface-1/60 text-ink-2 hover:border-line-strong'
                    }`}>
                    {userPickedFilter ? 'Auto OFF' : 'Auto ON'}
                  </button>
                </div>
              </div>

              {/* Gesture → default filter cheatsheet */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-3">
                {[
                  { id: 'fist',  label: 'Fist',      effect: 'Dither dark' },
                  { id: 'peace', label: 'Peace',     effect: 'VHS Aberration' },
                  { id: 'point', label: 'Point',     effect: 'Spotlight' },
                  { id: 'open',  label: 'Open hand', effect: 'Water ripple' },
                ].map(g => {
                  const on = !userPickedFilter && activeFilter === g.id
                  return (
                    <div key={g.id}
                      className={`p-2 rounded-lg border transition-colors ${
                        on
                          ? 'border-cyan-400 bg-cyan-500/10'
                          : 'border-line bg-surface-1/40'
                      }`}>
                      <div className={`text-xs font-bold ${on ? 'text-ink-1' : 'text-ink-2'}`}>
                        {g.label}
                      </div>
                      <div className="text-[10px] text-ink-3">→ {g.effect}</div>
                    </div>
                  )
                })}
              </div>

              {/* Chip picker — 50 filters grouped by family. Horizontal
                  scroll strip per family so it stays compact on phones. */}
              <div className="border-t border-line pt-3 space-y-2.5">
                {FAMILY_ORDER.map(fam => {
                  const items = FILTERS.filter(f => f.family === fam)
                  if (items.length === 0) return null
                  return (
                    <div key={fam}>
                      <div className="text-[9px] uppercase tracking-wider text-ink-3 font-bold mb-1 pl-0.5">
                        {FAMILY_LABELS[fam]} <span className="text-ink-3">· {items.length}</span>
                      </div>
                      <div className="flex gap-1.5 overflow-x-auto -mx-1 px-1 pb-1
                                      [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {items.map(f => {
                          const active = activeFilterId === f.id
                          // Badge: if this filter has a gesture mapping, show the
                          // pictogram + gesture name so the user knows how to
                          // trigger it hands-free.
                          const gesture = FILTER_GESTURE[f.id]
                          return (
                            <button key={f.id}
                              onClick={() => { setActiveFilterId(f.id); setUserPickedFilter(true) }}
                              title={gesture
                                ? `${f.name} · gesture: ${gesture}`
                                : `${f.name} · tap to apply`}
                              className={`shrink-0 inline-flex items-center gap-1
                                          px-2 py-1 rounded-lg text-[10px] font-semibold
                                          border transition-colors ${
                                active
                                  ? 'border-cyan-400 bg-cyan-500/15 text-ink-1'
                                  : 'border-line bg-surface-1/40 text-ink-2 hover:border-line-strong hover:text-ink-1'
                              }`}>
                              <span className="text-[13px] leading-none">{f.icon}</span>
                              <span className="whitespace-nowrap">{f.name}</span>
                              {gesture && (
                                <span className={`ml-0.5 text-[10px] leading-none ${
                                  active
                                    ? 'text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]'
                                    : 'text-[color-mix(in_srgb,theme(colors.accent.amber)_45%,rgb(var(--ink-1-c)))]'
                                }`}>
                                  {GESTURE_GLYPH[gesture]}
                                </span>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>

              <p className="text-[10px] text-ink-3 mt-2 leading-snug">
                A white dot tracks your index fingertip. In Auto mode, fist / peace /
                point / open-hand cycle through 4 default filters. Click a chip to
                lock in any of the 50 effects.
              </p>
            </div>
          )}

          {/* View mode — small instruction card */}
          {mode === 'view' && (
            <div key="view" className="mo-rise glass-surface rounded-card p-3">
              <div className="text-[10px] uppercase tracking-wider text-ink-3 font-bold mb-2 inline-flex items-center gap-1.5">
                <EyeOutlined /> Skeleton view
              </div>
              <p className="text-[11px] text-ink-2 leading-relaxed">
                21 landmarks per hand (up to 2 hands) rendered as a live skeleton.
                Fingertips colored per finger: thumb amber, index cyan, middle
                violet, ring pink, pinky green.
              </p>
            </div>
          )}

          {/* Controls + Tips */}
          <div className="glass-surface rounded-card p-3">
            <div className="text-[10px] uppercase tracking-wider text-ink-3 font-bold mb-2">
              Controls
            </div>
            <div className="flex items-center gap-2 flex-wrap mb-3">
              {running ? (
                <Button icon={<PauseCircleFilled />} onClick={stop}>Stop camera</Button>
              ) : (
                <Button variant="primary" icon={<PlayCircleFilled />} onClick={start}
                  disabled={!ready}>
                  Start camera
                </Button>
              )}
              <Button icon={<ReloadOutlined />} onClick={() => restart()}
                disabled={!ready}>
                Restart
              </Button>
            </div>
            <ul className="text-[11px] text-ink-2 leading-relaxed space-y-1 pl-4 list-disc">
              <li><span className="text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] font-semibold">Skeleton mode</span> — just visualize the bones</li>
              <li><span className="text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))] font-semibold">Draw mode</span> — pinch index + thumb to draw, release to lift the pen</li>
              <li><span className="text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))] font-semibold">Cursor mode</span> — index fingertip moves a pointer; pinch fires a click</li>
              <li>Everything runs in-browser. Nothing leaves your device.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Virtual cursor — only meaningful in cursor mode. Picks its
          visual from the cursor style state so users can choose one
          they like. */}
      {mode === 'cursor' && running && (() => {
        const cur = CURSORS.find(c => c.id === cursorStyle) || CURSORS[0]
        return (
          <div ref={cursorRef}
            data-state="idle"
            className="fixed top-0 left-0 z-[60] pointer-events-none flex items-center justify-center
                       -translate-x-1/2 -translate-y-1/2 w-10 h-10">
            <CursorVisual id={cur.id} accent={cur.accent}
              state={cursorRef.current?.dataset?.state || 'idle'} />
          </div>
        )
      })()}
    </div>
  )
}
