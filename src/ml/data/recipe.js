// From a table to the numbers of a model, and the same way again for new rows.
//
//   prepare(table, wish)     -> { data, recipe, notes, dropped, filled }      data: see shape.js
//   columnsOf(recipe)        -> { columns, names, d, target, classes }        the columns of X that a recipe makes
//   fillRow(recipe, read, X, at)                                              one row; read(j) gives the value of recipe.columns[j]
//   rowOf(recipe, { name: value })   -> { x, missing, unknown }               one row typed in by a person
//   wishOf(recipe)           -> the small JSON by names that the server keeps
//
// table   { n, columns: [{ name, kind, classes?, use?, slot? }], values }     values: n rows, NaN = missing, a class is its place in `classes`
// wish    { target: null | name | index | { name, as: 'class' | 'number' }, features: null | [the same], missing: 'drop' | 'mean' | 'median' | 'most',
//           encode: 'one-hot' | 'order', scale: 'none' | 'standard' | 'range' }
// recipe  { v: 1, missing, encode, scale, columns: [{ name, at, kind: 'number' | 'date' | 'class', classes?, hot?, order?, fill, mean, scale }],
//           target: null | { name, at, kind: 'number' | 'class', classes?, values? } }
// x = (value - mean) / scale. hot: the places in `classes` that get a 0/1 column of their own. fill: null means that a row with a gap is left out.
import { dateIn, isMissing, numberIn } from './cells.js'
import { LIMITS, friendly, many } from './limits.js'
import { shape } from './shape.js'

const WAYS = { missing: ['drop', 'mean', 'median', 'most'], encode: ['one-hot', 'order'], scale: ['none', 'standard', 'range'] }
const quoted = (name) => `"${String(name).slice(0, 60)}"`
const count = (n, one, more = `${one}s`) => `${many(n)} ${n === 1 ? one : more}`
const short = (v) => String(Number(v.toPrecision(6)))

// Mean and spread, one value after the other (Welford). pieces.js counts in the same order and gets the same bits.
export function makeSpread() {
  let k = 0, m = 0, s = 0, low = Infinity, high = -Infinity
  return {
    add(v) { k += 1; const d = v - m; m += d / k; s += d * (v - m); if (v < low) low = v; if (v > high) high = v },
    end: () => ({ n: k, mean: m, spread: k ? Math.sqrt(s / k) : 0, min: low, max: high }),
  }
}

const slotOf = (table, column) => column.slot ?? table.columns.indexOf(column)
const widthOf = (table) => table.slots ?? table.columns.length

function pick(table, wanted) {
  const ref = wanted !== null && typeof wanted === 'object' ? wanted.name ?? wanted.at : wanted
  const column = typeof ref === 'number' ? table.columns.find((c, i) => (c.at ?? i) === ref) : table.columns.find((c) => c.name === ref)
  if (!column) throw friendly(`The table has no column ${typeof ref === 'string' ? quoted(ref) : `number ${Number(ref) + 1}`}.`, 'COLUMN')
  if (slotOf(table, column) < 0) throw friendly(`The column ${quoted(column.name)} can't be used: it holds ${column.kind === 'constant' ? 'the same value in every row' : column.kind === 'empty' ? 'nothing' : 'free text'}.`, 'COLUMN')
  const as = wanted !== null && typeof wanted === 'object' ? wanted.as : undefined
  if (as !== undefined && as !== 'class' && as !== 'number') throw friendly('A column is used as a class or as a number.', 'WISH')
  return { column, slot: slotOf(table, column), as }
}

