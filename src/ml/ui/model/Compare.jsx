// Two runs beside each other: the same data and the same random numbers, each with its
// own way and settings, one bar for both, and their curves over each other.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Popover } from 'antd'
import { Dices, Play, SlidersHorizontal, X } from 'lucide-react'
import { Button } from '../../../components/ui'
import { SCORES } from '../../core/metrics.js'
import { Say, Transport, View } from '../../stage'
import { words } from '../../stage/fmt.js'
import { Mark } from '../../stage/marks.jsx'
import { shown } from '../parts/Param'
import { Training, useRead } from '../run/training'
import { Params, Ways } from './Controls'
import Sets from './Sets'
import { paramsOf } from './setup'
import { Together } from './together'

const TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], SETTLE = 260

/** Every value named `key` over the steps of a run, the last one of each step. */
export function curveOf(frames, key) {
  const x = [], y = []
  for (const f of frames) { const v = f.values?.[key]; if (!Number.isFinite(v)) continue; if (x.at(-1) === f.step) y[y.length - 1] = v; else { x.push(f.step); y.push(v) } }
  return { x, y }
}
/** The value to compare by: the loss, or the first one that all runs have. */
export function valueOf(runs) {
  const keys = runs.map((r) => Object.keys(r.frames[0]?.values ?? {}))
  return keys[0]?.find((k) => k === 'loss' && keys.every((l) => l.includes(k))) ?? keys[0]?.find((k) => keys.every((l) => l.includes(k))) ?? null
}
export function Curves({ runs, all, labels, high = 'fill' }) {
  useRead(all); const key = valueOf(runs)
  const counts = runs.map((r) => r.count).join()
  const lines = useMemo(() => (key ? runs.map((r, i) => ({ label: labels[i], tone: TONES[i % 8], ...curveOf(r.frames, key) })) : []), [key, counts, labels.join('|')]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!key || !lines.some((l) => l.x.length > 1)) return null
  const at = all.frames[all.at]?.step ?? 0
  return <View id="series" high={high} head title={key === 'loss' ? 'Loss in each round' : `${words(key)} in each round`} view={{ x: lines.reduce((a, l) => (l.x.length > a.length ? l.x : a), []), lines, at, axes: { x: 'Round', y: key === 'loss' ? 'Loss' : words(key) } }} />
}

const isBetter = (a, b, way) => (way === 'up' ? a > b : a < b)
function Duel({ runs, labels }) {
  const [a, b] = runs.map((r) => r.result)
  if (!a || !b) return null
  const rows = []
  const put = (name, x, y, better, form) => Number.isFinite(x) && Number.isFinite(y) && rows.push({ name, x, y, better, form })
  put('Loss at the end', a.values?.loss, b.values?.loss, 'down')
  put('Rounds', a.steps, b.steps, 'down')
  const on = a.scores.test && b.scores.test ? 'test' : 'train'
  for (const k of Object.keys(a.scores[on] ?? {}).slice(0, 4)) put(`${SCORES[k]?.label ?? words(k)}${on === 'test' ? ', unseen rows' : ''}`, a.scores[on][k], b.scores[on]?.[k], SCORES[k]?.better ?? 'up', SCORES[k]?.form)
  const as = (v, form) => (form === 'percent' ? `${(v * 100).toFixed(1)} %` : shown(+v.toPrecision(4), 4))
  return (
    <table className="mlm-duel">
      <caption className="sr-only">The two runs in numbers</caption>
      <thead><tr><td />{labels.map((l, i) => <th key={i} scope="col"><Mark tone={TONES[i]} /> {l}</th>)}</tr></thead>
      <tbody>{rows.map(({ name, x, y, better, form }) => {
        const close = Math.abs(x - y) <= 1e-3 * Math.max(Math.abs(x), Math.abs(y))
        return <tr key={name}><th scope="row">{name}</th>{[[x, y], [y, x]].map(([v, o], i) => <td key={i} className="ml-num" data-best={(!close && isBetter(v, o, better)) || undefined}>{as(v, form)}{!close && isBetter(v, o, better) && <span className="sr-only"> (better)</span>}</td>)}</tr>
      })}</tbody>
    </table>
  )
}

