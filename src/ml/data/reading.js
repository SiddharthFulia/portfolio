// Reads a table out of a file or a text: CSV, TSV, other separators, JSON. Runs in the worker of import.js and in Node, without DOM.
// The file goes through twice, a megabyte at a time: first only counting (what is in each column), then the numbers are written down.
//
// table { name, n, d, whole, bytes, read, format, separator, decimal, encoding, header, notes, columns, values, slots, texts }
//   columns  every column of the file: { name, at, kind, use, missing, count, classes?, order?, min, max, mean, example, note?, slot }
//   values   n × slots, NaN = missing; `slot` is the place of a column in there, -1 when it is not held as numbers
import { dateIn, dateText, dayPlace, isMissing, kindOf, makeCutter, namesOf, numberIn, sniff, sortClasses } from './cells.js'
import { LIMITS, friendly, many } from './limits.js'
import { makeSpread } from './recipe.js'

const HEAD = 262144, PIECE = 1048576, KEPT = 2000, SMALL = 5 * 1024 * 1024
export const KINDS = ['number', 'class', 'date', 'text', 'id', 'constant', 'empty']
const count = (n, one, more = `${one}s`) => `${many(n)} ${n === 1 ? one : more}`
const quoted = (name) => `"${String(name).slice(0, 60)}"`

// What files that are not tables begin with, and what to do about them.
const SIGNS = [
  [[0xd0, 0xcf, 0x11, 0xe0], 'This is an older Excel file. Open it, choose "Save as" and the type "CSV UTF-8", then import that file.'],
  [[0x25, 0x50, 0x44, 0x46], 'This is a PDF. Copy the table out of it and paste it here, or save it as CSV.'],
  [[0x1f, 0x8b], 'This file is packed (gzip). Unpack it first, then import the file that comes out.'],
  [[0x42, 0x5a, 0x68], 'This file is packed (bzip2). Unpack it first, then import the file that comes out.'],
  [[0xfd, 0x37, 0x7a], 'This file is packed (xz). Unpack it first, then import the file that comes out.'],
  [[0x37, 0x7a, 0xbc, 0xaf], 'This file is packed (7z). Unpack it first, then import the file that comes out.'],
  [[0x52, 0x61, 0x72, 0x21], 'This file is packed (rar). Unpack it first, then import the file that comes out.'],
  [[0x50, 0x41, 0x52, 0x31], 'This is a Parquet file. Save the table as CSV first, for example with pandas: df.to_csv("table.csv", index=False).'],
  [[0x89, 0x48, 0x44, 0x46], 'This is an HDF5 file. Save the table as CSV first.'],
  [[0x53, 0x51, 0x4c, 0x69, 0x74, 0x65], 'This is a SQLite database. Save one of its tables as CSV first.'],
  [[0x89, 0x50, 0x4e, 0x47], 'This is a picture. A table is needed: CSV, TSV or JSON.'],
  [[0xff, 0xd8, 0xff], 'This is a picture. A table is needed: CSV, TSV or JSON.'],
  [[0x47, 0x49, 0x46, 0x38], 'This is a picture. A table is needed: CSV, TSV or JSON.'],
  [[0x93, 0x4e, 0x55, 0x4d, 0x50, 0x59], 'This is a NumPy file. Save it as CSV first: numpy.savetxt("table.csv", array, delimiter=",").'],
]

// The encoding of the text in these first bytes, or an error that says what the file is instead.
export function encodingOf(bytes, name = '', whole = true) {
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] < 9) {
    const inside = new TextDecoder('latin1').decode(bytes.subarray(0, 65536))
    if (/\.xls[xmb]$/i.test(name) || /xl\/|xl\\/.test(inside)) throw friendly('This is an Excel file. In Excel choose "Save as" and the type "CSV UTF-8", then import that file. Or mark the cells, copy them and paste them here.', 'EXCEL')
    if (/\.ods$/i.test(name) || inside.includes('opendocument.spreadsheet')) throw friendly('This is a LibreOffice table. Choose "Save as" and the type "Text CSV", then import that file.', 'EXCEL')
    throw friendly('This file is packed (zip). Unpack it first, then import the table that comes out.', 'PACKED')
  }
  for (const [sign, say] of SIGNS) if (sign.every((b, i) => bytes[i] === b)) throw friendly(say, 'NOT_A_TABLE')
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return 'utf-16le'
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return 'utf-16be'
  const part = bytes.subarray(0, 65536)
  let even = 0, odd = 0, strange = 0
  for (let i = 0; i < part.length; i++) { const b = part[i]; if (b === 0) { if (i % 2) odd++; else even++ } else if (b < 32 && b !== 9 && b !== 10 && b !== 13 && b !== 12 && b !== 27) strange++ }
  if (odd > part.length * 0.3 && even < part.length * 0.02) return 'utf-16le'
  if (even > part.length * 0.3 && odd < part.length * 0.02) return 'utf-16be'
  if (even + odd + strange > Math.max(2, part.length * 0.005)) throw friendly('This file holds no text. A table as CSV, TSV or JSON is needed.', 'BINARY')
  try { new TextDecoder('utf-8', { fatal: true }).decode(bytes, { stream: !whole }); return 'utf-8' } catch { return 'windows-1252' }
}

