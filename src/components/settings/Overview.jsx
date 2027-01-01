// Settings → Overview: the server, its database and the programs that do the heavy work.
// The page asks (pages/Settings.jsx), these only show. `loading` is the time before the first answer.
import { useNavigate } from 'react-router-dom'
import useMedia from '../../hooks/useMedia'
import { Bone, Button, WorkerPulse } from '../ui'
import { exact, lately, timeOf } from './house/moment'
import { Box, Figures, Mark, Meter, Pad, When } from './house/parts'
import { count, number, size } from './house/say'
import { Nothing } from './house/States'
import Table, { Pairs } from './house/Table'
import './tabs.css'

const MB = 1024 ** 2
const Waiting = ({ loading, what, high = 'h-52' }) => (loading ? <Bone className={high} /> : <Nothing head={`${what} didn't come`}>The page keeps asking.</Nothing>)

/** 111,900 seconds -> ['31 h 5', 'min'], from two days on ['5 days 3', 'h'] */
function running(seconds) {
  const min = Math.floor(seconds / 60), h = Math.floor(min / 60)
  return h >= 48 ? [`${number(Math.floor(h / 24))} days ${h % 24}`, 'h'] : h ? (min % 60 ? [`${h} h ${min % 60}`, 'min'] : [String(h), 'h']) : [String(min), 'min']
}
const SYSTEM = { linux: 'Linux', win32: 'Windows', darwin: 'macOS' }

export function ServerPanel({ data: d, loading, refresh }) {
  const used = d?.memUsedPercent ?? 0, load = d?.loadAvg ?? [], [time, unit] = running(d?.uptime > 0 ? d.uptime : 0), since = d && new Date(Date.now() - d.uptime * 1000)
  return (
    <section aria-label="Server" className="hs-panel hs-lead ov-live">
      <div className="hs-top">
        <div className="mr-auto"><h2 className="text-h3 text-ink-1">Server</h2>{d && <p className="ov-host">{d.hostname}, {SYSTEM[d.platform] ?? d.platform} on {d.arch}</p>}</div>
        {refresh}
      </div>
      {!d ? <Waiting loading={loading} what="The numbers of the server" /> : (
        <div className="ov-server">
          <div>
            <p className="hs-hero">{used.toFixed(1)}<span>% of the memory in use</span></p>
            <div className="ov-memory"><Meter part={used / 100} tone={used >= 90 ? 'bad' : undefined} /></div>
            <p className="pt-quiet">{size((d.memTotalMB - d.memFreeMB) * MB)} of {size(d.memTotalMB * MB)}</p>
          </div>
          <Figures of={[
            { name: 'Load in the last minute', value: load.length ? Number(load[0]).toFixed(2) : 'not known', part: load.length ? load[0] / (d.cpuCount || 1) : null, tone: load[0] > d.cpuCount ? 'bad' : undefined, note: load.length > 2 && `${Number(load[1]).toFixed(2)} in 5 and ${Number(load[2]).toFixed(2)} in 15 minutes` },
            { name: 'Cores', value: number(d.cpuCount), note: 'A load of one keeps one core busy' },
            { name: 'Runs for', value: time, unit, note: `since ${lately(since)}`.replace(/since (.*) ago$/, 'without a restart').replace('since just now', 'it has just started'), title: exact(since) },
          ]} />
        </div>
      )}
    </section>
  )
}

export function DatabasePanel({ data, loading }) {
  const navigate = useNavigate(), wide = useMedia('(min-width: 1024px)'), tables = data?.tables ?? [], most = Math.max(1, ...tables.map((t) => t.rows)), all = tables.reduce((n, t) => n + t.rows, 0)
  return (
    <Box title="Database" note={data && (tables.length ? `${size(data.sizeBytes)} with ${count(all, 'row', 'rows')} in ${count(tables.length, 'table', 'tables')}` : size(data.sizeBytes))}>
      {!data ? <Pad><Waiting loading={loading} what="The numbers of the database" high="h-80" /></Pad> : (
        <Table
          label="Tables of the database" rows={tables} id={(t) => t.name} start={['rows', 'desc']} tall={449} first={10} cards={520} empty="The database has no tables."
          columns={[
            { key: 'name', name: 'Table', sort: true, cell: (t) => <Button variant="bare" className="ov-table" title="See its rows" onClick={() => navigate({ search: '?tab=database' }, { state: { table: t.name, over: !wide } })}>{t.name}</Button> },
            { key: 'share', name: 'Against the largest', card: false, width: '32%', cell: (t) => <Meter part={t.rows / most} /> },
            { key: 'rows', name: 'Rows', num: true, side: true, sort: true, cell: (t) => number(t.rows) },
          ]}
        />
      )}
    </Box>
  )
}

// A program of the PC by its role. What the server sends as a name comes first.
const ROLES = { local: 'Pictures and videos', worker: 'Cloud GPU', ml: 'Machine learning', learning: 'Machine learning', audio: 'Sound', sound: 'Sound', ytdl: 'Downloads', downloads: 'Downloads', sentinel: 'Live video', pictures: 'Pictures and videos', comfyui: 'ComfyUI' }
const roleOf = (w) => w.role || w.kind || 'worker'
export const nameOf = (w) => w.name ?? w.label ?? ROLES[roleOf(w)] ?? roleOf(w).replace(/[-_]/g, ' ').replace(/^./, (c) => c.toUpperCase())
const isOn = (w) => w.on ?? w.status === 'online'
const STATE = [
  { key: 'name', name: 'Program', sort: nameOf, cell: nameOf },
  { key: 'state', name: 'State', side: true, sort: (w) => (isOn(w) ? 0 : 1), cell: (w) => <Mark tone={isOn(w) ? 'good' : 'open'}>{isOn(w) ? 'On' : 'Off'}</Mark> },
  { key: 'seen', name: 'Last seen', num: true, sort: (w) => timeOf(w.lastSeenAt)?.getTime(), cell: (w) => <When at={w.lastSeenAt} /> },
]

export function WorkersPanel({ rows, loading }) {
  const on = (rows ?? []).filter(isOn), cloud = on.length > 0 && on.every((w) => roleOf(w) === 'worker')
  return (
    <Box
      title="Workers" note={rows?.length > 0 && (on.length === rows.length ? (on.length === 1 ? 'It is running' : `All ${on.length} are running`) : on.length ? `${on.length} of ${rows.length} ${on.length === 1 ? 'is' : 'are'} running` : 'None is running')}
      tools={rows?.length > 0 && <WorkerPulse status={on.length ? 'online' : 'offline'} source={cloud ? 'cloud' : 'local'} />}
    >
      {!rows ? <Pad><Waiting loading={loading} what="The list of workers" /></Pad> : (
        <Table
          label="Workers" rows={rows} id={(w) => w.id || `${roleOf(w)}-${w.lastSeenAt}`} columns={STATE} cards={400} empty="No worker has reported yet."
          open={(w) => <Pairs of={[['Name of the program', w.id && <code>{w.id}</code>], ['Kind', roleOf(w)], ['Last seen', exact(w.lastSeenAt) || 'never']]} />}
        />
      )}
    </Box>
  )
}
