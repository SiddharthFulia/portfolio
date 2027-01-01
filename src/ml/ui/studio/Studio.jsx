// /ml/studio: a table becomes a trained model. The plan of the visitor is one sentence (Sentence.jsx), each part of it unfolds
// right below; then the training, how good it is, and the model at work.
//   ?set= sample   ?model= slug   ?run= a run that goes on or is over   ?compare=a,b
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Play, Square, X } from 'lucide-react'
import { Button } from '../../../components/ui'
import { still } from '../../../components/redesign/motion'
import SupportLine from '../../../components/support/Line'
import { setOf } from '../../data/index.js'
import { useRead, useTraining } from '../run/training.js'
import { loadModel } from '../load.js'
import { rowsFor } from './advice.js'
import { many, plural, tellingPair } from './facts.js'
import Models from './Models'
import { Look, Soon, Trouble, Where } from './others'
import { usePlan } from './plan.js'
import Question, { Columns } from './Question'
import { wishOf } from '../../data/import.js'
import Result from './Result'
import Running from './Running'
import { sampleOf } from './sample.js'
import Sentence, { rowsText } from './Sentence'
import Start from './Start'
import Table from './Table'
import './studio.css'

const TITLES = { data: 'The table', question: 'What to find out', columns: 'What the model may look at', model: 'The model', where: 'Where it trains' }

function useAddress() {
  const [now, go] = useSearchParams()
  const put = useCallback((more) => go(() => {
    const q = new URLSearchParams(window.location.search) // the live one: two changes in one tick both count
    for (const [k, v] of Object.entries(more)) if (v) q.set(k, v); else q.delete(k)
    return q
  }, { replace: true, preventScrollReset: true }), [go])
  return [now, put]
}

const glide = (el, block = 'start') => el?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block })

/** Files and copied tables anywhere on the page. */
function useAnywhere(read) {
  const [over, setOver] = useState(false)
  useEffect(() => {
    let depth = 0
    const has = (e) => [...(e.dataTransfer?.types ?? [])].includes('Files')
    const enter = (e) => { if (has(e)) { depth++; setOver(true) } }, leave = (e) => { if (has(e) && --depth <= 0) { depth = 0; setOver(false) } }
    const above = (e) => { if (has(e)) e.preventDefault() }
    const drop = (e) => { if (!has(e)) return; e.preventDefault(); depth = 0; setOver(false); const [f] = e.dataTransfer.files; if (f) read(f) }
    const paste = (e) => {
      if (e.target.closest?.('input, textarea, [contenteditable]')) return
      const [f] = e.clipboardData.files, text = e.clipboardData.getData('text/plain')
      if (f && !f.type.startsWith('image/')) read(f); else if (text.trim().includes('\n')) read(text)
    }
    const all = { dragenter: enter, dragleave: leave, dragover: above, drop, paste }
    for (const [k, f] of Object.entries(all)) window.addEventListener(k, f)
    return () => { for (const [k, f] of Object.entries(all)) window.removeEventListener(k, f) }
  }, [read])
  return over
}

/** The sheet of the part that is open. `aside`: what stands beside its name. */
function Sheet({ plan, name, aside, box, children }) {
  const close = () => { document.querySelector(`[data-part="${name}"]`)?.focus({ preventScroll: true }); plan.put({ open: null }) }
  return (
    <section id="mlst-open" ref={box} className="ml-panel mlst-open" aria-labelledby="mlst-open-name">
      <header><h2 id="mlst-open-name" className="text-panel">{TITLES[name]}</h2>{aside}<Button aria-label="Fold it away" title="Fold it away" className="!min-h-[44px] !min-w-[44px]" icon={<X size={18} />} onClick={close} /></header>
      {children}
    </section>
  )
}

function DataPart({ plan, box }) {
  const [look, setLook] = useState(false), { table, source, progress } = plan, notes = table.notes ?? [], set = source.kind === 'sample' ? setOf(source.id) : null
  let data = null, trouble = null
  if (look) try { data = plan.numbers().data } catch (e) { trouble = e }
  const aside = <>
    <p className="ml-small">{rowsText(table)}{set?.source.url && <> · <a className="ml-link" href={set.source.url} target="_blank" rel="noreferrer">Where it comes from</a></>}{progress && <span role="status"> · still reading, {many(progress.rows)} rows so far</span>}</p>
    <div className="mlst-row"><Button className="!min-h-[44px]" aria-expanded={look} onClick={() => setLook(!look)}>{look ? 'Hide the pictures' : 'Show as pictures'}</Button><Button className="!min-h-[44px]" onClick={plan.leave}>Another table</Button></div>
  </>
  return (
    <Sheet plan={plan} name="data" box={box} aside={aside}>
      {notes.length > 0 && <ul className="mlst-notes">{notes.slice(0, 6).map((t) => <li key={t}>{t}</li>)}</ul>}
      <Table plan={plan} />
      <p className="ml-small">Press the name of a column to predict it, leave it out, or have it read in another way.</p>
      {trouble && <Trouble of={{ title: 'These columns don’t work yet', message: trouble.message }} />}
      {data && <Soon high={300}><Look data={data} /></Soon>}
    </Sheet>
  )
}

