// All topics on their shelves, the open one marked. It stands beside the topic and
// lesson pages and in the drawer. On a lesson page the lessons of the open topic
// stand below it.
//
//   <TopicList topic="arrays" />                    a topic page
//   <TopicList topic="arrays" lesson="arrays" />    a lesson page
//
// It has a scroll place of its own and moves nothing but itself. Tab reaches it
// once, at the open topic, and the arrow keys go through it.
import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen } from 'lucide-react'
import { TOPICS_BY_SLUG } from '../../../components/algorithms/topics'
import { still } from '../../../components/redesign/motion'
import { pathOf, sectionPath } from '../../entry.js'
import { fetchTopic, SHELVES, sizeOf, useDone } from './topics.js'

const STEP = { ArrowDown: 1, ArrowUp: -1 }
const OVER = 46, UNDER = 40 // what covers its upper end (the name of the shelf) and its lower one (the fade)
let kept = null // where the list beside the page was left, for the way back from a problem

// Measured in the list, not in the window: a shorter page moves the whole list for a moment.
const below = (box, el) => el.getBoundingClientRect().top - box.getBoundingClientRect().top
const topIn = (box, el) => below(box, el) + box.scrollTop
function bring(box, el, glide) {
  const top = topIn(box, el), low = top + el.offsetHeight + UNDER - box.clientHeight
  const to = top - OVER < box.scrollTop ? top - OVER : low > box.scrollTop ? low : null
  if (to !== null) box.scrollTo({ top: to, behavior: glide && !still() ? 'smooth' : 'instant' })
}

export default function TopicList({ topic, lesson, onGo, keep = false }) {
  const box = useRef(null), pressed = useRef(null), first = useRef(true)
  const done = useDone()
  const now = () => box.current.querySelector('[aria-current="page"]')

  useLayoutEffect(() => {
    const b = box.current, el = now()
    if (first.current) {
      first.current = false
      b.scrollTop = keep && kept !== null ? kept : el ? topIn(b, el) - b.clientHeight / 2 : 0
      if (el) bring(b, el)
      return
    }
    // The lessons of the topic before are gone: what was pressed stays under the pointer.
    const p = pressed.current
    pressed.current = null
    if (p?.el.isConnected) b.scrollTop += below(b, p.el) - p.top
    if (el) bring(b, el, true)
  }, [topic, lesson, keep])

  const go = (e) => { pressed.current = { el: e.currentTarget, top: below(box.current, e.currentTarget) }; onGo?.() }
  const onKeyDown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const all = [...box.current.querySelectorAll('a')], at = all.indexOf(document.activeElement)
    const next = STEP[e.key] ? all[at + STEP[e.key]] : e.key === 'Home' ? all[0] : e.key === 'End' ? all.at(-1) : null
    if (at < 0 || !(STEP[e.key] || next)) return
    e.preventDefault()
    if (!next) return
    next.focus({ preventScroll: true })
    bring(box.current, next)
  }
  const one = (here) => ({ 'aria-current': here ? 'page' : undefined, tabIndex: here ? 0 : -1, onClick: go })

  return (
    <nav ref={box} className="tp-list" aria-label="Topics" data-lenis-prevent onKeyDown={onKeyDown} onScroll={keep ? (e) => { kept = e.currentTarget.scrollTop } : undefined}>
      {SHELVES.map((shelf) => (
        <section key={shelf.id} aria-labelledby={`shelf-${shelf.id}`}>
          <h2 id={`shelf-${shelf.id}`}>{shelf.name}</h2>
          <ul>
            {shelf.topics.map((s) => {
              const open = s.id === topic, n = done[s.id], load = () => { fetchTopic(s.id).catch(() => {}) }
              return (
                <li key={s.id}>
                  <Link to={sectionPath(s.id)} {...one(open && !lesson)} className={`tp-topic ${open && !lesson ? 'mo-vt-topic' : ''}`} data-open={open || undefined} style={{ '--hue': s.hue }} onPointerEnter={load} onFocus={load}>
                    <span>{s.name}</span><small>{n ? <><span className="sr-only">{n} solved of </span><span aria-hidden>{n}/</span></> : null}{sizeOf(s)}<span className="sr-only"> problems</span></small>
                  </Link>
                  {open && lesson && (
                    <ul className="tp-lessons" aria-label={`Lessons on ${s.name}`}>
                      {s.topics.map((t) => <li key={t}><Link to={pathOf(t)} {...one(t === lesson)} className={t === lesson ? 'mo-vt-topic' : undefined}><BookOpen size={15} aria-hidden /><span>{TOPICS_BY_SLUG[t].title}</span></Link></li>)}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </nav>
  )
}
