// The first screen: what decides a run on the left, the living picture on the right.
// The first run starts by itself. While runs are quick, a change trains anew at once;
// a slow one waits for the button, and the page says that the picture is the old one.
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Dices, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { Button } from '../../../components/ui'
import { still } from '../../../components/redesign/motion'
import useMedia from '../../../hooks/useMedia'
import { Stage } from '../../stage'
import { useRead } from '../run/training'
import Controls, { TrainOrStop } from './Controls'
import Hold from './Hold'
import Sets, { useData } from './Sets'
import Sheet from './Sheet'
import { firstSetup, onSet, otherOf, readSetup, worldOf, writeSetup } from './setup'

const Compare = lazy(() => import('./Compare'))
const Draw = lazy(() => import('./live/Draw'))
const Scores = lazy(() => import('../analysis/Scores'))

const SETTLE = 260, QUICK = 1500 // ms: a slider has come to rest; a run that may start by itself
const MANY = 6e8 // operations: what is surely not quick before anything was measured
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/** The setup, and the address that says the same. */
export function useSetup(loaded) {
  const { search } = useLocation(), go = useNavigate()
  const [setup, setSetup] = useState(() => readSetup(search, loaded)), written = useRef(search)
  useEffect(() => {
    const t = setTimeout(() => {
      const next = writeSetup(setup, loaded, window.location.search)
      if (next === window.location.search) return
      written.current = next
      go({ search: next, hash: window.location.hash }, { replace: true, preventScrollReset: true })
    }, 350)
    return () => clearTimeout(t)
  }, [setup, loaded, go])
  useEffect(() => { if (search !== written.current) { written.current = search; setSetup(readSetup(search, loaded)) } }, [search, loaded])
  return [setup, setSetup]
}

/** What the drawings call the classes and the axes. */
export const namesOf = ({ page, model }, data) => ({ ...(model.task === 'clustering' ? { class: 'Group' } : { classes: data?.classes ?? undefined }), ...page.stage.names })

export function Problem({ text, onBack }) {
  return (
    <div className="mlm-problem" role="alert">
      <p className="text-h3 font-semibold">This run has no result.</p>
      <p className="ml-quiet">{text}</p>
      <Button className="!min-h-[44px]" icon={<RotateCcw size={17} />} onClick={onBack}>Back to the start settings</Button>
    </div>
  )
}

/** Lays a note over the main picture of the stage, wherever the stage has put it. */
function useOverPicture(stage, note, on) {
  useLayoutEffect(() => {
    const picture = on && stage.current?.querySelector('.mls-main')
    if (!picture) return undefined
    const lay = () => { const a = stage.current.getBoundingClientRect(), b = picture.getBoundingClientRect(); Object.assign(note.current.style, { left: `${b.left - a.left}px`, top: `${b.top - a.top}px`, width: `${b.width}px`, height: `${b.height}px` }) }
    const ro = new ResizeObserver(lay)
    ro.observe(picture); ro.observe(stage.current)
    return () => ro.disconnect()
  }, [stage, note, on])
}

