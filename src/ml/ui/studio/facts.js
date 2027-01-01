// Small facts about the columns of a table, for the heads of the table, the form and the first drawing. Samples of at most
// 5,000 rows: nobody sees the difference in a picture of 40 pixels, and a million rows would hold up the page.
import { someRows } from '../../core/fit.js'
import { dateText } from '../../data/cells.js'
import { num } from '../../stage/fmt.js'

export const KINDS = { number: 'Number', class: 'Category', date: 'Date', text: 'Text', id: 'Name of the row', constant: 'Always the same', empty: 'Empty' }
/** What can be chosen as a table. */
export const FILES = '.csv,.tsv,.txt,.tab,.dat,.data,.json,.jsonl,.ndjson,.geojson,.xlsx,.xlsm,.parquet,.pq,.npy,.npz,.gz,.zip,text/*,application/json'
export const many = (v) => Math.round(v).toLocaleString('en-US')
export const plural = (n, one, more = `${one}s`) => `${many(n)} ${n === 1 ? one : more}`
export const sizeOf = (bytes) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(bytes < 1e10 ? 1 : 0)} GB` : bytes >= 1e6 ? `${(bytes / 1e6).toFixed(bytes < 1e7 ? 1 : 0)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} KB`)
export const valueText = (column, v) => (column.kind === 'date' ? dateText(v) : num(v, 4))

const slots = (table) => table.slots ?? table.columns.reduce((m, c, i) => Math.max(m, (c.slot ?? i) + 1), 0)
const SEEN = 5000

/** Up to 5,000 values of a column that are there, evenly taken from all rows. */
export function valuesOf(table, column) {
  const at = column.slot ?? table.columns.indexOf(column), width = slots(table)
  if (at < 0 || !table.values) return new Float64Array(0)
  const rows = Math.min(table.n, Math.floor(table.values.length / width)), seen = someRows(rows, SEEN), out = new Float64Array(seen.length)
  let k = 0
  for (let i = 0; i < out.length; i++) { const v = table.values[seen[i] * width + at]; if (Number.isFinite(v)) out[k++] = v }
  return out.subarray(0, k)
}

const kept = new WeakMap() // values of a table → the bins of its columns
/** The shape of a column in `count` bars of height 0 to 1; for a category its shares, the largest first: [{ i, share }]. */
export function spreadOf(table, column, count = 18) {
  let mine = kept.get(table.values ?? table)
  if (!mine) kept.set(table.values ?? table, mine = new Map())
  const key = `${column.at}|${column.kind}|${count}|${table.n}`
  if (mine.has(key)) return mine.get(key)
  const list = valuesOf(table, column)
  let out = null
  if (list.length && column.kind === 'class') {
    const times = new Float64Array(column.classes?.length || 1)
    for (const v of list) times[v] += 1
    out = { shares: [...times].map((t, i) => ({ i, share: t / list.length })).filter((s) => s.share > 0) }
  } else if (list.length) {
    let low = Infinity, high = -Infinity
    for (const v of list) { if (v < low) low = v; if (v > high) high = v }
    const bars = new Float64Array(count), wide = (high - low) / count || 1
    for (const v of list) bars[Math.min(count - 1, Math.floor((v - low) / wide))] += 1
    const top = Math.max(...bars)
    out = { bars: Array.from(bars, (b) => b / top), low, high }
  }
  mine.set(key, out)
  return out
}

/** How many columns X gets out of these: a category becomes one column for each of its values. */
export const widthOf = (columns, encode) => columns.reduce((s, c) => s + (c.kind === 'class' && encode !== 'order' ? (c.classes?.length === 2 ? 1 : Math.min(30, c.classes?.length || 1)) : 1), 0)

/** The two columns of a data set that say most about y: the best places to look from. */
export function tellingPair({ X, y, n, d, classes }) {
  if (d < 3 || !y) return [0, Math.min(1, d - 1)]
  const seen = someRows(n, 2000), rows = seen.length, k = classes?.length ?? 0, wide = Math.min(d, 400)
  const at = (i, j) => X[seen[i] * d + j], of = (i) => y[seen[i]]
  const mean = new Float64Array(wide), dev = new Float64Array(wide)
  for (let j = 0; j < wide; j++) { for (let i = 0; i < rows; i++) mean[j] += at(i, j) / rows; for (let i = 0; i < rows; i++) dev[j] += (at(i, j) - mean[j]) ** 2 / rows; dev[j] = Math.sqrt(dev[j]) }
  let my = 0, sy = 0
  for (let i = 0; i < rows; i++) my += of(i) / rows
  for (let i = 0; i < rows; i++) sy += (of(i) - my) ** 2 / rows
  const tells = Array.from({ length: wide }, (_, j) => {
    if (!dev[j]) return 0
    if (!k) { let s = 0; for (let i = 0; i < rows; i++) s += (at(i, j) - mean[j]) * (of(i) - my) / rows; return Math.abs(s) / (dev[j] * Math.sqrt(sy) || 1) }
    const sum = new Float64Array(k), size = new Float64Array(k)
    for (let i = 0; i < rows; i++) { sum[of(i)] += at(i, j); size[of(i)] += 1 }
    let between = 0
    for (let c = 0; c < k; c++) if (size[c]) between += size[c] / rows * (sum[c] / size[c] - mean[j]) ** 2
    return Math.sqrt(between) / dev[j]
  })
  const a = tells.indexOf(Math.max(...tells))
  if (k) return apart(Array.from(tells, (t, j) => [t, j]).filter(([t]) => t > 0).sort((p, q) => q[0] - p[0]).slice(0, 6).map(([, j]) => j), { at, of, mean, dev, rows }) ?? [a, a ? 0 : 1]
  let b = a ? 0 : 1, most = -1
  for (let j = 0; j < wide; j++) {
    if (j === a || !dev[j]) continue
    let s = 0
    for (let i = 0; i < rows; i++) s += (at(i, a) - mean[a]) * (at(i, j) - mean[j]) / rows
    const worth = tells[j] * (1 - Math.abs(s / (dev[a] * dev[j] || 1)) ** 2)
    if (worth > most) { most = worth; b = j }
  }
  return [a, b]
}
// Of all pairs of these columns the one where the nearest other rows most often have the same class.
function apart(columns, { at, of, mean, dev, rows }) {
  const some = Math.min(rows, 160), skip = rows / some, pick = (i) => Math.floor(i * skip)
  let best = null, most = -1
  for (let p = 0; p < columns.length; p++) for (let q = p + 1; q < columns.length; q++) {
    const [a, b] = [columns[p], columns[q]], x = Float64Array.from({ length: some }, (_, i) => (at(pick(i), a) - mean[a]) / dev[a]), y = Float64Array.from({ length: some }, (_, i) => (at(pick(i), b) - mean[b]) / dev[b])
    let right = 0
    for (let i = 0; i < some; i++) {
      const near = [Infinity, Infinity, Infinity], who = [-1, -1, -1]
      for (let j = 0; j < some; j++) { if (i === j) continue; const e = (x[i] - x[j]) ** 2 + (y[i] - y[j]) ** 2, s = near[0] >= near[1] && near[0] >= near[2] ? 0 : near[1] >= near[2] ? 1 : 2; if (e < near[s]) { near[s] = e; who[s] = of(pick(j)) } }
      for (const w of who) right += w === of(pick(i))
    }
    if (right > most) { most = right; best = [a, b] }
  }
  return best
}

/** A number of the table as it is shown in a narrow cell; the whole of it stands in the title. */
export const short = (t) => (t.length > 9 && /^-?\d+\.\d+$/.test(t) ? String(Number(Number(t).toPrecision(6))) : t)

/** As many places behind the point as the column has, and no more than its range needs. */
const placesOf = (c, list) => {
  if (c.whole || !(c.max > c.min)) return 0
  let most = 0
  for (let i = 0; i < Math.min(list.length, 400); i++) { const t = String(list[i]), at = t.indexOf('.'); if (at >= 0 && !t.includes('e')) most = Math.max(most, t.length - at - 1) }
  return Math.min(most || 12, Math.max(0, 3 - Math.floor(Math.log10(c.max - c.min))), 12)
}
/** The columns of a recipe as fields of a form: [{ name, at, slot, kind, classes?, min, max, middle, whole, places }]. Small enough to travel with a model. */
export const fieldsOf = (table, recipe) => recipe.columns.map((r) => {
  const c = table.columns.find((x) => x.name === r.name) ?? r, out = { name: r.name, at: c.at, slot: c.slot ?? c.at, kind: r.kind }
  if (r.kind === 'class') return { ...out, classes: r.classes }
  const list = c.kind === 'class' ? Float64Array.from(c.classes, Number) : valuesOf(table, c), sorted = Float64Array.from(list).sort()
  Object.assign(out, { min: sorted[0] ?? 0, max: sorted.at(-1) ?? 0, middle: sorted[sorted.length >> 1] ?? 0, whole: list.every(Number.isInteger) })
  return { ...out, places: placesOf(out, list) }
})
