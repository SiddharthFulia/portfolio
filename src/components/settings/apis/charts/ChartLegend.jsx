// Legend as normal page content, under or beside the chart. Recharts places
// its own legend on top of the drawing with a fixed height, so a long one
// runs over the plot and out of the card. This one takes the room it needs.
//
// items: [{ name, color, value?, share? }]. With values it is a list with one
// row per item, without them a wrapping line of names.

const Swatch = ({ color, className = '' }) => (
  <span className={`h-2.5 w-2.5 shrink-0 rounded-sm ${className}`} style={{ background: color }} />
)

export default function ChartLegend({ items = [], className = '', ...rest }) {
  if (!items.length) return null
  if (items[0].value == null) {
    return (
      <ul {...rest} className={`flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-ink-2 ${className}`}>
        {items.map((it, i) => (
          <li key={i} className="flex min-w-0 max-w-full items-start gap-1.5">
            <Swatch color={it.color} className="mt-[3px]" />
            <span className="min-w-0 [overflow-wrap:anywhere]">{it.name}</span>
          </li>
        ))}
      </ul>
    )
  }
  return (
    <ul {...rest} className={`space-y-1 text-[11px] ${className}`}>
      {items.map((it, i) => (
        <li key={i} className="flex min-w-0 items-start gap-1.5">
          <Swatch color={it.color} className="mt-[3px]" />
          <span className="min-w-0 flex-1 text-ink-2 [hyphens:auto] [overflow-wrap:anywhere]">{it.name}</span>
          <span className="shrink-0 whitespace-nowrap font-mono tabular-nums text-ink-1">
            {it.value}
            {it.share != null && <span className="ml-1.5 inline-block w-[3.4em] text-right text-ink-3">{it.share}</span>}
          </span>
        </li>
      ))}
    </ul>
  )
}
