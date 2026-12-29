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
import { Segmented, Switch, Tooltip } from 'antd'
import {
  PlayCircleFilled, PauseCircleFilled, ReloadOutlined,
  StepForwardOutlined, CloudServerOutlined, LoadingOutlined,
  InfoCircleOutlined,
} from '@ant-design/icons'
import katex from 'katex'
import { simulatePendulum, phasePendulum, lyapunovPendulum } from '../api/physics'
import { LuxeLoader } from '../components/loaders'
import useQueryState from '../hooks/useQueryState'
import { Button, Slider } from '../components/ui'
import GestureHint from '../components/ui/GestureHint'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import { Arrive, Result, Roll, still } from '../components/redesign/motion'
import { cssVar, cssRgb, currentTheme, useSiteTheme, onThemeChange } from '../components/redesign/theme'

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
  calm:      { label: 'Calm',             t1: 30,  t2: 15,  count: 1  },
  chaotic:   { label: 'Chaotic',          t1: 120, t2: -10, count: 1  },
  butterfly: { label: 'Butterfly effect', t1: 150, t2: -20, count: 60 },
}
const PRESET_BASE = { w1: 0, w2: 0, L1: 1.0, L2: 1.0, m1: 1.0, m2: 1.0, g: 9.81, damping: 0.0 }

