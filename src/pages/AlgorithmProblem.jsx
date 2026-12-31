// /algorithms/<slug>: one problem of the library. The question with a drawing of
// what is asked, the samples, the limits, an editor with tests, hints, and then the
// solutions step by step. Everything on it comes from one file in
// src/algorithms/problems.
//
// From 1200 px there is a second view, to work in: question on the left, editor on
// the right, both on one screen. The same elements in another order (`data-work`),
// so that the editor keeps what is in it.
import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowLeft, ArrowRight, BookOpen, Columns2, Lightbulb } from 'lucide-react'
import { Button } from '../components/ui'
import { PageBoot } from '../components/loaders'
import { still } from '../components/redesign/motion'
import { useMedia } from '../components/swarm/lib/hooks'
import { TOPICS_BY_SLUG } from '../components/algorithms/topics'
import { loadProblem } from '../algorithms/data.js'
import { pathOf, problemPlace, sectionPath } from '../algorithms/entry.js'
import { SECTION_BY_ID } from '../algorithms/sections.js'
import { spoken } from '../algorithms/code/programs.js'
import { runSteps } from '../algorithms/scene/run.js'
import { spell } from '../algorithms/scene/words.js'
import Panel, { RUNS } from '../algorithms/ui/Panel'
import { Level, Row } from '../algorithms/ui/Practice'
import Rich, { Paragraphs } from '../algorithms/ui/Rich'
import Solutions from '../algorithms/ui/Solutions'
import Stage from '../algorithms/ui/Stage'
import TopicDrawer from '../algorithms/ui/topic/TopicDrawer'
import { usePlayer } from '../algorithms/ui/usePlayer'
import { chooseLang, chooseWork, langNow, markOpened, useProgress, workNow } from '../algorithms/ui/progress'
import { itemHead } from '../data/heads'
import { putHead } from '../lib/pageHead'
import '../styles/bench.css'
import '../styles/topics.css'
import '../algorithms/ui/library.css'
import '../algorithms/ui/topic/topic.css'

const NotFound = lazy(() => import('./NotFound'))

function Asked({ problem }) {
  const { frames } = useMemo(() => runSteps(problem.asks, problem.examples[0].in), [problem])
  return <Stage player={usePlayer(frames, { auto: true })} views={problem.asks.views} />
}

function Hints({ hints, open, onOpen }) {
  return (
    <>
      <h3 className="alg-sub">Stuck?</h3>
      <ol className="alg-hints">
        {hints.map((h, i) => (
          <li key={i} data-open={i < open || undefined}>
            {i < open
              ? <><b>Hint {i + 1}</b><p><Rich>{h}</Rich></p></>
              : <Button variant="bare" disabled={i > open} onClick={() => onOpen(i + 1)}><Lightbulb size={19} aria-hidden /><span><b>Hint {i + 1}</b><small>{i > open ? `After hint ${i}` : 'Show it'}</small></span></Button>}
          </li>
        ))}
      </ol>
    </>
  )
}

const toPart = (id) => (e) => {
  e?.preventDefault()
  const el = document.getElementById(id)
  el.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' })
  el.focus({ preventScroll: true })
}

