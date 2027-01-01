// What one cell of a table means, and what its column is. Texts in, numbers out; no DOM, no files.
import { LIMITS, friendly } from './limits.js'

const DAY = 86400000
export const MISSING = new Set(['', '-', '--', '?', '.', 'na', 'n/a', '#n/a', '<na>', 'nan', '-nan', 'null', 'nil', 'none', 'missing', 'undefined', '#value!', '#div/0!', '#ref!', '#name?', '#null!', '#num!'])
export const isMissing = (text) => text.length < 10 && MISSING.has(text.toLowerCase())

const PLAIN = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d{1,5})?$/
// 1,234,567 and, as in India, 12,34,567
const GROUPED = { '.': /^[+-]?(?:\d{1,3}([,'\u2019 \u00a0\u202f])\d{3}(?:\1\d{3})*|\d{1,2}(?:,\d{2})+,\d{3})(?:\.\d+)?$/, ',': /^[+-]?\d{1,3}(?:([.'\u2019 \u00a0\u202f])\d{3})(?:\1\d{3})*(?:,\d+)?$/ }
// What stands before or behind an amount. The runs of spaces have an end: with \s* a cell full of spaces would take minutes.
const BEFORE = /^([+-]?)\s{0,3}(?:[$\u20ac\u00a3\u20b9\u00a5]|US\$|R[sS]\.|(?:USD|EUR|GBP|INR|CHF|R[sS])(?=\s))\s{0,3}/
const BEHIND = /\s{0,3}(?:[%$\u20ac\u00a3\u20b9\u00a5]|\s(?:USD|EUR|GBP|INR|CHF)|\/-)$/
const LONG = 60                     // letters; what is longer and not a plain number is no number
export const CODE = /^[+-]?0\d+$/   // 00123: a postcode or a number of something, not an amount
const bareOf = (text) => text.replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').replace('\u2212', '-').replace(BEFORE, '$1').replace(BEHIND, '')
// The sign of money or % of a cell that is a number, '' when it has none: 'USD 5' and '$5' are both '$'.
const SAME = { USD: '$', EUR: '\u20ac', GBP: '\u00a3', INR: '\u20b9', RS: '\u20b9', '/-': '\u20b9' }
export function unitOf(text) {
  const a = text.charCodeAt(0), z = text.charCodeAt(text.length - 1)
  if (z >= 48 && z <= 57 && (a === 46 || (a >= 48 && a <= 57)) || text.length > LONG) return ''
  const found = /%|[$\u20ac\u00a3\u20b9\u00a5]|USD|EUR|GBP|INR|CHF|R[sS]|\/-/.exec(text)?.[0].toUpperCase() ?? ''
  return SAME[found] ?? found
}

// A number as people write it, or NaN. decimal: '.' or ','. '1,234.5' -> 1234.5, '12 %' -> 12, '$ 5' -> 5, '007' -> NaN.
// Infinity stands for a number that is too large to be one (1e999).
export function numberIn(text, decimal = '.') {
  if (text.length > 400) return NaN                                // bytes.js gives up at the same length
  const first = text.charCodeAt(0)
  // 48 to 57 digits, 43 + 45 - 46 . and the signs of money, 67 C 69 E 71 G 73 I 82 R 85 U begin CHF EUR GBP INR Rs USD
  if (!((first >= 48 && first <= 57) || first === 45 || first === 43 || first === 46 || first === 44 || first === 36 || first > 127
    || ((first === 67 || first === 69 || first === 71 || first === 73 || first === 82 || first === 85) && text.length <= LONG && BEFORE.test(text)))) return NaN
  let t = text
  if (decimal === ',' ? !t.includes('.') : true) {
    const plain = decimal === ',' ? t.replace(',', '.') : t
    if (PLAIN.test(plain)) return CODE.test(plain) ? NaN : Number(plain)
  }
  if (t.length > LONG) return NaN
  t = bareOf(t)
  const plain = decimal === ',' ? (t.includes('.') ? '' : t.replace(',', '.')) : t
  if (PLAIN.test(plain)) return CODE.test(plain) ? NaN : Number(plain)
  if (!GROUPED[decimal].test(t)) return NaN
  const bare = t.replace(decimal === ',' ? /[.'\u2019 \u00a0\u202f]/g : /[,'\u2019 \u00a0\u202f]/g, '')
  return Number(decimal === ',' ? bare.replace(',', '.') : bare)
}

