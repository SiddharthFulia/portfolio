// How good a model is, in one row: the scores on rows it has not seen, and what guessing would get.
//
//   <Scores model={model} result={result} data={data} compact />
//     result   of a run, from the browser or the server. null: nothing is drawn
//     data     the table of the run, only for the comparison with guessing. Optional
//     model    its file, or { model, … } as <Analysis> gets it: what it learns, and the names and units of its scores. Without it these are read from the run
//     task     'classification', 'regression', … for a run whose model is not at hand
//     compact  smaller, for beside a stage
// No heading of its own. Fits from 288 px on.
import { useMemo } from 'react'
import { factsOf } from './facts.js'
import * as S from './say.js'
import { Say } from './parts.jsx'

export default function Scores({ model = null, result, data = null, task = null, compact = false }) {
  const f = useMemo(() => (result ? factsOf({ model: model?.model ?? model, task, data, result }) : null), [model, result, data, task])
  if (!f) return null
  if (!f.scores.length) return <div className="mla"><p className="ml-small">This run has no score.</p></div>
  const shown = f.scores.slice(0, compact ? 3 : 4)
  // the sentence before it already says how many rows were held back
  const small = f.held && f.small ? f.small.replace(/^Only [\d,]+ rows? (?:was|were) held back(?:\. |, and (\w))/, (_, first) => first?.toUpperCase() ?? '') : f.small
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
      <p className="ml-small">{f.held || (!f.at && f.tested) ? `Measured on ${S.count(f.tested)} held back from the training.` : f.kind === 'groups' || !f.at ? '' : f.kind === 'other' ? 'Measured on the rows it learned from.' : 'Measured on the rows it learned from: no rows were held back.'}{small && (f.held || f.from) ? ` ${small}` : ''}</p>
    </div>
  )
}
