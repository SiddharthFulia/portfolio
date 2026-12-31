// The lessons of a topic with their pictures, to begin with.
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { TOPICS_BY_SLUG } from '../../../components/algorithms/topics'
import { useSiteTheme } from '../../../components/redesign/theme'
import { pathOf } from '../../entry.js'

export default function Lessons({ topic }) {
  const theme = useSiteTheme() === 'light' ? 'light' : 'dark', n = topic.topics.length
  return (
    <section className="tp-learn" aria-labelledby="learn" data-n={n}>
      <h2 id="learn">Learn it first</h2>
      <ul>
        {topic.topics.map((id) => {
          const { title, summary, complexity } = TOPICS_BY_SLUG[id], file = `/media/algorithms-${id}.${theme}`
          return (
            <li key={id}>
              <Link to={pathOf(id)}>
                <span className="tp-shot" aria-hidden><img key={file} src={`${file}-400.webp`} alt="" width="400" height="250" decoding="async" draggable={false} onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} /></span>
                <span className="tp-lesson"><b>{title}</b>{n === 1 && <small>{summary}</small>}<code>{complexity}</code></span>
                <ArrowRight size={18} aria-hidden />
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
