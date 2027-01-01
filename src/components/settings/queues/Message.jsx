// One message: how it stands, the way it has come, what was ordered, its log, and the fields as they go to
// the broker. Its content is fetched when somebody looks at it, the list doesn't carry it.
import { useEffect, useRef, useState } from 'react'
import { DownOutlined } from '@ant-design/icons'
import { getMessage } from '../../../api/queues'
import OrderLog from '../../order/OrderLog'
import { Bone, Button } from '../../ui'
import { trouble } from '../care/rules'
import { factsOf, stateOf, timesOf, wayOf } from './say'

function useContent(id) {
  const [got, setGot] = useState({ content: null, error: null }), [turn, setTurn] = useState(0)
  useEffect(() => {
    let on = true
    setGot({ content: null, error: null })
    getMessage(id).then((content) => on && setGot({ content, error: null }), (error) => on && setGot({ content: null, error }))
    return () => { on = false }
  }, [id, turn])
  return { ...got, again: () => setTurn((n) => n + 1) }
}

function Content({ content, error, again }) {
  if (error) return error.code === 'OLD' ? <p className="qu-quiet">This server doesn't show the content yet.</p> : <div className="qu-quiet"><p>{error.code === 'NO_MESSAGE' ? 'This message was deleted in the meantime.' : trouble(error)}</p>{error.code !== 'NO_MESSAGE' && <Button className="mt-2 !min-h-11" onClick={again}>Try again</Button>}</div>
  if (!content) return <Bone className="h-24" />
  const facts = factsOf(content.order), { text } = content.order ?? {}
  return (
    <>
      {text && <blockquote className="qu-words">{text}</blockquote>}
      {facts.length > 0 && <dl className="qu-facts">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>}
      {!text && !facts.length && <p className="qu-quiet">Nothing more is known about this order.</p>}
      {content.body && (
        <details className="qu-body">
          <summary><DownOutlined aria-hidden className="hs-turn" />The message itself</summary>
          <dl>{Object.entries(content.body).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{typeof value === 'string' ? value : JSON.stringify(value)}</dd></div>)}</dl>
        </details>
      )}
    </>
  )
}

export default function Message({ m, now, onAgain, onOut }) {
  const { word, tone } = stateOf(m), { long, tries } = timesOf(m, now), content = useContent(m.id), [busy, setBusy] = useState(false), [wrong, setWrong] = useState(null), going = useRef(false)
  const verb = m.can?.includes('out') ? 'out' : m.can?.includes('again') ? 'again' : null
  useEffect(() => setWrong(null), [m.state])
  // Trying again takes nothing away from anybody, so it asks nothing.
  const go = async () => {
    if (verb === 'out') { setWrong(null); onOut(m); return }
    if (going.current) return
    going.current = true; setBusy(true); setWrong(null)
    try { await onAgain(m) } catch (e) { setWrong(trouble(e)) }
    going.current = false; setBusy(false)
  }
  return (
    <article className="hs-card qu-card">
      <header className="qu-card-head">
        <div><h3>{m.label}</h3><p>{[`Number ${m.job}`, tries, m.worker && `taken by ${m.worker}`].filter(Boolean).join(', ')}</p></div>
        {verb && <Button size="large" variant={verb === 'again' ? 'primary' : 'secondary'} loading={busy} onClick={go}>{verb === 'again' ? 'Try again' : m.state === 'processing' ? 'Stop it' : 'Take it out'}</Button>}
      </header>
      <p className="qu-now" data-tone={tone}><i aria-hidden className="qu-dot" data-tone={tone} /><b>{word}</b>{long && <span>{long}</span>}</p>
      {m.error && <p className="qu-fault" data-tone={m.state === 'failed' ? 'bad' : undefined}>{m.error}</p>}
      <p role="alert" className="cr-wrong qu-wrong">{wrong}</p>
      <ol className="qu-way" aria-label="Its way">{wayOf(m, now).map((s) => <li key={s.key} data-done={s.done || undefined} data-on={s.on || undefined} data-tone={s.tone ?? undefined} data-skipped={s.skipped || undefined}><i aria-hidden /><b>{s.name}</b><span>{s.skipped ? 'not taken' : s.at || 'not yet'}</span></li>)}</ol>
      <section aria-label="What was ordered" className="qu-part"><h4>What was ordered</h4><Content {...content} /></section>
      <section aria-label="Its log" className="qu-part"><h4>Log</h4><OrderLog queue={m.queue} job={m.job} state={m.state} open /></section>
    </article>
  )
}
