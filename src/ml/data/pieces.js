// Tables of any size, a piece at a time. Nothing here ever holds a whole file: a piece is read, turned into numbers by the recipe, learned from and let go.
//   survey(file, { onReport, control, asked, seed })   → Survey: the one look at the whole file before everything else. Types, ranges, classes, gaps, a fair sample of rows,
//                                                        and the place of every few hundredth row, so that later any piece can be read without the ones before it
//   openFile(file, { survey, recipe | wish })          → a source for core/stream.js: { info, recipe, notes, next, sample }
//   openMade({ id, rows | bytes, seed, noise })        → the same out of rows that are made from a seed on the spot
//   openRows(data)                                     → the same out of a data set in memory
//   printOf(file), samePrint(a, b)                     → to know a file again
// A packed file (files/index.js) becomes a text first, once, and that text lies on the disk of the visitor for as long as this worker lives. Marks and places are those of the text.
// control: { stopped, wait() } lets the caller stop, or hold on between two parts. No DOM: a web worker or Node (fs.openAsBlob).
import { dateIn, dateText, dayPlace, isMissing, isShortYear, kindOf, namesOf, numberIn, unitOf } from './cells.js'
import { cellText, makeDates, makeScanner, makeWords, numberCell, plainDate, units, wideReader } from './bytes.js'
import { LIMITS, friendly, many } from './limits.js'
import { columnsFrom, encodingOf, formIn, jsonIn, packedAs } from './reading.js'
import { columnsOf, makeSpread, wishOf } from './recipe.js'
import { PIECE, blocksOf, rowsSource, scaleOf } from '../core/stream.js'
import { makeRng } from '../core/rng.js'
import { MB, bytesOf, lost } from './files/source.js'

const CHUNK = 4 * MB                  // read at once in the survey
const HEAD = 256 * 1024               // enough to see how a table is written
const ROW = 16 * MB                   // one row may be as long as this
const SAMPLE = { rows: 50000, bytes: 24 * MB, shown: 200 }
const GROUP = 16                      // a mixed piece is put together from so many places of the file
const clock = () => performance.now()
const free = { stopped: false, wait: null }

const ended = () => Object.assign(new Error('The reading was stopped.'), { code: 'stopped' })

// ── knowing a file again ──
const hex = (buffer) => Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('')
export const sumOf = async (bytes) => hex(await crypto.subtle.digest('SHA-256', bytes))
export async function printOf(file) { return { size: file.size, modified: file.lastModified ?? 0, sum: await sumOf(await bytesOf(file, 0, MB)) } }
/** 'same', 'touched' (the same size and beginning, saved at another time) or 'other'. */
export const samePrint = (a, b) => (!a || !b || a.size !== b.size || a.sum !== b.sum ? 'other' : a.modified === b.modified ? 'same' : 'touched')

// ── walking over the rows of a file ──
// more() brings the next part behind what is left of the one before. A letter, a quote or \r\n that the border cuts in two simply waits there for its other half.
function walk(blob, form, { from = form.start, chunk = CHUNK, onPart = null } = {}) {
  const wide = form.letters.startsWith('utf-16') ? wideReader(form.letters) : null
  let ahead = null, next = from, part = 0
  const read = () => {
    if (next >= blob.size) return null
    const a = next, b = Math.min(blob.size, a + chunk), number = part++
    next = b
    onPart?.({ number, bytes: b - a, state: 'reading' })
    const bytes = bytesOf(blob, a, b).then((v) => { onPart?.({ number, bytes: b - a, state: 'ready' }); return v })
    bytes.catch(() => {})
    return { bytes, end: b, number }
  }
  const me = {
    buf: new Uint8Array(chunk + 65536), at: 0, end: 0, last: false, place: from, number: -1,      // place: where in the file buf[0] stands
    async more() {
      const now = ahead ?? read()
      if (!now) { me.last = true; return false }
      ahead = read()
      let bytes = await now.bytes
      if (wide) bytes = wide(bytes, !ahead)
      const left = me.end - me.at
      if (left > ROW) return -1
      me.place += wide ? 2 * units(me.buf, 0, me.at) : me.at
      if (left + bytes.length + 1 > me.buf.length) { const big = new Uint8Array(Math.ceil((left + bytes.length) * 1.25) + 65536); big.set(me.buf.subarray(me.at, me.end)); me.buf = big } else me.buf.copyWithin(0, me.at, me.end)
      me.buf.set(bytes, left)
      me.at = 0; me.end = left + bytes.length; me.last = !ahead; me.number = now.number
      return true
    },
    offset: () => me.place + (wide ? 2 * units(me.buf, 0, me.at) : me.at),
  }
  return me
}
// A row that the scanner can't finish: null as long as the next part of the file may still help.
const brokenRow = (row, at, sc, last) => {
  const mend = 'Add the missing " there, or remove the one that is too much.'
  if (at === -3) return friendly(`The quote that opens in row ${many(row)} ends in the middle of a cell further down. ${mend}`, 'QUOTE')
  return sc.open && (last || sc.open > 4 * LIMITS.cellChars) ? friendly(`The quote that opens in row ${many(row)} is never closed. ${mend}`, 'QUOTE') : null
}
const tooLong = (row) => friendly(`Row ${many(row)} is longer than 16 million letters. This is not a table with one row in each line.`, 'ROW')

// ── a file that is no text becomes one ──
const plains = new Map(), PLAINS = 3
let onPlace = null
/** Says where a text lies on the disk, so that the page can delete it when it is closed: { folder, name }. */
export const hearPlaces = (hear) => { onPlace = hear }
/** The text in a packed file, or null for a file that is a text already. part: which of its tables. */
async function plainOf(blob, { part, separator }, { control = free, onReport = null } = {}) {
  const head = await bytesOf(blob, 0, 1024)
  if (!blob.size || !(packedAs(head) || (!separator && jsonIn(head, blob.name ?? '')))) return null
  const key = JSON.stringify([blob.name, blob.size, blob.lastModified, part ?? null, separator ?? null]), known = plains.get(key)
  if (known) return known
  const begin = async () => {
    const files = await import('./files/index.js'), tell = surveyReporter(onReport, blob.size, { phase: 'unpack' })
    let number = -1
    const onRead = (bytes, rows = 0) => { if (number >= 0) tell.done(number, rows); tell.part({ number: ++number, bytes, state: 'ready' }); tell.at(number) }
    const plain = await files.open(blob, { name: blob.name ?? '', part, separator, most: Infinity, disk: true, control, onRead })
    if (number >= 0) tell.done(number, plain?.rows ?? 0)
    if (plain?.place) onPlace?.(plain.place)
    return plain
  }
  const made = begin()
  plains.set(key, made)
  made.catch(() => plains.delete(key))
  if (plains.size > PLAINS) { const [old, gone] = plains.entries().next().value; plains.delete(old); gone.then((p) => p?.drop?.(), () => {}) }
  return made
}

