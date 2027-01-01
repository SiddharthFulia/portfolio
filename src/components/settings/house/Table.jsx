// The table of the settings: calm rows, numbers on the right, a head that stays in view. Where
// the table itself has less than 640 px every row becomes a card that is read from top to bottom.
//
//   <Table
//     label="Tables of the database"      what it is, for screen readers
//     rows={tables} id={(t) => t.name}
//     columns={[
//       { key: 'name', name: 'Table', sort: true },                             the first one is the title of a card
//       { key: 'rows', name: 'Rows', num: true, sort: true, side: true, cell: (t) => number(t.rows) },
//     ]}
//     start={['rows', 'desc']}            the order at the beginning
//     open={(t) => <p>…</p>}              what a row opens
//     tall={420}                          as high as it gets, in px; from there on it scrolls
//     first={12}                          so many rows at first, and a button for all of them; with `tall` only as cards
//     empty="No table has this name."
//   />
//
// A column: key, name; cell(row) where row[key] alone won't do; num: a number; width: of the column;
//   sort: true or (row) => value, where it can be sorted by; down: the largest first, as with numbers; side: on a card it stands at the right of the title;
//   card: false leaves it out there; hint: what the head says on hover; cut: one line, the rest is cut off; '20rem' instead of true: after so much
// The server sorts: give `sort` ([key, 'asc' | 'desc'] or null) and onSort(key, direction).
// wide      columns are as wide as they need; what doesn't fit is reached by scrolling, and the first one stays
// cards     at how many px of its own width rows become cards, 640 without it; 0: never, for two short columns
// dense     lower rows, for a great many of them
// busy      what is on show is about to change
import { memo, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Select } from 'antd'
import { ArrowDown, ArrowUp, ChevronDown } from 'lucide-react'
import { Button } from '../../ui'
import { inFront } from './Pager'
import './table.css'

const { compare } = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })
const nothing = (v) => v == null || v === ''
const valueOf = (c) => (typeof c.sort === 'function' ? c.sort : (row) => row[c.key])
const FEW = 6 // cards that are seen at once need no order
const turned = (way) => (way === 'asc' ? 'desc' : 'asc')
const firstWay = (c) => (c.num || c.down ? 'desc' : 'asc')

/** Rows in order; those without a value stand at the end, whichever way round. */
function inOrder(rows, columns, sort) {
  const by = sort && columns.find((c) => c.key === sort[0])
  if (!by) return rows
  const of = valueOf(by), way = sort[1] === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    const x = of(a), y = of(b)
    if (nothing(x) || nothing(y)) return nothing(x) - nothing(y)
    return way * (typeof x === 'number' && typeof y === 'number' ? x - y : compare(x, y))
  })
}

const Row = memo(function Row({ row, columns, k, on, onTurn, open, name }) {
  const press = (e) => {
    const marked = getSelection()
    if (e.target.closest('a, button, input, label') || (!marked.isCollapsed && e.currentTarget.contains(marked.anchorNode))) return
    onTurn(k)
  }
  const box = `${name}${String(k).replace(/\s/g, '_')}`
  const cells = columns.map((c, i) => {
    const cell = c.cell ? c.cell(row) : row[c.key]
    return <td key={c.key} role={i ? 'cell' : 'rowheader'} data-name={c.name} data-num={c.num || undefined} data-side={c.side || undefined} data-none={nothing(cell) || undefined} data-card={c.card === false ? 'no' : undefined} data-cut={c.cut ? '' : undefined} style={typeof c.cut === 'string' ? { '--cut': c.cut } : undefined}>{c.cut ? <span>{cell}</span> : cell}</td>
  })
  return (
    <>
      <tr role="row" data-on={on || undefined} onClick={open && press}>
        {cells}
        {open && <td role="cell" className="tb-turn"><Button variant="bare" aria-expanded={on} aria-controls={on ? box : undefined} aria-label="Details" title={on ? 'Close' : 'Details'} onClick={() => onTurn(k)}><ChevronDown aria-hidden size={17} /></Button></td>}
      </tr>
      {on && <tr role="row" className="tb-more"><td role="cell" colSpan={columns.length + 1}><div id={box} className="tb-inside">{open(row)}</div></td></tr>}
    </>
  )
})

