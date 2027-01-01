// The window with the search of the library. It answers while somebody types: topics
// and their parts, problems, lessons. Arrow keys choose, Enter opens, Escape closes.
// A <dialog>, so the browser keeps the focus in it and gives it back.
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, BookOpen, History, Search as Glass, Shuffle, Star, X } from 'lucide-react'
import { BY_SECTION } from 'virtual:algorithms/counts'
import { Button } from '../../components/ui'
import { pathOf, sectionPath } from '../entry.js'
import { Level, Mark } from '../ui/Practice'
import { useProgress } from '../ui/progress'
import Sign from '../ui/hub/Sign'
import { calledAs, findLessons, findPlaces, findProblems, homeOf, loadToSearch, partPath, warm } from '../ui/hub/find.js'
import { many } from '../mine/words.js'
import { plain } from './engine.js'
import { surprise } from './surprise.js'

warm() // this file is fetched when somebody is on the way to the search
const PLACES = 3, PROBLEMS = 7, LESSONS = 2
const STEP = { ArrowDown: 1, ArrowUp: -1 }

const ofPlace = ({ key, s, part }) => ({ id: `place-${key.replace('/', '-')}`, to: part ? partPath(s.id, part.id) : sectionPath(s.id), sign: <Sign id={s.id} />, hue: s.hue, name: part ? part.title : s.name, about: part ? `${s.name}, ${many(part.count, 'problem')}` : many(BY_SECTION[s.id], 'problem') })
const ofProblem = (solved, query) => (p) => ({ id: `problem-${p.slug}`, to: pathOf(p.slug), sign: <Mark done={!!solved[p.slug]} />, name: p.title, about: [calledAs(p, query), homeOf(p)].filter(Boolean).join(' · '), level: p.level })
const ofLesson = (t) => ({ id: `lesson-${t.slug}`, to: pathOf(t.slug), sign: <BookOpen size={18} aria-hidden />, name: t.title, about: t.head })

/** What stands there before anything is typed. */
function ways({ last, solved, list }) {
  return [
    last && { id: 'way-last', to: pathOf(last.slug), sign: <ArrowRight size={18} aria-hidden />, name: last.title, about: 'Go on with it' },
    { id: 'way-chance', to: list ? null : '/algorithms?view=problems', pick: list && (() => pathOf(surprise(list, solved).slug)), sign: <Shuffle size={18} aria-hidden />, name: 'Surprise me', about: 'A question by chance that you have not solved' },
    { id: 'way-stars', to: '/algorithms?view=starred', sign: <Star size={18} aria-hidden />, name: 'Starred', about: 'The questions with your star' },
    { id: 'way-history', to: '/algorithms?view=history', sign: <History size={18} aria-hidden />, name: 'History', about: 'What you solved, tried and ran' },
  ].filter(Boolean)
}