/** How the table is written, from its first bytes. asked: what the visitor has set by hand ({ separator, decimal, header }). */
export async function formOf(blob, asked = {}, plain = null) {
  const name = plain?.name ?? blob.name ?? ''
  if (!blob.size) throw friendly('There is nothing in here. Choose a file with a table, or paste one.', 'EMPTY')
  const head = await bytesOf(blob, 0, HEAD), whole = blob.size <= HEAD, own = plain !== null && plain.format !== 'csv', letters = own ? 'utf-8' : encodingOf(head, name, whole), wide = letters.startsWith('utf-16')
  const start = head[0] === 0xef && head[1] === 0xbb && head[2] === 0xbf ? 3 : wide && (head[0] === 0xff || head[0] === 0xfe) ? 2 : 0
  const text = new TextDecoder(letters).decode(head.subarray(start), { stream: !whole })
  if (!text.trim()) throw friendly('There is nothing in here but empty lines.', 'EMPTY')
  if (/^\s*<(?:!doctype|html|\?xml|table|svg)/i.test(text)) throw friendly('This is a web page or XML, not a table. Mark the table on the page, copy it and paste it here.', 'NOT_A_TABLE')
  const s = formIn(text, { whole, asked, plain }), { width } = s
  if (width > LIMITS.columns) throw friendly(`This table has more than ${many(LIMITS.columns)} columns. That is the most that can be read.`, 'COLUMNS')
  const names = s.names.length === width - 1 && !own ? ['row', ...s.names] : s.names, lines = Math.max(1, text.split('\n').length - 1)
  return { letters, start, separator: s.separator, decimal: s.decimal, doubt: s.doubt ?? null, skip: s.skip, framed: s.framed === true, header: s.header === true, width: Math.max(1, width), names, typical: Math.max(2, head.length / lines) }
}

/**
 * The first pass. Survey: { v, name, print, bytes, form, n, every, marks, columns, notes, sample, seconds }, plain data.
 * columns and notes are those that readTable gives for a small file, each column with `number` and `day` ({ n, mean, spread, min, max }) and `words` ([[text, rows] …], null when over 200) beside them.
 * marks: the place in the file of every `every`-th row. sample: { rows: texts of some rows for the table, numbers: which ones, raw, at, number: the whole sample as bytes }
 * asked: { separator, decimal, header, part, kinds: { [column]: kind } }, what the visitor has set by hand
 * form.plain: of a packed file how many bytes its text has, form.part and form.notes: which of its tables this is, and what there is to say about it
 */
