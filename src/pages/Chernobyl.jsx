// Chernobyl, reactor 4. A simulator of the RBMK-1000: six groups of late
// neutrons, the chain from iodine to xenon, steam that speeds the reaction up,
// and rods with graphite tips. The server does the exact calculation; while a
// slider moves, a lighter version runs in the browser.
//
//   POST /api/chernobyl/simulate       { series, events, verdict }
//   POST /api/chernobyl/scenario/az5
//   GET  /api/chernobyl/scenarios

import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { Tooltip, InputNumber } from 'antd'
import { CaretRightFilled, CloudServerOutlined, ReloadOutlined, SoundOutlined, WarningFilled } from '@ant-design/icons'
import { Slider, Button } from '../components/ui'
import useQueryState from '../hooks/useQueryState'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import SunsetSky from '../components/effects/sunset'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import { Arrive, still } from '../components/redesign/motion'
import { LuxeLoader } from '../components/loaders'
import CoreChannelMap, { MapKey } from '../components/chernobyl/CoreChannelMap'
import CoreElevation from '../components/chernobyl/CoreElevation'
import InstrumentCluster from '../components/chernobyl/InstrumentCluster'
import ScramButton from '../components/chernobyl/ScramButton'
import RunCharts from '../components/chernobyl/RunCharts'
import ShieldTest from '../components/chernobyl/ShieldTest'
import { FuelReport, OneFission } from '../components/chernobyl/FuelReport'
import { useAccidentReplay, ReplayPanel, ReplayCaption } from '../components/chernobyl/AccidentReplay'
import { ChernobylFx, DangerOverlay, AlarmLamp, useGeiger } from '../components/chernobyl/DangerEffects'
import { HELP, Sym, Tex } from '../components/chernobyl/tex'
import { plain, readAnswer } from '../lib/plainError'
import '../styles/bench.css'

// URL-safe numeric serialize (trim trailing zeros) so ?rod=60 stays clean.
const parseNumChernobyl = (s) => {
  const n = Number(s)
  return Number.isFinite(n) ? n : NaN
}
const serializeNumChernobyl = (v) => {
  const n = Number(v)
  if (!Number.isFinite(n)) return ''
  return Number(n.toFixed(4)).toString()
}
const BE_URL = import.meta.env.VITE_BE_URL || 'http://localhost:4001'

// ─── Downsample utility ────────────────────────────────────────
function downsample(arr, target) {
  if (!arr || arr.length <= target) return arr || []
  const step = arr.length / target
  const out = new Array(target)
  for (let i = 0; i < target; i++) out[i] = arr[Math.floor(i * step)]
  return out
}