export default function Search({ onClose }) {
  const box = useRef(null), field = useRef(null), hits = useRef(null), go = useNavigate()
  const [typed, setTyped] = useState(''), [at, setAt] = useState(0), [list, setList] = useState(null), [failed, setFailed] = useState(false)
  const query = useDeferredValue(typed).trim(), progress = useProgress()
  const { solved } = progress

  useLayoutEffect(() => { box.current.showModal(); field.current.focus() }, [])
  const load = () => { setFailed(false); loadToSearch().then(setList, () => setFailed(true)) }
  useEffect(load, [])
  // The page behind stays where it is: React listens to the wheel passively, which can't stop it.
  useEffect(() => {
    const el = box.current, stop = (e) => { if (!e.target.closest?.('.af-hits')) e.preventDefault() }
    el.addEventListener('wheel', stop, { passive: false })
    el.addEventListener('touchmove', stop, { passive: false })
    return () => { el.removeEventListener('wheel', stop); el.removeEventListener('touchmove', stop) }
  }, [])

  const { groups, total, near } = useMemo(() => {
    if (!query) return { groups: [{ name: null, rows: ways(progress.last || list ? { last: progress.last, solved: progress.solved, list } : { list }) }], total: 0 }
    const places = findPlaces(query), lessons = findLessons(query), found = list ? findProblems(list, query) : { hits: [], near: false }
    const first = places[0] && plain(places[0].part ? places[0].part.title : `${places[0].s.name} ${places[0].s.title}`).includes(plain(query))
    const topics = { name: 'Topics', rows: places.slice(0, PLACES).map(ofPlace) }, problems = { name: 'Problems', rows: found.hits.slice(0, PROBLEMS).map(ofProblem(solved, query)) }
    return { groups: [...(first ? [topics, problems] : [problems, topics]), { name: 'Lessons', rows: lessons.slice(0, LESSONS).map(ofLesson) }].filter((g) => g.rows.length), total: found.hits.length, near: found.near }
  }, [query, list, solved, progress.last, progress.solved])
  const all = total > PROBLEMS ? { id: 'all', to: `/algorithms?q=${encodeURIComponent(query)}`, sign: <Glass size={18} aria-hidden />, name: `All ${total.toLocaleString('en-US')} problems` } : null
  const rows = [...groups.flatMap((g) => g.rows), ...(all ? [all] : [])], now = Math.min(at, rows.length - 1)

  useLayoutEffect(() => { setAt(0); hits.current?.scrollTo(0, 0) }, [query])
  const close = () => box.current?.close()
  const open = (row) => { const to = row.pick ? row.pick() : row.to; close(); go(to) }
  const onKeyDown = (e) => {
    if (e.nativeEvent.isComposing || e.ctrlKey || e.metaKey || e.altKey) return
    if (STEP[e.key] && rows.length) {
      e.preventDefault()
      const to = (now + STEP[e.key] + rows.length) % rows.length
      setAt(to)
      hits.current.querySelectorAll('[role="option"]')[to]?.scrollIntoView({ block: 'nearest' })
    } else if (e.key === 'Enter' && rows[now]) { e.preventDefault(); open(rows[now]) }
  }

  let nth = -1
  const option = (row) => {
    const i = nth += 1
    return (
      <Link key={row.id} id={`af-${row.id}`} role="option" aria-selected={i === now} tabIndex={-1} to={row.to ?? '/algorithms'} className="af-hit" style={{ '--hue': row.hue }} onPointerMove={() => i !== now && setAt(i)}
        onClick={(e) => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); open(row) }}>
        <span className="af-sign">{row.sign}</span>
        <span className="af-name"><b>{row.name}</b>{row.about && <small>{row.about}</small>}</span>
        {row.level && <Level id={row.level} />}
      </Link>
    )
  }
  return createPortal(
    <dialog ref={box} className="af-window" aria-label="Search the library" data-lenis-prevent onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) close() }}>
      <div className="af-panel">
        <div className="af-top">
          <Glass size={20} aria-hidden />
          <input ref={field} type="text" role="combobox" aria-expanded={rows.length > 0} aria-controls="af-hits" aria-activedescendant={rows[now] ? `af-${rows[now].id}` : undefined} aria-autocomplete="list" aria-label="Search problems, topics and lessons" placeholder="Two sum, binary search, graphs" autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="go" value={typed} onChange={(e) => setTyped(e.target.value)} onKeyDown={onKeyDown} />
          <Button variant="bare" className="af-close" aria-label="Close the search" onClick={close}><X size={20} aria-hidden /></Button>
        </div>
        <div ref={hits} id="af-hits" role="listbox" aria-label={query ? 'What was found' : 'Ways to go on'} className="af-hits">
          {near && <p className="af-note" role="presentation">Nothing has all of these words. These come close.</p>}
          {groups.map((g) => <div key={g.name ?? 'ways'} role="group" aria-label={g.name ?? undefined}>{g.name && <p className="af-group" aria-hidden>{g.name}</p>}{g.rows.map(option)}</div>)}
          {all && option(all)}
          {query && !list && !failed && <p className="af-note">Loading the problems</p>}
          {failed && <div className="af-note"><p>The problems could not be loaded.</p><Button className="!min-h-[44px]" onClick={load}>Try again</Button></div>}
          {query && list && !rows.length && <p className="af-note">Nothing here is called “{query}”. Try one word of it, or a topic such as trees.</p>}
        </div>
        <p className="sr-only" role="status">{query && list ? (rows.length ? `${many(total, 'problem')} found` : 'Nothing found') : ''}</p>
      </div>
    </dialog>, document.body)
}
