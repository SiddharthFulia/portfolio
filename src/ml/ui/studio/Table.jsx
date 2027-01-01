// The table as it came, with what each column was understood as. Only the cells in view are drawn, so a thousand columns and a
// million rows scroll like ten. The head of a column opens what can be changed about it.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Popover, Select } from 'antd'
import { ChevronDown } from 'lucide-react'
import { Button } from '../../../components/ui'
import { Mark } from '../../stage/marks.jsx'
import { KINDS, many, plural, short, spreadOf, valueText } from './facts.js'
import { cells } from '../../data/import.js'

const ROW = 36, HEAD = 104, NUMBERS = 56, MOST = 200000, AIR = 4
const READ_AS = ['number', 'class', 'date', 'text', 'id']

/** The shape of a column, small: bars for numbers, shares for categories. */
export function Spread({ table, column, high = 26 }) {
  const s = useMemo(() => spreadOf(table, column), [table, column])
  if (!s) return <span className="mlst-spread" style={{ height: high }} />
  if (s.shares) {
    const top = [...s.shares].sort((a, b) => b.share - a.share), some = top.slice(0, 8).sort((a, b) => a.i - b.i), rest = 1 - some.reduce((a, b) => a + b.share, 0)
    return <span className="mlst-spread" data-shares style={{ height: high }} aria-hidden>{some.map(({ i, share }) => <i key={i} style={{ flexGrow: share, background: `var(--ml-${'abcdefgh'[i % 8]})` }} />)}{rest > 0.005 && <i style={{ flexGrow: rest, background: 'var(--ml-quiet)' }} />}</span>
  }
  const w = 100 / s.bars.length
  return <svg className="mlst-spread" viewBox="0 0 100 20" preserveAspectRatio="none" style={{ height: high }} aria-hidden>{s.bars.map((b, i) => b > 0 && <rect key={i} x={i * w + 0.5} width={w - 1} y={20 - Math.max(1, b * 20)} height={Math.max(1, b * 20)} rx="0.6" />)}</svg>
}

function About({ plan, column: c, close }) {
  const { table, target, off } = plan, asked = target === c.at, used = !off.has(c.at), sure = (c.slot ?? 0) >= 0
  return (
    <div className="mlst-about" onKeyDown={(e) => { if (e.key === 'Escape' && !e.currentTarget.querySelector('[aria-expanded="true"]')) { e.stopPropagation(); close() } }}>
      <h3 className="text-h3">{c.name}</h3>
      <Spread table={table} column={c} high={44} />
      <p className="ml-small">
        {c.kind === 'class' ? `${plural(c.classes.length, 'value')}: ${c.classes.slice(0, 5).join(', ')}${c.classes.length > 5 ? ' and more' : ''}.` : Number.isFinite(c.min) ? `From ${valueText(c, c.min)} to ${valueText(c, c.max)}${Number.isFinite(c.mean) ? `, ${valueText(c, c.mean)} on average` : ''}.` : c.example ? `For example “${String(c.example).slice(0, 60)}”.` : ''}
        {c.missing > 0 && ` ${plural(c.missing, 'value')} missing.`} {c.note}
      </p>
      <label className="ml-param"><span className="ml-param-name">Read it as</span>
        <Select size="large" value={c.kind} options={[...new Set([...READ_AS, c.kind])].map((value) => ({ value, label: KINDS[value], disabled: !READ_AS.includes(value) }))} onChange={(to) => plan.kind(c.at, to)} /></label>
      <div className="mlst-row">
        <Button variant={asked ? 'tonal' : 'primary'} disabled={!sure || asked} className="!min-h-[44px]" onClick={() => { plan.ask({ target: c.at }); close() }}>{asked ? 'This is what it predicts' : 'Predict this'}</Button>
        {!asked && <Button disabled={!sure} className="!min-h-[44px]" onClick={() => { plan.use(c.at, !used); close() }}>{used ? 'Leave it out' : 'Use it'}</Button>}
      </div>
    </div>
  )
}