// The values of one column: get(row) gives a number, the place of a class, or NaN.
function reader(table, { column, slot, as }, { what = 'column' } = {}) {
  const { values } = table, width = widthOf(table)
  const at = column.at ?? table.columns.indexOf(column)
  const good = (v) => Number.isFinite(v) && Math.abs(v) <= LIMITS.largest
  if (column.kind === 'class' && as !== 'number') {
    const classes = (column.classes || []).map(String)
    return { name: column.name, at, kind: 'class', classes, get: (i) => { const v = values[i * width + slot]; return Number.isInteger(v) && v >= 0 && v < classes.length ? v : NaN } }
  }
  if (column.kind === 'class') {
    const numbers = (column.classes || []).map((c) => numberIn(String(c)))
    if (!numbers.length || numbers.some((v) => !good(v))) throw friendly(`The ${what} ${quoted(column.name)} holds words, so it can't be used as a number.`, 'KIND')
    return { name: column.name, at, kind: 'number', get: (i) => numbers[values[i * width + slot]] ?? NaN }
  }
  const number = (i) => { const v = values[i * width + slot]; return good(v) ? v : NaN }
  if (as !== 'class') return { name: column.name, at, kind: column.kind === 'date' || column.unit === 'date' ? 'date' : 'number', order: column.order, get: number }
  const seen = new Set()
  for (let i = 0; i < table.n && seen.size <= LIMITS.classes; i++) { const v = number(i); if (!Number.isNaN(v)) seen.add(v === 0 ? 0 : v) }
  if (seen.size > LIMITS.classes) throw friendly(`The column ${quoted(column.name)} has more than ${LIMITS.classes} different values. That is too many for classes: use it as a number.`, 'CLASSES')
  const list = [...seen].sort((a, b) => a - b), place = new Map(list.map((v, i) => [v, i]))
  return { name: column.name, at, kind: 'class', classes: list.map(String), values: list, get: (i) => place.get(number(i) === 0 ? 0 : number(i)) ?? NaN }
}

function cleanWish(wish) {
  const given = wish !== null && typeof wish === 'object' ? wish : {}
  const out = {}
  for (const key of Object.keys(WAYS)) {
    const v = key === 'scale' ? (given.scale === true ? 'standard' : given.scale || 'none') : given[key] ?? WAYS[key][0]
    if (!WAYS[key].includes(v)) throw friendly(`The setting "${key}" must be one of: ${WAYS[key].join(', ')}.`, 'WISH')
    out[key] = v
  }
  const fine = (v) => typeof v === 'string' || Number.isInteger(v) || (v !== null && typeof v === 'object' && !Array.isArray(v) && (typeof v.name === 'string' || Number.isInteger(v.at)))
  out.target = given.target ?? null
  if (out.target !== null && !fine(out.target)) throw friendly('The column to predict is not named in a way that can be read.', 'WISH')
  out.features = given.features ?? null
  if (out.features !== null && (!Array.isArray(out.features) || !out.features.every(fine))) throw friendly('The columns to learn from are not named in a way that can be read.', 'WISH')
  return out
}

const isRecipe = (v) => v?.v === 1 && Array.isArray(v.columns)

// What the server keeps: names and choices, no numbers. Fitted again on the same table it gives the same recipe.
export function wishOf(recipe) {
  if (!isRecipe(recipe)) return cleanWish(recipe)
  const { missing, encode, scale, target, columns } = recipe
  return {
    target: target && (target.values ? { name: target.name, as: 'class' } : target.was ? { name: target.name, as: 'number' } : target.name),
    features: columns.map((c) => (c.values ? { name: c.name, as: 'class' } : c.was ? { name: c.name, as: 'number' } : c.name)), missing, encode, scale,
  }
}

const mostOf = (counts) => { let best = null, times = 0; for (const [v, k] of counts) if (k > times || (k === times && v < best)) { best = v; times = k } return best }

