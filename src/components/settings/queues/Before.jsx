// Settings → Overview with a server from before /admin/queues/lines: every queue of its broker with what
// waits in it, and the button that empties one. Goes away by itself once the next version of the server runs.
import { useCallback, useEffect, useState } from 'react'
import { emptyQueue, getBroker } from '../../../api/queues'
import { Bone, Button } from '../../ui'
import Question from '../care/Question'
import { trouble } from '../care/rules'
import { Box, Pad } from '../house/parts'
import { number } from '../house/say'
import Table from '../house/Table'

const EVERY = 10_000, FEW = 5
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
  const all = got?.queues ?? [], full = all.filter((q) => q.messageCount > 0), rows = [...full, ...all.filter((q) => !q.messageCount)]
  const none = got?.configured === false ? 'No queues are set up on this server.' : got?.error ? 'The queues can\'t be read right now.' : got && !full.length ? 'Nothing waits in any queue.' : null
  return (
    <Box title="Queues" note={none}>
      {error && <Pad><p role="alert" className="cr-wrong qu-wrong">{trouble(error)}</p></Pad>}
      {!got && !error && <Pad><Bone className="h-24" /></Pad>}
      {rows.length > 0 && (
        <Table
          label="Queues of the broker" rows={rows} id={(q) => q.name} first={Math.max(FEW, full.length)} cards={520}
          columns={[
            { key: 'name', name: 'Queue', sort: true },
            { key: 'messageCount', name: 'Waiting', num: true, sort: true, cell: (q) => number(q.messageCount) },
            { key: 'consumerCount', name: 'Programs at it', num: true, sort: true, cell: (q) => (q.consumerCount ? number(q.consumerCount) : 'none') },
            { key: 'empty', name: 'Empty it', side: true, width: 130, cell: (q) => (q.messageCount > 0 ? <Button className="!min-h-11" aria-label={`Empty ${q.name}`} onClick={() => setAsked(q)}>Empty it</Button> : null) },
          ]}
        />
      )}
      <Question order={asked && emptyOrder(asked)} begin={() => emptyQueue(asked.name).then(look)} onClose={() => setAsked(null)} />
    </Box>
  )
}
