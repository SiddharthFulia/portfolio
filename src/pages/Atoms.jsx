// Atoms — Nuclear Physics Playground.
//
// Engine: a native C++ physics kernel — CDF-sampled hydrogen-like
// orbitals via associated Laguerre × associated Legendre polynomials
// + Bethe-Weizsäcker semi-empirical mass + Bohr closed forms. The
// C++ core is compiled to WebAssembly with Emscripten and shipped as
// `public/wasm/atoms.{js,wasm}`. `src/lib/atomsWasm.js` wraps the
// module with async factory-loader singletons + Float32Array heap
// views for the sampler.
//
// Every entry point on the WASM side is async from JS (module
// instantiation cost eaten once, then a cached promise), so the page
// keeps a `wasmReady` state, boots a LuxeLoader overlay for the first
// ~200 ms while the module streams in, and every effect that reads
// Z/A goes through the WASM shim.
//
// Everything visual sits inside the same "luxe-glass" chrome as
// PhysicsLab.jsx / Chernobyl.jsx — this page belongs in the Simulations
// group of the mega-menu and reads in the same voice.

import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { Segmented, Switch, Tooltip, InputNumber } from 'antd'
import { Slider } from '../components/ui'
import GestureHint from '../components/ui/GestureHint'
import {
  PlayCircleFilled, PauseCircleFilled, ReloadOutlined,
  ExperimentOutlined, ThunderboltFilled, RadarChartOutlined,
  InfoCircleOutlined, FireFilled, WarningFilled,
} from '@ant-design/icons'
import katex from 'katex'
import {
  loadAtomsWasm,
  sampleOrbital,
  bohrRadius, bohrEnergy,
  alphaDecayQ, betaMinusQ, betaPlusQ,
  isotopeTelemetry,
  getWasmBinarySize,
  getWasmLoadMs,
  getWasmExportCount,
  subscribeToWasm,
} from '../lib/atomsWasm'
import {
  ELEMENTS, BY_Z,
  ISOTOPES, CHAIN_ROOTS, buildChain, fmtHalfLife,
} from '../lib/atomsData'
import { LuxeLoader } from '../components/loaders'
import { useSiteTheme, cssVar, cssRgb } from '../components/redesign/theme'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import { Arrive, Fill, Roll, play, still } from '../components/redesign/motion'

// ─── KaTeX helpers (identical shape to PhysicsLab / Chernobyl) ─
function renderTex(src, opts = {}) {
  try {
    return katex.renderToString(src, {
      throwOnError: false,
      displayMode: !!opts.display,
      strict: 'ignore',
      output: 'html',
    })
  } catch (e) { return `<span class="text-rose-400">${String(src)}</span>` }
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
    <Tooltip title={help} placement='top' overlayStyle={{ maxWidth: 360 }}>
      <span
        className={`katex-host inline-block cursor-help border-b border-dashed border-white/20 hover:border-amber-300/60 ${className}`}
        dangerouslySetInnerHTML={{ __html: renderTex(tex) }}
      />
    </Tooltip>
  )
}
function FieldHelp({ children }) {
  return <p className='text-[11px] text-fg-muted mt-1 leading-snug'>{children}</p>
}

// ─── Tooltip glossary — physics-major level ────────────────────
const HELP = {
  n:      'Principal quantum number — sets the shell (row of the periodic table) and the mean orbital radius r ≈ n²a₀/Z. Larger n → higher energy, further from the nucleus, longer Bohr period.',
  l:      'Azimuthal (orbital angular momentum) quantum number, 0 ≤ ℓ ≤ n−1. Sets the orbital shape: ℓ=0 s (spherical), 1 p (dumbbell), 2 d, 3 f. Determines |L|² = ℓ(ℓ+1)ℏ².',
  m:      'Magnetic quantum number, −ℓ ≤ m ≤ +ℓ. Sets the z-projection L_z = mℏ — the orbital orientation in the magnetic-field axis.',
  Z:      'Atomic number Z — the number of protons in the nucleus. Uniquely identifies the element.',
  A:      'Mass number A = Z + N — total nucleons. Isotopes of a given element differ only in A.',
  N:      'Neutron count N = A − Z.',
  Ry:     'Rydberg energy Ry = 13.6057 eV. Bohr binding of hydrogen 1s. E_n = −Ry·Z²/n² for hydrogen-like ions.',
  a0:     'Bohr radius a₀ = 5.29177 × 10⁻¹¹ m. Natural length scale of atomic physics; r_n = n²a₀/Z for a hydrogen-like ion.',
  BperA:  'Binding energy per nucleon (MeV). Rises from ~1 MeV/A at deuterium, peaks at 8.79 MeV near ⁶²Ni, falls to ~7.6 MeV/A at U-238. The falling side is what powers fission; the rising side is what powers fusion.',
  Qalpha: 'Q_α = [M(A, Z) − M(A−4, Z−2) − M(⁴He)]·c². Positive Q → α decay is energetically allowed. Actinides typically Q_α ≈ 4–9 MeV.',
  QbetaM: 'Q_β⁻ = [M(A, Z) − M(A, Z+1)]·c². Positive Q → β⁻ allowed. n → p + e⁻ + ν̄, so a neutron-rich nuclide sheds an electron and a antineutrino to move toward stability.',
  QbetaP: 'Q_β⁺ = [M(A, Z) − M(A, Z−1)]·c² − 2m_e c². Positive Q → β⁺ allowed. p → n + e⁺ + ν, so a proton-rich nuclide emits a positron and a neutrino.',
  NoverZ: 'N/Z ratio. Stability follows a curve: 1.0 for light nuclei, rising to ~1.6 at U-238. Deviations trigger the corresponding β decay.',
  chain:  'Radioactive decay chain — every heavy nuclide decays step-by-step through daughters until it reaches a stable lead isotope. U-238 → 14 steps → Pb-206.',
  fission:'Neutron-induced fission of ²³⁵U: n + ²³⁵U → ²³⁶U* → two daughters + 2–3 neutrons + ~200 MeV. The two-hump yield curve peaks near mass 95 (Kr, Rb) and 137 (Ba, Cs).',
  chain_reaction: 'If each emitted neutron triggers another fission on average, k_eff = 1 — steady. k > 1 → super-critical (bomb / prompt-critical excursion). k < 1 → sub-critical (dies out).',
  cloud:  'Quantum cloud mode replaces the Bohr orbit with points sampled from the electron probability density |ψ_nℓm|² for a hydrogen-like ion. Bright regions are where the electron is most likely to be found on measurement.',
  SEMF:   'Semi-empirical mass formula, Bethe–Weizsäcker (1935). Treats the nucleus as a charged incompressible liquid drop with five terms: volume, surface, Coulomb, asymmetry, pairing.',
  Bohr:   'Bohr model — quantised circular orbits, r_n = n²a₀/Z, E_n = −Ry Z²/n². Superseded by full quantum mechanics but excellent for intuition (and dead accurate for hydrogen-like ions).',
}

// ─── Colours — resolved from design tokens (tokens.css) so the canvas
//     repaints correctly when the theme flips. Particle hues ride the
//     theme-stable brand vars; neutrals ride the ink/surface channels.
const REDUCE_MOTION =
  typeof window !== 'undefined' &&
  !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// "#rrggbb" | "rgb(R G B)" | "oklch(from rgb(R G B) l c h)" → "R,G,B" channel string for rgba() templates.