const YEAR_FIRST = /^(\d{4})([-/.])(\d{1,2})(?:\2(\d{1,2}))?(?:[T ](\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?\s*(Z|[+-]\d{2}:?\d{2})?)?$/
const YEAR_LAST = /^(\d{1,2})([-/.])(\d{1,2})\2(\d{4})(?:[T ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s?([ap])\.?m\.?)?)?$/i
const YEAR_SHORT = /^(?=\d{1,2}\/|\d\d\.\d\d\.)(\d{1,2})([/.])(\d{1,2})\2(\d{2})(?:[T ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s?([ap])\.?m\.?)?)?$/i      // 25/12/26 and 25.12.26, but 1.2.10 is the number of a version
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], WHOLE = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const DAY_NAMED = /^(\d{1,2})[- .]{1,2}([a-z]{3,9})[- .,]{1,2}(\d{4}|\d{2})$/i, NAMED_DAY = /^([a-z]{3,9})\.? (\d{1,2}),? (\d{4})$/i                     // 25-Dec-2026, December 25, 2026
const monthOf = (word) => { const w = word.toLowerCase(), at = MONTHS.indexOf(w.slice(0, 3)); return at >= 0 && (w.length === 3 || w === WHOLE[at] || w === 'sept') ? at + 1 : NaN }
const yearOf = (text) => (text.length === 2 ? +text + (+text < 50 ? 2000 : 1900) : +text)
export const isShortYear = (text) => YEAR_SHORT.test(text) || DAY_NAMED.exec(text)?.[3].length === 2
// Days since 1 January 1970 (UTC) with a fraction for the time, or NaN. order: 'dmy' or 'mdy' for 3/4/2021.
export function dateIn(text, order = 'dmy') {
  if (text.length < 6 || text.length > 35) return NaN
  let y, m, d, h = 0, min = 0, s = 0, zone = 0
  let p = YEAR_FIRST.exec(text)
  if (p) {
    if (p[4] === undefined && p[2] === '.') return NaN            // 2020.01 is a number
    y = +p[1]; m = +p[3]; d = +(p[4] ?? 1); h = +(p[5] ?? 0); min = +(p[6] ?? 0); s = +(p[7] ?? 0)
    if (p[8] && p[8] !== 'Z') { const z = p[8].replace(':', ''); zone = (z[0] === '-' ? -1 : 1) * (+z.slice(1, 3) * 60 + +z.slice(3, 5)) }
  } else {
    p = YEAR_LAST.exec(text) ?? YEAR_SHORT.exec(text)
    if (p) {
      y = yearOf(p[4]); h = +(p[5] ?? 0); min = +(p[6] ?? 0); s = +(p[7] ?? 0)
      if (p[8]) { if (h < 1 || h > 12) return NaN; h = (h % 12) + (p[8].toLowerCase() === 'p' ? 12 : 0) }
      if (order === 'mdy') { m = +p[1]; d = +p[3] } else { d = +p[1]; m = +p[3] }
    } else if ((p = DAY_NAMED.exec(text))) { d = +p[1]; m = monthOf(p[2]); y = yearOf(p[3]) } else if ((p = NAMED_DAY.exec(text))) { m = monthOf(p[1]); d = +p[2]; y = +p[3] } else return NaN
  }
  if (!(m >= 1 && m <= 12) || d < 1 || h > 24 || min > 59 || s > 60) return NaN
  const at = Date.UTC(y, m - 1, d, h, min, s)
  if (new Date(Date.UTC(y, m - 1, d)).getUTCDate() !== d) return NaN      // 31 February
  return (at - zone * 60000) / DAY
}
// For 3/4/2021: which of the two numbers can't be a month. 1: the first, 2: the second, 0: no help.
export function dayPlace(text) {
  const p = YEAR_LAST.exec(text) ?? YEAR_SHORT.exec(text)
  return p ? (+p[1] > 12 ? 1 : +p[3] > 12 ? 2 : 0) : 0
}
export function dateText(days) {
  const t = new Date(Math.round(days * DAY))
  if (Number.isNaN(t.getTime())) return ''
  const iso = t.toISOString()
  return iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : iso.slice(0, 16).replace('T', ' ')
}

