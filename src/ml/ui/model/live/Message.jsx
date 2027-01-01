// A message of the visitor's own, and how far each of its words pushes the answer.
import { useEffect, useRef, useState } from 'react'
import { Input } from 'antd'
import { Button } from '../../../../components/ui'
import { countsOf, wordsOf } from '../../../data/words.js'
import View from '../../../stage/View.jsx'

const TRY = ['Win a free phone now, call to claim your prize', 'Are you free for lunch on Friday?'], TINY = 1e-15
const lean = (p) => Math.log(Math.min(1 - TINY, Math.max(TINY, p)) / Math.min(1 - TINY, Math.max(TINY, 1 - p)))

export default function Message({ got, data, names }) {
  const [text, setText] = useState(TRY[0]), [answer, setAnswer] = useState(null), turn = useRef(0)
  const into = data.classes[1]
  useEffect(() => {
    const mine = ++turn.current, t = setTimeout(async () => {
      const words = wordsOf(text), known = [...new Set(words)].filter((w) => data.names.includes(w)), d = data.names.length, n = known.length + 1, X = new Float64Array(n * d), row = countsOf([text], data.names)
      for (let i = 0; i < n; i++) { X.set(row, i * d); if (i) X[i * d + data.names.indexOf(known[i - 1])] = 0 }
      try {
        const { proba } = await got.run.predict(X, n, { proba: true }), k = proba.length / n, all = lean(proba[1])
        if (mine !== turn.current) return
        const push = new Map(known.map((w, i) => [w, all - lean(proba[(i + 1) * k + 1])]))
        setAnswer({ p: proba[1], known: known.length, items: words.map((w) => ({ text: w, value: push.get(w) ?? 0, tone: !push.has(w) ? 'quiet' : push.get(w) > 0 ? 'bad' : 'good' })) })
      } catch { /* the next letter asks again */ }
    }, 120)
    return () => clearTimeout(t)
  }, [text, got, data])
  const sure = answer && Math.max(answer.p, 1 - answer.p)
  return (
    <section className="ml-panel mlm-box mlm-message" aria-label="Write a message">
      <div className="mlm-box-top"><h3 className="text-h3">Write a message</h3><p>Each word pushes the answer one way or the other, by as much as its colour is strong. Pale words were never seen in training.</p></div>
      <Input.TextArea aria-label="Your message" value={text} maxLength={240} autoSize={{ minRows: 2, maxRows: 5 }} onChange={(e) => setText(e.target.value)} />
      <div className="mlm-hands">{TRY.map((x, i) => <Button key={x} size="large" variant="subtle" disabled={x === text} onClick={() => setText(x)}>{i ? 'A usual one' : 'One like spam'}</Button>)}</div>
      <p role="status" className="mlm-answer-text">{!answer?.items.length ? 'Write a few words.' : !answer.known ? 'It knows none of these words, so it answers with what is more frequent.' : <>It says <b>{answer.p > 0.5 ? into : data.classes[0]}</b>{sure > 0.995 ? ', and is sure.' : `, with ${Math.round(sure * 100)} % certainty.`}</>}</p>
      {answer?.items.length > 0 && <View id="tokens" high="auto" names={names} view={{ rows: [{ items: answer.items }] }} />}
    </section>
  )
}
