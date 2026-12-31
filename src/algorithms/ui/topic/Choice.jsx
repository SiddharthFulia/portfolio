// A row to choose one of: the parts of a topic, the levels. All of them are always in
// sight, in as many lines as they need, two beside each other on a phone. It works
// like the other rows of the site: Tab reaches it once, the arrow keys choose.
//
//   <Choice label="Parts" options={[{ id, name, count, hue }]} value={id} onChange={setId} />
import { Button } from '../../../components/ui'

const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

export default function Choice({ label, options, value, onChange, small = false }) {
  const at = Math.max(0, options.findIndex((o) => o.id === value))
  const onKeyDown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const n = options.length, to = STEP[e.key] ? (at + STEP[e.key] + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null
    if (to === null) return
    e.preventDefault()
    e.currentTarget.children[to].focus({ preventScroll: true })
    onChange(options[to].id)
  }
  return (
    <div role="radiogroup" aria-label={label} className="tp-choice" data-small={small || undefined} data-mo-tabs onKeyDown={onKeyDown}>
      {options.map((o, i) => (
        <Button key={o.id} variant="bare" role="radio" aria-checked={i === at} tabIndex={i === at ? 0 : -1} aria-label={`${o.name}, ${o.count} problem${o.count === 1 ? '' : 's'}`} data-none={!o.count || undefined} onClick={() => onChange(o.id)}>
          <span>{o.hue && <i style={{ '--hue': o.hue }} />}{o.name}</span><small>{o.count}</small>
        </Button>
      ))}
    </div>
  )
}