function fit(table, wish) {
  const notes = [], { n } = table
  const target = wish.target === null ? null : reader(table, pick(table, wish.target), { what: 'column to predict' })
  let list
  if (wish.features) {
    const seen = new Set()
    list = wish.features.map((f) => pick(table, f)).filter((p) => !seen.has(p.column) && seen.add(p.column))
  } else list = table.columns.filter((c) => c.use !== false && slotOf(table, c) >= 0).map((column) => ({ column, slot: slotOf(table, column) }))
  const before = list.length
  list = list.filter((p) => (p.column.at ?? table.columns.indexOf(p.column)) !== target?.at)
  if (wish.features && list.length < before) notes.push(`${quoted(target.name)} is the answer, so the model does not get to see it as a column to learn from.`)
  const readers = list.map((p) => reader(table, p)).filter((r) => {
    for (let i = 0; i < n; i++) if (!Number.isNaN(r.get(i))) return true
    notes.push(`${quoted(r.name)} has no value that can be read, so it is left out.`)
    return false
  })
  if (!readers.length) throw friendly('There is no column left to learn from. Choose at least one column with numbers or classes.', 'NO_COLUMNS')

  // which rows stay
  const keep = new Uint8Array(n)
  let kept = 0, noAnswer = 0, gaps = 0
  for (let i = 0; i < n; i++) {
    if (target && Number.isNaN(target.get(i))) { noAnswer++; continue }
    if (wish.missing === 'drop' && readers.some((r) => Number.isNaN(r.get(i)))) { gaps++; continue }
    keep[i] = 1; kept++
  }
  if (!kept) {
    throw friendly(noAnswer === n ? `No row has a value in ${quoted(target.name)}, the column to predict.`
      : 'Every row has a gap in at least one column. Fill the gaps, or leave out the columns with many of them.', 'NO_ROWS')
  }
  if (target) {
    const seen = new Set()
    for (let i = 0; i < n && seen.size < 2; i++) if (keep[i]) seen.add(target.get(i))
    if (seen.size < 2) throw friendly(`Every row has the same answer in ${quoted(target.name)}, so there is nothing to learn. Choose another column to predict.`, 'ONE_ANSWER')
  }

  const columns = readers.map((r) => {
    const out = { name: r.name, at: r.at, kind: r.kind }
    if (r.kind === 'date') out.order = r.order || 'dmy'                // which comes first in 3/4/2021
    if (r.kind === 'class') {
      out.classes = r.classes
      if (r.values) out.values = r.values
      const times = new Map()
      for (let i = 0; i < n; i++) if (keep[i]) { const v = r.get(i); if (!Number.isNaN(v)) times.set(v, (times.get(v) || 0) + 1) }
      out.fill = wish.missing === 'drop' ? null : mostOf(times)
      if (wish.encode === 'one-hot') {
        const often = [...times].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([v]) => v)
        out.hot = often.slice(0, LIMITS.hot).sort((a, b) => a - b)
        if (out.hot.length === 2 && often.length === 2) out.hot = [out.hot[1]]                  // yes or no: one column says it all
        if (often.length > LIMITS.hot) notes.push(`${quoted(r.name)} has ${often.length} classes. The ${LIMITS.hot} most frequent ones get a column each, all others count as "something else".`)
        out.mean = 0; out.scale = 1
        return out
      }
    }
    const spread = makeSpread()
    for (let i = 0; i < n; i++) if (keep[i]) { const v = r.get(i); if (!Number.isNaN(v)) spread.add(v) }
    const s = spread.end()
    if (r.kind !== 'class') out.fill = wish.missing === 'drop' ? null : s.n ? (wish.missing === 'mean' ? s.mean : middle(r, keep, n, wish.missing)) : 0
    out.mean = wish.scale === 'standard' ? s.mean : wish.scale === 'range' && s.n ? s.min : 0
    out.scale = (wish.scale === 'standard' ? s.spread : wish.scale === 'range' && s.n ? s.max - s.min : 1) || 1
    return out
  })
  // `was` and `values` tell a column that is not used as what it is in the table
  const recipe = { v: 1, missing: wish.missing, encode: wish.encode, scale: wish.scale, columns, target: target && { name: target.name, at: target.at, kind: target.kind === 'class' ? 'class' : 'number' } }
  if (target?.classes) recipe.target.classes = target.classes
  if (target?.values) recipe.target.values = target.values
  const asNumber = (at) => { const c = table.columns.find((x, i) => (x.at ?? i) === at); return c?.kind === 'class' }
  for (const c of columns) if (c.kind !== 'class' && asNumber(c.at)) c.was = 'class'
  if (recipe.target?.kind === 'number' && asNumber(recipe.target.at)) recipe.target.was = 'class'
  return { recipe, notes, noAnswer, gaps }
}

