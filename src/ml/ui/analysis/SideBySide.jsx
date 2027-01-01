// Two to six runs beside each other: which one is best and whether that is more than luck, what was different, how each one learned.
//
//   <SideBySide runs={[run, …]} best={id} onOpen={(id) => …} onDrop={(id) => …} />
//     runs    made by runOf(source, { id, name, at, data, model, task, title }), source a Training or a run of the server
//     best    optional: the id that wins a draw
//     onOpen, onDrop   optional: then each run has a button for it
// Headings from h3 on. The colour of a run stays while others come and go.
import { useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { Button } from '../../../components/ui'
import View from '../../stage/View.jsx'
import { loadNumbers } from '../load.js'
import { scoresOf } from './facts.js'
import * as S from './say.js'
import { Chapter, Say } from './parts.jsx'
import { compareRuns, curvesBeside, differences, scoreRows } from './runs.js'

const MOST = 6
/** A tone for each run, by its id: the first one that is free. */
function useTones(runs) {
  const kept = useRef(new Map())
  return useMemo(() => {
    const old = kept.current, now = new Map(), free = [...'abcdefgh']
    for (const r of runs) if (old.has(r.id)) { now.set(r.id, old.get(r.id)); free.splice(free.indexOf(old.get(r.id)), 1) }
    for (const r of runs) if (!now.has(r.id)) now.set(r.id, free.shift())
    kept.current = now
    return runs.map((r) => now.get(r.id))
  }, [runs])
}
/** The names of the settings and scores, from the models themselves. Until they are here the ids are shown. */
function useModels(runs) {
  const [models, set] = useState({}), want = [...new Set(runs.map((r) => r.model))].join()
  useEffect(() => { let on = true; Promise.all(want.split(',').map((slug) => loadNumbers(slug).then((m) => [slug, m], () => [slug, null]))).then((list) => on && set(Object.fromEntries(list.filter((e) => e[1])))); return () => { on = false } }, [want])
  return models
}

function Lengths({ C, tones, target }) {
  const values = C.list.map((e) => e.value).filter(Number.isFinite), top = C.kind === 'class' ? 1 : Math.max(...values, 1e-12), at = (v) => `${Math.min(100, Math.max(0, (v / top) * 100))}%`
  return (
    <dl className="mla-versus mla-runs">
      {C.list.map((e, i) => {
        const won = C.next && e.rank > 0 && e.value === C.best.value
        return (
          <div key={e.run.id} data-best={won || undefined}>
            <dt><i className="mla-swatch" style={{ '--tone': `var(--ml-${tones[i]})` }} /><span>{e.run.name}</span>{won ? <b className="mla-won">Best</b> : C.best && Number.isFinite(e.value) ? <small>{S.behind(e, C.best, C, target)}</small> : null}</dt>
            <dd><span className="mla-len"><i style={{ width: Number.isFinite(e.value) ? at(e.value) : 0, '--tone': `var(--ml-${tones[i]})` }} />{e.high > e.low && <em style={{ left: at(e.low), width: `calc(${at(e.high)} - ${at(e.low)})` }} />}</span><strong>{e.text}</strong></dd>
          </div>
        )
      })}
    </dl>
  )
}

function Table({ runs, tones, scores, rest, onOpen, onDrop }) {
  const part = (title, rows) => rows.length > 0 && <tbody><tr><th className="mla-side-part" colSpan={runs.length + 1} scope="colgroup"><span>{title}</span></th></tr>{rows.map((r) => <tr key={r.id}><th scope="row">{r.label}</th>{r.cells.map((c, i) => <td key={runs[i].id} data-best={c.best || undefined}>{c.text ?? c}{c.best && <span className="sr-only"> (best)</span>}</td>)}</tr>)}</tbody>
  return (
    <div className="mla-side" tabIndex={0} role="region" aria-label="The runs beside each other" style={{ '--k': runs.length }}>
      <table>
        <thead><tr><td />{runs.map((r, i) => (
          <th key={r.id} scope="col"><span className="mla-side-name"><i className="mla-swatch" style={{ '--tone': `var(--ml-${tones[i]})` }} />{r.name}</span>
            {(onOpen || onDrop) && <span className="mla-side-acts">{onOpen && <Button variant="subtle" className="!min-h-[44px]" aria-label={`Open ${r.name}`} onClick={() => onOpen(r.id)}>Open</Button>}{onDrop && <Button variant="subtle" className="!min-h-[44px] !min-w-[44px]" title="Take it out" icon={<X size={16} aria-hidden />} aria-label={`Take ${r.name} out of the comparison`} onClick={() => onDrop(r.id)} />}</span>}</th>
        ))}</tr></thead>
        {part('Scores', scores)}{part('What differs', rest)}
      </table>
    </div>
  )
}

export default function SideBySide({ runs: all = [], best = null, onOpen = null, onDrop = null }) {
  const runs = useMemo(() => all.slice(0, MOST), [all]), tones = useTones(runs), models = useModels(runs)
  const target = runs[0]?.data?.target ?? '', scoreNames = useMemo(() => scoresOf(...Object.values(models)), [models]), C = useMemo(() => compareRuns(runs, best, { target, scoreNames }), [runs, best, target, scoreNames]), { head, note } = useMemo(() => S.runsHead(C), [C])
  const scores = useMemo(() => scoreRows(runs, C, { target, scoreNames }), [runs, C, target, scoreNames]), rest = useMemo(() => differences(runs, models), [runs, models])
  const curves = useMemo(() => curvesBeside(runs, tones), [runs, tones]), view = useMemo(() => curves && { title: curves.raw ? 'Loss over the steps' : 'Loss, from its first value to its lowest', lines: curves.lines, whole: curves.raw, ...(curves.raw ? {} : { span: [0, 1], range: [0, 1.02] }), axes: { x: curves.raw ? 'Step' : 'Share\u00a0of the\u00a0training' } }, [curves])
  if (runs.length < 2) return <div className="mla"><p className="mla-say">A comparison needs two runs or more.</p></div>
  return (
    <div className="mla" data-part="runs">
      <div className="mla-open ml-panel">
        <div className="mla-open-words"><Say className="mla-answer">{head}</Say><div aria-live="polite"><Say className="mla-say">{note}</Say></div></div>
        {C.score && <div className="mla-open-pic"><h3 className="mla-h4">{C.kind === 'class' ? 'Right answers' : `${C.score.id === 'mae' ? 'Off on average' : C.score.label}, ${C.score.up ? 'longer' : 'shorter'} is better`}</h3><Lengths C={C} tones={tones} target={target} /></div>}
      </div>
      <Chapter wide title="Beside each other" note={rest.length ? (runs.every((r) => r.model === runs[0].model) ? 'Settings that are not listed are the same in all of them.' : 'Settings that were left as they come are not listed.') : 'The settings are the same in all of them.'}><Table runs={runs} tones={tones} scores={scores} rest={rest} onOpen={onOpen} onDrop={onDrop} /></Chapter>
      {view && <Chapter title="How each one learned" say={S.curvesOfRuns(curves)} note={S.noCurve(curves.without)}><View id="series" view={view} head high="auto" /></Chapter>}
    </div>
  )
}
