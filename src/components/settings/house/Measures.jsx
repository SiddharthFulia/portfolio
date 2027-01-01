// A few large numbers that are also the choice of what the chart beside them shows. Only one of
// them is reached with Tab, the arrows choose.
//   items   [{ key, name, parts: ['3 h 18', 'min'], under: '40 h in all' }]
import { Button } from '../../ui'

export default function Measures({ items, by, onBy, small = false }) {
  const keys = items.map((m) => m.key)
  const key = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const next = keys[(keys.indexOf(by) + step + keys.length) % keys.length]
    onBy(next)
    e.currentTarget.querySelector(`[data-key=${next}]`).focus()
  }
  return (
    <div role="radiogroup" aria-label="What is shown" className="hs-measures" data-small={small || undefined} onKeyDown={key}>
      {items.map(({ key: k, name, parts: [large, unit], under }) => (
        <Button key={k} variant="bare" role="radio" aria-checked={k === by} tabIndex={k === by ? 0 : -1} data-key={k} onClick={() => onBy(k)}>
          <span className="hs-name">{name}</span>
          <b>{large}{unit && <span> {unit}</span>}</b>
          <span className="hs-ever">{under}</span>
        </Button>
      ))}
    </div>
  )
}