function middle(r, keep, n, way) {
  if (way === 'most') {
    const times = new Map()
    for (let i = 0; i < n; i++) if (keep[i]) { const v = r.get(i); if (!Number.isNaN(v)) times.set(v, (times.get(v) || 0) + 1) }
    return mostOf(times)
  }
  const all = new Float64Array(n)
  let k = 0
  for (let i = 0; i < n; i++) if (keep[i]) { const v = r.get(i); if (!Number.isNaN(v)) all[k++] = v }
  const sorted = all.subarray(0, k).sort()
  return k % 2 ? sorted[(k - 1) / 2] : (sorted[k / 2 - 1] + sorted[k / 2]) / 2
}

export function columnsOf(recipe) {
  const columns = []
  for (const c of recipe.columns) {
    if (c.hot) for (const k of c.hot) columns.push({ name: `${c.name} = ${c.classes[k]}`, kind: 'number', of: c.name })
    else if (c.kind === 'class' && recipe.scale === 'none') columns.push({ name: c.name, kind: 'class', classes: c.classes })
    else columns.push(c.kind === 'date' ? { name: c.name, kind: 'number', unit: 'date' } : { name: c.name, kind: 'number' })
  }
  const t = recipe.target
  const target = t && (t.kind === 'class' ? { name: t.name, kind: 'class', classes: t.classes } : { name: t.name, kind: 'number' })
  return { columns, names: columns.map((c) => c.name), d: columns.length, target, classes: target?.classes || null }
}

// Writes one row into X from place `at` on. False when a value is missing that the recipe does not fill; the row is to be left out then.
// A class the recipe has never seen: read(j) gives -1. It gets zeros in one-hot, and counts as missing in `order`.
export function fillRow(recipe, read, X, at) {
  const { columns } = recipe
  for (let j = 0; j < columns.length; j++) {
    const c = columns[j]
    let v = read(j)
    if (Number.isNaN(v) || (v < 0 && c.kind === 'class' && !c.hot)) { if (c.fill === null) return false; v = c.fill }
    if (c.hot) for (let k = 0; k < c.hot.length; k++) X[at++] = v === c.hot[k] ? 1 : 0
    else X[at++] = (v - c.mean) / c.scale
  }
  return true
}

// The values of a table in the terms of a recipe that may come from another table: by name, classes by their names too.
function match(table, c) {
  const column = table.columns.find((x) => x.name === c.name)
  if (!column || slotOf(table, column) < 0) throw friendly(`The recipe needs the column ${quoted(c.name)}, and this table has none that can be used.`, 'COLUMN')
  const r = reader(table, { column, slot: slotOf(table, column), as: c.kind === 'class' ? 'class' : 'number' })
  if (c.kind !== 'class') return r.get
  const place = new Map(c.classes.map((v, i) => [v, i])), to = r.classes.map((v) => place.get(v) ?? -1)
  return (i) => { const v = r.get(i); return Number.isNaN(v) ? NaN : to[v] }
}

