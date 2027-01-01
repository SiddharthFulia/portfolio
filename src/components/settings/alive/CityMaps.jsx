// The road maps of the cities that /pathfinding uses. The server fetches all of them anew on the 1st of
// every month; here that can be started by hand. It takes the better part of an hour and runs on the
// server, so the page only looks how far it is, also after a reload or when the clock has started it.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ReloadOutlined } from '@ant-design/icons'
import { adminCityGraphsCronTrigger, adminCityGraphsList } from '../../../api/ai'
import { get } from '../../../api/request'
import { notice } from '../../../lib/notice'
import { plain } from '../../../lib/plainError'
import CategoryRail from '../../redesign/ui/CategoryRail'
import { Bone, Button } from '../../ui'
import { Figures, Find, Mark, Meter, Tools, When } from '../house/parts'
import { count, number, size } from '../house/say'
import { NoAnswer, Stale } from '../house/States'
import Table, { Pairs } from '../house/Table'

const EVERY = 5000, OLD = 30 * 864e5
const fetchedAt = (c) => { const at = c.updated_at || c.fetched_at; return at ? new Date(at).getTime() : null }
const bytesOf = (c) => (c.kb != null ? c.kb * 1024 : c.bytes ?? 0)
const KINDS = { all: ['All', () => true], old: ['Older than 30 days', (c) => c.isOld], none: ['Empty', (c) => c.isEmpty] }

const COLUMNS = [
  { key: 'name', name: 'City', sort: true, cell: (c) => <>{c.name || c.slug}<small>{c.state}</small></> },
  { key: 'nodes', name: 'Crossings', num: true, sort: true, cell: (c) => (c.isEmpty ? '' : number(c.nodes)) },
  { key: 'edges', name: 'Roads', num: true, sort: true, card: false, cell: (c) => (c.isEmpty ? '' : number(c.edges)) },
  { key: 'bytes', name: 'Size', num: true, sort: true, cell: (c) => (c.isEmpty ? '' : size(c.bytes)) },
  { key: 'at', name: 'Fetched', num: true, side: true, sort: true, cell: (c) => (c.isEmpty ? <Mark>Empty</Mark> : c.isOld ? <Mark tone="now"><When at={c.at} /></Mark> : <When at={c.at} />) },
]
const more = (c) => <Pairs of={[['Roads', !c.isEmpty && number(c.edges)], ['Centre', c.center && `${c.center.lat}, ${c.center.lng}`], ['South, west, north, east', c.bbox?.replace(/,/g, ', ')], ['Name in the address', c.slug]]} />

