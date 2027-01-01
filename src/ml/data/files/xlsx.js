// A workbook of Excel (.xlsx, a zip with XML inside) as a text, one sheet of it. The XML of a sheet can have a gigabyte, so it goes through as bytes, a part
// at a time, and no cell ever becomes an object. Numbers, texts, dates, true and false, and of a formula the result that Excel kept.
import { LIMITS, friendly, many } from '../limits.js'
import { plainNumber } from '../bytes.js'
import { MB, damaged } from './source.js'
import { makeRows } from './rows.js'
import { makeStore } from './store.js'

const LT = 60, GT = 62, SLASH = 47, SPACE = 32, AMP = 38, V = 118, T = 116
const decoder = new TextDecoder(), coder = new TextEncoder()
const count = (n, one, more = `${one}s`) => `${many(n)} ${n === 1 ? one : more}`
const broken = () => damaged('workbook')

// ── the small parts: which sheets there are, and which number formats show a date ──
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'' }
const words = (s) => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, x, d, n) => (n ? NAMED[n] ?? all : String.fromCodePoint(Math.min(0x10ffff, x ? parseInt(x, 16) : Number(d))))).replace(/_x([\dA-F]{4})_/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
const attr = (tag, name) => { const m = new RegExp(`(?:^|\\s)(?:[\\w.-]+:)?${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`).exec(tag); return m ? words(m[1] ?? m[2]) : null }
const each = (xml, name) => Array.from(xml.matchAll(new RegExp(`<(?:[\\w.-]+:)?${name}(?=[\\s/>])((?:[^>"']|"[^"]*"|'[^']*')*)>`, 'g')), (m) => m[1])
const whole = async (entry, control) => { const out = []; let n = 0; for await (const p of entry.parts({ control })) { out.push(p); if ((n += p.length) > 64 * MB) throw broken() } return new Blob(out).text() }

// How a number is shown: 1 as a date, 2 as a time of day, 3 as a span of hours, 0 as a number. Only the first part of a format counts, and only outside of quotes
const TIMES = new Set([18, 19, 20, 21, 32, 33, 34, 35, 45, 47, 55, 56])
export function shown(id, code) {
  if (code === undefined) return id === 46 ? 3 : TIMES.has(id) ? 2 : (id > 13 && id < 23) || (id > 26 && id < 37) || (id > 49 && id < 59) ? 1 : 0
  const f = code.split(';')[0].replace(/"[^"]*"|\\.|_.|\*./g, '').toLowerCase(), bare = f.replace(/\[[^\]]*\]/g, '').replace(/general|[ap]m?\/[ap]m?/g, '')
  if (/\[(?:h+|m+|s+)\]/.test(f)) return 3
  return /[yd]/.test(bare) || (/m/.test(bare) && !/[hs]/.test(bare)) ? 1 : /[hs]/.test(bare) ? 2 : 0
}

async function bookOf(entries, control) {
  const files = new Map(entries.map((e) => [e.name.replaceAll('\\', '/').toLowerCase(), e])), get = (path) => files.get(path.replace(/^\//, '').toLowerCase()), text = async (path) => (get(path) ? whole(get(path), control) : '')
  const first = each(await text('_rels/.rels'), 'Relationship').find((t) => /\/officeDocument$/.test(attr(t, 'Type') ?? '')), to = first && attr(first, 'Target'), at = to && get(to) ? to.replace(/^\//, '') : 'xl/workbook.xml'
  const folder = at.slice(0, at.lastIndexOf('/') + 1), book = await text(at)
  if (!book) throw broken()
  // "worksheets/sheet1.xml", "/xl/worksheets/sheet1.xml" or "../sheet1.xml"
  const place = (path) => { const out = []; for (const p of (path[0] === '/' ? path : folder + path).split('/')) if (p === '..') out.pop(); else if (p && p !== '.') out.push(p); const plain = out.join('/'); if (get(plain)) return plain; try { return decodeURIComponent(plain) } catch { return plain } }
  const links = new Map(each(await text(`${folder}_rels/${at.slice(folder.length)}.rels`), 'Relationship').map((t) => [attr(t, 'Id'), { to: place(attr(t, 'Target') ?? ''), type: attr(t, 'Type') ?? '' }]))
  const byType = (type) => [...links.values()].find((l) => l.type.endsWith(`/${type}`))?.to
  const styles = await text(byType('styles') ?? `${folder}styles.xml`), codes = new Map(each(styles, 'numFmt').map((t) => [Number(attr(t, 'numFmtId')), attr(t, 'formatCode') ?? '']))
  const used = /<(?:[\w.-]+:)?cellXfs[\s>][\s\S]*?<\/(?:[\w.-]+:)?cellXfs>/.exec(styles)?.[0] ?? ''
  const known = new Map(), kind = (id) => { if (!known.has(id)) known.set(id, shown(id, codes.get(id))); return known.get(id) }
  return {
    sheets: each(book, 'sheet').map((t) => { const link = links.get(attr(t, 'id')); return { name: attr(t, 'name') ?? 'Sheet', hidden: /hidden/i.test(attr(t, 'state') ?? ''), entry: link && /\/worksheet$/.test(link.type) ? get(link.to) : null } }).filter((s) => s.entry),
    strings: get(byType('sharedStrings') ?? `${folder}sharedStrings.xml`) ?? null,
    kinds: Uint8Array.from(each(used, 'xf'), (t) => kind(Number(attr(t, 'numFmtId') ?? 0))),
    from1904: /^(?:1|true)$/i.test(attr(each(book, 'workbookPr')[0] ?? '', 'date1904') ?? ''),
  }
}

// ── bytes that are fed in, and walked over as far as they go ──
// walk.step(buf, from, end, last) works through them and gives the place it got to: what is left waits for the next bytes. walk.waits: something it needs first.
// After `end` come 16 zeros, so that a look at the next few letters never sees old ones.
async function* through(parts, walk) {
  let buf = new Uint8Array(2 * MB), from = 0, end = 0, begun = false
  const go = async (last) => { for (;;) { from = walk.step(buf, from, end, last); if (!walk.waits) return; const wait = walk.waits; walk.waits = null; await wait() } }
  for await (const p of parts) {
    if (!begun) { begun = true; if ((p[0] === 0xff && p[1] === 0xfe) || (p[0] === 0xfe && p[1] === 0xff)) throw friendly('This workbook is written in an unusual way. Open it in Excel, save it once more, then import it again.', 'EXCEL') }
    const left = end - from
    if (end + p.length + 16 > buf.length) {
      if (left > 48 * MB) throw broken()
      if (left + p.length + 16 > buf.length / 2) { const big = new Uint8Array(2 * (left + p.length + 16)); big.set(buf.subarray(from, end)); buf = big } else buf.copyWithin(0, from, end)
      from = 0; end = left
    }
    buf.set(p, end); end += p.length; buf.fill(0, end, end + 16)
    await go(false)
    yield
    if (walk.over) return
  }
  await go(true)
}
// the place behind the > of the tag that begins at p, or -1 when it is not all there. A > may stand in the quotes of an attribute
function behind(b, p, end) {
  for (; p < end; p++) { const c = b[p]; if (c === GT) return p + 1; if (c === 34 || c === 39) { p++; while (p < end && b[p] !== c) p++ } }
  return -1
}
const gap = (c) => c === SPACE || c === GT || c === SLASH || (c > 8 && c < 14)
const named = (b, k, name) => { for (let i = 0; i < name.length; i++) if (b[k + i] !== name.charCodeAt(i)) return false; return gap(b[k + name.length]) }
// how many letters stand before the names of the tags: <x:row> has 2
function prefixOf(b, p, end) {
  for (let i = p; i < end; i++) if (b[i] === LT && b[i + 1] !== 63 && b[i + 1] !== 33) { for (let k = i + 1; k < end && !gap(b[k]); k++) if (b[k] === 58) return k - i; return 0 }
  return 0
}
const clean = (b, a, z) => { for (let i = a; i < z; i++) if (b[i] === AMP || b[i] === 13 || (b[i] === 95 && b[i + 1] === 120)) return coder.encode(words(decoder.decode(b.subarray(a, z)).replace(/\r\n?/g, '\n'))); return b.subarray(a, z) }
const joined = (list) => { if (list.length === 1) return list[0]; const out = new Uint8Array(list.reduce((a, x) => a + x.length, 0)); let at = 0; for (const x of list) { out.set(x, at); at += x.length } return out }
/** The text in <si> or <is> from p on: its pieces, without how it is spoken (<rPh>, in Japanese). → the place behind the closing tag, -1 when it is not all there. */
function textOf(b, p, end, pre, shut, out) {
  let sounds = false
  for (;;) {
    while (p < end && b[p] !== LT) p++
    const q = behind(b, p, end)
    if (q < 0) return -1
    const close = b[p + 1] === SLASH, k = p + (close ? 2 : 1) + pre
    if (close && named(b, k, shut)) return q
    if (b[k] === T && gap(b[k + 1]) && !close && b[q - 2] !== SLASH) {
      let z = q
      while (z < end && b[z] !== LT) z++
      if (z >= end) return -1
      if (!sounds && z > q) out.push(clean(b, q, z))
      p = z
    } else { if (named(b, k, 'rPh') && b[q - 2] !== SLASH) sounds = !close; p = q }
  }
}

// ── the texts that many cells share, in the order of their numbers. Only read as far as they are needed ──
function makeStrings(entry, options) {
  const BLOCK = 8 * MB, blocks = []
  let from = new Float64Array(65536), long = new Uint32Array(65536), n = 0, at = BLOCK, lane = null, done = !entry, pre = -1
  const keep = (bytes) => {
    const size = bytes.length
    if (at + size >= BLOCK) { if (blocks.length > 180) throw friendly('This workbook holds more than 1.4 GB of texts. Save the sheet as CSV, then it can be read at any size.', 'MEMORY'); blocks.push(new Uint8Array(Math.max(BLOCK, size))); at = 0 }
    if (n === from.length) { const f = new Float64Array(2 * n), l = new Uint32Array(2 * n); f.set(from); l.set(long); from = f; long = l }
    blocks[blocks.length - 1].set(bytes, at)
    from[n] = (blocks.length - 1) * BLOCK + at; long[n++] = size; at += size
  }
  const none = new Uint8Array(0), walk = {
    waits: null, over: false,
    step(b, p, end, last) {
      if (pre < 0) pre = prefixOf(b, p, end)
      for (;;) {
        while (p < end && b[p] !== LT) p++
        if (p + pre + 8 > end && !last) return p
        const q = behind(b, p, end)
        if (q < 0) return p
        if (named(b, p + 1 + pre, 'si')) {
          const pieces = []
          let z = q
          if (b[q - 2] !== SLASH) { z = textOf(b, q, end, pre, 'si', pieces); if (z < 0) return p }
          keep(pieces.length ? joined(pieces) : none)
          p = z
        } else p = q
      }
    },
  }
  return {
    /** Is text i there? If not, upTo(i) reads on. */
    has: (i) => i < n || done,
    async upTo(i) { lane ??= through(entry.parts(options), walk); while (n <= i && !done) done = (await lane.next()).done === true },
    write(to, i) { if (!(i < n)) return false; const k = Math.floor(from[i] / BLOCK), a = from[i] - k * BLOCK; to.raw(blocks[k], a, a + long[i]); return true },
    close: () => { lane?.return().catch(() => {}) },
  }
}

// ── one sheet ──
const EARLY = 1000                        // from so many rows it is seen in which column the table begins
function makeSheet({ to, strings, kinds, from1904 }) {
  const base = from1904 ? -24107 : -25569
  let pre = -1, row = 0, before = -1, column = -1, open = false, early = [], first = Infinity, wide = 0, inData = false
  const seen = { gaps: 0, left: 0, hours: 0, formulas: 0, errors: 0, hidden: 0, merged: 0, closed: false, width: 0 }
  const reach = (col) => {                                                       // the empty cells before this one
    if (col > 16383) throw broken()
    const shift = early ? 0 : first
    if (col < shift) { seen.left++; return false }
    if (col < to.cells + shift) return false                                     // the same cell twice
    if (col - (early ? Math.min(first, col) : first) >= LIMITS.columns) throw friendly(`This table has more than ${many(LIMITS.columns)} columns. That is the most that can be read.`, 'COLUMNS')
    if (early && col < first) first = col
    to.upTo(col - shift)
    return true
  }
  const settle = () => {
    const rows = early, width = rows.reduce((a, r) => Math.max(a, r.cells), 0) - first
    early = null; wide = width
    for (const r of rows) { to.paste(r, first); to.upTo(width); to.end() }
  }
  const endRow = () => {
    open = false
    if (!to.cells) return
    if (before >= 0) seen.gaps += Math.max(0, row - before - 1)
    before = row
    if (early) { early.push(to.cut()); if (early.length >= EARLY) settle(); return }
    wide = Math.max(wide, to.cells)
    to.end()
  }
  const number = (b, a, z) => { const v = plainNumber(b, a, z, 46); return v === undefined ? Number(decoder.decode(b.subarray(a, z))) : v }
  const dated = (v, kind) => {
    if (!(v >= 0 && v < 2958466)) { to.number(v); return }                       // Excel shows no date for it either
    if (kind === 3 || (kind === 2 && v < 1)) { seen.hours++; to.number(Math.round(v * 86400) / 3600) } else to.day(v + base + (v < 60 && !from1904 ? 1 : 0))      // for Excel 1900 had a 29 February
  }
  // <c r="B7" s="3" t="s"><f>…</f><v>12</v></c> from p on, q behind its name. → the place behind it, -1 when it is not all there, -2 when a text is needed first
  const cell = (b, p, end) => {
    let col = -1, style = 0, type = 0, more = 0
    for (;;) {                                                                   // its attributes
      let c = b[p]
      while (c === SPACE || (c > 8 && c < 14)) c = b[++p]
      if (c === GT) { p++; break }
      if (c === SLASH) { column = col < 0 ? column + 1 : col; return p + 2 <= end ? p + 2 : -1 }
      const name = c, one = b[p + 1]
      while (p < end && b[p] !== 61) p++
      let q = p + 1
      while (q < end && b[q] !== 34 && b[q] !== 39) q++
      const mark = b[q], a = ++q
      while (q < end && b[q] !== mark) q++
      if (q >= end) return -1
      if (one === 61 || gap(one)) {
        if (name === 114) { col = 0; for (let i = a; i < q; i++) { const l = b[i] & 0xdf; if (l > 64 && l < 91) col = col * 26 + l - 64; else break } col-- } else if (name === 115) for (let i = a; i < q; i++) style = style * 10 + b[i] - 48
        else if (name === T) { type = b[a]; more = b[a + 1] === T ? 1 : 0 }       // s, b, e, d, n, and 1: str, inlineStr has the i
      }
      p = q + 1
    }
    if (col < 0) col = column + 1
    let va = 0, vz = 0, formula = false, pieces = null
    for (;;) {
      while (p < end && b[p] !== LT) p++
      if (p + pre + 6 > end) { if (p + pre + 4 > end) return -1 }
      const close = b[p + 1] === SLASH, k = p + (close ? 2 : 1) + pre, c = b[k], q = behind(b, p, end)
      if (q < 0) return -1
      if (close) { if (c === 99 && gap(b[k + 1])) { p = q; break } p = q; continue }
      const empty = b[q - 2] === SLASH
      if (c === V && gap(b[k + 1]) && !empty) {
        let z = q
        while (z < end && b[z] !== LT) z++
        if (z >= end) return -1
        va = q; vz = z; p = z
      } else if (c === 102 && gap(b[k + 1])) { formula = true; p = q } else if (c === 105 && named(b, k, 'is') && !empty) { pieces = []; p = textOf(b, q, end, pre, 'is', pieces); if (p < 0) return -1 } else p = q
    }
    while (va < vz && b[va] <= SPACE) va++
    if (pieces) { if (pieces.length && reach(col)) { const t = joined(pieces); to.raw(t, 0, t.length) } } else if (va === vz) { if (formula && !(type === 115 && more)) seen.formulas++ } else if (type === 115 && !more) {
      let i = 0
      for (let k = va; k < vz; k++) if (b[k] > 47 && b[k] < 58) i = i * 10 + b[k] - 48
      if (!strings.has(i)) { me.waits = () => strings.upTo(i); return -2 }
      if (reach(col) && !strings.write(to, i)) throw broken()
    } else if (type === 115) { const t = clean(b, va, vz); if (t.length && reach(col)) to.raw(t, 0, t.length) } else if (type === 98) { if (reach(col)) to.flag(b[va] === 49 || b[va] === T) } else if (type === 101) seen.errors++
    else if (type === 100) { const t = decoder.decode(b.subarray(va, vz)), at = Date.parse(/[zZ]$|T.*[+-]\d\d:?\d\d$/.test(t) ? t : t.includes('T') ? `${t}Z` : t); if (reach(col)) { if (at === at) to.day(at / 86400000); else to.text(t) } } else {
      const kind = style < kinds.length ? kinds[style] : 0
      while (vz > va && b[vz - 1] <= SPACE) vz--
      if (reach(col)) { if (kind) { const v = number(b, va, vz); if (v === v) dated(v, kind); else to.raw(b, va, vz) } else to.raw(b, va, vz) }
    }
    column = col
    return p
  }
  const me = {
    waits: null, over: false, seen,
    get rows() { return early ? early.length : to.rows },
    step(b, p, end, last) {
      if (pre < 0) pre = prefixOf(b, p, end)
      for (;;) {
        while (p < end && b[p] !== LT) p++
        if (p + pre + 12 > end && (!last || p >= end)) return p
        const c = b[p + 1 + pre]
        if (inData && c === 99 && gap(b[p + 2 + pre])) {                          // <c
          const q = cell(b, p + 2 + pre, end)
          if (q < 0) return p
          p = q
          continue
        }
        const q = behind(b, p, end)
        if (q < 0) return p
        const close = b[p + 1] === SLASH, k = p + (close ? 2 : 1) + pre, empty = b[q - 2] === SLASH
        if (b[k] === 114 && named(b, k, 'row') && inData) {
          if (open) endRow()
          if (!close) {
            const tag = decoder.decode(b.subarray(k + 3, q - 1)), r = /\sr\s*=\s*["'](\d+)/.exec(tag)
            row = r ? Number(r[1]) : row + 1
            if (/\shidden\s*=\s*["'](?:1|true)/.test(tag)) seen.hidden++
            column = -1; open = !empty
          }
        } else if (b[k] === 115 && named(b, k, 'sheetData')) {
          if (close || empty) { if (open) endRow(); inData = false; seen.closed = true } else inData = true
        } else if (b[k] === 109 && named(b, k, 'mergeCell') && !close) seen.merged++
        p = q
        if (!early && to.full) { me.waits = () => to.flush(); return p }
      }
    },
    end(whole) { if (open && !whole) to.cut(); else if (open) endRow(); if (early) settle(); seen.width = wide },
  }
  return me
}

/** A sheet as a text, see index.js. */
export async function workbook(blob, entries, options) {
  const { control, most = Infinity, part } = options, book = await bookOf(entries, control), { sheets } = book
  if (!sheets.length) throw friendly('There is no sheet with cells in this workbook.', 'EMPTY')
  // two sheets never have the same name, but a broken file may say so
  const order = [...sheets].sort((a, b) => a.hidden - b.hidden), wanted = part ? sheets.find((s) => s.name === part) : null, tries = wanted ? [wanted] : order
  for (const sheet of tries) {
    const out = await one(blob, sheet, book, options, most)
    if (!out) continue
    const hidden = sheets.filter((s) => s.hidden).length, notes = []
    if (sheets.length > 1) notes.push(`There are ${many(sheets.length)} sheets in this workbook${hidden ? `, ${hidden === 1 ? 'one' : many(hidden)} of them hidden` : ''}. This is "${sheet.name.slice(0, 60)}".`)
    return { ...out, tables: sheets.length > 1 ? sheets.map((s) => s.name) : null, part: sheets.length > 1 ? sheet.name : null, notes: [...notes, ...out.notes] }
  }
  throw friendly(wanted ? `There is nothing in the sheet "${wanted.name.slice(0, 60)}".` : 'There is nothing in this workbook.', 'EMPTY')
}

async function one(blob, { name, entry }, book, options, most) {
  const { control } = options, store = makeStore(options), to = makeRows(store)
  if (entry.size > 4096 * MB && entry.size > 100 * entry.packed) throw friendly('Unpacked, this workbook would be more than a hundred times as large. That is no ordinary table, so it was not read any further.', 'BOMB')
  let used = 0
  const onRead = (n) => { used += n; options.onRead?.(n, me.rows) }, strings = makeStrings(book.strings, { control, onRead: (n) => options.onRead?.(n, me.rows) }), me = makeSheet({ to, strings, kinds: book.kinds, from1904: book.from1904 }), { seen } = me
  try {
    let whole = true
    for await (const _ of through(entry.parts({ control, onRead, size: most < 8 * MB ? MB / 8 : MB }), me)) if (to.size > most) { whole = false; break }
    me.end(whole)
    await to.flush()
    if (whole && !seen.closed) throw broken()
    if (!to.rows) { await store.drop(); return null }
    const notes = [], is = (n) => (n === 1 ? 'is' : 'are'), a = (n) => (n === 1 ? 'counts as a gap' : 'count as gaps')
    if (seen.gaps) notes.push(`${count(seen.gaps, 'row')} without any value ${is(seen.gaps)} left out.`)
    if (seen.hours) notes.push('Times of day and spans of time are read as hours: 13:30 is 13.5.')
    if (seen.formulas) notes.push(`${count(seen.formulas, 'formula')} ${seen.formulas === 1 ? 'was' : 'were'} saved without a result and ${a(seen.formulas)}. Open the file in Excel and save it once, then the results are in it.`)
    if (seen.errors) notes.push(`${count(seen.errors, 'cell')} ${seen.errors === 1 ? 'holds' : 'hold'} an error of Excel, such as #DIV/0!, and ${a(seen.errors)}.`)
    if (seen.merged) notes.push(`${count(seen.merged, 'area')} of merged cells: the value belongs to the first cell, the others are gaps.`)
    if (seen.hidden) notes.push(`${count(seen.hidden, 'hidden row')} ${is(seen.hidden)} read too.`)
    if (seen.left) notes.push(`${count(seen.left, 'cell')} to the left of the table ${is(seen.left)} left out.`)
    const { size } = store, text = await store.done()
    return { blob: text, name: options.name, format: 'xlsx', how: null, ask: { separator: ',', decimal: '.' }, loose: true, width: seen.width, notes, whole, total: whole ? size : Math.max(size, (size / Math.max(1, used)) * entry.packed), drop: store.drop, place: store.place }
  } catch (e) { await store.drop(); throw e } finally { strings.close() }
}