// What is counted of one column in the first pass.
function makeProfile(decimal) {
  const values = new Map(), examples = []
  let missing = 0, numbers = 0, whole = 0, dates = 0, large = 0, spaces = 0, first = 0, second = 0, rising = true, last = NaN, long = false
  let all = new Set()                            // to see whether a value comes twice
  const spread = makeSpread(), odd = []
  return {
    add(text) {
      if (isMissing(text)) { missing++; rising = false; return }
      if (values.size <= LIMITS.classes) values.set(text, (values.get(text) || 0) + 1)
      if (examples.length < 3 && !examples.includes(text)) examples.push(text.slice(0, 80))
      if (all) { if (all.has(text)) all = null; else if (all.size < 20000) all.add(text) }
      const v = numberIn(text, decimal)
      if (!Number.isNaN(v)) {
        numbers++
        if (Math.abs(v) > LIMITS.largest) { large++; rising = false; return }
        spread.add(v)
        if (Number.isInteger(v)) whole++
        if (rising && !Number.isNaN(last) && v !== last + 1) rising = false
        last = v
        return
      }
      rising = false
      if (odd.length < 3) odd.push(text.slice(0, 30))
      if (text.length > LIMITS.nameChars) long = true
      if (!Number.isNaN(dateIn(text)) || !Number.isNaN(dateIn(text, 'mdy'))) {
        dates++
        const p = dayPlace(text)
        if (p === 1) first++; else if (p === 2) second++
      }
      if (text.includes(' ')) spaces++
    },
    end(name, n) {
      const distinct = values.size > LIMITS.classes || long ? null : values.size
      const counts = { name, n, missing, numbers, whole, dates, distinct, rising: rising && numbers > 2, spaces, alike: all !== null }
      return { ...counts, kind: kindOf(counts), rising: counts.rising, values, large, odd, examples, order: second > first ? 'mdy' : 'dmy', unsure: !first && !second, spread: spread.end() }
    },
  }
}

const WHY = {
  id: 'Every row has a value of its own here, like a number of the row. A model would learn it by heart, so it is left out.',
  text: 'Free text. Models here learn from numbers and classes, so it is left out.',
  constant: 'The same value in every row: nothing to learn from.',
  empty: 'No value at all.',
}

