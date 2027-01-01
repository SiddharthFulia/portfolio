// What goes together: every pair of columns once. The name of a column stands at the end of its row and on top of its own pillar,
// so no name has to be turned. At most 14 columns, those with the closest bonds.
import { useMemo, useState } from 'react'
import { num } from '../../stage/fmt.js'
import * as S from './say.js'
import { WithNumbers } from './parts.jsx'
import { useWidth } from './use.js'

const MOST = 14, two = (v) => (Number.isFinite(v) ? num(Math.round(v * 100) / 100 + 0) : '–') // + 0: never −0
const fill = (v) => (Number.isFinite(v) ? `color-mix(in oklab, var(--ml-${v < 0 ? 'cool' : 'warm'}) ${Math.round(Math.min(1, Math.abs(v)) ** 0.9 * 92)}%, var(--mla-none))` : 'transparent')

/** The columns worth showing: [places in L.bonds.shown]. */
export function closest(L, most = MOST) {
  const { shown, values } = L.bonds, s = shown.length, all = Array.from({ length: s }, (_, a) => a).filter((a) => !L.columns[shown[a]].constant)
  if (all.length <= most) return all
  const best = (a) => all.reduce((m, b) => (a === b || !Number.isFinite(values[a * s + b]) ? m : Math.max(m, Math.abs(values[a * s + b]))), 0)
  return all.map((a) => [a, best(a)]).sort((p, q) => q[1] - p[1]).slice(0, most).map((p) => p[0]).sort((a, b) => a - b)
}

export default function Triangle({ L }) {
  const [box, w] = useWidth(), [over, set] = useState(null), { shown, values, signed } = L.bonds, s = shown.length
  const list = useMemo(() => closest(L), [L]), n = list.length, name = (a) => S.bare(L.columns[shown[list[a]]].name), at = (a, b) => values[list[a] * s + list[b]]
  if (n < 2) return null
  const label = Math.min(190, Math.max(96, w * 0.3)), cell = Math.max(18, Math.min(52, Math.floor((w - label) / n))), inside = cell >= 34, high = n * cell, cut = Math.floor((label - 12) / 7.4)
  const short = (t) => (t.length > cut ? `${t.slice(0, cut - 1).trimEnd()}…` : t)
  const say = (a, b) => { const v = at(a, b), sign = signed[list[a] * s + list[b]]; const [p, q] = [a, b].map((i) => L.columns[shown[list[i]]].of); return !Number.isFinite(v) ? (p && p === q ? 'two categories of one column' : 'can’t be compared') : `${two(v)}${sign ? (Math.abs(v) < 0.05 ? ', no link' : v > 0 ? ', rise together' : ', move against each other') : ''}` }
  const table = () => ({ head: ['', ...list.map((_, a) => name(a))], rows: list.map((_, a) => [name(a), ...list.map((__, b) => two(at(a, b)))]) })
  return (
    <WithNumbers name="what goes together" table={table}>
      <div className="mla-tri" ref={box}>
        {w > 0 && (
          <svg width={w} height={high} role="img" aria-label={S.bonds(L)} onPointerLeave={() => set(null)}>
            {list.map((_, a) => (
              <g key={a}>
                <text x={a * cell + 8} y={a * cell + cell / 2 + 5} data-lit={(over && (over[0] === a || over[1] === a)) || undefined}>{short(name(a))}</text>
                {list.slice(0, a).map((__, b) => { const v = at(a, b); return (
                  <g key={b} onPointerEnter={() => set([a, b])} onPointerDown={() => set([a, b])}>
                    <rect x={b * cell + 1} y={a * cell + 1} width={cell - 2} height={cell - 2} rx={Math.min(6, cell / 5)} style={{ fill: fill(v) }} data-lit={(over && over[0] === a && over[1] === b) || undefined} />
                    {inside && Number.isFinite(v) && <text className="mla-in" x={b * cell + cell / 2} y={a * cell + cell / 2 + 4} textAnchor="middle" data-strong={Math.abs(v) > 0.55 || undefined}>{two(v)}</text>}
                  </g>
                ) })}
              </g>
            ))}
          </svg>
        )}
      </div>
      <p className="ml-small mla-under" aria-live="off">{over ? <><b className="mla-name">{name(over[0])}</b> and <b className="mla-name">{name(over[1])}</b>: {say(...over)}</> : `From −1, one falls as the other rises, over 0, no link, to 1.${n === MOST && n < L.d ? ` The ${n} columns with the closest links out of ${L.d}.` : ''}`}</p>
    </WithNumbers>
  )
}
