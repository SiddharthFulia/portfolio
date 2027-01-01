// How good a model is, in one row: the scores on rows it has not seen, and what guessing would get.
//
//   <Scores result={result} data={data} task={task} compact />
//     result   of a run, from the browser or the server. null: nothing is drawn
//     data     the table of the run, only for the comparison with guessing. Optional
//     task     'classification', 'regression', … Optional: otherwise read from the scores
//     compact  smaller, for beside a stage
// No heading of its own. Fits from 288 px on.
import { useMemo } from 'react'
import { factsOf } from './facts.js'
import * as S from './say.js'
import { Say } from './parts.jsx'

export default function Scores({ result, data = null, task = null, compact = false }) {
  const f = useMemo(() => (result ? factsOf({ task, data, result }) : null), [result, data, task])
  if (!f) return null
  if (!f.scores.length) return <div className="mla"><p className="ml-small">This run has no score.</p></div>
  const shown = f.scores.slice(0, compact ? 3 : 4)
  return (
    <div className="mla mla-scores" data-compact={compact || undefined}>
      <dl>
        {shown.map((s, i) => (
          <div key={s.id} data-main={i === 0 || undefined}>
            <dt>{s.label}</dt>
            <dd><strong>{s.text}</strong>{s.than ? <Say as="span">{`${s.than.name.replace(/^a/, 'A')}: ${s.than.text}`}</Say> : !compact && s.say ? <span>{s.say}</span> : null}</dd>
          </div>
        ))}
      </dl>
      <p className="ml-small">{f.held ? `Measured on ${S.count(f.at.n)} held back from the training.` : f.kind === 'groups' || !f.at ? '' : 'Measured on the rows it learned from: no rows were held back.'}{f.held && f.small ? ` ${f.small}` : ''}</p>
    </div>
  )
}
