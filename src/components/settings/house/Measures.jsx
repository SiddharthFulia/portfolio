// A few large numbers that are also the choice: what is shown below follows the chosen one.
// Only one of them is reached with Tab, the arrows choose.
//
//   options  [{ key, name, large: '3 h 18', unit: 'min', under: '120 in all' }]
//   small    for the card of one thing, beside the list
import { Button } from '../../ui'

const STEPS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

export default function Measures({ options, by, onBy, small = false }) {
  const key = (e) => {
    const step = STEPS[e.key]
    if (!step) return
    e.preventDefault()
    const next = options[(options.findIndex((o) => o.key === by) + step + options.length) % options.length].key
    onBy(next)
    e.currentTarget.querySelector(`[data-key=${next}]`).focus()
  }
  return (
    <div role="radiogroup" aria-label="What is shown" className="hs-measures" data-small={small || undefined} onKeyDown={key}>
      {options.map(({ key: k, name, large, unit, under }) => (
        <Button key={k} variant="bare" role="radio" aria-checked={k === by} tabIndex={k === by ? 0 : -1} data-key={k} onClick={() => onBy(k)}>
          <span className="hs-name">{name}</span>
          <b>{large}{unit && <span> {unit}</span>}</b>
          <span className="hs-ever">{under}</span>
        </Button>
      ))}
    </div>
  )
}
