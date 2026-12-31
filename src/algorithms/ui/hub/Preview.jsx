// What a topic holds: its drawing, how many problems of each level, its parts and its
// lessons. The drawing goes through its steps once for each topic that is looked at.
import { Link } from 'react-router-dom'
import { BY_LEVEL, BY_SECTION } from 'virtual:algorithms/counts'
import { TOPICS_BY_SLUG } from '../../../components/algorithms/topics'
import { pathOf, sectionPath } from '../../entry.js'
import { LEVELS } from '../../sections.js'
import SectionPicture from '../SectionPicture'
import { namedParts, partPath } from './find.js'

export default function Preview({ s, done, play }) {
  const parts = namedParts(s.id), n = BY_SECTION[s.id]
  return (
    <div className="tp-hub-look" style={{ '--hue': s.hue }}>
      <Link to={sectionPath(s.id)} className="alg-picture" tabIndex={-1} aria-hidden><SectionPicture key={s.id} id={s.id} play={play} /></Link>
      <div key={s.id} className="tp-hub-look-text">
        <p className="tp-hub-look-title">{s.name}</p>
        <p className="tp-hub-look-levels">{done > 0 && <span className="tp-hub-look-done">{done} of {n} solved</span>}{LEVELS.map((l, i) => BY_LEVEL[s.id][i] > 0 && <span key={l.id} style={{ '--hue': l.hue }}>{BY_LEVEL[s.id][i]} {l.id}</span>)}</p>
        {parts.length ? (
          <ul className="tp-hub-look-parts">{parts.map((p) => <li key={p.id}><Link to={partPath(s.id, p.id)}>{p.title}<span>{p.count}</span></Link></li>)}</ul>
        ) : <p className="tp-hub-look-about">{s.about}</p>}
        <p className="tp-hub-look-lessons">{s.topics.length > 1 ? 'Lessons' : 'Lesson'}: {s.topics.map((t, i) => <span key={t}>{i > 0 && ', '}<Link to={pathOf(t)}>{TOPICS_BY_SLUG[t].title}</Link></span>)}</p>
      </div>
    </div>
  )
}
