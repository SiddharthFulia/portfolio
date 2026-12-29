// Physics Lab — Double Pendulum (pass-2 redesign).
//
// Physics: the compound double pendulum with rigid massless rods and
// point masses. Equations of motion derived from the Lagrangian
//   L = K - V
// Euler-Lagrange gives two coupled second-order ODEs the canvas
// integrates with fourth-order Runge-Kutta at h = 4 ms (client-side,
// for a responsive live display). The three heavy-compute lanes still
// run on the BE via src/api/physics.js with unchanged request shapes.
//
// Showpiece layout: full-bleed simulation canvas with glass control
// panels floating over it. Drag either bob to set initial angles.
// "Chaos fan" runs up to 100 near-identical pendulums 0.001 rad apart
// to demonstrate sensitive dependence on initial conditions. Live
// phase portrait + a client-side Benettin Lyapunov estimate update in
// small glass panels.
//
// All canvas colours resolve from the design tokens at runtime
// (cssVar / cssRgb) and re-resolve on theme flips. Rainbow fan hues
// are generated programmatically — that's data, not styling.

import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { Switch, Tooltip } from 'antd'
import {
  CaretRightFilled, PauseOutlined, ReloadOutlined, StepForwardOutlined, CloudServerOutlined, CloseCircleFilled,
} from '@ant-design/icons'
import katex from 'katex'
import { simulatePendulum, phasePendulum, lyapunovPendulum } from '../api/physics'
import { LuxeLoader } from '../components/loaders'
import useQueryState from '../hooks/useQueryState'
import { Button, Slider } from '../components/ui'
import GestureHint from '../components/ui/GestureHint'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import { Arrive, Result, Roll, still } from '../components/redesign/motion'
import { cssVar, cssRgb, currentTheme, useSiteTheme, onThemeChange } from '../components/redesign/theme'
import '../styles/bench.css'

// ─── Numeric helpers ────────────────────────────────────────────
const parseNum = (s) => {
  const n = Number(s)
  return Number.isFinite(n) ? n : NaN
}
const serializeNum = (v) => {
  const n = Number(v)
  if (!Number.isFinite(n)) return ''
  return Number(n.toFixed(4)).toString()
}

const DEG = Math.PI / 180
const H = 0.004            // RK4 timestep (s)
const STEP_N = 25          // RK4 steps per press of Step (0.1 s, so the clock visibly ticks)
const FAN_EPS = 0.001      // rad between neighbouring fan members
const CARRY_MS = 420       // bobs travel to a new start
const LYAP_EPS = 1e-6      // shadow-trajectory separation for live λ

