// Settings → Database: every table of the site's database, to look at and to ask.
//
//   • Left:  the tables, the largest first, with a search.
//   • Right: the one that was chosen: its rows, its columns, a question in English or SQL
//            (settings/database/). On a narrow window it lies over the list.
//
// Everything here only reads; the server refuses anything else.
import { memo, useEffect, useRef, useState } from 'react'
import { CodeOutlined, MessageOutlined, ReloadOutlined, TableOutlined, UnorderedListOutlined } from '@ant-design/icons'
import { adminDbTables } from '../../api/ai'
import useMedia from '../../hooks/useMedia'
import CategoryRail from '../redesign/ui/CategoryRail'
import { Bone, Button } from '../ui'
import { askEnglish, askSql, English, Sqlite, useQuestion } from './database/Ask'
import Rows, { Refused } from './database/Rows'
import Beside from './house/Beside'
import { Find, Mark } from './house/parts'
import { count, number } from './house/say'
import { Nothing, Stale } from './house/States'
import Table from './house/Table'
import useAnswer from './house/useAnswer'
import useChosen from './house/useChosen'
import walk from './house/walk'
import './care/care.css'
import './database/database.css'

const withIcon = (Icon, label) => <span className="inline-flex items-center gap-2"><Icon aria-hidden />{label}</span>
const VIEWS = [{ key: 'rows', label: withIcon(TableOutlined, 'Rows') }, { key: 'columns', label: withIcon(UnorderedListOutlined, 'Columns') }, { key: 'ask', label: withIcon(MessageOutlined, 'Ask in English') }, { key: 'sql', label: withIcon(CodeOutlined, 'Write SQL') }]
const bySize = (a, b) => (b.rowCount || 0) - (a.rowCount || 0)

const Entry = memo(function Entry({ table: t, most, on, stop, onPick }) {
  return (
    <Button variant="bare" role="option" aria-selected={on} tabIndex={stop ? 0 : -1} className="hs-row db-table" onClick={() => onPick(t.name)}>
      <span className="hs-who"><b title={t.name}>{t.name}</b></span>
      <span className="hs-fact"><b>{number(t.rowCount)}</b></span>
      <span aria-hidden className="hs-bar" style={{ '--part': most ? (t.rowCount || 0) / most : 0 }} />
    </Button>
  )
})

const Columns = ({ of }) => (
  <Table
    label="Columns" rows={of} id={(c) => c.name} empty="This table has no columns."
    columns={[
      { key: 'name', name: 'Column', sort: true, cell: (c) => <code>{c.name}</code> },
      { key: 'type', name: 'Holds', sort: true, cell: (c) => ({ TEXT: 'Text', INTEGER: 'Whole numbers', REAL: 'Numbers', BLOB: 'Data' }[c.type] ?? c.type) },
      { key: 'pk', name: 'Filled', side: true, sort: (c) => (c.pk ? 0 : c.notnull ? 1 : 2), cell: (c) => (c.pk ? <Mark tone="now">Always, it is the key</Mark> : c.notnull ? 'Always' : 'May be empty') },
    ]}
  />
)

/** One table. It is made anew for the next one, so its page, its order and its answers go with it. */
function Chosen({ name, known, view, setView, size, onSize }) {
  const [question, setQuestion] = useState(''), [sql, setSql] = useState(`SELECT * FROM ${name} LIMIT 100`), [asked, ask] = useQuestion(askEnglish), [ran, run] = useQuestion(askSql)
  return (
    <div className="db-one">
      <div className="db-head">
        <div><h3>{name}</h3><p>{known ? `${count(known.rowCount ?? 0, 'row', 'rows')} with ${count(known.columns?.length ?? 0, 'column', 'columns')}` : ' '}</p></div>
        <CategoryRail small label="What to do with it" value={view} onChange={setView} options={VIEWS} />
      </div>
      {view === 'rows' ? <Rows table={name} size={size} onSize={onSize} />
        : view === 'columns' ? <Columns of={known?.columns ?? []} />
          : view === 'ask' ? <English table={name} question={question} setQuestion={setQuestion} state={asked} run={ask} onEdit={(line) => { setSql(line); setView('sql') }} />
            : <Sqlite table={name} sql={sql} setSql={setSql} state={ran} run={run} />}
    </div>
  )
}

export default function DbExplorer() {
  const wide = useMedia('(min-width: 1024px)'), [chosen, choose, back] = useChosen('table', wide, true), [find, setFind] = useState(''), [view, setView] = useState('rows'), [size, setSize] = useState(50)
  const fresh = useRef(false), { data, error, busy, again } = useAnswer('tables', () => adminDbTables({ refresh: fresh.current }))
  const tables = [...(data?.tables ?? [])].sort(bySize), q = find.trim().toLowerCase(), shown = q ? tables.filter((t) => t.name.toLowerCase().includes(q)) : tables
  const on = tables.some((t) => t.name === chosen) ? chosen : wide ? tables[0]?.name ?? null : null, stop = shown.some((t) => t.name === on) ? on : shown[0]?.name, rows = tables.reduce((n, t) => n + (t.rowCount || 0), 0)

  // Somebody was led to a table further down: the list shows it, and the page stays where it is.
  const list = useRef(null), here = !!data
  useEffect(() => {
    const row = wide && list.current?.querySelector('[aria-selected=true]')
    if (row) list.current.scrollTop += Math.min(0, row.offsetTop - list.current.scrollTop) + Math.max(0, row.offsetTop + row.offsetHeight - list.current.scrollTop - list.current.clientHeight)
  }, [on, wide, here])

  if (!data) {
    return <div className="hs"><section aria-label="Tables" className="hs-panel">{error && !busy ? <Refused head="The tables didn't come" error={error} onAgain={again} /> : <div className="hs-card space-y-3" aria-busy>{Array.from({ length: 8 }, (_, i) => <Bone key={i} className="h-11" />)}</div>}</section></div>
  }
  if (!tables.length) return <div className="hs"><section aria-label="Tables" className="hs-panel"><Nothing head="The database has no tables" /></section></div>
  return (
    <div className="hs db">
      <section aria-label="Tables" className="hs-panel hs-side">
        <div className="db-list-head">
          <div><h2>{count(tables.length, 'table', 'tables')}</h2><p>{count(rows, 'row', 'rows')}</p></div>
          <Button variant="subtle" className="hs-icon" aria-label="Refresh the list of tables" title="Refresh the list" loading={busy} icon={<ReloadOutlined />} onClick={() => { fresh.current = true; again() }} />
        </div>
        <div className="db-find"><Find label="Find a table" value={find} onChange={setFind} /><Stale error={error} /></div>
        <div ref={list} className="hs-scroll show-scrollbar" role="listbox" aria-label="Tables" onKeyDown={walk} data-lenis-prevent={wide || undefined}>
          {shown.map((t) => <Entry key={t.name} table={t} most={tables[0].rowCount} on={t.name === on} stop={t.name === stop} onPick={choose} />)}
          {!shown.length && <p className="hs-none hs-center">No table has &quot;{find.trim()}&quot; in its name.</p>}
        </div>
      </section>
      <Beside wide={wide} open={!!on} onBack={back} back="All tables" label={on ? `Table ${on}` : 'Table'}>
        {on && <Chosen key={on} name={on} known={tables.find((t) => t.name === on)} view={view} setView={setView} size={size} onSize={setSize} />}
      </Beside>
    </div>
  )
}
