// Horizontal bars for top-N lists (hot endpoints, slow endpoints, error-iest
// endpoints) and small breakdowns. Plain page content instead of an SVG: the
// label sits above its bar and wraps, so a long path is always readable in
// full and the card grows with the list.

const CHART_COLORS = ['#f59e0b', '#f43f5e', '#d946ef', '#10b981', '#06b6d4', '#8b5cf6', '#eab308', '#ec4899', '#3b82f6', '#a855f7']

export default function BarChart({
  data = [],
  xKey = 'value',
  yKey = 'label',
  color = '#f59e0b',
  colors = null,      // { label: colour }
  gradient = false,
  unit = '',
}) {
  if (!data || data.length === 0) {
    return (
      <div className="text-[11px] text-ink-3 py-6 text-center">No data yet.</div>
    )
  }
  const max = Math.max(...data.map(d => Number(d[xKey]) || 0), 1e-9)
  return (
    <ul className="space-y-2">
      {data.map((d, i) => {
        const v = Number(d[xKey]) || 0
        const fill = colors ? (colors[d[yKey]] || 'rgb(var(--ink-3-c))') : gradient ? CHART_COLORS[i % CHART_COLORS.length] : color
        return (
          <li key={`${d[yKey]}-${i}`}>
            <div className="flex items-baseline justify-between gap-3 font-mono text-[11px] leading-snug">
              <span className="min-w-0 text-ink-2 [overflow-wrap:anywhere]">{d[yKey]}</span>
              <span className="shrink-0 whitespace-nowrap tabular-nums text-ink-1">{v.toLocaleString()}{unit}</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-1/[0.06]">
              <div className="h-full rounded-full" style={{ width: `${v > 0 ? Math.max(1.5, (v / max) * 100) : 0}%`, background: fill }} />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
