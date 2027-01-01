// What the model would say if only one value moved: a small picture over each slider, from one end of the column to the other.
// For a number a line on the same scale for all columns (a flat one means: this column hardly matters), for a class its chances, stacked.
import { useEffect, useRef, useState } from 'react'
import { rowOf } from '../../data/import.js'

const POINTS = 41, WAIT = 90

/** { [column]: { y } | { stack } }, worked out again a moment after the values have come to rest. */
export function useAlong({ run, recipe, columns, values, task, on }) {
  const [out, setOut] = useState(null), turn = useRef(0)
  useEffect(() => {
    if (!on) return undefined
    const mine = ++turn.current, list = columns.filter((c) => c.kind !== 'class' && c.max > c.min)
    const wait = setTimeout(async () => {
      const first = rowOf(recipe, values).x
      if (!first || !list.length) { setOut(null); return }
      const d = first.length, X = new Float64Array(list.length * POINTS * d)
      list.forEach((c, k) => { for (let i = 0; i < POINTS; i++) X.set(rowOf(recipe, { ...values, [c.name]: c.min + (c.max - c.min) * i / (POINTS - 1) }).x ?? first, (k * POINTS + i) * d) })
      try {
        const { values: v, proba } = await run.predict(X, list.length * POINTS, { proba: true })
        if (mine !== turn.current) return
        let low = Infinity, high = -Infinity
        if (task === 'regression') for (const y of v) { if (y < low) low = y; if (y > high) high = y }
        const k = proba && (task === 'classification' || task === 'clustering') ? proba.length / v.length : 0, next = {} // groups are as many as the model found, whatever classes the table has
        list.forEach((c, j) => {
          const from = j * POINTS
          if (task === 'regression') next[c.name] = { y: Array.from({ length: POINTS }, (_, i) => (high > low ? (v[from + i] - low) / (high - low) : 0.5)) }
          else if (k) next[c.name] = { stack: Array.from({ length: POINTS }, (_, i) => Array.from(proba.subarray((from + i) * k, (from + i + 1) * k))) }
          else next[c.name] = { bands: Array.from({ length: POINTS }, (_, i) => v[from + i]) }
        })
        setOut(next)
      } catch { if (mine === turn.current) setOut(null) }
    }, WAIT)
    return () => clearTimeout(wait)
  }, [run, recipe, columns, values, task, on])
  return out
}

const x = (i) => (i / (POINTS - 1) * 100).toFixed(2), tone = (k) => `var(--ml-${'abcdefgh'[((k % 8) + 8) % 8]})`
/** `at`: where the value stands now, 0 to 1. */
export default function Along({ of, at }) {
  return (
    <span className="mlst-along" aria-hidden>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none">
        {of?.y && <><path className="mlst-along-area" d={`M0 40 ${of.y.map((v, i) => `L${x(i)} ${(36 - v * 32).toFixed(2)}`).join(' ')} L100 40Z`} /><path className="mlst-along-line" d={of.y.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${(36 - v * 32).toFixed(2)}`).join(' ')} /></>}
        {of?.stack && layers(of.stack).map(({ k, d }) => <path key={k} d={d} fill={tone(k)} />)}
        {of?.bands && runsOf(of.bands).map(({ v, from, to }) => <rect key={from} x={x(from)} width={x(to) - x(from)} y="0" height="40" fill={v < 0 ? 'var(--ml-quiet)' : tone(v)} />)}
      </svg>
      <i style={{ left: `${Math.min(1, Math.max(0, at)) * 100}%` }} />
    </span>
  )
}
// neighbours with the same answer as one band: [{ v, from, to }]
function runsOf(list) {
  const out = []
  list.forEach((v, i) => { const last = out.at(-1); if (last?.v === v) last.to = Math.min(POINTS - 1, i + 0.5); else out.push({ v, from: Math.max(0, i - 0.5), to: Math.min(POINTS - 1, i + 0.5) }) })
  return out
}
function layers(stack) {
  const k = stack[0].length, floor = new Float64Array(stack.length), out = []
  for (let c = 0; c < k; c++) {
    if (!stack.some((p) => p[c] > 0.004)) continue
    const low = Array.from(floor), high = stack.map((p, i) => (floor[i] += p[c]))
    out.push({ k: c, d: `M${high.map((v, i) => `${x(i)} ${(40 - v * 40).toFixed(2)}`).join('L')}L${low.map((v, i) => `${x(i)} ${(40 - v * 40).toFixed(2)}`).reverse().join('L')}Z` })
  }
  return out
}
