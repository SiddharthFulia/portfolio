// The rows of one table, a page at a time. The server sorts and turns the pages; the search
// looks through the rows that are here.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ReloadOutlined } from '@ant-design/icons'
import { adminDbTable } from '../../../api/ai'
import { Bone, Button } from '../../ui'
import Pager from '../house/Pager'
import { Find, Tools } from '../house/parts'
import { count, number } from '../house/say'
import { useVault } from '../../../contexts/VaultContext'
import { NoAnswer, Stale } from '../house/States'
import Table from '../house/Table'
import useAnswer from '../house/useAnswer'
import { RowDetails, useColumns } from './cells'

const SIZES = [25, 50, 100, 200, 500], NONE = []
const textOf = (v) => (v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v))

export function Refused({ head, error, onAgain }) {
  const { isUnlocked } = useVault()
  if (!isUnlocked) return <NoAnswer onAgain={onAgain} />
  return (
    <div role="alert" className="hs-state">
      <p className="hs-state-head">{head}</p>
      {error && <p className="[overflow-wrap:anywhere]">{error}</p>}
      <Button size="large" className="!min-h-[44px]" onClick={onAgain}>Try again</Button>
    </div>
  )
}

export default function Rows({ table, size, onSize }) {
  const [page, setPage] = useState(1), [sort, setSort] = useState(null), [find, setFind] = useState(''), box = useRef(null)
  const { data, error, busy, old, again, key } = useAnswer(`${table}|${page}|${size}|${sort ?? ''}`, () => adminDbTable(table, { limit: size, offset: (page - 1) * size, orderBy: sort?.[0] ?? '', order: sort?.[1] ?? 'desc' }))
  const rows = data?.rows ?? NONE, [columns, known] = useColumns(data?.columns ?? NONE, rows, data?.sortable), keys = known.filter((c) => c.pk)
  const at = useMemo(() => new Map(rows.map((row, i) => [row, keys.length ? keys.map((c) => textOf(row[c.name])).join(' ') : `${data.offset + i}`])), [rows]) // eslint-disable-line react-hooks/exhaustive-deps
  const q = find.trim().toLowerCase(), found = useMemo(() => (q ? rows.filter((row) => Object.values(row).some((v) => textOf(v).toLowerCase().includes(q))) : rows), [rows, q])
  // Another page begins at its top.
  useEffect(() => { const el = box.current?.querySelector('.tb-scroll'); if (el) el.scrollTop = 0 }, [key])

  if (!data) {
    return error && !busy ? <Refused head="These rows didn't come" error={error} onAgain={again} />
      : <div className="pt-pad space-y-3" aria-busy>{Array.from({ length: 7 }, (_, i) => <Bone key={i} className="h-9" />)}</div>
  }
  const reach = Math.min(data.total, data.reach ?? Infinity)
  return (
    <div ref={box} className="db-rows">
      {rows.length > 0 && (
        <Tools>
          <Find label={rows.length === 1 ? 'Find in this row' : `Find in these ${rows.length} rows`} value={find} onChange={setFind} />
          <Button variant="subtle" className="hs-icon" aria-label="Refresh the rows" title="Refresh the rows" loading={busy} icon={<ReloadOutlined />} onClick={again} />
        </Tools>
      )}
      <Table
        label={`Rows of ${table}`} rows={found} id={(row) => at.get(row)} columns={columns} wide dense tall="var(--db-tall)" busy={old}
        sort={sort} onSort={(...next) => { setSort(next); setPage(1) }}
        open={(row) => <RowDetails row={row} columns={known} />}
        empty={<div className="hs-state"><p className="hs-state-head">{q ? 'None of these rows has it' : 'This table is empty'}</p>{q ? <p>The search looks at the {count(rows.length, 'row', 'rows')} of this page.</p> : <Button size="large" className="!min-h-[44px]" loading={busy} onClick={again}>Look again</Button>}</div>}
      />
      {!old && <div className="db-stale"><Stale error={error} /></div>}
      {data.total > 0 && (
        <Pager page={page} size={size} total={reach} all={data.total} onPage={setPage} sizes={SIZES} onSize={(n) => { onSize(n); setPage(1) }}>
          {reach < data.total && <>Only the first {number(reach)} can be looked at.{data.sortable?.length ? ' Sort the other way round for the last ones.' : ''}</>}
        </Pager>
      )}
    </div>
  )
}
