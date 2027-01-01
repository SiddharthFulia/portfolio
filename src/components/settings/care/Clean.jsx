// Settings → Storage: what can go, in its row of the list, and the choice of several.
import { Checkbox } from 'antd'
import { CircleCheck } from 'lucide-react'
import { Button } from '../../ui'
import { beyond, markOf } from './unused'
import Copy from './Copy'
import Mark from './Mark'
import { ALONE, free, size } from './rules'
import './care.css'

//   alone  the title of the row says already what it is
//   care   { items, gone, chosen, choose(id, on), ask(items), busy }
//   over   the verdict the row itself carries already: a thing only has a mark of its own when it differs
export default function CleanLines({ items, care, alone = false, over = null }) {
  const { gone, chosen, choose, ask, busy } = care
  return (
    <ul className="cr-lines">
      {items.map((i) => {
        const mute = beyond(care, i), advice = i.advice ?? null, mark = advice && advice.verdict !== over ? markOf(advice) : null
        const short = alone && items.length === 1 && !i.what && ALONE[i.id], name = short ? <>{short}<span className="sr-only">: {i.label}</span></> : i.label
        if (gone.has(i.id)) return <li key={i.id}><p className="cr-gone"><CircleCheck aria-hidden size={17} /><span>{i.label}: cleaned. The size follows with the next measurement.</span></p></li>
        return (
          <li key={i.id}>
            <div className="cr-item">
              {i.can ? <Checkbox checked={chosen.has(i.id)} disabled={busy} onChange={(e) => choose(i.id, e.target.checked)}>{name}</Checkbox> : <span>{name}</span>}
              {i.can ? <Button className="cr-go" disabled={busy} aria-label={`${free([i])}: ${i.label}`} onClick={() => ask([i])}>{free([i])}</Button> : i.sizeBytes != null && <span className="cr-size">{size(i.sizeBytes)}</span>}
            </div>
            {mark && <p className="ad-under"><Mark mark={mark} /></p>}
            {i.can && ['look', 'keep'].includes(advice?.verdict) && advice.why && <p className="cr-why">{advice.why}</p>}
            {i.can && i.sizeBytes == null && <p className="cr-why">How much it frees is only known afterwards.</p>}
            {!i.can && !mute && <p className="cr-why">{i.why || 'This can\'t be cleaned right now.'}{!care.rights && i.command && ' Type this on the server:'}</p>}
            {!i.can && !care.rights && i.command && <Copy line={i.command} />}
          </li>
        )
      })}
    </ul>
  )
}