export async function survey(file, { onReport = null, control = free, asked = {}, seed = 1, sample: wanted = SAMPLE, chunk = CHUNK } = {}) {
  const begin = clock(), print = await printOf(file), plain = await plainOf(file, asked, { control, onReport }), blob = plain ? plain.blob : file, form = await formOf(blob, asked, plain), tell = surveyReporter(onReport, blob.size)
  if (plain) Object.assign(form, { plain: blob.size, part: plain.part, notes: plain.notes, format: plain.format, asked: asked.separator, loose: plain.loose === true })
  const w = walk(blob, form, { chunk, onPart: tell.part }), dec = form.decimal.charCodeAt(0), { width, typical } = form, sc = makeScanner(form), again = makeScanner(form)
  let rows = 0, line = 0, toSkip = form.skip + (form.header ? 1 : 0), short = 0, long = 0, where = 0, blank = 0, before = -1, tail = ''
  const rng = makeRng(seed).fork('sample'), marks = [], N = () => new Float64Array(width), list = (f) => Array.from({ length: width }, f)
  const cols = { numbers: N(), whole: N(), dates: N(), missing: N(), large: N(), spaces: N(), mean: N(), sum: N(), min: N().fill(Infinity), max: N().fill(-Infinity), prev: N(), rising: new Uint8Array(width).fill(1), first: N(), second: N(),
    words: list(() => makeWords(LIMITS.classes)), counts: list(() => new Float64Array(LIMITS.classes)), days: new Array(width).fill(null), seen: list(() => []), examples: new Array(width).fill(null), odd: list(() => []), all: list(() => new Set()),
    length: new Int32Array(width), codes: N(), brief: new Array(width).fill(''), signs: list(() => []), bare: new Uint8Array(width) }
  const alone = width > 100 ? 2000 : 20000                             // so many rows are asked whether a value comes twice
  // a mark every few rows: close enough that a piece can be put together from many places, and never many thousands of rows of a wide table
  let every = 1024
  while (every > 1 && (every * typical > MB || every * (width + 1) > 65536)) every /= 2
  let most = Math.max(1, Math.min(wanted.rows, Math.floor(wanted.bytes / typical)))
  const pool = { list: [], number: [], bytes: 0, skip: 0, w: Math.exp(Math.log(rng.next() || 1e-300) / most) }
  // Algorithm L: which rows get a place in a sample of `most` rows, every row with the same chance
  const jump = () => { pool.skip = rows + 1 + Math.floor(Math.log(rng.next() || 1e-300) / Math.log(1 - pool.w)); pool.w *= Math.exp(Math.log(rng.next() || 1e-300) / most) }
  const pick = (from, to) => {
    const has = pool.list.length
    if (has < most) { pool.list.push(w.buf.slice(from, to)); pool.number.push(rows); pool.bytes += to - from; if (has + 1 === most) jump() } else if (rows === pool.skip) {
      const k = rng.int(has)
      pool.bytes += to - from - pool.list[k].length; pool.list[k] = w.buf.slice(from, to); pool.number[k] = rows
      jump()
    }
    if (pool.bytes > wanted.bytes * 2 && pool.list.length > 1) {        // rows became much longer: half of the sample goes, by lot
      const keep = rng.some(pool.list.length, pool.list.length >> 1)
      pool.list = Array.from(keep, (k) => pool.list[k]); pool.number = Array.from(keep, (k) => pool.number[k]); most = pool.list.length
      pool.bytes = pool.list.reduce((a, b) => a + b.length, 0); pool.w = Math.exp(Math.log(rng.next() || 1e-300) / most) * (most / (rows + 1)) ** (1 / most); jump()
    }
  }
  // a cell that is no plain number: a gap, a date or a word. What a word is gets remembered with its place in `words`
  const GAP = {}, HUGE = {}, WORD = {}, SPACED = {}
  const meaning = (j) => {
    const day = sc.kind[j] < 2 ? plainDate(w.buf, sc.from[j], sc.to[j]) : undefined
    if (day !== undefined) return { dmy: day, mdy: day, place: 0, brief: false, spaced: w.buf[sc.from[j] + 10] === 32 && sc.to[j] - sc.from[j] > 10 }
    const text = cellText(w.buf, sc, j)
    if (isMissing(text)) return GAP
    if (Math.abs(numberIn(text, form.decimal)) > LIMITS.largest) return HUGE
    const dmy = dateIn(text, 'dmy'), mdy = dateIn(text, 'mdy')
    return !Number.isNaN(dmy) || !Number.isNaN(mdy) ? { dmy, mdy, place: dayPlace(text), brief: isShortYear(text), spaced: text.includes(' ') } : text.includes(' ') ? SPACED : WORD
  }
  // postcodes: nothing but digits, all of the same length, and some begin with 0
  const code = (j) => {
    if (cols.length[j] < 0) return
    const { buf } = w
    let a = sc.from[j], b = sc.to[j], size = b - a, zero = buf[a] === 48, p = a
    while (p < b && buf[p] >= 48 && buf[p] <= 57) p++
    if (p < b) { const text = cellText(buf, sc, j); size = /^\d+$/.test(text) ? text.length : 0; zero = text[0] === '0' }
    if (size < 2 || (cols.length[j] > 0 && size !== cols.length[j])) cols.length[j] = -1; else { cols.length[j] = size; if (zero) cols.codes[j]++ }
  }
  const sign = (j, text) => { const list = cols.signs[j], unit = text === null ? '' : unitOf(text); if (text === null) cols.bare[j] = 1; if (list.length < 4 && !list.includes(unit)) list.push(unit) }
  // what stands first in the last row, before its bytes make room for the next ones
  const keepTail = () => { if (before >= 0) { again.scan(w.buf, before, w.end, true); again.data(w.buf); tail = cellText(w.buf, again, 0).slice(0, 60); before = -1 } }
  const other = (j, place) => {
    const known = place >= 0 ? cols.seen[j][place] : undefined, now = known ?? meaning(j)
    if (known === undefined && place >= 0) cols.seen[j][place] = now
    if (now === GAP) { cols.missing[j]++; return }
    code(j)
    if (now === HUGE) { cols.large[j]++; sign(j, cellText(w.buf, sc, j)); return }
    if (cols.odd[j].length < 3) cols.odd[j].push(cellText(w.buf, sc, j).slice(0, 30))
    if (now === SPACED || now.spaced) cols.spaces[j]++
    if (now !== WORD && now !== SPACED) {
      cols.dates[j]++
      if (now.brief && !cols.brief[j]) cols.brief[j] = cellText(w.buf, sc, j)
      if (now.place === 1) cols.first[j]++; else if (now.place === 2) cols.second[j]++
      const days = cols.days[j] ??= { dmy: makeSpread(), mdy: makeSpread() }
      if (now.dmy === now.dmy) days.dmy.add(now.dmy)
      if (now.mdy === now.mdy) days.mdy.add(now.mdy)
    }
  }

  for (;;) {
    const from = w.at, at = sc.scan(w.buf, from, w.end, w.last)
    if (at < 0) {
      if (at === -2 && w.last) break
      if (w.number >= 0) tell.done(w.number, rows)
      if (control.stopped) throw ended()
      await control.wait?.()
      if (control.stopped) throw ended()
      const broken = brokenRow(line + 1, at, sc, w.last)
      if (broken) throw broken
      keepTail()
      if (await w.more() === -1) throw tooLong(line + 1)
      tell.at(w.number)
      continue
    }
    line++
    if (sc.line(w.buf)) { w.at = at; continue }
    if (toSkip > 0) { toSkip--; w.at = at; continue }
    const what = sc.data(w.buf), cells = sc.count
    if (what < 1) { if (what < 0) blank++; w.at = at; continue }
    if (rows % every === 0) marks.push(w.offset())
    before = from
    if (cells < width) { if (!form.loose) { short++; where ||= rows + 1 } } else if (cells > width) { for (let j = width; j < cells && j < sc.from.length; j++) if (cellText(w.buf, sc, j) !== '') { long++; where ||= rows + 1; break } }
    if (rows < alone) for (let j = 0; j < width; j++) { const all = cols.all[j]; if (all) { const text = cellText(w.buf, sc, j); if (isMissing(text)) continue; if (all.has(text)) cols.all[j] = null; else all.add(text) } }
    for (let j = 0; j < width; j++) {
      if (j >= cells) { cols.missing[j]++; cols.rising[j] = 0; continue }
      const words = cols.words[j]
      let place = -3
      if (words) {
        place = words.index(w.buf, sc, j)
        if (place >= 0) cols.counts[j][place]++
        else if (place === -2) { cols.examples[j] = words.words.slice(0, 3); if (cols.examples[j].length < 3) cols.examples[j].push(cellText(w.buf, sc, j).slice(0, 80)); cols.words[j] = cols.counts[j] = null }
      }
      const v = place === -1 || (place >= 0 && cols.seen[j][place] !== undefined) ? NaN : numberCell(w.buf, sc, j, dec, form.decimal)
      if (v === v) {
        const k = ++cols.numbers[j], e = v - cols.mean[j]
        cols.mean[j] += e / k; cols.sum[j] += e * (v - cols.mean[j])
        if (v < cols.min[j]) cols.min[j] = v
        if (v > cols.max[j]) cols.max[j] = v
        if (cols.length[j] >= 0) code(j)
        if (sc.text !== null || cols.bare[j] === 0) sign(j, sc.text)
        if (v === Math.floor(v)) cols.whole[j]++
        if (cols.rising[j] === 1) { if (rows > 0 && v !== cols.prev[j] + 1) cols.rising[j] = 0; cols.prev[j] = v }
      } else { if (place === -1) cols.missing[j]++; else other(j, place); cols.rising[j] = 0 }
    }
    if (pool.list.length < most || rows === pool.skip) pick(from, at)
    rows++
    w.at = at
  }
  if (w.number >= 0) tell.done(w.number, rows)
  keepTail()
  if (sc.old && form.letters === 'utf-8') form.letters = 'windows-1252'       // a letter further on was not UTF-8 after all
  if (!rows) throw friendly(form.names.length ? 'This table has names of columns, but no rows under them.' : 'This table has no rows.', 'EMPTY')
  if (width > 1 && short + long > rows / 2 && rows > 2) throw friendly('The rows have very different numbers of cells, so this is not one table. Is the right separator chosen? Is there text above or below the table?', 'UNEVEN')

  const profiles = list((_, j) => {
    const words = cols.words[j], days = cols.days[j], order = cols.second[j] > cols.first[j] ? 'mdy' : 'dmy', k = cols.numbers[j]
    return {
      missing: cols.missing[j], numbers: k + cols.large[j], whole: cols.whole[j], dates: cols.dates[j], large: cols.large[j], spaces: cols.spaces[j], rising: cols.rising[j] === 1 && k > 2, alike: cols.all[j] !== null, odd: cols.odd[j],
      examples: (words ? words.words.slice(0, 3) : cols.examples[j]).map((v) => v.slice(0, 80)), words: words && words.words.map((v, i) => [v, cols.counts[j][i]]), order, unsure: !cols.first[j] && !cols.second[j],
      coded: cols.length[j] > 0 && cols.codes[j] > 0, lost: Math.min(cols.first[j], cols.second[j]), brief: cols.brief[j], signs: cols.signs[j],
      number: { n: k, mean: cols.mean[j], spread: k ? Math.sqrt(cols.sum[j] / k) : 0, min: cols.min[j], max: cols.max[j] }, day: days && days[order].end(),
    }
  })
  const order = pool.number.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]), total = pool.list.reduce((a, b) => a + b.length + 1, 0), raw = new Uint8Array(total), at = new Uint32Array(order.length + 1)
  let p = 0
  order.forEach(([, i], k) => { at[k] = p; raw.set(pool.list[i], p); p += pool.list[i].length; if (raw[p - 1] !== 10 && raw[p - 1] !== 13) raw[p++] = 10 })
  at[order.length] = p
  const sample = { raw: raw.slice(0, p), at, number: Float64Array.from(order, (o) => o[0]), rows: [], numbers: [] }
  const shown = Math.min(wanted.shown ?? 200, order.length), line2 = new Uint8Array(ROW + 1)
  for (let k = 0; k < shown; k++) {
    const i = Math.floor((k * order.length) / shown), one = sample.raw.subarray(at[i], at[i + 1])
    const box = one.length < line2.length ? line2 : new Uint8Array(one.length + 1)
    box.set(one); sc.scan(box, 0, one.length, true); sc.data(box)
    sample.rows.push(Array.from({ length: width }, (_, j) => cellText(box, sc, j).slice(0, 200))); sample.numbers.push(sample.number[i])
  }
  tell.end(rows)
  return withKinds({ v: 1, name: String(file.name ?? 'table').slice(0, 120), print, bytes: file.size, form, n: rows, short, long, where, blank, tail, every, marks: Float64Array.from(marks), profiles, sample, seconds: (clock() - begin) / 1000 }, asked.kinds)
}

