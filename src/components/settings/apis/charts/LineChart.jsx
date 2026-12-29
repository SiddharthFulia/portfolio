// Small recharts wrapper for the APIs tab. Kept intentionally thin —
// recharts is already loaded elsewhere in Settings (DbExplorer + Visualize),
// so there's no extra bundle cost for reusing it here.
//
// Series prop shape: [{ key: 'p50', name: 'p50', color: '#f59e0b' }, …]
// Data prop shape:   [{ label: '00:00', p50: 12, p95: 45 }, …]

import {
  ResponsiveContainer, LineChart as RLineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts'

// 1234567 -> 1.2M, so a big number never runs past the left edge of the plot.
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
export const fmtAxis = (v) => (Number.isFinite(Number(v)) ? compact.format(Number(v)) : String(v))

export default function LineChart({ data = [], series = [], xKey = 'label', height = 200, showLegend = true }) {
  if (!data || data.length === 0) {
    return (
      <div className="text-[11px] text-ink-3 py-6 text-center">No data yet.</div>
    )
  }
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RLineChart data={data} margin={{ top: 8, right: 18, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="2 4" stroke="rgb(var(--ink-1-c) / 0.06)" />
        <XAxis
          dataKey={xKey}
          interval="equidistantPreserveStart"
          minTickGap={14}
          tick={{ fill: '#6b7280', fontSize: 10, fontFamily: 'monospace' }}
          axisLine={{ stroke: 'rgb(var(--ink-1-c) / 0.08)' }}
          tickLine={false}
        />
        <YAxis
          width={42}
          tickFormatter={fmtAxis}
          tick={{ fill: '#6b7280', fontSize: 10, fontFamily: 'monospace' }}
          axisLine={{ stroke: 'rgb(var(--ink-1-c) / 0.08)' }}
          tickLine={false}
        />
        <Tooltip
          contentStyle={{
            background: 'rgba(10,10,14,0.95)',
            border: '1px solid rgb(var(--ink-1-c) / 0.1)',
            borderRadius: 8,
            fontSize: 11,
            fontFamily: 'monospace',
          }}
          labelStyle={{ color: '#f59e0b' }}
        />
        {showLegend && series.length > 1 && (
          <Legend wrapperStyle={{ fontSize: 10, fontFamily: 'monospace' }} />
        )}
        {series.map(s => (
          <Line
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.name || s.key}
            stroke={s.color}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
        ))}
      </RLineChart>
    </ResponsiveContainer>
  )
}
