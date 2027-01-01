// A visitor's own table: read it, look at it, choose what to learn from. The page uses this file; reading.js does the work in a worker.
//
//   readTable(source, { onPiece, onProgress, signal, name, header, separator, decimal }) -> Promise<table>      source: File, Blob or text
//   changeKind(table, at, kind) -> Promise<table>          reads again, with this column as 'number' 'class' 'date' 'text' 'id'
//   cells(table, from, to) -> rows of texts                for a picture of the table
//   guessTarget(table) -> { at, name, as, task, why } | null
//   prepare(table, wish), wishOf, rowOf, columnsOf         see recipe.js
//   tableOf(data), toCsv(table or data), forServer(table, wish)
import { dateText, namesOf } from './cells.js'
import { friendly } from './limits.js'
import { KINDS, read } from './reading.js'

export { LIMITS, tooBigFor } from './limits.js'
export { columnsOf, fillRow, prepare, rowOf, wishOf } from './recipe.js'
export { KINDS }

// What belongs to a table but is not part of its data: where it came from, and what was chosen by hand.
const keep = (table, source, asked) => Object.defineProperties(table, { source: { value: source }, asked: { value: asked } })

export async function readTable(source, { onPiece, onProgress, signal, name, header, separator, decimal, kinds } = {}) {
  const blob = typeof source === 'string' ? new Blob([source]) : source
  if (!(blob instanceof Blob)) throw friendly('Choose a file or paste a table.', 'EMPTY')
  const asked = { name: name ?? blob.name ?? 'Pasted table', header, separator, decimal, kinds }
  if (typeof Worker === 'undefined') return keep(await read(blob, { ...asked, signal, onProgress, onPiece: onPiece && ((t) => onPiece(keep(t, blob, asked))) }), blob, asked)
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./import.worker.js', import.meta.url), { type: 'module' })
    const end = (then, value) => { worker.terminate(); signal?.removeEventListener('abort', stop); then(value) }
    const stop = () => end(reject, Object.assign(new Error('Reading was stopped.'), { friendly: true, code: 'stopped' }))
    if (signal?.aborted) { stop(); return }
    signal?.addEventListener('abort', stop)
    worker.onmessage = ({ data }) => {
      if (data.type === 'progress') onProgress?.(data.state)
      else if (data.type === 'piece') onPiece?.(keep(data.table, blob, asked))
      else if (data.type === 'table') end(resolve, keep(data.table, blob, asked))
      else end(reject, Object.assign(new Error(data.friendly ? data.message : 'This file could not be read. Is it a table as CSV, TSV or JSON?'), { friendly: true, code: data.code || 'input', reason: data.reason, cause: data.message }))
    }
    worker.onerror = (e) => end(reject, Object.assign(new Error('This file could not be read. There may not be enough memory for it on this device.'), { friendly: true, code: 'input', cause: e.message }))
    worker.postMessage({ blob, options: asked })
  })
}

export function changeKind(table, at, kind) {
  if (!KINDS.includes(kind) || !table.columns[at]) return Promise.reject(friendly('This column can\'t be changed that way.', 'KIND'))
  const source = table.source ?? new Blob([toCsv(table)]), asked = table.asked ?? { name: table.name }
  return readTable(source, { ...asked, kinds: { ...asked.kinds, [at]: kind } })
}

const textOf = (table, c, i) => {
  if (c.slot < 0) return table.texts?.[c.at]?.[i] ?? ''
  const v = table.values[i * table.slots + c.slot]
  return Number.isNaN(v) ? '' : c.kind === 'class' ? c.classes[v] : c.kind === 'date' ? dateText(v) : String(v)
}
export function cells(table, from = 0, to = from + 50) {
  const out = []
  for (let i = Math.max(0, from); i < Math.min(table.n, to); i++) out.push(table.columns.map((c) => textOf(table, c, i)))
  return out
}

