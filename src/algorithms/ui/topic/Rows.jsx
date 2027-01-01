// Problems as the lines of one list: solved or not, the name and what is asked, the
// level, the time of the best solution, and the star. The star stands beside the link
// and not inside it, so a press on it never opens the problem.
import { memo } from 'react'
import { Link } from 'react-router-dom'
import { pathOf } from '../../entry.js'
import Star from '../../mine/Star'
import { Level, Mark, stayOf } from '../Practice'

const Line = memo(function Line({ p, note, done, plain }) {
  return (
    <li className="tp-line">
      <Link to={pathOf(p.slug)} className="tp-row" data-stay={stayOf(p)}>
        <Mark done={done} />
        <span className="tp-name"><b>{p.title}</b><small>{note}</small></span>
        {!plain && <Level id={p.level} />}
        <code>{p.time}</code>
      </Link>
      <Star slug={p.slug} title={p.title} small />
    </li>
  )
})

/** noteOf: what stands under the name, else the sentence of the problem. plain: all of one level, which stands above them. */
export default function Rows({ list, solved, noteOf, plain = false }) {
  return <ul className="tp-rows" data-plain={plain || undefined}>{list.map((p) => <Line key={p.slug} p={p} note={noteOf ? noteOf(p) : p.about} done={!!solved[p.slug]} plain={plain} />)}</ul>
}
