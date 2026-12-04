// AccidentReplay — "Replay the night of 26 April 1986".
//
// A FRONTEND-ONLY scripted timeline. It never touches the physics or the
// API layer: every tick simply calls the SAME state setters the manual
// controls use (setRod / setFlow / setPowerSet / setXenon0 / setScenario)
// plus the page's existing fireAz5 action at the AZ-5 beat. The page's
// own effects then recompute the simulation exactly as if a human had
// moved the sliders.
//
// Exports:
//   useAccidentReplay(controls) — engine hook (play/pause/restart/abort)
//   ReplayPanel  — transport + phase list + progress
//   ReplayCaption — caption card overlaid on the core map
import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  PauseOutlined, PlayCircleFilled, ReloadOutlined, StopOutlined, HistoryOutlined,
} from '@ant-design/icons'
import { Button } from '../ui'

const BASE = { power: 3200, rod: 60, flow: 8000, xenon: 1.0 }

const PHASES = [
  {
    id: 'nominal', clock: '25 Apr · 01:06', dur: 6, title: 'Running at full power',
    caption: 'Reactor 4 holds 3200 MW thermal. A turbine coast-down test is scheduled; power reduction begins.',
    to: {},
  },
  {
    id: 'reduction', clock: '25 Apr · day shift', dur: 8, title: 'Stepping down',
    caption: 'Power is walked down toward the 700 MW test band. A grid dispatcher delays the test nine hours — into the night shift.',
    to: { power: 720 },
  },
  {
    id: 'overshoot', clock: '26 Apr · 00:28', dur: 8, title: 'The fall to 30 MW',
    caption: 'A set-point error collapses power to ~30 MW — deep inside the forbidden low-power zone.',
    to: { power: 30, rod: 68 },
  },
  {
    id: 'xenon-pit', clock: '26 Apr · 00:30', dur: 10, title: 'Xenon pit',
    caption: 'Hours at low power flood the core with Xe-135. The poison strangles the chain reaction.',
    to: { xenon: 2.8, power: 60 },
  },
  {
    id: 'withdrawal', clock: '26 Apr · 01:00', dur: 10, title: 'Rods come out',
    caption: 'To claw back power, operators withdraw nearly every control rod. ORM falls to ~8 rods — the safety floor was 15.',
    to: { rod: 95, power: 200 },
  },
  {
    id: 'test', clock: '26 Apr · 01:23:04', dur: 8, title: 'The test begins',
    caption: 'Turbine valves close; pumps coast down. Flow falls, boiling spreads, and the positive void coefficient feeds power back in.',
    to: { flow: 3800 },
  },
  {
    id: 'az5', clock: '26 Apr · 01:23:40', dur: 6, title: 'AZ-5',
    caption: 'Toptunov presses AZ-5. Graphite tips displace water in the lower core — reactivity spikes positive. Prompt critical.',
    action: 'az5',
  },
  {
    id: 'end', clock: '26 Apr · 01:23:43', dur: 6, title: 'Prompt critical',
    caption: 'Power spikes roughly a hundredfold in seconds. Steam explosion. The core is destroyed.',
  },
]

// Precompute absolute segment windows + from/to states.
const SEGMENTS = (() => {
  let t = 0
  let from = { ...BASE }
  return PHASES.map((ph) => {
    const to = { ...from, ...(ph.to || {}) }
    const seg = { ...ph, tStart: t, tEnd: t + ph.dur, from, to }
    t += ph.dur
    from = to
    return seg
  })
})()
const TOTAL = SEGMENTS[SEGMENTS.length - 1].tEnd

const easeInOut = (u) => (u < 0.5 ? 2 * u * u : 1 - ((-2 * u + 2) ** 2) / 2)

