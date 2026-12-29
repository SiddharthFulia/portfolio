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
import { Button, Slider } from '../components/ui'
import GestureHint from '../components/ui/GestureHint'
import { CaretRightFilled, PauseOutlined, ReloadOutlined, ThunderboltFilled } from '@ant-design/icons'
import '../styles/bench.css'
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
  BY_Z,
  ISOTOPES, CHAIN_ROOTS, buildChain, fmtHalfLife,
} from '../lib/atomsData'
import { LuxeLoader } from '../components/loaders'
import { useSiteTheme, currentTheme, cssVar, cssRgb } from '../components/redesign/theme'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import { Fill, Roll } from '../components/redesign/motion'
import Reveal from '../components/redesign/motion/Reveal'
import ElementTable from '../components/atoms/ElementTable'
import { BindingCurve, DecayMap } from '../components/atoms/charts'
import { packNucleus, paintNucleus, paintShells, paintCloud, paintBall, signsOf } from '../lib/atomPaint'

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
        className={`katex-host inline-block cursor-help border-b border-dashed border-line-strong hover:border-accent/60 ${className}`}
        dangerouslySetInnerHTML={{ __html: renderTex(tex) }}
      />
    </Tooltip>
  )
}
function FieldHelp({ children }) {
  return <p className='text-[13px] text-ink-2 mt-1 leading-snug'>{children}</p>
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
  const paper    = currentTheme() === 'light'
  const electron = paper ? '#0e7490' : cssVar('--cat-eng') || '#22d3ee'
  const photon   = cssVar('--accent')   || 'rgb(246 178 60)'
  const alpha    = cssVar('--cat-sim')  || '#a78bfa'
  const positron = cssVar('--cat-tool') || '#f472b6'
  const daughterB = cssVar('--cat-sim') || '#a78bfa'
  return {
    proton,
    neutron: paper ? '#8b8996' : '#9a9aa8',
    electron,
    photon,
    photonCh: rgbChannels(photon, '246,178,60'),
    alpha,
    positron,
    daughterA: positron,   // ⁹²Kr
    daughterB,             // ¹⁴¹Ba
    orbit: cssRgb('--ink-2-c', 0.4),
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

// What stands in for uranium in the grid: a nucleus of 60, a quarter of the work.
const SMALL_URANIUM = packNucleus(24, 60)
const KRYPTON = packNucleus(36, 92)
const BARIUM = packNucleus(56, 141)

// ─── The page ─────────────────────────────────────────────────
export default function Atoms() {
  useEffect(() => { document.title = 'Atom · Nuclear Playground · Sid' }, [])

  // ── Theme — rebuild the canvas palette on every flip. The rAF loop
  //    reads atomPalette() each frame, so the repaint is instant.
  const siteTheme = useSiteTheme()
  useEffect(() => { PALETTE = buildAtomPalette() }, [siteTheme])

  // ── Nuclide state ──────────────────────────────────────────
  // Opens on uranium: every decay, the whole chain and the fission work on it.
  const [Z, setZ]         = useState(92)
  const [A, setA]         = useState(238)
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
  const cloudRef   = useRef(null)     // { points: Float32Array of xyz (units of a₀), signs }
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

  // The line under the atom scrolls to the engine section.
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
      sampleOrbitalJs(2, 1, 0, N)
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
    nucleusRef.current = packNucleus(Z, A)
  }, [Z, A])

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
        // R·P decides which side of zero the wave is on; φ only turns it.
        cloudRef.current = { points: samples, signs: signsOf(samples, (r, cosθ) => radialR(nQ, lQ, r) * assocLegendre(lQ, mQ, cosθ)) }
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
    setChainReaction(false)
    fissionRef.current.grid = null
    pushEvent({ kind: 'select', text: `Loaded ${BY_Z.get(z)?.symbol}-${A0} (Z=${z}, A=${A0})`, severity: 'info' })
    // The atom sits above the table: bring it back into view on a phone.
    if (window.innerWidth < 1024) {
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

    setChainReaction(false)
    fissionRef.current.grid = null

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
      color, label: energyMeV > 0 ? `${label}, ${energyMeV.toFixed(2)} MeV` : label,
      born: performance.now(), wavy, body: kind === 'alpha' ? packNucleus(2, 4) : null,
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
  const layGrid = useCallback(() => {
    const c = canvasRef.current
    if (!c) return
    const W = c.clientWidth, H = c.clientHeight, cols = 5, rows = 3
    fissionRef.current.grid = Array.from({ length: cols * rows }, (_, i) => ({
      x: ((i % cols) + 0.5) * W / cols,
      y: (Math.floor(i / cols) + 0.5) * H / rows,
      spent: false, glow: 0, born: performance.now() + i * 18,
    }))
  }, [])

  const toggleChain = useCallback((on) => {
    setChainReaction(on)
    emissionsRef.current = []
    fissionRef.current.grid = null
    if (on) { setMode('bohr'); setZ(92); setA(235); layGrid() }
  }, [layGrid])

  const fireNeutron = useCallback(() => {
    if (Z !== 92 || A !== 235) {
      // switch to U-235 automatically
      setZ(92); setA(235)
    }
    const c = canvasRef.current
    if (!c) return
    const H = c.clientHeight
    setMode('bohr')
    // A grid that is used up starts over.
    if (chainReaction && (!fissionRef.current.grid || fissionRef.current.grid.every((cell) => cell.spent))) layGrid()

    // Approaching neutron
    emissionsRef.current.push({
      x: -20, y: H / 2, vx: 260, vy: 0,
      color: atomPalette().neutron, label: 'slow neutron', born: performance.now(),
      isNeutron: true, canFission: true,
    })
    pushEvent({ kind: 'fission-neutron', severity: 'info', text: 'Thermal neutron incoming → target ²³⁵U' })
  }, [Z, A, chainReaction, layGrid, pushEvent])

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
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
        canvas.style.width = w + 'px'; canvas.style.height = h + 'px'
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      const P = atomPalette()
      const cx = w / 2, cy = h / 2, side = Math.min(w, h)

      // Reduced-motion users get a still atom.
      if (running && !REDUCE_MOTION) angleRef.current += dt * 0.35
      const spin = angleRef.current
      const grown = (after = 0, over = 420) => (REDUCE_MOTION ? 1 : 1 - (1 - Math.min(1, Math.max(0, (performance.now() - openedRef.current - after) / over))) ** 3)
      const grid = chainReaction && fissionRef.current.grid

      if (grid) {
        // Fifteen uranium nuclei waiting for a neutron.
        for (const cell of grid) {
          const r = side * 0.062
          if (cell.glow > 0.02) {
            ctx.fillStyle = withAlpha(P.photon, (cell.glow * 0.4).toFixed(3))
            ctx.beginPath(); ctx.arc(cell.x, cell.y, r * (1.9 - cell.glow * 0.6), 0, Math.PI * 2); ctx.fill()
            cell.glow *= 0.94
          }
          if (cell.spent) {
            ctx.strokeStyle = P.inkMuted
            ctx.lineWidth = 1
            ctx.beginPath(); ctx.arc(cell.x, cell.y, r * 0.8, 0, Math.PI * 2); ctx.stroke()
          } else {
            const open = REDUCE_MOTION ? 1 : Math.min(1, Math.max(0, (performance.now() - cell.born) / 260))
            if (open) paintNucleus(ctx, SMALL_URANIUM, { cx: cell.x, cy: cell.y, size: side * 0.016, angle: spin * 0.6 + cell.x, open, proton: P.proton, neutron: P.neutron })
          }
        }
      } else if (mode === 'cloud') {
        const cloud = cloudRef.current
        if (cloud) {
          const reach = 2 * nQ * nQ + 4 * nQ                    // a₀ that hold the whole orbital
          paintCloud(ctx, cloud.points, cloud.signs, {
            cx, cy, reach,
            // A new orbital condenses out of the nucleus.
            scale: ((side * (0.36 + 0.02 * nQ)) / reach) * (0.3 + 0.7 * grown(0, 480)),
            rx: cloudRotRef.current.x + cloudNudgeRef.current[1] * 0.5,
            ry: cloudRotRef.current.y + spin * 0.4 + cloudNudgeRef.current[0] * 0.8,
            colors: [P.electron, P.photon],
          })
        }
        paintNucleus(ctx, nucleusRef.current, { cx, cy, size: side * 0.003, angle: spin * 0.25, proton: P.proton, neutron: P.neutron })
      } else {
        const shells = element?.shells || [1]
        const size = side * 0.0165
        const shape = {
          cx, cy, spin,
          inner: size * Math.cbrt(A) + side * 0.03,
          outer: side * (0.24 + 0.235 * Math.min(1, (shells.length - 1) / 5)),
          // A newly loaded atom opens shell by shell from the nucleus.
          opens: (i) => grown(i * 45),
          electron: P.electron, line: P.orbit,
        }
        const heart = ctx.createRadialGradient(cx, cy, 0, cx, cy, side * 0.3)
        heart.addColorStop(0, withAlpha(P.proton, 0.16))
        heart.addColorStop(1, withAlpha(P.proton, 0))
        ctx.fillStyle = heart
        ctx.fillRect(0, 0, w, h)
        paintShells(ctx, shells, { ...shape, front: false })
        paintNucleus(ctx, nucleusRef.current, { cx, cy, size, angle: spin * 0.5, open: grown(), proton: P.proton, neutron: P.neutron })
        paintShells(ctx, shells, { ...shape, front: true })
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
              if (dx*dx + dy*dy < (side * 0.055) ** 2) {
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
              p.vx = 0; p.vy = 0; p.color = null
              openedRef.current = performance.now() + 900       // the next atom grows back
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
        } else if (p.color) {
          // Whatever flies off drags a fading streak behind it.
          const streak = ctx.createLinearGradient(p.x, p.y, p.x - p.vx * 0.32, p.y - p.vy * 0.32)
          streak.addColorStop(0, withAlpha(p.color, 0.7)); streak.addColorStop(1, withAlpha(p.color, 0))
          ctx.strokeStyle = streak
          ctx.lineWidth = p.body ? 5 : 3
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.32, p.y - p.vy * 0.32); ctx.stroke()
          if (p.body) paintNucleus(ctx, p.body, { cx: p.x, cy: p.y, size: side * (grid ? 0.0075 : 0.0165), angle: age * 3, proton: P.proton, neutron: P.neutron })
          else if (p.isNeutron) paintBall(ctx, p.x, p.y, side * 0.013, P.neutron)
          else { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill() }
        }
        if (p.label && p.color && !grid && age > 0.35 && age < 1.8) {
          ctx.font = '13px ui-sans-serif, system-ui'
          ctx.fillStyle = P.ink(0.9)
          ctx.fillText(p.label, p.x + 14, p.y - 12)
        }
      }
      emissionsRef.current = remaining

      rafRef.current = requestAnimationFrame(step)
    }
    // Nothing runs while the atom is out of sight.
    const watch = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(rafRef.current)
      lastTsRef.current = 0
      fpsAccRef.current = { frames: 0, t0: 0 }
      if (entry.isIntersecting) rafRef.current = requestAnimationFrame(step)
    })
    watch.observe(canvas)
    return () => { watch.disconnect(); cancelAnimationFrame(rafRef.current) }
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

  const loadIsotope = (name) => {
    const iso = ISOTOPES[name]
    if (iso) { setZ(iso.Z); setA(iso.A); pushEvent({ kind: 'chain-jump', text: `Jumped to ${name}`, severity: 'info' }) }
  }

  // ─── Render ───────────────────────────────────────────────
  const id = `${element?.symbol}-${A}`
  const known = ISOTOPES[id]
  // Measured decay where the nuclide is in the table, the model's guess elsewhere.
  const likely = known
    ? { 'α': 'alpha', 'β⁻': 'beta-', stable: null }[known.mode]
    : { alpha: 'alpha', 'sf-possible': 'alpha', 'beta-minus': 'beta-', 'beta-plus': 'beta+' }[telemetry.stability]
  const latest = events[0]

  return (
    <div className='bench min-h-screen bg-bg text-ink-1'>
      <section className='mx-auto grid max-w-container grid-cols-1 gap-x-10 gap-y-6 px-4 pb-14 page-top sm:px-6 lg:grid-cols-12 lg:grid-rows-[auto_1fr]'>
        <div className='lg:col-span-5 lg:pt-4'>
          <SplitHeading as='h1' className='text-4xl font-semibold leading-[1.02] tracking-tight sm:text-5xl' text='The *nuclear* playground' />
          <p className='mt-4 max-w-md text-body leading-relaxed text-ink-2'>
            Pick an element, watch its electrons, then make it decay or split it with a neutron.
          </p>
        </div>

        {/* ── The atom ── */}
        <div className='min-w-0 lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1'>
          <div className='relative mx-auto aspect-square w-full max-w-[620px] lg:max-w-none lg:aspect-auto lg:h-[min(620px,calc(100svh-210px))] lg:min-h-[440px]'>
            <canvas
              ref={canvasRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerLeave={onPointerUp}
              aria-label={`${element?.name}, ${mode === 'cloud' ? 'electron cloud' : 'electron shells'}`}
              role='img'
              className={`block h-full w-full ${mode === 'cloud' ? 'cursor-grab touch-pan-y active:cursor-grabbing' : ''}`}
            />
            {mode === 'cloud' && (
              <GestureHint
                id='atoms-cloud' of={canvasRef} steps={['drag']} over
                say='Drag to turn the cloud.'
                ready={!isSampling}
                act={(_, x, y) => { cloudNudgeRef.current = [x, y] }}
              />
            )}
            {isSampling && mode === 'cloud' && !cloudRef.current && (
              <div className='absolute inset-0 flex items-center justify-center'>
                <LuxeLoader variant='orbital' size='md' label='Sampling the cloud…' />
              </div>
            )}
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            <Segmented
              value={mode}
              onChange={(next) => { setMode(next); setChainReaction(false); fissionRef.current.grid = null }}
              options={[{ label: 'Electron shells', value: 'bohr' }, { label: 'Quantum cloud', value: 'cloud' }]}
            />
            <Button className='!min-h-[44px] !w-11 !px-0' onClick={() => setRun((r) => !r)} aria-label={running ? 'Pause' : 'Play'} icon={running ? <PauseOutlined /> : <CaretRightFilled />} />
            <Button
              variant='subtle' className='!min-h-[44px] max-sm:!px-2'
              onClick={() => { emissionsRef.current = []; setChainReaction(false); fissionRef.current.grid = null; setEvents([]) }}
            >
              Clear
            </Button>
            <button type='button' onClick={scrollToStatus} className='min-h-[44px] text-sm tabular-nums sm:ml-auto text-ink-2 transition-colors hover:text-ink-1'>
              {wasmError ? 'Physics engine failed to load' : wasmReady ? <>{fps ? `${fps} fps, ` : ''}{particleCount.toLocaleString()} particles</> : 'Starting the physics engine…'}
            </button>
          </div>
          <p className='mt-1 min-h-[24px] text-sm text-ink-2' aria-live='polite'>
            {latest ? <span key={latest.id} className='mo-rise inline-block'>{latest.text}</span>
              : mode === 'cloud' ? 'Dense where the electron is likely to be. The two colours are the two signs of the wave.' : ''}
          </p>
        </div>

        {/* ── What it is, and what to do with it ── */}
        <div className='lg:col-span-5 lg:row-start-2'>
          <Nuclide element={element} A={A} halfLife={known ? fmtHalfLife(known.halfLife) : null} telemetry={telemetry} />
          {mode === 'cloud' ? (
            <div className='mt-7 space-y-5'>
              <Quantum tex='n' help={HELP.n} name='Shell' min={1} max={6} value={nQ} set={setN} accent='amber' />
              <Quantum tex='\ell' help={HELP.l} name={`Shape, ${['s', 'p', 'd', 'f', 'g', 'h'][lQ] ?? ''}`} min={0} max={Math.max(0, nQ - 1)} value={lQ} set={setL} accent='rose' />
              <Quantum tex='m_\ell' help={HELP.m} name='Orientation' min={-lQ} max={lQ} value={mQ} set={setM} accent='cyan' />
              <Quantum name='Points in the cloud' min={5000} max={80000} step={1000} value={cloudN} set={setCloudN} accent='emerald' />
            </div>
          ) : (
            <>
              <p className='mt-7 text-sm font-semibold text-ink-1'>Make it decay</p>
              <div className='mt-3 grid grid-cols-4 gap-2'>
                <DecayKey glyph='α' name='Alpha' change='−2 p, −2 n' likely={likely === 'alpha'} onClick={() => emit('alpha')}
                  help='Emits an alpha (⁴He nucleus, 2p+2n). Z drops by 2, A by 4. Q_α ≈ [M(A,Z) − M(A−4,Z−2) − M(⁴He)]c². Actinides and heavier: Q typically 4–9 MeV.' />
                <DecayKey glyph='β⁻' name='Beta minus' change='n → p' likely={likely === 'beta-'} onClick={() => emit('beta-')}
                  help='A neutron in the nucleus converts to a proton via the weak force: n → p + e⁻ + ν̄. Z rises by 1, A unchanged.' />
                <DecayKey glyph='β⁺' name='Beta plus' change='p → n' likely={likely === 'beta+'} onClick={() => emit('beta+')}
                  help='A proton converts to a neutron: p → n + e⁺ + ν. Requires Q > 1.022 MeV (2m_e c²).' />
                <DecayKey glyph='γ' name='Gamma' change='light only' onClick={() => emit('gamma')}
                  help='Nucleus in an excited state relaxes to the ground state by emitting a high-energy photon. Z, A unchanged.' />
              </div>
              <div className='mt-6 flex flex-wrap items-center gap-x-5 gap-y-3'>
                <Button variant='primary' size='large' className='!min-h-[52px] !px-7 !font-semibold' icon={<ThunderboltFilled />} onClick={fireNeutron}>Fire a neutron</Button>
                <label className='flex min-h-[44px] cursor-pointer items-center gap-3 text-sm text-ink-1'>
                  <Switch checked={chainReaction} onChange={toggleChain} />
                  Chain reaction
                </label>
                {chainReaction && <Button variant='subtle' className='!min-h-[44px]' icon={<ReloadOutlined />} onClick={() => { emissionsRef.current = []; layGrid() }}>Reset grid</Button>}
              </div>
              <p className='mt-3 max-w-md text-sm leading-relaxed text-ink-2'>
                <Tooltip title={HELP.fission} styles={{ root: { maxWidth: 360 } }}><span className='cursor-help border-b border-dashed border-line-strong'>Splitting uranium-235</span></Tooltip> frees
                about 200 MeV and two or three neutrons, enough to set off its neighbours.
              </p>
            </>
          )}
          {wasmError && (
            <p role='alert' className='mo-unfold mt-5 rounded-xl border border-rose-brand/40 bg-rose-brand/10 px-4 py-3 text-sm text-ink-1'>
              The physics engine did not load, so the cloud and the energy values are missing. Reload the page to try again.
            </p>
          )}
        </div>
      </section>

      {/* ── Periodic table ── */}
      <section className='mx-auto max-w-container px-4 pb-24 sm:px-6' aria-label='Periodic table'>
        <Reveal><ElementTable Z={Z} onPick={pickElement} /></Reveal>
      </section>

      {/* ── Numbers ── */}
      <section className='mx-auto grid max-w-container grid-cols-1 gap-12 px-4 pb-24 sm:px-6 lg:grid-cols-12'>
        <div className='lg:col-span-7'>
          <Head title='Why splitting it *pays*'>
            Energy that holds each nucleon in place, in MeV. Uranium sits lower than the two halves it breaks into, and the difference is what comes out.
          </Head>
          <BindingCurve A={A} perNucleon={telemetry.BperA} symbol={id} onPick={pickElement} />
          <p className='text-right text-sm text-ink-2'>Protons and neutrons in the nucleus</p>
        </div>
        <div className='lg:col-span-5'>
          <h3 className='mb-3 text-h3 font-semibold text-ink-1'>{element?.name}-{A} in numbers</h3>
          <dl>
            <TelRow k='Neutrons per proton' v={telemetry.NoverZ.toFixed(3)} help={HELP.NoverZ} />
            <TelRow k={<>Binding per nucleon <Sym tex='B/A' help={HELP.BperA} /></>} v={telemetry.BperA.toFixed(3)} unit='MeV' />
            <TelRow k={<>Binding in total <Sym tex='B' help='Total nuclear binding energy from Bethe-Weizsäcker.' /></>} v={telemetry.B.toFixed(1)} unit='MeV' />
            <TelRow k={<>Pairing <Sym tex='\delta' help='Pairing term δ(A,Z): positive for even-even, negative for odd-odd, zero for odd-A.' /></>} v={telemetry.delta.toFixed(3)} unit='MeV' />
            <TelRow k={<>Freed by α <Sym tex='Q_\alpha' help={HELP.Qalpha} /></>} {...qValue(telemetry.Qalpha)} />
            <TelRow k={<>Freed by β⁻ <Sym tex='Q_{\beta^-}' help={HELP.QbetaM} /></>} {...qValue(telemetry.Qbeta)} />
            <TelRow k={<>Freed by β⁺ <Sym tex='Q_{\beta^+}' help={HELP.QbetaP} /></>} {...qValue(telemetry.Qpos)} />
            <TelRow k='Innermost orbit' v={bohrGround.r1pm.toFixed(2)} unit='pm' help={HELP.a0} />
            <TelRow k='Innermost energy' v={bohrGround.E1eV.toFixed(1)} unit='eV' help='Ground-state binding of a single electron in a hydrogen-like ion of nuclear charge Z.' />
          </dl>
        </div>
      </section>

      {/* ── Decay chain ── */}
      <section className='mx-auto max-w-container px-4 pb-24 sm:px-6'>
        <div className='flex flex-wrap items-end justify-between gap-4'>
          <Head title='The way down to *lead*'>
            Every heavy nucleus walks down until it reaches a lead that stays. Press a stop to load it, or press the lit decay key above and watch it step.
          </Head>
          <Segmented className='mb-6' value={chainRoot} onChange={setChainRoot} options={CHAIN_ROOTS.map((r) => ({ label: r, value: r }))} />
        </div>
        <div className='hidden lg:block'><DecayMap chain={chain} current={id} onPick={loadIsotope} /></div>
        <ol className='lg:hidden'>
          {chain.nodes.map((n, i) => (
            <li key={n.id} className='flex items-center gap-3'>
              <button
                type='button' onClick={() => loadIsotope(n.id)} aria-pressed={n.id === id}
                className={`flex min-h-[44px] flex-1 items-center justify-between gap-4 rounded-lg px-4 text-left transition-colors ${n.id === id ? 'bg-accent text-accent-ink' : 'text-ink-1 hover:bg-surface-2'}`}
              >
                <span className='font-semibold'>{n.id}</span>
                <span className={`text-sm tabular-nums ${n.id === id ? '' : 'text-ink-2'}`}>{n.mode === 'stable' ? 'stable' : fmtHalfLife(n.halfLife)}</span>
              </button>
              <span className='w-7 text-center text-sm font-semibold text-ink-2'>{i < chain.nodes.length - 1 ? n.mode : ''}</span>
            </li>
          ))}
        </ol>
        <p className='mt-6 flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-ink-2'>
          <span className='hidden items-center gap-2 lg:inline-flex'><i className='h-0.5 w-6 bg-accent' /> α, two protons and two neutrons leave</span>
          <span className='hidden items-center gap-2 lg:inline-flex'><i className='w-6 border-t-2 border-dashed border-[var(--cat-eng)]' /> β⁻, a neutron becomes a proton</span>
          <span>Half-lives from IAEA LiveChart and AME2020</span>
        </p>
        {events.length > 1 && (
          <div className='mo-unfold mt-10 max-w-3xl'>
            <h3 className='mb-3 text-h3 font-semibold text-ink-1'>What happened so far</h3>
            <ol className='max-h-72 overflow-y-auto' data-lenis-prevent>
              {events.map((e) => (
                <li key={e.id} className='mo-rise flex items-baseline gap-3 border-b border-line py-2.5 text-sm'>
                  <span className={`h-2 w-2 shrink-0 rounded-full ${sevDot(e.severity)}`} />
                  <span className='min-w-0 flex-1 break-words text-ink-1'>{e.text}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>

      {/* ── Equations ── */}
      <section className='border-t border-line bg-surface-1/40'>
        <div className='mx-auto max-w-container px-4 py-20 sm:px-6'>
          <Head title='The *maths* underneath' />
          <div className='grid grid-cols-1 gap-x-16 gap-y-14 lg:grid-cols-2'>
            <Equation title='Bohr model' src={[
              String.raw`r_n = \dfrac{n^2 \hbar^2}{m_e k_e e^2 \, Z} \;=\; \dfrac{n^2 a_0}{Z}`,
              String.raw`E_n = -\dfrac{Z^2 \, k_e^2 \, e^4 \, m_e}{2 \hbar^2 n^2} \;=\; -\dfrac{13.606\ \text{eV} \cdot Z^2}{n^2}`,
            ]}>
              <Sym tex='n' help={HELP.n} /> is the shell, <Sym tex='a_0' help={HELP.a0} /> the Bohr radius and <Sym tex='Z' help={HELP.Z} /> the nuclear charge.
              Hydrogen in its ground state: 52.9 pm, −13.6 eV.
            </Equation>
            <Equation title='Hydrogen orbital' src={[
              String.raw`\psi_{n\ell m}(r,\theta,\phi) \;=\; R_{n\ell}(r)\, Y_{\ell}^{m}(\theta,\phi)`,
              String.raw`R_{n\ell}(r) \propto e^{-\rho/2}\, \rho^{\ell}\, L_{n-\ell-1}^{2\ell+1}(\rho), \quad \rho = \dfrac{2r}{n a_0}`,
            ]}>
              The cloud draws <Sym tex='R_{n\ell}' help='Radial part of the orbital, built from an associated Laguerre polynomial.' /> and <Sym tex='Y_{\ell}^{m}' help='Spherical harmonic: the angular part of the orbital. Combines an associated Legendre polynomial with e^(imφ).' /> by inverse-CDF sampling, with φ uniform.
            </Equation>
            <Equation title='Liquid-drop mass (Bethe–Weizsäcker)' src={[
              String.raw`\begin{aligned} B(A,Z) = {} & a_V A - a_S A^{2/3} - a_C\dfrac{Z(Z-1)}{A^{1/3}} \\ & {} - a_A\dfrac{(A-2Z)^2}{A} + \delta(A,Z) \end{aligned}`,
            ]}>
              Volume <Sym tex='a_V' help='a_V ≈ 15.75 MeV — strong-force binding proportional to nucleon count.' />,
              surface <Sym tex='a_S' help='a_S ≈ 17.80 MeV — surface nucleons have fewer neighbours, so binding drops.' />,
              Coulomb <Sym tex='a_C' help='a_C ≈ 0.711 MeV — protons repel each other electrostatically.' />,
              asymmetry <Sym tex='a_A' help='a_A ≈ 23.7 MeV — the Pauli exclusion + isospin term. Wants N = Z for light nuclei.' />,
              pairing <Sym tex='\delta' help='± aP / √A for even-even / odd-odd, zero for odd-A. From the nuclear pairing force.' />.
              Coefficients from Rohlf (1994); these are estimates, so check real work against IAEA data.
            </Equation>
            <Equation title='Decay and its energy' src={[
              String.raw`N(t) = N_0\, e^{-\lambda t}, \quad t_{1/2} = \dfrac{\ln 2}{\lambda}`,
              String.raw`Q_\alpha = \bigl[M(A,Z) - M(A-4, Z-2) - M(^{4}\!\text{He})\bigr] c^2`,
            ]}>
              <Sym tex='\lambda' help='λ = ln 2 / t₁/₂. First-order decay constant.' /> is the decay constant, <Sym tex='Q_\alpha' help={HELP.Qalpha} /> the energy an α carries off.
              Heavy α emitters fall on the Geiger–Nuttall line: log t₁/₂ = a/√Q_α + b.
            </Equation>
          </div>
        </div>
      </section>

      {/* ── Engine ── */}
      <section ref={statusCardRef} className='scroll-mt-24 border-t border-line'>
        <div className='mx-auto grid max-w-container grid-cols-1 gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12'>
          <EngineFacts
            ready={wasmReady} error={wasmError} sizeKB={wasmSizeKB} loadMs={wasmLoadMs}
            exports={wasmExports} pulse={wasmPulse} activity={wasmActivity}
          />
          <Benchmark
            benchJs={benchJs} benchWasm={benchWasm} running={benchRunning}
            onRunJs={runJsBench} onRunWasm={runWasmBench} wasmReady={wasmReady}
          />
        </div>
      </section>
    </div>
  )
}

// ─── Sub-components ───────────────────────────────────────────
function Head({ title, children }) {
  return (
    <div className='mb-6 max-w-2xl'>
      <SplitHeading as='h2' className='text-3xl font-semibold tracking-tight text-ink-1 sm:text-4xl' text={title} />
      {children && <p className='mt-3 text-body leading-relaxed text-ink-2'>{children}</p>}
    </div>
  )
}

// ²³⁸₉₂U, the way it is written on paper.
function Nuclide({ element, A, halfLife, telemetry }) {
  return (
    <div className='flex items-center gap-5'>
      <div className='flex shrink-0 items-center font-semibold leading-none tracking-tight text-ink-1' aria-hidden>
        <span className='flex flex-col items-end gap-3 text-xl tabular-nums sm:text-2xl'>
          <span className='text-[color-mix(in_srgb,var(--rose)_65%,var(--text-1))]'><Roll quiet value={A} /></span>
          <span className='text-ink-2'><Roll quiet value={element?.Z} /></span>
        </span>
        <span className='pl-1.5 text-[76px] sm:text-[92px]'>{element?.symbol}</span>
      </div>
      <div className='min-w-0'>
        <h2 className='text-2xl font-semibold tracking-tight text-ink-1'>{element?.name}</h2>
        <p className='mt-1 text-sm leading-relaxed text-ink-2'>
          {element?.Z} protons, {A - element?.Z} neutrons
          <br />
          {halfLife && !halfLife.includes('stable') ? <>Half gone in {halfLife}</> : telemetry.stability === 'stable' || halfLife ? 'Stable' : 'Unstable'}
        </p>
      </div>
    </div>
  )
}

function DecayKey({ glyph, name, change, likely, onClick, help }) {
  return (
    <Tooltip title={help} styles={{ root: { maxWidth: 340 } }}>
      <Button
        variant={likely ? 'tonal' : 'secondary'} onClick={onClick} aria-label={`${name} decay`}
        className={`!flex !min-h-[84px] !flex-col !gap-1 !rounded-xl !px-1 ${likely ? '!border-accent' : ''}`}
      >
        <span className='text-[28px] font-semibold leading-none'>{glyph}</span>
        <span className={`text-xs leading-tight ${likely ? '' : 'text-ink-2'}`}>{change}</span>
      </Button>
    </Tooltip>
  )
}

function Quantum({ tex, help, name, value, set, accent, min, max, step = 1 }) {
  const only = min === max
  return (
    <div>
      <div className='flex items-center justify-between text-sm text-ink-1'>
        <span className='flex items-center gap-2'>{name}{tex && <Sym tex={tex} help={help} className='text-ink-2' />}</span>
      </div>
      <div className='flex items-center gap-4'>
        <div className='min-w-0 flex-1'>
          <Slider min={min} max={only ? min + 1 : max} disabled={only} step={step} value={value} onChange={set} accent={accent} tooltip={{ open: false }} />
        </div>
        <InputNumber
          aria-label={name} min={min} max={max} step={step} precision={0}
          parser={(v) => (v ?? '').replace(/[^-0-9]/g, '')}
          value={value} onChange={(v) => Number.isFinite(v) && set(v)}
          className='w-[92px] shrink-0 tabular-nums'
          onBlur={(e) => {
            const n = Number(e.target.value)
            if (Number.isFinite(n)) set(Math.min(max, Math.max(min, Math.round(n))))
          }}
        />
      </div>
    </div>
  )
}

function TelRow({ k, v, unit, help }) {
  const row = (
    <div className={`flex items-baseline justify-between gap-4 border-b border-line py-2.5 ${help ? 'cursor-help' : ''}`}>
      <dt className='text-sm text-ink-2'>{k}</dt>
      <dd className='text-base font-medium tabular-nums text-ink-1'>
        <Roll quiet value={v} />{unit && <span className='ml-1.5 inline-block w-8 text-sm font-normal text-ink-2'>{unit}</span>}
      </dd>
    </div>
  )
  return help ? <Tooltip title={help} placement='left' styles={{ root: { maxWidth: 340 } }}>{row}</Tooltip> : row
}

function Equation({ title, src, children }) {
  return (
    <div className='min-w-0'>
      <h3 className='text-h3 font-semibold text-ink-1'>{title}</h3>
      <div className='my-2 text-ink-1'>{src.map((tex) => <Tex key={tex} display src={tex} />)}</div>
      <p className='text-sm leading-relaxed text-ink-2'>{children}</p>
    </div>
  )
}

function sevDot(s) {
  if (s === 'critical') return 'bg-rose-brand'
  if (s === 'warning')  return 'bg-accent'
  return 'bg-accent-cyan'
}

// −1 is the kernel's marker for "energetically forbidden".
const qValue = (q) => (q === -1 ? { v: 'not possible' } : { v: q.toFixed(3), unit: 'MeV' })

// ─── Fission products spawner ─────────────────────────────────
// Canonical U-235 thermal-neutron fission — Kr-92 + Ba-141 + 2-3 n.
// Energy release ~200 MeV total (170 MeV kinetic + 30 MeV delayed).
function spawnFissionProducts(x, y, emissionsRef, pushEvent, chainOn, curZ, curA) {
  const P = atomPalette()
  const nNeut = 2 + Math.round(Math.random())    // 2 or 3
  // Two heavy daughters — asymmetric (canonical yield curve).
  const α1 = Math.random() * Math.PI * 2
  const α2 = α1 + Math.PI + (Math.random() - 0.5) * 0.4
  const spd = 105
  if (!REDUCE_MOTION) emissionsRef.current.push({ x, y, vx: 0, vy: 0, color: P.photon, born: performance.now(), flash: chainOn ? 80 : 190 })
  emissionsRef.current.push({
    x, y, vx: Math.cos(α1) * spd, vy: Math.sin(α1) * spd,
    color: P.daughterA, label: 'Krypton-92', born: performance.now(), body: KRYPTON,
  })
  emissionsRef.current.push({
    x, y, vx: Math.cos(α2) * spd, vy: Math.sin(α2) * spd,
    color: P.daughterB, label: 'Barium-141', born: performance.now(), body: BARIUM,
  })
  // Fast neutrons — can trigger neighbouring U-235 if chain is on.
  for (let i = 0; i < nNeut; i++) {
    const a = Math.random() * Math.PI * 2
    emissionsRef.current.push({
      x, y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210,
      color: P.neutron, label: i ? null : 'fast neutron', born: performance.now(),
      isNeutron: true, canFission: chainOn,
    })
  }
  pushEvent({
    kind: 'fission', severity: 'critical',
    text: `Fission!  n + ²³⁵U → ⁹²Kr + ¹⁴¹Ba + ${nNeut}n  +  ~200 MeV`,
  })
}

// ─── The engine ──────────────────────────────────────────────
// Proof that the C++ is real: its size, how long it took to start, and the
// last calls with their timings, live.
const microseconds = (ms) => (ms < 1 ? `${(ms * 1000).toFixed(0)} µs` : `${ms.toFixed(ms < 10 ? 2 : 1)} ms`)

function EngineFacts({ ready, error, sizeKB, loadMs, exports, pulse, activity }) {
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!pulse) return
    setBusy(true)
    const t = setTimeout(() => setBusy(false), 700)
    return () => clearTimeout(t)
  }, [pulse])
  const facts = [
    ['Size', sizeKB != null ? `${sizeKB.toLocaleString()} KB` : '—'],
    ['Started in', loadMs != null ? `${Math.max(1, Math.round(loadMs))} ms` : '—'],
    ['Functions', exports ?? '—'],
  ]
  return (
    <div className='lg:col-span-6'>
      <Head title='Real C++, in your *browser*'>
        The physics is a C++ program compiled to WebAssembly. The browser fetches it once and calls it directly, for every
        cloud, binding energy and orbit on this page.
      </Head>
      <dl className='flex flex-wrap gap-x-10 gap-y-5'>
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt className='text-sm text-ink-2'>{name}</dt>
            <dd className='mt-1 text-3xl font-semibold tracking-tight tabular-nums text-ink-1'>{value}</dd>
          </div>
        ))}
      </dl>
      <p className='mt-8 flex items-center gap-2.5 text-sm font-semibold text-ink-1'>
        <span className={`h-2.5 w-2.5 rounded-full transition-[box-shadow] duration-300 ${error ? 'bg-rose-brand' : ready ? 'bg-accent-emerald' : 'bg-accent'}`} style={{ boxShadow: busy ? '0 0 0 5px color-mix(in srgb, var(--cat-game) 30%, transparent)' : 'none' }} />
        {error ? 'Did not load' : ready ? 'Last calls' : 'Starting'}
      </p>
      <ol className='mt-2 min-h-[176px] font-mono text-sm'>
        {activity.map((r) => (
          <li key={r.id} className='flex justify-between gap-4 border-b border-line py-1.5'>
            <span className='min-w-0 truncate text-ink-1'>{r.name}<span className='text-ink-2'>({Array.isArray(r.args) ? r.args.join(', ') : ''})</span></span>
            <span className='shrink-0 text-ink-2'>{microseconds(r.ms)}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function Benchmark({ benchJs, benchWasm, running, onRunJs, onRunWasm, wasmReady }) {
  const speedup = benchJs && benchWasm && benchWasm.ms > 0 ? benchJs.ms / benchWasm.ms : null
  const slowest = Math.max(benchJs?.ms || 0, benchWasm?.ms || 0, 1)
  const lane = (name, run, onRun, result, bar, off) => (
    <div>
      <div className='flex items-center justify-between gap-4'>
        <Button className='!min-h-[44px]' onClick={onRun} disabled={running !== null || off} loading={running === run}>Run {name}</Button>
        <span className='text-right text-sm tabular-nums text-ink-2'>
          {result ? <><b className='text-base font-semibold text-ink-1'>{result.ms.toFixed(1)} ms</b>, {(result.samplesPerSec / 1e6).toFixed(1)} M per second</> : 'Not run yet'}
        </span>
      </div>
      <div className='mt-3 h-3 overflow-hidden rounded-full bg-surface-2'><Fill pct={result ? Math.min(100, (result.ms / slowest) * 100) : 0} className={bar} /></div>
    </div>
  )
  return (
    <div className='lg:col-span-5 lg:col-start-8'>
      <h3 className='text-h3 font-semibold text-ink-1'>Race it against JavaScript</h3>
      <p className='mb-6 mt-2 text-sm leading-relaxed text-ink-2'>Both draw 100,000 points of the 2p orbital with the same method. A shorter bar is faster.</p>
      <div className='space-y-7'>
        {lane('JavaScript', 'js', onRunJs, benchJs, 'bg-accent-cyan', false)}
        {lane('C++', 'wasm', onRunWasm, benchWasm, 'bg-accent', !wasmReady)}
      </div>
      <p className='mt-7 min-h-[40px] text-2xl font-semibold tracking-tight text-ink-1' aria-live='polite'>
        {speedup && <span className='mo-rise inline-block'>{speedup >= 1 ? <>C++ is <Roll value={`${speedup.toFixed(1)}×`} /> faster</> : <>JavaScript is <Roll value={`${(1 / speedup).toFixed(1)}×`} /> faster</>}</span>}
      </p>
    </div>
  )
}
