// /algorithms/<slug>: one problem of the library, as a place to work. Everything on it
// comes from one file in src/algorithms/problems.
//
// From 1000 px it is a desk: on the left the question with its moving picture, the
// hints, the solutions and why they work, on the right the editor with its tests. Each
// half scrolls on its own, and the bar between them can be moved. The desk can fill the
// whole window, and whoever wants to read has everything on one long page instead. On
// phones and tablets question and code are two sides one switches between.
//
// All of this is one tree of elements (`data-view`), and the editor stays in its place in
// it, so nothing that was typed or is running is lost when the view changes.
import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowLeft, ArrowRight, BookOpen, Code2, Columns2, FileText, Lightbulb, Maximize2, Minimize2 } from 'lucide-react'
import { Button } from '../components/ui'
import { PageBoot } from '../components/loaders'
import { still } from '../components/redesign/motion'
import { useMedia } from '../components/swarm/lib/hooks'
import { TOPICS_BY_SLUG } from '../components/algorithms/topics'
import { loadProblem } from '../algorithms/data.js'
import { pathOf, problemPlace, sectionPath } from '../algorithms/entry.js'
import { SECTION_BY_ID } from '../algorithms/sections.js'
import { languageOf } from '../algorithms/code/languages.js'
import { spoken } from '../algorithms/code/spoken.js'
import SearchKey from '../algorithms/find/SearchKey'
import Star from '../algorithms/mine/Star'
import { keepRun, useMine } from '../algorithms/mine/store.js'
import { limitNote, limitSaid } from '../algorithms/run/limits.js'
import { runSteps } from '../algorithms/scene/run.js'
import { spell } from '../algorithms/scene/words.js'
import { USUAL, deskNow, keepDesk, markOpen, wasOpened } from '../algorithms/ui/desk.js'
import Divider from '../algorithms/ui/Divider'
import Panel from '../algorithms/ui/Panel'
import { Level, Row } from '../algorithms/ui/Practice'
import Rich, { Paragraphs } from '../algorithms/ui/Rich'
import Solutions, { Compare, Given, Walk, Why, useWalk } from '../algorithms/ui/Solutions'
import Stage from '../algorithms/ui/Stage'
import Tabs from '../algorithms/ui/Tabs'
import TopicDrawer from '../algorithms/ui/topic/TopicDrawer'
import { usePlayer } from '../algorithms/ui/usePlayer'
import { useKeyboard } from '../algorithms/ui/useKeyboard'
import { chooseLang, langNow, markOpened, useProgress } from '../algorithms/ui/progress'
import { useLanguages } from '../algorithms/ui/useLanguages.js'
import { itemHead } from '../data/heads'
import { putHead } from '../lib/pageHead'
import '../styles/bench.css'
import '../styles/topics.css'
import '../algorithms/ui/library.css'
import '../algorithms/ui/desk.css'
import '../algorithms/ui/topic/topic.css'

const NotFound = lazy(() => import('./NotFound'))
const MyRuns = lazy(() => import('../algorithms/mine/MyRuns').catch(() => ({ default: () => <p role="alert">Your runs can’t be shown right now. Load the page again to see them.</p> })))

function Asked({ problem }) {
  const { frames } = useMemo(() => runSteps(problem.asks, problem.examples[0].in), [problem])
  return <Stage player={usePlayer(frames, { auto: true })} views={problem.asks.views} />
}

function Hints({ hints, open, onOpen }) {
  return (
    <ol className="alg-hints">
      {hints.map((h, i) => (
        <li key={i} data-open={i < open || undefined}>
          {i < open
            ? <><b>Hint {i + 1}</b><p><Rich>{h}</Rich></p></>
            : <Button variant="bare" disabled={i > open} onClick={() => onOpen(i + 1)}><Lightbulb size={19} aria-hidden /><span><b>Hint {i + 1}</b><small>{i > open ? `After hint ${i}` : 'Show it'}</small></span></Button>}
        </li>
      ))}
    </ol>
  )
}