export default function Table({ label, columns, rows, id = (row) => row.id, start = null, sort: given, onSort, open, tall, first, empty = 'Nothing is here.', busy = false, dense = false, wide = false, cards = 640, className = '' }) {
  const [own, setOwn] = useState(start), [on, setOn] = useState(() => new Set()), [all, setAll] = useState(false), name = useId()
  const sort = onSort ? given : own, by = (key, way) => (onSort ?? ((...next) => setOwn(next)))(key, way)
  const sorted = useMemo(() => (onSort ? rows : inOrder(rows, columns, sort)), [rows, columns, sort, onSort])
  const [turn] = useState(() => (k) => setOn((was) => { const next = new Set(was); if (!next.delete(k)) next.add(k); return next }))
  const box = useRef(null), [narrow, setNarrow] = useState(false), some = rows.length > 0
  useLayoutEffect(() => {
    if (!some) return undefined
    const look = () => setNarrow(box.current.clientWidth < cards), sizes = new ResizeObserver(look)
    look(); sizes.observe(box.current)
    return () => sizes.disconnect()
  }, [some, cards])
  const can = columns.filter((c) => c.sort), more = first && rows.length > first + 2, cut = more && !all && (!tall || narrow), shown = cut ? sorted.slice(0, first) : sorted
  // What lies under the head or the first column has to be covered, and only then: at rest both are as clear as the panel.
  const moved = ({ currentTarget: el }) => { el.toggleAttribute('data-down', el.scrollTop > 0); el.toggleAttribute('data-along', el.scrollLeft > 0) }

  if (!rows.length) return typeof empty === 'string' ? <p className="tb-empty">{empty}</p> : empty
  return (
    <div ref={box} className={`tb ${className}`} data-cards={narrow || undefined} data-dense={dense || undefined} data-wide={wide || undefined} data-tall={tall ? '' : undefined} data-busy={busy || undefined} style={{ '--tall': tall && (typeof tall === 'number' ? `${tall}px` : tall) }}>
      {narrow && can.length > 1 && rows.length > FEW && (
        <div className="tb-order">
          <Select aria-label="Sort by" placeholder="Sort by" value={sort?.[0]} onChange={(key) => by(key, firstWay(can.find((c) => c.key === key)))} options={can.map((c) => ({ value: c.key, label: c.name }))} getPopupContainer={inFront} />
          {sort && <Button variant="subtle" aria-label={sort[1] === 'asc' ? 'Smallest first' : 'Largest first'} title="The other way round" icon={sort[1] === 'asc' ? <ArrowUp size={17} /> : <ArrowDown size={17} />} onClick={() => by(sort[0], turned(sort[1]))} />}
        </div>
      )}
      <div className="tb-scroll show-scrollbar" onScroll={moved} data-lenis-prevent={!narrow && (tall || wide) ? '' : undefined}>
        <table role="table" aria-label={label} aria-busy={busy || undefined}>
          <thead role="rowgroup">
            <tr role="row">
              {columns.map((c) => {
                const way = sort?.[0] === c.key ? sort[1] : null
                return (
                  <th key={c.key} role="columnheader" scope="col" title={c.hint} data-num={c.num || undefined} style={{ width: c.width }} aria-sort={way ? `${way}ending` : undefined}>
                    {c.sort ? <Button variant="bare" data-way={way ?? undefined} onClick={() => by(c.key, way ? turned(way) : firstWay(c))}><span>{c.name}</span>{way === 'asc' ? <ArrowUp aria-hidden size={13} /> : <ArrowDown aria-hidden size={13} />}</Button> : c.name}
                  </th>
                )
              })}
              {open && <th role="columnheader" className="tb-turn"><span className="sr-only">Details</span></th>}
            </tr>
          </thead>
          <tbody role="rowgroup">{shown.map((row) => { const k = id(row); return <Row key={k} row={row} columns={columns} k={k} on={on.has(k)} onTurn={turn} open={open} name={name} /> })}</tbody>
        </table>
      </div>
      {more && (!tall || narrow) && <Button variant="subtle" className="tb-all" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${rows.length.toLocaleString('en-GB')}`}</Button>}
    </div>
  )
}

/** What a row opens, as pairs: [['Seen', 'Saturday …'], ['Id', 'pc-7f']]. Without a value a pair stays away. */
export const Pairs = ({ of, children }) => (
  <dl className="tb-pairs">
    {of.filter((p) => p && !nothing(p[1])).map(([name, value, long]) => <div key={name} data-long={long || undefined}><dt>{name}</dt><dd>{value}</dd></div>)}
    {children}
  </dl>
)