/** The same survey with other kinds of columns, { [column]: 'number' | 'class' | 'date' | 'text' | 'id' }, without reading the file again. */
export function withKinds(table, kinds = null) {
  const { form, n, short, long, where, blank, tail, profiles } = table, { width, doubt } = form, notes = [...(form.notes ?? [])], own = []
  const names = namesOf(form.names, width), each = profiles.map((p) => ({ end(name) {
    const counts = { name, n, missing: p.missing, numbers: p.numbers, whole: p.whole, dates: p.dates, distinct: p.words ? p.words.length : null, rising: p.rising, spaces: p.spaces, alike: p.alike, coded: p.coded }
    return { ...counts, kind: kindOf(counts), values: new Map(p.words ?? []), large: p.large, odd: p.odd, examples: p.examples, order: p.order, unsure: p.unsure, lost: p.lost, brief: p.brief, signs: p.signs, spread: p.number }
  } }))
  const text = ['csv', 'xlsx'].includes(form.format ?? 'csv')                      // the others come without lines above, and say themselves when they have no names
  if (form.skip && text) notes.push(`${count(form.skip, form.format === 'xlsx' ? 'row' : 'line')} above the table ${form.skip === 1 ? 'is' : 'are'} left out.`)
  if (!form.header && text) notes.push('The first row holds data and no names, so the columns are numbered.')
  if (form.decimal === ',') notes.push('The decimal sign is a comma: 1,5 is one and a half.')
  if (doubt) { const comma = doubt.includes(','); notes.push(`It is not clear whether the ${comma ? 'comma' : 'point'} in ${quoted(doubt)} begins the decimals or marks the thousands. It was read as ${(comma ? ',' : '.') === form.decimal ? 'decimals' : 'thousands'}. If that is wrong, choose the other decimal sign.`) }
  const twice = form.names.filter((v, j) => v !== '' && form.names.indexOf(v) !== j).length
  if (twice) notes.push(`${count(twice, 'name')} of a column ${twice === 1 ? 'comes' : 'come'} twice and got a number behind it.`)
  if (form.letters === 'windows-1252') notes.push('The text is not written in UTF-8. It was read as Windows-1252, the usual one of older programs.')
  if (short) own.push(`${count(short, 'row')} ${short === 1 ? 'has' : 'have'} fewer than ${width} cells; what is missing there counts as a gap.${long ? '' : ` The first one is row ${many(where)}.`}`)
  if (long) own.push(`${count(long, 'row')} ${long === 1 ? 'has' : 'have'} more than ${width} cells; the cells beyond that are left out.${short ? '' : ` The first one is row ${many(where)}.`}`)
  if (blank) own.push(`${count(blank, 'row')} without any value ${blank === 1 ? 'is' : 'are'} left out.`)
  if (n > 2 && /^(?:grand )?(?:total|totals|sum)$/i.test(tail)) own.push(`The last row begins with ${quoted(tail)}. If it sums up the rows above, take it out of the file, or a model learns from it.`)
  const { columns } = columnsFrom(names, form.header ? form.names : null, each, n, kinds, own)
  columns.forEach((c, j) => { const p = profiles[j]; Object.assign(c, { number: p.number, day: p.day, words: p.words }); if (c.kind === 'date' && p.day) { c.min = p.day.min; c.max = p.day.max; c.from = dateText(c.min); c.to = dateText(c.max) } })
  if (!columns.some((c) => c.use)) own.push('No column holds numbers or classes that a model could learn from.')
  return { ...table, columns, notes: [...notes, ...own] }
}