const wrapPi = (th) => ((th + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI
const wrapDeg = (d) => ((d + 180) % 360 + 360) % 360 - 180

// ─── Equations of motion (Euler-Lagrange) ──────────────────────
function accelerations({ t1, t2, w1, w2, m1, m2, L1, L2, g }) {
  const dt = t1 - t2
  const sinDt = Math.sin(dt)
  const cosDt = Math.cos(dt)
  const denom1 = L1 * (2 * m1 + m2 - m2 * Math.cos(2 * dt))
  const denom2 = L2 * (2 * m1 + m2 - m2 * Math.cos(2 * dt))
  const a1 = (
    -g * (2 * m1 + m2) * Math.sin(t1)
    - m2 * g * Math.sin(t1 - 2 * t2)
    - 2 * sinDt * m2 * (w2 * w2 * L2 + w1 * w1 * L1 * cosDt)
  ) / denom1
  const a2 = (
    2 * sinDt * (
      w1 * w1 * L1 * (m1 + m2)
      + g * (m1 + m2) * Math.cos(t1)
      + w2 * w2 * L2 * m2 * cosDt
    )
  ) / denom2
  return { a1, a2 }
}

const add = (a, b) => ({ t1: a.t1 + b.t1, t2: a.t2 + b.t2, w1: a.w1 + b.w1, w2: a.w2 + b.w2 })
const mul = (a, s) => ({ t1: a.t1 * s, t2: a.t2 * s, w1: a.w1 * s, w2: a.w2 * s })

function rk4Step(state, params, h) {
  const derive = (s) => {
    const { a1, a2 } = accelerations({ ...s, ...params })
    return { t1: s.w1, t2: s.w2, w1: a1, w2: a2 }
  }
  const k1 = derive(state)
  const k2 = derive(add(state, mul(k1, h / 2)))
  const k3 = derive(add(state, mul(k2, h / 2)))
  const k4 = derive(add(state, mul(k3, h)))
  return add(state, mul(add(add(k1, mul(k2, 2)), add(mul(k3, 2), k4)), h / 6))
}

function energies({ t1, t2, w1, w2, m1, m2, L1, L2, g }) {
  const K = 0.5 * m1 * L1 * L1 * w1 * w1
    + 0.5 * m2 * (L1 * L1 * w1 * w1 + L2 * L2 * w2 * w2 + 2 * L1 * L2 * w1 * w2 * Math.cos(t1 - t2))
  const V = -(m1 + m2) * g * L1 * Math.cos(t1) - m2 * g * L2 * Math.cos(t2)
  return { K, V, E: K + V }
}

// ─── Presets ────────────────────────────────────────────────────
// Each preset snaps every parameter it mentions; "butterfly" also sets
// the fan count so the divergence demo is one tap away.
const PRESETS = {
  butterfly: { label: 'Butterfly effect', t1: 120, t2: -10, count: 60 },
  calm:      { label: 'Calm',             t1: 30,  t2: 15,  count: 1  },
  chaotic:   { label: 'Just one',         t1: 120, t2: -10, count: 1  },
}
const PRESET_BASE = { w1: 0, w2: 0, L1: 1.0, L2: 1.0, m1: 1.0, m2: 1.0, g: 9.81, damping: 0.0 }

const GRAVITY = [['Moon', 1.6], ['Mars', 3.7], ['Earth', 9.81], ['Jupiter', 24.8]]

// ─── The three plots below the pendulum ─────────────────────────
const RUNS = {
  simulate: { label: 'Energy', seconds: 30, text: 'Falling turns height into movement and back. Without friction the sum stays flat, which also shows that the arithmetic holds.' },
  phase:    { label: 'Angle against speed', seconds: 12, text: 'Copies of the upper rod, each started 0.001 rad from the next. Order draws loops, chaos fills the space.' },
  lyapunov: { label: 'How copies part', seconds: 20, text: 'The gap to a copy that started a hair away, on a logarithmic scale. A straight climb means the gap grows by the same factor every second.' },
}

// ─── KaTeX helpers ──────────────────────────────────────────────
function renderTex(src, opts = {}) {
  try {
    return katex.renderToString(src, {
      throwOnError: false,
      displayMode: !!opts.display,
      strict: 'ignore',
      output: 'html',
    })
  } catch {
    return `<span>${String(src)}</span>`
  }
}

function Tex({ src, display, className = '' }) {
  const html = useMemo(() => renderTex(src, { display }), [src, display])
  return (
    <span
      className={`katex-host ${display ? 'block overflow-x-auto [&_.katex-display]:!m-0 [&_.katex-display]:!text-left [&_.katex-display>.katex]:!text-left' : 'inline-block'} ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

function Sym({ tex, help, className = '' }) {
  return (
    <Tooltip title={help} placement='top' styles={{ root: { maxWidth: 320 } }}>
      <span
        className={`katex-host inline-block cursor-help border-b border-dashed border-line-strong hover:border-accent ${className}`}
        dangerouslySetInnerHTML={{ __html: renderTex(tex) }}
      />
    </Tooltip>
  )
}

// ─── Theme palette for canvas painting ──────────────────────────
// Resolved once per theme flip; the RAF loop reads the cached object so
// we never call getComputedStyle per frame.
function resolvePalette() {
  return {
    light:   currentTheme() === 'light',
    bgC:     cssVar('--bg-c'),                 // "R G B" channels
    ink:     cssRgb('--ink-1-c', 0.85),
    inkDim:  cssRgb('--ink-3-c', 0.55),
    grid:    cssRgb('--line-c', 0.08),
    gridZero:cssRgb('--line-c', 0.18),
    label:   cssRgb('--ink-3-c', 0.9),
    accent:  cssVar('--accent'),
    rose:    cssVar('--rose'),
    fuchsia: cssVar('--fuchsia'),
    sim:     cssVar('--cat-sim'),
    eng:     cssVar('--cat-eng'),
    game:    cssVar('--cat-game'),
    tool:    cssVar('--cat-tool'),
  }
}

// Fan hue — programmatic rainbow (data, not styling). Lightness adapts
// to the theme so trails keep contrast on paper.
const fanHue = (i, count, light) =>
  `hsla(${(i / Math.max(1, count)) * 300 + 10}, 85%, ${light ? 42 : 62}%, 0.85)`

// Trail persistence (0–100) → per-frame fade alpha. 0 = full clear.
const fadeAlpha = (trail) => (trail <= 0 ? 1 : Math.min(1, 0.55 * Math.exp(-trail / 25) + 0.015))

export default function PhysicsLab() {
  // ── Parameters (L1/L2 + initial angles survive reload via the URL) ──
  const [L1, setL1]           = useQueryState('L1', 1.0, { parse: parseNum, serialize: serializeNum })
  const [L2, setL2]           = useQueryState('L2', 1.0, { parse: parseNum, serialize: serializeNum })
  const [m1, setM1]           = useState(1.0)
  const [m2, setM2]           = useState(1.0)
  const [g, setG]             = useState(9.81)
  const [damping, setDamping] = useState(0.0)

  const [ic1Deg, setIc1Deg]   = useQueryState('a1', 120, { parse: parseNum, serialize: serializeNum })
  const [ic2Deg, setIc2Deg]   = useQueryState('a2', -10, { parse: parseNum, serialize: serializeNum })
  const [ico1, setIco1]       = useState(0)
  const [ico2, setIco2]       = useState(0)

  // ── Display ──
  const [count, setCount]     = useState(60)     // chaos fan size
  const [trail, setTrail]     = useState(70)     // trail persistence 0–100
  const [phaseOn, setPhaseOn] = useState(true)

  // ── Transport ──
  const [running, setRunning] = useState(true)
  const tugRef = useRef(0) // the hint pulling the lower bob, drawn only
  const [speed, setSpeed]     = useState(1)      // 0.25×–4×
  const [now, setNow]         = useState(0)

  const [preset, setPreset]   = useState('butterfly')

  // Live telemetry pushed from the loop at ~10 Hz.
  const [telemetry, setTelemetry] = useState({ t1: 0, t2: 0, w1: 0, w2: 0, K: 0, V: 0, E: 0, lam: null })
  const [dragging, setDragging]   = useState(false)

  // ── BE compute lanes (request shapes unchanged — see api/physics.js) ──
  const [beMode, setBeMode]         = useState('simulate')
  const [beLoading, setBeLoading]   = useState(false)
  const [beError, setBeError]       = useState('')
  const [beSimulate, setBeSimulate] = useState(null)
  const [bePhase, setBePhase]       = useState(null)
  const [beLyapunov, setBeLyapunov] = useState(null)

  const theme = useSiteTheme()

  // ── Refs shared with the RAF loop ──
  const canvasRef      = useRef(null)
  const phaseCanvasRef = useRef(null)
  const plotRef        = useRef(null)
  const liveRef        = useRef({ energy: [], growth: [], fan: [] })   // what the plots show between server runs
  const plotLiveRef    = useRef(null)
  const plotSeenRef    = useRef(false)

  const stateRef    = useRef([])        // [{t1,t2,w1,w2}] — fan population, [0] is the hero pendulum
  const shadowRef   = useRef(null)      // Lyapunov shadow trajectory
  const lyapRef     = useRef({ sumLog: 0, steps: 0 })
  const phaseBufRef = useRef([])        // [{x: wrapped θ1, y: ω1}]
  const prevPosRef  = useRef([])        // last drawn bob-2 position per pendulum
  const simTRef     = useRef(0)
  const accRef      = useRef(0)         // time accumulator for fixed-step integration
  const clearRef    = useRef(true)      // full canvas clear requested
  const stepOnceRef = useRef(false)
  const dragRef     = useRef(null)      // { bob: 1|2 } while dragging
  const viewRef     = useRef({ cx: 0, cy: 0, scale: 1 })
  const teleAccRef  = useRef(0)
  const colorsRef   = useRef(null)
  const paramsRef   = useRef({})

  // Sync everything the loop reads — runs every render, no effect churn.
  paramsRef.current = { m1, m2, L1, L2, g, damping, count, trail, speed, running, phaseOn }
  const icRef = useRef({})
  icRef.current = { ic1Deg, ic2Deg, ico1, ico2, count }

  useEffect(() => { document.title = 'Physics Lab · Sid' }, [])

  // ── Seed / reseed the population ──
  const reseed = useCallback(() => {
    const { ic1Deg: a1d, ic2Deg: a2d, ico1: o1, ico2: o2, count: n } = icRef.current
    const t10 = a1d * DEG
    const t20 = a2d * DEG
    stateRef.current = Array.from({ length: n }, (_, i) => ({
      t1: t10 + i * FAN_EPS, t2: t20, w1: o1, w2: o2,
    }))
    const b = stateRef.current[0]
    shadowRef.current = { ...b, t1: b.t1 + LYAP_EPS }
    lyapRef.current = { sumLog: 0, steps: 0 }
    phaseBufRef.current = []
    liveRef.current = { energy: [], growth: [], fan: [] }
    prevPosRef.current = []
    simTRef.current = 0
    accRef.current = 0
    clearRef.current = true
    setNow(0)
  }, [])

  useEffect(() => { reseed() }, [count, ic1Deg, ic2Deg, ico1, ico2, reseed])

  // Rod lengths change the geometry, so repaint even while paused.
  useEffect(() => { clearRef.current = true }, [L1, L2])

  // The bobs are carried to a new start instead of jumping there. Only what is
  // painted moves; the simulation waits until they are let go.
  const carryRef = useRef(null)
  const carry = () => {
    const b = stateRef.current[0]
    if (b && !still()) carryRef.current = { t1: wrapPi(b.t1), t2: wrapPi(b.t2), at: performance.now() }
  }

  // ── Preset apply + dirty detection ──
  const applyingPresetRef = useRef(false)
  const applyPreset = (key) => {
    const p = PRESETS[key]
    if (!p) return
    carry()
    applyingPresetRef.current = true
    setPreset(key)
    setIc1Deg(p.t1); setIc2Deg(p.t2)
    setIco1(PRESET_BASE.w1); setIco2(PRESET_BASE.w2)
    setL1(PRESET_BASE.L1); setL2(PRESET_BASE.L2)
    setM1(PRESET_BASE.m1); setM2(PRESET_BASE.m2)
    setG(PRESET_BASE.g); setDamping(PRESET_BASE.damping)
    setCount(p.count)
    setRunning(true)
    Promise.resolve().then(() => { applyingPresetRef.current = false })
  }
  useEffect(() => {
    if (applyingPresetRef.current || preset === 'custom') return
    const p = PRESETS[preset]
    if (!p) return
    const dirty = p.t1 !== ic1Deg || p.t2 !== ic2Deg || p.count !== count ||
      ico1 !== 0 || ico2 !== 0 ||
      L1 !== PRESET_BASE.L1 || L2 !== PRESET_BASE.L2 ||
      m1 !== PRESET_BASE.m1 || m2 !== PRESET_BASE.m2 ||
      g !== PRESET_BASE.g || damping !== PRESET_BASE.damping
    if (dirty) setPreset('custom')
  }, [ic1Deg, ic2Deg, ico1, ico2, L1, L2, m1, m2, g, damping, count, preset])

  // ── Main physics + render loop (mounted once; reads refs) ──
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const screen = canvas.getContext('2d')
    // The light the weights leave behind has a layer of its own, so rods and
    // weights are drawn fresh every frame and leave no ghosts.
    const glow = document.createElement('canvas')
    const ctx = glow.getContext('2d')
    colorsRef.current = resolvePalette()
    const offTheme = onThemeChange(() => {
      colorsRef.current = resolvePalette()
      clearRef.current = true
    })

    let raf
    let lastTs = 0
    let kept = 1
    let seen = true
    const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting })
    watch.observe(canvas)

    const step = (ts) => {
      raf = requestAnimationFrame(step)
      const P = paramsRef.current
      const C = colorsRef.current
      const dtReal = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 1 / 60
      lastTs = ts
      if (!seen && !plotSeenRef.current) return   // nothing of it on screen

      // ── Resize to the hero container, DPR-crisp ──
      const parent = canvas.parentElement
      if (!parent) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = parent.clientWidth, h = parent.clientHeight
      if (!w || !h) return
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
        canvas.style.width = w + 'px'
        canvas.style.height = h + 'px'
        glow.width = canvas.width
        glow.height = canvas.height
        clearRef.current = true
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const cx = w / 2
      const cy = h * 0.42
      const totalArm = P.L1 + P.L2
      const scale = Math.min(w * 0.46, h * 0.41) / totalArm
      viewRef.current = { cx, cy, scale }

      // ── Integrate (fixed-step RK4; paused during drag) ──
      const params = { m1: P.m1, m2: P.m2, L1: P.L1, L2: P.L2, g: P.g }
      let n = 0
      const held = carryRef.current && ts - carryRef.current.at < CARRY_MS ? carryRef.current : null
      if (carryRef.current) { clearRef.current = true; if (!held) carryRef.current = null }
      if (!dragRef.current && !held) {
        if (P.running) {
          accRef.current += dtReal * P.speed
          n = Math.min(64, Math.floor(accRef.current / H))
          accRef.current -= n * H
        } else if (stepOnceRef.current) {
          n = STEP_N
          stepOnceRef.current = false
        }
      }

      // Per-frame trail polylines (one per pendulum, through all substeps).
      const framePts = n > 0 ? stateRef.current.map(() => []) : null
      for (let s = 0; s < n; s++) {
        for (let i = 0; i < stateRef.current.length; i++) {
          let st = rk4Step(stateRef.current[i], params, H)
          if (P.damping > 0) {
            const k = 1 - P.damping * H
            st = { ...st, w1: st.w1 * k, w2: st.w2 * k }
          }
          stateRef.current[i] = st
          const x1 = cx + scale * P.L1 * Math.sin(st.t1)
          const y1 = cy + scale * P.L1 * Math.cos(st.t1)
          framePts[i].push({
            x: x1 + scale * P.L2 * Math.sin(st.t2),
            y: y1 + scale * P.L2 * Math.cos(st.t2),
          })
        }
        // Lyapunov shadow — same integrator, same params.
        if (shadowRef.current) {
          let sh = rk4Step(shadowRef.current, params, H)
          if (P.damping > 0) {
            const k = 1 - P.damping * H
            sh = { ...sh, w1: sh.w1 * k, w2: sh.w2 * k }
          }
          shadowRef.current = sh
          const L = lyapRef.current
          L.steps++
          if (L.steps % 100 === 0) {
            const b = stateRef.current[0]
            const d1 = sh.t1 - b.t1, d2 = sh.t2 - b.t2, d3 = sh.w1 - b.w1, d4 = sh.w2 - b.w2
            const d = Math.sqrt(d1 * d1 + d2 * d2 + d3 * d3 + d4 * d4)
            if (d > 0 && Number.isFinite(d)) {
              L.sumLog += Math.log(d / LYAP_EPS)
              const r = LYAP_EPS / d
              shadowRef.current = { t1: b.t1 + d1 * r, t2: b.t2 + d2 * r, w1: b.w1 + d3 * r, w2: b.w2 + d4 * r }
            }
          }
        }
        simTRef.current += H
        // Phase-portrait sample for the hero pendulum.
        if (s % 2 === 0) {
          const p0 = stateRef.current[0]
          phaseBufRef.current.push({ x: wrapPi(p0.t1), y: p0.w1 })
          if (phaseBufRef.current.length > 1500) phaseBufRef.current.shift()
        }
        if (s % 4 === 0) {
          for (let i = 0; i < 8 && i < stateRef.current.length; i++) {
            const c = stateRef.current[i], curve = (liveRef.current.fan[i] ||= [])
            curve.push({ x: wrapPi(c.t1), y: c.w1 })
            if (curve.length > 900) curve.shift()
          }
        }
      }

      // ── Paint ──
      const moving = n > 0 || dragRef.current || clearRef.current
      if (moving) {
        if (clearRef.current) {
          ctx.clearRect(0, 0, w, h)
          clearRef.current = false
          prevPosRef.current = []
        } else {
          // Faded in steps of at least 14%: smaller ones round to nothing on
          // dim pixels and leave a grey veil.
          const a = dragRef.current ? Math.max(fadeAlpha(P.trail), 0.3) : fadeAlpha(P.trail)
          kept *= 1 - a
          if (kept < 0.86) {
            ctx.globalCompositeOperation = 'destination-out'
            ctx.fillStyle = `rgb(0 0 0 / ${1 - kept})`
            ctx.fillRect(0, 0, w, h)
            ctx.globalCompositeOperation = 'source-over'
            kept = 1
          }
        }

        // Glowing trails — two layered strokes per pendulum (wide soft
        // pass + bright core) through this frame's substep points.
        if (framePts && P.trail > 0) {
          for (let i = 0; i < framePts.length; i++) {
            const pts = framePts[i]
            if (!pts.length) continue
            const start = prevPosRef.current[i] || pts[0]
            const hue = P.count > 1 ? fanHue(i, P.count, C.light) : C.sim
            ctx.lineCap = 'round'
            ctx.lineJoin = 'round'
            for (const [lw, alpha] of [[5, 0.18], [1.75, 0.85]]) {
              ctx.globalAlpha = alpha
              ctx.strokeStyle = hue
              ctx.lineWidth = lw
              ctx.beginPath()
              ctx.moveTo(start.x, start.y)
              for (const p of pts) ctx.lineTo(p.x, p.y)
              ctx.stroke()
            }
            ctx.globalAlpha = 1
            prevPosRef.current[i] = pts[pts.length - 1]
          }
        }

        screen.setTransform(1, 0, 0, 1, 0, 0)
        screen.clearRect(0, 0, canvas.width, canvas.height)
        screen.drawImage(glow, 0, 0)
        screen.setTransform(dpr, 0, 0, dpr, 0, 0)

        // The copies: thin rods and a small weight each.
        if (P.count > 1 && !held) {
          for (let i = stateRef.current.length - 1; i > 0; i--) {
            const c = stateRef.current[i], hue = fanHue(i, P.count, C.light)
            const ax = cx + scale * P.L1 * Math.sin(c.t1), ay = cy + scale * P.L1 * Math.cos(c.t1)
            const bx = ax + scale * P.L2 * Math.sin(c.t2), by = ay + scale * P.L2 * Math.cos(c.t2)
            screen.strokeStyle = screen.fillStyle = hue
            screen.globalAlpha = 0.22
            screen.lineWidth = 1
            screen.beginPath(); screen.moveTo(cx, cy); screen.lineTo(ax, ay); screen.lineTo(bx, by); screen.stroke()
            screen.globalAlpha = 1
            screen.beginPath(); screen.arc(bx, by, 3.2, 0, Math.PI * 2); screen.fill()
          }
        }

        // Hero pendulum rods + bobs on top.
        let st0 = stateRef.current[0]
        if (st0 && held) {
          const k = 1 - (1 - Math.max(0, ts - held.at) / CARRY_MS) ** 3
          st0 = { ...st0, t1: held.t1 + (st0.t1 - held.t1) * k, t2: held.t2 + (st0.t2 - held.t2) * k }
        }
        if (st0) {
          const x1 = cx + scale * P.L1 * Math.sin(st0.t1)
          const y1 = cy + scale * P.L1 * Math.cos(st0.t1)
          const x2 = x1 + scale * P.L2 * Math.sin(st0.t2 + tugRef.current)
          const y2 = y1 + scale * P.L2 * Math.cos(st0.t2 + tugRef.current)

          // Pivot mount.
          screen.strokeStyle = C.inkDim
          screen.lineWidth = 1
          screen.beginPath()
          screen.moveTo(cx - 24, cy - 10); screen.lineTo(cx + 24, cy - 10)
          for (let hx = -20; hx <= 20; hx += 8) {
            screen.moveTo(cx + hx, cy - 10); screen.lineTo(cx + hx - 5, cy - 16)
          }
          screen.stroke()

          // Rods.
          screen.strokeStyle = C.ink
          screen.lineWidth = 2.5
          screen.lineCap = 'round'
          screen.beginPath()
          screen.moveTo(cx, cy); screen.lineTo(x1, y1); screen.lineTo(x2, y2)
          screen.stroke()

          // Bobs, sized by mass, glowing via shadowBlur.
          const r1 = 9 + 6 * Math.sqrt(P.m1)
          const r2 = 9 + 6 * Math.sqrt(P.m2)
          screen.save()
          screen.shadowBlur = 18
          screen.shadowColor = C.accent
          screen.fillStyle = C.accent
          screen.beginPath(); screen.arc(x1, y1, r1, 0, Math.PI * 2); screen.fill()
          screen.shadowColor = C.rose
          screen.fillStyle = C.rose
          screen.beginPath(); screen.arc(x2, y2, r2, 0, Math.PI * 2); screen.fill()
          screen.restore()
          screen.fillStyle = 'rgb(255 255 255 / 0.5)'
          for (const [x, y, r] of [[x1, y1, r1], [x2, y2, r2]]) { screen.beginPath(); screen.arc(x - r * 0.3, y - r * 0.35, r * 0.24, 0, Math.PI * 2); screen.fill() }
          screen.fillStyle = C.ink
          screen.beginPath(); screen.arc(cx, cy, 3, 0, Math.PI * 2); screen.fill()

          // Drag affordance rings.
          if (dragRef.current) {
            screen.strokeStyle = C.ink
            screen.setLineDash([3, 4])
            screen.lineWidth = 1.25
            const rr = dragRef.current.bob === 1 ? r1 : r2
            const tx = dragRef.current.bob === 1 ? x1 : x2
            const ty = dragRef.current.bob === 1 ? y1 : y2
            screen.beginPath(); screen.arc(tx, ty, rr + 8, 0, Math.PI * 2); screen.stroke()
            screen.setLineDash([])
          }
        }
      }

      // ── Live phase portrait panel ──
      if (P.phaseOn && phaseCanvasRef.current) {
        drawScatter(phaseCanvasRef.current, phaseBufRef.current, { color: C.sim })
      }

      // ── Telemetry @ ~10 Hz ──
      teleAccRef.current += dtReal
      if (teleAccRef.current > 0.05) {
        teleAccRef.current = 0
        const p0 = stateRef.current[0]
        if (p0) {
          const { K, V, E } = energies({ ...p0, ...params })
          const T = simTRef.current
          const lam = T > 2 ? lyapRef.current.sumLog / T : null
          const live = liveRef.current
          if (T > (live.energy.at(-1)?.t ?? -1)) {
            live.energy.push({ t: T, K, V, E })
            if (live.energy.length > 300) live.energy.shift()
            const sh = shadowRef.current
            if (sh) {
              const d = Math.hypot(sh.t1 - p0.t1, sh.t2 - p0.t2, sh.w1 - p0.w1, sh.w2 - p0.w2)
              if (d > 0) live.growth.push({ t: T, log_sep: lyapRef.current.sumLog + Math.log(d / LYAP_EPS) })
              if (live.growth.length > 300) live.growth.shift()
            }
            if (plotSeenRef.current) plotLiveRef.current?.()
          }
          setTelemetry({ t1: p0.t1, t2: p0.t2, w1: p0.w1, w2: p0.w2, K, V, E, lam })
          setNow(T)
        }
      }
    }

    raf = requestAnimationFrame(step)
    return () => { cancelAnimationFrame(raf); watch.disconnect(); offTheme() }
  }, [])

  // ── Drag-to-set-angles (pointer events, touch-safe) ──
  const hitTest = useCallback((px, py) => {
    const { cx, cy, scale } = viewRef.current
    const P = paramsRef.current
    const st0 = stateRef.current[0]
    if (!st0) return null
    const x1 = cx + scale * P.L1 * Math.sin(st0.t1)
    const y1 = cy + scale * P.L1 * Math.cos(st0.t1)
    const x2 = x1 + scale * P.L2 * Math.sin(st0.t2)
    const y2 = y1 + scale * P.L2 * Math.cos(st0.t2)
    const R = 28 // generous for touch
    if (Math.hypot(px - x2, py - y2) < R) return { bob: 2 }
    if (Math.hypot(px - x1, py - y1) < R) return { bob: 1 }
    return null
  }, [])

  const applyDrag = useCallback((px, py) => {
    const { cx, cy, scale } = viewRef.current
    const P = paramsRef.current
    const base = stateRef.current[0]
    if (!base || !dragRef.current) return
    let t1 = base.t1, t2 = base.t2
    if (dragRef.current.bob === 1) {
      t1 = Math.atan2(px - cx, py - cy)
    } else {
      const x1 = cx + scale * P.L1 * Math.sin(base.t1)
      const y1 = cy + scale * P.L1 * Math.cos(base.t1)
      t2 = Math.atan2(px - x1, py - y1)
    }
    stateRef.current = stateRef.current.map((_, i) => ({
      t1: t1 + i * FAN_EPS, t2, w1: 0, w2: 0,
    }))
  }, [])

  const onPointerDown = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const hit = hitTest(e.clientX - rect.left, e.clientY - rect.top)
    if (!hit) return
    dragRef.current = hit
    setDragging(true)
    e.currentTarget.setPointerCapture?.(e.pointerId)
    applyDrag(e.clientX - rect.left, e.clientY - rect.top)
  }, [hitTest, applyDrag])

  const onPointerMove = useCallback((e) => {
    if (!dragRef.current) return
    const rect = e.currentTarget.getBoundingClientRect()
    applyDrag(e.clientX - rect.left, e.clientY - rect.top)
  }, [applyDrag])

  const onPointerUp = useCallback(() => {
    if (!dragRef.current) return
    dragRef.current = null
    setDragging(false)
    // Commit the dragged pose as the new initial condition (ω = 0) —
    // this reseeds the fan + λ estimate and syncs the shareable URL.
    const b = stateRef.current[0]
    if (b) {
      setIc1Deg(Math.round(wrapDeg(b.t1 / DEG) * 10) / 10)
      setIc2Deg(Math.round(wrapDeg(b.t2 / DEG) * 10) / 10)
      setIco1(0)
      setIco2(0)
    }
  }, [setIc1Deg, setIc2Deg])

  // Block page scroll only when a touch actually lands on a bob — the
  // full-bleed canvas must stay scrollable everywhere else.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const onTouch = (e) => {
      const t = e.touches[0]
      if (!t) return
      const rect = canvas.getBoundingClientRect()
      if (hitTest(t.clientX - rect.left, t.clientY - rect.top)) e.preventDefault()
    }
    canvas.addEventListener('touchstart', onTouch, { passive: false })
    return () => canvas.removeEventListener('touchstart', onTouch)
  }, [hitTest])

  // ── Transport actions ──
  const singleStep = () => { setRunning(false); stepOnceRef.current = true }
  const reset = () => { carry(); reseed() }

  // ── BE compute launcher — request shapes identical to before ──
  const runOnServer = useCallback(async () => {
    setBeError('')
    setBeLoading(true)
    const params  = { L1, L2, m1, m2, g }
    const initial = { t1: ic1Deg * DEG, t2: ic2Deg * DEG, w1: ico1, w2: ico2 }
    try {
      if (beMode === 'simulate') {
        setBeSimulate(await simulatePendulum({ params, initial, duration: 30, dt: 0.001 }))
      } else if (beMode === 'phase') {
        const initials = Array.from({ length: 8 }, (_, i) => ({
          t1: initial.t1 + i * FAN_EPS,
          t2: initial.t2,
          w1: initial.w1,
          w2: initial.w2,
        }))
        setBePhase(await phasePendulum({ params, initials, duration: 12, dt: 0.005 }))
      } else if (beMode === 'lyapunov') {
        setBeLyapunov(await lyapunovPendulum({ params, initial, duration: 20, dt: 0.005, epsilon: 1e-8 }))
      }
    } catch (e) {
      setBeError(e?.message || 'Server compute failed')
    } finally {
      setBeLoading(false)
    }
  }, [beMode, m1, m2, L1, L2, g, ic1Deg, ic2Deg, ico1, ico2])

  // One canvas for all plots: the server's run if there is one, else live.
  useEffect(() => {
    const C = resolvePalette()
    const look = { grid: C.grid, label: C.label, zero: C.gridZero }
    const energyLines = [{ key: 'K', color: C.accent }, { key: 'V', color: C.fuchsia }, { key: 'E', color: C.game }]
    const paint = () => {
      const canvas = plotRef.current, live = liveRef.current
      if (!canvas) return false
      if (beMode === 'simulate') {
        drawTimeChart(canvas, beSimulate?.series || live.energy, energyLines, { ...look, unit: 'J' })
        return !beSimulate?.series
      }
      if (beMode === 'phase') {
        const curves = bePhase?.curves
          ? bePhase.curves.map((c) => c.t1.map((th, k) => ({ x: wrapPi(th), y: c.w1[k] })))
          : live.fan
        drawMultiScatter(canvas, curves.map((points, i) => ({ points, color: curves.length > 1 ? fanHue(i, curves.length, C.light) : C.sim })), look)
        return !bePhase?.curves
      }
      const sep0 = beLyapunov?.series?.[0]?.sep || 1e-12
      drawTimeChart(canvas, beLyapunov?.series ? beLyapunov.series.map((p) => ({ t: p.t, log_sep: Math.log((p.sep || 1e-300) / sep0) })) : live.growth,
        [{ key: 'log_sep', color: C.tool }], look)
      return !beLyapunov?.series
    }
    const live = paint()
    plotLiveRef.current = live ? paint : null
    const seen = new IntersectionObserver(([e]) => { plotSeenRef.current = e.isIntersecting })
    if (plotRef.current) seen.observe(plotRef.current)
    window.addEventListener('resize', paint)
    return () => { seen.disconnect(); plotLiveRef.current = null; window.removeEventListener('resize', paint) }
  }, [beMode, beSimulate, bePhase, beLyapunov, theme])

  const lam = telemetry.lam
  const server = { simulate: beSimulate?.series, phase: bePhase?.curves, lyapunov: beLyapunov?.series }[beMode]?.length
  const forget = () => ({ simulate: setBeSimulate, phase: setBePhase, lyapunov: setBeLyapunov })[beMode](null)
  const growth = beMode === 'lyapunov' && beLyapunov?.lyapunov != null ? beLyapunov.lyapunov : lam

  return (
    <div className='bench relative min-h-screen overflow-x-clip bg-bg text-ink-1' style={{ fontVariantNumeric: 'tabular-nums' }}>
      <AmbientBackdrop hues={['var(--cat-sim)', 'var(--accent)']} />

      <section className='page-top relative mx-auto grid max-w-[1520px] grid-cols-1 gap-x-8 gap-y-6 px-4 sm:px-6 lg:grid-cols-[minmax(330px,410px)_minmax(0,1fr)]'>
        <header>
          <SplitHeading
            as='h1'
            className='text-4xl font-semibold leading-[1.02] tracking-tight xl:text-5xl'
            text='Two pendulums, *infinite outcomes*'
          />
          <p className='mt-4 max-w-md text-body text-ink-2'>
            Sixty of them start a thousandth of a radian apart. For a few seconds you see one. Then they stop agreeing.
          </p>
          <CategoryRail
            label='Ready-made starts'
            className='mt-6'
            value={preset}
            onChange={applyPreset}
            options={Object.entries(PRESETS).map(([key, p]) => ({ key, label: p.label }))}
          />
        </header>

        {/* ── The pendulum ── */}
        <div className='lg:col-start-2 lg:row-span-2 lg:row-start-1'>
          <div className='relative -mx-4 h-[66svh] min-h-[420px] overflow-hidden sm:mx-0 sm:rounded-3xl sm:shadow-[inset_0_0_0_1px_var(--line),0_40px_90px_-50px_rgb(0_0_0/0.8)] lg:sticky lg:top-24 lg:h-[calc(100svh-7.5rem)]'>
            <canvas
              ref={canvasRef}
              className='absolute inset-0 block w-full h-full'
              style={{ touchAction: 'pan-y', cursor: dragging ? 'grabbing' : 'grab' }}
              role='img'
              aria-label='Double pendulum. Drag either weight to choose where it starts.'
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            />
            <div className='pointer-events-none absolute left-4 top-4 sm:left-6 sm:top-6'>
              <p className='text-sm text-ink-2'>{lam == null ? 'Measuring how fast copies part' : lam > 0.05 ? 'A forecast holds for about' : 'Copies stay together'}</p>
              {lam != null && lam > 0.05 && <p className='text-3xl font-semibold tracking-tight sm:text-4xl'>{(1 / lam).toFixed(1)} <span className='text-h3 text-ink-2'>s</span></p>}
            </div>
            {phaseOn && (
              <figure className='mo-pop pointer-events-none absolute right-3 top-3 w-[46%] max-w-[250px] sm:right-5 sm:top-5'>
                <div className='h-28 sm:h-40'>
                  <canvas ref={phaseCanvasRef} className='block w-full h-full' role='img' aria-label='Angle and speed of the upper rod, live' />
                </div>
                <figcaption className='mt-1 text-right text-sm text-ink-2'>Angle against speed</figcaption>
              </figure>
            )}
            <GestureHint
              id='pendulum' of={canvasRef} steps={['drag']} over className='!bottom-[150px] md:!bottom-[92px] lg:!bottom-[150px] xl:!bottom-[92px]'
              say='Grab a weight and drop it where you like.'
              act={(_, x) => { tugRef.current = x * 0.6; if (!running) clearRef.current = true }}
            />
            <div className='glass-surface absolute inset-x-3 bottom-3 z-20 mx-auto flex max-w-[640px] flex-wrap items-center gap-2 rounded-2xl p-2'>
              <Button
                variant='primary'
                className='!min-h-[48px] !min-w-[104px]'
                icon={running ? <PauseOutlined /> : <CaretRightFilled />}
                onClick={() => setRunning(r => !r)}
              >
                {running ? 'Pause' : 'Play'}
              </Button>
              <Button className='!min-h-[48px]' title='A tenth of a second' icon={<StepForwardOutlined />} onClick={singleStep}>Step</Button>
              <Button className='!min-h-[48px]' title='Back to where it started' icon={<ReloadOutlined />} onClick={reset}>Again</Button>
              <div className='flex min-w-[250px] flex-1 items-center gap-1 pl-2 text-sm text-ink-2'>
                Speed
                <Slider className='flex-1' accent='violet' min={0.25} max={4} step={0.25} value={speed} onChange={setSpeed} tooltip={{ open: false }} ariaLabelForHandle='Speed' />
                <span className='w-[11ch] whitespace-nowrap text-right'>{speed}x, <span className='text-ink-1'>{now.toFixed(1)} s</span></span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Its settings ── */}
        <div className='min-w-0 space-y-10'>
          <section aria-labelledby='ph-body'>
            <h2 id='ph-body' className='text-h2 font-semibold'>The <span className='serif-accent text-grad'>pendulum</span></h2>
            <div className='mt-3 grid grid-cols-1 gap-x-6 gap-y-1 min-[360px]:grid-cols-2'>
              <Ctl tex='\ell_1' label='Upper rod' unit='m' value={L1} min={0.3} max={2} step={0.05} onChange={setL1} />
              <Ctl tex='\ell_2' label='Lower rod' unit='m' value={L2} min={0.3} max={2} step={0.05} onChange={setL2} />
              <Ctl tex='m_1' label='Upper weight' unit='kg' value={m1} min={0.2} max={4} step={0.1} onChange={setM1} />
              <Ctl tex='m_2' label='Lower weight' unit='kg' value={m2} min={0.2} max={4} step={0.1} onChange={setM2} />
              <Ctl tex='g' label='Gravity' unit='m/s²' value={g} min={0} max={30} step={0.1} onChange={setG} />
              <Ctl tex='\zeta' label='Friction' value={damping} min={0} max={0.5} step={0.01} onChange={setDamping} />
            </div>
            <div className='mt-3 flex flex-wrap gap-2' role='group' aria-label='Gravity of'>
              {GRAVITY.map(([name, value]) => (
                <Button key={name} variant={g === value ? 'tonal' : 'secondary'} aria-pressed={g === value} className='!min-h-[44px]' onClick={() => setG(value)}>{name}</Button>
              ))}
            </div>
          </section>

          <section aria-labelledby='ph-look'>
            <h2 id='ph-look' className='text-h2 font-semibold'>The <span className='serif-accent text-grad'>picture</span></h2>
            <div className='mt-3 grid grid-cols-1 gap-x-6 min-[360px]:grid-cols-2'>
              <Ctl label='Copies' value={count} min={1} max={100} step={1} onChange={(v) => setCount(Math.round(v))} />
              <Ctl label='Afterglow' unit='%' value={trail} min={0} max={100} step={5} onChange={setTrail} />
            </div>
            <label className='flex min-h-[44px] cursor-pointer items-center gap-3 text-sm'>
              <Switch checked={phaseOn} onChange={setPhaseOn} />
              Angle against speed: a closed loop repeats, a tangle never does
            </label>
          </section>

          <dl className='grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-5 text-sm sm:grid-cols-4 lg:grid-cols-2'>
            <Reading tex='\theta_1' label='Upper angle' value={`${wrapDeg(telemetry.t1 / DEG).toFixed(0)}°`} />
            <Reading tex='\theta_2' label='Lower angle' value={`${wrapDeg(telemetry.t2 / DEG).toFixed(0)}°`} />
            <Reading tex='\omega_1' label='Upper speed' value={`${telemetry.w1.toFixed(2)} rad/s`} />
            <Reading tex='\omega_2' label='Lower speed' value={`${telemetry.w2.toFixed(2)} rad/s`} />
          </dl>
        </div>
      </section>

      <div className='relative mx-auto max-w-container px-4 pb-24 pt-24 sm:px-6'>
        {/* ── The run in numbers: live, or a long one from the server ── */}
        <section aria-labelledby='ph-run'>
          <div className='flex flex-wrap items-end justify-between gap-4'>
            <div className='max-w-xl'>
              <h2 id='ph-run' className='text-h2 font-semibold'>What the numbers <span className='serif-accent text-grad'>do</span></h2>
              <p className='mt-2 text-body text-ink-2'>{RUNS[beMode].text}</p>
            </div>
            <div className='flex flex-wrap items-center gap-2'>
              {server > 0 && <Button variant='subtle' className='!min-h-[48px]' onClick={forget}>Back to live</Button>}
              <Button className='!min-h-[48px]' icon={<CloudServerOutlined />} loading={beLoading} onClick={runOnServer}>
                {beLoading ? 'Computing' : `${RUNS[beMode].seconds} seconds from the server`}
              </Button>
            </div>
          </div>
          <CategoryRail
            kind='tabs'
            label='What to plot'
            panelId='ph-plot'
            className='mt-6'
            value={beMode}
            onChange={setBeMode}
            options={Object.entries(RUNS).map(([key, r]) => ({ key, label: r.label }))}
          />
          {beError && <p role='alert' className='mo-unfold mt-4 flex items-center gap-2 text-sm text-ink-1'><CloseCircleFilled style={{ color: 'var(--rose)' }} />{beError}. The live plot goes on.</p>}

          <div id='ph-plot' role='tabpanel' className='mt-6'>
            <div className='flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm text-ink-2'>
              {beMode === 'simulate' && (
                <>
                  <LegendDot color='var(--accent)' label='Movement' value={!server && `${telemetry.K.toFixed(1)} J`} />
                  <LegendDot color='var(--fuchsia)' label='Height' value={!server && `${telemetry.V.toFixed(1)} J`} />
                  <LegendDot color='var(--cat-game)' label='Both together' value={!server && `${telemetry.E.toFixed(1)} J`} />
                </>
              )}
              {beMode === 'lyapunov' && growth != null && (
                <span><Sym tex='\lambda \approx' help='The rate at which a tiny difference grows. Above zero means chaos.' /> <span className='text-h3 font-semibold text-ink-1'><Roll value={growth.toFixed(2)} /></span> per second. {growth > 0.05 ? `A tiny error is ten times larger after ${(Math.LN10 / growth).toFixed(1)} s.` : 'Errors hardly grow.'}</span>
              )}
              <span className='ml-auto'>{server > 0 ? `From the server, ${beMode === 'phase' ? `${server} copies with ${(bePhase.curves[0]?.t1?.length ?? 0).toLocaleString()} points each` : `${server.toLocaleString()} points`}` : 'Live, from the pendulum above'}</span>
            </div>
            <div className='relative mt-3 h-[300px] sm:h-[400px]'>
              <Result on={server > 0 ? beMode : null} how='plot'><canvas ref={plotRef} role='img' aria-label={RUNS[beMode].text} className='block w-full h-full' /></Result>
              {beLoading && (
                <div className='absolute inset-0 grid place-items-center bg-bg/60'>
                  <LuxeLoader variant='physics' size='md' label='The server is computing' />
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ── The maths ── */}
        <section aria-labelledby='ph-maths' className='mt-24'>
          <h2 id='ph-maths' className='text-h2 font-semibold'>The <span className='serif-accent text-grad'>maths</span> behind it</h2>
          <Arrive>
            <div className='mt-8 grid grid-cols-1 gap-x-16 gap-y-12 lg:grid-cols-2'>
              <Formula title='Movement and height' src={String.raw`\begin{aligned} K &= \tfrac12 m_1 \ell_1^2 \dot\theta_1^2 + \tfrac12 m_2 \big( \ell_1^2 \dot\theta_1^2 + \ell_2^2 \dot\theta_2^2 \\ &\quad + 2\,\ell_1 \ell_2\, \dot\theta_1 \dot\theta_2 \cos(\theta_1 - \theta_2) \big) \\[6pt] V &= -(m_1 + m_2)\, g\, \ell_1 \cos\theta_1 - m_2\, g\, \ell_2 \cos\theta_2 \end{aligned}`}>
                One is the energy of moving, the other of being up high. They trade with each other all the time.
              </Formula>
              <Formula title='One rule for both rods' src={String.raw`\mathcal{L} = K - V, \qquad \frac{d}{dt}\frac{\partial \mathcal{L}}{\partial \dot\theta_i} - \frac{\partial \mathcal{L}}{\partial \theta_i} = 0`}>
                Put the difference of the two energies into the Euler–Lagrange equation, and the forces come out by themselves.
              </Formula>
              <Formula title='How the upper rod speeds up' src={String.raw`\begin{aligned} \ddot\theta_1 = \frac{1}{\ell_1 D} \big[ & {-g}(2m_1 + m_2)\sin\theta_1 - m_2\, g \sin(\theta_1 - 2\theta_2) \\ & - 2\sin\Delta\; m_2 (\omega_2^2 \ell_2 + \omega_1^2 \ell_1 \cos\Delta) \big] \end{aligned}`}>
                Here <Tex src={String.raw`\Delta = \theta_1 - \theta_2`} /> is the angle between the rods and <Tex src={String.raw`D = 2m_1 + m_2 - m_2 \cos 2\Delta`} />.
              </Formula>
              <Formula title='How the lower rod speeds up' src={String.raw`\begin{aligned} \ddot\theta_2 = \frac{2 \sin\Delta}{\ell_2 D} \big[ & \omega_1^2 \ell_1 (m_1 + m_2) + g (m_1 + m_2) \cos\theta_1 \\ & + \omega_2^2 \ell_2\, m_2 \cos\Delta \big] \end{aligned}`}>
                Your browser solves both 250 times per simulated second, with a fourth-order Runge–Kutta step.
              </Formula>
            </div>
          </Arrive>
        </section>
      </div>
    </div>
  )
}

// ─── Small UI pieces ───────────────────────────────────────────

// A slider with its name, its symbol in the formulas and its value.
function Ctl({ tex, label, unit, value, min, max, step, onChange }) {
  return (
    <div className='min-w-0'>
      <div className='flex items-baseline justify-between gap-2 text-sm'>
        <span className='text-ink-2'>{label}{tex && <> <Tex src={tex} className='text-ink-3' /></>}</span>
        <span className='whitespace-nowrap font-medium'>{Number(value.toFixed(2))}{unit ? ` ${unit}` : ''}</span>
      </div>
      <Slider accent='violet' min={min} max={max} step={step} value={value} onChange={onChange} tooltip={{ open: false }} ariaLabelForHandle={label} />
    </div>
  )
}

function Reading({ tex, label, value }) {
  return (
    <div>
      <dt className='text-ink-2'>{label} <Tex src={tex} className='text-ink-3' /></dt>
      <dd className='text-h3 font-semibold'>{value}</dd>
    </div>
  )
}

function LegendDot({ color, label, value }) {
  return (
    <span className='inline-flex items-center gap-2'>
      <span className='inline-block h-1 w-5 rounded-full' style={{ background: color }} />
      {label}{value && <span className='min-w-[7ch] font-medium text-ink-1'>{value}</span>}
    </span>
  )
}

function Formula({ title, src, children }) {
  return (
    <div className='min-w-0'>
      <h3 className='text-h3 font-semibold'>{title}</h3>
      <Tex display src={src} className='mt-3 overflow-y-hidden py-1 text-[0.86rem] sm:text-base' />
      <p className='mt-3 max-w-prose text-body text-ink-2'>{children}</p>
    </div>
  )
}

// ─── Chart canvases (token-palette aware) ──────────────────────

// Size the canvas to its parent with DPR; returns ctx + CSS-pixel dims.
function prepCanvas(canvas) {
  if (!canvas || !canvas.parentElement) return null
  const parent = canvas.parentElement
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = parent.clientWidth, h = parent.clientHeight
  if (!w || !h) return null
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    canvas.style.width = w + 'px'
    canvas.style.height = h + 'px'
  }
  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, w, h)
  return { ctx, w, h }
}

const FONT = '13px "Work Sans", system-ui, sans-serif'

// Round steps for an axis: 1, 2 or 5 times a power of ten.
function ticks(min, max, want) {
  const raw = (max - min) / want, pow = 10 ** Math.floor(Math.log10(raw)), n = raw / pow
  const step = (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * pow, out = []
  for (let v = Math.ceil(min / step) * step; v <= max + step / 1e6; v += step) out.push(Math.abs(v) < step / 1e6 ? 0 : Number(v.toPrecision(12)))
  return out
}

function range(values) {
  let min = Infinity, max = -Infinity
  for (const v of values) { if (v < min) min = v; if (v > max) max = v }
  if (min === max) { min -= 1; max += 1 }
  const pad = (max - min) * 0.07
  return [min - pad, max + pad]
}

// Grid lines with round numbers. Returns the two scales.
function drawAxes({ ctx, w, h }, [x0, x1], [y0, y1], { grid, label, zero, unitX = '', unitY = '' }) {
  const L = 46, R = 6, T = 10, B = 30
  const X = (v) => L + ((v - x0) / (x1 - x0)) * (w - L - R)
  const Y = (v) => T + (1 - (v - y0) / (y1 - y0)) * (h - T - B)
  ctx.font = FONT
  ctx.fillStyle = label
  ctx.lineWidth = 1
  const across = ticks(y0, y1, Math.max(3, h / 80)), along = ticks(x0, x1, Math.max(3, w / 130))
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  across.forEach((v, i) => {
    ctx.strokeStyle = v === 0 ? zero : grid
    ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(w - R, Y(v)); ctx.stroke()
    ctx.fillText(i === across.length - 1 && unitY ? `${v} ${unitY}` : v, L - 8, Y(v))
  })
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  for (const v of along) {
    const text = `${v}${unitX}`, half = ctx.measureText(text).width / 2
    ctx.fillText(text, Math.min(w - half, Math.max(L + half, X(v))), h - 8)
  }
  return { X, Y }
}

// Lines over time. `series` = [{key, color}].
function drawTimeChart(canvas, data, series, { unit, ...look }) {
  const P = prepCanvas(canvas)
  if (!P || data.length < 2) return
  const { ctx } = P
  const { X, Y } = drawAxes(P, [data[0].t, data[data.length - 1].t], range(data.flatMap((p) => series.map((s) => p[s.key])).filter(Number.isFinite)), { ...look, unitX: ' s', unitY: unit })
  ctx.lineWidth = 2.5
  ctx.lineJoin = 'round'
  for (const s of series) {
    ctx.strokeStyle = s.color
    ctx.beginPath()
    for (const p of data) ctx.lineTo(X(p.t), Y(p[s.key]))
    ctx.stroke()
  }
}

// Breaks the line where the angle jumps from one end of the scale to the other.
function curve(ctx, points, X, Y) {
  ctx.beginPath()
  points.forEach((p, i) => (i && Math.abs(p.x - points[i - 1].x) <= Math.PI ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y))))
  ctx.stroke()
}

// The small live curve in the corner: no numbers, brighter towards now.
function drawScatter(canvas, data, { color }) {
  const P = prepCanvas(canvas)
  if (!P || data.length < 2) return
  const { ctx, w, h } = P
  const top = Math.max(4, ...data.map((p) => Math.abs(p.y))) * 1.1
  const X = (x) => w / 2 + (x / Math.PI) * (w / 2 - 6), Y = (y) => h / 2 - (y / top) * (h / 2 - 6)
  ctx.strokeStyle = ctx.fillStyle = color
  ctx.lineWidth = 1.6
  const part = Math.ceil(data.length / 4)
  for (let i = 0; i < 4; i++) {
    ctx.globalAlpha = 0.2 + i * 0.25
    curve(ctx, data.slice(Math.max(0, i * part - 1), (i + 1) * part), X, Y)
  }
  const now = data[data.length - 1]
  ctx.globalAlpha = 1
  ctx.beginPath(); ctx.arc(X(now.x), Y(now.y), 4, 0, Math.PI * 2); ctx.fill()
}

// Angle against speed for several copies: { points: [{x,y}], color }.
function drawMultiScatter(canvas, curves, look) {
  const P = prepCanvas(canvas)
  if (!P || !curves.length || curves[0].points.length < 2) return
  const { ctx } = P
  const { X, Y } = drawAxes(P, range(curves.flatMap((c) => c.points.map((p) => p.x))), range(curves.flatMap((c) => c.points.map((p) => p.y))), { ...look, unitX: ' rad' })
  ctx.lineWidth = 1.4
  for (const c of curves) { ctx.strokeStyle = c.color; curve(ctx, c.points, X, Y) }
}