// ─── Backend caller (bespoke — endpoints not in endpoints.js yet) ─
async function callSimulate(body, signal) {
  const res = await fetch(`${BE_URL}/api/chernobyl/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  if (!res.ok) {
    let msg = `Server returned ${res.status}`
    try { const j = await res.json(); if (j?.message) msg = j.message } catch {}
    const err = new Error(msg); err.status = res.status
    throw err
  }
  return readAnswer(res)
}

async function callAz5(body, signal) {
  const res = await fetch(`${BE_URL}/api/chernobyl/scenario/az5`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
    signal,
  })
  if (!res.ok) {
    let msg = `Server returned ${res.status}`
    try { const j = await res.json(); if (j?.message) msg = j.message } catch {}
    const err = new Error(msg); err.status = res.status
    throw err
  }
  return readAnswer(res)
}

async function fetchScenarios(signal) {
  const res = await fetch(`${BE_URL}/api/chernobyl/scenarios`, { signal })
  if (!res.ok) return null
  return readAnswer(res)
}

// ─── Preset scenarios (local UI-side; matches the BE presets) ──
// IMPORTANT: keys MUST match the BE enum in services/physics/reactor.js
// SCENARIOS[].id exactly. The BE validates against:
//   nominal · xenon-transient · az5-scram · controlled-shutdown · custom
// Enum drift here → 400 Bad Request on /api/chernobyl/simulate.
const SCENARIOS = {
  'nominal':              { label: 'Full power',             rod: 60, flow: 8000, power: 3200, xenon: 1.0 },
  'xenon-transient':      { label: 'Xenon',     rod: 75, flow: 8000, power: 3000, xenon: 2.8 },
  'az5-scram':            { label: 'The accident',          rod: 95, flow: 3800, power: 200,  xenon: 2.8 },
  'controlled-shutdown':  { label: 'Normal stop', rod: 50, flow: 8000, power: 3200, xenon: 1.0 },
  'custom':               { label: 'By hand',              rod: 70, flow: 8000, power: 3200, xenon: 1.0 },
}

const MELT_LINE = 2800
const IODINE_EQ = 2226   // backend I-135 inventory at full-power equilibrium

const PLAY_MS = 7000

const VERDICTS = {
  stable: ['Steady', 'text-[color:var(--cat-game)]', 'Nothing gets out of hand'],
  runaway: ['Runaway', 'text-[color:var(--cat-ai)]', 'The power grew on its own'],
  'scram-safe': ['Shut down', 'text-[color:var(--cat-game)]', 'Safely, with little xenon'],
  'shutdown-poisoned': ['Shut down', 'text-[color:var(--cat-ai)]', 'Full of xenon: it won\'t start again for hours'],
  meltdown: ['Meltdown', 'text-rose-brand', 'The core is destroyed'],
}

const CELLS = [
  ['#4a7dc9', 'Fresh', 'Rich in uranium-235, about 2 %'],
  ['#ef4444', 'Splitting', 'A neutron has just hit a nucleus'],
  ['#6a6a75', 'In use', 'Mostly uranium-238, a third to two thirds spent'],
  ['#1a1a22', 'Spent', 'Over 90 % used, still hot from decay'],
  ['#8b8b95', 'Captured', 'Uranium-238 took a neutron and becomes plutonium', true],
  ['#f0f9ff', 'Neutron', 'More heat means more of them in flight'],
]

// [replay part, day, time, title, text]
const NIGHT = [
  ['nominal', '25 April', '01:06', 'A safety test', 'The power starts to come down. The question for the night: can the turbine, coasting to a stop, run the pumps until the diesels start? The plan is to do it at 700 MW.'],
  ['reduction', '25 April', '14:00', 'Nine hours late', 'The grid dispatcher needs the electricity and postpones the test. The night shift gets it.'],
  ['overshoot', '26 April', '00:28', 'Down to 30 MW', 'On the way down the power falls through the floor: 30 MW instead of 700, where this reactor must not be run.'],
  ['xenon-pit', '26 April', '00:30', 'Poisoned', 'Xenon floods the core and swallows the neutrons. To get any power back the operators pull almost all 211 rods. Six to eight are left in reserve. The rule is fifteen.'],
  ['test', '26 April', '01:23:04', 'The test begins', 'The pumps run down and less water comes. More of it boils, and in this reactor steam speeds the reaction up. The power climbs on its own.'],
  ['az5', '26 April', '01:23:40', 'АЗ-5', 'Leonid Toptunov presses the button to end the test. All rods start down together. Their tips are graphite, which pushes water aside and helps the reaction. For a few seconds the brake is an accelerator.'],
  ['end', '26 April', '01:23:43', 'The explosion', 'From 200 MW to about 30,000 in four seconds. Steam throws the 2000-ton lid off the reactor, and seconds later comes a second blast. The graphite burns for ten days.'],
]


// ─── In-browser preview series ─────────────────────────────────
// Keeps the charts live while sliders move, and stands in when the server
// is unreachable. Same coefficients as the backend (services/physics/
// reactor.js) with two shortcuts: one delayed-neutron group, and the
// prompt-jump approximation instead of 100 µs neutron sub-steps.
const rodWorth = (x) => 0.10 * (x - 0.5) + 0.02 * (x - 0.5) * Math.abs(x - 0.5)
const RHO_TRIM = 0.0216   // makes rods 60 % out, full power, equilibrium xenon critical

function fallbackSeries({ rod, flow, power, xenon, duration = 60, dt = 0.05, scenario = 'custom' }) {
  const N = Math.max(64, Math.floor(duration / dt))
  const beta = 0.0065, Lambda = 1e-4, lam = 0.08
  const H_FC = 10.7, C_FUEL = 32, C_COOL = 1500, M_DOT_CP = 107, T_IN = 543   // MW/K, MJ/K, K
  const flowMult = flow / 8000
  // Timed actions the scripted presets take, mirroring the backend.
  const scramAt = scenario === 'az5-scram' ? 25 : Infinity
  const rodsInAt = scenario === 'controlled-shutdown' ? 5 : Infinity

  let n = power / 3200
  let C = n                          // precursors, normalised so C = n at equilibrium
  let Tc = T_IN + power / M_DOT_CP   // K
  let Tf = Tc + power / H_FC
  let Xe = xenon, I = 1              // relative to full-power equilibrium
  let r = rod / 100
  const tipAmp = 6 * beta * Math.min(1, Math.max(0, r - 0.8) / 0.15)

  const series = [], events = []
  const seen = {}
  const once = (key, t, severity, text) => { if (!seen[key]) { seen[key] = true; events.push({ t, severity, text }) } }

  for (let i = 0; i < N; i++) {
    const t = i * dt
    if (t >= scramAt) {
      once('scram', t, 'critical', `AZ-5 SCRAM pressed (rods at ${(r * 100).toFixed(0)} % out).`)
      r = Math.max(0, r - 0.05 * dt)
    } else if (t >= rodsInAt) {
      once('rods', t, 'info', 'Rods driven in for a controlled shutdown.')
      r = Math.max(0, r - 0.02 * dt)
    }
    const tau = t - scramAt
    const tip = tau >= 0 ? tipAmp * (1 - Math.exp(-tau / 0.5)) * Math.exp(-tau / 4) : 0
    if (tip > 0.3 * beta) once('tip', t, 'critical', 'Graphite tips insert positive reactivity as the rods enter.')

    const v = Math.max(0, Math.min(1, (Tc - 600) / 40))
    const alpha = v * v * (3 - 2 * v)
    const rho_c = rodWorth(r) + RHO_TRIM + tip
    const rho_v = 4 * beta * alpha
    const rho_d = -2.5e-5 * (Tf - 600)
    const rho_x = -0.025 * Xe
    const rho = rho_c + rho_v + rho_d + rho_x

    series.push({
      t, power: n * 3200, n, C, I, Xe,
      Tf: Tf - 273.15, Tc: Tc - 273.15,
      alpha, flow, rod: r, rho, rho_c, rho_v, rho_d, rho_x,
    })
    if (rho > beta) once('prompt', t, 'critical', `Prompt critical: ρ/β = ${(rho / beta).toFixed(2)}. Power runs away.`)
    if (alpha > 0.3) once('boil', t, 'warning', `Boiling: void fraction ${(alpha * 100).toFixed(0)} %, positive void feedback engaging.`)
    if (Tf - 273.15 > MELT_LINE) once('melt', t, 'critical', 'Fuel centreline exceeds 2800 °C. Meltdown.')

    // Prompt jump below β; above it, exponential growth on the prompt timescale.
    n = rho < 0.9 * beta
      ? (beta * C) / (beta - rho)
      : Math.min(300, n * Math.exp(Math.min(5, Math.max(0.1 * beta, rho - beta) / Lambda * dt)))
    if (n > 100) once('rupture', t, 'critical', 'Over 100× nominal power. Vessel rupture.')
    C += lam * (n - C) * dt
    const P = n * 3200
    Tf += (P - H_FC * (Tf - Tc)) / C_FUEL * dt
    Tc += (H_FC * (Tf - Tc) - M_DOT_CP * flowMult * (Tc - T_IN)) / C_COOL * dt
    I  += 2.87e-5 * (n - I) * dt
    Xe += (2.7e-4 * I + 1.1e-5 * n - (2.11e-5 + 2.6e-4 * n) * Xe) * dt
  }
  const end = series[series.length - 1]
  const verdict = seen.melt || seen.rupture ? 'meltdown'
    : seen.prompt ? 'runaway'
    : end.n < 0.01 ? (end.Xe > 1.2 ? 'shutdown-poisoned' : 'scram-safe')
    : 'stable'
  return { series, events, verdict }
}

export default function Chernobyl() {
  // rod position + coolant flow survive reload — the two knobs anyone
  // would want to share via URL to reproduce a scenario.
  const [rod, setRod]           = useQueryState('rod',  60,   { parse: parseNumChernobyl, serialize: serializeNumChernobyl })
  const [flow, setFlow]         = useQueryState('flow', 8000, { parse: parseNumChernobyl, serialize: serializeNumChernobyl })
  // Scenario preset — snaps sliders to preset values. A shared ?rod= / ?flow=
  // link opens as Custom, otherwise the nominal snap would overwrite it.
  const [scenario, setScenario] = useState(() => (rod === 60 && flow === 8000 ? 'nominal' : 'custom'))
  const [powerSet, setPowerSet] = useState(3200)
  const [xenon0, setXenon0]     = useState(1.0)
  const [duration, setDuration] = useState(60)
  const [dt, setDt]             = useState(0.05)

  // Snap sliders when scenario changes.
  useEffect(() => {
    const s = SCENARIOS[scenario]
    if (!s || scenario === 'custom') return
    setRod(s.rod); setFlow(s.flow); setPowerSet(s.power); setXenon0(s.xenon)
  }, [scenario])

  // Moving a slider by hand leaves the preset: presets are scripted on the
  // server, Custom is what runs the values shown here.
  const tune = (current, set) => (v) => {
    if (!Number.isFinite(v) || v === current) return
    setScenario('custom')
    set(v)
  }

  // Series + events + verdict
  const [data, setData] = useState(() => fallbackSeries({ rod, flow, power: 3200, xenon: 1.0, duration: 60, dt: 0.05 }))
  const [beLoading, setBeLoading] = useState(false)
  const [beError, setBeError]     = useState('')
  const [az5Fired, setAz5Fired]   = useState(false)

  // The charts are drawn afresh for a preset or a server run, not while a
  // slider is dragged.
  const [runs, setRuns] = useState(0)
  const [rolls, setRolls] = useState(0)   // each one plays the run from its start
  const presetRef = useRef(scenario)
  if (scenario !== 'custom') presetRef.current = scenario
  const plotRun = `${presetRef.current}:${runs}`

  // Live event ticker from the RectangularReactorGrid — SCRAM, fission bursts.
  // Kept short (last 6) so it always renders in-viewport.
  const [gridEvents, setGridEvents] = useState([])
  const onGridEvent = useCallback((ev) => {
    setGridEvents(prev => [ev, ...prev].slice(0, 6))
  }, [])

  // Recompute the preview on any control change so the charts move. A server
  // result stays up until the next change.
  useEffect(() => {
    if (beLoading) return
    setData(fallbackSeries({ rod, flow, power: powerSet, xenon: xenon0, duration, dt, scenario }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rod, flow, powerSet, xenon0, duration, dt, scenario])

  // Fetch scenario list (informational only).
  useEffect(() => {
    const ac = new AbortController()
    fetchScenarios(ac.signal).catch(() => {})
    return () => ac.abort()
  }, [])

  const runOnServer = useCallback(async () => {
    setBeError('')
    setBeLoading(true)
    try {
      const body = {
        rod, flow, power: powerSet, xenon: xenon0, duration, dt, scenario,
      }
      const r = await callSimulate(body)
      if (r && r.series) setData(r)
      else if (r && Array.isArray(r?.data?.series)) setData(r.data)
      else throw new Error('The server returned no data')
      setRuns((n) => n + 1)
      setRolls((n) => n + 1)
    } catch (e) {
      setBeError(`${(plain(e?.message) || 'The server did not answer').replace(/\.$/, '')}. You see the browser version instead.`)
      setData(fallbackSeries({ rod, flow, power: powerSet, xenon: xenon0, duration, dt, scenario }))
    } finally {
      setBeLoading(false)
    }
  }, [rod, flow, powerSet, xenon0, duration, dt, scenario])

  // AZ-5 always runs the 1986 script, so the desk snaps to that starting state.
  const fireAz5 = useCallback(async () => {
    setBeError('')
    setAz5Fired(true)
    setBeLoading(true)
    setScenario('az5-scram')
    try {
      const r = await callAz5()
      const out = r?.series ? r : r?.data
      if (!Array.isArray(out?.series)) throw new Error('The server returned no data')
      setData(out)
      setRuns((n) => n + 1)
      setRolls((n) => n + 1)
    } catch (e) {
      setBeError(`${(plain(e?.message) || 'The server did not answer').replace(/\.$/, '')}. You see the browser version instead.`)
      const s = SCENARIOS['az5-scram']
      setData(fallbackSeries({ ...s, duration: 60, dt: 0.05, scenario: 'az5-scram' }))
    } finally {
      setBeLoading(false)
      setTimeout(() => setAz5Fired(false), 800)
    }
  }, [])

  const reset = () => {
    setScenario('nominal')
    setRod(60); setFlow(8000); setPowerSet(3200); setXenon0(1.0)
    setDuration(60); setDt(0.05); setBeError('')
    setData(fallbackSeries({ rod: 60, flow: 8000, power: 3200, xenon: 1.0, duration: 60, dt: 0.05 }))
  }

  // Downsample for display (≤ 800 pts per chart).
  // Normalize BE schema (power_MW, T_fuel, rho_total, …) → FE schema
  // (power, Tf, rho, …) so both fallback and server data share one shape.
  const display = useMemo(() => {
    const s = Array.isArray(data?.series) ? data.series : []
    const normalized = s.map(p => {
      const q = p || {}
      return {
        t:       Number.isFinite(q.t) ? q.t : 0,
        // Accept FE fallback keys, BE-v1 keys (power_MW / T_fuel / rho_control …),
        // and normalize into a single FE-side shape used by every chart + panel.
        power:   q.power   ?? q.power_MW   ?? 0,
        // The server works in kelvin; every readout here is °C.
        Tf:      q.Tf      ?? (Number.isFinite(q.T_fuel)    ? q.T_fuel - 273.15    : 0),
        Tc:      q.Tc      ?? (Number.isFinite(q.T_coolant) ? q.T_coolant - 273.15 : 0),
        rod:     (q.rod    ?? q.rod_pos    ?? 0) * 100,
        rho:     q.rho     ?? q.rho_total  ?? 0,
        rhoRod:  q.rhoRod  ?? q.rho_c      ?? q.rho_control ?? 0,
        rhoVoid: q.rhoVoid ?? q.rho_v      ?? q.rho_void    ?? 0,
        rhoD:    q.rhoD    ?? q.rho_d      ?? q.rho_doppler ?? 0,
        rhoXe:   q.rhoXe   ?? q.rho_x      ?? q.rho_xenon   ?? 0,
        // Both isotopes relative to full-power equilibrium.
        Xe:      q.Xe      ?? q.xenon_rel  ?? 0,
        I:       q.I       ?? (q.iodine ?? 0) / IODINE_EQ,
        alpha:   q.alpha   ?? q.void       ?? 0,
        // Flow arrives as either `flow` (fallback) or `Wcool` / bare BE `flow`.
        Wcool:   q.Wcool   ?? q.flow       ?? 0,
        // Delayed-neutron precursors: the preview's one group, or the server's six.
        Csum:    q.Csum    ?? q.C          ?? q.precursors  ?? 0,
      }
    })
    return downsample(normalized, 800)
  }, [data])

  // Server events are { level: 'crit' | 'warn' | 'info', msg }.
  const events = (data?.events || []).map(e => ({
    ...e,
    severity: e.severity ?? ({ crit: 'critical', warn: 'warning' }[e.level] || e.level),
    text: e.text ?? e.msg,
  }))
  const verdict = data?.verdict || 'stable'

  // The moment on show: the end of the run, or a point picked on a chart, or
  // wherever the playback is.
  const [index, setIndex] = useState(null)
  const roll = useCallback(() => setRolls((n) => n + 1), [])
  const playing = useRef(0)
  const displayRef = useRef(display)
  displayRef.current = display
  useEffect(() => { setIndex(null) }, [data])
  useEffect(() => {
    if (!rolls || still()) return undefined
    let begun = 0, sent = -99
    const step = (t) => {
      begun ||= t
      const n = displayRef.current.length - 1, i = Math.round(((t - begun) / PLAY_MS) * n)
      if (i >= n) { setIndex(null); return }
      if (i - sent >= n / 100) { sent = i; setIndex(i) }
      playing.current = requestAnimationFrame(step)
    }
    playing.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(playing.current)
  }, [rolls])
  const point = useCallback((i) => { cancelAnimationFrame(playing.current); setIndex(i) }, [])

  const at = Math.min(index ?? display.length - 1, display.length - 1)
  const now = display[at] || null
  const ended = index == null
  const power = now?.power ?? 0
  // Rods that moved during the run are where the run left them.
  const rodAt = now && Math.abs(display[0].rod - display[display.length - 1].rod) > 1 ? now.rod : rod
  const steam = Math.max(0, Math.min(1, now?.alpha ?? 0))
  const cents = ((now?.rho ?? 0) / 0.0065) * 100

  // Rods the operators still have in hand. Scaled so that rods 60 % out read
  // about 46 and the night of the accident reads 6, as in the reports.
  const orm = Math.max(0, Math.round(211 * (1 - rodAt / 100) * 0.55))

  // Seconds in which the power grows (or falls) by a factor of e.
  const period = useMemo(() => {
    const i = Math.max(5, at), a = display[i - 5], b = display[i]
    if (!a || !b) return Infinity
    const w = Math.log(Math.max(1e-6, b.power) / Math.max(1e-6, a.power)) / ((b.t - a.t) || 1)
    return Math.abs(w) < 1e-4 ? Infinity : 1 / w
  }, [display, at])

  const xenonRel = Math.max(0, Math.min(4, Number.isFinite(now?.Xe) ? now.Xe : xenon0))

  // 0 calm, 1 warning, 2 critical.
  const danger = !now ? 0
    : (ended && verdict === 'meltdown') || now.Tf > MELT_LINE || now.rho >= 0.0065 ? 2
    : (ended && verdict === 'runaway') || power > 6400 || rodAt > 90 || now.alpha > 0.6 ? 1 : 0

  const [geigerOn, setGeigerOn] = useState(false)
  useGeiger(geigerOn, Math.log10(Math.max(1, power)) / 5)

  // The replay moves the same controls as the desk and presses the same button.
  const beginLocal = useCallback((v) => {
    setBeError('')
    setDuration(60)
    setDt(0.05)
    setData(fallbackSeries({ rod: v.rod, flow: v.flow, power: v.power, xenon: v.xenon, duration: 60, dt: 0.05 }))
  }, [])
  const replay = useAccidentReplay({ setRod, setFlow, setPowerSet, setXenon0, setScenario, fireAz5, beginLocal })
  const stageRef = useRef(null)
  const sunsetRef = useRef(null)
  const watch = (id) => {
    stageRef.current?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'center' })
    replay.jump(id)
  }

  const shown = useMemo(() => (ended ? display : display.slice(0, at + 1)), [display, ended, at])
  const state = ended ? VERDICTS[verdict] || VERDICTS.stable : ['Running', danger ? 'text-rose-brand' : '', `${now.t.toFixed(1)} seconds in`]

  return (
    <div className='bench relative min-h-screen overflow-x-clip text-ink-1' style={{ fontVariantNumeric: 'tabular-nums' }}>
      <ChernobylFx />
      <DangerOverlay level={danger} />
      <SunsetSky sunset={sunsetRef} />

      <header className='sky-hero page-top relative mx-auto min-h-[max(76svh,24rem)] max-w-[1520px] px-4 pb-10 sm:px-6'>
        <SplitHeading
          as='h1'
          className='max-w-[13ch] text-h1'
          text='The control room of *Reactor 4*'
        />
        <p className='mt-4 max-w-md text-body'>
          Run the Chernobyl reactor by hand, or let the night of 26 April 1986 happen again.
        </p>
        <div className='mt-6 flex flex-wrap gap-3'>
          <Button variant='primary' className='!min-h-[48px]' href='#control-room'>Run the reactor</Button>
          <Button className='!min-h-[48px]' href='#rx-night'>The night, hour by hour</Button>
        </div>
      </header>

      <section id='control-room' aria-label='The control room' className='relative mx-auto grid max-w-[1520px] scroll-mt-24 grid-cols-1 gap-x-6 gap-y-6 px-4 sm:px-6 xl:grid-cols-[minmax(340px,400px)_minmax(0,1fr)]'>
        {/* ── The control room. Dark in both themes. ── */}
        <div className='xl:col-start-2 xl:row-start-1'>
          <div
            ref={stageRef} data-theme='dark'
            className='relative -mx-4 grid grid-cols-1 gap-6 bg-bg p-4 text-ink-1 sm:mx-0 sm:rounded-3xl sm:p-6 sm:shadow-[inset_0_0_0_1px_var(--line),0_40px_90px_-50px_rgb(0_0_0/0.8)] md:grid-cols-[minmax(0,1fr)_266px] md:grid-rows-[1fr_auto] md:gap-x-8 xl:sticky xl:top-24 xl:min-h-[calc(100svh-7.5rem)]'
            style={{ backgroundImage: 'radial-gradient(90% 70% at 35% 35%, rgb(40 70 130 / 0.28), transparent)' }}
          >
            <div className='relative min-w-0 self-center'>
              <div className={`mx-auto w-full max-w-[600px] md:max-w-[min(600px,calc(100svh-21.5rem))] ${danger >= 2 ? 'chx-shake' : ''}`}>
                <CoreChannelMap power={power} rodPos={rodAt} voidFrac={steam} az5Fired={az5Fired} danger={danger}>
                  <ReplayCaption replay={replay} />
                </CoreChannelMap>
              </div>
              <MapKey className='mt-4 justify-center' />
              {beLoading && (
                <div className='absolute inset-0 grid place-items-center'><LuxeLoader variant='reactor' size='md' label='Calculating' /></div>
              )}
            </div>
            <div className='flex items-center gap-5 rounded-2xl bg-ink-1/[0.045] p-3 shadow-[inset_0_0_0_1px_var(--line)] sm:gap-6 sm:pl-4 sm:pr-5 md:col-span-2 md:row-start-2'>
              <ScramButton onFire={() => { replay.abort(); fireAz5() }} disabled={beLoading} fired={az5Fired} />
              <ReplayPanel replay={replay} />
            </div>
            <div className='flex min-w-0 flex-col justify-center gap-4'>
              <div className='flex items-start gap-3'>
                <div role='status' className='min-w-0 flex-1'>
                  <p className='flex items-center gap-3 text-panel font-semibold'>
                    <AlarmLamp level={danger} />
                    <span key={state[0]} className={`mo-pop ${state[1]}`}>{state[0]}</span>
                  </p>
                  <p className='mt-1 text-sm text-ink-2'>{state[2]}</p>
                </div>
                <Tooltip title={geigerOn ? 'Geiger counter on' : 'Listen to the Geiger counter: it clicks faster the more heat there is'}>
                  <Button
                    className='!min-h-[48px] !min-w-[48px]' variant={geigerOn ? 'tonal' : 'secondary'} icon={<SoundOutlined />}
                    aria-label='Geiger counter' aria-pressed={geigerOn} onClick={() => setGeigerOn((v) => !v)}
                  />
                </Tooltip>
              </div>
              <InstrumentCluster power={power} orm={orm} period={period} xenonRel={xenonRel} voidFrac={steam} />
              <p className='flex items-baseline justify-between gap-2 text-sm'>
                <span className='text-ink-2'>Reactivity <Sym tex='\rho' help={HELP.beta} /></span>
                <span className={`font-medium ${cents >= 100 ? 'text-rose-brand' : ''}`}>{cents >= 0 ? '+' : ''}{cents.toFixed(1)} cents</span>
              </p>
            </div>
          </div>
        </div>

        {/* ── The desk ── */}
        <div className='sky-card grid min-w-0 grid-cols-1 content-start gap-x-10 gap-y-6 p-4 sm:p-6 md:grid-cols-2 xl:grid-cols-1'>
          <CategoryRail
            className='md:col-span-2 xl:col-span-1'
            label='Start from' small cell={110}
            value={scenario}
            onChange={(s) => { replay.abort(); setScenario(s); if (s !== 'custom') roll() }}
            options={Object.entries(SCENARIOS).map(([key, s]) => ({ key, label: s.label }))}
          />
          <Ctl
            label='Rods pulled out' help={HELP.rodpos} unit='%' accent='rose' min={0} max={100} step={1} value={rod} onChange={tune(rod, setRod)}
            danger={rod > 90} say={rod > 90 ? 'Danger zone: the graphite tips push first, then brake' : `About ${Math.round(211 * (1 - rod / 100) * 0.55)} rods still in hand`}
          />
          <Ctl
            label='Cooling water' help={HELP.flow} unit='kg/s' accent='cyan' min={500} max={12000} step={100} value={flow} onChange={tune(flow, setFlow)}
            danger={flow < 4500} say={flow < 4500 ? 'Too little: the water starts to boil' : flow > 9500 ? 'More than usual' : 'Close to the normal 8000'}
          />
          <Ctl
            label='Heat at the start' help={HELP.power} unit='MW' accent='amber' min={50} max={4200} step={10} value={powerSet} onChange={tune(powerSet, setPowerSet)}
            danger={powerSet < 700} say={powerSet < 700 ? 'Below 700 the rules forbid running it' : `${Math.round(powerSet / 32)} % of full power`}
          />
          <Ctl
            label='Xenon at the start' help={HELP.xenon0} unit='x' accent='fuchsia' min={0} max={4} step={0.05} digits={2} value={xenon0} onChange={tune(xenon0, setXenon0)}
            danger={xenon0 > 2.5} say={xenon0 > 2.5 ? 'The xenon pit the operators fought' : xenon0 < 0.1 ? 'A fresh core' : '1 is steady full power'}
          />
          <div className='grid grid-cols-1 gap-x-6 gap-y-6 border-t border-line pt-6 min-[380px]:grid-cols-2 md:border-0 md:pt-0 xl:border-t xl:pt-6'>
            <Ctl label='Length' help={HELP.duration} unit='s' accent='amber' min={10} max={300} step={5} value={duration} onChange={(v) => Number.isFinite(v) && setDuration(v)} />
            <Ctl label='Step' help={HELP.dt} unit='s' accent='emerald' min={0.001} max={0.2} step={0.001} digits={3} value={dt} onChange={(v) => Number.isFinite(v) && setDt(v)} />
          </div>
          <div className='flex gap-3 md:self-end xl:self-auto'>
            <Button variant='primary' className='!min-h-[48px] flex-1' icon={<CloudServerOutlined />} loading={beLoading} onClick={runOnServer}>
              {beLoading ? 'Calculating' : 'Run on server'}
            </Button>
            <Button className='!min-h-[48px]' icon={<ReloadOutlined />} onClick={() => { replay.abort(); reset() }}>Reset</Button>
          </div>
          {beError && (
            <p role='alert' className='mo-unfold flex gap-3 rounded-2xl md:col-span-2 xl:col-span-1 bg-[color-mix(in_srgb,var(--rose)_12%,transparent)] p-4 text-sm'>
              <WarningFilled className='mt-0.5 text-rose-brand' /> {beError}
            </p>
          )}
        </div>
      </section>

      <div className='sky-sheets'>
        {/* ── The run ── */}
        <section aria-labelledby='rx-run'>
          <h2 id='rx-run' className='text-h2 font-semibold'>The run, <span className='serif-accent text-grad'>second by second</span></h2>
          <div className='mt-3 flex max-w-xl items-center gap-2'>
            <Button variant='secondary' className='!min-h-[44px] shrink-0' icon={<CaretRightFilled />} onClick={roll}>Play</Button>
            <Slider
              className='flex-1' accent='rose' min={0} max={Math.max(1, display.length - 1)} step={1} value={at}
              onChange={(i) => point(i >= display.length - 1 ? null : i)} tooltip={{ open: false }} ariaLabelForHandle='Moment of the run'
            />
            <span className='min-w-[6ch] text-right text-sm font-medium'>{(now?.t ?? 0).toFixed(1)} s</span>
          </div>
          <RunCharts data={display} index={index} onPoint={point} run={plotRun} />
        </section>

        {/* ── The core from the side ── */}
        <section aria-labelledby='rx-core'>
          <h2 id='rx-core' className='text-h2 font-semibold'>Inside <span className='serif-accent text-grad'>the core</span></h2>
          <div className='mt-6 grid grid-cols-1 gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]'>
            <div className='min-w-0'>
              <CoreElevation power={power} rodPos={rodAt} az5Fired={az5Fired} onEvent={onGridEvent} />
              <ul className='mt-5 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2'>
                {CELLS.map(([color, name, text, ring]) => (
                  <li key={name} className='flex gap-3'>
                    <span aria-hidden className='mt-1 h-4 w-4 shrink-0 rounded-full' style={ring ? { boxShadow: `inset 0 0 0 4px ${color}` } : { background: color, boxShadow: 'inset 0 0 0 1px var(--line-strong)' }} />
                    <p className='text-sm text-ink-2'><b className='font-semibold text-ink-1'>{name}</b><br />{text}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className='min-w-0'>
              <h3 className='text-h3 font-semibold'>What happened</h3>
              {events.length === 0 ? (
                <p className='mt-2 text-body text-ink-2'>Nothing yet. The reactor holds steady. Pull the rods past 90 %, cut the water, then press АЗ-5.</p>
              ) : (
                <Arrive how='row' watch={events.map((e) => e.text).join()}>
                  <ol className='mt-3'>
                    {events.map((e, i) => (
                      <li key={i} className='relative grid grid-cols-[4.2rem_minmax(0,1fr)] gap-3 pb-4 text-sm'>
                        <span className='text-ink-2'>{(e.t ?? 0).toFixed(1)} s</span>
                        <span className='relative pl-5'>
                          {i < events.length - 1 && <span aria-hidden className='absolute left-[4px] top-3 h-full w-px bg-ink-1/20' />}
                          <span aria-hidden className='absolute left-0 top-1.5 h-[9px] w-[9px] rounded-full' style={{ background: e.severity === 'critical' ? 'var(--rose)' : e.severity === 'warning' ? 'var(--cat-ai)' : 'var(--cat-eng)' }} />
                          {e.text || e.message || 'Event'}
                          {e.detail && <span className='block text-ink-2'>{e.detail}</span>}
                        </span>
                      </li>
                    ))}
                  </ol>
                </Arrive>
              )}
              {gridEvents.length > 0 && (
                <>
                  <h3 className='mt-6 text-h3 font-semibold'>In the picture</h3>
                  <ul className='mt-3 space-y-1.5 text-sm text-ink-2'>
                    {gridEvents.map((e) => <li key={e.id} className={e.kind === 'critical' ? 'mo-rise font-medium text-rose-brand' : ''}>{e.text}</li>)}
                  </ul>
                </>
              )}
            </div>
          </div>
        </section>

        <FuelReport series={shown} power={power} />

        {/* ── The sky alone ── */}
        <div ref={sunsetRef} className='sky-clear'>
          <p className='sky-card max-w-sm p-5 text-body text-ink-2 sm:p-6'>
            <b className='mb-1 block text-h3 font-semibold text-ink-1'>25 April 1986, about nine in the evening</b>
            The sun goes down behind the plant. Three kilometres away lies Pripyat, the town built for its workers, with almost 50,000 people.
          </p>
        </div>

        {/* ── The night ── */}
        <section aria-labelledby='rx-night' className='grid grid-cols-1 gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.1fr)]'>
          <div className='lg:sticky lg:top-28 lg:self-start'>
            <h2 id='rx-night' className='text-h2 font-semibold'>The night it <span className='serif-accent text-grad'>happened</span></h2>
            <p className='mt-4 max-w-prose text-body text-ink-2'>
              Only the Soviet Union built this type: graphite to slow the neutrons, water to cool. Steam that speeds it up, few late neutrons and graphite tips on the rods made it
              fragile at low power. The other RBMKs got faster rods, richer fuel and a fixed reserve of rods. Reactor 4 has stood under its new shelter since 2016.
            </p>
          </div>
          <ol>
            {NIGHT.map(([id, day, clock, title, text]) => (
              <li key={id} className='grid grid-cols-1 gap-x-8 gap-y-2 border-t border-line py-6 first:border-0 lg:first:pt-0 md:grid-cols-[9.5rem_minmax(0,1fr)_auto] md:items-start'>
                <p className='text-sm text-ink-2'>{day}<span className='block text-3xl font-semibold tracking-tight text-ink-1'>{clock}</span></p>
                <div>
                  <h3 className='text-h3 font-semibold'>{title}</h3>
                  <p className='mt-1 max-w-[62ch] text-body text-ink-2'>{text}</p>
                </div>
                <Button className='!min-h-[44px] justify-self-start' icon={<CaretRightFilled />} aria-label={`Watch it above: ${title}`} onClick={() => watch(id)}>Watch</Button>
              </li>
            ))}
          </ol>
        </section>

        <ShieldTest />
        <OneFission />

        {/* ── The maths ── */}
        <section aria-labelledby='rx-maths'>
          <h2 id='rx-maths' className='text-h2 font-semibold'>The <span className='serif-accent text-grad'>equations</span> behind it</h2>
          <div className='mt-6 grid grid-cols-1 gap-x-12 gap-y-12 lg:grid-cols-2'>
            <Formula title='The chain reaction' src={[String.raw`\frac{dn}{dt} = \frac{\rho - \beta}{\Lambda}\, n(t) + \sum_{i=1}^{6} \lambda_i C_i(t)`, String.raw`\frac{dC_i}{dt} = \frac{\beta_i}{\Lambda}\, n(t) - \lambda_i\, C_i(t)`]}>
              Six groups of late neutrons, with half-lives from 55 seconds to a fifth of a second. For uranium-235 <Sym tex='\beta' help={HELP.beta} /> is 0.0065, and in an RBMK <Sym tex='\Lambda' help={HELP.Lambda} /> is
              about a millisecond. Once <Sym tex='\rho \geq \beta' help={HELP.prompt} /> nothing slows it down. That was 01:23:43.
            </Formula>
            <Formula title='Iodine becomes xenon' src={[String.raw`\frac{dI}{dt} = \gamma_I \Sigma_f \phi - \lambda_I\, I`, String.raw`\frac{dX}{dt} = \gamma_X \Sigma_f \phi + \lambda_I\, I - \lambda_X\, X - \sigma_X^a\, X\, \phi`]}>
              After a shutdown <Sym tex='X' help={HELP.xenon135} /> keeps growing for hours out of the <Sym tex='I' help={HELP.iodine} /> that is left. That is the xenon pit. To climb out of it the operators pulled almost every rod.
            </Formula>
            <Formula title='The balance' src={[String.raw`\rho(t) = \rho_{c}(t) + \rho_{v}(\alpha) + \rho_D(T_f) + \rho_{Xe}(X)`]}>
              <Sym tex='\rho_c' help={HELP.rods} /> is the rods, <Sym tex='\rho_v' help={HELP.steam} /> the steam, which speeds this reactor up: the flaw in the design. <Sym tex='\rho_D' help={HELP.doppler} /> is hot fuel, a fast but weak
              brake, and <Sym tex='\rho_{Xe}' help={HELP.xenon} /> xenon, a slow one.
            </Formula>
            <Formula title='Heat after the shutdown' src={[String.raw`\frac{P(t)}{P_0} \approx 0.066\left[\,t^{-0.2} - (t + T)^{-0.2}\right]`]}>
              A reactor that is off still makes about 7 % of its heat in the first minute and 1 % after a day. Without cooling that is enough to melt the core. <Sym tex='T' help={HELP.T} /> is the time it ran before.
            </Formula>
          </div>
        </section>

        <p className='sky-end max-w-md text-body'>
          <span>Two people died in the night of the explosion, and 28 more of radiation sickness within three months. Pripyat was evacuated on 27 April. The town is still empty.</span>
        </p>
      </div>
    </div>
  )
}

// ─── Pieces ────────────────────────────────────────────────────
function Ctl({ label, help, unit, accent, min, max, step, digits = 0, value, onChange, say, danger }) {
  const set = (v) => { if (Number.isFinite(v)) onChange(Math.min(max, Math.max(min, v))) }
  return (
    <div className='min-w-0'>
      <div className='flex items-center justify-between gap-3'>
        <Tooltip title={help} styles={{ root: { maxWidth: 340 } }}>
          <span className='text-body font-medium'>{label}</span>
        </Tooltip>
        <InputNumber
          aria-label={label} min={min} max={max} step={step} precision={digits} value={value} suffix={unit} controls={false}
          onChange={set} className='!min-h-[44px] w-[116px] shrink-0 !flex items-center'
        />
      </div>
      <Slider min={min} max={max} step={step} value={value} onChange={set} accent={danger ? 'rose' : accent} tooltip={{ open: false }} ariaLabelForHandle={label} />
      {say && <p className={`text-sm ${danger ? 'font-medium text-rose-brand' : 'text-ink-2'}`}>{say}</p>}
    </div>
  )
}

function Formula({ title, src, children }) {
  return (
    <div className='min-w-0'>
      <h3 className='text-h3 font-semibold'>{title}</h3>
      {src.map((s) => <Tex key={s} display src={s} className='mt-3 text-[0.82rem] sm:text-base' />)}
      <p className='mt-3 max-w-prose text-body text-ink-2'>{children}</p>
    </div>
  )
}