const ROW_NAME = /^(?:|id|ids|index|idx|nr|no|no\.|number|row|rows?[ _-]?(?:id|nr|no|number|names?)|unnamed.*|.*[ _-]id|.*Id|uuid|guid|#)$/
const POSTCODE = /^(?:zip|plz|(?:zip|post|postal|pin)[ _-]?codes?)$/i         // numbers that nobody adds up
// What a column is, from counts alone, so that it also works for files that never fit into memory.
//   n rows, missing, numbers, whole, dates: how many cells are that. distinct: different values, null when over LIMITS.classes
//   name: as it stands in the file, '' when it has none.
//   rising: each value is the one before + 1. spaces: how many cells have a space inside. alike: no value came twice
//   coded: all are whole numbers of the same length and some begin with 0, as postcodes do
export function kindOf({ name = '', n, missing = 0, numbers = 0, whole = 0, dates = 0, distinct = null, rising = false, spaces = 0, alike = false, coded = false }) {
  const known = n - missing
  if (known <= 0) return 'empty'
  if (distinct === 1) return 'constant'
  if (!coded && numbers >= known * 0.95 && !(whole === numbers && POSTCODE.test(name.trim()))) return whole === numbers && known > 2 && ROW_NAME.test(name) && (rising || (distinct === null ? alike : distinct === known)) ? 'id' : 'number'
  if (dates >= known * 0.95) return 'date'
  if (distinct !== null && distinct < known && (distinct <= 20 || distinct <= known / 2)) return 'class'
  if (distinct !== null && distinct <= 20 && known <= 20 && !ROW_NAME.test(name) && !spaces) return distinct === known && known > 2 ? 'id' : 'class'
  return (alike || distinct === known) && spaces < known / 10 ? 'id' : 'text'
}

// Names of classes in a fixed order: as numbers when all are numbers, else by their letters' codes.
export function sortClasses(names) {
  const list = [...names], as = new Map(list.map((v) => [v, numberIn(v)]))
  return list.every((v) => Number.isFinite(as.get(v))) ? list.sort((a, b) => as.get(a) - as.get(b) || (a < b ? -1 : 1)) : list.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
}

// Names of `width` columns: none or empty becomes "column 3", one that comes twice "x (2)". What a file says is cleaned of control characters.
export function namesOf(names, width) {
  const used = new Set(), out = []
  for (let j = 0; j < width; j++) {
    const base = String(names?.[j] ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff\s]+/g, ' ').trim().slice(0, LIMITS.nameChars - 8) || `column ${j + 1}`
    let name = base
    for (let k = 2; used.has(name); k++) name = `${base} (${k})`
    used.add(name); out.push(name)
  }
  return out
}

