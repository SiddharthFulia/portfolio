// Settings → Visualize: what was made and played on the site in the last days. Above all of it
// together, below each table with its own days; then the copied code of the Lab and the 3D meshes.
//
//   pollMs    how often to ask again, never faster than VISUALIZE_MIN_MS
//   refresh   the control for it, it belongs to the page
//   ?days=    7, 14 or 30
import { memo, useEffect, useMemo, useRef } from 'react'
import { adminActivity, adminMeshStats } from '../../api/ai'
import useQueryState from '../../hooks/useQueryState'
import CategoryRail from '../redesign/ui/CategoryRail'
import { Bone } from '../ui'
import DayChart from './house/DayChart'
import { exact, timeOf } from './house/moment'
import { Bars, Box, Figures, Mark, Pad, When } from './house/parts'
import { ago, count, longDay, number, peak, size, today } from './house/say'
import { NoAnswer, Nothing, Stale } from './house/States'
import Table, { Pairs } from './house/Table'
import useAnswer from './house/useAnswer'
import LabCopies from './LabCopies'
import './tabs.css'

export const VISUALIZE_MIN_MS = 5000
const TIMES = [7, 14, 30].map((d) => ({ key: d, label: `${d} days` }))
const NAME = {
  jobs: 'Waiting videos', videos: 'Videos', enhanced_images: 'Pictures', lipsync_jobs: 'Lip sync', audio_jobs: 'Sound', mesh_jobs: '3D meshes', deepfake_jobs: 'Face swaps',
  chess_games: 'Saved chess games', chess_matches: 'Chess matches', games_scores: 'Runner scores', play_matches: 'Matches with others', scoreboard_lines: 'Scoreboard entries', chat_messages: 'Chat messages',
}
const nameOf = (table) => NAME[table] ?? table.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
const added = (n) => (n ? `${number(n)} new` : 'Nothing new')

/** Asks again every so often, counted from the last change of what is asked, and never while an answer is still on its way.
    Not with a closed vault either: each question would bring up its box again. It goes on once the vault is open. */
function useAgain({ busy, again, status }, every, what) {
  const shut = status === 401
  const now = useRef(busy)
  now.current = busy
  useEffect(() => {
    if (shut) {
      const opened = () => { if (localStorage.getItem('sid-vault-token')) again() }
      window.addEventListener('sid-vault-change', opened)
      return () => window.removeEventListener('sid-vault-change', opened)
    }
    const t = setInterval(() => { if (!now.current) again() }, every)
    return () => clearInterval(t)
  }, [again, every, what, shut])
}

/** The server leaves out days without anything. -> { days: [{ day, n, of: [[table, n], …] }], tables: [{ table, days, n, last }] } */
function byDay({ days = 14, series = [] } = {}) {
  const end = Date.parse(today()), names = Array.from({ length: days }, (_, i) => new Date(end - (days - 1 - i) * 864e5).toISOString().slice(0, 10))
  const tables = series.map(({ table, points }) => {
    const on = new Map((points ?? []).map((p) => [p.day, Number(p.n) || 0])), list = names.map((day) => ({ day, n: on.get(day) ?? 0 }))
    return { table, name: nameOf(table), days: list, n: list.reduce((sum, d) => sum + d.n, 0), last: list.findLast((d) => d.n)?.day ?? null }
  })
  return { tables, days: names.map((day, i) => ({ day, n: tables.reduce((sum, t) => sum + t.days[i].n, 0), of: tables.map((t) => [t.name, t.days[i].n]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]) })) }
}
const SAID = 3
const parts = ({ of }) => (of.length < 2 ? of.length ? `: ${of[0][0].toLowerCase()}` : '' : `: ${of.slice(0, SAID).map(([name, n]) => `${name.toLowerCase()} ${number(n)}`).join(', ')}${of.length > SAID ? ` and ${of.length - SAID} more` : ''}`)
/** What stands above a chart while no day is pointed at. */
function inAll(days) {
  const all = days.reduce((n, d) => n + d.n, 0), best = peak(days, 'n')
  return { value: added(all), words: `in ${days.length} days, ${best.day ? `${best.most < all ? 'the most' : 'all'} on ${longDay(best.day)}` : `at most ${number(best.most)} in one day`}` }
}

const Spark = memo(function Spark({ days }) {
  const most = Math.max(1, ...days.map((d) => d.n)), w = 100 / days.length
  return <svg className="vz-spark" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden><path d={days.map((d, i) => { const h = d.n ? Math.max(1.5, (d.n / most) * 24) : 0.6; return `M${i * w + w * 0.16} 24v${-h}h${w * 0.68}v${h}z` }).join('')} /></svg>
}, (a, b) => a.days.length === b.days.length && a.days.every((d, i) => d.n === b.days[i].n && d.day === b.days[i].day))

const STATES = { completed: ['good', 'Done'], failed: ['bad', 'Failed'], processing: ['now', 'At work'], queued: ['open', 'Waiting'] }
const toneOf = (s) => STATES[s]?.[0] ?? 'open', saysOf = (s) => STATES[s]?.[1] ?? s