// the report of a pass that only reads
function surveyReporter(onReport, bytesAll, { phase = 'survey', rowsAll = null } = {}) {
  const parts = new Map(), gone = [], marks = []
  let sent = 0, rows = 0, bytes = 0, before = 0, piece = 0
  const show = (force) => {
    const t = clock()
    if (!onReport || (!force && t - sent < 100)) return
    sent = t; marks.push([t, rows, bytes])
    while (marks.length > 2 && t - marks[0][0] > 3000) marks.shift()
    const [t0, r0, b0] = marks[0], dt = (t - t0) / 1000, speed = dt > 0 ? (bytes - b0) / dt : 0
    onReport({ phase, pass: 0, passes: 1, piece, pieces: Math.ceil(bytesAll / CHUNK), rows, rowsAll, bytes, bytesAll, rowsPerSecond: dt > 0 ? (rows - r0) / dt : 0, bytesPerSecond: speed,
      msLeft: speed > 0 ? ((bytesAll - bytes) / speed) * 1000 : null, memory: [...parts.values()].reduce((a, p) => a + p.bytes, 0), piecesNow: [...parts.values(), ...gone] })
  }
  const set = (number, more) => { const p = { pass: 0, rows: 0, bytes: 0, ...parts.get(number), ...more, number }; parts.set(number, p); return p }
  return {
    part: (p) => { set(p.number, p); show() },
    at(number) { set(number, { state: 'learning' }); show() },
    done(number, now) { const p = parts.get(number); if (!p) return; parts.delete(number); rows = now; bytes += p.bytes; piece = number + 1; gone.unshift({ ...p, rows: now - before, state: 'released' }); before = now; if (gone.length > 6) gone.pop(); show() },
    end(now) { rows = now; bytes = bytesAll; show(true) },
  }
}

// ── from the survey to the recipe ──
const quoted = (name) => `"${String(name).slice(0, 60)}"`
const count = (n, one, more = `${one}s`) => `${many(n)} ${n === 1 ? one : more}`

// What a column gives when it is used in this way, from the counts of the survey: the rules of fit() in recipe.js.
function useOf(table, wanted, what) {
  const ref = wanted !== null && typeof wanted === 'object' ? wanted.name ?? wanted.at : wanted, as = wanted !== null && typeof wanted === 'object' ? wanted.as : undefined
  const c = table.columns.find((x) => (typeof ref === 'number' ? x.at === ref : x.name === ref))
  if (!c) throw friendly(`The table has no column ${typeof ref === 'string' ? quoted(ref) : `number ${Number(ref) + 1}`}.`, 'COLUMN')
  if (c.slot < 0) throw friendly(`The column ${quoted(c.name)} can't be used: it holds ${c.kind === 'constant' ? 'the same value in every row' : c.kind === 'empty' ? 'nothing' : 'free text'}.`, 'COLUMN')
  const good = (v) => Number.isFinite(v) && Math.abs(v) <= LIMITS.largest
  if (c.kind === 'class' && as !== 'number') return { name: c.name, at: c.at, kind: 'class', classes: c.classes, times: c.sizes }
  if (c.kind === 'class') {
    if (!c.classes.every((v) => good(numberIn(v, table.form.decimal)))) throw friendly(`The ${what} ${quoted(c.name)} holds words, so it can't be used as a number.`, 'KIND')
    return { name: c.name, at: c.at, kind: 'number', was: 'class', s: c.number }
  }
  const date = c.kind === 'date'
  if (as !== 'class') return { name: c.name, at: c.at, kind: date ? 'date' : 'number', order: date ? c.order : undefined, s: date ? c.day : c.number }
  if (!c.words) throw friendly(`The column ${quoted(c.name)} has more than ${LIMITS.classes} different values. That is too many for classes: use it as a number.`, 'CLASSES')
  const times = new Map()
  for (const [text, k] of c.words) { const v = date ? dateIn(text, c.order) : numberIn(text, table.form.decimal); if (good(v)) times.set(v === 0 ? 0 : v, (times.get(v === 0 ? 0 : v) ?? 0) + k) }
  const values = [...times.keys()].sort((a, b) => a - b)
  return { name: c.name, at: c.at, kind: 'class', classes: values.map(String), values, times: values.map((v) => times.get(v)) }
}
const sum = (list) => list.reduce((a, b) => a + b, 0)
const mostOf = (times) => { let at = 0; times.forEach((k, i) => { if (k > times[at]) at = i }); return at }

// The recipe of these wishes for this table, and what is known about it without reading again. whole: no row falls away, so all numbers are settled.
function plan(table, given) {
  const wish = wishOf(given ?? {}), notes = [], n = table.n
  const target = wish.target === null ? null : useOf(table, wish.target, 'column to predict')
  let list = wish.features ? wish.features.map((f) => useOf(table, f, 'column')) : table.columns.filter((c) => c.use !== false && c.slot >= 0).map((c) => useOf(table, c.at, 'column'))
  const seen = new Set()
  list = list.filter((u) => !seen.has(u.at) && seen.add(u.at))
  if (wish.features && target && seen.has(target.at)) notes.push(`${quoted(target.name)} is the answer, so the model does not get to see it as a column to learn from.`)
  list = list.filter((u) => u.at !== target?.at)
  if (!list.length) throw friendly('There is no column left to learn from. Choose at least one column with numbers or classes.', 'NO_COLUMNS')
  const gapsOf = (u) => n - (u.times ? sum(u.times) : u.s.n)
  const answers = target ? n - gapsOf(target) : n
  if (!answers) throw friendly(`No row has a value in ${quoted(target.name)}, the column to predict.`, 'NO_ROWS')
  if (target) twoAnswers(target, countsOf(target))
  return { wish, notes, target, list, whole: answers === n && (wish.missing !== 'drop' || list.every((u) => gapsOf(u) === 0)) }
}

