// What a finished run is worth: the answer in one sentence, then the pictures for this kind of task, the most telling first.
//
//   <Analysis model={{ slug, model, page }} data={data} run={run} result={run.result} names={{ classes, target, columns }} opening />
//     model    the three of src/ml/load.js
//     data     the table of the run, the same object (or the same rows in the same order)
//     run      the Training (ui/run/training.js): its frames make the curve, its predict() is asked what the model looks at
//     result   of the run, from the browser or the server
//     names    optional: names of the classes, the answer and the columns, where they are not in data
//     opening  false leaves out the first panel, for a page that shows <Verdict> with the same props elsewhere
// Headings from h3 on. Keeps the width of its place. Pictures are worked out when they come near the screen; what trains again only when asked for.
import { useMemo, useState } from 'react'
import { factsOf } from './facts.js'
import * as S from './say.js'
import { Chapter, Later } from './parts.jsx'
import { Calibration, Mixups, Threshold } from './Classes.jsx'
import { Against, AlongColumns, LeftOver } from './Amounts.jsx'
import Influence from './Influence.jsx'
import { canTrainAgain, Curve, mainCurve, MoreRows } from './Learning.jsx'
import { Apart, groupSetting, HowMany, Known, Traits } from './Groups.jsx'
import Mistakes, { worstRows } from './Mistakes.jsx'
import { Opening } from './Verdict.jsx'

function Wrong({ f }) {
  const [pick, setPick] = useState(0), [list, wrong] = useMemo(() => worstRows(f), [f])
  if (!list.length) return null
  return <Chapter wide title={wrong === 1 ? 'The one mistake' : 'The worst mistakes'} say={S.worst(list, f, f.rowName, wrong)} note="Wrong labels in the data often turn up here. Look at a row before you blame the model."><Mistakes f={f} list={list} pick={pick} onPick={setPick} /></Chapter>
}

export default function Analysis({ model, data, run, result, names = null, opening = true }) {
  const f = useMemo(() => (result ? factsOf({ model: model?.model, data, result, names }) : null), [model, data, result, names])
  const curve = useMemo(() => (result ? mainCurve(run, result) : null), [run, result])
  if (!f) return null
  const { kind, at, k } = f, rows = at?.y && at.n > 1, asks = rows && at.rows && data?.X && typeof run?.predict === 'function' && (kind === 'class' || kind === 'number')
  return (
    <div className="mla" data-part="analysis" data-bare={!opening || undefined} key={result.ms}>
      {opening && <Opening f={f} />}
      {kind === 'class' && rows && <Mixups f={f} />}
      {kind === 'number' && rows && <Later title="Answered and real" high={560}>{() => <Against f={f} />}</Later>}
      {kind === 'class' && rows && at.rows && f.c.hits < f.c.n && <Later title="The worst mistakes">{() => <Wrong f={f} />}</Later>}
      {asks && <Later title="What it looks at" high={560}>{() => <Influence f={f} run={run} />}</Later>}
      {kind === 'class' && rows && at.P && f.present > 1 && k <= 50 && <Later title="Where to draw the line" high={760}>{() => <Threshold f={f} />}</Later>}
      {kind === 'class' && rows && at.P && <Later title="Can its probabilities be trusted?">{() => <Calibration f={f} />}</Later>}
      {kind === 'number' && rows && f.r.mae > 0 && <Later title="What is left over">{() => <LeftOver f={f} />}</Later>}
      {kind === 'number' && at?.rows && data?.X && at.n >= 20 && f.r.mae > 0 && <Later title="Is there something left to learn?">{() => <AlongColumns f={f} />}</Later>}
      {kind === 'groups' && at && data?.X && f.groups.groups.length > 1 && <><Later title="How well each group hangs together">{() => <Apart f={f} />}</Later><Later title="What sets the groups apart">{() => <Traits f={f} />}</Later></>}
      {kind === 'groups' && at && data?.y && f.truth && <Later title="Against the classes you know">{() => <Known f={f} />}</Later>}
      {kind === 'groups' && at && data?.X && run?.job && (run.job.where ?? 'browser') === 'browser' && groupSetting(f) && data.n <= 20000 && <HowMany f={f} run={run} />}
      {curve && <Later title="How the training went">{() => <Curve curve={curve} />}</Later>}
      {canTrainAgain(f, run) && <MoreRows f={f} run={run} />}
    </div>
  )
}