export const PHONE = '(max-width: 699px), (max-height: 499px)'
export default function Desk({ loaded, t, box, setup, setSetup, onData, acts }) {
  const { page, model } = loaded, { slug } = page
  const side = useMedia('(min-width: 1000px) and (min-height: 500px)'), sheet = !side, phone = useMedia(PHONE), tall = useMedia('(min-width: 1000px) and (min-height: 940px)')
  const { data, error: lost, ready } = useData(loaded, setup), [drawing, setDrawing] = useState(false), sketch = useRef(null)
  const [state, error, result, trainedOn] = useRead(t, (r) => [r.state, r.error, r.result, r.job?.data])
  const [asked, setAsked] = useState(null), [open, setOpen] = useState(false) // asked: the setup of the run on show
  const speed = useRef(null)

  useEffect(() => { onData(data) }, [data, onData])
  useEffect(() => { if (result) speed.current = result.ms }, [result])

  const { other, ...own } = setup, usual = writeSetup(setup, loaded) === '', stale = asked !== null && !same(asked, own)
  const train = useCallback((now = setup) => {
    const { other: _, ...mine } = now
    t.start({ slug, data, params: mine.params, way: mine.way, seed: mine.seed, show: page.stage.show })
    setAsked(mine)
  }, [t, slug, data, page, setup])

  const quick = useMemo(() => {
    const { ops = 0 } = model.cost({ n: data?.n ?? 0, d: data?.d ?? 0, classes: data?.classes?.length ?? 0, params: setup.params, way: setup.way, look: true })
    return ops < MANY && (speed.current ?? 0) < QUICK
  }, [model, data, setup, result]) // eslint-disable-line react-hooks/exhaustive-deps
  const old = stale && !quick && !drawing && state !== 'running', note = useRef(null)
  useOverPicture(box, note, old)
  const due = ready && !other && !drawing && (asked === null || (stale && quick))
  useEffect(() => {
    if (!due) return undefined
    const wait = setTimeout(() => train(), asked === null ? 0 : SETTLE)
    return () => clearTimeout(wait)
  }, [due, train, asked])

  const change = (now, at = false) => { const next = { ...setup, ...now }; setSetup(next); if (at) train(next) }
  const back = () => setSetup(firstSetup(loaded))
  const take = (id) => { setDrawing(false); setSetup(onSet(loaded, setup, id)) }
  const draw = () => { t.pause(); setDrawing(true); if (!side) box.current.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' }) }
  const drawn = (now) => { setDrawing(false); if (now) { setAsked(null); setSetup({ ...setup, drawn: now }) } } // trains as soon as the new data is there, however long it takes
  const press = () => { if (!drawing) train(); else if (sketch.current) drawn(sketch.current) }
  // What shows a run belongs to the data of this run, also while other data is already chosen.
  const on = (asked && trainedOn) || data, names = useMemo(() => namesOf(loaded, on), [loaded, on]), next = useMemo(() => namesOf(loaded, data), [loaded, data])

  if (other) return <Suspense fallback={<div className="mlm-stage" data-wait />}><Compare loaded={loaded} data={data} ready={ready} setup={setup} setSetup={setSetup} names={next} onLeave={() => { setAsked(null); setSetup({ ...setup, other: null }) }} /></Suspense>

  const scores = <div className="mlm-after" aria-live="polite">{result && state !== 'running' ? <Hold of={result}><Suspense fallback={null}><Scores model={model} result={result} data={on?.n ? on : undefined} compact /></Suspense></Hold> : null}</div>
  const controls = <Controls loaded={loaded} setup={setup} change={change} onSet={take} onDraw={draw} run={t} stale={stale && !quick} onTrain={press} tiles={!sheet} whole={side}>{side && tall && scores}</Controls>
  const openSheet = () => { setOpen(true); box.current.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' }) }
  return (
    <>
      <div className="mlm-desk" data-mode={side ? 'side' : 'sheet'}>
        {side && controls}
        {sheet && (
          <div className="mlm-short">
            <Sets loaded={loaded} setup={setup} onChange={take} onDraw={draw} />
            <div className="mlm-short-go">
              <TrainOrStop run={t} fresh={asked === null || (stale && !quick)} onTrain={press} />
              {(model.params.length > 0 || model.ways.length > 1) && <Button size="large" icon={<SlidersHorizontal size={17} />} aria-haspopup="dialog" aria-expanded={open} onClick={openSheet}>Settings</Button>}
              <Button size="large" className="mlm-dice" icon={<Dices size={19} />} aria-label="Train with other random numbers" onClick={() => change({ seed: setup.seed + 1 }, true)} />
            </div>
          </div>
        )}
        <div ref={box} className="ml-panel mlm-stage" data-stale={(stale && !quick) || undefined} data-wait={(!ready && !lost) || undefined} data-draws={drawing || undefined}>
          {drawing ? <Suspense fallback={null}><Draw world={data.world} first={worldOf(model, setup.set)} now={sketch} onDone={drawn} /></Suspense> : lost || state === 'failed' ? <Problem text={lost ?? error} onBack={back} /> : <Stage fill run={t} views={page.stage.views} phases={page.phases.filter((p) => !p.ways || p.ways.includes(asked?.way ?? setup.way))} math={page.math} names={names} room={usual ? loaded.room : undefined} />}
          <p ref={note} className="mlm-stale" role="status">{old ? <span>This is the run before your change</span> : null}</p>
        </div>
      </div>
      {sheet && open && <Sheet title="Settings" onClose={() => setOpen(false)}>{controls}</Sheet>}
      {!(side && tall) && scores}
      {phone && acts && <div className="mlm-acts">{acts}</div>}
    </>
  )
}

export const secondRun = (setup, model) => otherOf(setup, model)