// Puts the numbers into the recipe. counts: for each column what was counted in the rows that are kept: { times } or { n, mean, spread, min, max }
function settle(table, { wish, target, list, notes }, counts, kept) {
  const columns = list.map((u, j) => {
    const out = { name: u.name, at: u.at, kind: u.kind }, s = counts.columns[j]
    if (u.kind === 'class') {
      out.classes = u.classes
      if (u.values) out.values = u.values
      if (!sum(s.times)) throw friendly('No row is left. Fill the gaps, or choose other columns.', 'NO_ROWS')            // nothing that a gap could be filled with
      out.fill = wish.missing === 'drop' ? null : mostOf(s.times)
      if (wish.encode === 'one-hot') {
        const often = s.times.map((k, i) => [i, k]).filter(([, k]) => k > 0).sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([i]) => i)
        out.hot = often.slice(0, LIMITS.hot).sort((a, b) => a - b)
        if (out.hot.length === 2 && often.length === 2) out.hot = [out.hot[1]]
        if (often.length > LIMITS.hot) notes.push(`${quoted(u.name)} has ${often.length} classes. The ${LIMITS.hot} most frequent ones get a column each, all others count as "something else".`)
        out.mean = 0; out.scale = 1
        return out
      }
    } else if (wish.missing === 'drop') out.fill = null
    else if (!s.n) out.fill = 0
    else if (wish.missing === 'mean') out.fill = s.mean
    else {
      const some = table.sample.number.length
      out.fill = middleOf(table, u, target, wish.missing) ?? s.mean
      if (some < table.n) notes.push(`The ${wish.missing === 'median' ? 'middle' : 'most frequent'} value of ${quoted(u.name)} is that of ${many(some)} rows picked by chance.`)
    }
    if (u.kind === 'date') out.order = u.order || 'dmy'
    const v = u.kind === 'class' ? spreadOf(s.times) : s
    out.mean = wish.scale === 'standard' ? v.mean : wish.scale === 'range' && v.n ? v.min : 0
    out.scale = (wish.scale === 'standard' ? v.spread : wish.scale === 'range' && v.n ? v.max - v.min : 1) || 1
    if (u.was) out.was = u.was
    return out
  })
  const recipe = { v: 1, missing: wish.missing, encode: wish.encode, scale: wish.scale, columns, target: target && { name: target.name, at: target.at, kind: target.kind === 'class' ? 'class' : 'number' } }
  if (target?.classes) recipe.target.classes = target.classes
  if (target?.values) recipe.target.values = target.values
  if (target?.was) recipe.target.was = target.was

  // the same numbers for the columns of X, as the model gets them
  const mean = [], scale = [], min = [], max = []
  const put = (m, s, a, b) => { mean.push(m); scale.push(scaleOf(s, m)); min.push(a); max.push(b) }
  columns.forEach((c, j) => {
    const s = counts.columns[j]
    if (c.hot) {
      const all = sum(s.times), rest = kept - all
      for (const k of c.hot) { const share = (s.times[k] + (c.fill === k ? rest : 0)) / kept; put(share, Math.sqrt(share * (1 - share)), share < 1 ? 0 : 1, share > 0 ? 1 : 0) }
      return
    }
    const v = c.kind === 'class' ? spreadOf(s.times) : s, gaps = kept - v.n, f = gaps > 0 && c.fill !== null ? c.fill : null
    const m = f === null ? v.mean : (v.n * v.mean + gaps * f) / kept, w = f === null ? v.spread : Math.sqrt((v.n * (v.spread ** 2 + (v.mean - m) ** 2) + gaps * (f - m) ** 2) / kept)
    put((m - c.mean) / c.scale, w / c.scale, ((f === null ? v.min : Math.min(v.min, f)) - c.mean) / c.scale, ((f === null ? v.max : Math.max(v.max, f)) - c.mean) / c.scale)
  })
  const stats = { n: kept, mean, scale, min, max }, t = counts.target
  if (target) { if (t.times) stats.classes = t.times.slice(); else stats.target = { mean: t.mean, scale: scaleOf(t.spread, t.mean), min: t.min, max: t.max } }
  if (kept < table.n) notes.push(`${count(table.n - kept, 'row')} with a gap or without an answer ${table.n - kept === 1 ? 'is' : 'are'} left out.`)
  return { recipe, stats }
}
const spreadOf = (times) => { const n = sum(times); let m = 0, s = 0, low = Infinity, high = -Infinity; times.forEach((k, i) => { if (k) { m += (i * k) / n; low = Math.min(low, i); high = i } }); times.forEach((k, i) => { s += (k * (i - m) ** 2) / n }); return { n, mean: m, spread: Math.sqrt(s), min: low, max: high } }
const countsOf = (u) => (u.times ? { times: u.times } : u.s)
function twoAnswers({ name }, { times, min, max }) {
  if (times ? times.filter((k) => k > 0).length < 2 : min === max) throw friendly(`Every row has the same answer in ${quoted(name)}, so there is nothing to learn. Choose another column to predict.`, 'ONE_ANSWER')
}

// The middle or the most frequent value of a column, in those rows of the sample that have an answer.
function middleOf(table, u, target, way) {
  const list = [], { read, value } = makeReader(table, [u], target)
  eachSample(table, (buf, sc) => { if (read(buf, sc) && value[0] === value[0]) list.push(value[0]) })
  if (!list.length) return null
  if (way === 'most') { const times = new Map(); for (const v of list) times.set(v, (times.get(v) ?? 0) + 1); return [...times].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0] }
  list.sort((a, b) => a - b)
  return list.length % 2 ? list[(list.length - 1) / 2] : (list[list.length / 2 - 1] + list[list.length / 2]) / 2
}
function eachSample(table, see) {
  const { raw } = table.sample, buf = new Uint8Array(raw.length + 1), sc = makeScanner(table.form)
  buf.set(raw)
  for (let at = 0; (at = sc.scan(buf, at, raw.length, true)) >= 0;) if (sc.data(buf) > 0) see(buf, sc)
}

// ── rows into numbers ──
// read(buf, sc) looks at one row: it puts the values of the columns into `value` and the answer into `answer[0]`, and says whether the row can be used.
function makeReader(table, list, target) {
  const { decimal } = table.form, dec = decimal.charCodeAt(0), value = new Float64Array(list.length), answer = new Float64Array(1)
  const way = (u) => {
    const i = u.at, place = u.values && new Map(u.values.map((v, k) => [v, k]))
    if (u.kind === 'class' && !u.values) { const words = makeWords(0, { known: u.classes, add: false }); return (buf, sc) => { const k = words.index(buf, sc, i); return k === -1 ? NaN : k < 0 ? -1 : k } }
    const c = table.columns[u.at], dates = c.kind === 'date' ? makeDates(c.order || 'dmy') : null
    const number = dates ? (buf, sc) => dates(buf, sc, i) : (buf, sc) => numberCell(buf, sc, i, dec, decimal)
    return place ? (buf, sc) => { const v = number(buf, sc); return Number.isNaN(v) ? NaN : place.get(v === 0 ? 0 : v) ?? -1 } : number
  }
  const ways = list.map(way), last = target && way(target), sure = target?.kind === 'class', plain = list.map((u) => (u.kind === 'number' && !u.values ? u.at : -1))
  return {
    value, answer,
    read(buf, sc) {
      if (last) { const v = last(buf, sc); if (v !== v || (sure && v < 0)) return false; answer[0] = v }
      for (let j = 0; j < ways.length; j++) value[j] = plain[j] >= 0 ? numberCell(buf, sc, plain[j], dec, decimal) : ways[j](buf, sc)
      return true
    },
  }
}

