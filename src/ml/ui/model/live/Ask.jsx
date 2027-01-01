// A question to the trained model. Without a button the answer follows every change; with
// one it waits for it. An answer in many parts is played like a run.
import { useEffect, useRef, useState } from 'react'
import { Play } from 'lucide-react'
import { Button } from '../../../../components/ui'
import { still } from '../../../../components/redesign/motion'
import { mergeViews } from '../../../core/fit.js'
import View from '../../../stage/View.jsx'
import Param, { startValues } from '../../parts/Param'
import { useNear } from '../useWayRuns'

const SETTLE = 220, WHOLE = 5000 // ms: typing has come to rest; the longest an answer plays
/** The parts up to number i as one. */
const upTo = (parts, i) => parts.slice(0, i + 1).reduce((all, p) => ({ text: p.text ?? all.text, views: mergeViews(all.views, p.views ?? {}) }), { text: '', views: {} })

export default function Ask({ of: q, got, names }) {
  const box = useRef(null), [values, setValues] = useState(() => startValues(q.fields)), [near, setNear] = useState(false)
  const [parts, setParts] = useState(null), [at, setAt] = useState(0), [waits, setWaits] = useState(false), [wrong, setWrong] = useState(null), turn = useRef(0)
  useNear(box, useRef(() => setNear(true)).current)

  const ask = (now = values, seed = turn.current + 1) => {
    const mine = ++turn.current, late = setTimeout(() => mine === turn.current && setWaits(true), 250)
    got.run.ask(q.id, now, seed).then((list) => {
      if (mine !== turn.current) return
      setWrong(null); setParts(list); setAt(still() || list.length < 2 ? list.length - 1 : 0)
    }, (e) => { if (mine === turn.current) setWrong(e.message) }).finally(() => { clearTimeout(late); if (mine === turn.current) setWaits(false) })
  }
  // The first answer comes by itself, so that there is something to look at.
  useEffect(() => { if (near) ask(values, 1) }, [near, got]) // eslint-disable-line react-hooks/exhaustive-deps
  const typed = useRef(0)
  const change = (id, v) => {
    const now = { ...values, [id]: v }
    setValues(now)
    if (!q.button) { clearTimeout(typed.current); typed.current = setTimeout(() => ask(now, 1), SETTLE) }
  }
  useEffect(() => () => { clearTimeout(typed.current); turn.current = -1 }, [])
  const many = parts?.length ?? 0
  useEffect(() => {
    if (!parts || at >= many - 1) return undefined
    const jump = Math.max(1, Math.ceil((many * 16) / WHOLE)), t = setTimeout(() => setAt((i) => Math.min(many - 1, i + jump)), Math.min(400, Math.max(16, WHOLE / many)))
    return () => clearTimeout(t)
  }, [parts, at, many])

  const now = parts && upTo(parts, at)
  return (
    <section ref={box} className="ml-panel mlm-box mlm-ask" aria-label={q.title}>
      <form onSubmit={(e) => { e.preventDefault(); ask() }}>
        <div className="mlm-box-top"><h3 className="text-h3">{q.title}</h3><p>{q.say}</p></div>
        <div className="mlm-ask-fields">{q.fields.map((p) => <Param key={p.id} of={p} value={values[p.id]} say={q.fields.length < 4 && p.kind !== 'text'} onChange={(v) => change(p.id, v)} />)}</div>
        {q.button && <Button htmlType="submit" size="large" icon={<Play size={17} aria-hidden />} loading={waits}>{q.button}</Button>}
      </form>
      <div className="mlm-answer" aria-busy={waits || !parts}>
        {wrong ? <p role="alert">{wrong}</p> : now && (
          <>
            {now.text && <p className="mlm-answer-text" data-long={parts.at(-1).text?.length > 160 || undefined} aria-live={at === many - 1 ? 'polite' : 'off'}>{now.text}</p>}
            {Object.entries(now.views).map(([id, view]) => <View key={id} id={id} view={view} head high="auto" names={names} />)}
          </>
        )}
      </div>
    </section>
  )
}
