// /ml/studio: a table becomes a trained model. The plan of the visitor is one sentence (Sentence.jsx), each part of it unfolds
// right below; then the training, how good it is, and the model at work.
//   ?set= sample   ?model= slug   ?run= a run that goes on or is over   ?table= a saved table, once   ?compare=a,b
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Select } from 'antd'
import { ArrowLeft, Bookmark, Play, Square, X } from 'lucide-react'
import { Button } from '../../../components/ui'
import { followText } from '../../../components/effects/follow-text'
import { still } from '../../../components/redesign/motion'
import SupportLine from '../../../components/support/Line'
import { setOf } from '../../data/index.js'
import { placeShown, useAuto } from '../flow/auto.js'
import { IN } from '../flow/fmt.js'
import { useRead, useTraining } from '../run/training.js'
import { MODELS } from '../../list.js'
import { rowsFor } from './advice.js'
import { Chosen, useKept } from './Compare'
import { FILES, many, plural } from './facts.js'
import { jobAgain, jobOf, jobOfFile, keepForm, savedModel } from './job.js'
import Credit from '../parts/Credit'
import Models from './Models'
import { CardState, Pictures, sizeText } from './CardSet'
import { flow, Look, Soon, Trouble, Where } from './others'
import { usePlan } from './plan.js'
import Question, { Columns } from './Question'
import Result, { Use } from './Result'
import Running from './Running'
import Sentence, { PLACES, rowsText } from './Sentence'
import Start from './Start'
import Table from './Table'
import Work, { Going } from './Work'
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

const capital = (t) => t[0].toUpperCase() + t.slice(1)
const SOON = 20_000 // ms: a training in this browser that is over by then needs no word about its place
const glide = (el, block = 'start') => el?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block })

let chooser = null // held, or a browser may forget it while the window is open
/** Another file instead of one that could not be read to its end. */
const chooseFile = (then) => { chooser = Object.assign(document.createElement('input'), { type: 'file', accept: FILES, onchange: (e) => { if (e.target.files[0]) then(e.target.files[0]) } }); chooser.click() }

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

/** The sheet of the part that is open. `aside`: what stands beside its name. `foot`: the button at its end. */
function Sheet({ plan, name, title = TITLES[name], aside, box, foot, children }) {
  const close = () => { document.querySelector(`[data-part="${name}"]`)?.focus({ preventScroll: true }); plan.put({ open: null }) }
  return (
    <section id="mlst-open" ref={box} className="ml-panel mlst-open" aria-labelledby="mlst-open-name">
      <header><h2 id="mlst-open-name" className="text-panel">{title}</h2>{aside}<Button aria-label="Fold it away" title="Fold it away" className="!min-h-[44px] !min-w-[44px]" icon={<X size={18} />} onClick={close} /></header>
      {children}
      <footer>{foot}</footer>
    </section>
  )
}

const SEPARATORS = [[',', 'Comma'], [';', 'Semicolon'], ['\t', 'Tab'], ['|', 'Upright line'], [' ', 'Space']], DECIMALS = [['.', 'Point, 1.5'], [',', 'Comma, 1,5']], FIRST = [[true, 'Names of the columns'], [false, 'Data already']]
/** For a file whose separator, decimal sign or first row was taken wrongly. A workbook says what its cells are, and in JSON only the numbers that are texts need a sign. */
const CHOICES = { csv: ['separator', 'decimal', 'header'], xlsx: ['header'], json: ['decimal'] }
function ReadAgain({ plan }) {
  const { table, source } = plan, has = CHOICES[table.format], how = { part: source.how?.part, ...Object.fromEntries(has.map((k) => [k, table[k]])) }
  const Pick = ({ name, of, options }) => has.includes(of) && <label className="ml-param"><span className="ml-param-name">{name}</span><Select size="large" value={how[of]} onChange={(v) => plan.read(source.from, { name: source.name, how: { ...how, [of]: v } })} options={options.map(([value, label]) => ({ value, label }))} /></label>
  return <div className="mlst-choices"><Pick name="Between two cells stands" of="separator" options={SEPARATORS} /><Pick name="Decimal sign" of="decimal" options={DECIMALS} /><Pick name="The first row holds" of="header" options={FIRST} /></div>
}

