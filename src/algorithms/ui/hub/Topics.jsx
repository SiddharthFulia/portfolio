// The way into /algorithms: all topics on six shelves, one press away. Beside them,
// where a mouse and enough room are, stands what the topic under the pointer holds
// (Preview.jsx).
import { lazy, memo, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { BY_SECTION } from 'virtual:algorithms/counts'
import { useMedia } from '../../../components/swarm/lib/hooks'
import { sectionPath } from '../../entry.js'
import { FAMILIES, SECTION_BY_ID } from '../../sections.js'
import { moveIn } from './arrows.js'
import Sign from './Sign'
import './hub.css'

const Preview = lazy(() => import('./Preview'))
export const SHELVES = FAMILIES.map((f) => ({ ...f, topics: f.topics.filter((id) => BY_SECTION[id]).map((id) => SECTION_BY_ID[id]) })).filter((f) => f.topics.length)
const FIRST = SHELVES[0]?.topics[0]

// The shelves one after the other in n columns, the tallest as low as it can be. Not
// with the columns of CSS: in those a browser lays out every sign again in each frame.
const tall = (shelves) => shelves.reduce((n, f) => n + f.topics.length + 1.5, 0), tallest = (columns) => Math.max(...columns.map(tall))
const inColumns = (n, shelves = SHELVES) => (n === 1 || shelves.length <= 1 ? [shelves] : shelves.slice(1).map((_, i) => [shelves.slice(0, i + 1), ...inColumns(n - 1, shelves.slice(i + 1))]).reduce((a, b) => (tallest(b) < tallest(a) ? b : a)))
const COLUMNS = [1, 2, 3].map((n) => inColumns(n))

const Topic = memo(function Topic({ s, done }) {
  const n = BY_SECTION[s.id]
  return (
    <Link to={sectionPath(s.id)} className="tp-hub-topic" data-topic={s.id} data-stay={`topic-${s.id}`} style={{ '--hue': s.hue, '--done': done / n }}>
      <Sign id={s.id} />
      <span className="tp-hub-name">{s.name}</span>
      <span className="tp-hub-count">{done > 0 && <><b>{done}</b><span aria-hidden>/</span><span className="sr-only"> of </span></>}{n}<span className="sr-only">{done > 0 ? ' solved' : n === 1 ? ' problem' : ' problems'}</span></span>
    </Link>
  )
})

// On the way to the preview the pointer crosses other topics. While it heads there,
// inside the triangle between where it was and the edge of the preview, they wait.
const side = ([ax, ay], [bx, by], [px, py]) => (bx - ax) * (py - ay) - (by - ay) * (px - ax)
const heads = (from, to, box) => { const a = [box.left, box.top - 40], b = [box.left, box.bottom + 40]; return to[0] > from[0] && side(from, a, to) >= 0 && side(from, b, to) <= 0 }

/** done: { topic: how many are solved }, levels: { topic: [easy, medium, hard, very hard] } */
export default memo(function Topics({ done, levels }) {
  const roomy = useMedia('(min-width: 1180px) and (hover: hover)'), two = useMedia('(min-width: 640px)'), three = useMedia('(min-width: 800px)')
  const [shown, setShown] = useState(FIRST), [played, setPlayed] = useState(false)
  const from = useRef(null), later = useRef(0), waiting = useRef(null), look = useRef(null)
  const show = (id) => { if (id) { setShown(SECTION_BY_ID[id]); setPlayed(true) } }
  const stop = () => { clearTimeout(later.current); waiting.current = null }
  const wait = (id, ms) => { stop(); waiting.current = id; later.current = setTimeout(() => { stop(); show(id) }, ms) }
  const toLook = (at) => from.current && look.current && heads(from.current, at, look.current.getBoundingClientRect())
  const over = (e) => {
    if (!roomy || e.pointerType === 'touch') return
    const id = e.target.closest('[data-topic]')?.dataset.topic
    stop()
    if (!id || id === shown.id) return
    if (!e.movementX && !e.movementY) wait(id, 160) // the page moved under a resting pointer
    else if (toLook([e.clientX, e.clientY])) wait(id, 260)
    else show(id)
  }
  const move = (e) => {
    const at = [e.clientX, e.clientY]
    if (waiting.current && toLook(at)) wait(waiting.current, 260) // still on its way, however slowly
    from.current = at
  }
  useEffect(() => stop, [])
  return (
    <div className="tp-hub-index">
      <div className="tp-hub-shelves" onPointerOver={over} onPointerMove={move} onPointerLeave={stop} onFocus={(e) => roomy && e.target.matches(':focus-visible') && show(e.target.dataset.topic)} onKeyDown={moveIn}>
        {COLUMNS[three ? 2 : two ? 1 : 0].map((column) => (
          <div key={column[0].id}>
            {column.map((f) => (
              <section key={f.id} className="tp-hub-shelf" aria-labelledby={`shelf-${f.id}`}>
                <h2 id={`shelf-${f.id}`}>{f.name}</h2>
                <ul>{f.topics.map((s) => <li key={s.id}><Topic s={s} done={done[s.id] ?? 0} /></li>)}</ul>
              </section>
            ))}
          </div>
        ))}
      </div>
      {roomy && <div ref={look} className="tp-hub-beside"><Suspense fallback={null}><Preview s={shown} levels={levels[shown.id]} play={played} /></Suspense></div>}
    </div>
  )
})