export function useAccidentReplay(controls) {
  // Controls live in a ref so the engine never restarts on re-render and
  // always calls the freshest setters (fireAz5 is a changing useCallback).
  const ctrlRef = useRef(controls)
  ctrlRef.current = controls

  const [status, setStatus] = useState('idle') // idle | playing | paused | done
  const [elapsed, setElapsed] = useState(0)
  const [segIdx, setSegIdx] = useState(0)
  const timerRef = useRef(0)
  const clockRef = useRef({ startedAt: 0, base: 0 })
  const firedRef = useRef(false)
  const sentRef = useRef({})

  const stopTimer = () => { clearInterval(timerRef.current); timerRef.current = 0 }

  const push = useCallback((key, setter, value) => {
    if (sentRef.current[key] === value) return
    sentRef.current[key] = value
    setter(value)
  }, [])

  const tick = useCallback(() => {
    const e = (performance.now() - clockRef.current.startedAt) / 1000 + clockRef.current.base
    const c = ctrlRef.current
    const seg = SEGMENTS.find((s) => e < s.tEnd) || SEGMENTS[SEGMENTS.length - 1]
    const idx = SEGMENTS.indexOf(seg)
    setSegIdx(idx)
    setElapsed(Math.min(e, TOTAL))
    const u = Math.max(0, Math.min(1, (e - seg.tStart) / (seg.tEnd - seg.tStart)))
    const k = easeInOut(u)
    const lerp = (a, b) => a + (b - a) * k
    push('rod', c.setRod, Math.round(lerp(seg.from.rod, seg.to.rod)))
    push('flow', c.setFlow, Math.round(lerp(seg.from.flow, seg.to.flow) / 50) * 50)
    push('power', c.setPowerSet, Math.round(lerp(seg.from.power, seg.to.power)))
    push('xenon', c.setXenon0, Number(lerp(seg.from.xenon, seg.to.xenon).toFixed(2)))
    if (seg.action === 'az5' && !firedRef.current) {
      firedRef.current = true
      c.fireAz5()
    }
    if (e >= TOTAL) {
      stopTimer()
      setStatus('done')
    }
  }, [push])

  const start = useCallback(() => {
    const c = ctrlRef.current
    firedRef.current = false
    sentRef.current = {}
    c.setScenario('custom')
    c.setRod(BASE.rod); c.setFlow(BASE.flow); c.setPowerSet(BASE.power); c.setXenon0(BASE.xenon)
    c.beginLocal(BASE)
    clockRef.current = { startedAt: performance.now(), base: 0 }
    setElapsed(0); setSegIdx(0); setStatus('playing')
    stopTimer()
    timerRef.current = setInterval(tick, 250)
  }, [tick])

  const pause = useCallback(() => {
    if (!timerRef.current) return
    clockRef.current.base += (performance.now() - clockRef.current.startedAt) / 1000
    stopTimer()
    setStatus('paused')
  }, [])

  const resume = useCallback(() => {
    clockRef.current.startedAt = performance.now()
    stopTimer()
    timerRef.current = setInterval(tick, 250)
    setStatus('playing')
  }, [tick])

  const abort = useCallback(() => {
    stopTimer()
    setStatus('idle')
  }, [])

  useEffect(() => () => stopTimer(), [])

  return {
    status,
    playing: status === 'playing',
    active: status === 'playing' || status === 'paused',
    done: status === 'done',
    elapsed,
    total: TOTAL,
    segments: SEGMENTS,
    segIdx,
    segment: SEGMENTS[segIdx],
    start,
    pause,
    resume,
    abort,
    restart: start,
  }
}

export function ReplayPanel({ replay }) {
  const { status, segments, segIdx, elapsed, total } = replay
  const pct = Math.min(100, (elapsed / total) * 100)
  return (
    <div className='glass-surface rounded-card p-4'>
      <div className='flex flex-wrap items-center gap-x-3 gap-y-1 mb-3'>
        <HistoryOutlined className='text-accent' aria-hidden />
        <p className='eyebrow'>Replay · the night of 26 April 1986</p>
        <span className='ml-auto text-[10px] font-mono text-ink-3 tabular-nums'>
          {status === 'idle' ? 'scripted · frontend only' : `${elapsed.toFixed(0)}s / ${total}s`}
        </span>
      </div>

      {/* phase rail — all phases visible, current highlighted */}
      <ol className='flex flex-wrap gap-1.5 mb-3' aria-label='Replay phases'>
        {segments.map((s, i) => {
          const isNow = status !== 'idle' && i === segIdx
          const past = status !== 'idle' && i < segIdx
          return (
            <li
              key={s.id}
              aria-current={isNow ? 'step' : undefined}
              className={`rounded-full border px-2.5 py-1 text-[10px] font-mono transition-colors
                ${isNow ? 'border-accent text-accent bg-accent/10'
                  : past ? 'border-line text-ink-3 line-through decoration-ink-3/60'
                  : 'border-line text-ink-2'}`}
            >
              {i + 1} · {s.title}
            </li>
          )
        })}
      </ol>

      <div className='h-1 rounded-full bg-surface-2 border border-line overflow-hidden mb-3' aria-hidden>
        <div className='h-full rounded-full' style={{ width: `${pct}%`, background: 'var(--grad)' }} />
      </div>

      <div className='flex flex-wrap items-center gap-2'>
        {status === 'idle' && (
          <Button variant='primary' onClick={replay.start} icon={<PlayCircleFilled />}>
            Replay the night
          </Button>
        )}
        {status === 'playing' && (
          <Button onClick={replay.pause} icon={<PauseOutlined />}>Pause</Button>
        )}
        {status === 'paused' && (
          <Button variant='primary' onClick={replay.resume} icon={<PlayCircleFilled />}>Resume</Button>
        )}
        {status !== 'idle' && (
          <Button onClick={replay.restart} icon={<ReloadOutlined />}>Restart</Button>
        )}
        {replay.active && (
          <Button variant='danger' onClick={replay.abort} icon={<StopOutlined />}>
            Abort · manual control
          </Button>
        )}
        {status === 'done' && (
          <Button variant='ghost' onClick={replay.abort}>Back to manual control</Button>
        )}
        <span className='ml-auto text-[11px] text-ink-3'>
          Drives the same sliders you can move by hand — abort any time.
        </span>
      </div>
    </div>
  )
}

export function ReplayCaption({ replay }) {
  const reduce = useReducedMotion()
  if (!replay.active && !replay.done) return null
  const seg = replay.segment
  return (
    <div className='pointer-events-none absolute inset-x-2 bottom-2'>
      <AnimatePresence mode='wait'>
        <motion.div
          key={seg.id}
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: reduce ? 0 : 0.3 }}
          className='glass-surface rounded-xl px-3 py-2'
          role='status'
          aria-live='polite'
        >
          <p className='text-[10px] font-mono text-accent tabular-nums'>{seg.clock}</p>
          <p className='text-xs font-semibold text-ink-1'>{seg.title}</p>
          <p className='text-[11px] text-ink-2 leading-snug'>{seg.caption}</p>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
