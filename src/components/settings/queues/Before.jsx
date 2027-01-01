// Settings → Overview with a server from before /admin/queues/lines: every queue of its broker with what
// waits in it, and the button that empties one. Goes away by itself once the next version of the server runs.
import { useCallback, useEffect, useState } from 'react'
import { DownOutlined } from '@ant-design/icons'
import { emptyQueue, getBroker } from '../../../api/queues'
import { Bone, Button } from '../../ui'
import Question from '../care/Question'
import { count, trouble } from '../care/rules'

const EVERY = 10_000
const holds = (q) => `${count(q.messageCount, 'message', 'messages')}, ${q.consumerCount ? `${count(q.consumerCount, 'program', 'programs')} at it` : 'no program at it'}`
const emptyOrder = (q) => ({ free: true, title: `Empty ${q.name}?`, after: `${q.messageCount === 1 ? 'The message' : `All ${q.messageCount.toLocaleString('en-GB')} messages`} in it will be thrown away. Nobody works on them any more, and they can't be brought back.`, ok: 'Empty it', look: 'danger' })

export default function Before({ on: looked = true }) {
  const [got, setGot] = useState(null), [error, setError] = useState(null), [asked, setAsked] = useState(null)
  const look = useCallback(() => getBroker().then((d) => { setGot(d); setError(null) }, setError), [])
  useEffect(() => {
    if (!looked) return undefined
    const now = () => { if (!document.hidden) look() }
    now()
    const t = setInterval(now, EVERY)
    document.addEventListener('visibilitychange', now)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', now) }
  }, [looked, look])
  const all = got?.queues ?? [], full = all.filter((q) => q.messageCount > 0), empty = all.filter((q) => !q.messageCount)
  const none = got?.configured === false ? 'No queues are set up on this server.' : got?.error ? 'The queues can\'t be read right now.' : full.length ? null : 'Nothing waits in any queue.'
  return (
    <section aria-label="Queues" className="hs-panel qu-before">
      <div className="sv-box-head"><h3>Queues</h3></div>
      {error && <p role="alert" className="cr-wrong qu-wrong">{trouble(error)}</p>}
      {!got && !error && <Bone className="h-24" />}
      {got && none && <p className="hs-none qu-rest-none">{none}</p>}
      {full.length > 0 && <ul className="qu-bad">{full.map((q) => <li key={q.name}><p><b>{q.name}</b><br />{holds(q)}</p><Button size="large" className="!min-h-11" aria-label={`Empty ${q.name}`} onClick={() => setAsked(q)}>Empty it</Button></li>)}</ul>}
      {empty.length > 0 && (
        <details className="qu-idle">
          <summary><DownOutlined aria-hidden className="hs-turn" />{count(empty.length, 'empty queue', 'empty queues')}</summary>
          <ul className="qu-bad">{empty.map((q) => <li key={q.name}><p><b>{q.name}</b><br />{holds(q)}</p></li>)}</ul>
        </details>
      )}
      <Question order={asked && emptyOrder(asked)} begin={() => emptyQueue(asked.name).then(look)} onClose={() => setAsked(null)} />
    </section>
  )
}