// Takes a text apart into rows of cells, piece by piece. row(cells, count) gets the same array each time: copy what you keep.
// separator ' ' means any run of spaces and tabs. A cell in quotes may hold separators, line ends and "" for one quote.
export function makeCutter(separator, row, { most = LIMITS.columns * 2, quote = true } = {}) {
  const sep = separator.charCodeAt(0), loose = separator === ' ', cells = []
  let rest = '', lines = 0
  const cut = (text, last) => {
    const end = text.length
    let at = 0, start = 0, count = 0
    const put = (v) => { if (count < most) cells[count] = v; count++ }
    while (at < end) {
      if (loose) while (at < end && (text.charCodeAt(at) === 32 || text.charCodeAt(at) === 9)) at++
      let c = at < end ? text.charCodeAt(at) : 10
      if (quote && c === 34) {
        let value = '', from = at + 1, closed = false
        for (;;) {
          const q = text.indexOf('"', from)
          if (q < 0) break
          if (q + 1 >= end && !last) { from = q; break }                    // the next piece tells whether the quote is doubled
          if (text.charCodeAt(q + 1) === 34) { value += text.slice(from, q + 1); from = q + 2; continue }
          value += text.slice(from, q); at = q + 1; closed = true; break
        }
        if (!closed) {
          if (!last && end - start < LIMITS.cellChars * 4) return start
          throw friendly(`The quote that opens in row ${lines + 1} is never closed. Add the missing " there, or remove the one that is too much.`, 'QUOTE')
        }
        const more = at, tall = value.includes('\n') || value.includes('\r')
        while (at < end && (c = text.charCodeAt(at)) !== sep && c !== 10 && c !== 13 && !(loose && c === 9)) at++
        // "Ann,1 … "Cid",3: a quote that was never closed ends at the next one that opens. Without a word the rows between them would be gone.
        if (tall && more < at && text.slice(more, at).trim() !== '') throw friendly(`The quote that opens in row ${lines + 1} ends in the middle of a cell further down. Add the missing " there, or remove the one that is too much.`, 'QUOTE')
        put((more < at ? value + text.slice(more, at) : value).trim())
      } else {
        const from = at
        while (at < end && (c = text.charCodeAt(at)) !== sep && c !== 10 && c !== 13 && !(loose && c === 9)) at++
        if (!(loose && from === at)) put(text.slice(from, at).trim())
      }
      if (at >= end) { if (!last) return start; break }
      c = text.charCodeAt(at)
      if (c === 13) { if (at + 1 >= end && !last) return start; if (text.charCodeAt(at + 1) === 10) at++ }
      at++
      if (c === 10 || c === 13) { lines++; if (row(cells, count, lines) === false) return -1; count = 0; start = at } else if (at >= end && last) { put(''); break }
    }
    if (!last) return start                                     // what is left of an unfinished row waits for the next piece
    if (start < end) { lines++; row(cells, count, lines) }
    return end
  }
  return {
    push(piece) {
      const text = rest + piece, done = cut(text, false)
      if (done < 0) return false
      rest = text.slice(done)
      if (rest.length > 16000000) throw friendly(`Row ${lines + 1} is longer than 16 million letters. This is not a table with one row in each line.`, 'ROW')
      return true
    },
    end() { const text = rest; rest = ''; if (text) cut(text, true); return lines },
  }
}

const rowsOf = (text, separator, whole, most = 400) => {
  const rows = [], cutter = makeCutter(separator, (cells, count) => { if (count > 1 || (count === 1 && cells[0] !== '')) rows.push(cells.slice(0, count)); return rows.length < most })
  try { if (cutter.push(text) && (whole || !rows.length)) cutter.end() } catch (e) { if (e.reason !== 'QUOTE') throw e }
  return rows
}
const common = (rows) => {
  const seen = new Map()
  for (const r of rows) seen.set(r.length, (seen.get(r.length) || 0) + 1)
  return [...seen].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0] || [0, 0]
}

// How a table is written, from its first part: the separator, the decimal sign, the lines before it, and whether its first row holds names.
// whole: the text is all there is, so its last line counts too. asked: what the visitor has set by hand.
export function sniff(text, { whole = true, asked = {} } = {}) {
  let body = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
  const hint = /^sep=(.)\r?\n/i.exec(body)
  let skip = 0
  if (hint) { body = body.slice(hint[0].length); skip = 1 }
  let best = null
  for (const separator of asked.separator ? [asked.separator] : hint ? [hint[1]] : [',', ';', '\t', '|', ' ']) {
    const rows = rowsOf(body, separator, whole)
    const [width, times] = common(rows)
    const score = width < 2 ? 0 : (times / rows.length) ** 2 * (separator === ' ' ? 0.6 : 1) * (1 + Math.min(width, 20) / 40)
    if (!best || score > best.score) best = { separator, rows, width, score }
  }
  let { separator, rows, width } = best
  if (width < 2 && !asked.separator) { separator = ','; rows = rowsOf(body, ',', whole); width = common(rows)[0] }
  // a table of letters and lines: | a | b |
  const framed = separator === '|' && width > 2 && rows.length > 0 && rows.every((r) => r[0] === '' && r[r.length - 1] === '')
  // a title or remarks above the table
  let above = 0
  // a table program fills the rows of a title up with empty cells: Sales,, then ,, then month,sales,rain
  const first = rows.slice(0, 31).findIndex((r) => r.filter((c) => c !== '').length > 1), isWord = (c) => Number.isNaN(numberIn(c)) && Number.isNaN(numberIn(c, ',')) && Number.isNaN(dateIn(c))
  if (first > 0 && width > 2 && rows[first].length === width && rows.slice(0, first).every((r) => r[0] !== '' || r.every((c) => c === '')) && rows[first].every(isWord) && rows.slice(first + 1, first + 20).some((r) => !r.every(isWord))) above = first
  else while (above < Math.min(rows.length - 1, 30) && ((rows[above].length < width && rows[above].filter((c) => c !== '').length <= 1 && width > 1) || (rows[above][0].startsWith('#') && rows[above].length !== width))) above++
  const table = rows.slice(above).map((r) => (framed ? r.slice(1, -1) : r))
  const guess = guessDecimal(table, separator), decimal = asked.decimal || guess.sign
  const header = asked.header ?? guessHeader(table, decimal)
  return { separator, quote: '"', decimal, skip: skip + above, framed, header, width: framed ? width - 2 : width, names: header && table.length ? table[0].map((c) => c) : [], doubt: asked.decimal ? null : guess.doubt }
}

