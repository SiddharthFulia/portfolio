// InstrumentCluster — the control-room instrument wall.
//
// Five instruments, all visible at once (no scroll-boxes):
//   · Reactor power     — logarithmic needle gauge (1 MW → 100 GW)
//   · ORM               — operating reactivity margin in equivalent rods
//   · Reactor period    — doubling-time meter (±, danger on fast positive)
//   · Xe-135            — poison concentration bar (× equilibrium)
//   · Void fraction α   — boiling bar
//
// Needles are spring-driven (framer-motion useSpring); under
// prefers-reduced-motion they jump instantly — no easing theatrics.
// All chrome colours are semantic tokens (var(--accent), var(--rose),
// var(--line-strong)); values arrive from the page's existing sim state.
import { useEffect } from 'react'
import { motion, useSpring, useReducedMotion } from 'framer-motion'

const clamp01 = (v) => Math.max(0, Math.min(1, v))

// Angle convention: deg 0 → far left of the dial, 180 → far right.
function polar(cx, cy, r, deg) {
  const a = (deg - 180) * (Math.PI / 180)
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
}
function arcPath(cx, cy, r, d0, d1) {
  const [x0, y0] = polar(cx, cy, r, d0)
  const [x1, y1] = polar(cx, cy, r, d1)
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${d1 - d0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`
}

function Gauge({ label, display, unit, frac, zone, danger }) {
  const reduce = useReducedMotion()
  const target = -90 + clamp01(frac) * 180
  const rot = useSpring(target, reduce
    ? { stiffness: 2000, damping: 200 }
    : { stiffness: 80, damping: 13, mass: 0.5 })
  useEffect(() => {
    if (reduce) rot.jump(target)
    else rot.set(target)
  }, [target, reduce, rot])

  const ticks = []
  for (let i = 0; i <= 8; i++) {
    const d = (i / 8) * 180
    const [x0, y0] = polar(60, 62, 46, d)
    const [x1, y1] = polar(60, 62, 41, d)
    ticks.push(<line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke='var(--line-strong)' strokeWidth='1' />)
  }

  return (
    <div className={`rounded-xl border bg-surface-2/60 px-2 pt-2 pb-1.5 ${danger ? 'border-[color:var(--rose)]' : 'border-line'}`}>
      <svg viewBox='0 0 120 70' className='w-full' aria-hidden>
        <path d={arcPath(60, 62, 46, 0, 180)} fill='none' stroke='var(--line-strong)' strokeWidth='3' strokeLinecap='round' />
        {zone && (
          <path
            d={arcPath(60, 62, 46, zone[0] * 180, zone[1] * 180)}
            fill='none' stroke='var(--rose)' strokeWidth='3.5' strokeLinecap='round' opacity='0.85'
          />
        )}
        {ticks}
        <motion.g style={{ rotate: rot, transformOrigin: '60px 62px' }}>
          <line x1='60' y1='62' x2='60' y2='24'
            stroke={danger ? 'var(--rose)' : 'var(--accent)'} strokeWidth='2.5' strokeLinecap='round' />
        </motion.g>
        <circle cx='60' cy='62' r='3.5' fill={danger ? 'var(--rose)' : 'var(--accent)'} />
      </svg>
      <div className='flex items-baseline justify-between gap-1 mt-1' role='img' aria-label={`${label}: ${display} ${unit || ''}`}>
        <span className='text-[9px] font-mono uppercase tracking-[0.12em] text-ink-3'>{label}</span>
        <span className={`text-sm font-mono tabular-nums ${danger ? 'text-rose-brand' : 'text-ink-1'}`}>
          {display}{unit ? <span className='ml-0.5 text-[9px] text-ink-3'>{unit}</span> : null}
        </span>
      </div>
    </div>
  )
}

function BarMeter({ label, display, unit, frac, danger }) {
  const reduce = useReducedMotion()
  const pct = clamp01(frac) * 100
  return (
    <div className='rounded-xl border border-line bg-surface-2/60 px-2.5 py-2' role='img' aria-label={`${label}: ${display} ${unit || ''}`}>
      <div className='flex items-baseline justify-between gap-1 mb-1.5'>
        <span className='text-[9px] font-mono uppercase tracking-[0.12em] text-ink-3'>{label}</span>
        <span className={`text-sm font-mono tabular-nums ${danger ? 'text-rose-brand' : 'text-ink-1'}`}>
          {display}{unit ? <span className='ml-0.5 text-[9px] text-ink-3'>{unit}</span> : null}
        </span>
      </div>
      <div className='h-1.5 rounded-full bg-surface-1 border border-line overflow-hidden'>
        <motion.div
          className='h-full rounded-full'
          style={{ background: danger ? 'var(--rose)' : 'var(--accent)' }}
          animate={{ width: `${pct}%` }}
          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 90, damping: 16 }}
        />
      </div>
    </div>
  )
}

export default function InstrumentCluster({ power, orm, period, xenonRel, voidFrac }) {
  // Power on a log dial: 1 MW … 100 000 MW over 5 decades.
  const logFrac = Math.log10(Math.max(1, power)) / 5
  const powerDisplay = power >= 10000 ? (power / 1000).toFixed(1) : power.toFixed(0)
  const powerUnit = power >= 10000 ? 'GW' : 'MW'
  const powerDanger = power > 6400

  // ORM dial: 0 … 60 equivalent rods; below 15 rods is the forbidden zone.
  const ormFrac = clamp01(orm / 60)
  const ormDanger = orm < 15

  // Period meter: ω = 1/τ mapped to ±; τ = +5 s pegs the needle right.
  const omega = Number.isFinite(period) && period !== 0 ? 1 / period : 0
  const periodFrac = 0.5 + Math.max(-0.5, Math.min(0.5, omega * 2.5))
  const periodDanger = omega > 0.08 // doubling faster than ~τ = 12.5 s
  const periodDisplay = !Number.isFinite(period) || Math.abs(period) > 999 ? '∞' : period.toFixed(1)

  const xeDanger = xenonRel > 2.5
  const voidDanger = voidFrac > 0.5

  return (
    <div className='glass-surface rounded-card p-3'>
      <div className='flex items-center justify-between gap-2 mb-2'>
        <p className='eyebrow'>Instruments</p>
        <span className='text-[10px] font-mono text-ink-3'>live · last sample</span>
      </div>
      <div className='grid grid-cols-2 sm:grid-cols-3 gap-2'>
        <Gauge label='Power · log' display={powerDisplay} unit={powerUnit}
          frac={logFrac} zone={[0.76, 1]} danger={powerDanger} />
        <Gauge label='ORM' display={String(orm)} unit='rods'
          frac={ormFrac} zone={[0, 0.25]} danger={ormDanger} />
        <Gauge label='Period' display={periodDisplay} unit={periodDisplay === '∞' ? '' : 's'}
          frac={periodFrac} zone={[0.82, 1]} danger={periodDanger} />
      </div>
      <div className='grid grid-cols-1 min-[420px]:grid-cols-2 gap-2 mt-2'>
        <BarMeter label='Xe-135' display={xenonRel.toFixed(2)} unit='× eq'
          frac={xenonRel / 4} danger={xeDanger} />
        <BarMeter label='Void α' display={voidFrac.toFixed(2)}
          frac={voidFrac} danger={voidDanger} />
      </div>
    </div>
  )
}
