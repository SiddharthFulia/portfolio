// A table and some new columns as a CSV file, written in parts so that a million rows don't become one string. Names and words
// with a comma, a quote or a line end are quoted. A cell that a sheet would take for a formula gets a ' in front.
import { cells } from '../../data/import.js'

const FORMULA = /^[=+\-@\t\r]/
export function cellText(v) {
  let t = v === null || v === undefined ? '' : String(v)
  if (FORMULA.test(t) && !(t.trim() !== '' && Number.isFinite(Number(t)))) t = `'${t}`
  return /[",\n\r]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t
}
export function csvOf(table, more = []) {
  const parts = ['\ufeff', [...table.columns.map((c) => c.name), ...more.map((c) => c.name)].map(cellText).join(','), '\r\n']
  for (let from = 0; from < table.n; from += 5000) {
    const rows = cells(table, from, Math.min(table.n, from + 5000))
    parts.push(rows.map((r, i) => [...r, ...more.map((c) => c.get(from + i))].map(cellText).join(',')).join('\r\n'), '\r\n')
  }
  return new Blob(parts, { type: 'text/csv;charset=utf-8' })
}