export default function CityMaps() {
  const [cities, setCities] = useState(null), [failed, setFailed] = useState(null), [asking, setAsking] = useState(false), [starting, setStarting] = useState(false)
  const [sweep, setSweep] = useState(null), ran = useRef(false), running = !!sweep?.running // { running, total, ok, failed, startedAt }
  const [query, setQuery] = useState(''), [kind, setKind] = useState('all')

  const load = useCallback(async () => {
    setAsking(true)
    const { data, error } = await adminCityGraphsList(), items = Array.isArray(data) ? data : data?.items
    setAsking(false)
    setFailed(error || (!Array.isArray(items) && 'No list came back') || null)
    if (Array.isArray(items)) setCities(items)
  }, [])
  const look = useCallback(async () => {
    let next
    try { next = await get('/api/admin/city-graphs/cron/status', {}, { timeout: 10000, once: true }) } catch { return }
    setSweep(next)
    if (ran.current && !next.running) {
      const ok = next.ok?.length ?? 0, bad = next.failed?.length ?? 0
      if (bad) notice.warning(`${count(ok, 'city is', 'cities are')} fetched, ${number(bad)} failed`)
      else notice.success(`${count(ok, 'city is', 'cities are')} fetched`)
      load()
    }
    ran.current = !!next.running
  }, [load])
  useEffect(() => { load(); look() }, [load, look])
  useEffect(() => { if (!running) return undefined; const t = setInterval(look, EVERY); return () => clearInterval(t) }, [running, look])

  const start = async () => {
    setStarting(true)
    const { error } = await adminCityGraphsCronTrigger()
    setStarting(false)
    if (error) notice.error(`The maps are not being fetched. ${plain(error)}`)
    else notice.success('It has begun, and goes on when you leave this page.')
    look()
  }

  const rows = useMemo(() => (cities ?? []).map((c) => { const at = fetchedAt(c); return { ...c, at, nodes: c.node_count ?? 0, edges: c.edge_count ?? 0, bytes: bytesOf(c), isEmpty: !c.node_count, isOld: !at || Date.now() - at > OLD } }), [cities])
  const many = { all: rows.length, old: rows.filter(KINDS.old[1]).length, none: rows.filter(KINDS.none[1]).length }
  const q = query.trim().toLowerCase(), shown = useMemo(() => rows.filter((c) => KINDS[kind][1](c) && (!q || `${c.name} ${c.slug} ${c.state}`.toLowerCase().includes(q))), [rows, kind, q])
  const bad = sweep?.failed ?? [], done = (sweep?.ok?.length ?? 0) + bad.length

  return (
    <section aria-label="City maps" className="hs-panel ka-maps">
      <div className="pt-top">
        <div><h3>City maps</h3><p>The roads on which /pathfinding looks for its way. Fetched anew on the 1st of every month at 03:15 UTC, one city after the other.</p></div>
        <div className="pt-do">
          <Button loading={starting} disabled={running} onClick={start}>{running ? 'Fetching them' : 'Fetch all now'}</Button>
          <Button variant="subtle" className="hs-icon" aria-label="Refresh the cities" title="Refresh" loading={asking && !!cities} icon={<ReloadOutlined />} onClick={() => { load(); look() }} />
        </div>
      </div>
      {(running || (sweep?.startedAt && bad.length > 0)) && (
        <div className="ka-sweep" role="status">
          <p><b>{number(done)} of {number(sweep.total)}</b> {running ? `fetched, since ${new Date(sweep.startedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : 'in the last run'}{bad.length > 0 && `. ${number(bad.length)} failed`}</p>
          <Meter part={done / (sweep.total || 1)} />
          {bad.length > 0 && <ul>{bad.slice(0, 5).map((f) => <li key={f.slug}><Mark tone="bad">{rows.find((c) => c.slug === f.slug)?.name ?? f.slug}</Mark> {plain(f.error)}</li>)}{bad.length > 5 && <li>and {number(bad.length - 5)} more</li>}</ul>}
        </div>
      )}
      {!cities ? (failed ? <NoAnswer status={0} what="The cities" onAgain={load} /> : <div className="pt-pad"><Bone className="h-72" /></div>) : !rows.length ? <p className="tb-empty">No city is known yet. "Fetch all now" gets them.</p> : (
        <>
          <div className="pt-pad"><Figures of={[
            { name: 'Cities', value: number(many.all - many.none), unit: `of ${number(many.all)}`, part: 1 - many.none / many.all },
            { name: 'Crossings', value: number(rows.reduce((n, c) => n + c.nodes, 0)) },
            { name: 'Kept on the server', value: size(rows.reduce((n, c) => n + c.bytes, 0)) },
            { name: 'Older than 30 days', value: number(many.old) },
          ]} /></div>
          <Tools>
            <Find label="Find a city or a state" value={query} onChange={setQuery} />
            <CategoryRail small marks={false} label="Which cities" value={kind} onChange={setKind} options={Object.entries(KINDS).map(([key, [label]]) => ({ key, label: `${label} ${number(many[key])}` }))} />
          </Tools>
          <Table label="City maps" columns={COLUMNS} rows={shown} id={(c) => c.slug} open={more} start={['name', 'asc']} tall={520} first={q ? undefined : 15} empty={q ? 'No city and no state has these letters.' : kind === 'old' ? 'None is older than 30 days.' : 'None is empty.'} />
          {failed && <div className="pt-pad"><Stale error={failed} /></div>}
        </>
      )}
    </section>
  )
}
