// /ml/<slug>: one model. On the first screen it trains before your eyes; below stand the
// idea, the math, the ways to train, the code. Everything on it comes from two files in
// src/ml/models/<slug>: page.js has the words, model.js does the work.
import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Columns2, FileUp } from 'lucide-react'
import { Button } from '../components/ui'
import { followText } from '../components/effects/follow-text'
import { still } from '../components/redesign/motion'
import { backTo } from '../components/redesign/motion/usePlace'
import useMedia from '../hooks/useMedia'
import { FAMILIES, familyOf } from '../ml/families.js'
import { MODELS } from '../ml/list.js'
import { hasModel, loadModel } from '../ml/ui/load.js'
import Level from '../ml/ui/parts/Level'
import { useRead, useTraining } from '../ml/ui/run/training'
import Desk, { PHONE, secondRun, useSetup } from '../ml/ui/model/Desk'
import Missing from '../ml/ui/model/Missing'
import { Heading } from '../ml/ui/model/Part'
import { plain } from '../ml/ui/model/Said'
import '../styles/bench.css'
import '../ml/ui/ml.css'
import '../ml/ui/model/model.css'

// Where the stage puts its parts below each other, it keeps the room for what the first step brings (scripts/ml/rooms.mjs).
const roomFor = (slug) => (window.innerWidth < 1000 ? import('../ml/ui/model/rooms.js').then((m) => m.roomOf(slug), () => undefined) : undefined)

const lower = () => import('../ml/ui/model/Lower'), Lower = lazy(lower)

/** The two buttons of a model: the same while it is on its way and when it is there. */
const Two = ({ ways, onClick }) => <Button size="large" icon={<Columns2 size={17} />} onClick={onClick}>{ways > 1 ? 'Compare two ways' : 'Compare two settings'}</Button>
const Own = ({ slug }) => <Link className="mlm-own" to={`/ml/studio?model=${slug}`}><FileUp size={17} aria-hidden /> Train it on your data</Link>

/** held: what stands beside the title only keeps its place. */
function Head({ of, held = false, children }) {
  const family = familyOf(of.slug, of.family), box = useRef(null)
  // The picture takes what the title leaves of the screen.
  useLayoutEffect(() => {
    const el = box.current, page = el.closest('.mlm'), put = () => page.style.setProperty('--mlm-head', `${Math.ceil(el.offsetHeight)}px`), see = new ResizeObserver(put)
    put(); see.observe(el)
    return () => see.disconnect()
  }, [])
  return (
    <header ref={box} className="mlm-head">
      <h1 ref={followText} className="text-title"><Heading of={of.title} /></h1>
      <div className="mlm-line">
        <p className="mlm-about">{plain(of.about)}</p>
        <nav aria-label="Breadcrumb" className="mlm-trail"><Link to="/ml"><ArrowLeft size={16} aria-hidden /> All models</Link><Link to={`/ml?family=${family.id}#models`}>{family.name}</Link><Level level={of.level} /></nav>
      </div>
      {children && <div className="mlm-acts" data-held={held || undefined} inert={held ? '' : undefined}>{children}</div>}
    </header>
  )
}

function Near({ slug, family }) {
  const row = FAMILIES.find((f) => f.id === family.id).models.map((s) => MODELS.find((m) => m.slug === s)).filter(Boolean), i = row.findIndex((m) => m.slug === slug)
  const before = row[i - 1], after = i >= 0 ? row[i + 1] : null
  if (!before && !after) return null
  return (
    <nav className="mlm-next" data-stay="near" aria-label={`More in ${family.name}`}>
      {before && <Link to={`/ml/${before.slug}`} className="ml-card" rel="prev"><ArrowLeft size={20} aria-hidden /><span><small>Before this</small>{before.title}</span></Link>}
      {after && <Link to={`/ml/${after.slug}`} className="ml-card" data-after rel="next"><span><small>Next</small>{after.title}</span><ArrowRight size={20} aria-hidden /></Link>}
    </nav>
  )
}

