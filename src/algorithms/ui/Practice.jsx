// Problems to practise, grouped as Easy, Medium and Hard, each with a mark when it
// is solved. The same on the lesson pages, the section pages and the hub.
//
//   <Practice list={rows} />   rows as in virtual:algorithms/section/<id>
import { memo } from 'react'
import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { pathOf } from '../entry.js'
import { LEVELS, levelOf } from '../sections.js'
import { useProgress } from './progress'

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

export default function Practice({ list }) {
  const { solved } = useProgress()
  return (
    <div className="alg-practice">
      {LEVELS.map((l) => [l, list.filter((p) => p.level === l.id)]).filter(([, of]) => of.length).map(([l, of]) => {
        const done = of.filter((p) => solved[p.slug]).length
        return (
          <section key={l.id} aria-label={`${l.name} problems`} style={{ '--hue': l.hue }}>
            <h3><span className="alg-level">{l.name}</span><span className="alg-tally">{done ? `${done} of ${of.length} solved` : of.length}</span>{done > 0 && <Bar done={done} of={of.length} />}</h3>
            <ul>{of.map((p) => <li key={p.slug}><Row p={p} done={!!solved[p.slug]} note={p.about} /></li>)}</ul>
          </section>
        )
      })}
    </div>
  )
}
