// The file this section writes into: how large it is, what stands in which table, and the way to
// look into them. Measuring each table reads the whole file, so it is only done on request.
import { useState } from 'react'
import { DatabaseOutlined, RightOutlined } from '@ant-design/icons'
import { adminAlgoTables } from '../../../api/ai'
import { Bone, Button, ButtonLink } from '../../ui'
import { count, size } from '../house/say'
import { NoAnswer, Stale } from '../house/States'
import useAnswer from '../house/useAnswer'
import { shareSaid, toTop, whenSaid } from './words'

// open: the Database tab can show it. In the others stands who it was or what they wrote.
const TABLES = {
  algo_runs: { name: 'Runs', what: 'One line for each run', open: true },
  algo_texts: { name: 'Code and errors', what: 'Packed, and each text only once for each person' },
  algo_marks: { name: 'Stars, solved and tried', what: 'One line for each person and question', open: true },
  algo_people: { name: 'People', what: 'Guests and accounts that did something here' },
  algo_questions: { name: 'Questions', what: 'With the counts everybody sees', open: true },
  algo_days: { name: 'Questions by day', what: 'Runs, stars and solved, for 400 days', open: true },
  algo_counts: { name: 'Everything else by day', what: 'Languages, results and people, for 400 days', open: true },
  algo_newest: { name: 'The newest runs', what: 'Where the last 2,000 of everybody stand' },
  algo_judged: { name: 'Runs of our server', what: 'So that none is written twice, for 7 days' },
  algo_used: { name: 'Limits of today', what: 'Gone the next day' },
  algo_totals: { name: 'Totals', what: 'So that nothing large has to be counted', open: true },
}
const HOUR = 3_600_000 // the server measures at most once an hour
const sizeSaid = (bytes) => (bytes ? size(bytes) : '0 bytes')

export default function Tables({ turn, head }) {
  const [sizes, setSizes] = useState(0) // how often they were asked for
  const { data, error, status, busy, again } = useAnswer(`tables|${turn}|${sizes}`, () => adminAlgoTables(sizes > 0))
  // Measured or asked again: what was there stays on show.
  const [shown, setShown] = useState(null)
  if (data && data !== shown) setShown(data)
  if (error && !shown) return <section className="hs-panel"><NoAnswer status={status} what="The tables" onAgain={again} /></section>
  if (!shown) return <section className="hs-panel hs-lead" aria-busy>{head}<Bone className="h-24" /><Bone className="mt-6 h-96" /></section>
  const { file, log, most, disk, texts, measuredAt } = shown, tables = [...shown.tables].sort((a, b) => (b.bytes ?? 0) - (a.bytes ?? 0) || b.rows - a.rows), measuring = busy && sizes > 0
  return (
    <section aria-label="Tables" className="hs-panel hs-lead">
      {head}
      <div className="ha-file">
        <div>
          <p className="hs-hero">{sizeSaid(file)}<span>in a file of its own</span></p>
          <p className="hs-note">Above {size(most)} the codes of who was away longest go. Runs, stars and solved ones stay.</p>
        </div>
        <dl className="hs-facts">
          <div><dt>Of the most it may have</dt><dd>{shareSaid(file, most)}</dd><span className="hs-meter" aria-hidden><i style={{ width: `${Math.min(100, (file / most) * 100)}%` }} /></span></div>
          <div><dt>Code and errors, packed</dt><dd>{sizeSaid(texts)}</dd></div>
          <div><dt>Written, and not yet in the file</dt><dd>{sizeSaid(log)}</dd></div>
          {disk != null && Number.isFinite(disk) && <div><dt>Free on the disk of the server</dt><dd>{size(disk)}</dd></div>}
        </dl>
      </div>
      <div className="hs-top ha-tables-top">
        <h2 className="text-h3 text-ink-1">{count(tables.length, 'table', 'tables')}</h2>
        <p className="ha-small" role="status">{measuring ? 'Reading the whole file' : measuredAt ? `Measured ${whenSaid(measuredAt)}` : ''}</p>
        <Button className="!min-h-[44px]" loading={measuring} disabled={!!measuredAt && Date.now() - measuredAt < HOUR} onClick={() => setSizes((n) => n + 1)}>{!measuredAt ? 'Measure each table' : Date.now() - measuredAt < HOUR ? 'Measured' : 'Measure again'}</Button>
      </div>
      <Stale error={error} />
      <ul className="ha-tables">
        {tables.map((t) => {
          const known = TABLES[t.name] ?? { name: t.name, what: '' }
          return (
            <li key={t.name}>
              <div className="hs-who"><b>{known.name}</b><span>{known.what}</span></div>
              <code>{t.name}</code>
              <div className="hs-fact"><b>{count(t.rows, 'line', 'lines')}</b><span>{t.bytes == null ? '' : sizeSaid(t.bytes)}</span></div>
              {known.open ? <ButtonLink to={`/settings?tab=database&table=${t.name}`} onClick={toTop} className="!min-h-[44px]" aria-label={`Look into ${known.name}`}>Look inside <RightOutlined aria-hidden /></ButtonLink> : <span className="ha-small">Only counted</span>}
            </li>
          )
        })}
      </ul>
      <p className="hs-note"><DatabaseOutlined aria-hidden /> Who it was and what they wrote stand in the tables that are only counted. Nobody can open those here, also not with a question of their own.</p>
    </section>
  )
}