// From the counts to the columns of the table. pieces.js calls it with its own counts, so large files get the same words.
export function columnsFrom(names, raw, profiles, n, kinds, notes) {
  let slots = 0
  const columns = profiles.map((p, at) => {
    const s = p.end(raw ? raw[at] ?? '' : names[at], n), forced = kinds?.[at], kind = KINDS.includes(forced) ? forced : s.kind
    const c = { name: names[at], at, kind, use: kind === 'number' || kind === 'class' || kind === 'date', missing: s.missing, count: s.distinct, example: s.examples[0] ?? '', slot: -1 }
    if (kind === 'class') {
      if (s.distinct === null) throw friendly(`${quoted(c.name)} has more than ${LIMITS.classes} different values or very long ones. That is too many for classes.`, 'CLASSES')
      c.classes = sortClasses(s.values.keys())
      c.sizes = c.classes.map((v) => s.values.get(v))
    }
    if (kind === 'number' || kind === 'id') { c.min = s.spread.min; c.max = s.spread.max; c.mean = s.spread.mean }
    if (kind === 'number') {
      const words = n - s.missing - s.numbers
      if (s.large) notes.push(`${quoted(c.name)}: ${count(s.large, 'number')} beyond ${many(LIMITS.largest)} ${s.large === 1 ? 'counts' : 'count'} as missing.`)
      if (words) notes.push(`${quoted(c.name)}: ${count(words, 'cell')} without a number (${s.odd.map((t) => quoted(t)).join(', ')}) ${words === 1 ? 'counts' : 'count'} as missing.`)
      c.missing += words + s.large
      if (!s.spread.n) { c.min = c.max = c.mean = null; c.use = false; c.note = 'No cell of this column can be read as a number.' }
      else if (s.rising && n > 2) c.note = 'Counts up by one from row to row. If it is only the number of the row, leave it out.'
      else if (s.distinct !== null && s.distinct <= 10 && s.whole === s.numbers && n >= s.distinct * 5) c.note = `Only ${s.distinct} different whole numbers. If they stand for kinds, use the column as classes.`
    }
    if (kind === 'date') {
      c.order = s.order
      c.missing += n - s.missing - s.dates
      if (s.unsure && s.examples.some((t) => /^\d{1,2}([-/])\d{1,2}\1\d{4}/.test(t))) notes.push(`${quoted(c.name)}: it is not clear whether the day or the month comes first. The day was taken.`)
    }
    if (WHY[kind]) c.note = WHY[kind]
    if (kind === 'number' || kind === 'class' || kind === 'date' || (kind === 'id' && s.numbers === n - s.missing && s.spread.n)) c.slot = slots++
    return c
  })
  return { columns, slots }
}

// Writes the rows of the second pass down.
function makeFiller(columns, slots, n, decimal, keepTexts) {
  const values = new Float64Array(n * slots).fill(NaN), texts = {}
  const places = columns.map((c) => (c.kind === 'class' ? new Map(c.classes.map((v, i) => [v, i])) : null))
  const lowest = columns.map(() => Infinity), highest = columns.map(() => -Infinity)
  for (const c of columns) if (c.slot < 0) texts[c.at] = []
  let i = 0
  return {
    add(cells, got) {
      if (i >= n) return
      for (let j = 0; j < columns.length; j++) {
        const c = columns[j], text = j < got ? cells[j] : ''
        if (c.slot < 0) { if (i < keepTexts) texts[j].push(text.slice(0, 200)); continue }
        if (isMissing(text)) continue
        let v
        if (c.kind === 'class') v = places[j].get(text) ?? NaN
        else if (c.kind === 'date') { v = dateIn(text, c.order); if (v < lowest[j]) lowest[j] = v; if (v > highest[j]) highest[j] = v } else { v = numberIn(text, decimal); if (Math.abs(v) > LIMITS.largest) v = NaN }
        values[i * slots + c.slot] = v
      }
      i++
    },
    end() {
      columns.forEach((c, j) => { if (c.kind === 'date' && lowest[j] <= highest[j]) { c.min = lowest[j]; c.max = highest[j]; c.from = dateText(lowest[j]); c.to = dateText(highest[j]) } })
      return { values, texts }
    },
  }
}

// The rows of a text with separators, as often as they are asked for. each(onRow) calls onRow(cells, count) for the rows of data alone.
function separated({ pieces, how }) {
  return async (onRow) => {
    let left = how.skip + (how.header ? 1 : 0), stop = false
    const cutter = makeCutter(how.separator, (cells, got) => {
      if (got === 1 && cells[0] === '') return true
      if (left > 0) { left--; return true }
      if (how.framed) {
        if (cells[0] === '') { cells.splice(0, 1); got-- }
        if (got > 1 && cells[got - 1] === '') got--
        if (cells.slice(0, got).every((c) => /^:?-{2,}:?$/.test(c))) return true
      }
      if (onRow(cells, got) === false) { stop = true; return false }
      return true
    })
    for await (const text of pieces()) { if (text && cutter.push(text) === false) break; if (stop) break }
    if (!stop) cutter.end()
  }
}