const ANSWER = /^(?:y|target|label|labels|class|classes|outcome|result|answer|category|kind|type|species|diagnosis|survived|churn|left|default|fraud|spam|quality|grade|price|cost|rent|sales|revenue|score|rating|strength|mpg|medv|salary|income)$/i
export function guessTarget(table) {
  const able = table.columns.filter((c) => c.use && (c.kind === 'number' || c.kind === 'class') && !(c.kind === 'class' && c.classes.length < 2))
  if (able.length < 2) return null
  const named = able.filter((c) => ANSWER.test(c.name.trim())), last = able[able.length - 1]
  const few = able.filter((c) => c.kind === 'class' && c.classes.length <= 20)
  const edge = few.find((c) => c === last) ?? few.find((c) => c === able[0])
  const c = named[named.length - 1] ?? edge ?? last
  const as = c.kind === 'class' || (named.length && /^(?:y|target|label|labels|class|classes|outcome|survived|churn|left|default|fraud|spam|diagnosis)$/i.test(c.name.trim()) && c.count !== null && c.count <= 10 && Number.isInteger(c.min) && Number.isInteger(c.max) && Number.isInteger(c.mean * 0) && c.note) ? 'class' : 'number'
  const what = as === 'class' ? `has ${c.count} different values` : 'holds numbers'
  const why = named.length ? `Its name sounds like an answer, and it ${what}.` : c === last ? `It is the last column, where the answer often stands, and it ${what}.` : `It is the first column and ${what}.`
  return { at: c.at, name: c.name, as, task: as === 'class' ? 'classification' : 'regression', why }
}

// A sample set as a table, its answer as the last column, so that the same page can show both.
export function tableOf(data) {
  const list = [...data.columns, ...(data.target ? [data.target] : [])], slots = list.length, { n, d } = data
  const names = namesOf(list.map((c) => c.name), slots), values = new Float64Array(n * slots)
  for (let i = 0; i < n; i++) { for (let j = 0; j < d; j++) values[i * slots + j] = data.X[i * d + j]; if (data.target) values[i * slots + d] = data.y[i] }
  const columns = list.map((c, at) => {
    const out = { name: names[at], at, kind: c.kind, use: true, missing: 0, slot: at }
    if (c.kind === 'class') { out.classes = c.classes; out.count = c.classes.length; out.example = c.classes[0]; return out }
    let min = Infinity, max = -Infinity, mean = 0
    const seen = new Set()
    for (let i = 0; i < n; i++) { const v = values[i * slots + at]; if (v < min) min = v; if (v > max) max = v; mean += (v - mean) / (i + 1); if (seen.size <= 200) seen.add(v) }
    return Object.assign(out, { min, max, mean, count: seen.size > 200 ? null : seen.size, example: n ? String(values[at]) : '' })
  })
  return { name: data.title || data.id || 'Table', n, d: slots, whole: true, bytes: 0, read: 0, format: 'made', separator: null, decimal: '.', encoding: null, header: true, notes: [], columns, slots, values, texts: {} }
}

// Names and words that begin like a formula get an apostrophe, so that no table program runs them.
const word = (v) => { const t = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v; return /[",;\n\r\t|]|^\s|\s$|^$/.test(t) ? `"${t.replaceAll('"', '""')}"` : t }
export function toCsv(from) {
  const table = from.slots === undefined ? tableOf(from) : from
  const lines = [table.columns.map((c) => word(c.name)).join(',')]
  for (let i = 0; i < table.n; i++) lines.push(table.columns.map((c) => { const t = textOf(table, c, i); return t === '' ? '' : c.kind === 'number' || c.kind === 'date' || (c.kind === 'id' && c.slot >= 0) ? t : word(t) }).join(','))
  return `${lines.join('\n')}\n`
}

// What goes to the server: only numbers and classes, and with a wish only the columns it names.
export function forServer(table, wish = null) {
  const wanted = wish && Array.isArray(wish.features ?? wish.columns) ? new Set([...(wish.features ?? wish.columns), wish.target].filter((v) => v !== null && v !== undefined).map((v) => (typeof v === 'object' ? v.name ?? v.at : v))) : null
  const list = table.columns.filter((c) => c.slot >= 0 && (wanted ? wanted.has(c.name) || wanted.has(c.at) : c.use))
  const values = new Float64Array(table.n * list.length)
  for (let i = 0; i < table.n; i++) for (let j = 0; j < list.length; j++) values[i * list.length + j] = table.values[i * table.slots + list[j].slot]
  return { n: table.n, columns: list.map((c) => ({ name: c.name, kind: c.kind === 'class' ? 'class' : 'number', ...(c.kind === 'class' && { classes: c.classes }), ...(c.kind === 'date' && { unit: 'date' }), missing: c.missing })), values }
}
