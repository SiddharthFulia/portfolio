// How good the model is, in one sentence, beside somebody who only guesses. <Analysis> begins with it; a page can show it alone.
//
//   <Verdict model={{ slug, model, page }} data={data} result={run.result} names={{ classes, target, columns }} />
//     the props of <Analysis>; model, data and names are optional, without a result nothing is drawn
import { useMemo } from 'react'
import { factsOf } from './facts.js'
import * as S from './say.js'
import { Say, Versus } from './parts.jsx'
import { Sizes } from './Groups.jsx'

export function Opening({ f }) {
  const [main, ...rest] = f.scores, others = main?.than || f.kind === 'groups' ? rest : f.scores
  return (
    <div className="mla-open ml-panel">
      <div className="mla-open-words">
        <Say className="mla-answer">{f.head}</Say>
        {f.note && <Say className="mla-say">{f.note}</Say>}
        {f.small && <p className="ml-small">{f.small}</p>}
      </div>
      {main?.than && (
        <div className="mla-open-pic">
          <h3 className="mla-h4">{f.k ? 'Right answers' : 'Off on average, shorter is better'}</h3>
          <Versus most={f.k ? 1 : undefined} rows={[{ name: 'This model', value: main.value, text: main.text, low: main.range?.[0], high: main.range?.[1], main: true }, { name: main.than.name.replace(/^a/, 'A'), value: main.than.share ?? main.than.value, text: main.than.text }]} />
          {main.range && f.held && <p className="ml-small">{S.range(main.range)}</p>}
        </div>
      )}
      {f.kind === 'groups' && <div className="mla-open-pic"><h3 className="mla-h4">How large they are</h3><Sizes f={f} /></div>}
      {others.length > 0 && <dl className="mla-open-more">{others.map((s) => <div key={s.id}><dt>{s.label}</dt><dd><strong>{s.text}</strong>{s.say && <span>{s.say}</span>}</dd></div>)}</dl>}
    </div>
  )
}

export default function Verdict({ model = null, data = null, result, names = null }) {
  const f = useMemo(() => (result ? factsOf({ model: model?.model, data, result, names }) : null), [model, data, result, names])
  return f ? <div className="mla" data-part="verdict"><Opening f={f} /></div> : null
}
