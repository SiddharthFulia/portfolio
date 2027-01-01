// Files that are no text with a table in it: packed ones, workbooks, columns of numbers. Each of them becomes such a text once, a part at a time, and from
// there on everything is as with a CSV: the kinds of the columns, the notes, the marks, the pieces. Nothing of this is fetched before such a file comes.
//   open(blob, { name, part, most, control, onRead }) → plain, or null for a text with separators that only began like JSON
//     part     the name of one of several tables in the file. Without it the one that is most likely meant
//     most     bytes of text to stop after: enough for a look at a large file
//     onRead   how many bytes of the file were used up
//     separator  chosen by hand: then a text is no JSON, whatever it looks like
//     disk     true: what is large may lie in a file of the browser until drop() is called
//   plain { blob, name, format, how, notes, tables, part, whole, total, rows, drop(), place }
//     how      for tables whose form is known: { header, names, width }. null: it is found out as with any text
//     ask      what is known of it, in the words that sniff() takes: { separator, decimal }. width: it has at least so many columns. loose: a row may end early
//     tables   the names of all tables, when there are several. part: the one that this is
//     whole    false when it was cut at `most`. Then total: about so many bytes there would be, and rows: so many rows, if the file says it
import { friendly } from '../limits.js'
import { encodingOf, jsonIn, noJson, packedAs } from '../reading.js'
import { MB, bytesOf, understood } from './source.js'
import { unpack } from './inflate.js'
import { entriesOf } from './zip.js'
import { makeStore } from './store.js'

const BEHIND = ' › '              // "book.xlsx › Sheet 2": a table in a file in a file
const DEEP = 3
const end = (name) => name.slice(name.lastIndexOf('/') + 1)

export async function open(blob, options) { try { return await look(blob, options, 0) } catch (e) { throw understood(e) } }

async function look(blob, options, deep) {
  if (deep > DEEP) throw friendly('This file is packed several times over. Unpack it on your device, then import the table that comes out.', 'PACKED')
  const sort = packedAs(await bytesOf(blob, 0, 16))
  if (!sort) return readJson(blob, options)
  if (sort === 'gzip') {
    let used = 0
    const last = await bytesOf(blob, blob.size - 4, blob.size), said = new DataView(last.buffer).getUint32(0, true)
    // how large it is unpacked: the last bytes say it for a file of one part, but only up to 4 GB
    const guess = (size) => { const about = (size / Math.max(1, used)) * blob.size, exact = said + Math.max(0, Math.round((about - said) / 2 ** 32)) * 2 ** 32; return exact > about / 2 && exact < about * 2 ? exact : about }
    const parts = (onRead) => { used = 0; return unpack(blob, 'gzip', { ...options, onRead: (n) => { used += n; onRead(n) }, size: options.most < 8 * MB ? MB / 4 : MB }) }
    return settle(parts, { ...options, name: String(options.name ?? '').replace(/\.gz$/i, ''), packed: blob.size, guess }, deep)
  }
  if (sort === 'parquet') { const { parquet } = await import('./parquet.js'); return parquet(blob, options) }
  if (sort === 'npy') { const { npy } = await import('./numpy.js'); return npy(blob, options) }
  return archive(blob, await entriesOf(blob), options, deep)
}

/** null: it only began like JSON. */
async function readJson(blob, options) {
  const { json } = await import('./json.js')
  try { return await json(blob, options) } catch (e) { if (noJson(e, await bytesOf(blob, 0, 64), options.name)) return null; throw e }
}
const DENSE = 3                    // JSON has about so many times the bytes of the same table as CSV

/** The unpacked bytes: a text is kept as the table, anything else is opened in its turn. parts(onRead) begins to unpack. all: a table that is cut is of no use */
async function settle(parts, { packed, guess, ...options }, deep, all = false) {
  const { name, most = Infinity } = options, store = makeStore(options), limit = Math.max(512 * MB, packed * 100)
  let sort, whole = true, json = false, cut = most, read = 0
  const half = (n) => { read += n; options.onRead?.(json ? Math.ceil(n / 2) : n) }              // JSON is gone over once more when it is unpacked
  try {
    for await (const p of fromHead(parts(half))) {
      if (sort === undefined) {
        sort = packedAs(p)
        json = !sort && !options.separator && jsonIn(p, name)
        cut = sort || (json && all) ? Infinity : json ? most * DENSE : most
        if (!sort) { if (isTar(p)) throw friendly('This is a tar archive. Unpack it on your device, then import the table that comes out.', 'PACKED'); encodingOf(p, name, false) }     // what is no table is refused before all of it is unpacked
      }
      if (store.size + p.length > cut) { await store.write(p.subarray(0, cut - store.size)); whole = false; break }
      if (store.size + p.length > limit) throw friendly('Unpacked, this file would be more than a hundred times as large. That is no ordinary table, so it was not read any further.', 'BOMB')
      await store.write(p)
    }
    const { size } = store, blob = await store.done()
    if (json) {
      let plain
      try { plain = await readJson(blob, { ...options, cut: !whole, onRead: (n, rows) => options.onRead?.(Math.round(((n / size) * read) / 2), rows) }) } catch (e) {
        if (e.code === 'more') { await store.drop(); return settle(parts, { packed, guess, ...options }, deep, true) }
        throw e
      }
      if (plain) { await store.drop(); return whole ? plain : { ...plain, total: plain.total * Math.max(1, guess(size) / size) } }
    }
    if (!sort) return { blob, name, format: 'csv', how: null, notes: [], tables: null, part: null, whole, total: whole ? size : Math.max(size, guess(size)), drop: store.drop, place: store.place }
    const plain = await look(blob, { ...options, onRead: null }, deep + 1)
    if (plain.blob === blob) return plain
    // what it was made from may still be read as a part of `plain`, or is not needed any more
    const { drop } = plain
    return { ...plain, drop: async () => { await drop?.(); await store.drop() } }
  } catch (e) { await store.drop(); throw e }
}
/** The first part is at least 64 KB long, unless there is less. */
async function* fromHead(parts) {
  let first = []
  for await (const p of parts) {
    if (!first) { yield p; continue }
    first.push(p)
    if (first.reduce((a, b) => a + b.length, 0) >= 65536) { yield joined(first); first = null }
  }
  if (first?.length) yield joined(first)
}
function joined(list) { if (list.length === 1) return list[0]; const out = new Uint8Array(list.reduce((a, b) => a + b.length, 0)); let at = 0; for (const p of list) { out.set(p, at); at += p.length } return out }
const isTar = (b) => b.length > 262 && String.fromCharCode(...b.subarray(257, 262)) === 'ustar'

