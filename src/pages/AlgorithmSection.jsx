// /algorithms/problems/<section>: all problems of one part of the library.
import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { PageBoot } from '../components/loaders'
import { TOPICS_BY_SLUG } from '../components/algorithms/topics'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import { loadSection } from '../algorithms/data.js'
import { pathOf, sectionPath, sectionPlace } from '../algorithms/entry.js'
import { SECTIONS, SECTION_BY_ID } from '../algorithms/sections.js'
import { BY_SECTION } from 'virtual:algorithms/counts'
import { useMedia } from '../components/swarm/lib/hooks'
import Practice, { Bar } from '../algorithms/ui/Practice'
import { useProgress } from '../algorithms/ui/progress'
import { itemHead } from '../data/heads'
import { putHead } from '../lib/pageHead'
import '../styles/bench.css'
import '../algorithms/ui/library.css'

const NotFound = lazy(() => import('./NotFound'))
const SectionPicture = lazy(() => import('../algorithms/ui/SectionPicture'))
const FULL = SECTIONS.filter((s) => BY_SECTION[s.id])

function Page({ section, list }) {
  const { solved } = useProgress(), done = list.filter((p) => solved[p.slug]).length
  const i = FULL.indexOf(section), before = FULL[i - 1], after = FULL[i + 1], cut = section.title.lastIndexOf(' ') + 1
  const roomy = useMedia('(min-width: 1024px)'), [play, setPlay] = useState(false)
  useEffect(() => putHead(itemHead(sectionPlace(section))), [section])
  useEffect(() => { const t = setTimeout(() => setPlay(true), 700); return () => clearTimeout(t) }, [section])
  return (
    <div className="bench alg-page page-top relative isolate min-h-screen overflow-x-clip bg-bg pb-24 text-ink-1">
      <AmbientBackdrop hues={[section.hue]} />
      <div className="mx-auto max-w-container px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="alg-trail"><Link to="/algorithms"><ArrowLeft size={17} aria-hidden /> All algorithms</Link></nav>
        <header className="alg-head alg-head-wide">
          {roomy && <span className="alg-picture" style={{ '--hue': section.hue }} aria-hidden><Suspense fallback={null}><SectionPicture id={section.id} play={play} /></Suspense></span>}
          <h1 className="max-w-[20ch] text-h1">{section.title.slice(0, cut)}<span className="serif-accent text-grad">{section.title.slice(cut)}</span></h1>
          <p className="mt-5 max-w-[60ch] text-body text-ink-2">{section.intro}</p>
          <div className="alg-facts">
            <span className="alg-tally">{done ? `${done} of ${list.length} solved` : `${list.length} problem${list.length === 1 ? '' : 's'}`}</span>
            {done > 0 && <Bar done={done} of={list.length} />}
            <span>Lessons: {section.topics.map((t, n) => <span key={t}>{n > 0 && ', '}<Link to={pathOf(t)}>{TOPICS_BY_SLUG[t].title}</Link></span>)}</span>
          </div>
        </header>
        <Practice list={list} />
        <nav className="alg-next" aria-label="Other sections">
          {before ? <Link to={sectionPath(before.id)}><ArrowLeft size={20} aria-hidden /><span><small>Before this</small>{before.title}</span></Link> : <span />}
          {after && <Link to={sectionPath(after.id)}><span><small>Next</small>{after.title}</span><ArrowRight size={20} aria-hidden /></Link>}
        </nav>
      </div>
    </div>
  )
}

export default function AlgorithmSection() {
  const { section: id } = useParams()
  const [state, setState] = useState({ id: null })
  useEffect(() => {
    let here = true
    loadSection(id).then((list) => here && setState({ id, list }), () => here && setState({ id, error: true }))
    return () => { here = false }
  }, [id])
  if (state.id !== id) return <PageBoot />
  if (state.error) return <p className="page-top px-6 text-center text-h3 font-semibold">This list could not be loaded. Check the connection and load the page again.</p>
  if (!state.list || !SECTION_BY_ID[id]) return <Suspense fallback={<PageBoot />}><NotFound /></Suspense>
  return <Page key={id} section={SECTION_BY_ID[id]} list={state.list} />
}