// One pass with the recipe when rows fall away: how many are left in each block, and the numbers of the rows that are left.
async function measure(blob, table, p, { onReport, control }) {
  const { list, target, wish } = p, drop = wish.missing === 'drop', reader = makeReader(table, list, target), sc = makeScanner(table.form)
  const tell = surveyReporter(onReport, blob.size - table.marks[0], { phase: 'measure', rowsAll: table.n }), w = walk(blob, { ...table.form, start: table.marks[0] }, { from: table.marks[0], onPart: tell.part })
  const counter = (u) => (u.kind === 'class' ? { times: new Array(u.classes.length).fill(0) } : makeSpread()), counts = { columns: list.map(counter), target: target && counter(target) }
  const see = (c, v) => { if (c.times) { if (v >= 0) c.times[v]++ } else c.add(v) }, kept = new Uint32Array(table.marks.length)
  let rows = 0, all = 0
  for (;;) {
    const at = sc.scan(w.buf, w.at, w.end, w.last)
    if (at < 0) {
      if (at === -2 && w.last) break
      if (w.number >= 0) tell.done(w.number, rows)
      await control.wait?.()
      if (control.stopped) throw ended()
      if (at === -3 || w.last || await w.more() === -1) throw lost()          // the survey found no such row
      tell.at(w.number)
      continue
    }
    w.at = at
    if (sc.data(w.buf) < 1) continue
    const block = Math.floor(rows++ / table.every)
    if (!reader.read(w.buf, sc)) continue
    const { value } = reader
    if (drop) { let gap = false; for (let j = 0; j < value.length; j++) if (value[j] !== value[j]) { gap = true; break } if (gap) continue }
    for (let j = 0; j < value.length; j++) if (value[j] === value[j]) see(counts.columns[j], value[j])
    if (target) see(counts.target, reader.answer[0])
    kept[block]++; all++
  }
  tell.end(rows)
  if (rows !== table.n) throw lost()
  if (!all) throw friendly('Every row has a gap in at least one column. Fill the gaps, or leave out the columns with many of them.', 'NO_ROWS')
  const end = (c) => (c?.times ? c : c?.end() ?? null)
  return { kept, all, counts: { columns: counts.columns.map(end), target: end(counts.target) } }
}

/**
 * A file as a source for runStream. wish or recipe: the choices of the visitor (recipe.js). pieceBytes: smaller pieces for a slow line.
 * The numbers of the recipe (means, spreads) are always those of the whole file. settled: what an earlier openFile gave as .settled, saves the second look when rows fall away.
 */
export async function openFile(file, { survey: table = null, recipe = null, wish = recipe, pieceBytes = PIECE.bytes, onReport = null, control = free, settled = null, asked, seed } = {}) {
  table ??= await survey(file, { onReport, control, asked, seed })
  if (file.size !== table.print.size) throw friendly('This is another file than the one that was looked through before.', 'OTHER')
  const blob = table.form.plain === undefined ? file : (await plainOf(file, { part: table.form.part, separator: table.form.asked }, { control, onReport }))?.blob
  if (table.form.plain !== undefined && blob?.size !== table.form.plain) throw lost()
  let now = settled
  if (!now) {
    const p = plan(table, wish)
    if (p.whole) now = { ...settle(table, p, { columns: p.list.map(countsOf), target: p.target && countsOf(p.target) }, table.n), kept: null, notes: p.notes }
    else { const m = await measure(blob, table, p, { onReport, control }); if (p.target) twoAnswers(p.target, m.counts.target); now = { ...settle(table, p, m.counts, m.all), kept: m.kept, notes: p.notes } }
  }
  const { recipe: made, stats, kept, notes } = now, out = columnsOf(made), { d } = out, wide = table.form.letters.startsWith('utf-16')
  if (d > LIMITS.columns) throw friendly(`This would make ${many(d)} columns, the most is ${many(LIMITS.columns)}. Leave out columns with many classes, or number the classes instead of giving each a column.`, 'COLUMNS')

  // blocks: what lies between two marks. Those without a row that is used are never read
  const { marks, every } = table, blocks = [], before = []
  let used = 0
  for (let b = 0; b < marks.length; b++) { const n = kept ? kept[b] : Math.min(every, table.n - b * every); if (!n) continue; blocks.push(b); before.push(used); used += n }
  const typical = (blob.size - marks[0]) / table.n, most = Math.max(1, Math.min(PIECE.rows, Math.floor(pieceBytes / (4 * (d + (made.target ? 1 : 0)))), Math.floor((16 * MB) / typical)))
  const group = Math.max(1, Math.floor(most / every)), size = group * every, parts = Math.ceil(blocks.length / group), spots = blocksOf(blocks.length, group)
  const reader = makeReader(table, made.columns, made.target), sc = makeScanner(table.form), columns = made.columns
  const wideText = wide ? (bytes) => wideReader(table.form.letters)(bytes, true) : null
  let X = null, y = null, work = new Uint8Array(0), ahead = null

  // the values of the row that was just read, as the numbers of X from place o on. False: a gap that is not filled, the row falls away
  const put = (to, o) => {
    const { value } = reader
    for (let j = 0; j < columns.length; j++) {
      const c = columns[j]
      let v = value[j]
      if (v !== v || (v < 0 && c.kind === 'class' && !c.hot)) { if (c.fill === null) return false; v = c.fill }
      if (c.hot) for (let k = 0; k < c.hot.length; k++) to[o++] = v === c.hot[k] ? 1 : 0
      else to[o++] = (v - c.mean) / c.scale
    }
    return true
  }
  const room = (bytes) => { if (work.length <= bytes.length) work = new Uint8Array(Math.ceil(bytes.length * 1.1) + 1024); work.set(bytes) }
  // the rows of `bytes` as numbers behind the m rows that are there already. only: the rows that are wanted, by their number
  const fill = (bytes, m, first, only) => {
    room(bytes)
    const end = bytes.length
    let row = first, at = 0
    while ((at = sc.scan(work, at, end, true)) >= 0) {
      if (sc.data(work) < 1) continue
      if (only && !kept && !only(row)) { row++; continue }
      if (!reader.read(work, sc) || !put(X, m * d)) { if (!kept) throw lost(); continue }
      if (only && kept && !only(row)) { row++; continue }
      if (y) y[m] = reader.answer[0]
      m++; row++
    }
    return { m, rows: row - first }
  }
  // neighbours in the file are read in one go
  const stretches = (list) => { const s = []; for (const b of list) { const l = s[s.length - 1]; if (l && blocks[l[l.length - 1]] + 1 === blocks[b]) l.push(b); else s.push([b]) } return s }
  const load = (want) => {
    const key = `${want.pass}/${want.part}/${want.mix ? 1 : 0}`
    if (ahead?.key === key) { const a = ahead; ahead = null; return a }
    const list = stretches(spots(want)), ends = list.map((s) => { const last = blocks[s[s.length - 1]]; return [marks[blocks[s[0]]], last + 1 < marks.length ? marks[last + 1] : blob.size] })
    const bytes = ends.reduce((a, [p, q]) => a + q - p, 0), parts2 = Promise.all(ends.map(([p, q]) => bytesOf(blob, p, q)))
    parts2.catch(() => {})
    const size2 = list.reduce((a, s) => a + s.reduce((c, b) => c + (kept ? kept[blocks[b]] : Math.min(every, table.n - blocks[b] * every)), 0), 0)
    source.onPiece?.({ pass: want.pass, number: want.part, rows: size2, bytes, state: 'reading' })
    parts2.then(() => source.onPiece?.({ pass: want.pass, number: want.part, rows: size2, bytes, state: 'ready' }), () => {})
    return { key, list, parts: parts2, bytes, rows: size2 }
  }
  const source = {
    kind: 'file', far: false, recipe: made, notes, survey: table, settled: now, onPiece: null,
    // the columns that are used, for a form in which somebody types own values: { name, at, kind, classes?, min, max }
    used: made.columns.map((c) => {
      const { min, max } = table.columns[c.at], classes = c.kind === 'class'
      return { name: c.name, at: c.at, kind: c.kind, ...(classes ? { classes: c.classes } : {}), min: classes ? null : min, max: classes ? null : max }
    }),
    info: { id: 'file', title: table.name, rows: used, parts, d, size, bytes: blob.size - marks[0], classes: out.classes, columns: out.columns, target: out.target, stats },
    async next({ pass, part, mix = false, soon = null, seed: chance = 1, only = null }) {
      const now2 = load({ pass, part, mix, seed: chance })
      const bytes = await now2.parts
      if (soon) ahead = load({ ...soon, mix, seed: chance })
      X ??= new Float64Array(size * d); y ??= made.target ? new Float64Array(size) : null
      const spans = []
      let m = 0
      now2.list.forEach((s, i) => {
        const first = before[s[0]], got = fill(wideText ? wideText(bytes[i]) : bytes[i], m, first, only), want = s.reduce((a, b) => a + (kept ? kept[blocks[b]] : Math.min(every, table.n - blocks[b] * every)), 0)
        if (got.rows !== want) throw lost()
        bytes[i] = null; m = got.m; spans.push([first, got.rows])
      })
      return { X, y, n: m, spans: only ? null : spans, picked: only !== null, rows: now2.rows, bytes: now2.bytes }
    },
    held: () => (X?.byteLength ?? 0) + (y?.byteLength ?? 0) + work.length + (ahead?.bytes ?? 0),
    rest() { ahead = null },
    // the fair sample of the survey as numbers: { X, y, n, number: the places of the rows in the file }
    sample(most = Infinity) {
      const { number, raw, at: places } = table.sample, all = number.length, step = Math.max(1, all / Math.min(most, all)), room2 = Math.min(all, most === Infinity ? all : most)
      const A = new Float64Array(room2 * d), b = made.target ? new Float64Array(room2) : null, where = new Float64Array(room2)
      let n = 0
      for (let k = 0; k < room2; k++) {
        const i = Math.floor(k * step), row = raw.subarray(places[i], places[i + 1])
        room(row)
        if (sc.scan(work, 0, row.length, true) < 0 || sc.data(work) < 1 || !reader.read(work, sc) || !put(A, n * d)) continue
        if (b) b[n] = reader.answer[0]
        where[n++] = number[i]
      }
      return { X: A.subarray(0, n * d), y: b?.subarray(0, n) ?? null, n, number: where.subarray(0, n) }
    },
    look: () => source.sample(2000),
  }
  return source
}

