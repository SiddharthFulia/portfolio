// What a topic holds: its drawing, how many problems of each level and how many of them
// are solved, its parts and its lessons. The drawing goes through its steps once for each topic that is looked at.
import { Link } from 'react-router-dom'
import { BY_LEVEL } from 'virtual:algorithms/counts'
import { TOPICS_BY_SLUG } from '../../../components/algorithms/topics'
import { pathOf, sectionPath } from '../../entry.js'
import { LEVELS } from '../../sections.js'
import { Stair } from '../Practice'
import SectionPicture from '../SectionPicture'
import { namedParts, partPath } from './find.js'

export default function Preview({ s, levels, play }) {
  const parts = namedParts(s.id)
  // Many solved make long numbers, and then the card has no room for the stairs beside them.
  const signs = LEVELS.reduce((n, l, i) => n + (BY_LEVEL[s.id][i] ? `${levels?.[i] || ''}${BY_LEVEL[s.id][i]}`.length + (levels?.[i] > 0) : 0), 0)
  return (
    <div className="tp-hub-look" style={{ '--hue': s.hue }}>
      <Link to={sectionPath(s.id)} className="alg-picture" tabIndex={-1} aria-hidden><SectionPicture key={s.id} id={s.id} play={play} /></Link>
      <div key={s.id} className="tp-hub-look-text">
        <p className="tp-hub-look-title">{s.name}</p>
        <ul className="tp-hub-look-levels" data-long={signs > 9 || undefined}>{LEVELS.map((l, i) => BY_LEVEL[s.id][i] > 0 && <li key={l.id}><Link to={`${sectionPath(s.id)}?level=${l.path}`}><Stair id={l.id} /><span>{l.name}</span><span>{levels?.[i] > 0 && <b>{levels[i]}/</b>}{BY_LEVEL[s.id][i]}<span className="sr-only">{levels?.[i] > 0 ? ' solved' : ''}</span></span></Link></li>)}</ul>
        {parts.length ? (
          <ul className="tp-hub-look-parts">{parts.map((p) => <li key={p.id}><Link to={partPath(s.id, p.id)}>{p.title}<span>{p.count}</span></Link></li>)}</ul>
        ) : <p className="tp-hub-look-about">{s.about}</p>}
        <p className="tp-hub-look-lessons">{s.topics.length > 1 ? 'Lessons' : 'Lesson'}: {s.topics.map((t, i) => <span key={t}>{i > 0 && ', '}<Link to={pathOf(t)}>{TOPICS_BY_SLUG[t].title}</Link></span>)}</p>
      </div>
    </div>
  )
}
