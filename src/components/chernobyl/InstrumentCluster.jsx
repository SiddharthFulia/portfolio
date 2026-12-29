// The instruments beside the core map. One large dial for power, two small
// ones, two columns for poison and steam. Needles hang on springs; with reduced
// motion they jump.
import { useEffect } from 'react'
import { motion, useSpring, useReducedMotion } from 'framer-motion'

const clamp01 = (v) => Math.max(0, Math.min(1, v))

// 0 is the left end of the dial, 1 the right end.
const at = (r, f) => {
  const a = Math.PI * (f - 1)
  return [(100 + r * Math.cos(a)).toFixed(2), (100 + r * Math.sin(a)).toFixed(2)]
}
const arc = (r, a, b) => `M ${at(r, a).join(' ')} A ${r} ${r} 0 0 1 ${at(r, b).join(' ')}`

function Dial({ label, value, unit, frac, zone, danger, marks, large }) {
  const reduce = useReducedMotion()
  const target = -90 + clamp01(frac) * 180
  const turn = useSpring(target, { stiffness: 80, damping: 13, mass: 0.5 })
  useEffect(() => { if (reduce) turn.jump(target); else turn.set(target) }, [target, reduce, turn])
  const tone = danger ? 'var(--rose)' : 'var(--accent)'
  return (
    <div role='img' aria-label={`${label}: ${value} ${unit || ''}`} className='min-w-0 text-center'>
      <svg viewBox={marks ? '-4 -8 208 118' : '0 0 200 110'} className='block w-full overflow-visible' aria-hidden>
        <path d={arc(92, 0, 1)} fill='none' stroke='var(--line-strong)' strokeWidth='5' strokeLinecap='round' />
        <path d={arc(92, zone[0], zone[1])} fill='none' stroke='var(--rose)' strokeWidth='5' strokeLinecap='round' />
        {Array.from({ length: 21 }, (_, i) => {
          const [x0, y0] = at(84, i / 20), [x1, y1] = at(i % 4 ? 79 : 73, i / 20)
          return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke='rgb(var(--ink-2-c))' strokeOpacity={i % 4 ? 0.35 : 0.8} strokeWidth='1.5' />
        })}
        {marks?.map(([f, text]) => {
          const [x, y] = at(61, f)
          return <text key={text} x={x} y={Number(y) + 4} fill='rgb(var(--ink-2-c))' fontSize='11' textAnchor='middle'>{text}</text>
        })}
        <motion.g style={{ rotate: turn, transformOrigin: '100px 100px' }}>
          <path d='M 97.4 100 L 99.2 24 L 100.8 24 L 102.6 100 Z' fill={tone} style={{ filter: `drop-shadow(0 0 6px ${tone})` }} />
        </motion.g>
        <circle cx='100' cy='100' r='8' fill='rgb(var(--surface-2-c))' stroke={tone} strokeWidth='3' />
      </svg>
      <p className={`font-semibold tracking-tight ${large ? 'mt-2 text-5xl' : 'mt-1 text-xl'} ${danger ? 'text-rose-brand' : ''}`}>
        {value}{unit && <span className={`ml-1 font-medium text-ink-2 ${large ? 'text-h3' : 'text-sm'}`}>{unit}</span>}
      </p>
      <p className='text-sm text-ink-2'>{label}</p>
    </div>
  )
}

function Level({ label, value, frac, danger }) {
  return (
    <div role='img' aria-label={`${label}: ${value}`}>
      <p className='flex items-baseline justify-between gap-2 text-sm'>
        <span className='text-ink-2'>{label}</span>
        <span className={`font-medium ${danger ? 'text-rose-brand' : ''}`}>{value}</span>
      </p>
      <div className='mt-1.5 h-2.5 overflow-hidden rounded-full bg-ink-1/10'>
        <div
          className='h-full w-full origin-left rounded-full transition-transform duration-500 motion-reduce:transition-none'
          style={{ background: danger ? 'var(--rose)' : 'var(--accent)', transform: `scaleX(${clamp01(frac)})` }}
        />
      </div>
    </div>
  )
}

export default function InstrumentCluster({ power, orm, period, xenonRel, voidFrac }) {
  const omega = Number.isFinite(period) && period !== 0 ? 1 / period : 0
  const steady = !Number.isFinite(period) || Math.abs(period) > 999
  return (
    <div className='flex w-full flex-col gap-4'>
      <Dial
        large label='Heat, on a scale that grows tenfold'
        value={power >= 10000 ? (power / 1000).toFixed(power >= 1e5 ? 0 : 1) : power.toFixed(0)} unit={power >= 10000 ? 'GW' : 'MW'}
        frac={Math.log10(Math.max(1, power)) / 6} zone={[0.634, 1]} danger={power > 6400}
        marks={[[0, '1'], [1 / 6, '10'], [2 / 6, '100'], [0.5, '1k'], [4 / 6, '10k'], [5 / 6, '100k'], [1, '1M']]}
      />
      <div className='grid grid-cols-2 gap-4'>
        <Dial label='rods in reserve' value={String(orm)} frac={orm / 60} zone={[0, 0.25]} danger={orm < 15} />
        <Dial label='reactor period' value={steady ? 'steady' : period.toFixed(Math.abs(period) < 10 ? 2 : 1)} unit={steady ? '' : 's'}
          frac={0.5 + Math.max(-0.5, Math.min(0.5, omega * 2.5))} zone={[0.82, 1]} danger={omega > 0.08} />
      </div>
      <Level label='Xenon poison' value={`${xenonRel.toFixed(2)}x normal`} frac={xenonRel / 4} danger={xenonRel > 2.5} />
      <Level label='Steam in the channels' value={`${(voidFrac * 100).toFixed(0)} %`} frac={voidFrac} danger={voidFrac > 0.5} />
    </div>
  )
}