// ─── Tooltip copy ───────────────────────────────────────────────
const HELP = {
  theta1: 'θ₁ — angle of the upper rod from vertical (radians in the math, degrees in the UI).',
  theta2: 'θ₂ — angle of the lower rod from vertical.',
  w1:     'ω₁ = θ̇₁ — angular velocity of the upper rod (rad/s).',
  w2:     'ω₂ = θ̇₂ — angular velocity of the lower rod (rad/s).',
  a1:     'θ̈₁ — angular acceleration of the upper rod, solved from the Euler–Lagrange equation.',
  a2:     'θ̈₂ — angular acceleration of the lower rod.',
  L1:     'ℓ₁ — length of the upper (massless) rod, metres.',
  L2:     'ℓ₂ — length of the lower (massless) rod, metres.',
  m1:     'm₁ — mass of the upper bob, kilograms.',
  m2:     'm₂ — mass of the lower bob, kilograms.',
  g:      'g — gravitational acceleration, m/s². Earth ≈ 9.81, Moon ≈ 1.62, Jupiter ≈ 24.8.',
  damping:'Linear viscous damping on ω. 0 = frictionless; higher = energy decays exponentially.',
  K:      'K — total kinetic energy, ½ Σ mᵢ vᵢ².',
  V:      'V — gravitational potential energy measured from the pivot; V < 0 when the bobs hang below.',
  E:      'E = K + V — total mechanical energy. Constant for a lossless system; its flatness is a proxy for RK4 stability.',
  count:  'Chaos fan — how many near-identical pendulums run in parallel. Neighbours start 0.001 rad apart on θ₁.',
  trail:  'Trail persistence — how slowly the glowing trails fade. 0 switches trails off.',
  phase:  'θ₁ vs ω₁. A closed curve means a periodic orbit; a strange attractor means chaos.',
  lyapunov: (<>
    <div><b>Lyapunov exponent (λ)</b> quantifies how fast two nearby trajectories diverge.</div>
    <div className='mt-1'>|δ(t)| ≈ |δ₀|·e^(λt). If λ &gt; 0 the system is chaotic — a tiny error grows exponentially.</div>
    <div className='mt-1'>The live value is a Benettin estimate from a shadow trajectory seeded 10⁻⁶ apart and renormalised as it runs.</div>
  </>),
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
      className={`katex-host ${display ? 'block overflow-x-auto' : 'inline-block'} ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

function Sym({ tex, help, className = '' }) {
  return (
    <Tooltip title={help} placement='top' overlayStyle={{ maxWidth: 320 }}>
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
  const [count, setCount]     = useState(1)      // chaos fan size
  const [trail, setTrail]     = useState(60)     // trail persistence 0–100
  const [phaseOn, setPhaseOn] = useState(true)

  // ── Transport ──
  const [running, setRunning] = useState(true)
  const tugRef = useRef(0) // the hint pulling the lower bob, drawn only
  const [speed, setSpeed]     = useState(1)      // 0.25×–4×
  const [now, setNow]         = useState(0)

  const [preset, setPreset]   = useState('chaotic')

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
  const beSeriesRef    = useRef(null)
  const bePhaseCanvasRef = useRef(null)
  const beLyapunovRef  = useRef(null)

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
    const ctx = canvas.getContext('2d')
    colorsRef.current = resolvePalette()
    const offTheme = onThemeChange(() => {
      colorsRef.current = resolvePalette()
      clearRef.current = true
    })

    let raf
    let lastTs = 0

    const step = (ts) => {
      raf = requestAnimationFrame(step)
      const P = paramsRef.current
      const C = colorsRef.current
      const dtReal = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 1 / 60
      lastTs = ts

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
        clearRef.current = true
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const cx = w / 2
      const cy = h * 0.3
      const totalArm = P.L1 + P.L2
      const scale = Math.min(w * 0.46, h * 0.46) / totalArm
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
      }

      // ── Paint ──
      const moving = n > 0 || dragRef.current || clearRef.current
      if (moving) {
        if (clearRef.current) {
          ctx.fillStyle = `rgb(${C.bgC})`
          ctx.fillRect(0, 0, w, h)
          clearRef.current = false
          prevPosRef.current = []
        } else {
          const a = dragRef.current ? Math.max(fadeAlpha(P.trail), 0.3) : fadeAlpha(P.trail)
          ctx.fillStyle = `rgb(${C.bgC} / ${a})`
          ctx.fillRect(0, 0, w, h)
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
          ctx.strokeStyle = C.inkDim
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(cx - 24, cy - 10); ctx.lineTo(cx + 24, cy - 10)
          for (let hx = -20; hx <= 20; hx += 8) {
            ctx.moveTo(cx + hx, cy - 10); ctx.lineTo(cx + hx - 5, cy - 16)
          }
          ctx.stroke()

          // Rods.
          ctx.strokeStyle = C.ink
          ctx.lineWidth = 2.5
          ctx.lineCap = 'round'
          ctx.beginPath()
          ctx.moveTo(cx, cy); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2)
          ctx.stroke()

          // Bobs, sized by mass, glowing via shadowBlur.
          const r1 = Math.max(6, Math.min(16, 6 + P.m1 * 3))
          const r2 = Math.max(6, Math.min(16, 6 + P.m2 * 3))
          ctx.save()
          ctx.shadowBlur = 18
          ctx.shadowColor = C.accent
          ctx.fillStyle = C.accent
          ctx.beginPath(); ctx.arc(x1, y1, r1, 0, Math.PI * 2); ctx.fill()
          ctx.shadowColor = C.rose
          ctx.fillStyle = C.rose
          ctx.beginPath(); ctx.arc(x2, y2, r2, 0, Math.PI * 2); ctx.fill()
          ctx.restore()
          ctx.fillStyle = C.ink
          ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill()

          // Drag affordance rings.
          if (dragRef.current) {
            ctx.strokeStyle = C.ink
            ctx.setLineDash([3, 4])
            ctx.lineWidth = 1.25
            const rr = dragRef.current.bob === 1 ? r1 : r2
            const tx = dragRef.current.bob === 1 ? x1 : x2
            const ty = dragRef.current.bob === 1 ? y1 : y2
            ctx.beginPath(); ctx.arc(tx, ty, rr + 8, 0, Math.PI * 2); ctx.stroke()
            ctx.setLineDash([])
          }
        }
      }

      // ── Live phase portrait panel ──
      if (P.phaseOn && phaseCanvasRef.current) {
        drawScatter(phaseCanvasRef.current, phaseBufRef.current, {
          lines: true, color: C.sim,
          grid: C.grid, label: C.label, zero: C.gridZero,
          xLabel: 'θ₁', yLabel: 'ω₁',
        })
      }

      // ── Telemetry @ ~10 Hz ──
      teleAccRef.current += dtReal
      if (teleAccRef.current > 0.1) {
        teleAccRef.current = 0
        const p0 = stateRef.current[0]
        if (p0) {
          const { K, V, E } = energies({ ...p0, ...params })
          const T = simTRef.current
          const lam = T > 2 ? lyapRef.current.sumLog / T : null
          setTelemetry({ t1: p0.t1, t2: p0.t2, w1: p0.w1, w2: p0.w2, K, V, E, lam })
          setNow(T)
        }
      }
    }

    raf = requestAnimationFrame(step)
    return () => { cancelAnimationFrame(raf); offTheme() }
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

  // Repaint BE canvases on data or theme change.
  useEffect(() => {
    const C = resolvePalette()
    const paint = () => {
      if (beMode === 'simulate' && beSimulate?.series) {
        drawTimeChart(beSeriesRef.current,
          beSimulate.series.map(p => ({ t: p.t, K: p.K, V: p.V, E: p.E })),
          [
            { key: 'K', color: C.accent },
            { key: 'V', color: C.fuchsia },
            { key: 'E', color: C.game },
          ], { yLabel: 'J', grid: C.grid, label: C.label, zero: C.gridZero })
      }
      if (beMode === 'phase' && bePhase?.curves) {
        const curvesForCanvas = bePhase.curves.map((c, i) => ({
          points: c.t1.map((th, k) => ({ x: wrapPi(th), y: c.w1[k] })),
          color: fanHue(i, bePhase.curves.length, C.light),
        }))
        drawMultiScatter(bePhaseCanvasRef.current, curvesForCanvas,
          { xLabel: 'θ₁ (rad)', yLabel: 'ω₁ (rad/s)', grid: C.grid, label: C.label })
      }
      if (beMode === 'lyapunov' && beLyapunov?.series) {
        const sep0 = beLyapunov.series[0]?.sep || 1e-12
        const growth = beLyapunov.series.map(p => ({
          t: p.t,
          log_sep: Math.log((p.sep || 1e-300) / sep0),
        }))
        drawTimeChart(beLyapunovRef.current, growth,
          [{ key: 'log_sep', color: C.tool }],
          { yLabel: 'log |δ|/|δ₀|', grid: C.grid, label: C.label, zero: C.gridZero })
      }
    }
    paint()
    const onResize = () => paint()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [beMode, beSimulate, bePhase, beLyapunov, theme])

  const lam = telemetry.lam

  return (
    <div className='min-h-screen bg-bg text-ink-1' style={{ fontVariantNumeric: 'tabular-nums' }}>

      {/* ══ Full-bleed simulation hero ══ */}
      <section className='relative'>
        <div className='relative xl:h-[88svh] xl:min-h-[460px]'>
          {/* Page header — above the canvas on phones and tablets, over it on wide screens */}
          <div className='pointer-events-none relative z-10 px-4 sm:px-8 page-top max-w-3xl'>
            <SplitHeading
              animateOnMount
              as='h1'
              className='text-h1 font-semibold tracking-tight'
              text='Two pendulums, *infinite outcomes*'
            />
            <p className='mt-3 text-sm sm:text-base text-ink-2 max-w-xl'>
              A Lagrangian double pendulum integrated live with RK4 — drag the bobs,
              fan out a hundred near-identical copies, and watch determinism unravel.
            </p>
            <GestureHint
              id='pendulum' of={canvasRef} steps={['drag']} bare className='mt-3'
              say='Grab a bob and drop it where you like.'
              act={(_, x) => { tugRef.current = x * 0.6; if (!running) clearRef.current = true }}
            />
          </div>

          <div className='relative h-[60svh] min-h-[380px] xl:absolute xl:inset-0 xl:h-auto xl:min-h-0'>
          <canvas
            ref={canvasRef}
            className='absolute inset-0 block w-full h-full'
            style={{ touchAction: 'pan-y', cursor: dragging ? 'grabbing' : 'grab' }}
            aria-label='Double pendulum simulation — drag either bob to set its starting angle'
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          />
          </div>

          {/* Transport: a floating pill on wide screens, under the pendulum everywhere else */}
          <div className='relative z-20 mx-auto mt-3 w-fit justify-center xl:absolute xl:mx-0 xl:mt-0 xl:right-6 xl:top-28 glass-surface rounded-card px-3 py-2 flex items-center gap-2 flex-wrap max-w-[calc(100%-1.5rem)]'>
            <Button
              variant='primary'
              className='!h-11 !px-4'
              aria-label={running ? 'Pause simulation' : 'Play simulation'}
              icon={running ? <PauseCircleFilled /> : <PlayCircleFilled />}
              onClick={() => setRunning(r => !r)}
            >
              {running ? 'Pause' : 'Play'}
            </Button>
            <Button className='!h-11' aria-label='Advance one step' icon={<StepForwardOutlined />} onClick={singleStep}>Step</Button>
            <Button className='!h-11' aria-label='Reset simulation' icon={<ReloadOutlined />} onClick={reset}>Reset</Button>
            <div className='flex items-center gap-2 pl-1 min-w-[132px]'>
              <span className='font-mono text-xs text-ink-3 whitespace-nowrap'>{speed.toFixed(2)}×</span>
              <div className='flex-1 min-w-[72px]'>
                <Slider accent='violet' min={0.25} max={4} step={0.25} value={speed} onChange={setSpeed} tooltip={{ open: false }} />
              </div>
            </div>
            <span className='font-mono text-xs text-ink-3 whitespace-nowrap'>t = <span className='text-accent'>{now.toFixed(1)}</span> s</span>
          </div>
        </div>

        {/* Control groups + live panels — float over the canvas on wide screens,
            stack beneath it otherwise. Everything visible at once. */}
        <div className='relative px-3 sm:px-4 pt-4 pb-2 xl:absolute xl:inset-x-0 xl:bottom-0 xl:p-6 xl:pt-0 xl:pointer-events-none'>
          <div className='grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,19rem)] xl:items-end'>

            {/* Three compact groups */}
            <div className='grid grid-cols-1 gap-3 sm:grid-cols-3 xl:pointer-events-auto'>
              <Panel title='Presets'>
                <div data-mo-tabs='frame' className='flex flex-col gap-2'>
                  {Object.entries(PRESETS).map(([key, p]) => (
                    <Button
                      key={key}
                      aria-pressed={preset === key}
                      variant={preset === key ? 'primary' : 'ghost'}
                      className='!h-11 w-full'
                      onClick={() => applyPreset(key)}
                    >
                      {p.label}
                    </Button>
                  ))}
                </div>
              </Panel>

              <Panel title='Physics'>
                <div className='grid grid-cols-2 gap-x-3'>
                  <Ctl tex='\ell_1' help={HELP.L1}      unit='m'    value={L1}      min={0.3} max={2}   step={0.05} onChange={setL1} />
                  <Ctl tex='\ell_2' help={HELP.L2}      unit='m'    value={L2}      min={0.3} max={2}   step={0.05} onChange={setL2} />
                  <Ctl tex='m_1'    help={HELP.m1}      unit='kg'   value={m1}      min={0.2} max={4}   step={0.1}  onChange={setM1} />
                  <Ctl tex='m_2'    help={HELP.m2}      unit='kg'   value={m2}      min={0.2} max={4}   step={0.1}  onChange={setM2} />
                  <Ctl tex='g'      help={HELP.g}       unit='m/s²' value={g}       min={0}   max={30}  step={0.1}  onChange={setG} />
                  <Ctl tex='\zeta'  help={HELP.damping} unit=''     value={damping} min={0}   max={0.5} step={0.01} onChange={setDamping} />
                </div>
              </Panel>

              <Panel title='Display'>
                <Ctl label='Trail persistence' help={HELP.trail} value={trail} min={0} max={100} step={5} onChange={setTrail} />
                <Ctl label='Chaos fan' help={HELP.count} value={count} min={1} max={100} step={1} onChange={(v) => setCount(Math.round(v))} fmt={(v) => `${Math.round(v)}`} />
                <div className='flex items-center justify-between py-1 min-h-[44px]'>
                  <span className='text-xs text-ink-2 flex items-center gap-1'>
                    Phase portrait
                    <Tooltip title={HELP.phase}><InfoCircleOutlined className='text-ink-3 text-[10px]' /></Tooltip>
                  </span>
                  <Switch checked={phaseOn} onChange={setPhaseOn} aria-label='Toggle phase portrait panel' />
                </div>
              </Panel>
            </div>

            {/* Live panels — phase portrait + stats */}
            <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-1 xl:pointer-events-auto'>
              {phaseOn && (
                <Panel title='Phase portrait · θ₁ vs ω₁'>
                  <div className='h-36'>
                    <canvas ref={phaseCanvasRef} className='block w-full h-full' aria-label='Live phase portrait, theta-1 versus omega-1' />
                  </div>
                </Panel>
              )}
              <Panel title='Live readout'>
                <div className='flex items-baseline gap-2 mb-2'>
                  <Sym tex='\lambda \approx' help={HELP.lyapunov} className='text-xs text-ink-2' />
                  <span className='font-mono text-xl' style={{ color: 'var(--cat-sim)' }}>
                    {lam != null ? lam.toFixed(3) : '—'}
                  </span>
                  <span className='text-[11px] text-ink-3'>s⁻¹</span>
                </div>
                <p className='text-[11px] text-ink-3 leading-snug mb-2'>
                  {lam == null
                    ? 'Estimating from a shadow trajectory…'
                    : lam > 0.05
                      ? `Chaotic — forecasts decay in ~${(1 / lam).toFixed(1)} s.`
                      : 'Regular / periodic orbit.'}
                </p>
                <div className='grid grid-cols-3 gap-x-3 gap-y-1 font-mono text-[11px] text-ink-2'>
                  <span><Sym tex='\theta_1' help={HELP.theta1} /> {wrapDeg(telemetry.t1 / DEG).toFixed(0)}°</span>
                  <span><Sym tex='\theta_2' help={HELP.theta2} /> {wrapDeg(telemetry.t2 / DEG).toFixed(0)}°</span>
                  <span><Sym tex='E' help={HELP.E} /> {telemetry.E.toFixed(2)} J</span>
                  <span><Sym tex='\omega_1' help={HELP.w1} /> {telemetry.w1.toFixed(2)}</span>
                  <span><Sym tex='\omega_2' help={HELP.w2} /> {telemetry.w2.toFixed(2)}</span>
                  <span><Sym tex='K' help={HELP.K} /> {telemetry.K.toFixed(2)} J</span>
                </div>
              </Panel>
            </div>
          </div>
        </div>
      </section>

      {/* ══ Below the fold: server compute + the math ══ */}
      <section className='relative overflow-hidden'>
        <AmbientBackdrop hues={['var(--cat-sim)', 'var(--accent)']} />
        <div className='max-w-6xl mx-auto px-4 sm:px-8 py-16 space-y-10'>

          {/* Server compute lane */}
          <div>
            <p className='eyebrow mb-3 flex items-center gap-2'><CloudServerOutlined /> heavy compute</p>
            <SplitHeading
              as='h2'
              className='text-h2 font-semibold tracking-tight mb-4'
              text='Same equations, *server-side*'
            />
            <div className='glass-surface rounded-card p-4 sm:p-5'>
              <div className='flex items-center gap-3 mb-4 flex-wrap'>
                <Segmented
                  value={beMode}
                  onChange={setBeMode}
                  options={[
                    { label: 'Simulate 30s', value: 'simulate' },
                    { label: 'Phase space', value: 'phase' },
                    { label: 'Lyapunov λ', value: 'lyapunov' },
                  ]}
                />
                <Button variant='primary' className='!h-11' disabled={beLoading} onClick={runOnServer}>
                  {beLoading ? <><LoadingOutlined /> Computing…</> : 'Run on server'}
                </Button>
                <p className='text-[11px] text-ink-3 basis-full sm:basis-auto'>
                  dt = 1–5 ms on the BE. Current angles, lengths, masses and g are sent as-is; damping (ζ) is a live-view effect and isn't applied here.
                </p>
              </div>

              {beError && (
                <div className='mo-unfold rounded-lg border border-line-strong bg-surface-2/60 text-ink-1 text-xs px-3 py-2 mb-3 font-mono'>
                  {beError}
                </div>
              )}

              {beMode === 'simulate' && (
                <div className='mo-rise'>
                  <div className='text-[11px] font-mono text-ink-3 mb-2'>
                    Energy budget over 30 s — K, V and total E.
                    {beSimulate?.series?.length ? <> · {beSimulate.series.length} samples returned.</> : ' Run it to populate.'}
                  </div>
                  <div className='relative h-64'>
                    <Result on={beSimulate} how='plot'><canvas ref={beSeriesRef} className='block w-full h-full' /></Result>
                    {beLoading && <BeOverlay />}
                  </div>
                  <div className='flex items-center gap-4 text-[11px] font-mono mt-2 text-ink-2'>
                    <LegendDot color='var(--accent)' label='K' help={HELP.K} />
                    <LegendDot color='var(--fuchsia)' label='V' help={HELP.V} />
                    <LegendDot color='var(--cat-game)' label='E' help={HELP.E} />
                  </div>
                </div>
              )}

              {beMode === 'phase' && (
                <div className='mo-rise'>
                  <div className='text-[11px] font-mono text-ink-3 mb-2'>
                    8 trajectories seeded 0.001 rad apart, θ₁ wrapped to [−π, π].
                    {bePhase?.curves?.length ? <> · {bePhase.curves.length} curves × {bePhase.curves[0]?.t1?.length ?? 0} pts.</> : ' Run it to populate.'}
                  </div>
                  <div className='relative h-80'>
                    <Result on={bePhase} how='iris'><canvas ref={bePhaseCanvasRef} className='block w-full h-full' /></Result>
                    {beLoading && <BeOverlay />}
                  </div>
                </div>
              )}

              {beMode === 'lyapunov' && (
                <div className='mo-rise'>
                  <div className='flex flex-wrap items-center gap-4 mb-2 text-xs font-mono'>
                    <div className='flex items-center gap-2'>
                      <span className='text-ink-3'>Finite-time</span>
                      <Sym tex='\lambda \approx' help={HELP.lyapunov} />
                      <span className='text-lg' style={{ color: 'var(--cat-sim)' }}>
                        <Roll value={beLyapunov?.lyapunov != null ? beLyapunov.lyapunov.toFixed(3) : '—'} />
                      </span>
                      <span className='text-ink-3'>s⁻¹</span>
                    </div>
                    {beLyapunov?.lyapunov != null && (
                      <div className='text-[11px] text-ink-3'>
                        {beLyapunov.lyapunov > 0.05
                          ? `→ Chaotic. Predictions decay in ~${(1 / beLyapunov.lyapunov).toFixed(2)} s.`
                          : '→ Regular / periodic orbit.'}
                      </div>
                    )}
                  </div>
                  <div className='relative h-56'>
                    <Result on={beLyapunov} how='plot'><canvas ref={beLyapunovRef} className='block w-full h-full' /></Result>
                    {beLoading && <BeOverlay />}
                  </div>
                  <div className='text-[11px] text-ink-3 mt-2'>
                    Slope of the log-separation curve = λ. A straight line over a long window confirms exponential divergence.
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* The math */}
          <Arrive>
          <div className='grid grid-cols-1 lg:grid-cols-2 gap-4'>
            <div className='glass-surface rounded-card p-4 sm:p-5'>
              <p className='eyebrow mb-3'>kinetic + potential energy</p>
              <div className='space-y-4 text-sm leading-relaxed'>
                <div>
                  <div className='text-ink-3 mb-1'><Sym tex='K =' help={HELP.K} /></div>
                  <Tex display src={String.raw`K \;=\; \tfrac{1}{2} m_1 \ell_1^{2} \dot{\theta}_1^{2} + \tfrac{1}{2} m_2 \!\left( \ell_1^{2} \dot{\theta}_1^{2} + \ell_2^{2} \dot{\theta}_2^{2} + 2\,\ell_1 \ell_2\, \dot{\theta}_1 \dot{\theta}_2 \cos(\theta_1 - \theta_2) \right)`} />
                </div>
                <div>
                  <div className='text-ink-3 mb-1'><Sym tex='V =' help={HELP.V} /></div>
                  <Tex display src={String.raw`V \;=\; -(m_1 + m_2)\, g\, \ell_1 \cos\theta_1 \;-\; m_2\, g\, \ell_2 \cos\theta_2`} />
                </div>
                <div>
                  <Tex display src={String.raw`\mathcal{L} \;=\; K - V \qquad \frac{d}{dt}\!\!\left(\frac{\partial \mathcal{L}}{\partial \dot{\theta}_i}\right) \;-\; \frac{\partial \mathcal{L}}{\partial \theta_i} \;=\; 0`} />
                </div>
              </div>
            </div>

            <div className='glass-surface rounded-card p-4 sm:p-5'>
              <p className='eyebrow mb-3'>euler–lagrange equations of motion</p>
              <div className='space-y-4 text-sm leading-relaxed'>
                <div>
                  <div className='text-ink-3 mb-1'><Sym tex='\ddot{\theta}_1' help={HELP.a1} /> =</div>
                  <Tex display src={String.raw`\ddot{\theta}_1 = \frac{ -g(2m_1+m_2)\sin\theta_1 - m_2 g \sin(\theta_1-2\theta_2) - 2\sin(\Delta\theta)\,m_2 \!\left(\omega_2^{2}\ell_2 + \omega_1^{2}\ell_1 \cos\Delta\theta\right) }{ \ell_1\!\left(2m_1 + m_2 - m_2 \cos 2\Delta\theta\right) }`} />
                </div>
                <div>
                  <div className='text-ink-3 mb-1'><Sym tex='\ddot{\theta}_2' help={HELP.a2} /> =</div>
                  <Tex display src={String.raw`\ddot{\theta}_2 = \frac{ 2 \sin(\Delta\theta) \!\left[ \omega_1^{2}\ell_1(m_1+m_2) + g(m_1+m_2)\cos\theta_1 + \omega_2^{2}\ell_2 m_2 \cos\Delta\theta \right] }{ \ell_2\!\left(2m_1 + m_2 - m_2 \cos 2\Delta\theta\right) }`} />
                </div>
                <div className='text-[11px] text-ink-3 flex items-center gap-2'>
                  <Sym tex='\Delta\theta = \theta_1 - \theta_2' help='Angle between the two rods; controls the coupling strength.' />
                  · Integrated client-side with 4th-order Runge–Kutta at h = 4 ms.
                </div>
              </div>
            </div>
          </div>
          </Arrive>
        </div>
      </section>
    </div>
  )
}

// ─── Small UI pieces ───────────────────────────────────────────

function Panel({ title, children }) {
  return (
    <div className='glass-surface rounded-card p-3 sm:p-4'>
      <p className='eyebrow mb-2'>{title}</p>
      {children}
    </div>
  )
}

// Compact slider row — KaTeX (or text) label, live value, violet slider.
function Ctl({ tex, label, help, unit, value, min, max, step, onChange, fmt }) {
  const shown = fmt ? fmt(value) : Number(value.toFixed(2)).toString()
  return (
    <div className='min-w-0'>
      <div className='flex items-center justify-between text-[11px] leading-none'>
        <span className='text-ink-2 flex flex-wrap items-center gap-x-1 min-w-0'>
          {tex ? <Sym tex={tex} help={help} /> : (
            <Tooltip title={help}><span className='cursor-help'>{label}</span></Tooltip>
          )}
          {unit ? <span className='text-ink-3'>({unit})</span> : null}
        </span>
        <span className='font-mono text-ink-1'>{shown}</span>
      </div>
      <Slider accent='violet' min={min} max={max} step={step} value={value} onChange={onChange} tooltip={{ open: false }} />
    </div>
  )
}

function LegendDot({ color, label, help }) {
  return (
    <span className='flex items-center gap-1.5'>
      <span className='w-2.5 h-2.5 rounded-full inline-block' style={{ background: color }} />
      {label}
      {help && <Tooltip title={help}><InfoCircleOutlined className='text-ink-3 text-[10px]' /></Tooltip>}
    </span>
  )
}

function BeOverlay() {
  return (
    <div className='absolute inset-0 flex items-center justify-center bg-bg/50 backdrop-blur-sm rounded-lg'>
      <LuxeLoader variant='physics' size='md' label='Server compute…' />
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

// Generic time-series line chart. `series` = [{key, color}].
function drawTimeChart(canvas, data, series, opts = {}) {
  const P = prepCanvas(canvas)
  if (!P || !data.length) return
  const { ctx, w, h } = P
  const grid = opts.grid || 'rgba(128,128,128,0.15)'
  const label = opts.label || 'rgba(128,128,128,0.8)'
  const zero = opts.zero || grid
  const padL = 40, padR = 8, padT = 8, padB = 22
  const cw = w - padL - padR
  const ch = h - padT - padB

  const tMin = data[0].t
  const tMax = data[data.length - 1].t || (tMin + 1)
  let vMin = Infinity, vMax = -Infinity
  for (const p of data) for (const s of series) {
    const v = p[s.key]
    if (v < vMin) vMin = v
    if (v > vMax) vMax = v
  }
  if (!Number.isFinite(vMin) || !Number.isFinite(vMax)) return
  if (vMin === vMax) { vMin -= 1; vMax += 1 }
  const pad = (vMax - vMin) * 0.1
  vMin -= pad; vMax += pad

  const xOf = (t) => padL + (t - tMin) / (tMax - tMin) * cw
  const yOf = (v) => padT + (1 - (v - vMin) / (vMax - vMin)) * ch

  ctx.strokeStyle = grid
  ctx.lineWidth = 1
  ctx.font = '10px ui-monospace, Menlo, monospace'
  for (let i = 0; i <= 4; i++) {
    const y = padT + (i / 4) * ch
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + cw, y); ctx.stroke()
    const v = vMax - (i / 4) * (vMax - vMin)
    ctx.fillStyle = label
    ctx.fillText(v.toFixed(1), 2, y + 4)
  }
  for (let i = 0; i <= 4; i++) {
    const x = padL + (i / 4) * cw
    ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + ch); ctx.stroke()
    const t = tMin + (i / 4) * (tMax - tMin)
    ctx.fillStyle = label
    ctx.fillText(t.toFixed(1) + 's', x - 12, h - 6)
  }

  if (vMin < 0 && vMax > 0) {
    const zy = yOf(0)
    ctx.strokeStyle = zero
    ctx.setLineDash([4, 4])
    ctx.beginPath(); ctx.moveTo(padL, zy); ctx.lineTo(padL + cw, zy); ctx.stroke()
    ctx.setLineDash([])
  }

  for (const s of series) {
    ctx.strokeStyle = s.color
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let i = 0; i < data.length; i++) {
      const p = data[i]
      if (i === 0) ctx.moveTo(xOf(p.t), yOf(p[s.key]))
      else ctx.lineTo(xOf(p.t), yOf(p[s.key]))
    }
    ctx.stroke()
  }

  if (opts.yLabel) {
    ctx.fillStyle = label
    ctx.fillText(opts.yLabel, padL - 30, padT + 10)
  }
}

// Scatter / continuous curve for phase-space plots. data = [{x, y}].
function drawScatter(canvas, data, opts = {}) {
  const P = prepCanvas(canvas)
  if (!P || !data.length) return
  const { ctx, w, h } = P
  const grid = opts.grid || 'rgba(128,128,128,0.15)'
  const label = opts.label || 'rgba(128,128,128,0.8)'
  const padL = 34, padR = 6, padT = 6, padB = 18
  const cw = w - padL - padR
  const ch = h - padT - padB

  let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity
  for (const p of data) {
    if (p.x < xMin) xMin = p.x
    if (p.x > xMax) xMax = p.x
    if (p.y < yMin) yMin = p.y
    if (p.y > yMax) yMax = p.y
  }
  if (!Number.isFinite(xMin)) return
  if (xMin === xMax) { xMin -= 1; xMax += 1 }
  if (yMin === yMax) { yMin -= 1; yMax += 1 }
  const px = (xMax - xMin) * 0.08
  const py = (yMax - yMin) * 0.08
  xMin -= px; xMax += px; yMin -= py; yMax += py

  const xOf = (x) => padL + (x - xMin) / (xMax - xMin) * cw
  const yOf = (y) => padT + (1 - (y - yMin) / (yMax - yMin)) * ch

  ctx.strokeStyle = grid
  ctx.lineWidth = 1
  ctx.font = '9px ui-monospace, Menlo, monospace'
  for (let i = 0; i <= 4; i++) {
    const y = padT + (i / 4) * ch
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + cw, y); ctx.stroke()
    ctx.fillStyle = label
    const v = yMax - (i / 4) * (yMax - yMin)
    ctx.fillText(v.toFixed(1), 2, y + 3)
    const x = padL + (i / 4) * cw
    ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + ch); ctx.stroke()
    const xv = xMin + (i / 4) * (xMax - xMin)
    ctx.fillText(xv.toFixed(1), x - 8, h - 6)
  }

  ctx.fillStyle = label
  if (opts.xLabel) ctx.fillText(opts.xLabel, padL + cw - 16, h - 6)
  if (opts.yLabel) ctx.fillText(opts.yLabel, padL + 2, padT + 8)

  const color = opts.color || 'rgba(128,128,128,0.9)'
  if (opts.lines) {
    ctx.strokeStyle = color
    ctx.globalAlpha = 0.85
    ctx.lineWidth = 1.2
    ctx.beginPath()
    let prev = null
    for (let i = 0; i < data.length; i++) {
      const p = data[i]
      // Break the polyline across the ±π wrap seam.
      if (i === 0 || (prev && Math.abs(p.x - prev.x) > Math.PI)) ctx.moveTo(xOf(p.x), yOf(p.y))
      else ctx.lineTo(xOf(p.x), yOf(p.y))
      prev = p
    }
    ctx.stroke()
    ctx.globalAlpha = 1
  } else {
    ctx.fillStyle = color
    for (const p of data) {
      ctx.beginPath()
      ctx.arc(xOf(p.x), yOf(p.y), 2, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

// Multi-series scatter — one colour per curve: { points: [{x,y}], color }.
function drawMultiScatter(canvas, curves, opts = {}) {
  const P = prepCanvas(canvas)
  if (!P || !curves.length) return
  const { ctx, w, h } = P
  const grid = opts.grid || 'rgba(128,128,128,0.15)'
  const label = opts.label || 'rgba(128,128,128,0.8)'
  const padL = 40, padR = 8, padT = 8, padB = 26
  const cw = w - padL - padR
  const ch = h - padT - padB

  let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity
  for (const c of curves) for (const p of c.points) {
    if (p.x < xMin) xMin = p.x
    if (p.x > xMax) xMax = p.x
    if (p.y < yMin) yMin = p.y
    if (p.y > yMax) yMax = p.y
  }
  if (!Number.isFinite(xMin)) return
  if (xMin === xMax) { xMin -= 1; xMax += 1 }
  if (yMin === yMax) { yMin -= 1; yMax += 1 }
  const px = (xMax - xMin) * 0.08
  const py = (yMax - yMin) * 0.08
  xMin -= px; xMax += px; yMin -= py; yMax += py

  const xOf = (x) => padL + (x - xMin) / (xMax - xMin) * cw
  const yOf = (y) => padT + (1 - (y - yMin) / (yMax - yMin)) * ch

  ctx.strokeStyle = grid
  ctx.lineWidth = 1
  ctx.font = '10px ui-monospace, Menlo, monospace'
  for (let i = 0; i <= 4; i++) {
    const y = padT + (i / 4) * ch
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + cw, y); ctx.stroke()
    ctx.fillStyle = label
    const v = yMax - (i / 4) * (yMax - yMin)
    ctx.fillText(v.toFixed(1), 2, y + 4)
    const x = padL + (i / 4) * cw
    ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + ch); ctx.stroke()
    const xv = xMin + (i / 4) * (xMax - xMin)
    ctx.fillText(xv.toFixed(1), x - 8, h - 8)
  }

  ctx.fillStyle = label
  if (opts.xLabel) ctx.fillText(opts.xLabel, padL + cw / 2 - 30, h - 2)
  if (opts.yLabel) ctx.fillText(opts.yLabel, padL - 30, padT + 8)

  for (const c of curves) {
    ctx.strokeStyle = c.color
    ctx.lineWidth = 1
    ctx.beginPath()
    let prev = null
    for (let i = 0; i < c.points.length; i++) {
      const p = c.points[i]
      if (i === 0 || (prev && Math.abs(p.x - prev.x) > Math.PI)) ctx.moveTo(xOf(p.x), yOf(p.y))
      else ctx.lineTo(xOf(p.x), yOf(p.y))
      prev = p
    }
    ctx.stroke()
  }
}