export function prepare(table, wish = {}, { id = 'own', title = table.name || 'Own data' } = {}) {
  if (!table || !(table.n > 0) || !table.columns?.length) throw friendly('This table has no rows.', 'EMPTY')
  const given = isRecipe(wish)
  const { recipe, notes } = given ? { recipe: wish, notes: [] } : fit(table, cleanWish(wish))
  const out = columnsOf(recipe), { d } = out, { n } = table
  if (d > LIMITS.columns) throw friendly(`This would make ${many(d)} columns, the most is ${many(LIMITS.columns)}. Leave out columns with many classes, or number the classes instead of giving each a column.`, 'COLUMNS')
  if (n * d > LIMITS.places.browser.cells * 2) throw friendly(`${many(n)} rows of ${many(d)} columns are too many at once. Choose fewer columns.`, 'CELLS')
  const reads = recipe.columns.map((c) => match(table, c)), answer = recipe.target ? match(table, recipe.target) : null
  const X = new Float64Array(n * d), y = answer ? new Float64Array(n) : null
  const filled = new Float64Array(recipe.columns.length)
  let m = 0, noAnswer = 0, gaps = 0, row = 0
  const read = (j) => reads[j](row)
  for (; row < n; row++) {
    if (answer) { const v = answer(row); if (Number.isNaN(v) || (v < 0 && recipe.target.kind === 'class')) { noAnswer++; continue } y[m] = v }
    if (!fillRow(recipe, read, X, m * d)) { gaps++; continue }
    if (recipe.missing !== 'drop') for (let j = 0; j < reads.length; j++) if (Number.isNaN(read(j))) filled[j]++
    m++
  }
  if (!m) throw friendly('No row is left. Fill the gaps, or choose other columns.', 'NO_ROWS')
  if (noAnswer) notes.push(`${count(noAnswer, 'row')} without a value in ${quoted(recipe.target.name)} ${noAnswer === 1 ? 'is' : 'are'} left out: there is nothing to learn from ${noAnswer === 1 ? 'it' : 'them'}.`)
  if (gaps) notes.push(`${count(gaps, 'row')} with a gap ${gaps === 1 ? 'is' : 'are'} left out.`)
  recipe.columns.forEach((c, j) => {
    if (!filled[j]) return
    const word = { mean: 'the mean', median: 'the median', most: 'the most frequent value' }[c.kind === 'class' ? 'most' : recipe.missing]
    notes.push(`${count(filled[j], 'gap')} in ${quoted(c.name)} ${filled[j] === 1 ? 'is' : 'are'} filled with ${c.kind === 'class' ? quoted(c.classes[c.fill]) : short(c.fill)}, ${word}.`)
  })
  const data = shape({ id, title, columns: out.columns, target: out.target, X: m < n ? X.slice(0, m * d) : X, y: y && m < n ? y.slice(0, m) : y, n: m })
  return { data, recipe, notes, dropped: n - m, filled: filled.reduce((a, b) => a + b, 0) }
}

// One row typed in by a person: texts or numbers by the name of the column, in an object or a Map.
export function rowOf(recipe, given, { decimal = '.' } = {}) {
  const has = given instanceof Map ? (k) => given.get(k) : (k) => (Object.hasOwn(given ?? {}, k) ? given[k] : undefined)
  const missing = [], unknown = []
  const values = recipe.columns.map((c) => {
    const raw = has(c.name), text = raw === undefined || raw === null ? '' : String(raw).trim()
    if (isMissing(text) && !(c.kind === 'class' && c.classes.includes(text))) { missing.push(c.name); return NaN }
    if (c.kind === 'class') {
      const at = c.classes.indexOf(text)
      if (at < 0) unknown.push(c.name)
      return at
    }
    const v = c.kind === 'date' && Number.isNaN(numberIn(text)) ? dateIn(text, c.order) : numberIn(text, typeof raw === 'number' ? '.' : decimal)
    if (!Number.isFinite(v) || Math.abs(v) > LIMITS.largest) { unknown.push(c.name); return NaN }
    return v
  })
  const x = new Float64Array(columnsOf(recipe).d)
  return { x: fillRow(recipe, (j) => values[j], x, 0) ? x : null, missing, unknown }
}
