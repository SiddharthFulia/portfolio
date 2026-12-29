// The keyboard of lookups. Every key opens its lookup; the ones that can answer
// what stands in the field are lit and take it along.
//
//   lit   Map of id -> inputs, null while nothing is asked
//   typed the visitor asked, not the example: phones then show the lit keys only
//   onHint(tool|null)  the pointer or the focus is on a key
import { memo } from 'react'
import { Link } from 'react-router-dom'
import { LibraryBig } from 'lucide-react'
import { Arrive } from '../redesign/motion'
import { hrefFor } from './tools'
import './osint.css'

function Key({ to, hue, icon: Icon, title, lit, onHint, id }) {
  return (
    <Link
      to={to} data-key={id} data-lit={lit ? '' : undefined} className="osint-key" style={{ '--hue': hue }}
      onPointerEnter={onHint && ((e) => e.pointerType === 'mouse' && onHint(id))} onFocus={onHint && (() => onHint(id))}
      onPointerLeave={onHint && (() => onHint(null))} onBlur={onHint && (() => onHint(null))}
    >
      <span aria-hidden className="osint-halo" />
      <span className="osint-cap">
        <span aria-hidden className="osint-lamp" />
        <Icon aria-hidden size={24} strokeWidth={1.75} />
        <b>{title}</b>
      </span>
    </Link>
  )
}

export default memo(function Board({ tools, lit, typed, more, onHint, label = 'Lookups' }) {
  return (
    <Arrive watch={tools}>
      <nav aria-label={label} className="osint-board" data-asked={lit ? '' : undefined} data-typed={lit && typed ? '' : undefined}>
        {tools.map((t) => <Key key={t.id} id={t.id} to={hrefFor(t.id, lit?.get(t.id))} hue={t.hue} icon={t.icon} title={t.title} lit={lit?.has(t.id)} onHint={onHint} />)}
        {more && <Key key="more" id="more" to={more.to} hue="var(--accent)" icon={LibraryBig} title={more.title} lit={more.lit} onHint={onHint} />}
      </nav>
    </Arrive>
  )
})
