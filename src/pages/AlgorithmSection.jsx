// /algorithms/problems/<topic>: one topic with everything about it. Its lessons to
// begin with, then its problems in parts. The list of all topics beside it belongs to
// the frame (AlgorithmsShell.jsx).
//
// ?part= and ?level= say what is chosen. Choosing changes the list where it is: the
// page never moves for it, and the list keeps the height of a window at least, so that
// what is below does not come up.
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Button } from '../components/ui'
import { play } from '../components/redesign/motion/play'
import { sectionPath, sectionPlace } from '../algorithms/entry.js'
import { LEVELS } from '../algorithms/sections.js'
import { Bar } from '../algorithms/ui/Practice'
import { useProgress } from '../algorithms/ui/progress'
import Choice from '../algorithms/ui/topic/Choice'
import Lessons from '../algorithms/ui/topic/Lessons'
import Rows from '../algorithms/ui/topic/Rows'
import { around, topicOf, useTopic } from '../algorithms/ui/topic/topics.js'
import { itemHead } from '../data/heads'
import { putHead } from '../lib/pageHead'

const ALL = 'all'
const solvedOf = (rows, solved) => rows.filter((p) => solved[p.slug]).length

/** What is chosen, from the address. Back leads from a part to all of them again. */
function useChosen(parts) {
  const [search, setSearch] = useSearchParams()
  const named = (key, list) => (list.some((x) => x.id === search.get(key)) ? search.get(key) : ALL)
  const part = named('part', parts), level = named('level', LEVELS)
  const put = (key, id, replace) => setSearch(() => {
    const now = new URLSearchParams(window.location.search)
    if (id === ALL) now.delete(key); else now.set(key, id)
    return now
  }, { replace, preventScrollReset: true })
  return { part, level, setPart: (id) => { if (id !== part) put('part', id, part !== ALL) }, setLevel: (id) => { if (id !== level) put('level', id, true) } }
}

function Problems({ topic, list, parts }) {
  const { solved } = useProgress(), done = solvedOf(list, solved)
  const { part, level, setPart, setLevel } = useChosen(parts)
  const box = useRef(null), shown = useRef(`${part} ${level}`)

  const fits = (p) => level === ALL || p.level === level
  const inPart = part === ALL ? list : parts.find((x) => x.id === part).rows
  const onShow = useMemo(() => parts.filter((x) => part === ALL || x.id === part).map((x) => ({ ...x, all: x.rows, rows: x.rows.filter((p) => level === ALL || p.level === level) })).filter((x) => x.rows.length), [parts, part, level])
  const levels = LEVELS.filter((l) => list.some((p) => p.level === l.id))

  useLayoutEffect(() => {
    if (shown.current === `${part} ${level}`) return
    shown.current = `${part} ${level}`
    play(box.current, [{ opacity: 0.2 }, { opacity: 1 }], { duration: 220 })
  }, [part, level])

  return (
    <section aria-label={`Problems in ${topic.name}`}>
      {parts.length > 1 && <Choice label="Parts of the topic" value={part} onChange={setPart} options={[{ id: ALL, name: 'All', count: list.filter(fits).length }, ...parts.map((x) => ({ id: x.id, name: x.title, count: x.rows.filter(fits).length }))]} />}
      <div className="tp-levels">
        {levels.length > 1 && <Choice small label="Level" value={level} onChange={setLevel} options={[{ id: ALL, name: 'All levels', count: inPart.length }, ...levels.map((l) => ({ ...l, count: inPart.filter((p) => p.level === l.id).length }))]} />}
        {done > 0 && <p className="tp-done"><span>{done} of {list.length} solved</span><Bar done={done} of={list.length} /></p>}
      </div>
      <div ref={box} className="tp-parts" aria-live="off">
        {onShow.map((x) => {
          const n = solvedOf(x.all, solved)
          return (
            <section key={x.id} aria-labelledby={`part-${x.id}`}>
              <div className="tp-part">
                <h2 id={`part-${x.id}`}>{x.title}</h2>
                {x.about && <p>{x.about}</p>}
                {n > 0 && <span className="tp-tally">{n} of {x.all.length} solved</span>}
              </div>
              <Rows list={x.rows} solved={solved} />
            </section>
          )
        })}
        {!onShow.length && <div className="tp-none"><p>No {level} problem in this part.</p><Button className="!min-h-[44px]" onClick={() => setLevel(ALL)}>Show all levels</Button></div>}
      </div>
    </section>
  )
}

export default function AlgorithmSection() {
  const topic = topicOf(useParams().section) // the frame has made sure that there is one
  const all = useTopic(topic.id), { before, after } = around(topic)
  const cut = topic.name.lastIndexOf(' ') + 1
  useEffect(() => putHead(itemHead(sectionPlace(topic))), [topic])

  return (
    <div className="tp-page">
      <header className="tp-head">
        <div>
          <h1 className="text-title"><span className="mo-vt-title">{topic.name.slice(0, cut)}<span className="serif-accent text-grad">{topic.name.slice(cut)}</span></span></h1>
          <p className="tp-intro">{topic.intro}</p>
        </div>
        <Lessons topic={topic} />
      </header>
      {all?.error ? <p className="tp-none">The problems could not be loaded. Check the connection and load the page again.</p>
        : all ? <Problems key={topic.id} topic={topic} {...all} />
          : <div className="tp-wait" data-page-boot />}
      <nav className="alg-next" aria-label="Other topics">
        {before ? <Link to={sectionPath(before.id)}><ArrowLeft size={20} aria-hidden /><span><small>Before this</small>{before.name}</span></Link> : <span />}
        {after && <Link to={sectionPath(after.id)}><span><small>Next</small>{after.name}</span><ArrowRight size={20} aria-hidden /></Link>}
      </nav>
    </div>
  )
}
