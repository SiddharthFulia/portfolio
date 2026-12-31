// Problems as the lines of one list: solved or not, the name and what is asked, the
// level, and the time of the best solution.
import { memo } from 'react'
import { Link } from 'react-router-dom'
import { pathOf } from '../../entry.js'
import { Level, Mark, stayOf } from '../Practice'

const Line = memo(function Line({ p, done }) {
  return (
    <li>
      <Link to={pathOf(p.slug)} className="tp-row" data-stay={stayOf(p)}>
        <Mark done={done} />
        <span className="tp-name"><b>{p.title}</b><small>{p.about}</small></span>
        <Level id={p.level} />
        <code>{p.time}</code>
      </Link>
    </li>
  )
})

export default function Rows({ list, solved }) {
  return <ul className="tp-rows">{list.map((p) => <Line key={p.slug} p={p} done={!!solved[p.slug]} />)}</ul>
}