function Half({ run, all, i, part, model, name, onChange, view, names }) {
  const at = useRead(all, (x) => x.places[i] ?? 0), count = useRead(run, (r) => r.count), error = useRead(run, (r) => r.error)
  const some = paramsOf(model, part.way).length > 0
  return (
    <section className="ml-panel mlm-half" aria-label={name}>
      <div className="mlm-half-top">
        <Mark tone={TONES[i]} />
        {model.ways.length > 1 ? <Ways model={model} list say={false} label={`Way of the ${i ? 'second' : 'first'} run`} value={part.way} onChange={(way) => onChange({ ...part, way })} /> : <b>{name}</b>}
        {some && <Popover trigger="click" placement="bottomRight" content={<div className="ml bench mlm-pop"><Params model={model} way={part.way} values={part.params} whole={false} most={8} onChange={(id, v) => onChange({ ...part, params: { ...part.params, [id]: v } })} /></div>}>
          <Button className="mlm-dice" icon={<SlidersHorizontal size={17} />} aria-label={`Settings of the ${i ? 'second' : 'first'} run`} title="Settings" />
        </Popover>}
      </div>
      <div className="mlm-half-view">{error ? <p className="ml-small p-5" role="alert">{error}</p> : count > 0 && <View id={view.id ?? view} {...(typeof view === 'object' ? view : {})} frames={run.frames} at={Math.min(at, count - 1)} names={names} />}</div>
      <p className="mlm-half-say">{run.frames[Math.min(at, count - 1)]?.say}</p>
    </section>
  )
}

const nameParts = (model, parts) => {
  const labels = parts.map((p) => model.ways.find((w) => w.id === p.way).label)
  if (labels[0] !== labels[1]) return labels
  const p = paramsOf(model, parts[0].way).find((x) => parts[0].params[x.id] !== parts[1].params[x.id])
  return p ? parts.map((x) => `${p.label} ${p.kind === 'choice' ? p.choices.find(([v]) => v === x.params[p.id])?.[1] : p.kind === 'switch' ? (x.params[p.id] ? 'on' : 'off') : shown(x.params[p.id])}`) : ['First run', 'Second run']
}

export default function Compare({ loaded, data, ready, setup, setSetup, names, onLeave }) {
  const { page, model } = loaded, { set, seed, way, params, other } = setup, box = useRef(null)
  const [runs] = useState(() => [new Training(), new Training()])
  const [all, setAll] = useState(() => new Together(runs))
  const parts = useMemo(() => [{ way, params }, other], [way, params, other]), labels = nameParts(model, parts)
  const mine = useRead(all, (x) => x.state)

  const train = () => {
    for (const [i, p] of parts.entries()) runs[i].start({ slug: page.slug, data, way: p.way, params: p.params, seed, show: page.stage.show }, { play: false })
    setAll((old) => { old.end(); return new Together(runs) })
  }
  const key = JSON.stringify([set, seed, parts]), begun = useRef(null)
  useEffect(() => {
    if (!ready || begun.current === key) return undefined
    const t = setTimeout(() => { begun.current = key; train() }, begun.current ? SETTLE : 0)
    return () => clearTimeout(t)
  }, [ready, key, data]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const io = new IntersectionObserver((list) => all.setSeen(list.at(-1).isIntersecting && !document.hidden)), tab = () => all.setSeen(!document.hidden)
    io.observe(box.current); document.addEventListener('visibilitychange', tab)
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', tab) }
  }, [all])
  useEffect(() => () => runs.forEach((r) => r.end()), [runs])

  const put = (i) => (part) => setSetup(i ? { ...setup, other: part } : { ...setup, ...part })
  const view = page.stage.views[0]
  return (
    <div ref={box} className="mlm-versus">
      <div className="mlm-shared">
        {page.stage.sets?.length > 0 && model.needs && <Sets ids={page.stage.sets} value={set} show={page.stage.show} onChange={(id) => setSetup({ ...setup, set: id })} />}
        <div className="mlm-short-go">
          <Button variant="primary" size="large" data-train icon={<Play size={17} aria-hidden />} onClick={train}>Train both</Button>
          <Button size="large" className="mlm-dice" icon={<Dices size={19} />} aria-label={`Train both with other random numbers, now ${seed}`} title="Other random numbers" onClick={() => setSetup({ ...setup, seed: seed + 1 })} />
          <Button size="large" icon={<X size={17} />} onClick={onLeave}>Back to one run</Button>
        </div>
      </div>
      <div className="mlm-halves">
        {parts.map((p, i) => <Half key={i} i={i} run={runs[i]} all={all} part={p} model={model} name={labels[i]} view={view} names={names} onChange={put(i)} />)}
        <section className="ml-panel mlm-both" aria-label="Both curves"><Curves runs={runs} all={all} labels={labels} /></section>
      </div>
      <div className="ml-panel mlm-bar"><Transport run={all} /></div>
      <div className="mlm-after" aria-live="polite">{mine === 'done' && <Duel runs={runs} labels={labels} />}</div>
    </div>
  )
}
