// What the System Oracle reads before every answer: the tables, queues, processes and cron jobs of
// this moment. Nothing is asked before somebody opens it.
import { useState } from 'react'
import { DownOutlined, ReloadOutlined } from '@ant-design/icons'
import { plain, readAnswer } from '../../../lib/plainError'
import CategoryRail from '../../redesign/ui/CategoryRail'
import { Bone, Button } from '../../ui'
import { Figures, Mark, When } from '../house/parts'
import { count, number, size, spent } from '../house/say'
import { NoAnswer } from '../house/States'
import Table from '../house/Table'
import useAnswer from '../house/useAnswer'
import { vaultHeaders, withVaultRetry } from '../../../api/request'
import { oracleUrl, reasonOf } from './askOracle'
import { inWords } from './schedule'

async function ask() {
  try {
    const res = await withVaultRetry(() => fetch(oracleUrl('context'), { headers: vaultHeaders() }), `GET ${oracleUrl('context')}`)
    if (!res.ok) return { data: null, error: await reasonOf(res), status: res.status }
    const body = await readAnswer(res)
    return { data: body?.context || body?.data || body, error: null, status: 200 }
  } catch (e) { return { data: null, error: e?.message || 'No answer', status: 0 } }
}

const KINDS = {
  tables: {
    name: 'Tables', one: 'table', many: 'tables', of: (c) => c.tables?.tables, start: ['rowCount', 'desc'], columns: [
      { key: 'name', name: 'Table', sort: true },
      { key: 'rowCount', name: 'Rows', num: true, sort: true, side: true, cell: (t) => number(t.rowCount) },
      { key: 'columnCount', name: 'Columns', num: true, sort: true, card: false },
      { key: 'lastActivity', name: 'Last entry', num: true, sort: true, cell: (t) => <When at={t.lastActivity} none="not known" /> },
    ],
  },
  queues: {
    name: 'Queues', one: 'queue', many: 'queues', of: (c) => c.queues?.queues, start: ['messageCount', 'desc'], columns: [
      { key: 'name', name: 'Queue', sort: true },
      { key: 'consumerCount', name: 'Listening', sort: true, cell: (q) => <Mark tone={q.consumerCount ? 'good' : q.messageCount ? 'bad' : 'open'}>{q.consumerCount ? count(q.consumerCount, 'listener', 'listeners') : 'Nobody'}</Mark> },
      { key: 'messageCount', name: 'Waiting', num: true, sort: true, side: true, cell: (q) => number(q.messageCount) },
    ],
  },
  processes: {
    name: 'Processes', one: 'process', many: 'processes', of: (c) => c.pm2Processes?.processes, start: null, columns: [
      { key: 'name', name: 'Process' },
      { key: 'status', name: 'State', side: true, cell: (p) => <Mark tone={p.status === 'online' ? 'good' : 'bad'}>{p.status === 'online' ? 'Running' : p.status}</Mark> },
      { key: 'uptimeMs', name: 'For', num: true, cell: (p) => (p.uptimeMs ? spent(p.uptimeMs / 1000) : '') },
      { key: 'memBytes', name: 'Memory', num: true, cell: (p) => (p.memBytes ? size(p.memBytes) : '') },
      { key: 'restartCount', name: 'Restarts', num: true, cell: (p) => number(p.restartCount) },
    ],
  },
  crons: {
    name: 'Cron jobs', one: 'cron job', many: 'cron jobs', of: (c) => c.crons?.jobs, start: ['name', 'asc'], columns: [
      { key: 'name', name: 'Job', sort: true },
      { key: 'schedule', name: 'Runs', cell: (j) => <span title={`${j.schedule} (${j.timezone})`}>{inWords(j.schedule)}</span> },
    ],
  },
}
const TOLD = { tables: 'tables', queues: 'queues', processes: 'pm2Processes', crons: 'crons' } // the name of each in the answer
const howMany = (c, key) => c[TOLD[key]]?.count ?? KINDS[key].of(c)?.length ?? 0

function Inside({ c, busy, error, onAgain }) {
  const [kind, setKind] = useState('tables'), k = KINDS[kind], why = c[TOLD[kind]]?.error, host = c.hostSystem ?? {}, used = (host.totalMemBytes ?? 0) - (host.freeMemBytes ?? 0)
  return (
    <div className="or-inside">
      <div className="or-now">
        <Figures of={[
          { name: 'Memory in use', value: size(used), note: `of ${size(host.totalMemBytes)}`, part: used / host.totalMemBytes },
          { name: 'Load', value: (host.loadAvg?.[0] ?? 0).toFixed(2), note: `in the last minute, on ${count(host.cpuCount ?? 1, 'core', 'cores')}` },
          { name: 'The API runs for', value: spent(c.process?.uptimeSeconds), note: `Node ${String(c.process?.nodeVersion ?? '').replace(/^v/, '')}` },
          { name: 'The machine runs for', value: number(Math.floor((host.osUptimeSec ?? 0) / 86400)), unit: 'days' },
        ]} />
      </div>
      <div className="or-pick">
        <CategoryRail label="What it knows" value={kind} onChange={setKind} small marks={false} options={Object.entries(KINDS).map(([key, v]) => ({ key, label: `${v.name} ${howMany(c, key)}` }))} />
        <span>As of <time dateTime={c.assembledAt}>{new Date(c.assembledAt).toLocaleTimeString('en-GB')}</time></span>
        <Button variant="subtle" className="hs-icon" aria-label="Read it again" title="Read it again" loading={busy} icon={<ReloadOutlined />} onClick={onAgain} />
      </div>
      {error && <p role="alert" className="hs-stale or-side">The server didn't answer. This is what it said before.</p>}
      {why ? <p className="tb-empty">{plain(why)}</p> : <Table key={kind} label={k.name} rows={k.of(c) ?? []} id={(r) => r.name} columns={k.columns} start={k.start} tall={400} first={kind === 'tables' ? 10 : undefined} empty={`No ${k.many}.`} />}
      <details className="or-raw">
        <summary className="hs-rest"><DownOutlined aria-hidden className="hs-turn" />All of it, as it is sent (JSON)</summary>
        <pre tabIndex={0} data-lenis-prevent>{JSON.stringify(c, null, 2)}</pre>
      </details>
    </div>
  )
}

export default function Snapshot() {
  const [asked, setAsked] = useState(false), { data, error, status, busy, again } = useAnswer(asked ? 'now' : null, ask)
  return (
    <section aria-label="What it knows right now" className="hs-panel or-knows">
      <details onToggle={(e) => { if (e.currentTarget.open) setAsked(true) }}>
        <summary>
          <span className="hs-who"><b>What it knows right now</b><span>{data ? Object.keys(KINDS).map((key) => count(howMany(data, key), KINDS[key].one, KINDS[key].many)).join(', ') : 'What the server tells it before every answer'}</span></span>
          <DownOutlined aria-hidden className="hs-turn" />
        </summary>
        {data ? <Inside c={data} busy={busy} error={error} onAgain={again} /> : error ? <NoAnswer status={status} what="The figures of the server" onAgain={again} /> : <div className="or-wait" aria-busy><Bone className="h-20" /><Bone className="h-64" /></div>}
      </details>
    </section>
  )
}
