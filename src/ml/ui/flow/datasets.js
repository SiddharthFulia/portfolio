// Own tables that are saved, and opened again on another day or another device.
//
//   saveDataset({ name, table, recipe }) → Dataset      only numbers and classes travel, and only the columns that are used
//   openDataset(id) → { id, name, table, recipe }       the table as readTable() of src/ml/data/import.js gives it
import { getDataset, getRows, newDataset } from '../../../api/ml.js'
import { pack, unpack } from '../run/pack.js'

const MB = 1048576, MOST = 7.5 * MB
const not = (code, message, data) => Object.assign(new Error(message), { code, data })

export async function saveDataset({ name, table, recipe = null }) {
  const { forServer } = await import('../../data/import.js')
  const { n, columns, values } = forServer(table, recipe), cells = values.length
  if (!cells) throw not('UNFIT', 'This table has no column of numbers or classes.')
  if (cells * 4 > MOST) throw not('TOO_LARGE', 'This table is too large to be saved.', { rows: Math.floor(MOST / 4 / columns.length) })
  const title = String(name || table.name || 'My table').trim().slice(0, 80)
  return newDataset(pack({ n, d: columns.length, type: cells * 8 <= MOST ? 'f64' : 'f32', name: title, source: 'file', columns, recipe: recipe ?? undefined }, values))
}

export async function openDataset(id) {
  const [set, bytes, { tableOf }] = await Promise.all([getDataset(id), getRows(id), import('../../data/import.js')])
  const { head, X } = unpack(bytes)
  return { id, name: set.name, recipe: set.recipe ?? null, table: tableFrom(tableOf, set.name, head, Float64Array.from(X)) }
}

/** tableOf() is made for whole sets. Here a cell may be empty, so the gaps are counted and left out of the numbers. */
function tableFrom(tableOf, name, { n, columns }, X) {
  const d = columns.length, table = tableOf({ title: name, columns, target: null, X, n, d })
  table.columns.forEach((c, j) => {
    let missing = 0, min = Infinity, max = -Infinity, mean = 0, k = 0
    for (let i = j; i < n * d; i += d) { const v = X[i]; if (Number.isNaN(v)) { missing += 1; continue } k += 1; mean += (v - mean) / k; if (v < min) min = v; if (v > max) max = v }
    c.missing = missing
    if (c.kind !== 'class') Object.assign(c, k ? { min, max, mean } : { min: NaN, max: NaN, mean: NaN })
  })
  return table
}