// JSON as names and rows of texts. Rows as objects, rows as lists, or columns as lists; also one object in each line.
function fromJson(text) {
  let value
  try { value = JSON.parse(text) } catch (e) {
    const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '')
    try { value = lines.length > 1 ? lines.map((l) => JSON.parse(l)) : null } catch { value = null }
    if (!value) { const at = /position (\d+)/.exec(e.message); throw friendly(`This JSON can't be read${at ? `: there is a mistake near letter ${many(+at[1] + 1)}` : ''}. Is it complete?`, 'JSON') }
  }
  const plain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
  const write = (v) => (v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v).slice(0, 200) : String(v).trim())
  const tooMany = () => friendly(`This table has more than ${many(LIMITS.columns)} columns. That is the most that can be read.`, 'COLUMNS')
  for (let deep = 0; plain(value) && deep < 3; deep++) {
    const parts = Object.values(value)
    if (Array.isArray(value.columns) && Array.isArray(value.data) && value.data.every(Array.isArray)) return { names: value.columns.map(write), rows: value.data, cell: (r, j) => write(r[j]), width: value.columns.length }
    if (parts.length && (parts.every(Array.isArray) || parts.every(plain)) && !(parts.length === 1 && Array.isArray(parts[0]) && typeof parts[0][0] === 'object')) {
      const names = Object.keys(value), lists = parts.map((p) => (Array.isArray(p) ? p : Object.values(p)))
      if (names.length > LIMITS.columns) throw tooMany()
      const n = lists.reduce((a, l) => Math.max(a, l.length), 0)
      return { names, rows: { length: n }, cell: (_, j, i) => write(lists[j][i]), width: names.length }
    }
    value = parts.find((p) => Array.isArray(p)) ?? parts.find(plain)
  }
  if (!Array.isArray(value)) throw friendly('This JSON holds no table. A list of rows is needed: [{ "size": 3, "price": 20 }, …].', 'JSON')
  if (value.some(plain)) {
    const place = new Map()
    for (const r of value) if (plain(r)) for (const k of Object.keys(r)) if (!place.has(k)) { place.set(k, place.size); if (place.size > LIMITS.columns) throw tooMany() }
    const names = [...place.keys()]
    return { names, rows: value.filter(plain), cell: (r, j) => (Object.hasOwn(r, names[j]) ? write(r[names[j]]) : ''), width: names.length, strange: value.length - value.filter(plain).length }
  }
  if (value.some(Array.isArray)) {
    const rows = value.filter(Array.isArray), width = rows.reduce((a, r) => Math.max(a, r.length), 0)
    if (width > LIMITS.columns) throw tooMany()
    const words = rows.length > 1 && rows[0].every((v) => typeof v === 'string' && Number.isNaN(numberIn(v)))
    return { names: words ? rows[0].map(write) : null, rows: words ? rows.slice(1) : rows, cell: (r, j) => write(r[j]), width }
  }
  return { names: ['value'], rows: value, cell: (r) => write(r), width: 1 }
}

