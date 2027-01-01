// A quiet row of tabs at the upper edge of a pane. Tab reaches it once, the arrow keys
// choose. Long names take two lines, and each gives way as much as it is long.
//
//   <Tabs label="Parts" options={[{ key, label, mark, under, title }]} value onChange panel={(key) => id} className />
import { useRef } from 'react'
import { Button } from '../../components/ui'

export default function Tabs({ label, options, value, onChange, panel, className = '' }) {
  const row = useRef(null)
  const onKeyDown = (e) => {
    const at = options.findIndex((o) => o.key === value), to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: options.length - 1 }[e.key]
    if (to === undefined || e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    const next = (to + options.length) % options.length
    onChange(options[next].key)
    row.current.children[next].focus({ preventScroll: true })
  }
  return (
    <div ref={row} role="tablist" aria-label={label} className={`alg-tabs ${className}`} onKeyDown={onKeyDown}>
      {options.map((o) => (
        <Button key={o.key} variant="bare" role="tab" id={`tab-${panel(o.key)}-${o.key}`} aria-selected={o.key === value} aria-controls={panel(o.key)} tabIndex={o.key === value ? 0 : -1} title={o.title} onClick={() => onChange(o.key)}>
          <span>{o.label}</span>{o.mark}{o.under && <code>{o.under}</code>}
        </Button>
      ))}
    </div>
  )
}
