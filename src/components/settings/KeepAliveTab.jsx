// Settings → Keep-alive tab: does the server still do what it is told?
//
//   • Every night at 00:00 in India, and whenever the button here is pressed, a message goes into the
//     queue `keep_alive`. The program that listens there calls two addresses of the server and writes
//     down what came back. So a good run says: the queue, the listener and the API all work.
//   • The page asks every two seconds, so a run that was just sent is here a moment later.
//   • Below: the maps of the cities, the other thing the clock does alone (alive/CityMaps.jsx).
import { useCallback, useEffect, useRef, useState } from 'react'
import { ReloadOutlined } from '@ant-design/icons'
import { adminKeepAliveStatus, adminKeepAliveTrigger } from '../../api/ai'
import { notice } from '../../lib/notice'
import { plain } from '../../lib/plainError'
import { Bone, Button } from '../ui'
import CityMaps from './alive/CityMaps'
import { Box, Mark, When } from './house/parts'
import { count, number } from './house/say'
import { NoAnswer, Stale } from './house/States'
import Table, { Pairs } from './house/Table'
import './house/house.css'
import './alive/alive.css'

const EVERY = 2000
const PATHS = { '/api/health': 'Health', '/api/stats': 'Memory and uptime' }, pathOf = (p) => PATHS[p.path] ?? p.path
const REASONS = { cron: 'By the clock', manual: 'By hand' }
const spentOn = (run) => Math.max(0, ...(run.probes ?? []).map((p) => p.durationMs ?? 0)), took = (ms) => (ms < 1000 ? `${number(ms)} ms` : `${(ms / 1000).toFixed(1)} s`)
const answered = (run) => (run.probes ?? []).filter((p) => p.ok).length, keyOf = (run) => run.requestId || `${run.startedAt}-${run.reason}`

const Probes = ({ of }) => (
  <ul className="ka-probes">
    {(of ?? []).map((p) => <li key={p.path}><Mark tone={p.ok ? 'good' : 'bad'}>{pathOf(p)}</Mark><b>{p.durationMs == null ? '' : took(p.durationMs)}</b><span>{p.ok ? `answered with ${p.status}` : plain(p.error || `answered with ${p.status}`)}</span></li>)}
  </ul>
)
const COLUMNS = [
  { key: 'startedAt', name: 'When', sort: true, newest: true, cell: (r) => <When at={r.startedAt} /> },
  { key: 'reason', name: 'Started', sort: true, cell: (r) => REASONS[r.reason] ?? r.reason ?? 'Not known' },
  { key: 'answers', name: 'Answers', num: true, card: false, cell: (r) => `${answered(r)} of ${r.probes?.length ?? 0}` },
  { key: 'took', name: 'Slowest answer', num: true, sort: spentOn, cell: (r) => took(spentOn(r)) },
  { key: 'ok', name: 'Result', side: true, sort: (r) => (r.ok ? 1 : 0), cell: (r) => <Mark tone={r.ok ? 'good' : 'bad'}>{r.ok ? 'Well' : 'Failed'}</Mark> },
]
const more = (r) => <div className="ka-more"><Probes of={r.probes} /><Pairs of={[['Number of the message', r.requestId], ['In the queue for', r.triggeredAt && r.startedAt ? took(Math.max(0, new Date(r.startedAt) - new Date(r.triggeredAt))) : '']]} /></div>

export default function KeepAliveTab() {
  const [now, setNow] = useState(null), [failed, setFailed] = useState(null), [asking, setAsking] = useState(false), [sending, setSending] = useState(false), busy = useRef(false)
  const load = useCallback(async () => {
    if (busy.current) return
    busy.current = true
    try { const { data, error } = await adminKeepAliveStatus(); setFailed(error ?? null); if (data) setNow(data) } finally { busy.current = false }
  }, [])
  useEffect(() => { load(); const t = setInterval(() => { if (!document.hidden) load() }, EVERY); return () => clearInterval(t) }, [load])
  const again = async () => { setAsking(true); await load(); setAsking(false) }
  const send = async () => {
    setSending(true)
    const { data, error } = await adminKeepAliveTrigger()
    setSending(false)
    if (error) { notice.error(`Nothing was sent. ${plain(error)}`); return }
    if (!data?.published) { notice.warning(plain(data?.error || 'The queue didn\'t take the message.')); return }
    notice.success('Sent. The answer stands here in a moment.')
    setTimeout(load, 400)
  }

  const runs = now?.history ?? [], last = runs[0], listens = !!now?.consumerStarted
  return (
    <div className="hs">
      <section aria-label="Keep-alive" className="hs-panel hs-lead">
        <div className="hs-top">
          <h2 className="text-h3 text-ink-1">Keep-alive</h2>
          <Button variant="primary" className="!min-h-[44px]" loading={sending} onClick={send}>Send one now</Button>
          <Button variant="subtle" className="hs-icon" aria-label="Refresh" title="Refresh" loading={asking} icon={<ReloadOutlined />} onClick={again} />
        </div>
        {!now ? (failed ? <NoAnswer status={0} what="The signs of life" onAgain={again} /> : <div className="hs-lead-in" aria-busy><Bone className="h-44" /><Bone className="h-44" /></div>) : (
          <div className="hs-lead-in">
            <div>
              <p className="ka-word" data-bad={!listens || undefined}>{listens ? 'Listening' : 'Nobody listens'}</p>
              <dl className="hs-facts">
                <div><dt>The last sign</dt><dd>{last ? <When at={last.startedAt} /> : 'none yet'}</dd></div>
                {last && <div><dt>Gone well</dt><dd>{number(runs.filter((r) => r.ok).length)} of {number(runs.length)}</dd></div>}
                <div><dt>The next by the clock</dt><dd>00:00 in India</dd></div>
              </dl>
            </div>
            <div className="ka-last">
              <p>{listens ? 'A message goes through the queue. Whoever listens there calls the server twice and writes down what came back.' : 'The program that takes the messages out of the queue isn\'t there. What is sent now waits for it.'}</p>
              {!listens && now.lastError && <p className="ka-why">{plain(now.lastError)}</p>}
              {last ? <><h3>The last one</h3><Probes of={last.probes} /></> : <p className="hs-none">Nothing has been sent yet.</p>}
            </div>
          </div>
        )}
        {now && <Stale error={failed} />}
      </section>
      {runs.length > 0 && (
        <Box title="The last runs" note={`${count(runs.length, 'run', 'runs')}, the newest first`}>
          <Table label="The last runs" columns={COLUMNS} rows={runs} id={keyOf} open={more} start={['startedAt', 'desc']} first={8} tall={520} />
        </Box>
      )}
      <CityMaps />
    </div>
  )
}
