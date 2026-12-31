// The pieces a list of problems is made of: the level, the mark when one is solved,
// how far somebody is, and a problem as a card. The lists of a topic are in
// topic/Rows.jsx.
import { memo } from 'react'
import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { pathOf } from '../entry.js'
import { levelOf } from '../sections.js'

export const Level = ({ id }) => <span className="alg-level" style={{ '--hue': levelOf(id).hue }}>{levelOf(id).name}</span>
export const Mark = ({ done }) => <span className="alg-mark" data-done={done || undefined}>{done && <Check size={14} strokeWidth={3} aria-hidden />}<span className="sr-only">{done ? 'Solved. ' : ''}</span></span>
export const Bar = ({ done, of }) => <span className="alg-done" aria-hidden style={{ '--part': of ? done / of : 0 }} />

/** Under this name the row is held in place when somebody comes back to it (motion/usePlace.js). */
export const stayOf = (p) => `problem-${p.slug}`
export const Row = memo(function Row({ p, done, note }) {
  return (
    <Link to={pathOf(p.slug)} className="alg-problem" data-stay={stayOf(p)}>
      <Mark done={done} />
      <span className="alg-problem-name"><b>{p.title}</b>{note && <small>{note}</small>}</span>
      <code>{p.time}</code>
    </Link>
  )
})