function Save({ plan }) {
  const [state, set] = useState('idle'), [trouble, setTrouble] = useState(null), { table, source } = plan
  useEffect(() => { set('idle'); setTrouble(null) }, [table])
  const save = async () => {
    set('busy'); setTrouble(null)
    try { const { saveDataset } = await flow(); await saveDataset({ name: source.name, table, recipe: plan.numbers().recipe }); set('done') } catch (e) { setTrouble(e); set('idle') }
  }
  return <>
    <Button className="!min-h-[44px]" loading={state === 'busy'} disabled={state === 'done'} icon={<Bookmark size={16} />} onClick={save}>{state === 'done' ? 'Saved' : 'Save this table'}</Button>
    <p className="ml-small mlst-wide">Saving sends these columns to our server. They are deleted 14 days after you last use them, or after a year with an account.</p>
    {trouble && <div className="mlst-wide"><Soon high={0}><Trouble of={trouble} on={{ retry: save }} quiet /></Soon></div>}
  </>
}

const NOTES = 5 // so many oddities of a table are said at once

function DataPart({ plan, box, foot, onLeave }) {
  const [look, setLook] = useState(false), [other, setOther] = useState(false), [every, setEvery] = useState(false), { table, source, progress, facts } = plan, cut = plan.pieces && /^Only the first .+ rows are used/, notes = (table.notes ?? []).filter((t) => plan.pieces !== 'on' || !cut.test(t)), short = notes.length > NOTES + 1 && !every, set = source.kind === 'sample' ? setOf(source.id) : null
  let data = null, trouble = null
  if (look) try { data = plan.numbers().data } catch (e) { trouble = e }
  const shown = facts.large ? `The first ${many(table.n)} of ${facts.large.about ? 'about ' : ''}${many(facts.large.rows)} rows, ${plural(table.columns.length, 'column')}` : rowsText(table)
  const aside = <p className="ml-small">{shown}{progress && <span role="status"> · still reading, {many(progress.rows)} rows so far</span>}</p>
  return (
    <Sheet plan={plan} name="data" box={box} aside={aside} foot={foot}>
      {plan.trouble && <Soon high={0}><Trouble of={plan.trouble} quiet /></Soon>}
      {notes.length > 0 && <ul className="mlst-notes">{(short ? notes.slice(0, NOTES) : notes).map((t) => <li key={t}>{t}</li>)}</ul>}
      {short && <Button variant="subtle" className="!min-h-[44px] mlst-more" onClick={() => setEvery(true)}>And {notes.length - NOTES} more</Button>}
      {plan.pieces && (
        <div className="mlst-row">
          <p className="ml-small mlst-grow">{plan.pieces === 'on' ? 'The file is read in pieces while a model learns, so all of its rows are used.' : `The file has ${source.more.about ? 'about ' : ''}${many(source.more.rows)} rows. A model that reads it in pieces can learn from all of them.`}</p>
          <Button className="!min-h-[44px]" data-pieces onClick={() => plan.inPieces(plan.pieces !== 'on')}>{plan.pieces === 'on' ? `Use the first ${many(table.n)} rows only` : 'Learn from all rows, in pieces'}</Button>
        </div>
      )}
      {source.from && table.tables?.length > 1 && <label className="ml-param mlst-which"><span className="ml-param-name">Table in this file</span><Select size="large" showSearch value={table.part} onChange={(part) => plan.read(source.from, { name: source.name, how: { part } })} options={table.tables.map((t) => ({ value: t, label: t }))} /></label>}
      <Table plan={plan} />
      <div className="mlst-row">
        <p className="ml-small mlst-grow">Press the name of a column to predict it, leave it out, or have it read in another way.</p>
        <Button className="!min-h-[44px]" aria-expanded={look} onClick={() => setLook(!look)}>{look ? 'Hide the pictures' : 'Show as pictures'}</Button>
        {source.from && CHOICES[table.format] && <Button className="!min-h-[44px]" aria-expanded={other} onClick={() => setOther(!other)}>Read it differently</Button>}
        {table.whole !== false && source.kind !== 'sample' && source.kind !== 'dataset' && <Save plan={plan} />}
        <Button className="!min-h-[44px]" onClick={onLeave}>Another table</Button>
      </div>
      <Credit of={set} className="mlst-credit" />
      {other && source.from && CHOICES[table.format] && <ReadAgain plan={plan} />}
      {trouble && <Trouble of={{ title: 'These columns don’t work yet', message: trouble.message }} quiet />}
      {data && <Soon high={300}><Look data={data} onColumn={(j, act) => { const name = data.names[j], c = table.columns.find((x) => x.name === name) ?? table.columns.find((x) => name.startsWith(`${x.name} = `)); if (act === 'scale') plan.put({ scale: 'standard' }); else if (c) plan.use(c.at, false) }} /></Soon>}
    </Sheet>
  )
}

