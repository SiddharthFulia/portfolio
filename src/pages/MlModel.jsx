// /ml/<slug>: one model. On the first screen it trains before your eyes; below stand the
// idea, the math, the ways to train, the code. Everything on it comes from two files in
// src/ml/models/<slug>: page.js has the words, model.js does the work.
import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Columns2, FileUp } from 'lucide-react'
import { Button } from '../components/ui'
import { still } from '../components/redesign/motion'
import useMedia from '../hooks/useMedia'
import { FAMILIES, familyOf } from '../ml/families.js'
import { MODELS } from '../ml/list.js'
import { hasModel, loadModel } from '../ml/ui/load.js'
import Level from '../ml/ui/parts/Level'
import { useTraining } from '../ml/ui/run/training'
import Desk, { secondRun, SMALL, useSetup } from '../ml/ui/model/Desk'
import Missing from '../ml/ui/model/Missing'
import { Heading } from '../ml/ui/model/Part'
import { plain } from '../ml/ui/model/Said'
import '../styles/bench.css'
import '../ml/ui/ml.css'
import '../ml/ui/model/model.css'

const Lower = lazy(() => import('../ml/ui/model/Lower'))

function Head({ of, children }) {
  const family = familyOf(of.slug, of.family), box = useRef(null)
  // The picture takes what the title leaves of the screen.
  useLayoutEffect(() => {
    const el = box.current, page = el.closest('.mlm'), put = () => page.style.setProperty('--mlm-head', `${Math.ceil(el.offsetHeight)}px`), see = new ResizeObserver(put)
    put(); see.observe(el)
    return () => see.disconnect()
  }, [])
  return (
    <header ref={box} className="mlm-head">
      <h1 className="text-title"><Heading of={of.title} /></h1>
      <div className="mlm-line">
        <p className="mlm-about">{plain(of.about)}</p>
        <nav aria-label="Breadcrumb" className="mlm-trail"><Link to="/ml"><ArrowLeft size={16} aria-hidden /> All models</Link><Link to={`/ml?family=${family.id}#models`}>{family.name}</Link><Level level={of.level} /></nav>
      </div>
      {children && <div className="mlm-acts">{children}</div>}
    </header>
  )
}

function Near({ slug, family }) {
  const row = FAMILIES.find((f) => f.id === family.id).models.map((s) => MODELS.find((m) => m.slug === s)).filter(Boolean), i = row.findIndex((m) => m.slug === slug)
  const before = row[i - 1], after = i >= 0 ? row[i + 1] : null
  if (!before && !after) return null
  return (
    <nav className="mlm-next" aria-label={`More in ${family.name}`}>
      {before && <Link to={`/ml/${before.slug}`} className="ml-card" rel="prev"><ArrowLeft size={20} aria-hidden /><span><small>Before this</small>{before.title}</span></Link>}
      {after && <Link to={`/ml/${after.slug}`} className="ml-card" data-after rel="next"><span><small>Next</small>{after.title}</span><ArrowRight size={20} aria-hidden /></Link>}
    </nav>
  )
}

function Page({ loaded, item }) {
  const { page, model } = loaded, box = useRef(null), top = useRef(null), t = useTraining(top)
  const [setup, setSetup] = useSetup(loaded), [data, setData] = useState(null)
  const toStage = useCallback(() => top.current.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' }), [])
  const small = useMedia(SMALL), two = model.ways.length > 1 ? 'Compare two ways' : 'Compare two settings'
  const acts = (
    <>
      {!setup.other && (model.ways.length > 1 || model.params.length > 0) && <Button size="large" icon={<Columns2 size={17} />} onClick={() => { setSetup((s) => ({ ...s, other: secondRun(s, model) })); window.scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' }) }}>{two}</Button>}
      {model.needs && <Link className="mlm-own" to={`/ml/studio?model=${page.slug}`}><FileUp size={17} aria-hidden /> Train it on your data</Link>}
    </>
  )
  return (
      <div className="ml-wrap" data-wide>
        <Head of={item ?? page}>{!small && acts}</Head>
        <div ref={top} className="mlm-top"><Desk loaded={loaded} t={t} box={box} setup={setup} setSetup={setSetup} onData={setData} acts={acts} /></div>
        <Suspense fallback={<div className="mlm-lower" data-wait />}><Lower loaded={loaded} t={t} data={data} setup={setup} setSetup={setSetup} toStage={toStage} /></Suspense>
        <Near slug={page.slug} family={familyOf(page.slug, page.family)} />
      </div>
  )
}

const Waits = ({ item }) => <div className="ml-wrap" data-wide aria-busy="true">{item && <Head of={item} />}<div className="mlm-top"><div className="mlm-desk" data-mode="wait"><div /><div className="ml-panel mlm-stage" data-wait /></div></div></div>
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
    loadModel(slug).then((loaded) => here && setGot({ slug, loaded }), () => here && setGot({ slug, lost: true }))
    return () => { here = false }
  }, [slug])
  const now = got.slug === slug ? got : null
  return (
    <div className="ml bench page-top mlm">
      {!hasModel(slug) ? <Missing slug={slug} /> : now?.lost ? <Broken text="This model could not be loaded. Check the connection." /> : now ? <Guard key={slug}><Page loaded={now.loaded} item={item} /></Guard> : <Waits item={item} />}
    </div>
  )
}