function Head({ plan, column: c, style, index }) {
  const [open, setOpen] = useState(false), name = useRef(null), asked = plan.target === c.at, asks = plan.facts.asks
  const state = asked ? (asks ? 'The answer' : 'Kept aside') : plan.off.has(c.at) ? 'Left out' : null
  return (
    <div role="columnheader" aria-colindex={index + 2} className="mlst-th" style={style} data-asked={(asked && asks) || undefined} data-off={(plan.off.has(c.at) && !asked) || undefined}>
      <Popover open={open} onOpenChange={setOpen} trigger="click" placement="bottomLeft" destroyOnHidden content={<About plan={plan} column={c} close={() => { setOpen(false); name.current?.focus({ preventScroll: true }) }} />} classNames={{ root: 'mlst-pop' }}>
        <Button ref={name} variant="bare" aria-expanded={open} aria-label={`${c.name}, ${KINDS[c.kind]}${state ? `, ${state}` : ''}${c.missing ? `, ${plural(c.missing, 'value')} missing` : ''}. Change it`}>
          <span className="mlst-th-name"><b>{c.name}</b><ChevronDown size={15} aria-hidden /></span>
          <span className="mlst-th-kind">{state ?? KINDS[c.kind]}{c.missing > 0 && <em>{many(c.missing)} missing</em>}</span>
          <Spread table={plan.table} column={c} />
        </Button>
      </Popover>
    </div>
  )
}

export default function Table({ plan }) {
  const { table, target, off, facts } = plan, box = useRef(null), [view, setView] = useState({ top: 0, left: 0, w: 1200, h: 400 })
  const n = Math.min(table.n, MOST), columns = table.columns
  const at = useMemo(() => { // where each column begins
    const first = cells(table, 0, 12), places = [NUMBERS]
    columns.forEach((c, j) => { let long = Math.max(c.name.length * 1.15 + 4.5, 11, c.missing ? (Math.max(10, KINDS[c.kind].length) + `${many(c.missing)} missing`.length) * 0.85 + 4.5 : 0); for (const r of first) long = Math.max(long, short(String(r[j] ?? '')).length + 3); places.push(places[j] + Math.round(Math.min(260, Math.max(116, long * 8.3)))) })
    return places
  }, [table, columns])
  const wide = at[columns.length], spare = Math.max(0, view.w - wide), stretch = spare / columns.length

  useEffect(() => {
    const el = box.current
    let beat = 0
    const read = () => { beat = 0; setView({ top: el.scrollTop, left: el.scrollLeft, w: el.clientWidth, h: el.clientHeight }) }
    const soon = () => { beat ||= requestAnimationFrame(read) }
    const size = new ResizeObserver(soon)
    size.observe(el); el.addEventListener('scroll', soon, { passive: true }); read()
    return () => { size.disconnect(); el.removeEventListener('scroll', soon); cancelAnimationFrame(beat) }
  }, [])

  const x = (j) => at[j] + stretch * j, r0 = Math.max(0, Math.floor(view.top / ROW) - AIR), r1 = Math.min(n, Math.ceil((view.top + view.h - HEAD) / ROW) + AIR)
  let c0 = 0
  while (c0 < columns.length - 1 && x(c0 + 1) < view.left - 200) c0++
  let c1 = c0
  while (c1 < columns.length && x(c1) < view.left + view.w + 200) c1++
  const shown = columns.slice(c0, c1), rows = useMemo(() => cells(table, r0, r1), [table, r0, r1])
  const place = (j) => ({ left: x(j), width: x(j + 1) - x(j) })

  return (
    <div className="mlst-table" ref={box} role="table" tabIndex={0} aria-label={`The table: ${plural(table.n, 'row')}, ${plural(columns.length, 'column')}`} aria-rowcount={table.n + 1} aria-colcount={columns.length + 1} style={{ '--rows': Math.min(n, 12) }}>
      <div style={{ width: Math.max(wide, view.w), height: HEAD + n * ROW }}>
        <div role="row" aria-rowindex={1} className="mlst-heads" style={{ height: HEAD }}>
          <div role="columnheader" aria-colindex={1} className="mlst-corner"><span className="sr-only">Row</span></div>
          {shown.map((c, i) => <Head key={c.at} plan={plan} column={c} index={c0 + i} style={place(c0 + i)} />)}
        </div>
        {rows.map((row, i) => (
          <div key={r0 + i} role="row" aria-rowindex={r0 + i + 2} className="mlst-tr" style={{ top: HEAD + (r0 + i) * ROW }}>
            <div role="rowheader" aria-colindex={1} className="mlst-nr ml-num">{many(r0 + i + 1)}</div>
            {shown.map((c, k) => {
              const j = c0 + k, v = row[j], asked = target === c.at && facts.asks, kind = c.kind === 'class' ? c.classes.indexOf(String(v)) : -1
              return <div key={c.at} role="cell" aria-colindex={j + 2} className="mlst-td" style={place(j)} data-kind={c.kind} data-asked={asked || undefined} data-off={(off.has(c.at) && target !== c.at) || undefined} data-missing={v === '' || undefined} title={v.length > 9 ? v : undefined}>{kind >= 0 && target === c.at && <Mark i={kind} size={11} />}{v === '' ? 'missing' : c.kind === 'number' ? short(v) : v}</div>
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
