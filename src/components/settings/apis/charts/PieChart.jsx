// Category breakdown donut. Uses the portfolio's brand gradient palette
// so the first three slices read as amber → rose → fuchsia.
//
// The donut and its legend sit side by side while the card is wide enough and
// stack when it isn't, whatever the screen size. Only the biggest slices get a
// colour of their own; the small ones share one slice and one legend row that
// opens to the full list (it scrolls inside the card), so the card holds any number of entries.

import { useMemo, useState } from 'react'
import { ResponsiveContainer, PieChart as RPieChart, Pie, Cell, Tooltip } from 'recharts'
import { Button } from '../../../ui'
import ChartLegend from './ChartLegend'

const CHART_COLORS = ['#f59e0b', '#f43f5e', '#d946ef', '#10b981', '#06b6d4', '#8b5cf6', '#84cc16']
const REST_COLOR = 'rgb(var(--ink-3-c))'
const TOP = CHART_COLORS.length

function fmtShort(n) {
  const v = Number(n) || 0
  if (v >= 1e9) return `${(v / 1e9).toFixed(1)}B`
  if (v >= 1e6) return `${(v / 1e6).toFixed(1)}M`
  if (v >= 1e3) return `${(v / 1e3).toFixed(1)}k`
  return v.toLocaleString()
}

function sortSlices(data, nameKey, valueKey) {
  const rows = (data || [])
    .map(d => ({ name: String(d[nameKey] ?? 'none'), value: Number(d[valueKey]) || 0 }))
    .sort((a, b) => b.value - a.value)
  const total = rows.reduce((s, r) => s + r.value, 0) || 1
  const fold = rows.length > TOP + 1
  const top = (fold ? rows.slice(0, TOP) : rows).map((r, i) => ({ ...r, color: CHART_COLORS[i] || REST_COLOR }))
  const rest = fold ? rows.slice(TOP) : []
  const other = { name: `${rest.length} more`, value: rest.reduce((s, r) => s + r.value, 0), color: REST_COLOR }
  return { rows, total, fold, top, rest, slices: fold ? [...top, other] : top }
}

export default function PieChart({ data = [], nameKey = 'name', valueKey = 'value', height = 200 }) {
  const [all, setAll] = useState(false)
  // kept between renders, or the donut would draw itself again each time the list opens
  const { rows, total, fold, top, rest, slices } = useMemo(() => sortSlices(data, nameKey, valueKey), [data, nameKey, valueKey])
  if (rows.length === 0) {
    return (
      <div className="text-[11px] text-ink-3 py-6 text-center">No data yet.</div>
    )
  }
  // long names need a wider legend, so the two stack sooner
  const minCol = rows.some(r => r.name.length > 16) ? 220 : 150
  const legend = (fold && all ? [...top, ...rest.map(r => ({ ...r, color: REST_COLOR }))] : slices).map(r => {
    const pct = (r.value / total) * 100
    return { ...r, value: fmtShort(r.value), share: pct > 0 && pct < 1 ? '<1%' : `${Math.round(pct)}%` }
  })
  return (
    <div className="grid items-center gap-x-4 gap-y-3" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${minCol}px), 1fr))` }}>
      <div className="mx-auto w-full" style={{ height, maxWidth: height }}>
        <ResponsiveContainer width="100%" height="100%">
          <RPieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="name"
              innerRadius="55%"
              outerRadius="96%"
              paddingAngle={1}
              stroke="none"
            >
              {slices.map((s) => <Cell key={s.name} fill={s.color} />)}
            </Pie>
            <Tooltip
              contentStyle={{
                background: 'rgb(var(--surface-1-c))',
                border: '1px solid var(--line-strong)',
                borderRadius: 8,
                fontSize: 11,
                maxWidth: 200,
                whiteSpace: 'normal',
                overflowWrap: 'anywhere',
              }}
              itemStyle={{ color: 'rgb(var(--ink-1-c))', whiteSpace: 'normal' }}
              formatter={(v) => Number(v).toLocaleString()}
            />
          </RPieChart>
        </ResponsiveContainer>
      </div>
      <div className="min-w-0">
        <ChartLegend items={legend} className={fold && all ? 'show-scrollbar max-h-[13rem] overflow-y-auto pr-2' : ''} data-lenis-prevent={all || undefined} />
        {fold && (
          <Button variant="subtle" size="small" className="mt-1 !-ml-2 !text-[11px]" aria-expanded={all} onClick={() => setAll(a => !a)}>
            {all ? 'Show fewer' : `Show all ${rows.length}`}
          </Button>
        )}
      </div>
    </div>
  )
}