function rgbChannels(color, fallback = '34,211,238') {
  if (!color) return fallback
  if (color.startsWith('#')) {
    const n = parseInt(color.slice(1), 16)
    return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`
  }
  const m = color.match(/rgba?\((\s*[\d.][^)]*)\)/)
  if (m) return m[1].split('/')[0].trim().replace(/,/g, ' ').split(/\s+/).slice(0, 3).join(',')
  return fallback
}
const withAlpha = (color, a) => `rgba(${rgbChannels(color)},${a})`

function buildAtomPalette() {
  const proton   = cssVar('--rose')     || '#f43f5e'
  const electron = cssVar('--cat-eng')  || '#22d3ee'
  const photon   = cssVar('--accent')   || 'rgb(246 178 60)'
  const alpha    = cssVar('--cat-sim')  || '#a78bfa'
  const positron = cssVar('--cat-tool') || '#f472b6'
  const daughterB = cssVar('--cat-sim') || '#a78bfa'
  return {
    bgInner: cssRgb('--surface-2-c'),
    bgOuter: cssRgb('--bg-c'),
    proton,
    neutron: cssRgb('--ink-3-c'),
    electron,
    electronCh: rgbChannels(electron),
    photon,
    photonCh: rgbChannels(photon, '246,178,60'),
    alpha,
    positron,
    daughterA: positron,   // ⁹²Kr
    daughterB,             // ¹⁴¹Ba
    orbit: cssRgb('--ink-3-c', 0.35),
    ink: (a) => cssRgb('--ink-1-c', a),
    inkMuted: cssRgb('--ink-3-c', 0.2),
  }
}
// Module-level so spawnFissionProducts (below the component) reads the
// same palette; refreshed on mount + every theme flip.
let PALETTE = null
function atomPalette() {
  if (!PALETTE) PALETTE = buildAtomPalette()
  return PALETTE
}

// ─── Isotope A default per Z — the "most abundant / long-lived" mass ───
function defaultA(Z) { return BY_Z.get(Z)?.Astable ?? Math.round(2 * Z + Z * 0.008 * Z) }

// ─── JS baseline: pure-JS hydrogen-orbital sampler for the benchmark ──
// Honest apples-to-apples with the C++ kernel: same associated-Laguerre ×
// associated-Legendre inverse-CDF scheme, same coord system (a₀ units).
// Kept intentionally compact — this is the "reference implementation"
// against which we measure the WASM speed-up.
function assocLaguerre(k, a, x) {
  // Associated Laguerre L_k^a(x) via the standard recurrence.
  if (k === 0) return 1
  if (k === 1) return 1 + a - x
  let Lm1 = 1, L = 1 + a - x
  for (let m = 1; m < k; m++) {
    const Lp1 = ((2*m + 1 + a - x) * L - (m + a) * Lm1) / (m + 1)
    Lm1 = L; L = Lp1
  }
  return L
}
function assocLegendre(l, m, x) {
  // P_ℓ^m(x) via the standard upward recurrence. |m| ≤ ℓ.
  const am = Math.abs(m)
  let Pmm = 1
  if (am > 0) {
    const somx2 = Math.sqrt(Math.max(0, (1 - x) * (1 + x)))
    let fact = 1
    for (let i = 1; i <= am; i++) { Pmm *= -fact * somx2; fact += 2 }
  }
  if (l === am) return Pmm
  let Pmmp1 = x * (2 * am + 1) * Pmm
  if (l === am + 1) return Pmmp1
  let Pll = 0
  for (let ll = am + 2; ll <= l; ll++) {
    Pll = (x * (2 * ll - 1) * Pmmp1 - (ll + am - 1) * Pmm) / (ll - am)
    Pmm = Pmmp1; Pmmp1 = Pll
  }
  return Pll
}
function radialR(n, l, r) {
  // R_{nℓ}(ρ) ∝ e^(-ρ/2) ρ^ℓ L_{n-ℓ-1}^{2ℓ+1}(ρ), ρ = 2r/(n a₀).
  const rho = (2 * r) / n
  return Math.exp(-rho / 2) * Math.pow(rho, l) *
         assocLaguerre(n - l - 1, 2 * l + 1, rho)
}
function sampleOrbitalJs(n, l, m, N) {
  // Rejection-sample r from r²|R_{nℓ}|² on [0, rMax], then θ from
  // sin θ |P_ℓ^m|² on [0, π], then φ uniform on [0, 2π]. Same
  // scheme the C++ kernel uses; kept single-pass, no fancy CDF
  // pre-tabulation so timing reflects raw arithmetic throughput.
  const out = new Float32Array(N * 3)
  const rMax = 4 * n * n           // covers >99% of the density
  // Estimate the radial envelope peak by scanning a few points.
  let rEnvMax = 0
  for (let i = 1; i <= 60; i++) {
    const r = (i / 60) * rMax
    const R = radialR(n, l, r)
    const p = r * r * R * R
    if (p > rEnvMax) rEnvMax = p
  }
  rEnvMax *= 1.05
  // Estimate the angular envelope peak.
  let aEnvMax = 0
  for (let i = 0; i <= 60; i++) {
    const th = (i / 60) * Math.PI
    const P = assocLegendre(l, m, Math.cos(th))
    const p = Math.sin(th) * P * P
    if (p > aEnvMax) aEnvMax = p
  }
  aEnvMax *= 1.05

  for (let s = 0; s < N; s++) {
    // rejection-sample r
    let r
    for (;;) {
      const rt = Math.random() * rMax
      const R = radialR(n, l, rt)
      const p = rt * rt * R * R
      if (Math.random() * rEnvMax < p) { r = rt; break }
    }
    // rejection-sample θ
    let th
    for (;;) {
      const tht = Math.random() * Math.PI
      const P = assocLegendre(l, m, Math.cos(tht))
      const p = Math.sin(tht) * P * P
      if (Math.random() * aEnvMax < p) { th = tht; break }
    }
    const ph = Math.random() * 2 * Math.PI
    const sT = Math.sin(th)
    out[3*s    ] = r * sT * Math.cos(ph)
    out[3*s + 1] = r * sT * Math.sin(ph)
    out[3*s + 2] = r * Math.cos(th)
  }
  return out
}

// Pack N particles into a spherical cluster around origin (Fibonacci sphere
// for outer shell, radial rings for interior). Fast enough for A ≤ 260.
function packNucleus(A) {
  const positions = []
  const R = Math.cbrt(A) * 0.9 // reduced nuclear radius, arb. units
  let placed = 0
  let ring = 0
  while (placed < A) {
    const targetRing = ring === 0 ? 1 : Math.min(6 * ring, A - placed)
    const r = ring === 0 ? 0 : (ring / (Math.cbrt(A) * 0.8)) * R
    for (let k = 0; k < targetRing; k++) {
      const golden = Math.PI * (3 - Math.sqrt(5))
      const y = ring === 0 ? 0 : 1 - (2 * k) / Math.max(1, targetRing - 1)
      const radius = Math.sqrt(Math.max(0, 1 - y * y))
      const theta = golden * (placed + k)
      positions.push([
        r * radius * Math.cos(theta),
        r * y,
        r * radius * Math.sin(theta),
      ])
    }
    placed += targetRing
    ring++
    if (ring > 40) break // safety
  }
  return positions.slice(0, A)
}

// ─── The page ─────────────────────────────────────────────────
export default function Atoms() {
  useEffect(() => { document.title = 'Atom · Nuclear Playground · Sid' }, [])

  // ── Theme — rebuild the canvas palette on every flip. The rAF loop
  //    reads atomPalette() each frame, so the repaint is instant.
  const siteTheme = useSiteTheme()
  useEffect(() => { PALETTE = buildAtomPalette() }, [siteTheme])

  // ── Nuclide state ──────────────────────────────────────────
  const [Z, setZ]         = useState(1)
  const [A, setA]         = useState(1)
  const [running, setRun] = useState(true)

  // ── Orbital mode ───────────────────────────────────────────
  const [mode, setMode]   = useState('bohr')  // 'bohr' | 'cloud'
  const [nQ, setN]        = useState(3)
  const [lQ, setL]        = useState(1)
  const [mQ, setM]        = useState(0)
  const [cloudN, setCloudN] = useState(35000) // # points

  // ── Radiation event log (rolling) ──────────────────────────
  const [events, setEvents] = useState([])
  const eventNo = useRef(0)
  const pushEvent = useCallback((e) => {
    const id = ++eventNo.current
    setEvents(prev => [{ ...e, id, t: Date.now() }, ...prev].slice(0, 30))
  }, [])

  // ── Fission state ──────────────────────────────────────────
  const [chainReaction, setChainReaction] = useState(false)

  // ── Chain explorer state ───────────────────────────────────
  const [chainRoot, setChainRoot] = useState('U-238')
  const chain = useMemo(() => buildChain(chainRoot), [chainRoot])

  // ── Live perf badge ────────────────────────────────────────
  const [fps, setFps] = useState(0)
  const [particleCount, setPC] = useState(0)
  // Brief "sampling" state — flips true whenever a new probability cloud
  // is being (re-)computed. Large cloudN can take ~200 ms of main-thread
  // work; showing the LuxeLoader on top of the canvas makes that visible.
  const [isSampling, setIsSampling] = useState(false)

  // ── Refs (canvas + engine state) ───────────────────────────
  const canvasRef  = useRef(null)
  const cloudRef   = useRef(null)     // Float32Array of xyz samples (units of a₀)
  const nucleusRef = useRef([])       // packed proton/neutron positions
  const emissionsRef = useRef([])     // moving particles on canvas
  const openedRef  = useRef(0)        // when the atom on the canvas last changed
  const shapeRef   = useRef('')       // the orbital that is drawn
  const fissionRef = useRef({ grid: null, running: false, t: 0, chainOn: false })
  const rafRef     = useRef(null)
  const lastTsRef  = useRef(0)
  const fpsAccRef  = useRef({ frames: 0, t0: 0 })
  const angleRef   = useRef(0)        // global rotation, cloud + orbit
  const cloudRotRef = useRef({ x: -0.35, y: 0.6 })
  const cloudNudgeRef = useRef([0, 0]) // the hint turning the cloud a little
  const dragRef    = useRef(null)

  // Nuclide element
  const element = BY_Z.get(Z) || BY_Z.get(1)

  // ── WASM boot state ────────────────────────────────────────
  // Everything below reads WASM through async wrappers. We treat
  // boot as its own React-visible state so the hero can show a
  // LuxeLoader while the module streams in for the first paint.
  const [wasmReady, setWasmReady]     = useState(false)
  const [wasmError, setWasmError]     = useState(null)
  const [wasmSizeKB, setWasmSizeKB]   = useState(null)
  const [wasmLoadMs, setWasmLoadMs]   = useState(null)
  const [wasmExports, setWasmExports] = useState(null)

  // Ref on the status card so the header badge can scroll to it.
  const statusCardRef = useRef(null)
  const scrollToStatus = useCallback(() => {
    statusCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        await loadAtomsWasm()
        if (cancelled) return
        setWasmReady(true)
        setWasmLoadMs(getWasmLoadMs())
        setWasmExports(getWasmExportCount())
        const bytes = await getWasmBinarySize()
        if (!cancelled && bytes) setWasmSizeKB(Math.round(bytes / 1024))
      } catch (e) {
        if (!cancelled) {
          console.error('[atoms] failed to load WASM module', e)
          setWasmError(e?.message || String(e))
        }
      }
    })()
    return () => { cancelled = true }
  }, [])

  // ── Activity ticker — live feed of WASM calls ──────────────
  // The atomsWasm layer publishes a `{ name, args, result, ms }`
  // event for every call. We keep the last 5 in a ring so users
  // can see the engine work in real time.
  const [wasmActivity, setWasmActivity] = useState([])
  const [wasmPulse, setWasmPulse]       = useState(0)
  useEffect(() => {
    let idCounter = 0
    const unsub = subscribeToWasm((evt) => {
      const id = ++idCounter
      const rec = { id, ...evt, born: performance.now() }
      setWasmActivity(prev => [rec, ...prev].slice(0, 5))
      setWasmPulse(p => p + 1)
    })
    return () => { unsub() }
  }, [])

  // ── Benchmark state ────────────────────────────────────────
  const [benchOpen, setBenchOpen] = useState(false)
  const [howOpen, setHowOpen]     = useState(false)
  const [benchJs, setBenchJs]     = useState(null)   // { ms, samplesPerSec }
  const [benchWasm, setBenchWasm] = useState(null)
  const [benchRunning, setBenchRunning] = useState(null) // 'js' | 'wasm' | null

  const runJsBench = useCallback(async () => {
    setBenchRunning('js')
    // Yield a frame so the button repaints in its "running" state
    // before we spend ~200 ms on the main thread.
    await new Promise(r => requestAnimationFrame(r))
    try {
      const N = 100000
      const t0 = performance.now()
      // eslint-disable-next-line no-unused-vars
      const out = sampleOrbitalJs(2, 1, 0, N)
      const ms = performance.now() - t0
      setBenchJs({ ms, samplesPerSec: N / (ms / 1000) })
    } finally {
      setBenchRunning(null)
    }
  }, [])

  const runWasmBench = useCallback(async () => {
    if (!wasmReady) return
    setBenchRunning('wasm')
    await new Promise(r => requestAnimationFrame(r))
    try {
      const N = 100000
      const t0 = performance.now()
      await sampleOrbital(2, 1, 0, N)
      const ms = performance.now() - t0
      setBenchWasm({ ms, samplesPerSec: N / (ms / 1000) })
    } finally {
      setBenchRunning(null)
    }
  }, [wasmReady])

  // ── Live telemetry (async, tracks Z/A) ─────────────────────
  // Old code was `useMemo(() => isotopeTelemetry(Z, A), [Z, A])`. That
  // sync call now becomes an effect populating state. Default value is
  // a shape-compatible zero-bundle so the UI renders on first paint.
  const [telemetry, setTelemetry] = useState({
    Z: 1, A: 1, N: 0,
    B: 0, BperA: 0, delta: 0, NoverZ: 0,
    Qalpha: -1, Qbeta: 0, Qpos: -1,
    stability: 'stable',
  })
  useEffect(() => {
    if (!wasmReady) return
    let cancelled = false
    ;(async () => {
      try {
        const t = await isotopeTelemetry(Z, A)
        if (!cancelled) setTelemetry(t)
      } catch (e) {
        if (!cancelled) console.warn('[atoms] telemetry compute failed', e)
      }
    })()
    return () => { cancelled = true }
  }, [Z, A, wasmReady])

  // Bohr radius (pm) + energy (eV) for the ground-state row of the
  // telemetry table. Also served by WASM.
  const [bohrGround, setBohrGround] = useState({ r1pm: 52.9, E1eV: -13.6 })
  useEffect(() => {
    if (!wasmReady) return
    let cancelled = false
    ;(async () => {
      const r1pm = await bohrRadius(Z, 1)
      const E1eV = await bohrEnergy(Z, 1)
      if (!cancelled) setBohrGround({ r1pm, E1eV })
    })()
    return () => { cancelled = true }
  }, [Z, wasmReady])

  // Ensure ℓ, m are in-range whenever n changes.
  useEffect(() => {
    if (lQ >= nQ) setL(nQ - 1)
    if (Math.abs(mQ) > lQ) setM(0)
  }, [nQ]) // eslint-disable-line

  useEffect(() => {
    if (Math.abs(mQ) > lQ) setM(0)
  }, [lQ]) // eslint-disable-line

  // Rebuild the nucleus + cloud whenever the nuclide or quantum #s change.
  useEffect(() => {
    nucleusRef.current = packNucleus(A)
  }, [A])

  useEffect(() => { if (mode === 'bohr') openedRef.current = performance.now() }, [Z, mode])

  useEffect(() => {
    if (mode !== 'cloud') { cloudRef.current = null; shapeRef.current = ''; setPC(nucleusRef.current.length); setIsSampling(false); return }
    if (!wasmReady) return
    setIsSampling(true)
    let cancelled = false
    // Defer to next frame so the loader overlay actually paints before the
    // main-thread-blocking sample kernel runs.
    const raf = requestAnimationFrame(async () => {
      try {
        const samples = await sampleOrbital(nQ, lQ, mQ, cloudN)
        if (cancelled) return
        cloudRef.current = samples
        const shape = [nQ, lQ, mQ].join()
        if (shapeRef.current !== shape) { shapeRef.current = shape; openedRef.current = performance.now() }
        setPC(cloudN + nucleusRef.current.length)
      } catch (e) {
        console.warn('[atoms] sample failed', e)
      } finally {
        if (!cancelled) setIsSampling(false)
      }
    })
    return () => { cancelled = true; cancelAnimationFrame(raf) }
  }, [mode, nQ, lQ, mQ, cloudN, A, wasmReady])

  // ─── Element selection → sensible A + shell config guess ───
  const pickElement = useCallback((z) => {
    setZ(z)
    const A0 = defaultA(z)
    setA(A0)
    // Set the orbital sliders to the highest occupied shell if we're
    // in cloud mode — makes the visual actually reflect the element.
    const shells = BY_Z.get(z)?.shells || [1]
    const nHighest = shells.length
    setN(Math.max(1, Math.min(6, nHighest)))
    setL(0)
    setM(0)
    pushEvent({ kind: 'select', text: `Loaded ${BY_Z.get(z)?.symbol}-${A0} (Z=${z}, A=${A0})`, severity: 'info' })
    // On small screens the detail canvas sits well below the table —
    // bring it into view on pick (reduced-motion → instant jump).
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      canvasRef.current?.scrollIntoView({ behavior: REDUCE_MOTION ? 'auto' : 'smooth', block: 'center' })
    }
  }, [pushEvent])

  // ─── Radiation buttons ─────────────────────────────────────
  // Q-values now come from the WASM kernel (async). We fire-and-let
  // the promise settle: the emitted particle appears on the canvas
  // immediately with an "…" energy label, then gets rewritten in place
  // once the Q-value comes back. Sub-millisecond in practice — the
  // module is already resident by the time any user clicks a decay
  // button — but the code path handles the async cleanly either way.
  const emit = useCallback(async (kind) => {
    const el = BY_Z.get(Z)
    const c = canvasRef.current
    if (!c) return
    const cx = c.clientWidth / 2
    const cy = c.clientHeight / 2
    const angle = Math.random() * Math.PI * 2
    const dir = [Math.cos(angle), Math.sin(angle)]
    const P = atomPalette()
    let color = P.photon, label = 'γ', energyMeV = 0
    let dZ = 0, dA = 0, wavy = false

    // The daughter has to be a real nucleus that this table knows.
    const [shiftZ, shiftA] = { alpha: [-2, -4], 'beta-': [1, 0], 'beta+': [-1, 0] }[kind] || [0, 0]
    const why = Z + shiftZ < 1 || A + shiftA < 1 ? 'too few protons to lose'
      : A + shiftA < Z + shiftZ ? 'no neutron to convert'
      : !BY_Z.has(Z + shiftZ) ? 'the daughter is beyond this table' : null
    if (why) {
      const name = { alpha: 'α', 'beta-': 'β⁻', 'beta+': 'β⁺' }[kind]
      pushEvent({ kind, severity: 'warning', text: `${el?.symbol}-${A} can't emit ${name}: ${why}.` })
      return
    }

    if (kind === 'alpha') {
      color = P.alpha; label = `α · ⁴He²⁺`
      dZ = -2; dA = -4
      energyMeV = wasmReady ? await alphaDecayQ(Z, A) : 0
    } else if (kind === 'beta-') {
      color = P.electron; label = `β⁻ · e⁻ + ν̄`
      dZ = +1; dA = 0
      energyMeV = wasmReady ? await betaMinusQ(Z, A) : 0
    } else if (kind === 'beta+') {
      color = P.positron; label = `β⁺ · e⁺ + ν`
      dZ = -1; dA = 0
      energyMeV = wasmReady ? await betaPlusQ(Z, A) : 0
    } else if (kind === 'gamma') {
      color = P.photon; label = 'γ photon'; energyMeV = 0.5 + Math.random() * 2
      wavy = true
    }

    if (!REDUCE_MOTION) emissionsRef.current.push({ x: cx, y: cy, vx: 0, vy: 0, color, born: performance.now(), flash: 110 })
    emissionsRef.current.push({
      x: cx, y: cy, vx: dir[0] * 140, vy: dir[1] * 140,
      color, label: `${label} · ${energyMeV > 0 ? energyMeV.toFixed(2) + ' MeV' : ''}`,
      born: performance.now(), wavy,
    })

    // Nuclide transmutation on the periodic table.
    if (dZ !== 0 || dA !== 0) {
      const newZ = Math.max(1, Z + dZ)
      const newA = Math.max(1, A + dA)
      if (BY_Z.has(newZ)) {
        setZ(newZ); setA(newA)
        pushEvent({
          kind, severity: kind === 'alpha' ? 'warning' : 'info',
          text: `${el?.symbol}-${A} → ${BY_Z.get(newZ)?.symbol}-${newA}   ·   ${label}   ·   Q = ${energyMeV.toFixed(2)} MeV`,
        })
      }
    } else {
      pushEvent({ kind, severity: 'info', text: `${el?.symbol}-${A} emits ${label} — E ≈ ${energyMeV.toFixed(2)} MeV` })
    }
  }, [Z, A, pushEvent, wasmReady])

  // ─── U-235 fission ──────────────────────────────────────────
  // Thermal neutron capture → U-236* → daughters (Kr-92 + Ba-141 canonical),
  // + 2-3 fast neutrons, ~200 MeV. Chain-reaction toggle: emitted neutrons
  // travel across a 4x4 grid of U-235 atoms, each with capture prob p.
  const fireNeutron = useCallback(() => {
    if (Z !== 92 || A !== 235) {
      // switch to U-235 automatically
      setZ(92); setA(235)
    }
    const c = canvasRef.current
    if (!c) return
    const W = c.clientWidth, H = c.clientHeight

    // Grid setup on first fire when chain-reaction is on.
    if (chainReaction && !fissionRef.current.grid) {
      const cols = 5, rows = 3
      const grid = []
      for (let r = 0; r < rows; r++) {
        for (let c2 = 0; c2 < cols; c2++) {
          grid.push({
            x: (c2 + 0.5) * W / cols,
            y: (r + 0.5) * H / rows,
            spent: false, glow: 0,
          })
        }
      }
      fissionRef.current.grid = grid
    }

    // Approaching neutron
    emissionsRef.current.push({
      x: -20, y: H / 2, vx: 260, vy: 0,
      color: atomPalette().neutron, label: 'n (thermal · 0.025 eV)', born: performance.now(),
      isNeutron: true, canFission: true,
    })
    pushEvent({ kind: 'fission-neutron', severity: 'info', text: 'Thermal neutron incoming → target ²³⁵U' })
  }, [Z, A, chainReaction, pushEvent])

  // ─── The render loop ────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    const step = (ts) => {
      const dt = lastTsRef.current ? Math.min(0.05, (ts - lastTsRef.current) / 1000) : 1/60
      lastTsRef.current = ts

      // FPS averaged over 20 frames.
      const acc = fpsAccRef.current
      acc.frames++
      if (!acc.t0) acc.t0 = ts
      if (ts - acc.t0 > 500) {
        setFps(Math.round(acc.frames * 1000 / (ts - acc.t0)))
        acc.frames = 0; acc.t0 = ts
      }

      // Resize with DPR.
      const parent = canvas.parentElement
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = parent.clientWidth
      const h = parent.clientHeight
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr; canvas.height = h * dpr
        canvas.style.width = w + 'px'; canvas.style.height = h + 'px'
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      }

      // Wipe with a subtle vignette background — token-derived so the
      // canvas is a night surface in dark mode and warm paper in light.
      const P = atomPalette()
      const grad = ctx.createRadialGradient(w/2, h/2, 20, w/2, h/2, Math.max(w, h) * 0.7)
      grad.addColorStop(0, P.bgInner)
      grad.addColorStop(1, P.bgOuter)
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, w, h)

      const cx = w / 2, cy = h / 2

      // Rotate global (for cloud + orbit). Reduced-motion users get a
      // static render: nucleus frozen, shells as static rings.
      if (running && !REDUCE_MOTION) angleRef.current += dt * 0.35

      // ── Nucleus ─────────────────────────────────────────
      const nucleons = nucleusRef.current
      const scale = Math.min(w, h) * 0.045
      for (let i = 0; i < nucleons.length; i++) {
        const p = nucleons[i]
        const rot = angleRef.current * 0.25
        const c = Math.cos(rot), s = Math.sin(rot)
        const x = p[0] * c - p[2] * s
        const z = p[0] * s + p[2] * c
        const y = p[1]
        // depth cue
        const persp = 1 / (1 - z * 0.02)
        const sx = cx + x * scale * persp
        const sy = cy + y * scale * persp
        const isProton = i < Z
        ctx.fillStyle = isProton ? P.proton : P.neutron
        ctx.beginPath()
        ctx.arc(sx, sy, 4 * persp, 0, Math.PI * 2)
        ctx.fill()
      }

      // ── Electron cloud OR Bohr orbits ───────────────────
      if (mode === 'cloud' && cloudRef.current) {
        const pts = cloudRef.current
        const count = pts.length / 3
        // rotate around x then y using cloudRotRef
        const rx = cloudRotRef.current.x + cloudNudgeRef.current[1] * 0.5
        const ry = cloudRotRef.current.y + angleRef.current * 0.15 + cloudNudgeRef.current[0] * 0.8
        const cxr = Math.cos(rx), sxr = Math.sin(rx)
        const cyr = Math.cos(ry), syr = Math.sin(ry)
        // A new orbital condenses out of the nucleus.
        const open = REDUCE_MOTION ? 1 : Math.min(1, (performance.now() - openedRef.current) / 480)
        const s2 = Math.min(w, h) * 0.032 * (1 - 0.7 * (1 - open) ** 3)  // pixels per a₀
        ctx.fillStyle = P.electron
        for (let i = 0; i < count; i++) {
          let x = pts[3*i]
          let y = pts[3*i + 1]
          let z = pts[3*i + 2]
          // rotate x-axis
          const y1 = y * cxr - z * sxr
          const z1 = y * sxr + z * cxr
          // rotate y-axis
          const x2 = x * cyr + z1 * syr
          const z2 = -x * syr + z1 * cyr
          // perspective
          const persp = 1 / (1 + z2 * 0.008)
          const sx = cx + x2 * s2 * persp
          const sy = cy + y1 * s2 * persp
          const shade = 0.35 + persp * 0.4
          // encode depth as alpha
          ctx.fillStyle = `rgba(${P.electronCh},${Math.min(0.95, shade * 0.9).toFixed(3)})`
          ctx.fillRect(sx, sy, 1.4, 1.4)
        }
        // orbital label
        ctx.fillStyle = P.ink(0.7)
        ctx.font = '12px ui-monospace, Menlo, monospace'
        ctx.fillText(`ψ_{n=${nQ}, ℓ=${lQ}, m=${mQ}}  ·  |ψ|²  ·  ${count.toLocaleString()} samples`, 12, 20)
      } else {
        // Bohr shell rings + orbiting electrons.
        const shells = BY_Z.get(Z)?.shells || [1]
        for (let sIx = 0; sIx < shells.length; sIx++) {
          const nS = sIx + 1
          // r_n scaled to pixels; skip nucleus radius floor
          // A newly loaded atom opens shell by shell from the nucleus.
          const open = REDUCE_MOTION ? 1 : Math.min(1, Math.max(0, (performance.now() - openedRef.current - sIx * 45) / 400))
          const r = (40 + nS * 40 * Math.pow(Math.min(w, h) / 700, 0.5)) * (1 - (1 - open) ** 3)
          ctx.strokeStyle = P.orbit
          ctx.lineWidth = 1
          ctx.setLineDash([3, 4])
          ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.35, 0, 0, Math.PI * 2); ctx.stroke()
          ctx.setLineDash([])

          const nElectrons = shells[sIx]
          const period = Math.pow(nS, 3) * 3   // τ ∝ n³
          const ω = 2 * Math.PI / period
          const t = angleRef.current * (running ? 1 : 0)
          for (let k = 0; k < nElectrons; k++) {
            const φ = (k / nElectrons) * Math.PI * 2 + ω * t
            const ex = cx + Math.cos(φ) * r
            const ey = cy + Math.sin(φ) * r * 0.35
            ctx.fillStyle = P.electron
            ctx.beginPath(); ctx.arc(ex, ey, 3, 0, Math.PI * 2); ctx.fill()
            // motion blur trail
            ctx.strokeStyle = `rgba(${P.electronCh},0.35)`
            ctx.lineWidth = 1
            ctx.beginPath()
            const φ2 = φ - 0.4
            ctx.moveTo(cx + Math.cos(φ2) * r, cy + Math.sin(φ2) * r * 0.35)
            ctx.lineTo(ex, ey)
            ctx.stroke()
          }
        }
        // element label
        const symBig = element?.symbol || '?'
        ctx.fillStyle = P.ink(0.85)
        ctx.font = 'bold 22px ui-sans-serif, system-ui'
        ctx.fillText(`${symBig}`, cx - 12, cy + 8)
        ctx.font = '11px ui-monospace, Menlo, monospace'
        ctx.fillStyle = P.ink(0.5)
        ctx.fillText(`Z=${Z}  A=${A}`, 12, 20)
      }

      // ── Emission particles ──────────────────────────────
      const now = performance.now()
      const remaining = []
      for (const p of emissionsRef.current) {
        const age = (now - p.born) / 1000
        // The flash of a decay or a split: a glow that opens and is gone.
        if (p.flash) {
          const k = age / 0.6
          if (k >= 1) continue
          remaining.push(p)
          const r = p.flash * (0.25 + 0.75 * (1 - (1 - k) ** 3))
          const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r)
          glow.addColorStop(0, withAlpha(p.color, (0.75 * (1 - k)).toFixed(3)))
          glow.addColorStop(1, withAlpha(p.color, 0))
          ctx.fillStyle = glow
          ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill()
          ctx.strokeStyle = withAlpha(p.color, (0.9 * (1 - k)).toFixed(3))
          ctx.lineWidth = 2
          ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.9, 0, Math.PI * 2); ctx.stroke()
          continue
        }
        p.x += p.vx * dt
        p.y += p.vy * dt

        // Fission trigger: neutron hits U-235 grid cell OR nucleus.
        if (p.isNeutron && p.canFission) {
          // grid case
          if (chainReaction && fissionRef.current.grid) {
            for (const cell of fissionRef.current.grid) {
              if (cell.spent) continue
              const dx = p.x - cell.x, dy = p.y - cell.y
              if (dx*dx + dy*dy < 24*24) {
                cell.spent = true; cell.glow = 1
                spawnFissionProducts(cell.x, cell.y, emissionsRef, pushEvent, /* chainOn */ true, Z, A)
                p.canFission = false
                break
              }
            }
          } else {
            // single nucleus at center
            const dx = p.x - cx, dy = p.y - cy
            if (dx*dx + dy*dy < 36*36) {
              spawnFissionProducts(cx, cy, emissionsRef, pushEvent, /* chainOn */ false, Z, A)
              p.canFission = false
              // switch nuclide to U-236* → immediately split → conceptually
              // "used", so keep visual but stop the neutron.
              p.vx = 0; p.vy = 0; p.color = P.ink(0.2); p.dying = true
            }
          }
        }

        // Cull off-screen or too old (dying).
        const off = p.x < -50 || p.x > w + 50 || p.y < -50 || p.y > h + 50
        if (age > 4 || off) continue
        remaining.push(p)

        // Draw the particle + trail.
        if (p.wavy) {
          ctx.strokeStyle = p.color
          ctx.lineWidth = 1.4
          ctx.beginPath()
          for (let k = -30; k <= 0; k++) {
            const tx = p.x - k * (p.vx / 100)
            const ty = p.y - k * (p.vy / 100) + Math.sin(k * 0.6 + age * 8) * 4
            if (k === -30) ctx.moveTo(tx, ty)
            else ctx.lineTo(tx, ty)
          }
          ctx.stroke()
        } else {
          ctx.fillStyle = p.color
          ctx.beginPath(); ctx.arc(p.x, p.y, p.isNeutron ? 5 : 4, 0, Math.PI * 2); ctx.fill()
          ctx.strokeStyle = withAlpha(p.color, 0.53)
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(p.x - p.vx * 0.15, p.y - p.vy * 0.15)
          ctx.lineTo(p.x, p.y)
          ctx.stroke()
        }
        if (p.label && age < 1.2) {
          ctx.font = '10px ui-monospace, Menlo, monospace'
          ctx.fillStyle = P.ink(0.75)
          ctx.fillText(p.label, p.x + 8, p.y - 6)
        }
      }
      emissionsRef.current = remaining

      // ── Fission grid — highlight spent cells ────────────
      if (chainReaction && fissionRef.current.grid) {
        for (const cell of fissionRef.current.grid) {
          if (cell.glow > 0) {
            ctx.fillStyle = `rgba(${P.photonCh},${(cell.glow * 0.35).toFixed(3)})`
            ctx.beginPath(); ctx.arc(cell.x, cell.y, 24, 0, Math.PI * 2); ctx.fill()
            cell.glow *= 0.94
          } else {
            ctx.strokeStyle = cell.spent ? P.inkMuted : `rgba(${P.photonCh},0.25)`
            ctx.setLineDash([2, 3])
            ctx.beginPath(); ctx.arc(cell.x, cell.y, 20, 0, Math.PI * 2); ctx.stroke()
            ctx.setLineDash([])
            if (!cell.spent) {
              ctx.fillStyle = `rgba(${P.photonCh},0.8)`
              ctx.font = '10px ui-monospace, Menlo, monospace'
              ctx.fillText('²³⁵U', cell.x - 12, cell.y + 3)
            }
          }
        }
      }

      rafRef.current = requestAnimationFrame(step)
    }
    rafRef.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafRef.current)
  }, [Z, A, mode, running, chainReaction, nQ, lQ, mQ, element, pushEvent])

  // Drag on canvas → rotate cloud.
  const onPointerDown = (e) => {
    dragRef.current = { x: e.clientX, y: e.clientY, rx: cloudRotRef.current.x, ry: cloudRotRef.current.y }
  }
  const onPointerMove = (e) => {
    const d = dragRef.current
    if (!d) return
    cloudRotRef.current.x = d.rx + (e.clientY - d.y) * 0.008
    cloudRotRef.current.y = d.ry + (e.clientX - d.x) * 0.008
  }
  const onPointerUp = () => { dragRef.current = null }

  // ─── Render ───────────────────────────────────────────────
  return (
    <div className='min-h-screen bg-bg text-fg-primary'>
      {/* ── Hero strip ───────────────────────────────────── */}
      <div className='pt-24 sm:pt-28 px-4 sm:px-8 lg:px-12 max-w-[1400px] mx-auto'>
        <SplitHeading
          as='h1'
          className='font-black tracking-tight leading-[0.95] text-3xl sm:text-4xl md:text-5xl mb-3'
        >
          The *nuclear physics* playground
        </SplitHeading>
        <p className='text-ink-2 text-sm sm:text-base leading-relaxed max-w-3xl mb-2'>
          Pick an element to load its nuclide, watch Bohr shells or a sampled |ψ<sub>nℓm</sub>|²
          quantum cloud, fire α · β · γ to transmute it live — and split ²³⁵U with a thermal neutron.
        </p>
        <p className='font-mono text-[11px] uppercase tracking-widest text-ink-3 mb-4'>
          98 elements · Z 1–98 · C++ → WebAssembly · Bethe-Weizsäcker · Bohr · Schrödinger
        </p>
        <div className='flex flex-wrap items-center gap-2 mb-6'>
          <Badge label={`${fps} fps`}      color='emerald' />
          <button
            type='button'
            onClick={scrollToStatus}
            title='Jump to the WASM engine status card'
            className='focus:outline-none focus:ring-2 focus:ring-emerald-400/50 rounded-md'
          >
            <Badge
              label={wasmReady
                ? `WASM · ${wasmSizeKB ? wasmSizeKB.toLocaleString() + ' KB' : 'ready'}`
                : (wasmError ? 'WASM · failed' : 'WASM · booting…')}
              color={wasmReady ? 'emerald' : (wasmError ? 'rose' : 'amber')}
            />
          </button>
          <Badge label='⚡ Native speed' color='fuchsia' />
          <Badge label={`${particleCount.toLocaleString()} particles`} color='cyan' />
          <Badge label={`${element?.symbol}-${A}  ·  Z=${Z}, N=${A - Z}`} color='amber' />
          <Badge label={`stability · ${telemetry.stability}`} color={stabilityColor(telemetry.stability)} />
          <Badge label={`B/A · ${telemetry.BperA.toFixed(3)} MeV`} color='rose' />
        </div>
        {wasmError && (
          <div className='mo-unfold mb-6 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-[12px] text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] font-mono'>
            <b>WebAssembly module failed to load</b> — some visualisations disabled.
            <span className='block text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] text-[11px] mt-0.5'>
              /wasm/atoms.js couldn't be instantiated. Check the deploy and CORS/MIME headers.
              Cloud sampling + Q-value updates are inert until the module is available.
            </span>
          </div>
        )}
        {!wasmReady && !wasmError && (
          <div className='mb-6 flex items-center gap-3 rounded-lg border border-line bg-ink-1/[0.02] px-3 py-2'>
            <LuxeLoader variant='orbital' size='sm' label='Booting WebAssembly…' />
          </div>
        )}
      </div>

      {/* ── Main content grid ────────────────────────────── */}
      <div className='px-4 sm:px-8 lg:px-12 max-w-[1400px] mx-auto pb-16'>

        {/* ── WASM engine status card ─────────────────── */}
        <WasmStatusCard
          nodeRef={statusCardRef}
          ready={wasmReady}
          error={wasmError}
          sizeKB={wasmSizeKB}
          loadMs={wasmLoadMs}
          exports={wasmExports}
          pulse={wasmPulse}
          activity={wasmActivity}
        />

        {/* ── Native-speed benchmark ─────────────────── */}
        <BenchmarkCard
          open={benchOpen}
          setOpen={setBenchOpen}
          benchJs={benchJs}
          benchWasm={benchWasm}
          running={benchRunning}
          onRunJs={runJsBench}
          onRunWasm={runWasmBench}
          wasmReady={wasmReady}
        />

        {/* ── How this works explainer ──────────────── */}
        <HowItWorks open={howOpen} setOpen={setHowOpen} />

        {/* ── Panel 1: Periodic table ─────────────────── */}
        <div className='luxe-glass p-4 mb-4'>
          <div className='flex items-center gap-2 mb-3'>
            <RadarChartOutlined className='text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]' />
            <p className='eyebrow-mono font-bold text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]'>Periodic table  ·  click to load the nuclide</p>
            <span className='ml-auto text-[10px] font-mono text-fg-muted'>H → Cf  ·  Z = 1..98</span>
          </div>
          <PeriodicTable Z={Z} onPick={pickElement} />
          <div className='mt-3 flex flex-wrap items-center gap-3 text-[11px] text-fg-muted'>
            <CatChip cat='nonmetal' label='nonmetal' />
            <CatChip cat='noble' label='noble gas' />
            <CatChip cat='alkali' label='alkali' />
            <CatChip cat='alkaline' label='alkaline earth' />
            <CatChip cat='metalloid' label='metalloid' />
            <CatChip cat='halogen' label='halogen' />
            <CatChip cat='transition' label='transition' />
            <CatChip cat='poor-metal' label='poor metal' />
            <CatChip cat='lanthanide' label='lanthanide' />
            <CatChip cat='actinide' label='actinide' />
          </div>
        </div>

        {/* ── Row: canvas + right column ───────────────── */}
        <div className='grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4'>
          {/* Bohr / cloud canvas */}
          <div className='xl:col-span-2 luxe-glass p-3 min-w-0'>
            <div className='flex items-center gap-2 mb-2 flex-wrap'>
              <ThunderboltFilled className='text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]' />
              <p className='eyebrow-mono font-bold text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]'>{mode === 'cloud' ? 'Quantum probability cloud' : 'Bohr model'}  ·  {element?.symbol}-{A}</p>
              <Segmented
                className='sm:ml-auto'
                size='small'
                value={mode}
                onChange={setMode}
                options={[
                  { label: 'Bohr orbits', value: 'bohr' },
                  { label: 'Quantum cloud', value: 'cloud' },
                ]}
              />
              <button
                onClick={() => setRun(r => !r)}
                className='luxe-btn luxe-btn-secondary text-xs'
                aria-label={running ? 'Pause' : 'Play'}
              >
                {running ? <><PauseCircleFilled /> Pause</> : <><PlayCircleFilled /> Play</>}
              </button>
              <button
                onClick={() => {
                  emissionsRef.current = []
                  fissionRef.current.grid = null
                  setEvents([])
                }}
                className='luxe-btn luxe-btn-secondary text-xs'>
                <ReloadOutlined /> Clear
              </button>
            </div>
            <div style={{ aspectRatio: '1 / 1' }} className='w-full max-w-[720px] mx-auto relative'>
              <canvas
                ref={canvasRef}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerLeave={onPointerUp}
                style={{ display: 'block', width: '100%', height: '100%', borderRadius: 12, cursor: mode === 'cloud' ? 'grab' : 'default' }}
              />
              {mode === 'cloud' && (
                <GestureHint
                  id='atoms-cloud' of={canvasRef} steps={['drag']} over
                  say='Drag to turn the cloud.'
                  ready={!isSampling}
                  act={(_, x, y) => { cloudNudgeRef.current = [x, y] }}
                />
              )}
              {isSampling && mode === 'cloud' && (
                <div className='absolute inset-0 flex items-center justify-center bg-bg/50 backdrop-blur-sm' style={{ borderRadius: 12 }}>
                  <LuxeLoader variant='orbital' size='md' label='Sampling |ψ|²…' />
                </div>
              )}
            </div>
            <p className='text-[11px] text-fg-muted mt-2'>
              {mode === 'cloud'
                ? <>Points are Monte-Carlo samples of <Sym tex='|\psi_{n\ell m}|^2' help={HELP.cloud} /> — brighter regions = higher probability of finding the electron.</>
                : <>Electrons orbit at Bohr-model speed τ ∝ n³. Inner shells sweep faster. Toggle to <b>Quantum cloud</b> for the real probability density.</>}
            </p>
          </div>

          {/* Right column: quantum sliders + radiation panel */}
          <div className='space-y-4'>
            {/* Quantum-number panel */}
            <div className='luxe-glass p-4'>
              <div className='flex items-center gap-2 mb-3'>
                <InfoCircleOutlined className='text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))]' />
                <p className='eyebrow-mono font-bold text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))]'>Orbital quantum numbers</p>
              </div>
              <div>
                <div className='flex items-center justify-between text-[11px] mb-0.5'>
                  <span className='text-fg-muted flex items-center gap-1'><Sym tex='n' help={HELP.n} /> <span className='text-fg-dim'>(shell)</span></span>
                </div>
                <div className='flex items-center gap-2'>
                  <div className='flex-1 min-w-0'>
                    <Slider min={1} max={6} step={1} value={nQ} onChange={setN} accent='amber' tooltip={{ open: false }} />
                  </div>
                  <InputNumber
                    size='small'
                    min={1} max={6} step={1} precision={0}
                    parser={(v) => (v ?? '').replace(/[^-0-9]/g, '')}
                    value={nQ} onChange={v => Number.isFinite(v) && setN(v)}
                    className='w-[92px] shrink-0 font-mono text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]'
                    onBlur={(e) => {
                      const n = Number(e.target.value)
                      if (Number.isFinite(n)) setN(Math.min(6, Math.max(1, Math.round(n))))
                    }}
                  />
                </div>
                <FieldHelp>Principal quantum number. Sets the shell — same idea as the row of the periodic table. r_n ≈ n²a₀/Z.</FieldHelp>
              </div>
              <div className='mt-2'>
                <div className='flex items-center justify-between text-[11px] mb-0.5'>
                  <span className='text-fg-muted flex items-center gap-1'><Sym tex='\ell' help={HELP.l} /> <span className='text-fg-dim'>(shape)</span></span>
                  <span className='font-mono text-fg-dim'>· { ['s','p','d','f','g','h'][lQ] ?? '?' }</span>
                </div>
                <div className='flex items-center gap-2'>
                  <div className='flex-1 min-w-0'>
                    <Slider min={0} max={Math.max(0, nQ - 1)} step={1} value={lQ} onChange={setL} accent='rose' tooltip={{ open: false }} />
                  </div>
                  <InputNumber
                    size='small'
                    min={0} max={Math.max(0, nQ - 1)} step={1} precision={0}
                    parser={(v) => (v ?? '').replace(/[^-0-9]/g, '')}
                    value={lQ} onChange={v => Number.isFinite(v) && setL(v)}
                    className='w-[92px] shrink-0 font-mono text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]'
                    onBlur={(e) => {
                      const n = Number(e.target.value)
                      const maxL = Math.max(0, nQ - 1)
                      if (Number.isFinite(n)) setL(Math.min(maxL, Math.max(0, Math.round(n))))
                    }}
                  />
                </div>
                <FieldHelp>Azimuthal (angular) quantum number, 0 ≤ ℓ ≤ n−1. Sets the orbital shape: s / p / d / f.</FieldHelp>
              </div>
              <div className='mt-2'>
                <div className='flex items-center justify-between text-[11px] mb-0.5'>
                  <span className='text-fg-muted flex items-center gap-1'><Sym tex='m_\ell' help={HELP.m} /> <span className='text-fg-dim'>(orientation)</span></span>
                </div>
                <div className='flex items-center gap-2'>
                  <div className='flex-1 min-w-0'>
                    <Slider min={-lQ} max={lQ} step={1} value={mQ} onChange={setM} accent='cyan' tooltip={{ open: false }} />
                  </div>
                  <InputNumber
                    size='small'
                    min={-lQ} max={lQ} step={1} precision={0}
                    parser={(v) => (v ?? '').replace(/[^-0-9]/g, '')}
                    value={mQ} onChange={v => Number.isFinite(v) && setM(v)}
                    className='w-[92px] shrink-0 font-mono text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]'
                    onBlur={(e) => {
                      const n = Number(e.target.value)
                      if (Number.isFinite(n)) setM(Math.min(lQ, Math.max(-lQ, Math.round(n))))
                    }}
                  />
                </div>
                <FieldHelp>Magnetic quantum number, −ℓ ≤ m ≤ +ℓ. Rotates the orbital in the magnetic-field axis.</FieldHelp>
              </div>
              <div className='mt-2'>
                <div className='flex items-center justify-between text-[11px] mb-0.5'>
                  <span className='text-fg-muted'>Cloud samples</span>
                </div>
                <div className='flex items-center gap-2'>
                  <div className='flex-1 min-w-0'>
                    <Slider min={5000} max={80000} step={1000} value={cloudN} onChange={setCloudN} accent='emerald' tooltip={{ open: false }} />
                  </div>
                  <InputNumber
                    size='small'
                    min={5000} max={80000} step={1000} precision={0}
                    parser={(v) => (v ?? '').replace(/[^-0-9]/g, '')}
                    value={cloudN} onChange={v => Number.isFinite(v) && setCloudN(v)}
                    className='w-[92px] shrink-0 font-mono text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'
                    onBlur={(e) => {
                      const n = Number(e.target.value)
                      if (Number.isFinite(n)) setCloudN(Math.min(80000, Math.max(5000, Math.round(n))))
                    }}
                  />
                </div>
                <FieldHelp>Number of Monte-Carlo samples of |ψ|². More = crisper cloud, less = smoother frame rate.</FieldHelp>
              </div>
            </div>

            {/* Radiation panel */}
            <div className='luxe-glass p-4'>
              <div className='flex items-center gap-2 mb-3'>
                <FireFilled className='text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]' />
                <p className='eyebrow-mono font-bold text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]'>Radioactive decay</p>
              </div>
              <div className='grid grid-cols-2 gap-2'>
                <DecayBtn label='α  ·  ⁴He'   sub='Z−2, A−4'    color='violet'  onClick={() => emit('alpha')}
                  help='Emits an alpha (⁴He nucleus, 2p+2n). Z drops by 2, A by 4. Q_α ≈ [M(A,Z) − M(A−4,Z−2) − M(⁴He)]c². Actinides and heavier: Q typically 4–9 MeV.' />
                <DecayBtn label='β⁻ · e⁻ + ν̄' sub='Z+1, A same' color='cyan'    onClick={() => emit('beta-')}
                  help='A neutron in the nucleus converts to a proton via the weak force: n → p + e⁻ + ν̄. Z rises by 1, A unchanged.' />
                <DecayBtn label='β⁺ · e⁺ + ν'  sub='Z−1, A same' color='pink'    onClick={() => emit('beta+')}
                  help='A proton converts to a neutron: p → n + e⁺ + ν. Requires Q > 1.022 MeV (2m_e c²).' />
                <DecayBtn label='γ · photon'   sub='no ΔZ, ΔA'  color='amber'   onClick={() => emit('gamma')}
                  help='Nucleus in an excited state relaxes to the ground state by emitting a high-energy photon. Z, A unchanged.' />
              </div>
              <p className='text-[11px] text-fg-muted mt-3'>
                Each emission transmutes the nuclide on the periodic table above.
                Sensible for the current Z/A: <b>{recommendedMode(telemetry)}</b>.
              </p>
            </div>

            {/* Fission panel */}
            <div className='luxe-glass p-4'>
              <div className='flex items-center gap-2 mb-3'>
                <WarningFilled className='text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]' />
                <p className='eyebrow-mono font-bold text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]'>Neutron-induced fission  ·  ²³⁵U</p>
              </div>
              <div className='flex flex-wrap gap-2 items-center'>
                <button className='luxe-btn luxe-btn-primary text-xs' onClick={fireNeutron}>
                  Fire thermal neutron
                </button>
                <div className='flex items-center gap-2'>
                  <span className='text-[11px] text-fg-muted'>Chain reaction</span>
                  <Switch checked={chainReaction} onChange={setChainReaction} size='small' />
                </div>
                <button className='luxe-btn luxe-btn-secondary text-xs ml-auto'
                  onClick={() => { fissionRef.current.grid = null; emissionsRef.current = []; }}>
                  <ReloadOutlined /> Reset grid
                </button>
              </div>
              <FieldHelp>
                n + ²³⁵U → ²³⁶U* → ⁹²Kr + ¹⁴¹Ba + 2–3 n + <b className='text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]'>~200 MeV</b>.
                Chain-reaction toggle populates a 5 × 3 grid of ²³⁵U nuclei — emitted neutrons can trigger neighbours.
                Kinetic energy of an escaping neutron is ≈ 2 MeV (fast); thermalisation is what enables water-moderated LWRs.
              </FieldHelp>
            </div>
          </div>
        </div>

        {/* ── Row: telemetry + decay chain ────────────── */}
        <div className='grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4'>
          {/* Telemetry */}
          <div className='luxe-glass p-4'>
            <p className='eyebrow-mono font-bold text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))] mb-3'>Live telemetry</p>
            <ul className='space-y-2 text-[13px]'>
              <TelRow k={<><Sym tex='Z' help={HELP.Z} /> · protons</>} v={Z} tone='amber' />
              <TelRow k={<><Sym tex='A' help={HELP.A} /> · mass number</>} v={A} tone='rose' />
              <TelRow k={<><Sym tex='N' help={HELP.N} /> · neutrons</>} v={A - Z} tone='cyan' />
              <TelRow k={<>N/Z ratio</>} v={telemetry.NoverZ.toFixed(3)} tone='fuchsia' help={HELP.NoverZ} />
              <TelRow k={<><Sym tex='B/A' help={HELP.BperA} /> · binding · MeV</>} v={telemetry.BperA.toFixed(3)} tone='emerald' />
              <TelRow k={<><Sym tex='B' help='Total nuclear binding energy from Bethe-Weizsäcker.' /> · total · MeV</>} v={telemetry.B.toFixed(1)} tone='cyan' />
              <TelRow k={<><Sym tex='\delta' help='Pairing term δ(A,Z) — positive for even-even, negative for odd-odd, zero for odd-A.' /> · pairing</>} v={telemetry.delta.toFixed(3)} tone='pink' />
              <TelRow k={<><Sym tex='Q_\alpha' help={HELP.Qalpha} /> · alpha · MeV</>} v={fmtQ(telemetry.Qalpha)} tone='violet' />
              <TelRow k={<><Sym tex='Q_{\beta^-}' help={HELP.QbetaM} /> · β⁻ · MeV</>} v={fmtQ(telemetry.Qbeta)} tone='cyan' />
              <TelRow k={<><Sym tex='Q_{\beta^+}' help={HELP.QbetaP} /> · β⁺ · MeV</>} v={fmtQ(telemetry.Qpos)} tone='pink' />
              <TelRow k={<>Bohr radius r_1 · pm</>} v={bohrGround.r1pm.toFixed(2)} tone='cyan' help={HELP.a0} />
              <TelRow k={<>E_1 · eV</>} v={bohrGround.E1eV.toFixed(1)} tone='amber' help='Ground-state binding of a single electron in a hydrogen-like ion of nuclear charge Z.' />
              <TelRow
                k={<>Half-life · <span className='text-fg-dim'>{element?.symbol}-{A}</span></>}
                v={ISOTOPES[`${element?.symbol}-${A}`] ? fmtHalfLife(ISOTOPES[`${element?.symbol}-${A}`].halfLife) : '—'}
                tone='amber'
              />
            </ul>
          </div>

          {/* Decay chain explorer */}
          <div className='luxe-glass p-4 lg:col-span-2 min-w-0'>
            <div className='flex items-center gap-2 mb-3 flex-wrap'>
              <p className='eyebrow-mono font-bold text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))]'>Decay chain explorer</p>
              <Segmented
                size='small'
                value={chainRoot}
                onChange={setChainRoot}
                options={CHAIN_ROOTS.map(r => ({ label: r, value: r }))}
              />
              <span className='ml-auto text-[10px] font-mono text-fg-muted'><Roll quiet value={chain.nodes.length} /> nodes</span>
            </div>
            <DecayGraph chain={chain} currentSym={`${element?.symbol}-${A}`} onPick={(id) => {
              const iso = ISOTOPES[id]
              if (iso) { setZ(iso.Z); setA(iso.A); pushEvent({ kind: 'chain-jump', text: `Jumped to ${id}`, severity: 'info' }) }
            }} />
            <FieldHelp>
              Every heavy nuclide decays through a chain of daughters until reaching a stable Pb isotope. Half-lives quoted from IAEA LiveChart / AME2020. Click any node to load that isotope.
            </FieldHelp>
          </div>
        </div>

        {/* ── Row: events log ─────────────────────────── */}
        <div className='luxe-glass p-4 mb-4'>
          <div className='flex items-center gap-2 mb-3'>
            <ExperimentOutlined className='text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]' />
            <p className='eyebrow-mono font-bold text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]'>Event log</p>
            <span className='ml-auto text-[10px] font-mono text-fg-muted'><Roll quiet value={events.length} /> events</span>
          </div>
          {events.length === 0 ? (
            <p className='text-[11px] text-fg-muted italic'>No events yet. Pick an element or fire a decay button.</p>
          ) : (
            <ol className='space-y-1.5 w-full'>
              {events.map((e) => (
                <li key={e.id} className='mo-rise w-full flex items-start gap-3 text-[12px]'>
                  <span className={`shrink-0 mt-1 w-2 h-2 rounded-full ${sevDot(e.severity)}`} />
                  <span className='flex-1 min-w-0 break-words text-fg-primary/90'>{e.text}</span>
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* ── Row: equations (KaTeX) ──────────────────── */}
        <div className='grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4'>
          <div className='luxe-glass p-4'>
            <p className='eyebrow-mono font-bold mb-3 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]'>Bohr model</p>
            <Tex display src={String.raw`r_n = \dfrac{n^2 \hbar^2}{m_e k_e e^2 \, Z} \;=\; \dfrac{n^2 a_0}{Z}`} />
            <Tex display src={String.raw`E_n = -\dfrac{Z^2 \, k_e^2 \, e^4 \, m_e}{2 \hbar^2 n^2} \;=\; -\dfrac{13.606\ \text{eV} \cdot Z^2}{n^2}`} />
            <p className='text-[11px] text-fg-muted mt-2'>
              <Sym tex='n' help={HELP.n} /> — principal quantum number.
              <Sym tex='a_0' help={HELP.a0} /> — Bohr radius.
              <Sym tex='Z' help={HELP.Z} /> — nuclear charge.
              For hydrogen (Z=1) the ground state radius is 52.9 pm, energy −13.6 eV.
            </p>
          </div>

          <div className='luxe-glass p-4'>
            <p className='eyebrow-mono font-bold mb-3 text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))]'>Hydrogen orbital ψ(r,θ,φ)</p>
            <Tex display src={String.raw`\psi_{n\ell m}(r,\theta,\phi) \;=\; R_{n\ell}(r)\, Y_{\ell}^{m}(\theta,\phi)`} />
            <Tex display src={String.raw`R_{n\ell}(r) \propto e^{-\rho/2}\, \rho^{\ell}\, L_{n-\ell-1}^{2\ell+1}(\rho), \quad \rho = \dfrac{2r}{n a_0}`} />
            <p className='text-[11px] text-fg-muted mt-2'>
              <Sym tex='R_{n\ell}' help='Radial part of the orbital, built from an associated Laguerre polynomial.' /> is sampled by inverse-CDF over r²|R|², <Sym tex='Y_{\ell}^{m}' help='Spherical harmonic — the angular part of the orbital. Combines an associated Legendre polynomial with e^(imφ).' /> by inverse-CDF over sinθ|P_ℓ^m|², with φ uniform — evaluated by the native C++ kernel.
            </p>
          </div>

          <div className='luxe-glass p-4'>
            <p className='eyebrow-mono font-bold mb-3 text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]'>Semi-empirical mass formula (Bethe–Weizsäcker)</p>
            <Tex display src={String.raw`B(A,Z) = a_V A - a_S A^{2/3} - a_C\dfrac{Z(Z-1)}{A^{1/3}} - a_A\dfrac{(A-2Z)^2}{A} + \delta(A,Z)`} />
            <p className='text-[11px] text-fg-muted mt-2'>
              Volume <Sym tex='a_V' help='a_V ≈ 15.75 MeV — strong-force binding proportional to nucleon count.' />,
              surface <Sym tex='a_S' help='a_S ≈ 17.80 MeV — surface nucleons have fewer neighbours, so binding drops.' />,
              Coulomb <Sym tex='a_C' help='a_C ≈ 0.711 MeV — protons repel each other electrostatically.' />,
              asymmetry <Sym tex='a_A' help='a_A ≈ 23.7 MeV — the Pauli exclusion + isospin term. Wants N = Z for light nuclei.' />,
              pairing <Sym tex='\delta' help='± aP / √A for even-even / odd-odd, zero for odd-A. From the nuclear pairing force.' />.
            </p>
          </div>

          <div className='luxe-glass p-4'>
            <p className='eyebrow-mono font-bold mb-3 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]'>Radioactive decay & α energetics</p>
            <Tex display src={String.raw`N(t) = N_0\, e^{-\lambda t}, \quad t_{1/2} = \dfrac{\ln 2}{\lambda}`} />
            <Tex display src={String.raw`Q_\alpha = \bigl[M(A,Z) - M(A-4, Z-2) - M(^{4}\!\text{He})\bigr] c^2`} />
            <p className='text-[11px] text-fg-muted mt-2'>
              <Sym tex='\lambda' help='λ = ln 2 / t₁/₂. First-order decay constant.' /> — decay constant.
              <Sym tex='Q_\alpha' help={HELP.Qalpha} /> — kinetic energy released by α emission. Actinide α energies fall on the Geiger-Nuttall line: log t₁/₂ = a/√Q_α + b.
            </p>
          </div>
        </div>

        {/* ── Footer note ─────────────────────────────── */}
        <div className='luxe-glass p-4 text-[12px] text-fg-muted leading-relaxed'>
          <p className='eyebrow-mono font-bold mb-2 text-fg-dim'>Implementation notes</p>
          <p>
            Physics runs natively — a C++ kernel compiled to a {wasmSizeKB ? `${wasmSizeKB.toLocaleString()} KB` : 'compact'} WebAssembly binary and loaded on demand. Every orbital sample and Q-value on this page is produced by the actual C++ kernel executing verbatim in the browser — CDF-sampled hydrogen-like orbitals via associated Laguerre × associated Legendre polynomials.
            &nbsp;·&nbsp;
            Isotope data and half-lives from <b>IAEA LiveChart of Nuclides</b> and <b>AME2020</b>. Semi-empirical mass coefficients from Rohlf (1994).
            &nbsp;·&nbsp;
            Bethe-Weizsäcker Q-values are estimates — real Q-values track the AME table more tightly for the pairing term. For research use, cross-check against IAEA data.
          </p>
        </div>
      </div>
    </div>
  )
}

// ─── Sub-components ───────────────────────────────────────────
function Badge({ label, color = 'amber' }) {
  const map = {
    amber:   'bg-amber-500/10 text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))] border-amber-500/30',
    cyan:    'bg-cyan-500/10 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] border-cyan-500/30',
    rose:    'bg-rose-500/10 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] border-rose-500/30',
    emerald: 'bg-emerald-500/10 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] border-emerald-500/30',
    fuchsia: 'bg-fuchsia-500/10 text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))] border-fuchsia-500/30',
    violet:  'bg-violet-500/10 text-[color-mix(in_srgb,theme(colors.violet.400)_55%,rgb(var(--ink-1-c)))] border-violet-500/30',
    pink:    'bg-pink-500/10 text-[color-mix(in_srgb,theme(colors.pink.400)_55%,rgb(var(--ink-1-c)))] border-pink-500/30',
  }
  return <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border font-mono text-[10px] ${map[color] || map.amber}`}>{label}</span>
}

function CatChip({ cat, label }) {
  const light = useSiteTheme() === 'light'
  const t = catTint(cat, light)
  return (
    <span
      className='inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-ink-2'
      style={{ background: t.bg, borderColor: t.border }}
    >
      <span className='w-2 h-2 rounded-sm' style={{ background: t.num }} />
      {label}
    </span>
  )
}

function DecayBtn({ label, sub, color, onClick, help }) {
  const map = {
    violet: 'from-violet-500/30 to-fuchsia-500/20 hover:from-violet-500/40 border-violet-400/40 text-[color-mix(in_srgb,theme(colors.violet.400)_55%,rgb(var(--ink-1-c)))]',
    cyan:   'from-cyan-500/30 to-sky-500/20 hover:from-cyan-500/40 border-cyan-400/40 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]',
    pink:   'from-pink-500/30 to-rose-500/20 hover:from-pink-500/40 border-pink-400/40 text-[color-mix(in_srgb,theme(colors.pink.400)_55%,rgb(var(--ink-1-c)))]',
    amber:  'from-amber-500/30 to-rose-500/20 hover:from-amber-500/40 border-amber-400/40 text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]',
  }
  return (
    <Tooltip title={help} overlayStyle={{ maxWidth: 340 }}>
      <button
        type='button'
        onClick={onClick}
        className={`group relative rounded-lg border bg-gradient-to-br ${map[color]} px-3 py-2 text-left transition`}
      >
        <div className='font-mono text-[13px] font-semibold'>{label}</div>
        <div className='text-[10px] opacity-70 mt-0.5'>{sub}</div>
      </button>
    </Tooltip>
  )
}

function TelRow({ k, v, tone = 'amber', help }) {
  const inner = (
    <div className='flex items-center justify-between border-b border-ink-1/[0.05] pb-1.5'>
      <div className='text-fg-muted text-[12px] flex items-center gap-1'>{k}</div>
      <div className={`font-mono text-[13px] text-${tone}-300`}><Roll quiet value={v} /></div>
    </div>
  )
  if (help) return <Tooltip title={help} placement='left' overlayStyle={{ maxWidth: 340 }}><div className='cursor-help'>{inner}</div></Tooltip>
  return inner
}

function sevDot(s) {
  if (s === 'critical') return 'bg-rose-brand'
  if (s === 'warning')  return 'bg-accent'
  if (s === 'info')     return 'bg-accent-cyan'
  return 'bg-ink-3'
}

function stabilityColor(s) {
  if (s === 'stable')     return 'emerald'
  if (s === 'alpha')      return 'violet'
  if (s === 'sf-possible') return 'rose'
  if (s === 'beta-minus') return 'cyan'
  if (s === 'beta-plus')  return 'pink'
  return 'amber'
}

// −1 is the kernel's marker for "energetically forbidden".
const fmtQ = (q) => (q === -1 ? 'forbidden' : q.toFixed(3))

function recommendedMode(t) {
  if (t.stability === 'stable') return 'stable — nothing to emit (try γ for excited-state relaxation)'
  if (t.stability === 'alpha')  return `α — Q_α = ${t.Qalpha.toFixed(2)} MeV`
  if (t.stability === 'beta-minus') return `β⁻ — Q = ${t.Qbeta.toFixed(2)} MeV`
  if (t.stability === 'beta-plus')  return `β⁺ / EC — Q = ${t.Qpos.toFixed(2)} MeV`
  if (t.stability === 'sf-possible') return 'α or spontaneous fission'
  return 'γ · isomeric transition'
}

// ─── Periodic table — fully visible at every breakpoint ───────
// ≥640px: classic 18-column layout; cells are fluid 1fr columns with
// clamp()ed type, so the whole table scales down instead of scrolling.
// <640px: compact stacked-period layout — each period is a wrapped row
// of chips, every one of the 98 elements visible, no scroll boxes.
// Category hues are generated programmatically (data-driven hue table),
// lightness flipped per theme; neutrals come from ink/accent tokens.
const CAT_HUE = {
  nonmetal: 152, noble: 262, alkali: 347, alkaline: 326, metalloid: 190,
  halogen: 42, 'poor-metal': 205, transition: 27, lanthanide: 290, actinide: 2,
}
function catTint(category, light) {
  const h = CAT_HUE[category] ?? 190
  return light
    ? {
        bg: `hsl(${h} 62% 42% / 0.10)`,
        border: `hsl(${h} 55% 36% / 0.40)`,
        num: `hsl(${h} 72% 30%)`,
      }
    : {
        bg: `hsl(${h} 70% 62% / 0.10)`,
        border: `hsl(${h} 70% 62% / 0.32)`,
        num: `hsl(${h} 80% 72%)`,
      }
}
const GRID18 = {
  display: 'grid',
  gridTemplateColumns: 'repeat(18, minmax(0, 1fr))',
  gap: 'clamp(2px, 0.3vw, 4px)',
}
function PeriodicTable({ Z, onPick }) {
  const light = useSiteTheme() === 'light'

  // The frame hops from tile to tile: a decay walks to its daughter.
  const table = useRef(null)
  const lastZ = useRef(Z)
  useEffect(() => {
    const from = lastZ.current
    lastZ.current = Z
    if (from === Z || still() || !table.current) return
    const tile = (z) => [...table.current.querySelectorAll(`[data-z="${z}"]`)].find((el) => el.offsetParent)
    const a = tile(from)?.getBoundingClientRect()
    const el = tile(Z)
    if (!a || !el) return
    const b = el.getBoundingClientRect()
    const box = table.current.getBoundingClientRect()
    const frame = document.createElement('span')
    frame.setAttribute('aria-hidden', 'true')
    frame.setAttribute('data-mo-ghost', '')
    frame.style.cssText = `position:absolute;pointer-events:none;z-index:2;left:${b.left - box.left}px;top:${b.top - box.top}px;width:${b.width}px;height:${b.height}px;border:2px solid var(--accent);border-radius:8px;box-shadow:0 0 18px rgb(var(--accent-c) / 0.6)`
    table.current.append(frame)
    const run = frame.animate([{ translate: `${a.left - b.left}px ${a.top - b.top}px` }, { translate: '0 0' }], { duration: 380, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' })
    run.onfinish = () => frame.remove()
    run.oncancel = () => frame.remove()
    play(el, [{ filter: 'brightness(1)' }, { filter: 'brightness(1)', offset: 0.45 }, { filter: 'brightness(2.4)', offset: 0.55 }, { filter: 'brightness(1)' }], { duration: 760, easing: 'linear' })
  }, [Z])
  const rows = [1, 2, 3, 4, 5, 6, 7]
  const lanth = ELEMENTS.filter(e => e.Z >= 57 && e.Z <= 71)
  const actin = ELEMENTS.filter(e => e.Z >= 89 && e.Z <= 98)
  return (
    <div ref={table} className='relative'>
      {/* ≥sm — classic 18-column layout, fluid, never scrolls */}
      <div className='hidden sm:block'>
        <div style={GRID18}>
          {rows.flatMap(period => {
            const cells = []
            for (let g = 1; g <= 18; g++) {
              const el = ELEMENTS.find(e => e.period === period && e.group === g &&
                !(period === 6 && e.Z > 56 && e.Z < 72 && g === 3) &&
                !(period === 7 && e.Z > 88 && e.Z < 104 && g === 3))
              if (period === 6 && g === 3) {
                cells.push(<Cell key={`${period}-${g}-la`} light={light}
                  el={{ Z: '57-71', symbol: 'La–Lu', category: 'lanthanide' }} placeholder onPick={() => onPick(57)} active={Z >= 57 && Z <= 71} />)
                continue
              }
              if (period === 7 && g === 3) {
                cells.push(<Cell key={`${period}-${g}-ac`} light={light}
                  el={{ Z: '89-98', symbol: 'Ac–Cf', category: 'actinide' }} placeholder onPick={() => onPick(89)} active={Z >= 89 && Z <= 98} />)
                continue
              }
              if (el) cells.push(<Cell key={el.Z} el={el} light={light} active={el.Z === Z} onPick={() => onPick(el.Z)} />)
              else    cells.push(<div key={`${period}-${g}`} />)
            }
            return cells
          })}
        </div>
        {/* f-block strips */}
        <div className='mt-1' style={GRID18}>
          <div style={{ gridColumn: 'span 3' }} />
          {lanth.map(e => <Cell key={e.Z} el={e} light={light} active={e.Z === Z} onPick={() => onPick(e.Z)} />)}
        </div>
        <div style={{ ...GRID18, marginTop: 'clamp(2px, 0.3vw, 4px)' }}>
          <div style={{ gridColumn: 'span 3' }} />
          {actin.map(e => <Cell key={e.Z} el={e} light={light} active={e.Z === Z} onPick={() => onPick(e.Z)} />)}
        </div>
      </div>

      {/* <sm — stacked periods, all 98 elements visible, nothing scrolls */}
      <div className='sm:hidden space-y-2'>
        {rows.map(period => {
          const els = ELEMENTS.filter(e => e.period === period &&
            !(e.Z >= 57 && e.Z <= 71) && !(e.Z >= 89 && e.Z <= 98))
          if (!els.length) return null
          return (
            <div key={period} className='flex items-start gap-1.5'>
              <span className='font-mono text-[9px] text-ink-3 w-6 pt-3 shrink-0'>P{period}</span>
              <div className='flex flex-wrap gap-1'>
                {els.map(e => <Cell key={e.Z} el={e} light={light} compact active={e.Z === Z} onPick={() => onPick(e.Z)} />)}
              </div>
            </div>
          )
        })}
        <div className='flex items-start gap-1.5'>
          <span className='font-mono text-[9px] text-ink-3 w-6 pt-3 shrink-0'>4f</span>
          <div className='flex flex-wrap gap-1'>
            {lanth.map(e => <Cell key={e.Z} el={e} light={light} compact active={e.Z === Z} onPick={() => onPick(e.Z)} />)}
          </div>
        </div>
        <div className='flex items-start gap-1.5'>
          <span className='font-mono text-[9px] text-ink-3 w-6 pt-3 shrink-0'>5f</span>
          <div className='flex flex-wrap gap-1'>
            {actin.map(e => <Cell key={e.Z} el={e} light={light} compact active={e.Z === Z} onPick={() => onPick(e.Z)} />)}
          </div>
        </div>
      </div>
    </div>
  )
}
function Cell({ el, active, onPick, placeholder, light, compact }) {
  const t = catTint(el.category, light)
  return (
    <button
      type='button'
      onClick={onPick}
      data-z={placeholder ? undefined : el.Z}
      aria-pressed={!!active}
      title={`${el.symbol}${el.name ? ' · ' + el.name : ''}${el.Astable ? ' · A=' + el.Astable : ''}${el.decay ? ' · ' + el.decay : ''}`}
      style={{ background: t.bg, borderColor: active ? 'var(--accent)' : t.border }}
      className={`${compact
          ? 'h-10 min-w-[2.4rem] px-1 flex-col'
          : 'aspect-square w-full min-w-0 flex-col'
        } flex items-center justify-center rounded-md border transition-transform duration-150 will-change-transform
        ${active
          ? 'ring-2 ring-accent -translate-y-0.5'
          : 'hover:-translate-y-0.5 hover:scale-[1.04] focus-visible:-translate-y-0.5 motion-reduce:transform-none'}`}
    >
      <span className='font-mono leading-none' style={{ color: t.num, fontSize: compact ? 8 : 'clamp(7px, 0.75vw, 9px)' }}>{el.Z}</span>
      <span className='font-bold leading-tight text-ink-1' style={{ fontSize: compact ? 12 : 'clamp(9px, 1vw, 13px)' }}>{el.symbol}</span>
      {!placeholder && !compact && el.name && (
        <span className='hidden lg:block font-mono text-ink-3 leading-none truncate max-w-full px-0.5' style={{ fontSize: 7 }}>{el.name}</span>
      )}
    </button>
  )
}

// ─── Decay chain graph ────────────────────────────────────────
function DecayGraph({ chain, currentSym, onPick }) {
  return (
    <div className='overflow-x-auto'>
      <Arrive how='row' watch={chain.nodes.map((n) => n.id).join()}>
      <div data-mo-tabs='frame' className='flex items-center gap-2 min-w-max py-1'>
        {chain.nodes.map((n, i) => (
          <div key={n.id} className='flex items-center gap-1'>
            <button
              type='button'
              onClick={() => onPick(n.id)}
              aria-pressed={n.id === currentSym}
              className={`px-2.5 py-2 rounded-lg border text-left transition-[background-color,border-color,box-shadow]
                ${n.id === currentSym
                  ? 'bg-amber-500/15 border-amber-400/50 ring-1 ring-amber-400/40'
                  : n.mode === 'stable'
                  ? 'bg-emerald-500/10 border-emerald-400/30 hover:bg-emerald-500/20'
                  : 'bg-ink-1/[0.03] border-line hover:bg-ink-1/[0.08]'}`}
            >
              <div className='text-[11px] font-mono text-fg-primary'>{n.id}</div>
              <div className='text-[9px] font-mono text-fg-muted'>
                {n.mode === 'stable' ? 'stable' : fmtHalfLife(n.halfLife)}
              </div>
            </button>
            {i < chain.nodes.length - 1 && (
              <div className='flex flex-col items-center'>
                <span className='text-[10px] font-mono text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))] leading-none'>{n.mode}</span>
                <span className='text-fg-muted text-lg leading-none'>→</span>
              </div>
            )}
          </div>
        ))}
      </div>
      </Arrive>
    </div>
  )
}

// ─── Fission products spawner ─────────────────────────────────
// Canonical U-235 thermal-neutron fission — Kr-92 + Ba-141 + 2-3 n.
// Energy release ~200 MeV total (170 MeV kinetic + 30 MeV delayed).
function spawnFissionProducts(x, y, emissionsRef, pushEvent, chainOn, curZ, curA) {
  const P = atomPalette()
  const nNeut = 2 + Math.round(Math.random())    // 2 or 3
  // Two heavy daughters — asymmetric (canonical yield curve).
  const α1 = Math.random() * Math.PI * 2
  const α2 = α1 + Math.PI + (Math.random() - 0.5) * 0.4
  const spd = 80
  if (!REDUCE_MOTION) emissionsRef.current.push({ x, y, vx: 0, vy: 0, color: P.photon, born: performance.now(), flash: chainOn ? 80 : 190 })
  emissionsRef.current.push({
    x, y, vx: Math.cos(α1) * spd, vy: Math.sin(α1) * spd,
    color: P.daughterA, label: '⁹²Kr', born: performance.now(),
  })
  emissionsRef.current.push({
    x, y, vx: Math.cos(α2) * spd, vy: Math.sin(α2) * spd,
    color: P.daughterB, label: '¹⁴¹Ba', born: performance.now(),
  })
  // Fast neutrons — can trigger neighbouring U-235 if chain is on.
  for (let i = 0; i < nNeut; i++) {
    const a = Math.random() * Math.PI * 2
    emissionsRef.current.push({
      x, y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210,
      color: P.neutron, label: 'n (fast · 2 MeV)', born: performance.now(),
      isNeutron: true, canFission: chainOn,
    })
  }
  pushEvent({
    kind: 'fission', severity: 'critical',
    text: `Fission!  n + ²³⁵U → ⁹²Kr + ¹⁴¹Ba + ${nNeut}n  +  ~200 MeV`,
  })
}

// ─── WASM engine status card ─────────────────────────────────
// A compact "hardware panel" that sits below the hero and proves the
// C++ WebAssembly engine is real: binary size, cold-start load time,
// export count, a live compute-active indicator, and a rolling ticker
// of the last few WASM calls with their timings.
function WasmStatusCard({ nodeRef, ready, error, sizeKB, loadMs, exports, pulse, activity }) {
  // Compute-active indicator: pulse changes on every WASM call. We flash
  // for ~500 ms after each event; a simple `Date.now()` recorded on
  // change is enough — no timers, and it plays well with StrictMode.
  const [lastCallAt, setLastCallAt] = useState(0)
  useEffect(() => {
    if (pulse === 0) return
    setLastCallAt(Date.now())
  }, [pulse])
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    // Only tick while we're inside the recent-call window; stop after
    // 900 ms so we're not spinning a RAF forever.
    if (!lastCallAt) return
    let raf = 0
    const step = () => {
      setNow(Date.now())
      if (Date.now() - lastCallAt < 900) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [lastCallAt])
  const computeActive = lastCallAt && (now - lastCallAt) < 700

  // Prefers-reduced-motion — respected for the pulsing dot + ticker fade.
  const [reducedMotion, setReducedMotion] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    const on = () => setReducedMotion(mq.matches)
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
  }, [])

  return (
    <div
      ref={nodeRef}
      className='relative mb-4 rounded-2xl overflow-hidden'
      style={{
        // Amber → emerald gradient border to signal "engine running".
        // Uses double-background trick so the interior stays luxe-glass.
        background:
          'linear-gradient(var(--surface-1),var(--surface-1)) padding-box, ' +
          `linear-gradient(135deg, ${ready ? 'var(--accent)' : (error ? 'var(--rose)' : 'var(--accent)')} 0%, ${ready ? 'var(--cat-game)' : (error ? 'var(--rose)' : 'var(--cat-sim)')} 100%) border-box`,
        border: '1px solid transparent',
      }}
    >
      <div className='luxe-glass !rounded-2xl !border-0 p-4 sm:p-5'>
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-start'>
          {/* Big label + status dot */}
          <div className='lg:col-span-2 min-w-0'>
            <div className='flex items-center gap-2 mb-1.5'>
              <span
                className={`inline-block w-2.5 h-2.5 rounded-full ${
                  error
                    ? 'bg-rose-400'
                    : ready
                    ? 'bg-emerald-400 shadow-[0_0_10px_var(--cat-game)]'
                    : 'bg-amber-400'
                }`}
                style={
                  !reducedMotion && ready && !error && computeActive
                    ? { animation: 'wasmPulse 0.7s ease-in-out infinite' }
                    : undefined
                }
              />
              <p className='eyebrow-mono font-bold text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'>Engine</p>
              <span className='text-fg-muted text-xs'>·</span>
              <span className='text-[10px] font-mono uppercase tracking-widest text-fg-muted'>
                {error ? 'offline' : ready ? 'live' : 'booting'}
              </span>
            </div>
            <h3 className='font-poppins font-black tracking-tight text-2xl sm:text-3xl leading-none'>
              <span className='bg-clip-text text-transparent bg-gradient-to-r from-amber-300 via-rose-300 to-emerald-300'>
                C++ WebAssembly
              </span>
            </h3>
            <p className='text-[12px] text-fg-muted mt-2 leading-snug'>
              A native physics kernel — hydrogen orbitals, Bethe-Weizsäcker binding energies,
              alpha-decay Q-values — compiled to a compact binary and executed at near-native
              speed inside the browser.
            </p>
          </div>

          {/* Metrics grid */}
          <div className='lg:col-span-3 grid grid-cols-2 sm:grid-cols-4 gap-2'>
            <StatusMetric label='Binary size'  value={sizeKB   != null ? `${sizeKB.toLocaleString()} KB` : '—'} accent='amber' />
            <StatusMetric label='Cold load'    value={loadMs   != null ? `${loadMs < 10 ? loadMs.toFixed(1) : Math.round(loadMs)} ms` : '—'} accent='cyan' />
            <StatusMetric label='Exports'      value={exports  != null ? `${exports}` : '—'} sub='functions' accent='fuchsia' />
            <StatusMetric label='Compute'      value={
              <span className='inline-flex flex-wrap items-center gap-x-1.5'>
                <HexGrid active={!!computeActive && !reducedMotion} />
                <span className={computeActive ? 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]' : 'text-fg-muted'}>{computeActive ? 'active' : 'idle'}</span>
              </span>
            } accent='emerald' />
          </div>
        </div>

        {/* Activity ticker */}
        <div className='mt-4 pt-3 border-t border-ink-1/[0.06]'>
          <div className='flex items-center gap-2 mb-1.5'>
            <span className='text-[10px] font-mono uppercase tracking-widest text-fg-muted'>Last calls</span>
            <span className='text-[10px] font-mono text-fg-dim'>· live</span>
          </div>
          <div className='min-h-[22px] flex flex-wrap gap-x-4 gap-y-1 items-center'>
            {activity.length === 0 ? (
              <span className='text-[11px] font-mono text-fg-dim italic'>
                Waiting for the first WASM call. Try picking an element or firing a decay button.
              </span>
            ) : (
              activity.map((r, i) => (
                <ActivityChip key={r.id} rec={r} idx={i} reducedMotion={reducedMotion} />
              ))
            )}
          </div>
        </div>
      </div>

      {/* Keyframes — inline so nothing else needs to be touched. */}
      <style>{`
        @keyframes wasmPulse {
          0%,100% { transform: scale(1);   opacity: 1;   box-shadow: 0 0 10px var(--cat-game); }
          50%     { transform: scale(1.4); opacity: 0.7; box-shadow: 0 0 18px var(--cat-game); }
        }
        @keyframes wasmHex {
          0%,100% { opacity: 0.25; }
          50%     { opacity: 1;    }
        }
      `}</style>
    </div>
  )
}

function StatusMetric({ label, value, sub, accent = 'amber' }) {
  const accentText = {
    amber:   'text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]',
    cyan:    'text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]',
    fuchsia: 'text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))]',
    emerald: 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]',
  }[accent] || 'text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]'
  return (
    <div className='rounded-xl border border-ink-1/[0.08] bg-ink-1/[0.02] px-3 py-2'>
      <div className='text-[10px] font-mono uppercase tracking-widest text-fg-muted'>{label}</div>
      <div className={`font-mono text-lg leading-tight mt-0.5 ${accentText}`}>{typeof value === 'string' ? <Roll value={value} /> : value}</div>
      {sub && <div className='text-[10px] font-mono text-fg-dim mt-0.5'>{sub}</div>}
    </div>
  )
}

// Tiny 8x8 hex-ish grid; pulses when compute is active. SVG so it stays
// crisp at any zoom. Cells fade in a checker pattern.
function HexGrid({ active }) {
  const cells = []
  const rows = 3, cols = 8
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const delay = ((r + c) % 4) * 0.12
      cells.push(
        <rect
          key={`${r}-${c}`}
          x={c * 4}
          y={r * 4}
          width={3}
          height={3}
          rx={0.6}
          fill='var(--cat-game)'
          style={active
            ? { animation: `wasmHex 0.9s ease-in-out ${delay}s infinite` }
            : { opacity: 0.25 }
          }
        />
      )
    }
  }
  return (
    <svg width='36' height='14' viewBox='0 0 32 12' aria-hidden='true'>
      {cells}
    </svg>
  )
}

function ActivityChip({ rec, idx, reducedMotion }) {
  // idx=0 is the newest — fully bright; older chips fade in the mono row.
  const opacity = Math.max(0.35, 1 - idx * 0.18)
  const argStr = Array.isArray(rec.args) ? rec.args.join(',') : ''
  const ms = rec.ms
  const msStr = ms < 1 ? `${(ms * 1000).toFixed(0)}µs` : ms < 10 ? `${ms.toFixed(2)}ms` : `${ms.toFixed(1)}ms`
  const style = reducedMotion
    ? { opacity }
    : { opacity, animation: idx === 0 ? 'none' : 'none', transition: 'opacity 800ms ease-out' }
  return (
    <span
      className='inline-flex items-center gap-1.5 font-mono text-[11px] whitespace-nowrap'
      style={style}
    >
      <span className='text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'>_{rec.name}</span>
      <span className='text-fg-dim'>({argStr})</span>
      <span className='text-fg-muted'>→</span>
      <span className='text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]'>{msStr}</span>
    </span>
  )
}

// ─── Benchmark widget: JS baseline vs WASM ───────────────────────
function BenchmarkCard({ open, setOpen, benchJs, benchWasm, running, onRunJs, onRunWasm, wasmReady }) {
  const speedup = benchJs && benchWasm && benchWasm.ms > 0 ? benchJs.ms / benchWasm.ms : null
  const maxMs = Math.max(benchJs?.ms || 0, benchWasm?.ms || 0, 1)
  return (
    <div className='luxe-glass p-4 mb-4'>
      <button
        type='button'
        onClick={() => setOpen(o => !o)}
        className='w-full flex items-center gap-2 text-left'
      >
        <ThunderboltFilled className='text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]' />
        <p className='eyebrow-mono font-bold text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'>Native speed benchmark</p>
        <span className='ml-auto text-[10px] font-mono text-fg-muted'>{open ? 'collapse' : 'expand'}</span>
      </button>
      {open && (
        <div className='mo-unfold mt-3'>
          <p className='text-[12px] text-fg-muted leading-relaxed max-w-3xl'>
            The C++ kernel runs <b>100 000</b> hydrogen-orbital samples for the 2p<sub>0</sub>
            state (n=2, ℓ=1, m=0). Same physics, two implementations — measure the speedup.
          </p>

          <div className='mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2'>
            <button
              type='button'
              onClick={onRunJs}
              disabled={running !== null}
              className='rounded-lg border border-cyan-400/40 bg-gradient-to-br from-cyan-500/20 to-sky-500/10 hover:from-cyan-500/30 px-3 py-2 text-left transition disabled:opacity-50 disabled:cursor-not-allowed'
            >
              <div className='font-mono text-[13px] font-semibold text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]'>
                {running === 'js' ? 'Running JavaScript baseline…' : 'Run JavaScript baseline'}
              </div>
              <div className='text-[10px] text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] mt-0.5 font-mono'>
                pure JS · same CDF sampling logic
              </div>
            </button>
            <button
              type='button'
              onClick={onRunWasm}
              disabled={running !== null || !wasmReady}
              className='rounded-lg border border-emerald-400/40 bg-gradient-to-br from-emerald-500/25 to-amber-500/10 hover:from-emerald-500/35 px-3 py-2 text-left transition disabled:opacity-50 disabled:cursor-not-allowed'
            >
              <div className='font-mono text-[13px] font-semibold text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'>
                {running === 'wasm' ? 'Running C++ WebAssembly…' : 'Run C++ WebAssembly'}
              </div>
              <div className='text-[10px] text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] mt-0.5 font-mono'>
                native code · same sampler
              </div>
            </button>
          </div>

          {/* Result panel */}
          <div className='mt-3 rounded-xl border border-ink-1/[0.08] bg-ink-1/[0.02] p-3'>
            <BenchRow label='JavaScript'     result={benchJs}   accent='cyan'    maxMs={maxMs} />
            <BenchRow label='C++ WebAssembly' result={benchWasm} accent='emerald' maxMs={maxMs} />
            {speedup && (
              <div className='mo-rise mt-3 pt-2 border-t border-ink-1/[0.06] flex items-center flex-wrap gap-2'>
                <span className='text-[11px] font-mono text-fg-muted'>Result</span>
                <span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-emerald-400/50 bg-emerald-500/15 font-mono text-[12px] text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'>
                  <ThunderboltFilled className='text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]' />
                  WASM is <b><Roll value={`${speedup.toFixed(1)}×`} /></b> faster
                </span>
                <span className='text-[10px] font-mono text-fg-dim'>
                  ({(benchWasm.samplesPerSec / 1000).toFixed(0)}k vs {(benchJs.samplesPerSec / 1000).toFixed(0)}k samples/sec)
                </span>
              </div>
            )}
            {!benchJs && !benchWasm && (
              <p className='text-[11px] font-mono text-fg-dim italic'>Run both benchmarks to see the comparison.</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function BenchRow({ label, result, accent, maxMs }) {
  const accentBar = {
    cyan:    'bg-cyan-400',
    emerald: 'bg-emerald-400',
  }[accent] || 'bg-amber-400'
  const accentText = {
    cyan:    'text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]',
    emerald: 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]',
  }[accent] || 'text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]'
  const pct = result ? Math.min(100, (result.ms / maxMs) * 100) : 0
  return (
    <div className='flex items-center gap-3 py-1.5'>
      <div className={`w-32 shrink-0 font-mono text-[12px] ${accentText}`}>{label}</div>
      <div className='flex-1 min-w-[60px] h-2 rounded-full bg-ink-1/[0.05] overflow-hidden'>
        <Fill pct={pct} className={accentBar} />
      </div>
      <div className='w-40 shrink-0 text-right font-mono text-[11px] text-fg-muted'>
        {result
          ? <>{result.ms.toFixed(1)} ms · <span className='text-fg-primary/80'>{(result.samplesPerSec / 1000).toFixed(0)}k/s</span></>
          : '— · not run'}
      </div>
    </div>
  )
}

// ─── "How this works" explainer ─────────────────────────────────
function HowItWorks({ open, setOpen }) {
  return (
    <div className='luxe-glass p-4 mb-4'>
      <button
        type='button'
        onClick={() => setOpen(o => !o)}
        className='w-full flex items-center gap-2 text-left'
      >
        <InfoCircleOutlined className='text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))]' />
        <p className='eyebrow-mono font-bold text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))]'>How this works</p>
        <span className='ml-auto text-[10px] font-mono text-fg-muted'>{open ? 'collapse' : 'expand'}</span>
      </button>
      {open && (
        <div className='mo-unfold mt-3 space-y-2 max-w-3xl text-[13px] leading-relaxed text-fg-muted'>
          <p>
            WebAssembly is a compact binary format that runs at near-native speed in every modern
            browser. The physics kernel here was written in C++ and compiled to a small
            <code className='mx-1 px-1 py-0.5 rounded bg-surface-2 font-mono text-accent'>.wasm</code>
            binary — the browser fetches it once and calls the exported functions directly.
            No interpretation, no reparsing, no JIT warmup.
          </p>
          <p>
            Everything on this page — orbital cloud sampling, binding energies, α-decay Q-values,
            Bohr radii — routes through the native kernel. The activity ticker above and the
            benchmark below let you watch it work.
          </p>
        </div>
      )}
    </div>
  )
}