// Looks at the beginning of the file: what is it, how is it cut, what are the columns called. source(onRow) then goes through its rows.
async function open(blob, { name, onRead, signal, header, separator, decimal, encoding: known }) {
  const bytes = blob.size
  if (!bytes) throw friendly('There is nothing in here. Choose a file with a table, or paste one.', 'EMPTY')
  if (bytes > LIMITS.fileBytes) throw friendly(`This file has ${Math.ceil(bytes / 1048576)} MB. Up to ${LIMITS.fileBytes / 1048576} MB can be read at once.`, 'FILE')
  const stopped = () => { if (signal?.aborted) throw Object.assign(new Error('Reading was stopped.'), { friendly: true, code: 'stopped' }) }
  const head = new Uint8Array(await blob.slice(0, HEAD).arrayBuffer()), small = bytes <= HEAD
  const file = { encoding: known ?? encodingOf(head, name, small) }
  const decode = (fatal) => new TextDecoder(file.encoding, { fatal: fatal && file.encoding === 'utf-8' })
  const start = decode(false).decode(head, { stream: !small })
  if (!start.trim()) throw friendly('There is nothing in here but empty lines.', 'EMPTY')
  if (/^\s*<(?:!doctype|html|\?xml|table|svg)/i.test(start)) throw friendly('This is a web page or XML, not a table. Mark the table on the page, copy it and paste it here.', 'NOT_A_TABLE')

  const notes = []
  async function* pieces() {
    const decoder = decode(true)
    for (let at = 0; at < bytes; at += PIECE) {
      stopped()
      const part = await blob.slice(at, at + PIECE).arrayBuffer()
      yield decoder.decode(part, { stream: at + PIECE < bytes })
      onRead(part.byteLength)
    }
  }

  // JSON, if it begins like it and can be read as such
  let source = null, format = 'csv', how = null
  const looks = /^\s*[[{]/.test(start), named = /\.(json|ndjson|jsonl|geojson)$/i.test(name)
  if (!separator && (looks || named)) {
    try {
      const json = fromJson(decode(false).decode(await blob.arrayBuffer()))
      if (!json.width || !json.rows.length) throw friendly('This JSON holds a table without rows.', 'EMPTY')
      format = 'json'
      how = { header: json.names !== null, names: json.names ?? [], width: json.width, decimal: decimal || '.', separator: null }
      if (json.strange) notes.push(`${count(json.strange, 'entry', 'entries')} of the list ${json.strange === 1 ? 'is' : 'are'} not a row and ${json.strange === 1 ? 'is' : 'are'} left out.`)
      source = async (onRow) => {
        const cells = new Array(json.width)
        for (let i = 0; i < json.rows.length; i++) {
          for (let j = 0; j < json.width; j++) cells[j] = json.cell(json.rows[i], j, i)
          if (onRow(cells, json.width) === false) return
          if (i % 20000 === 19999) { stopped(); await null }
        }
        onRead(bytes)
      }
    } catch (e) { if (named || e.reason !== 'JSON' || start.trimStart()[0] === '{') throw e }
  }
  if (!source) {
    how = sniff(start, { whole: small, asked: { separator, decimal, header } })
    source = separated({ pieces, how })
  }
  const { width } = how
  if (width > LIMITS.columns) throw friendly(`This table has more than ${many(LIMITS.columns)} columns. That is the most that can be read.`, 'COLUMNS')
  if (how.names.length === width - 1 && format === 'csv') how.names = ['row', ...how.names]          // as R writes it: the first column has no name
  const names = namesOf(how.names, width)

  const most = Math.min(LIMITS.places.browser.rows, Math.floor(LIMITS.places.browser.cells / width))
  return Object.assign(file, { bytes, small, start, format, how, source, names, width, most, notes })
}

// All rows once more, as the texts that stand in the file: onRow(cells, i) for each row that read() took, in the same order.
export async function eachRow(blob, onRow, { onProgress, ...options } = {}) {
  let done = 0, n = 0
  const file = await open(blob, { ...options, onRead: (b) => { done += b; onProgress?.({ read: Math.min(blob.size, done), bytes: blob.size, rows: n }) } }), { width, most } = file
  await file.source((cells, got) => {
    if (n >= most) return false
    onRow(Array.from({ length: width }, (_, j) => (j < got ? cells[j] : '')), n++)
    return true
  })
  return n
}

// Words that begin like a formula get an apostrophe, so that no table program runs them. Numbers and telephone numbers stay as they are.
export const word = (v, separator = ',') => {
  const t = /^[=@\t\r]/.test(v) || (/^[+-]/.test(v) && !/^[+-][\d\s().,%€$£/-]*(?:e[+-]?\d+)?$/i.test(v)) ? `'${v}` : v
  return t.includes(separator) || (separator === ',' ? /[";\n\r\t|]|^\s|\s$|^$/ : /["\n\r]|^\s|\s$|^$/).test(t) ? `"${t.replaceAll('"', '""')}"` : t
}

// The visitor's table with columns behind it: every cell as it stood in the file, and added[k].values[i] for row i. Gives a Blob.
// Separator and decimal sign are those of the file, so that the program it came from opens it the same way.
export async function write(blob, { table, added, ...options }) {
  const by = [',', ';', '\t', '|'].includes(table.separator) ? table.separator : table.decimal === ',' ? ';' : ','
  const line = (list) => list.map((v) => (v === '' ? '' : word(v, by))).join(by)
  const text = (v) => (v === null || v === undefined || (typeof v === 'number' && !Number.isFinite(v)) ? '' : typeof v === 'number' ? String(v).replace('.', table.decimal) : String(v))
  const parts = []
  let lines = [line([...table.names, ...added.map((a) => String(a.name))])]
  const flush = () => { parts.push(`${lines.join('\n')}\n`); lines = [] }
  await eachRow(blob, (cells, i) => { if (i >= table.n) return; lines.push(line([...cells, ...added.map((a) => text(a.values[i]))])); if (lines.length === 5000) flush() }, options)
  if (lines.length) flush()
  if (parts.some((p) => /[^\x00-\x7f]/.test(p))) parts.unshift('\ufeff')        // tells Excel that the letters are UTF-8
  return new Blob(parts, { type: by === '\t' ? 'text/tab-separated-values' : 'text/csv' })
}

export async function read(blob, { name = blob.name || 'Pasted table', onPiece, onProgress, signal, header, separator, decimal, kinds } = {}) {
  let done = 0, seen = 0
  const tell = () => onProgress?.({ read: Math.min(blob.size, Math.round(done / 2)), bytes: blob.size, rows: seen })
  const file = await open(blob, { name, signal, header, separator, decimal, onRead: (b) => { done += b; tell() } })
  const { bytes, small, start, format, how, source, names, width, most, notes } = file
  const build = async (each, { whole }) => {
    const profiles = Array.from({ length: width }, () => makeProfile(how.decimal)), own = []
    let n = 0, short = 0, long = 0, where = 0, cut = false
    await each((cells, got) => {
      if (n >= most) { cut = true; return false }
      n++; seen = n
      if (got < width) { short++; where ||= n } else if (got > width) { let more = false; for (let j = width; j < Math.min(got, cells.length); j++) if (cells[j] !== '') more = true; if (more) { long++; where ||= n } }
      for (let j = 0; j < width; j++) profiles[j].add(j < got ? cells[j] : '')
      return true
    })
    if (!n) throw friendly(how.names.length ? 'This table has names of columns, but no rows under them.' : 'This table has no rows.', 'EMPTY')
    if (width > 1 && short + long > n / 2 && n > 2) throw friendly('The rows have very different numbers of cells, so this is not one table. Is the right separator chosen? Is there text above or below the table?', 'UNEVEN')
    if (short) own.push(`${count(short, 'row')} ${short === 1 ? 'has' : 'have'} fewer than ${width} cells; what is missing there counts as a gap.${long ? '' : ` The first one is row ${many(where)}.`}`)
    if (long) own.push(`${count(long, 'row')} ${long === 1 ? 'has' : 'have'} more than ${width} cells; the cells beyond that are left out.${short ? '' : ` The first one is row ${many(where)}.`}`)
    if (cut) own.push(`Only the first ${many(most)} rows are used. That is the most for a table of ${count(width, 'column')}.`)
    const { columns, slots } = columnsFrom(names, how.header ? how.names : null, profiles, n, kinds, own)
    const filler = makeFiller(columns, slots, n, how.decimal, bytes <= SMALL ? Infinity : KEPT)
    await each((cells, got) => { filler.add(cells, got); return true })
    if (!columns.some((c) => c.use)) own.push('No column holds numbers or classes that a model could learn from.')
    return { n, whole: whole && !cut, notes: own, columns, slots, ...filler.end() }
  }
  const finish = (made) => ({ name: String(name).slice(0, 120), d: width, bytes, read: made.whole ? bytes : Math.min(bytes, HEAD), format, separator: how.separator, decimal: how.decimal, encoding: file.encoding, header: how.header, ...made, notes: [...notes, ...made.notes] })

  if (format === 'csv') {
    if (how.skip) notes.push(`${count(how.skip, 'line')} above the table ${how.skip === 1 ? 'is' : 'are'} left out.`)
    if (!how.header) notes.push('The first row holds data and no names, so the columns are numbered.')
  }
  if (how.decimal === ',') notes.push('The decimal sign is a comma: 1,5 is one and a half.')
  const twice = how.names.filter((v, j) => v !== '' && how.names.indexOf(v) !== j).length
  if (twice) notes.push(`${count(twice, 'name')} of a column ${twice === 1 ? 'comes' : 'come'} twice and ${twice === 1 ? 'got' : 'got'} a number behind it.`)

  if (!small && format === 'csv' && onPiece) {
    const text = start.slice(0, Math.max(start.lastIndexOf('\n'), start.lastIndexOf('\r')) + 1)
    async function* first() { yield text }
    try { onPiece(finish(await build(separated({ pieces: first, how }), { whole: false }))) } catch (e) { if (!e.friendly) throw e }      // the whole file decides
    seen = 0
  }
  let made
  try { made = await build(source, { whole: true }) } catch (e) {
    if (!(e instanceof TypeError) || file.encoding !== 'utf-8') throw e
    file.encoding = 'windows-1252'; done = 0                                    // a byte further on was not UTF-8 after all
    made = await build(source, { whole: true })
  }
  if (file.encoding === 'windows-1252') notes.push('The text is not written in UTF-8. It was read as Windows-1252, the usual one of older programs.')
  done = bytes * 2; tell()
  return finish(made)
}