// ── rows that are made on the spot, and rows in memory ──
/** The sets that can be made at any size, with the most rows before their chance repeats. */
export const LARGE = { 'line-large': 1e8, 'moons-large': 1e8, 'blobs-large': 1e8, 'mixture-large': 1e8 }
/** bytes: how large the rows would be as numbers of 8 bytes. rows: how many, if that is given instead. */
export async function openMade({ id, rows = null, bytes = 1e9, seed = 1, noise } = {}, { pieceBytes = PIECE.bytes } = {}) {
  const [{ makePart }, { setOf }] = await Promise.all([import('./made.js'), import('./index.js')]), set = setOf(id)
  if (!set || !LARGE[id]) throw friendly('This set can\'t be made in any size.', 'SET')
  const part = makePart(id, { seed, noise: noise ?? set.noise }), { d, columns, target, classes } = part
  const n = Math.max(1000, Math.min(LARGE[id], Math.round(rows ?? bytes / (8 * (d + 1)))))
  const size = Math.max(GROUP, Math.min(PIECE.rows, Math.floor(pieceBytes / (4 * (d + 1))))), every = size >> 4, blocks = Math.ceil(n / every), group = GROUP, spots = blocksOf(blocks, group)
  const row = new Float64Array(d), make = (from, to, X, y, m) => { for (let i = from; i < to; i++, m++) { y[m] = part.put(i, row); for (let j = 0, o = m * d; j < d; j++) X[o + j] = row[j] } return m }
  // every row comes from the same chance, so the first ones are as fair a sample as any
  const few = Math.min(n, 50000), X0 = new Float64Array(few * d), y0 = new Float64Array(few)
  make(0, few, X0, y0, 0)
  const { stats } = rowsSource({ X: X0, y: y0, n: few, d, classes, columns, target }).info, most = few
  if (few < n) { stats.n = n; stats.from = few; if (stats.classes) stats.classes = stats.classes.map((k) => Math.round((k * n) / few)) }
  let X = null, y = null
  const source = {
    kind: 'made', far: false, onPiece: null,
    info: { id, title: set.title, rows: n, parts: Math.ceil(blocks / group), d, size: every * group, bytes: n * (d + 1) * 8, classes, columns, target, stats },
    async next({ pass, part: p, mix = false, seed: chance = 1 }) {
      X ??= new Float64Array(every * group * d); y ??= new Float64Array(every * group)
      const spans = []
      let m = 0
      for (const b of spots({ pass, part: p, mix, seed: chance })) { const from = b * every, to = Math.min(n, from + every); spans.push([from, to - from]); m = make(from, to, X, y, m) }
      return { X, y, n: m, spans, bytes: m * (d + 1) * 8 }
    },
    held: () => (X?.byteLength ?? 0) + (y?.byteLength ?? 0),
    sample: (want = Infinity) => { const k = Math.min(want, most); return { X: X0.subarray(0, k * d), y: y0.subarray(0, k), n: k, number: Float64Array.from({ length: k }, (_, i) => i) } },
    look: () => source.sample(2000),
    print: async () => ({ size: 0, modified: 0, sum: await sumOf(new TextEncoder().encode(JSON.stringify(['made', id, n, seed, noise ?? null]))) }),
  }
  return source
}
/** A data set in memory (shape.js) in pieces. */
export const openRows = (data, options) => rowsSource(data, options)
/** Whatever it is: { file, survey?, recipe? } | { made } | { data } → a source. */
export async function openFrom(from, more = {}) {
  if (from.made) return openMade(from.made, more)
  if (from.data) return openRows(from.data, {})
  return openFile(from.file, { survey: from.survey ?? null, recipe: from.recipe ?? null, settled: from.settled ?? null, asked: from.asked, ...more })
}