const TABLE = /\.(?:csv|tsv|tab|txt|dat|data|json|jsonl|ndjson|geojson|xlsx|xlsm|parquet|pq|npy|npz)(?:\.gz)?$/i, NEVER = /\.(?:png|jpe?g|gif|webp|svg|bmp|tiff?|ico|pdf|docx?|pptx?|html?|css|js|ts|py|r|ipynb|md|rst|xml|ya?ml|toml|exe|dll|so|mp[34]|wav|mov|avi|ttf|woff2?|sqlite|db|pkl|h5|hdf5|names|tar|7z|rar|bz2|xz)$/i
const WORDS = /(?:^|[/_. -])(?:read[_ -]?me|licen[cs]e|notice|citation|changelog)[^/]*\.txt$/i
const LESS = /(?:^|[/_. -])(?:read[_ -]?me|licen[cs]e|notice|citation|about|index|test|sample|example|submission|description|metadata)/i

const textOf = async (entry, { control }) => { const all = []; for await (const p of entry.parts({ control })) all.push(p); return new Blob(all).text() }

/** A zip: the one table in it, or the one that is most likely meant. The names of the others go along. */
async function archive(blob, entries, options, deep) {
  const has = (name) => entries.some((e) => e.name.toLowerCase().replaceAll('\\', '/') === name), types = entries.find((e) => e.name.toLowerCase() === '[content_types].xml')
  if (has('xl/workbook.bin')) throw friendly('This is a binary Excel file (.xlsb). In Excel choose "Save as" and the type "Excel Workbook (.xlsx)", then import that file.', 'EXCEL')
  if (has('xl/workbook.xml') || (types && types.size < MB && /spreadsheetml\.sheet\.main|ms-excel\.sheet/.test(await textOf(types, options)))) { const { workbook } = await import('./xlsx.js'); return workbook(blob, entries, options) }
  if (has('content.xml') && has('mimetype')) throw friendly('This is a LibreOffice file. Choose "Save as" and the type "Text CSV", then import that file.', 'EXCEL')
  if (types) throw friendly('This is a file of Word or PowerPoint. Copy the table out of it and paste it here, or save it as CSV.', 'NOT_A_TABLE')
  const real = entries.filter((e) => e.size > 0 && !/^__MACOSX\/|(?:^|\/)\.[^/]*$|(?:^|\/)(?:thumbs\.db|desktop\.ini)$/i.test(e.name))
  if (real.length && real.every((e) => /\.npy$/i.test(e.name))) { const { npz } = await import('./numpy.js'); return npz(real, options) }
  let list = real.filter((e) => TABLE.test(e.name) && !WORDS.test(e.name))
  if (!list.length) list = real.filter((e) => TABLE.test(e.name))
  if (!list.length) list = real.filter((e) => !NEVER.test(e.name))
  if (!list.length) throw friendly(real.length ? 'There is no table in this zip. It can hold one as CSV, TSV, JSON or plain text.' : 'This zip is empty.', 'EMPTY')
  const wanted = options.part, asked = wanted ? list.find((e) => wanted === e.name || wanted.startsWith(e.name + BEHIND)) : null
  const taken = asked ?? list.reduce((a, b) => (LESS.test(a.name) !== LESS.test(b.name) ? (LESS.test(a.name) ? b : a) : b.size > a.size ? b : a))
  const inside = { ...options, name: end(taken.name), part: asked && wanted.length > taken.name.length ? wanted.slice(taken.name.length + BEHIND.length) : null }
  const bytes = taken.plain ? await taken.blob() : null, begin = bytes && await bytesOf(bytes, 0, 64), text = begin && !packedAs(begin), json = text && !options.separator && jsonIn(begin, inside.name) ? await readJson(bytes, inside) : null
  const plain = json ?? (text
    ? { blob: bytes, name: inside.name, format: 'csv', how: null, notes: [], tables: null, part: null, whole: true, total: bytes.size }       // it is not packed at all
    : bytes ? await look(bytes, inside, deep + 1) : await settle((onRead) => taken.parts({ ...options, onRead }), { ...inside, packed: taken.packed, guess: () => taken.size }, deep))
  const tables = list.flatMap((e) => (e === taken && plain.tables ? plain.tables.map((t) => e.name + BEHIND + t) : [e.name])).slice(0, 500)
  if (tables.length < 2) return plain
  const part = taken.name + (plain.part ? BEHIND + plain.part : '')
  return { ...plain, tables, part, notes: [`There are ${tables.length} tables in this file. This is "${part.slice(0, 120)}".`, ...plain.notes] }
}