const into = (id) => {
  const el = document.getElementById(id)
  el.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' })
  el.focus({ preventScroll: true })
}
const SOME = ['', 'One solution', 'Two solutions', 'Three solutions', 'Four solutions', 'Five solutions', 'Six solutions']
const paneOf = (key) => `pane-${key}`

function Page({ problem, part, related, before, after }) {
  const { slug, title } = problem, section = SECTION_BY_ID[problem.section]
  const { solved } = useProgress(), { state } = useLocation()
  const [search, setSearch] = useSearchParams()
  const page = useRef(null), body = useRef(null), editor = useRef(null)

  // ?way= and ?lang= name what is open. Code never travels in an address.
  const asked = search.get('way'), [wayId, setWayId] = useState(asked)
  const at = problem.approaches.find((a) => a.id === wayId) ?? problem.approaches[0]
  const langs = useLanguages(), known = (id) => (langs.some((l) => l.id === id && !l.soon) ? id : null)
  const lang = known(search.get('lang')) ?? known(langNow()) ?? 'python'
  const put = useCallback((name, value) => setSearch((s) => { const n = new URLSearchParams(s); if (value === null) n.delete(name); else n.set(name, value); return n }, { replace: true, preventScrollReset: true }), [setSearch])
  const onLang = useCallback((id) => { chooseLang(id); put('lang', id) }, [put])
  const onWay = useCallback((id) => { setWayId(id); put('way', id) }, [put])

  const roomy = useMedia('(min-width: 1000px)')
  const [chosen, setChosen] = useState(() => deskNow().view), [side, setSide] = useState('read')
  const desk = roomy && chosen === 'desk', view = desk ? 'desk' : roomy ? 'read' : side
  const coding = desk || view === 'code'
  const [full, setFull] = useState(false), whole = desk && full
  const [split, setSplit] = useState(() => deskNow().split)
  const [tab, setTab] = useState(asked ? 'solution' : 'question')
  const [right, setRight] = useState('given'), [beside, setBeside] = useState(false)
  const [hints, setHints] = useState(0), [typing, setTyping] = useState(false)
  const [given, setGiven] = useState(() => (state?.given?.code ? { ...state.given } : null))

  // Whoever has seen a solution may see what is in the hidden tests too.
  const [opened, setOpened] = useState(() => wasOpened(slug)), open = opened || !!solved[slug]
  const reveal = useCallback(() => { markOpen(slug); setOpened(true) }, [slug])
  const inSolution = desk && tab === 'solution', showGiven = inSolution && right === 'given'
  const walk = useWalk(problem, at, lang, !desk || tab === 'solution')
  useEffect(() => { if (inSolution) reveal() }, [inSolution, reveal])

  /* ── From one place to another ── */
  const tops = useRef({}), goal = useRef(asked ? 'solutions' : null)
  const go = useCallback((next) => {
    tops.current[tab] = body.current.scrollTop
    setTab(next)
    if (next !== 'solution' && next !== 'why') put('way', null)
  }, [tab, put])
  useLayoutEffect(() => { if (desk) body.current.scrollTop = tab === 'solution' ? 0 : tops.current[tab] ?? 0 }, [tab, desk])
  const choose = (next, to) => { goal.current = to; setChosen(next); keepDesk({ view: next }); if (next === 'read') setFull(false) }
  const turn = (next, to) => { goal.current = to; if (next === 'code') tops.current.page = window.scrollY; setTyping(false); setSide(next) }
  useLayoutEffect(() => {
    const to = goal.current
    goal.current = null
    if (view === 'read' && to === 'solutions') document.getElementById('solutions').scrollIntoView({ block: 'start', behavior: 'instant' })
    else if (view === 'read' && to === 'back') window.scrollTo({ top: tops.current.page ?? 0, behavior: 'instant' })
    else if (to) window.scrollTo({ top: 0, behavior: 'instant' })
    if (to === 'editor') editor.current?.focus()
  }, [view])
  // On the page to read, the solution counts as opened when its code comes into sight.
  useEffect(() => {
    const el = view === 'read' && !opened && page.current.querySelector('.alg-bench')
    if (!el) return undefined
    const see = new IntersectionObserver((news) => { if (news.at(-1).isIntersecting) reveal() }, { rootMargin: '0px 0px -40% 0px' })
    see.observe(el)
    return () => see.disconnect()
  }, [view, opened, reveal])
  // A link to another approach of the same problem.
  useEffect(() => { if (asked && asked !== wayId) { setWayId(asked); setTab('solution') } }, [asked]) // eslint-disable-line react-hooks/exhaustive-deps

  const toSolution = useCallback(() => {
    if (desk) { setRight('given'); setBeside(false); go('solution') } else if (view === 'code') turn('read', 'solutions')
    else into('solutions')
  }, [desk, view, go])
  const onOpen = useCallback((code, id, version) => {
    if (id !== lang) onLang(id)
    setGiven({ code, lang: id, version })
    if (desk) { if (right !== 'mine') setRight('mine') } else if (roomy) choose('desk', 'editor'); else turn('code', 'top')
  }, [lang, onLang, desk, roomy, right])

  const { tried, solved: kept, fresh } = useMine(), hasRuns = slug in tried || slug in kept || fresh.some((r) => r.slug === slug)
  const onRan = useCallback((result, code) => keepRun(slug, result, code), [slug])
  const onRunOpen = useCallback(({ lang: l, version, code }) => onOpen(code, l, version), [onOpen])

  /* ── The whole window, and its keys ── */
  useEffect(() => {
    if (!desk) return undefined
    const onKey = (e) => {
      if (e.defaultPrevented || e.isComposing || document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')) return
      const field = /^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable
      const key = (e.key === 'Enter' && e.altKey) || (!field && /^f$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey)
      if (key) { e.preventDefault(); setFull((f) => !f) } else if (e.key === 'Escape' && full) { e.preventDefault(); setFull(false) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [desk, full])
  useEffect(() => {
    if (!whole && view !== 'code') return undefined
    const root = document.documentElement, was = root.style.overflow
    root.style.overflow = 'hidden'
    return () => { root.style.overflow = was }
  }, [whole, view])
  const coarse = useMedia('(pointer: coarse)'), onTyping = useCallback((is) => setTyping(is), [])
  useKeyboard(page, coarse && coding)

  useEffect(() => { markOpened({ slug, title }) }, [slug, title])
  useEffect(() => putHead(itemHead(problemPlace(problem))), [problem])

  /* ── The parts ── */
  const tabs = [
    { key: 'question', label: 'Question' },
    { key: 'hints', label: 'Hints', mark: hints > 0 && <small>{hints} of {problem.hints.length}</small> },
    { key: 'solution', label: problem.approaches.length > 1 ? 'Solutions' : 'Solution' },
    { key: 'why', label: 'Why it works' },
    { key: 'runs', label: 'My runs' },
  ]
  // In the desk a panel with its tab, on the page to read a section like any other.
  const pane = (key) => (desk ? { id: paneOf(key), role: 'tabpanel', 'aria-labelledby': `tab-${paneOf(key)}-${key}`, hidden: tab !== key, 'data-pane-of': key } : { id: paneOf(key), 'data-pane-of': key })
  const sides = (
    <div className="alg-sides" role="group" aria-label="Question or code">
      <Button variant="bare" aria-pressed={view === 'read'} onClick={() => view !== 'read' && turn('read', 'back')}><FileText size={18} aria-hidden />Question</Button>
      <Button variant="bare" aria-pressed={view === 'code'} onClick={() => view !== 'code' && turn('code')}><Code2 size={18} aria-hidden />Code</Button>
    </div>
  )
  const halves = inSolution && (
    <div className="alg-sides" role="group" aria-label="Which code">
      <Button variant="bare" aria-pressed={right === 'given'} onClick={() => { setRight('given'); setBeside(false) }}>Solution</Button>
      <Button variant="bare" aria-pressed={right === 'mine'} onClick={() => setRight('mine')}>My code</Button>
    </div>
  )
  const cut = title.lastIndexOf(' ') + 1
  // "k-th" stays on one line.
  const front = title.slice(0, cut).split(/(\b\w-\w+)/).map((t, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{t}</span> : t))
  const rest = (
    <>
      <section aria-labelledby="mistakes" className="alg-part alg-two">
        <h2 id="mistakes" className="text-h2 font-semibold">Common mistakes</h2>
        <div className="alg-list">{problem.mistakes.map((m) => <div key={m.title}><h3><Rich>{m.title}</Rich></h3><p><Rich>{m.text}</Rich></p>{m.shows && <p>An input that shows it: <code>{spoken(problem, m.shows)}</code></p>}</div>)}</div>
      </section>
      <section aria-labelledby="questions" className="alg-part alg-two">
        <h2 id="questions" className="text-h2 font-semibold">Questions and answers</h2>
        <div className="alg-list">{problem.questions.map((q) => <div key={q.q}><h3><Rich>{q.q}</Rich></h3><p><Rich>{q.a}</Rich></p></div>)}</div>
      </section>
      <section aria-labelledby="related" className="alg-part alg-two">
        <h2 id="related" className="text-h2 font-semibold">Go on with</h2>
        <div>
          <ul className="alg-related">{related.map((p) => <li key={p.slug}><Row p={p} done={!!solved[p.slug]} note={p.about} /></li>)}</ul>
          {problem.topics?.length > 0 && <p className="alg-lessons">Lessons on what it is built on: {problem.topics.map((t, i) => <span key={t}>{i > 0 && ', '}<Link to={pathOf(t)}>{TOPICS_BY_SLUG[t].title}</Link></span>)}</p>}
        </div>
      </section>
    </>
  )

  return (
    <div ref={page} className="bench alg-page page-top min-h-screen overflow-x-clip bg-bg pb-24 text-ink-1" data-view={view} data-full={whole || undefined} data-typing={(typing && coarse && coding) || undefined}>
      <div className="alg-wrap mx-auto max-w-[88rem] px-4 sm:px-6">
        <div className="alg-top" hidden={view === 'code'}>
          <div className="tp-crumbs">
            <nav aria-label="Breadcrumb" className="alg-trail">
              <Link to="/algorithms"><ArrowLeft size={17} aria-hidden /> All topics</Link>
              <Link to={sectionPath(section.id)}>{section.name}</Link>
              {part.id !== 'more' && <Link to={`${sectionPath(section.id)}?part=${part.id}`}>{part.title}</Link>}
            </nav>
            <TopicDrawer topic={section.id} name="Other topics" />
          </div>
          <header className="alg-head">
            <h1 className="text-title xl:text-h1" title={desk ? title : undefined}>{front}<span className="serif-accent text-grad">{title.slice(cut)}</span></h1>
            <p className="mt-5 max-w-[60ch] text-body text-ink-2">{problem.about}</p>
            {problem.known?.length > 0 && <p className="mt-2 text-ink-2">Also known as <b className="font-semibold text-ink-1">{problem.known.join(', ')}</b></p>}
            <div className="alg-facts">
              <Level id={problem.level} />
              <span className="alg-given-limits" title={`${languageOf(lang).name}: ${limitNote(problem, lang)}`}>{limitSaid(problem, lang)}</span>
              {solved[slug] && <span className="alg-solved">Solved</span>}
              <Star slug={slug} title={title} />
              <span className="alg-tags">{problem.tags.join(', ')}</span>
              <div className="alg-acts">
                <SearchKey />
                {!desk && <a href="#solutions" onClick={(e) => { e.preventDefault(); into('solutions') }} className="alg-jump">To the solutions <ArrowDown size={17} aria-hidden /></a>}
                {desk && (
                  <nav className="alg-near" aria-label={`More in ${section.name}`}>
                    {before && <Link to={pathOf(before.slug)} title={`Before this: ${before.title}`} aria-label={`Before this: ${before.title}`}><ArrowLeft size={19} aria-hidden /></Link>}
                    {after && <Link to={pathOf(after.slug)} title={`Next: ${after.title}`} aria-label={`Next: ${after.title}`}><ArrowRight size={19} aria-hidden /></Link>}
                  </nav>
                )}
                {roomy && <Button className="!min-h-[44px]" icon={desk ? <BookOpen size={17} /> : <Columns2 size={17} />} onClick={() => choose(desk ? 'read' : 'desk', 'top')}>{desk ? 'Reading view' : 'Work side by side'}</Button>}
                {desk && <Button className="!h-11 !min-h-[44px] !w-11 !min-w-0 !p-0" icon={whole ? <Minimize2 size={18} /> : <Maximize2 size={18} />} aria-label={whole ? 'Leave full screen' : 'Full screen'} aria-pressed={whole} title={whole ? 'Leave full screen (Escape)' : 'Full screen (F)'} onClick={() => setFull(!full)} />}
              </div>
            </div>
          </header>
        </div>

        <div className="alg-desk" style={{ '--split': split }}>
          <div className="alg-pane alg-asks" hidden={view === 'code'}>
            {desk && <Tabs label="Parts of the problem" className="alg-parts" options={tabs} value={tab} onChange={go} panel={paneOf} />}
            <div ref={body} className="alg-body" data-pane={desk || undefined} data-still={inSolution || undefined} data-lenis-prevent={desk || undefined} tabIndex={desk && !inSolution ? 0 : undefined}>
              <div {...pane('question')}>
                <section aria-labelledby="question" className="alg-part alg-question">
                  <div>
                    <h2 id="question" className="text-h2 font-semibold">The question</h2>
                    <div className="topic-prose mt-5"><Paragraphs of={problem.task} /></div>
                    <h3 className="alg-sub">Limits</h3>
                    <ul className="alg-limits">{problem.limits.map((l) => <li key={l.is}><b><Rich>{l.is}</Rich></b>{l.so && <span><Rich>{l.so}</Rich></span>}</li>)}</ul>
                  </div>
                  <Asked problem={problem} />
                </section>
                <section aria-label="Samples" className="alg-samples">
                  {problem.examples.map((e, i) => (
                    <figure key={i}>
                      <figcaption>Sample {i + 1}</figcaption>
                      <dl><div><dt>Input</dt><dd>{spoken(problem, e.in)}</dd></div><div><dt>Output</dt><dd>{spell(e.out)}</dd></div></dl>
                      <p><Rich>{e.why}</Rich></p>
                    </figure>
                  ))}
                </section>
                {problem.sections?.length > 0 && <p className="alg-lessons">This question also belongs to {problem.sections.map((id, i, all) => <span key={id}>{i > 0 && (i === all.length - 1 ? ' and ' : ', ')}<Link to={sectionPath(id)}>{SECTION_BY_ID[id].name}</Link></span>)}.</p>}
              </div>

              <section {...pane('hints')} className="alg-part alg-stuck">
                <div className="alg-bar">
                  <h2 className="text-h2 font-semibold">{desk ? 'Hints' : 'Your turn'}</h2>
                  {!desk && <Button variant="primary" className="!min-h-[48px] !px-5" icon={<Code2 size={18} />} onClick={() => (roomy ? choose('desk', 'editor') : turn('code'))}>Open the editor</Button>}
                </div>
                <p className="alg-hint mt-2">{desk ? 'Each one says a little more. The last one almost gives it away.' : 'Try it first. If you are stuck, each hint says a little more.'}</p>
                <Hints hints={problem.hints} open={hints} onOpen={setHints} />
              </section>

              <div {...pane('runs')}>
                {(desk ? tab === 'runs' : hasRuns) && <section aria-label="My runs" className="alg-part">{!desk && <h2 className="mb-7 text-h2 font-semibold">My runs</h2>}<Suspense fallback={<div className="min-h-[9rem]" />}><MyRuns slug={slug} onOpen={onRunOpen} /></Suspense></section>}
              </div>

              <div {...pane('solution')}>
                {desk
                  ? (tab === 'solution' || opened) && <Walk problem={problem} at={at} onWay={onWay} walk={walk} code={right === 'mine' && beside} onCode={right === 'mine' ? setBeside : undefined} />
                  : (
                    <section id="solutions" tabIndex={-1} aria-labelledby="solutions-title" className="alg-part">
                      <h2 id="solutions-title" className="mb-7 text-h2 font-semibold">{SOME[problem.approaches.length] ?? 'Solutions'}</h2>
                      <Solutions problem={problem} at={at} onWay={onWay} onLang={onLang} onOpen={onOpen} walk={walk} />
                    </section>
                  )}
              </div>

              <div {...pane('why')}>
                {desk && (
                  <section aria-label="Why the solutions work" className="alg-part">
                    <Why problem={problem} at={at} onWay={onWay} />
                    {problem.approaches.length > 1 && <><h3 className="alg-sub">Side by side</h3><Compare problem={problem} at={at} onWay={onWay} /></>}
                  </section>
                )}
                {rest}
              </div>
            </div>
          </div>

          {desk && <Divider label="Question and code" name="--split" value={split} usual={USUAL.split} least={0.3} most={0.68} onDone={(x) => { setSplit(x); keepDesk({ split: x }) }} />}

          <section aria-label="Your solution" className="alg-pane alg-try" hidden={!coding}>
            <div className="alg-half" hidden={showGiven}>
              <Panel problem={problem} lang={lang} onLang={onLang} open={open} given={given} lead={halves} dock={view === 'code' && sides} next={after} onSolution={toSolution} onRan={onRan} onTyping={onTyping} hold={editor} />
            </div>
            {showGiven && <div className="alg-half"><Given at={at} walk={walk} lead={halves} onLang={onLang} onOpen={onOpen} onBeside={() => { setRight('mine'); setBeside(true) }} /></div>}
          </section>
        </div>

        {(before || after) && (
          <nav className="alg-next" aria-label={`More in ${section.name}`} hidden={view !== 'read'}>
            {before ? <Link to={pathOf(before.slug)}><ArrowLeft size={20} aria-hidden /><span><small>Before this</small>{before.title}</span></Link> : <span />}
            {after && <Link to={pathOf(after.slug)}><span><small>Next</small>{after.title}</span><ArrowRight size={20} aria-hidden /></Link>}
          </nav>
        )}
      </div>
      {!roomy && view === 'read' && <div className="alg-dock" data-own-corner>{sides}</div>}
    </div>
  )
}

class Guard extends Component {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  render() {
    if (!this.state.broken) return this.props.children
    return (
      <div className="bench page-top grid min-h-screen place-content-center gap-6 px-6 text-center">
        <p className="text-h3 font-semibold">This page could not be shown.</p>
        <Button className="!min-h-[48px]" onClick={() => window.location.reload()}>Load it again</Button>
      </div>
    )
  }
}

export default function AlgorithmProblem() {
  const { slug } = useParams()
  const [state, setState] = useState({ slug: null })
  useEffect(() => {
    let here = true
    loadProblem(slug).then((found) => here && setState({ slug, found }), () => here && setState({ slug, error: true }))
    return () => { here = false }
  }, [slug])
  if (state.slug !== slug) return <PageBoot />
  if (state.error) return (
    <div className="bench page-top grid min-h-screen place-content-center gap-6 px-6 text-center">
      <p className="text-h3 font-semibold">This problem could not be loaded. Check the connection.</p>
      <Button className="!min-h-[48px]" onClick={() => window.location.reload()}>Try again</Button>
    </div>
  )
  if (!state.found) return <Suspense fallback={<PageBoot />}><NotFound /></Suspense>
  return <Guard key={slug}><Page {...state.found} /></Guard>
}