function Meshes({ data: { byStatus = {}, byModel = {}, blob = {}, recent = [] } }) {
  const bars = (of, more) => Object.entries(of).sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ key: name, name, value, ...more?.(name) }))
  return (
    <Box title="3D meshes" note={blob.count ? `${count(blob.count, 'finished mesh', 'finished meshes')} with ${size(blob.totalBytes)}` : undefined}>
      <Pad className="space-y-8">
        <Figures of={[{ name: 'Kept', value: number(blob.count) }, { name: 'Together', ...part(blob.totalBytes) }, { name: 'One on average', ...part(blob.avgBytes) }, { name: 'The largest', ...part(blob.maxBytes) }]} />
        <div className="vz-pair">
          <div><h4>By state</h4><Bars label="Meshes by state" of={bars(byStatus, (s) => ({ name: saysOf(s), mark: toneOf(s) }))} empty="No mesh was made yet." /></div>
          <div><h4>By engine</h4><Bars label="Meshes by engine" of={bars(byModel)} empty="No mesh was made yet." /></div>
        </div>
      </Pad>
      {recent.length > 0 && (
        <>
          <h4 className="vz-last">The last {recent.length === 1 ? 'one' : recent.length}</h4>
          <Table
            label="The last meshes" rows={recent} id={(m) => m.jobId}
            columns={[
              { key: 'prompt', name: 'What', cut: true, cell: (m) => m.prompt || 'Without words' },
              { key: 'status', name: 'State', side: true, sort: (m) => saysOf(m.status), cell: (m) => <Mark tone={toneOf(m.status)}>{saysOf(m.status)}</Mark> },
              { key: 'model', name: 'Engine', sort: true },
              { key: 'bytes', name: 'Size', num: true, sort: true, cell: (m) => m.bytes && size(m.bytes) },
              { key: 'createdAt', name: 'Asked for', num: true, sort: (m) => timeOf(m.createdAt)?.getTime(), cell: (m) => <When at={m.createdAt} /> },
            ]}
            open={(m) => <Pairs of={[
              ['Words', m.prompt, true], ['Asked for', exact(m.createdAt)], ['Finished', exact(m.completedAt)], ['Shape', m.meshQuality], ['Surface', m.textureQuality], ['Triangles wanted', m.polygonTarget && number(m.polygonTarget)], ['Number of the job', <code key="id">{m.jobId}</code>],
            ]} />}
          />
        </>
      )}
    </Box>
  )
}
const part = (bytes = 0) => { const [value, unit] = size(bytes ?? 0).split(' '); return { value, unit } }

export default function VisualizeTab({ pollMs, refresh }) {
  const [days, setDays] = useQueryState('days', 14, { parse: Number, allowed: [7, 14, 30] })
  const every = Math.max(VISUALIZE_MIN_MS, pollMs || 0), activity = useAnswer(days, () => adminActivity(days)), meshes = useAnswer('meshes', adminMeshStats)
  useAgain(activity, every, days)
  useAgain(meshes, every)
  const { data, error, status, old, again } = activity, all = useMemo(() => byDay(data ?? undefined), [data])
  const total = all.days.reduce((n, d) => n + d.n, 0), busiest = all.tables.reduce((a, t) => (t.n > (a?.n ?? 0) ? t : a), null), now = all.days.at(-1)?.n ?? 0
  const rows = all.tables.filter((t) => t.n), quiet = all.tables.filter((t) => !t.n)
  return (
    <div className="hs vz">
      <section aria-label="Activity" className="hs-panel hs-lead">
        <div className="hs-top">
          <h2 className="text-h3 text-ink-1">Activity</h2>
          <CategoryRail small label="How many days" value={days} onChange={setDays} options={TIMES} />
          {refresh}
        </div>
        {!data ? (error && !old ? <NoAnswer status={status} what="These numbers" onAgain={again} /> : <div className="hs-lead-in" aria-busy><Bone className="h-52" /><Bone className="h-52" /></div>) : (
          <div className="hs-lead-in" data-old={old || undefined}>
            <div>
              <p className="hs-hero">{number(total)}<span>new</span></p>
              <dl className="hs-facts">
                <div><dt>Today so far</dt><dd>{number(now)}</dd></div>
                <div><dt>A day on average</dt><dd>{number(Math.round(total / all.days.length))}</dd></div>
                {busiest && <div><dt>Most of all</dt><dd>{busiest.name}</dd></div>}
              </dl>
            </div>
            {total ? <DayChart days={all.days} field="n" say={added} more={parts} rest={inAll(all.days)} label={`What was new in the last ${all.days.length} days`} busy={old} /> : <Nothing head={`Nothing new in the last ${all.days.length} days`} />}
          </div>
        )}
        {data && !old && <Stale error={error} />}
      </section>

      {rows.length > 0 && (
        <Box title="By kind" note={quiet.length > 0 && `Nothing new: ${quiet.map((t) => t.name.toLowerCase()).join(', ')}`}>
          <Table
            label="What was new" rows={rows} id={(t) => t.table} start={['n', 'desc']}
            columns={[
              { key: 'name', name: 'What', sort: true },
              { key: 'days', name: `${all.days.length} days`, width: '34%', card: false, cell: (t) => <Spark days={t.days} /> },
              { key: 'last', name: 'Last', num: true, sort: true, cell: (t) => ago(t.last) },
              { key: 'n', name: 'New', num: true, side: true, sort: true, cell: (t) => number(t.n) },
            ]}
            open={(t) => <div className="vz-one"><DayChart days={t.days} field="n" say={added} rest={inAll(t.days)} label={`${t.name} in the last ${t.days.length} days`} /></div>}
          />
        </Box>
      )}

      {meshes.data && <Meshes data={meshes.data} />}
      <LabCopies />
    </div>
  )
}
