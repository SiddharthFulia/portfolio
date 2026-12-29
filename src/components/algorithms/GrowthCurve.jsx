// GrowthCurve — how the work grows with the input, drawn. The topic's own cost
// is the bright line; the usual companions stay in the background to compare.
//
//   <GrowthCurve cost="O(n log n)" />

import { useMemo } from 'react'
import { Draw } from '../redesign/motion'

const N = 16
const log = (n) => Math.log2(n + 1)
const CURVES = [
  { key: 'one',  label: '1',       at: () => 1 },
  { key: 'log',  label: 'log n',   at: (n) => log(n) },
  { key: 'n',    label: 'n',       at: (n) => n },
  { key: 'nlog', label: 'n log n', at: (n) => n * log(n) },
  { key: 'n2',   label: 'n²',      at: (n) => n * n },
  { key: 'n3',   label: 'n³',      at: (n) => n * n * n },
]

// Which of the curves a cost such as "O(E log V)" follows.
export function growthOf(cost = '') {
  const c = cost.replace(/^O\((.*)\).*$/, '$1').replace(/\s+/g, ' ')
  if (/\^3|³/.test(c)) return 'n3'
  if (/\^2|²|^(nW|nm)$/.test(c)) return 'n2'
  if (/^1$|α/.test(c)) return 'one'
  if (/^log/.test(c)) return 'log'
  if (/log log/.test(c)) return 'n'
  if (/log/.test(c)) return 'nlog'
  return c === 'k' ? 'log' : 'n'
}

const W = 320, H = 104, TOP = 26
const path = (at) => {
  let d = ''
  for (let i = 0; i <= 64; i++) {
    const n = (i / 64) * N
    const y = H - 8 - at(n) * ((H - 16) / TOP)
    d += `${i ? 'L' : 'M'}${((n / N) * W).toFixed(1)} ${y.toFixed(1)}`
    if (y < -20) break
  }
  return d
}

export default function GrowthCurve({ cost }) {
  const own = growthOf(cost)
  const curves = useMemo(() => CURVES.map((c) => ({ ...c, d: path(c.at) })), [])
  const mine = curves.find((c) => c.key === own)
  return (
    <figure className="w-full max-w-[340px]">
      <Draw on={cost}>
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full overflow-hidden" role="img" aria-label={`The work grows like ${mine.label}`}>
          <path d={`M0 ${H - 0.5}H${W}M0.5 0V${H}`} stroke="var(--line-strong)" fill="none" />
          {curves.map((c) => c.key !== own && <path key={c.key} d={c.d} fill="none" stroke="rgb(var(--ink-1-c) / 0.13)" strokeWidth="1.5" />)}
          <path key={own} data-draw d={mine.d} fill="none" stroke="var(--accent)" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      </Draw>
      <figcaption className="mt-3 flex items-baseline justify-between gap-4">
        <span className="whitespace-nowrap font-mono text-xl font-medium tracking-tight text-ink-1">{cost}</span>
        <span className="text-right text-sm text-ink-2">how the work grows</span>
      </figcaption>
    </figure>
  )
}