function Page({ problem, part, related, before, after }) {
  const { slug, title } = problem, section = SECTION_BY_ID[problem.section]
  const { solved } = useProgress()
  const [search, setSearch] = useSearchParams()
  // ?way= and ?lang= name what is open. Code never travels in an address.
  const at = problem.approaches.find((a) => a.id === search.get('way')) ?? problem.approaches[0]
  const known = (id) => (RUNS.some((l) => l.id === id) ? id : null)
  const lang = known(search.get('lang')) ?? known(langNow()) ?? 'python'
  const put = useCallback((name, value) => setSearch((s) => { const n = new URLSearchParams(s); n.set(name, value); return n }, { replace: true, preventScrollReset: true }), [setSearch])
  const onLang = useCallback((id) => { chooseLang(id); put('lang', id) }, [put])
  const onWay = useCallback((id) => put('way', id), [put])

  const [given, setGiven] = useState(null), [hints, setHints] = useState(0)
  const editor = useRef(null)

  // A link that names an approach leads to it, so it opens the page to read.
  const [chosen, setChosen] = useState(() => !search.has('way') && workNow())
  const roomy = useMedia('(min-width: 1200px)'), work = roomy && chosen, goal = useRef(null)
  const show = (on, to) => { goal.current = to; setChosen(on); chooseWork(on) }
  useLayoutEffect(() => {
    const to = goal.current
    if (!to) return
    goal.current = null
    if (to === 'solutions') toPart(to)()
    else {
      window.scrollTo({ top: 0, behavior: 'instant' })
      if (to === 'editor') editor.current.querySelector('textarea').focus({ preventScroll: true })
    }
  }, [work])
  const side = <Button className="!min-h-[44px]" icon={work ? <BookOpen size={17} /> : <Columns2 size={17} />} onClick={() => show(!work, 'top')}>{work ? 'Reading view' : 'Work side by side'}</Button>
  const onOpen = (code, id) => {
    if (id !== lang) onLang(id)
    setGiven({ code, lang: id })
    editor.current.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' })
  }
  useEffect(() => { markOpened({ slug, title }) }, [slug, title])
  useEffect(() => putHead(itemHead(problemPlace(problem))), [problem])
  // A link that names an approach leads to it.
  const linked = useRef(search.has('way'))
  useEffect(() => { if (linked.current) document.getElementById('solutions')?.scrollIntoView({ block: 'start' }) }, [])

  const cut = title.lastIndexOf(' ') + 1
  return (
    <div className="bench alg-page page-top min-h-screen overflow-x-clip bg-bg pb-24 text-ink-1" data-work={work || undefined}>
      <div className="alg-wrap mx-auto max-w-[88rem] px-4 sm:px-6">
        <div className="alg-top">
          <div className="tp-crumbs">
            <nav aria-label="Breadcrumb" className="alg-trail">
              <Link to="/algorithms"><ArrowLeft size={17} aria-hidden /> All topics</Link>
              <Link to={sectionPath(section.id)}>{section.name}</Link>
              {part.id !== 'more' && <Link to={`${sectionPath(section.id)}?part=${part.id}`}>{part.title}</Link>}
            </nav>
            <TopicDrawer topic={section.id} name="Other topics" />
          </div>
          <header className="alg-head">
            <h1 className="text-title xl:text-h1">{title.slice(0, cut)}<span className="serif-accent text-grad">{title.slice(cut)}</span></h1>
            <p className="mt-5 max-w-[60ch] text-body text-ink-2">{problem.about}</p>
            {problem.known?.length > 0 && <p className="mt-2 text-ink-2">Also known as <b className="font-semibold text-ink-1">{problem.known.join(', ')}</b></p>}
            <div className="alg-facts">
              <Level id={problem.level} />
              {solved[slug] && <span className="alg-solved">Solved</span>}
              <span className="alg-tags">{problem.tags.join(', ')}</span>
              <a href="#solutions" onClick={(e) => { if (!work) { toPart('solutions')(e); return } e.preventDefault(); show(false, 'solutions') }} className="alg-jump">To the solutions <ArrowDown size={17} aria-hidden /></a>
              {roomy && side}
              {work && (
                <nav className="alg-near" aria-label={`More in ${section.name}`}>
                  {before && <Link to={pathOf(before.slug)} title={`Before this: ${before.title}`} aria-label={`Before this: ${before.title}`}><ArrowLeft size={19} aria-hidden /></Link>}
                  {after && <Link to={pathOf(after.slug)} title={`Next: ${after.title}`} aria-label={`Next: ${after.title}`}><ArrowRight size={19} aria-hidden /></Link>}
                </nav>
              )}
            </div>
          </header>
        </div>

        <div className="alg-desk">
          <div className="alg-pane alg-asks" data-lenis-prevent={work || undefined}>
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
            {work && <section aria-label="Hints"><Hints hints={problem.hints} open={hints} onOpen={setHints} /></section>}
          </div>

          <section ref={editor} aria-labelledby="try" className="alg-part alg-pane alg-try">
            <div className="alg-bar">
              <h2 id="try" className="text-h2 font-semibold">Try it <span className="serif-accent text-grad">yourself</span></h2>
              {roomy && !work && <Button className="!min-h-[44px]" icon={<Columns2 size={17} />} onClick={() => show(true, 'editor')}>Work side by side</Button>}
            </div>
            <Panel problem={problem} lang={lang} onLang={onLang} solved={!!solved[slug]} given={given} />
            {!work && <Hints hints={problem.hints} open={hints} onOpen={setHints} />}
          </section>
        </div>

        <div className="alg-rest" hidden={work}>
          <section id="solutions" tabIndex={-1} aria-labelledby="solutions-title" className="alg-part">
            <h2 id="solutions-title" className="mb-7 text-h2 font-semibold">{['', 'One solution', 'Two solutions', 'Three solutions', 'Four solutions'][problem.approaches.length]}</h2>
            <Solutions problem={problem} at={at} onWay={onWay} lang={lang} onLang={onLang} onOpen={onOpen} />
          </section>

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

          {(before || after) && (
            <nav className="alg-next" aria-label={`More in ${section.name}`}>
              {before ? <Link to={pathOf(before.slug)}><ArrowLeft size={20} aria-hidden /><span><small>Before this</small>{before.title}</span></Link> : <span />}
              {after && <Link to={pathOf(after.slug)}><span><small>Next</small>{after.title}</span><ArrowRight size={20} aria-hidden /></Link>}
            </nav>
          )}
        </div>
      </div>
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
