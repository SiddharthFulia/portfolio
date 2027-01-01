// How a value of the database stands in a cell and in the details of its row.
import { useMemo, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { notice } from '../../../lib/notice'
import { Button } from '../../ui'
import { exact, timeOf } from '../house/moment'
import { Mark, When } from '../house/parts'
import { number, size } from '../house/say'

const TIME = /(At|_at|_time|Date|_date)$|^(day|week|date)$/, BYTES = /bytes$/i, STATE = /^(status|state)$/i, ID = /(Id|_id|Hash|_hash|_key)$|^(id|key|token)$/
const YEAR = [Date.UTC(2000, 0, 1), Date.UTC(2100, 0, 1)]
const isTime = (v) => { const t = timeOf(v)?.getTime(); return t >= YEAR[0] && t < YEAR[1] }
const isNumber = (v) => typeof v === 'number'
const isJson = (v) => typeof v === 'object' || (typeof v === 'string' && /^\s*[[{]/.test(v) && /[\]}]\s*$/.test(v))

/** What a column holds, by its name and by what is there: time, bytes, state, id, number, json, blob or text. */
export function kindOf({ name, type, pk }, rows) {
  const there = rows.map((r) => r[name]).filter((v) => v != null && v !== ''), every = (test) => there.length > 0 && there.every(test)
  if (type === 'BLOB' || every((v) => v.kind === 'blob')) return 'blob'
  if (TIME.test(name) && every(isTime)) return 'time'
  if (BYTES.test(name) && every(isNumber)) return 'bytes'
  if (STATE.test(name) && every((v) => typeof v === 'string')) return 'state'
  if (pk || ID.test(name)) return 'id'
  if (/INT|REAL|NUM/.test(type ?? '') || every(isNumber)) return 'number'
  return every(isJson) ? 'json' : 'text'
}

const TONES = { good: /^(completed|done|ok|success|active|online|ready|up|finished)$/i, bad: /^(failed|error|rejected|abandoned|dead|down)$/i, now: /^(processing|running|uploading|started|working)$/i }
const toneOf = (v) => Object.keys(TONES).find((t) => TONES[t].test(v)) ?? 'open'
const asText = (v) => (typeof v === 'object' ? JSON.stringify(v) : String(v))
const LONG = 1000

export function Cell({ value: v, kind }) {
  if (v == null) return <span className="db-null">null</span>
  if (v.kind === 'blob') return <span className="pt-quiet">{size(v.bytes)} of data</span>
  if (v === '') return <span className="db-null">empty</span>
  if (kind === 'time') return <When at={v} />
  if (kind === 'bytes') return <span title={`${number(v)} bytes`}>{size(v)}</span>
  if (kind === 'state') return <Mark tone={toneOf(v)}>{v}</Mark>
  if (kind === 'number') return isNumber(v) ? v.toLocaleString('en-GB', { maximumFractionDigits: 3 }) : asText(v)
  const s = asText(v), short = s.length > 200 ? `${s.slice(0, 200)}…` : s, more = s.length > 24 ? s.slice(0, LONG) : undefined
  if (kind === 'id' && isNumber(v)) return <span className="tabular-nums">{s}</span>
  return kind === 'id' || kind === 'json' ? <code title={more}>{short}</code> : <span title={more}>{short}</span>
}

const pretty = (v) => { try { return JSON.stringify(typeof v === 'object' ? v : JSON.parse(v), null, 2) } catch { return asText(v) } }

function Whole({ value: v, kind }) {
  if (v == null || v === '' || v.kind === 'blob' || kind === 'state') return <Cell value={v} kind={kind} />
  if (kind === 'time') return <>{exact(v)}<small>{String(v)}</small></>
  if (kind === 'bytes') return <>{size(v)}<small>{number(v)} bytes</small></>
  if (kind === 'number') return number(v)
  if (kind === 'id') return <code>{String(v)}</code>
  const s = isJson(v) ? pretty(v) : String(v)
  return s.length > 120 || s.includes('\n') ? <pre tabIndex={0} className="db-long show-scrollbar" data-words={isJson(v) ? undefined : ''} data-lenis-prevent>{s}</pre> : s
}

/** Every value of a row in full length, and the row to take along. */
export function RowDetails({ row, columns }) {
  const [copied, setCopied] = useState(false)
  const short = useMemo(() => columns.map((c) => ({ ...c, long: c.kind !== 'blob' && c.kind !== 'time' && row[c.name] != null && asText(row[c.name]).length > 60 })), [columns, row])
  const copy = async () => {
    try { await navigator.clipboard.writeText(JSON.stringify(row, null, 2)); setCopied(true) } catch { notice.error('This browser doesn\'t let the page copy') }
  }
  return (
    <>
      <dl className="tb-pairs db-fields">{short.map((c) => <div key={c.name} data-long={c.long || undefined}><dt>{c.name}</dt><dd><Whole value={row[c.name]} kind={c.kind} /></dd></div>)}</dl>
      <Button variant="secondary" className="db-copy" icon={copied ? <Check size={16} /> : <Copy size={16} />} onClick={copy}>{copied ? 'Copied' : 'Copy the row'}</Button>
    </>
  )
}

const WIDTH = { text: '20rem', json: '16rem', id: '13rem' }
/** The columns of a <Table> for rows of the database. `can`: the names it can be sorted by, all without it. */
export function useColumns(columns, rows, can) {
  return useMemo(() => {
    const known = columns.map((c) => ({ ...(typeof c === 'string' ? { name: c } : c) })).map((c) => ({ ...c, kind: kindOf(c, rows) }))
    // On a phone a card shows its state, and of the rest what says most; all of it stands in the details.
    const state = known.findIndex((c, i) => i && c.kind === 'state'), fit = (c, i) => i && i !== state && c.kind !== 'blob' && c.kind !== 'json' && !(c.kind === 'id' && i > 1)
    const few = new Set([...known.filter((c, i) => fit(c, i) && c.kind === 'text').slice(0, 2), ...known.filter((c, i) => fit(c, i) && c.kind === 'time').slice(0, 1), ...known.filter(fit)].slice(0, 4))
    const shown = known.map((c, i) => ({
      key: c.name, name: c.name, cell: (row) => <Cell value={row[c.name]} kind={c.kind} />, cut: WIDTH[c.kind], num: c.kind === 'number' || c.kind === 'bytes', down: true,
      side: i === state, card: !i || i === state || few.has(c), sort: !can || can.includes(c.name) ? (row) => row[c.name] : undefined, hint: can && !can.includes(c.name) ? 'This table is too long to be sorted by this column' : undefined,
    }))
    return [shown, known]
  }, [columns, rows, can])
}
