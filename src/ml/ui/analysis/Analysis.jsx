// What a finished run is worth: the answer in one sentence, then the pictures for this kind of task, the most telling first.
//
//   <Analysis model={{ slug, model, page }} data={data} run={run} result={run.result} names={{ classes, target, columns }} opening />
//     model    the three of src/ml/load.js
//     data     the table of the run, the same object (or the same rows in the same order)
//     run      the Training (ui/run/training.js): its frames make the curve, its predict() is asked what the model looks at
//     result   of the run, from the browser or the server
//     names    optional: names of the classes, the answer and the columns, where they are not in data
//     task     optional: what was asked, for a model that serves several questions ('anomaly' or 'reduction')
//     opening  false leaves out the first panel, for a page that shows <Verdict> with the same props elsewhere
// Headings from h3 on. Keeps the width of its place. Pictures are worked out when they come near the screen; what trains again only when asked for.
import { useMemo, useRef, useState } from 'react'
import CategoryRail from '../../../components/redesign/ui/CategoryRail'
import { factsOf } from './facts.js'
import * as S from './say.js'
import { Alone, Chapter, Later } from './parts.jsx'
import { Calibration, Mixups, Threshold } from './Classes.jsx'
import { Against, AlongColumns, LeftOver } from './Amounts.jsx'
import Influence from './Influence.jsx'
import { canTrainAgain, Curve, mainCurve, MoreRows } from './Learning.jsx'
import { Apart, groupSetting, HowMany, Known, Traits } from './Groups.jsx'
import { opens } from './fewer.js'
import { Keeps, Near, Rebuilt, RowsMap, Ties } from './Fewer.jsx'
import { Limit, Strange } from './Unusual.jsx'
import Mistakes, { worstRows } from './Mistakes.jsx'
import { Opening } from './Verdict.jsx'
import { goTo } from './use.js'

function Wrong({ f }) {
  const [pick, setPick] = useState(0), [list, wrong] = useMemo(() => worstRows(f), [f])
  if (!list.length) return null
  return <Chapter wide title={wrong === 1 ? 'The one mistake' : 'The worst mistakes'} say={S.worst(list, f, f.rowName, wrong)} note="Wrong labels in the data often turn up here. Look at a row before you blame the model."><Mistakes f={f} list={list} pick={pick} onPick={setPick} /></Chapter>
}

/** The parts for this run, in their order: { key, label: for the line of links, part }. */
function partsOf({ f, run, data, curve }) {
  const { kind, at, k } = f, rows = at?.y && at.n > 1, asks = rows && at.rows && data?.X && typeof run?.predict === 'function' && (kind === 'class' || kind === 'number'), list = []
  const put = (when, key, label, title, part, high) => { if (when) list.push({ key, label, part: title ? <Later title={title} high={high}>{part}</Later> : part() }) }
  if (kind === 'class' && rows) {
    put(true, 'mixups', 'Mix-ups', null, () => <Mixups f={f} />)
    put(at.rows && f.near.hits < f.near.n, 'mistakes', 'Mistakes', 'The worst mistakes', () => <Wrong f={f} />)
    put(asks, 'influence', 'What it looks at', 'What it looks at', () => <Influence f={f} run={run} />, 560)
    put(at.P && f.present > 1 && k <= 50, 'limit', 'Limit', 'Where to draw the line', () => <Threshold f={f} />, 760)
    put(at.P, 'trust', 'Trust', 'Can its probabilities be trusted?', () => <Calibration f={f} />)
  }
  if (kind === 'number' && rows) {
    put(true, 'answers', 'Answers', 'Answered and real', () => <Against f={f} />, 560)
    put(asks, 'influence', 'What it looks at', 'What it looks at', () => <Influence f={f} run={run} />, 560)
    put(!f.r.exact, 'errors', 'Errors', 'What is left over', () => <LeftOver f={f} />)
    put(at.rows && data?.X && at.n >= 20 && !f.r.exact, 'left', 'Left to learn', 'Is there something left to learn?', () => <AlongColumns f={f} />)
  }
  if (kind === 'groups' && at) {
    put(data?.X && f.groups.groups.length > 1, 'apart', 'Each group', 'How well each group hangs together', () => <Apart f={f} />)
    put(data?.X && f.groups.groups.length > 1, 'traits', 'Traits', 'What sets the groups apart', () => <Traits f={f} />)
    put(data?.y && f.truth, 'known', 'Known classes', 'Against the classes you know', () => <Known f={f} />)
    put(data?.X && run?.job && (run.job.where ?? 'browser') === 'browser' && groupSetting(f) && data.n <= 20000, 'many', 'How many', null, () => <HowMany f={f} run={run} />)
  }
  const open = opens(f, run), { slug } = f, net = slug === 'autoencoder'
  if (open === 'strays') {
    put(true, 'unusual', 'Unusual rows', 'The most unusual rows', () => <Strange f={f} run={run} />, 520)
    put(true, 'limit', 'Limit', 'Where to draw the line', () => <Limit f={f} run={run} />, 480)
    put(net && data.d > 1, 'copies', 'Copies', 'What the copies lose', () => <Rebuilt f={f} run={run} />)
  }
  if (open === 'fewer') {
    put(true, 'map', 'Map', 'The rows in the new columns', () => <RowsMap f={f} run={run} />, 560)
    put((slug === 'pca' || slug === 'kernel-pca') && data.d > 1, 'keeps', 'What is kept', 'How much the new columns keep', () => <Keeps f={f} run={run} />)
    put(['pca', 'kernel-pca', 'independent-components', 'autoencoder'].includes(slug) && data.d > 1, 'ties', 'Ties', 'What the new columns are made of', () => <Ties f={f} run={run} />)
    put(['t-sne', 'umap', 'self-organising-map'].includes(slug), 'near', 'Neighbours', 'Do neighbours stay neighbours?', () => <Near f={f} run={run} />)
    put(net && data.d > 1, 'copies', 'Copies', 'What the copies lose', () => <Rebuilt f={f} run={run} />)
  }
  put(open === 'kept', 'keeps', 'What is kept', 'How much the new columns keep', () => <Keeps f={f} run={run} />)
  put(curve, 'training', 'Training', curve?.title, () => <Curve curve={curve} />)
  put(canTrainAgain(f, run), 'more', 'More rows', null, () => <MoreRows f={f} run={run} />)
  return list
}

export default function Analysis({ model, data: table, run, result, names = null, task = null, opening = true }) {
  const box = useRef(null), f = useMemo(() => (result ? factsOf({ model: model?.model, asked: task, data: table, result, names }) : null), [model, table, result, names, task])
  const curve = useMemo(() => (result ? mainCurve(run, result, f.kind, model?.model, { page: model?.page, asked: task }) : null), [run, result, f, model, task])
  if (!f) return null
  const parts = partsOf({ f, run, data: f.data, curve }) // for a large file the rows that were kept, not the table
  return (
    <div className="mla" data-part="analysis" ref={box} key={result.ms}>
      {opening && <Alone name="opening"><Opening f={f} /></Alone>}
      {parts.length > 2 && <div className="mla-rail"><CategoryRail kind="links" label="Parts of the analysis" options={parts.map(({ key, label }) => ({ key, label }))} onChange={(key) => goTo(box.current.querySelector(`[data-go="${key}"]`))} marks={false} /></div>}
      {parts.map(({ key, part }) => <div key={key} className="mla-go" data-go={key} tabIndex={-1}><Alone name={key}>{part}</Alone></div>)}
    </div>
  )
}