export default function Studio() {
  const [address, putAddress] = useAddress(), plan = usePlan({ set: address.get('set'), model: address.get('model') })
  const { stage, facts, open, model, entry, slug, put, read } = plan, dragging = useAnywhere(read)
  const live = useRef(null), t = useTraining(live), state = useRead(t, (r) => r.state), [job, setJob] = useState(null), [trouble, setTrouble] = useState(null)
  const panel = useRef(null), go = useRef(null), training = useRef(null), [near, setNear] = useState(true)

  // the address keeps what a link can bring back
  useEffect(() => { if (stage !== 'reading') putAddress({ set: plan.source?.kind === 'sample' ? plan.source.id : null, model: plan.chosen ? plan.slug : address.get('model') && stage === 'empty' ? address.get('model') : null }) }, [stage, plan.source, plan.chosen, plan.slug]) // eslint-disable-line react-hooks/exhaustive-deps

  const train = async (more = {}) => {
    setTrouble(null)
    let got
    try { got = plan.numbers() } catch (e) { setTrouble({ code: e.code, title: 'It can’t begin yet', message: e.message }); put({ open: 'columns' }); return }
    const { page } = await loadModel(slug), { source, table } = plan
    const data = sampleOf({ ...got.data, ...(source.data?.picture && got.data.d === source.data.d ? { picture: source.data.picture, shape: source.data.shape } : {}) }, rowsFor(entry, got.data.n), plan.seed)
    const where = more.where ?? plan.where, now = { slug, data, params: plan.params, way: plan.way, seed: plan.seed, where, show: tellingPair(data), recipe: wishOf(got.recipe), name: `${source.name}, ${entry.title}` }
    setJob({ ...now, model, page, entry, table, source, full: got.recipe, notes: got.notes, task: facts.task, key: JSON.stringify([slug, plan.params, plan.way, plan.wish, where]) })
    put({ open: null })
    t.start(now)
  }
  useEffect(() => { if (job) glide(training.current) }, [job])
  const changed = job && job.key !== JSON.stringify([slug, plan.params, plan.way, plan.wish, plan.where])
  const busy = state === 'running', can = stage === 'ready' && model && facts.used.length > 0 && (!facts.asks || facts.answer)

  // a part that opens is brought into view when it would begin below the fold
  useEffect(() => { const el = panel.current; if (open && el && el.getBoundingClientRect().top > window.innerHeight * 0.6) glide(el, 'nearest') }, [open])
  useEffect(() => { // is the button in the sentence in view?
    if (!go.current) { setNear(true); return undefined }
    const io = new IntersectionObserver((l) => setNear(l.at(-1).isIntersecting), { rootMargin: '-70px 0px 0px' })
    io.observe(go.current)
    return () => io.disconnect()
  }, [stage])

  const button = (small) => (busy
    ? <Button size="large" icon={<Square size={16} />} className="mlst-go" onClick={() => t.stop()}>Stop</Button>
    : <Button variant="primary" size="large" icon={<Play size={17} />} className="mlst-go" disabled={!can} data-train={small ? undefined : ''} onClick={() => train()}>{job ? 'Train again' : 'Train'}</Button>)

  return (
    <div className="mlst" data-stage={stage}>
      {stage === 'ready' ? (
        <>
          <header className="mlst-plan">
            <h1 className="sr-only">Train on your own data</h1>
            <Sentence plan={plan} />
            <div ref={go} className="mlst-go-box">{button()}</div>
          </header>
          {trouble && <Trouble of={trouble} />}
          {open === 'data' && <DataPart plan={plan} box={panel} />}
          {open && open !== 'data' && (
            <Sheet key={open} plan={plan} name={open} box={panel}>
              {open === 'question' && <Question plan={plan} />}
              {open === 'columns' && <Columns plan={plan} />}
              {open === 'model' && <Models plan={plan} />}
              {open === 'where' && <Soon><Where job={{ slug, rows: Math.min(facts.n, rowsFor(entry, facts.n)), columns: facts.d, bytes: facts.n * facts.d * 8, file: plan.source.file, params: plan.params, way: plan.way, model }} value={plan.where} onChange={(where) => put({ where })} /></Soon>}
            </Sheet>
          )}
        </>
      ) : (
        <>
          <header className="mlst-head">
            <h1 className="text-title">Train on your own <span className="serif-accent text-grad">data</span></h1>
            <p className="ml-lead">{entryOf(address.get('model')) ?? 'Bring a table, choose what to predict, watch a model learn it, and ask it about new rows.'}</p>
          </header>
          {plan.trouble && <Trouble of={plan.trouble} />}
          <Start plan={plan} dragging={dragging} onLarge={() => {}} />
        </>
      )}

      <div ref={training} className="mlst-after" hidden={!job}>
        <div ref={live}>{job && <Running run={t} job={job} onHere={() => { put({ where: 'browser' }); train({ where: 'browser' }) }} />}</div>
        {job && (state === 'done' || state === 'stopped') && <Result run={t} job={job} />}
        {job && state === 'done' && <SupportLine kind="model" ready />}
      </div>

      {stage === 'ready' && !near && (busy || !job || changed) && (
        <div className="mlst-bottom" role="group" aria-label="Training"><p>{busy ? <>Training <b>{job?.entry.title}</b></> : <><b>{entry?.title ?? 'No model yet'}</b> on {plural(facts.n, 'row')}</>}</p>{button(true)}</div>
      )}
      {dragging && stage === 'ready' && <div className="mlst-over" aria-hidden><p className="text-h2">Let go to read it</p></div>}
    </div>
  )
}
const entryOf = () => null