// doubt: a cell such as 1.234 that can be read in two ways, when no other cell of the table tells which one is meant
function guessDecimal(rows, separator) {
  let comma = 0, point = 0, unsure = 0, doubt = null
  for (const r of rows) for (const cell of r) {
    if (cell === '' || cell.length > LONG) continue
    const last = cell.charCodeAt(cell.length - 1), c = last >= 48 && last <= 57 && cell.charCodeAt(0) < 58 ? cell : bareOf(cell)
    if (/^[+-]?\d{1,3}(?:[.'\u2019 \u00a0\u202f]\d{3})+,\d+$/.test(c) || /^[+-]?(?:\d+,\d{1,2}|\d+,\d{4,}|0,\d+|\d{4,},\d+)$/.test(c)) comma++
    else if (/^[+-]?(?:\d{1,3}(?:[,'\u2019 \u00a0\u202f]\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})\.\d+$/.test(c) || /^[+-]?(?:\d+\.\d{1,2}|\d+\.\d{4,}|0\.\d+|\d{4,}\.\d+)$/.test(c)) point++
    else if (/^[+-]?(?:\d{1,3}(?:,\d{3}){2,}|\d{1,2}(?:,\d{2})+,\d{3})$/.test(c)) point++; else if (/^[+-]?\d{1,3}(?:\.\d{3}){2,}$/.test(c)) comma++      // a mark that comes twice is no decimal sign
    else if (/^[+-]?\d{1,3},\d{3}$/.test(c)) { unsure++; doubt ??= c } else if (/^[+-]?\d{1,3}\.\d{3}$/.test(c)) doubt ??= c
  }
  return { sign: comma > point || (separator === ';' && unsure && !point) ? ',' : '.', doubt: comma || point || separator === ',' ? null : doubt }
}

function guessHeader(rows, decimal) {
  if (rows.length < 2) return rows.length === 1 && rows[0].every((c) => c !== '' && !isMissing(c) && Number.isNaN(numberIn(c, decimal)))
  const like = (c) => (Number.isFinite(numberIn(c, decimal)) ? 'n' : !Number.isNaN(dateIn(c)) ? 'd' : isMissing(c) ? 'm' : 't')
  const first = rows[0], below = rows.slice(1, 200)
  const kinds = first.map(like)
  const years = first.every((c, j) => kinds[j] !== 'n' || /^(?:1[5-9]|20|21)\d\d$/.test(c))
  if (kinds.includes('d')) {                          // months as names of columns, with numbers under them: shop, 2026-01, 2026-02
    const dated = first.map((c, j) => j).filter((j) => kinds[j] === 'd'), under = dated.flatMap((j) => below.map((r) => r[j] ?? '').filter((c) => !isMissing(c)).map(like))
    return kinds.includes('t') && under.includes('n') && !under.includes('d')
  }
  if (kinds.includes('n') && !(years && (kinds.includes('t') || kinds.includes('m')) && below.some((r) => first.some((c, j) => kinds[j] === 'n' && !/^(?:1[5-9]|20|21)\d\d$/.test(r[j] ?? ''))))) return false
  for (let j = 0; j < first.length; j++) {
    const seen = below.map((r) => r[j] ?? '').filter((c) => !isMissing(c)).map(like)
    if (kinds[j] === 't' && seen.length && seen.filter((k) => k !== 't').length > seen.length * 0.7) return true
  }
  const words = first.filter((c) => c !== '')
  return new Set(words).size === words.length && words.length > 0 && !first.some((c, j) => c !== '' && below.some((r) => r[j] === c))
}
