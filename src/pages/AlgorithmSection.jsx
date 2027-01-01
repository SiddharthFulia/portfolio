// /algorithms/problems/<topic>: one topic with everything about it. Its lessons to
// begin with, then its problems from easy to very hard, each level with how much of it is
// solved. A part of the topic and some of the levels can be chosen. The list of all
// topics beside it belongs to the frame (AlgorithmsShell.jsx).
//
// ?part= and ?level=easy,hard say what is chosen. Choosing changes the list where it is: the
// page never moves for it, and the list keeps the height of a window at least, so that
// what is below does not come up.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Button } from '../components/ui'
import { play } from '../components/redesign/motion/play'
import { heldIn } from '../components/redesign/motion/usePlace'
import { sectionPath, sectionPlace } from '../algorithms/entry.js'
import { LEVELS, levelOf } from '../algorithms/sections.js'
import { Stair, stayOf } from '../algorithms/ui/Practice'
import { useProgress } from '../algorithms/ui/progress'
import Levels from '../algorithms/ui/set/Levels'
import { read } from '../algorithms/ui/set/select.js'
import Choice from '../algorithms/ui/topic/Choice'
import Lessons from '../algorithms/ui/topic/Lessons'
import Rows from '../algorithms/ui/topic/Rows'
import { around, topicOf, useTopic } from '../algorithms/ui/topic/topics.js'
import { itemHead } from '../data/heads'
import { putHead } from '../lib/pageHead'

const ALL = 'all'
// How many of a level stand there at first: with all levels in sight the next one has to
// be near, with only one chosen it may be a screen full.
const FEW = 6, MORE = 15

/** What is chosen, from the address. Back leads from a part to all of them again. */
function useChosen(parts) {
  const [search, setSearch] = useSearchParams()
  const part = parts.some((x) => x.id === search.get('part')) ? search.get('part') : ALL, { levels } = read(search)
  const go = (change, replace) => setSearch(() => { const now = new URLSearchParams(window.location.search); change(now); return now }, { replace, preventScrollReset: true })
  return {
    part, levels,
    setPart: (id) => { if (id !== part) go((now) => (id === ALL ? now.delete('part') : now.set('part', id)), part !== ALL) },
    setLevels: (list) => go((now) => (list.length ? now.set('level', list.join(',')) : now.delete('level')), true),
  }
}

// One level of what is chosen. Whoever comes back from a problem further down finds it open.
function OfLevel({ l, rows, solved, most }) {
  const { key } = useLocation(), [open, setOpen] = useState(() => { const held = heldIn(key); return !!held && rows.findIndex((p) => stayOf(p) === held) >= most })
  const box = useRef(null), first = useRef(false)
  const done = rows.reduce((n, p) => n + !!solved[p.slug], 0), cut = !open && rows.length > most + 2
  // The focus goes on at the first row that has come, for those who use keys.
  useLayoutEffect(() => { if (first.current) { first.current = false; box.current.querySelectorAll('.tp-row')[most]?.focus({ preventScroll: true }) } }, [open, most])
  return (
    <section ref={box} aria-labelledby={`level-${l.path}`}>
      <h2 id={`level-${l.path}`} className="as-group"><Stair id={l.id} />{l.name}<small>{done > 0 ? `${done} of ${rows.length} solved` : rows.length}</small></h2>
      <Rows list={cut ? rows.slice(0, most) : rows} solved={solved} plain />
      {cut && <Button className="tp-rest !min-h-[44px]" onClick={() => { first.current = true; setOpen(true) }}>Show all {rows.length} {l.name.toLowerCase()} problems</Button>}
    </section>
  )
}

function Problems({ topic, list, parts }) {
  const { solved } = useProgress(), { part, levels, setPart, setLevels } = useChosen(parts)
  const box = useRef(null), now = `${part} ${levels}`, shown = useRef(now)
  const fits = (p) => !levels.length || levels.includes(levelOf(p.level).path)
  const open = parts.find((x) => x.id === part), inPart = open ? open.rows : list
  const groups = useMemo(() => LEVELS.map((l) => ({ l, rows: inPart.filter((p) => p.level === l.id) })).filter(({ l, rows }) => rows.length && (!levels.length || levels.includes(l.path))), [inPart, levels.join()]) // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    if (shown.current === now) return
    shown.current = now
    play(box.current, [{ opacity: 0.2 }, { opacity: 1 }], { duration: 220 })
  }, [now])

  return (
    <section aria-label={`Problems in ${topic.name}`}>
      <Levels rows={inPart} solved={solved} value={levels} onChange={setLevels} />
      {parts.length > 1 && <Choice label="Parts of the topic" value={part} onChange={setPart} options={[{ id: ALL, name: 'All parts', count: list.filter(fits).length }, ...parts.map((x) => ({ id: x.id, name: x.title, count: x.rows.filter(fits).length }))]} />}
      <div ref={box} className="tp-parts" aria-live="off">
        {open?.about && <p className="tp-part-about">{open.about}</p>}
        {groups.map(({ l, rows }) => <OfLevel key={`${part} ${l.id}`} l={l} rows={rows} solved={solved} most={groups.length > 1 ? FEW : MORE} />)}
        {!groups.length && <div className="tp-none"><p>{levels.length === 1 ? `No ${LEVELS.find((l) => l.path === levels[0]).name.toLowerCase()} problem here.` : 'No problem of these levels here.'}</p><Button className="!min-h-[44px]" onClick={() => setLevels([])}>Show all levels</Button></div>}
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