/** What the page begins with: the words, and with ?model= the model that is taken. */
function Head({ slug }) {
  const entry = slug && MODELS.find((m) => m.slug === slug && m.title)
  return (
    <header className="mlst-head">
      <h1 ref={followText} className="text-title">Train on your own <span className="serif-accent text-grad">data</span></h1>
      {entry
        ? <p className="ml-lead"><b>{entry.title}</b> is chosen. Bring a table and it learns from yours. <Link className="ml-link" to={`/ml/${slug}`}>How it works</Link></p>
        : <p className="ml-lead">Bring a table, choose what to predict, watch a model learn it, and ask it about new rows.</p>}
    </header>
  )
}

/** Train at the lower edge of a phone. It comes after the scroll that calls for it, and the round button back to the top looks at its corner only on a scroll: so it speaks up. */
function Strip({ children }) {
  useEffect(() => { const look = () => window.dispatchEvent(new Event('scroll')); look(); return look }, [])
  return <div className="mlst-bottom" data-own-corner role="group" aria-label="Training">{children}</div>
}

export default function Studio() {
  const [address, putAddress] = useAddress(), wanted = address.get('run'), [held, setHeld] = useState(!!wanted)
  const plan = usePlan({ set: address.get('set'), model: address.get('model'), held }), { stage, facts, open, model, entry, slug, put, read } = plan
  const live = useRef(null), t = useTraining(live), [state, remoteId, counted, runs] = useRead(t, (r) => [r.state, r.remote?.id, r.flow?.rowsAll ?? null, r.remote?.where ?? r.job?.where]), [job, setJob] = useState(null), [trouble, setTrouble] = useState(null), asked = useRef(wanted ? null : address.get('table')), [busyOpen, setBusyOpen] = useState(!!(wanted || asked.current))
  const beside = useKept(t, job), compared = useMemo(() => (address.get('compare') ?? '').split(',').filter((x) => /^[\w-]{1,40}$/.test(x)).slice(0, 6), [address])
  const place = useMemo(() => (stage === 'ready' ? placeJob(plan) : null), [stage, facts, plan.source, slug, plan.params, plan.way, model, entry, plan.most, plan.plain]) // eslint-disable-line react-hooks/exhaustive-deps -- of the plan only what it reads
  const byItself = plan.where === 'auto', auto = useAuto(byItself ? place : null)
  const busy = state === 'running' && job?.source.kind !== 'model', where = placeShown({ picked: plan.where, best: auto.where, busy, ordered: t.job?.where, at: runs }) // a run fills the lines itself: while it trains the sentence has its place
  const panel = useRef(null), go = useRef(null), training = useRef(null), [near, setNear] = useState(true), [inside, setInside] = useState(false), [card, setCard] = useState({ can: false, word: null })

  /** What was trained leaves the page. A run that goes on somewhere else goes on there. */
  const clear = useCallback(() => { if (t.state === 'running' && t.remote?.id) t.end(); else t.stop(); setJob(null); setHeld(false); setTrouble(null); putAddress({ run: null, compare: null }) }, [t, putAddress])
  const empty = useCallback(() => { plan.leave(); putAddress({ set: null }) }, [plan.leave, putAddress]) // eslint-disable-line react-hooks/exhaustive-deps
  const leave = useCallback(() => { clear(); empty(); window.scrollTo({ top: 0 }) }, [clear, empty])
  /** Whatever somebody brings: a table, or a model that was downloaded here. */
  const bringIn = useCallback(async (from) => {
    setTrouble(null)
    try {
      const saved = await savedModel(from)
      if (!saved) { clear(); read(from); return }
      const now = await jobOfFile(saved)
      clear(); empty(); setJob(now)
    } catch (e) { setTrouble(e) }
  }, [read, empty, clear])
  const dragging = useAnywhere(bringIn)

  // ── A run of another day ──
  const openRun = useCallback(async (id) => {
    setBusyOpen(true); setTrouble(null); setHeld(true)
    try {
      await t.open(id)
      const found = await jobAgain(t, id, await flow())
      if (found.plan?.only) plan.take(found.plan.id, null, found.plan.chosen)
      else if (found.plan) { const { chosen, set, recipe, ...source } = found.plan; plan.bring({ table: found.table, recipe, ...source }, { ...chosen, ...(set ? { set } : {}) }) } else empty()
      setJob(found.job); putAddress({ run: id, compare: null })
    } catch (e) { setTrouble(e); putAddress({ run: null }); setHeld(false) }
    setBusyOpen(false)
  }, [t, plan.bring, plan.take, empty, putAddress]) // eslint-disable-line react-hooks/exhaustive-deps
  const first = useRef(wanted)
  useEffect(() => { const id = first.current; first.current = null; if (id) openRun(id) }, [openRun])
  const openTable = async (x) => { setTrouble(null); try { const { openDataset } = await flow(); clear(); plan.bring(await openDataset(x.id)) } catch (e) { setTrouble(e) } }
  // A link to a saved table (/player) opens it once. After that the address is as it would be after opening it here.
  useEffect(() => { const id = asked.current; asked.current = null; if (id) openTable({ id }).then(() => { putAddress({ table: null }); setBusyOpen(false) }) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // the address keeps what a link can bring back; a sample also while it loads, and when it did not arrive
  useEffect(() => { if (!busyOpen && !first.current) putAddress({ ...(stage !== 'empty' && { set: plan.source?.kind === 'sample' ? plan.source.id : null }), model: plan.liked }) }, [stage, busyOpen, plan.source, plan.liked]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (remoteId && job && !job.again) { if (state === 'running' || t.remote?.where !== 'browser') putAddress({ run: remoteId }); keepForm(remoteId, job) } }, [remoteId, job]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (state !== 'running' && t.remote?.where === 'browser' && address.get('run') === remoteId) putAddress({ run: null }) }, [state, remoteId]) // eslint-disable-line react-hooks/exhaustive-deps -- a run in this browser can be found again only until it ends

  const train = async (more = {}) => {
    if (plan.progress) return
    setTrouble(null)
    let now
    try { now = await jobOf(plan, { where, auto: byItself, ...more }) } catch (e) { if (!e.friendly) { setTrouble({ title: 'It can’t begin yet', message: 'The columns could not be turned into numbers. Choose other ones and try again.' }); return } setTrouble({ code: e.code, title: 'It can’t begin yet', message: e.message }); put({ open: 'columns' }); return }
    const { start, ...rest } = now
    putAddress({ run: null, compare: null }); setHeld(false); setJob(rest); put({ open: null })
    t.start(start)
  }
  const on = {
    ...(!job?.only && { here: () => { put({ where: 'browser' }); train({ where: 'browser', auto: false }) }, server: () => { put({ where: 'server' }); train({ where: 'server', auto: false }) } }), retry: () => train(),
    fewer: (data) => { put({ most: data?.rows ?? Math.max(1, Math.floor((job?.rows ?? facts.n) / 2)) }); setAgain((k) => k + 1) }, settings: () => put({ open: 'model' }), anew: () => train(),
    ...(job?.source.kind === 'file' && { pick: () => chooseFile(bringIn) }),
  }
  const [again, setAgain] = useState(0), latest = useRef(train)
  latest.current = train
  useEffect(() => { if (again) latest.current() }, [again]) // once the smaller number of rows stands in the plan
  const jumped = useRef(null)
  // a large file has been counted to its end: the number that was an estimate is exact now
  useEffect(() => {
    if (!counted || !job?.large?.about) return
    const exact = { ...job, rows: counted, large: { ...job.large, rows: counted, about: false } }
    jumped.current = exact; setJob(exact); plan.counted(counted); if (remoteId) keepForm(remoteId, exact)
  }, [counted, job]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (job && jumped.current !== job) { jumped.current = job; if (job.table || job.only) glide(training.current); else window.scrollTo({ top: 0 }) } }, [job])
  const alone = job && stage === 'empty'
  const reads = stage === 'ready' ? plan.progress : null // the table is there, the rest of its rows is not
  const can = stage === 'ready' && !reads && model && (!facts.only || card.can) && (!byItself || auto.can) && facts.used.length > 0 && (!facts.asks || facts.answer)

  const before = useRef(stage)
  // a part that is opened by hand comes into view when it would begin below the fold
  useEffect(() => { const el = panel.current; if (open && el && before.current === 'ready' && el.getBoundingClientRect().top > window.innerHeight * 0.6) glide(el, 'nearest') }, [open])
  useEffect(() => { // a table that was chosen far down the page: back to the sentence
    if (stage === 'ready' && before.current !== 'ready' && !job && go.current?.getBoundingClientRect().top < 0) window.scrollTo({ top: 0 })
    before.current = stage
  }, [stage, job])
  useEffect(() => { // is the button in the sentence in view?
    if (!go.current) { setNear(true); return undefined }
    const io = new IntersectionObserver((l) => setNear(l.at(-1).isIntersecting), { rootMargin: '-70px 0px 0px' })
    io.observe(go.current)
    return () => io.disconnect()
  }, [stage])
  useEffect(() => { // does the sheet go on below the window? Only then a phone gets the button at its lower edge
    const el = panel.current
    if (!open || !el) { setInside(false); return undefined }
    const look = () => { const r = el.getBoundingClientRect(); setInside(r.top < window.innerHeight - 160 && r.bottom > window.innerHeight + 8) }
    const size = new ResizeObserver(look)
    look(); size.observe(el); window.addEventListener('scroll', look, { passive: true })
    return () => { size.disconnect(); window.removeEventListener('scroll', look) }
  }, [open, stage])

  const button = (variant) => (busy
    ? <Button size="large" icon={<Square size={16} />} className="mlst-go" onClick={() => t.stop()}>Stop</Button>
    : <Button variant={variant ?? 'primary'} size="large" icon={reads ? null : <Play size={17} />} className="mlst-go" disabled={!can} aria-describedby={tells ? 'mlst-goes' : undefined} data-train={variant ? undefined : ''} onClick={() => train()}>{reads ? `Reading, ${Math.floor(100 * Math.min(1, reads.read / (reads.bytes || 1)))}%` : job ? 'Train again' : 'Train'}</Button>)
  // a small table stays here and is done at once: nothing to say then
  const tells = byItself && !busy && auto.say && open !== 'where' && (where !== 'browser' || !auto.can || auto.ms > SOON), goes = byItself && !busy && where !== 'browser' ? auto.note : null
  const foot = <>{facts?.only && card.word && <p className="ml-small">{entry?.title} {card.word}.</p>}{goes && open !== 'where' && <p className="ml-small">{capital(IN[where])}. {goes}</p>}{button(near ? 'secondary' : 'primary')}</>
  const says = trouble && <Soon high={0}><Trouble of={trouble} on={{ ...on, here: undefined, server: undefined, retry: undefined, anew: undefined, pick: undefined }} quiet /></Soon>

  return (
    <div className="mlst" data-stage={stage}>
      {stage === 'ready' ? (
        <>
          <header className="mlst-plan">
            <h1 className="sr-only">Train on your own data</h1>
            <Sentence plan={plan} where={where} />
            <div ref={go} className="mlst-go-box">{button()}{plan.most && facts.n > plan.most && <p className="ml-small">It takes {many(plan.most)} of the rows. <Button variant="bare" className="ml-link" onClick={() => put({ most: null })}>Take all again</Button></p>}</div>
          </header>
          {plan.unfit && <p className="mlst-unfit" role="status"><b>{plan.unfit.title}</b> is not used here. {plan.unfit.why}</p>}
          {says}
          {tells && <p id="mlst-goes" className="mlst-goes">{auto.say} {goes}{auto.fit && <> <Button variant="bare" className="ml-link" onClick={() => put({ most: auto.fit.rows })}>Take {many(auto.fit.rows)} rows</Button></>}</p>}
          {facts.only && <CardState set={facts.only} job={place} onCan={setCard} onDigits={(id) => { clear(); plan.take(id) }} onFit={(rows) => put({ most: rows })} steady={open === 'model'} />}
          {open === 'data' && facts.only && <Sheet plan={plan} name="data" title="The pictures" box={panel} aside={<p className="ml-small">{sizeText(setOf(facts.only))}</p>} foot={foot}><Pictures of={setOf(facts.only)} onLeave={leave} /></Sheet>}
          {open === 'data' && !facts.only && <DataPart plan={plan} onLeave={leave} box={panel} foot={foot} />}
          {open && open !== 'data' && (
            <Sheet key={open} plan={plan} name={open} box={panel} foot={foot}>
              {open === 'question' && <Question plan={plan} />}
              {open === 'columns' && <Columns plan={plan} />}
              {open === 'model' && <Models plan={plan} />}
              {open === 'where' && <Soon><Where job={place} value={plan.where} onChange={(where) => put({ where })} onFit={({ rows, where }) => put({ most: rows, where })} /></Soon>}
            </Sheet>
          )}
        </>
      ) : busyOpen ? <><Head /><p className="ml-lead mlst-opening" role="status">Looking for your {address.get('table') ? 'table' : 'run'}</p></>
        : alone ? (
          <header className="mlst-head">
            <h1 ref={followText} className="text-title">{job.name}</h1>
            <p className="ml-lead">{job.source.kind === 'model' ? <>{job.entry.title}, trained before{job.full.target ? <> to predict <b>{job.full.target.name}</b></> : ''} from {plural(job.fields.length, 'column')}. It runs in this browser.</> : 'The table of this run is not here, so you see what the run itself has kept.'}</p>
            <div className="mlst-row"><Button icon={<ArrowLeft size={17} />} className="!min-h-[44px]" onClick={leave}>Start with a table</Button></div>
          </header>
        ) : compared.length > 1 && stage === 'empty' ? <Chosen ids={compared} onIds={(ids) => putAddress({ compare: ids.join(',') })} onOpen={openRun} onBack={leave} /> : (
          <>
            <Head slug={address.get('model')} />
            {says}
            {plan.trouble && <Soon high={0}><Trouble of={plan.trouble} quiet /></Soon>}
            <Soon high={0}><Going onOpen={openRun} /></Soon>
            <Start plan={{ ...plan, read: bringIn }} dragging={dragging} saved={<Work onRun={openRun} onTable={openTable} onCompare={(ids) => { putAddress({ compare: ids.join(','), set: null, run: null }); window.scrollTo({ top: 0 }) }} />} />
          </>
        )}

      <div ref={training} className="mlst-after" hidden={!job} data-alone={alone || undefined}>
        <div ref={live}>{job && job.source.kind !== 'model' && <Running run={t} job={job} on={on} />}</div>
        {job?.source.kind === 'model' && <Use run={job.run} job={job} result={job.run.result} />}
        {job && job.source.kind !== 'model' && (state === 'done' || state === 'stopped') && <Result run={t} job={job} beside={beside} onOther={stage === 'ready' ? () => { put({ open: 'model' }); window.scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' }) } : null} />}
        {job && state === 'done' && <SupportLine kind="model" ready />}
      </div>

      {stage === 'ready' && !near && inside && !busy && (
        <Strip><p><b>{entry?.title ?? 'No model yet'}</b> {(facts.only && card.word) || `on ${plural(facts.large ? facts.rows : facts.n, 'row')}${goes && !place.from?.set ? `, sent to ${PLACES[where]}` : ''}`}</p>{button('primary')}</Strip>
      )}
      {dragging && stage === 'ready' && <div className="mlst-over" aria-hidden><p className="text-h2">Let go to read it</p></div>}
    </div>
  )
}
/** What Where has to know: how much there is, and whether the server can make it on its own. */
const placeJob = (plan) => {
  const { facts, source, slug, params, way, model, entry, most } = plan, large = facts.large && entry?.stream
  const rows = large ? facts.rows : Math.min(rowsFor(entry, facts.n), most ?? Infinity)
  return { slug, rows, columns: facts.d, classes: facts.classes || undefined, bytes: large ? facts.large.bytes : rows * facts.d * 8, params, way, model, ...(large ? (facts.large.made ? { large: facts.large.made } : { file: source.file }) : plan.plain && (facts.only || rows === facts.n) ? { from: { set: source.id } } : {}) } // of a part of its rows the rows themselves are sent
}