/** The stage speaks first: its words and formulas would push down what is there below it already, on a phone by half a screen. So the buttons below it, the parts and the cards at the end come behind it, each at its place. After a while the rest comes in any case, later when a run is under way and its first step is near, and at once for somebody who goes `deep`. */
function useBelow(t, deep) {
  const [said, near] = useRead(t, (r) => [r.count > 0, r.state === 'running']), [below, setBelow] = useState(deep)
  useEffect(() => { lower().catch(() => {}) }, []) // fetched meanwhile
  useEffect(() => { const late = setTimeout(() => setBelow(true), said ? 0 : near ? 8000 : 2500); return () => clearTimeout(late) }, [said, near])
  return below
}

function Page({ loaded, item }) {
  const { page, model } = loaded, box = useRef(null), top = useRef(null), t = useTraining(top), { hash, key } = useLocation()
  const [deep] = useState(() => hash.length > 1 || backTo(key) > 0), below = useBelow(t, deep) // a link to a part, or the way back to a place: both need all that stands above it
  const wait = <div className="mlm-lower" data-wait data-page-boot={deep ? '' : undefined} /> // on the way back the page only counts as there once its lower half is
  const [setup, setSetup] = useSetup(loaded), [data, setData] = useState(null)
  const toStage = useCallback(() => top.current.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' }), [])
  const phone = useMedia(PHONE)
  const acts = (
    <>
      {!setup.other && (model.ways.length > 1 || model.params.length > 0) && <Two ways={model.ways.length} onClick={() => { setSetup((s) => ({ ...s, other: secondRun(s, model) })); window.scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' }) }} />}
      {model.needs && <Own slug={page.slug} />}
    </>
  )
  return (
      <div className="ml-wrap" data-wide>
        <Head of={item ?? page}>{!phone && acts}</Head>
        <div ref={top} className="mlm-top"><Desk loaded={loaded} t={t} box={box} setup={setup} setSetup={setSetup} onData={setData} acts={below && acts} /></div>
        {below ? <Suspense fallback={wait}><Lower loaded={loaded} t={t} data={data} setup={setup} setSetup={setSetup} toStage={toStage} whole={deep} /><Near slug={page.slug} family={familyOf(page.slug, page.family)} /></Suspense> : wait}
      </div>
  )
}

/** The title stands before the model is there, and the buttons beside it keep their place, or a long title would break anew when they come.
 * `data-page-boot`: whoever comes back to a place further down is brought there when the page is there, not now. */
function Waits({ item }) {
  const phone = useMedia(PHONE), two = useMemo(() => new URLSearchParams(window.location.search).has('vs'), []) // then two runs stand there from the start
  return (
    <div className="ml-wrap" data-wide data-page-boot aria-busy="true">
      {item && <Head of={item} held>{!phone && <>{!two && <Two ways={item.ways} />}{item.needs && <Own slug={item.slug} />}</>}</Head>}
      <div className="mlm-top"><div className="mlm-desk" data-mode="wait"><div /><div className="ml-panel mlm-stage" data-wait /></div></div>
      <div className="mlm-lower" data-wait />
    </div>
  )
}
const Broken = ({ text }) => <div className="ml-wrap mlm-missing" role="alert"><p className="text-h3 font-semibold">{text}</p><Button size="large" onClick={() => window.location.reload()}>Load it again</Button></div>

class Guard extends Component {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  render() { return this.state.broken ? <Broken text="This page could not be shown." /> : this.props.children }
}

export default function MlModel() {
  const { slug } = useParams(), item = useMemo(() => MODELS.find((m) => m.slug === slug), [slug])
  const [got, setGot] = useState({ slug: null })
  useEffect(() => {
    let here = true
    Promise.all([loadModel(slug), roomFor(slug)]).then(([loaded, room]) => here && setGot({ slug, loaded: { ...loaded, room } }), () => here && setGot({ slug, lost: true }))
    return () => { here = false }
  }, [slug])
  const now = got.slug === slug ? got : null
  return (
    <div className="ml bench page-top mlm">
      {!hasModel(slug) ? <Missing slug={slug} /> : now?.lost ? <Broken text="This model could not be loaded. Check the connection." /> : now ? <Guard key={slug}><Page loaded={now.loaded} item={item} /></Guard> : <Waits item={item} />}
    </div>
  )
}
