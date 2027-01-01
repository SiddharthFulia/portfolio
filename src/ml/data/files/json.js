// JSON as a text with a table in it, a part at a time: a list of 200 MB never becomes one object. Where one row ends and the next begins is found in the
// bytes; what lies between goes to JSON.parse, a megabyte at once. Objects in a row get columns with dotted names.
// What is read: a list of objects, of lists or of values; one object in each line; columns as lists, or as objects with the same keys; names and data apart,
// as pandas writes it; objects by their keys; and all of these some levels down. Of several tables in one file each can be had by its name.
import { numberIn } from '../cells.js'
import { LIMITS, friendly, many } from '../limits.js'
import { encodingOf } from '../reading.js'
import { MB, bytesOf, goOn, partsOf } from './source.js'
import { makeRows } from './rows.js'
import { makeStore } from './store.js'
import { through } from './walk.js'

const QUOTE = 34, BACK = 92, COMMA = 44, COLON = 58, OPEN = 123, SHUT = 125, LIST = 91, END = 93
const NUMBER = 1, TEXT = 2, EMPTY = 4, OBJECT = 8, ARRAY = 16
const single = (kinds) => kinds > 0 && kinds < OBJECT, kindOf = (c) => (c === QUOTE ? TEXT : c === 110 ? EMPTY : NUMBER)
const ROW = 16 * MB, DEEP = 5, SHOWN = 200
const decoder = new TextDecoder('utf-8', { fatal: true })
const count = (n, one, more = `${one}s`) => `${many(n)} ${n === 1 ? one : more}`
const wrong = (say) => friendly(`This JSON can't be read${say ? `: ${say}` : ''}. Is it complete?`, 'JSON')
const ends = () => wrong('it ends in the middle')
const tooMany = () => friendly(`This table has more than ${many(LIMITS.columns)} columns. That is the most that can be read.`, 'COLUMNS')
const blank = (c) => c === 32 || (c > 8 && c < 14)
const marks = new Uint8Array(256)
for (const c of [QUOTE, OPEN, SHUT, LIST, END]) marks[c] = 1
const plain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

// the quote that ends a text, from behind the one that begins it. -1: it is not there yet
function closing(b, p, end) { while (p < end) { const c = b[p]; if (c === QUOTE) return p; p += c === BACK ? 2 : 1 } return -1 }

// ── where each value begins and ends. way 0: between commas, 1: "key": value between commas, 2: one after the other ──
function makeSplit(way, tell) {
  let size = 4096
  const me = {
    a: new Int32Array(size), z: new Int32Array(size), ka: new Int32Array(way === 1 ? size : 0), kz: new Int32Array(way === 1 ? size : 0), n: 0, shut: false, over: false, seen: 0, base: 0,
    step(b, p, end, last) {
      me.n = 0
      if (me.shut) { while (p < end && blank(b[p])) p++; if (p < end) throw wrong('something follows after its end'); return p }
      let good = p, start = -1, stop = -1, ka = -1, kz = -1, depth = 0
      const put = () => {
        if (start < 0 || (way === 1 && ka < 0)) throw wrong(`there is a mistake near letter ${many(me.base + p + 1)}`)
        if (me.n === size) { size *= 2; for (const k of way === 1 ? ['a', 'z', 'ka', 'kz'] : ['a', 'z']) { const big = new Int32Array(size); big.set(me[k]); me[k] = big } }
        me.a[me.n] = start; me.z[me.n] = stop
        if (way === 1) { me.ka[me.n] = ka; me.kz[me.n] = kz; ka = -1 }
        me.n++; start = -1
      }
      for (;;) {
        while (depth > 0) {                                                       // inside of a value only texts and brackets count
          while (p < end && marks[b[p]] === 0) p++
          if (p >= end) break
          const c = b[p++]
          if (c === QUOTE) { const q = closing(b, p, end); if (q < 0) { p = end; break } p = q + 1 } else if (c === OPEN || c === LIST) depth++; else if (--depth === 0) { stop = p; if (way === 2) { put(); good = p } }
        }
        while (p < end && blank(b[p])) p++
        if (p >= end) break
        const c = b[p]
        if (c === COMMA && way !== 2) { put(); p++; good = p; continue }
        if (c === (way === 1 ? SHUT : END) && way !== 2) { if (start >= 0) put(); me.shut = true; p++; if (!me.root) { me.over = true; end = p } good = p; while (good < end && blank(b[good])) good++; if (good < end) throw wrong('something follows after its end'); tell(b, me); me.seen += me.n; return good }
        if (c === COLON && way === 1 && ka < 0 && start >= 0) { ka = start; kz = stop; start = -1; p++; continue }
        if (start >= 0 || c === COMMA || c === COLON || c === SHUT || c === END) throw wrong(`there is a mistake near letter ${many(me.base + p + 1)}`)
        start = p
        if (c === OPEN || c === LIST) { depth = 1; p++; continue }
        if (c === QUOTE) { const q = closing(b, p + 1, end); if (q < 0) break; p = q + 1 } else { while (p < end && !blank(b[p]) && b[p] !== COMMA && b[p] !== COLON && b[p] !== SHUT && b[p] !== END) p++; if (p >= end && !last) break }
        stop = p
        if (way === 2) { put(); good = p }
      }
      if (last && !me.cut) { if (way !== 2) throw ends(); if (good < end) { let q = good; while (q < end && blank(b[q])) q++; if (q < end) throw friendly(`Row ${many(me.seen + me.n + 1)} of this file can't be read as JSON. Is it complete?`, 'JSON') } }
      tell(b, me); me.seen += me.n
      return good
    },
  }
  return me
}

// whole numbers of 16 digits and more would lose their last ones, and two numbers of accounts would be the same: they stay texts
const LONG = /[[,:\s]-?\d{16,}(?=[\s,}\]])/, TOKEN = /"[^"\\]*(?:\\.[^"\\]*)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g
// what Python writes and JSON does not know
const ODD = /"[^"\\]*(?:\\.[^"\\]*)*"|-?\b(?:NaN|Infinity)\b/g, KNOWN = { NaN: 'null', '-NaN': 'null', Infinity: '1e999', '-Infinity': '-1e999' }
function parsed(text) {
  if (LONG.test(text)) text = text.replace(TOKEN, (v) => (/^-?\d{16,}$/.test(v) ? `"${v}"` : v))
  try { return JSON.parse(text) } catch (e) { if (!/NaN|Infinity/.test(text)) throw e; return JSON.parse(text.replace(ODD, (v) => KNOWN[v] ?? v)) }
}
/** The values from a[i] to z[i], parsed at once. */
function valuesOf(b, a, z, n, way, seen) {
  if (!n) return []
  try {
    if (way === 0) return parsed(`[${decoder.decode(b.subarray(a[0], z[n - 1]))}]`)
    let size = n + 1
    for (let i = 0; i < n; i++) size += z[i] - a[i]
    const all = new Uint8Array(size)
    let at = 0
    for (let i = 0; i < n; i++) { all[at++] = i ? COMMA : LIST; all.set(b.subarray(a[i], z[i]), at); at += z[i] - a[i] }
    all[at] = END
    return parsed(decoder.decode(all))
  } catch (e) {
    if (!(e instanceof SyntaxError)) throw e
    let i = 0
    for (; i < n; i++) try { parsed(`[${decoder.decode(b.subarray(a[i], z[i]))}]`) } catch { break }
    throw way === 2 ? friendly(`Row ${many(seen + i + 1)} of this file can't be read as JSON. Is it complete?`, 'JSON') : wrong(`there is a mistake in entry ${many(seen + i + 1)}`)
  }
}
/** The values of a list (or an object, or of a whole file), batch after batch: { values, keys, marks }. marks: a number for each key, to compare them with others. */
async function* batches(blob, { from, to, way, root = false, cut = false, keys = false }, { control, onRead, size = MB }) {
  const out = []
  const split = makeSplit(way, (b, me) => {
    if (!me.n) return
    let marks = null
    if (way === 1) { marks = new Int32Array(me.n); for (let i = 0; i < me.n; i++) { let h = 7; for (let p = me.ka[i]; p < me.kz[i]; p++) h = (Math.imul(h, 31) + b[p]) | 0; marks[i] = h } }
    out.push({ values: valuesOf(b, me.a, me.z, me.n, way, me.seen), keys: keys ? valuesOf(b, me.ka, me.kz, me.n, 1, me.seen) : null, marks })
  })
  Object.assign(split, { root, cut, base: from })
  const tooLong = () => (way === 2 ? friendly(`Row ${many(split.seen + 1)} of this file can't be read as JSON, or it is longer than 16 million letters. Is it complete?`, 'JSON') : friendly(`Entry ${many(split.seen + 1)} of this JSON is longer than 16 million letters. This is not a table with one row in each entry.`, 'JSON'))
  for await (const _ of through(partsOf(blob.slice(from, to), { control, onRead, size }), split, { most: ROW, tooLong })) while (out.length) yield out.shift()
  while (out.length) yield out.shift()
}

// ── what is in an object: its members, down to DEEP, each with its place in the file ──
// node { object, from, to, n, kinds, keys, members: [{ key, kind, node }] }      from, to: the inside without the brackets. n: so many members it has,
// keys: the names of the first 50, members: those of the first 1,000 that are lists or objects themselves
const NODES = 200000
function makeOutline(base) {
  const root = { node: null }, stack = []
  let nodes = 0, deep = 0, text = false, skip = 0, want = false, key = '', done = false
  const value = (kind, node) => {
    const top = stack[stack.length - 1]
    if (!top) { root.node = node; return }
    top.n++; top.kinds |= kind
    if (!top.object || top.n > LIMITS.columns) return
    if (top.keys.length < 50) top.keys.push(key)
    if (node) top.members.push({ key, kind, node })
  }
  const walk = {
    waits: null, over: false, base, root,
    get done() { return done },
    step(b, p, end, last) {
      if (skip) { p += skip; skip = 0 }
      for (;;) {
        if (text) { const q = closing(b, p, end); if (q < 0) { let r = p; while (r < end) r += b[r] === BACK ? 2 : 1; skip = r - end; return end } p = q + 1; text = false }
        if (deep) {
          while (p < end && marks[b[p]] === 0) p++
          if (p >= end) return end
          const c = b[p++]
          if (c === QUOTE) text = true; else if (c === OPEN || c === LIST) deep++; else deep--
          continue
        }
        while (p < end && blank(b[p])) p++
        if (p >= end) return end
        const c = b[p], top = stack[stack.length - 1]
        if (done) throw wrong('something follows after its end')
        if (c === COMMA || c === COLON) { if (c === COMMA && top?.object) want = true; p++; continue }
        if (c === SHUT || c === END) { if (!top || top.object !== (c === SHUT)) throw wrong(`there is a mistake near letter ${many(walk.base + p + 1)}`); top.to = walk.base + p; stack.pop(); want = false; done = !stack.length; p++; continue }
        if (c === QUOTE) {
          if (top?.object && want) { const q = closing(b, p + 1, end); if (q < 0) { if (last) return end; return p } if (top.n <= LIMITS.columns) try { key = JSON.parse(decoder.decode(b.subarray(p, q + 1))) } catch (e) { if (e instanceof TypeError) throw e; throw wrong(`there is a mistake near letter ${many(walk.base + p + 1)}`) } want = false; p = q + 1 } else { value(TEXT, null); text = true; p++ }
          continue
        }
        if (c === OPEN || c === LIST) {
          const object = c === OPEN
          p++
          if (stack.length <= DEEP && (!top || (top.object && top.n < LIMITS.columns && nodes < NODES))) { const node = { object, from: walk.base + p, to: -1, n: 0, kinds: 0, keys: [], members: [] }; nodes++; value(object ? OBJECT : ARRAY, node); stack.push(node); want = object } else { value(object ? OBJECT : ARRAY, null); deep = 1 }
          continue
        }
        let q = p
        while (q < end && !blank(b[q]) && b[q] !== COMMA && b[q] !== COLON && b[q] !== SHUT && b[q] !== END) q++
        if (q >= end && !last) return p
        value(kindOf(c), null); p = q
      }
    },
  }
  return walk
}

// objects in an object: { "age": { "0": 31, "1": 45 }, … } are columns, { "anna": { "age": 31, "town": "Pune" }, … } are rows
const numbered = (keys) => keys.length > 0 && keys.every((k) => /^\d+$/.test(k)), mixed = (kinds) => (kinds & NUMBER) > 0 && (kinds & TEXT) > 0
function byColumns(node, objects) {
  const first = objects[0].node, kinds = objects.map((m) => m.node.kinds & (NUMBER | TEXT)), same = objects.every((m) => m.node.n === first.n && m.node.keys.every((k, i) => k === first.keys[i]))
  if (numbered(first.keys) && !numbered(node.keys)) return true                  // whether they are the same rows shows when they are read
  if (!same) return false
  if (numbered(first.keys)) return true
  if (numbered(node.keys) || kinds.some(mixed)) return false
  return new Set(kinds.filter((k) => k)).size > 1 || node.n <= first.n
}
// do they look like rows of one table: most of them have a name in common with the first one
function alike(objects) { const first = new Set(objects[0].node.keys); return objects.filter((m) => m.node.keys.some((k) => first.has(k))).length > objects.length / 2 }

// ── which tables there are. → [{ name, kind, … , size }] ──
function tablesIn(node, path = []) {
  const { members } = node, name = path.join('.'), out = [], at = (key) => members.find((m) => m.key === key)?.node
  const put = (kind, more, size, label = name) => out.push({ name: label, kind, size, ...more }), inner = (n) => n.to - n.from
  if (node.n > LIMITS.columns) {                                                // more than 1,000: rows by their names, or nothing
    if (node.kinds === OBJECT) put('rows', { node, way: 1 }, inner(node))
    return out
  }
  const names = at('columns'), data = at('data')
  if (names && !names.object && data && !data.object && (data.kinds === ARRAY || !data.kinds)) { put('split', { node: data, names }, inner(data)); return out }
  const inside = () => (path.length < DEEP - 1 ? objects.flatMap((m) => tablesIn(m.node, [...path, m.key])) : [])
  const lists = members.filter((m) => m.kind === ARRAY), objects = members.filter((m) => m.kind === OBJECT)
  // columns of the same length, one list for each
  const same = new Map()
  for (const m of lists) if (!(m.node.kinds & OBJECT)) same.set(m.node.n, [...(same.get(m.node.n) ?? []), m])
  const best = [...same.values()].filter((l) => l.some((m) => single(m.node.kinds))).reduce((a, b) => (b.length > a.length ? b : a), [])
  const columns = lists.length && lists.length === node.n && !lists.some((m) => m.node.kinds & OBJECT) && (lists.length > 1 || lists[0].node.kinds !== ARRAY) ? lists : best.length > 1 ? best : []
  if (columns.length) put('columns', { columns, way: 0 }, columns.reduce((a, m) => a + inner(m.node), 0))
  for (const m of lists) if (!columns.includes(m)) put('rows', { node: m.node, way: 0 }, single(m.node.kinds) ? 0 : inner(m.node), [...path, m.key].join('.'))
  if (objects.length && objects.length === node.n && objects.every((m) => !(m.node.kinds & ARRAY) && m.node.n)) {
    if (objects.every((m) => single(m.node.kinds)) && byColumns(node, objects)) { put('columns', { columns: objects, way: 1 }, inner(node)); return out }
    if (node.n > 1 && alike(objects) && !inside().some((t) => t.way === 0 && t.size)) { put('rows', { node, way: 1 }, inner(node)); return out }
  }
  return [...out, ...inside()]
}

// ── rows become lines ──
function makeTable(to, flat) {
  const place = new Map(), names = []
  let row = [], last = -1, key = 0
  const at = (name) => { let j = place.get(name); if (j === undefined) { j = names.length; if (j >= LIMITS.columns) throw Object.assign(tooMany(), { nested: flat > 0 }); place.set(name, j); names.push(name) } return j }
  const set = (j, v) => { if (typeof v === 'string') v = v.trim(); if (v === null || v === undefined || v === '') return; while (row.length <= j) row.push(undefined); if (row[j] === undefined) { row[j] = v; if (j > last) last = j } }
  // an object that is missing in some rows, "price": null beside "price": { "eur": 3 }, is no column of its own. The first rows tell
  const nests = new Set(), look = (v, before, deep) => { if (deep > 0) for (const k of Object.keys(v)) if (plain(v[k])) { nests.add(before + k); look(v[k], `${before}${k}.`, deep - 1) } }
  const object = (v, before, deep) => {
    for (const k of Object.keys(v)) {
      const x = v[k], name = before + k
      if (x !== null && typeof x === 'object' && deep > 0 && !Array.isArray(x)) object(x, `${name}.`, deep - 1); else if (x !== null || !nests.has(name)) set(at(name), x)
    }
  }
  const cell = (v) => {
    if (typeof v === 'number') to.number(v); else if (typeof v === 'string') to.text(v); else if (typeof v === 'boolean') to.flag(v); else if (v === undefined || v === null) to.gap(); else to.text(JSON.stringify(v).slice(0, SHOWN))
  }
  const write = () => { if (last < 0) { to.gap(); to.gap() } for (let j = 0; j <= last; j++) { cell(row[j]); row[j] = undefined } last = -1; to.end() }
  return {
    names, width: 0,
    /** A row by its names. */
    add(v) { object(v, '', flat); write() },
    /** A row cell by cell: put each, then end. A list in a cell of a column of lists is spread over columns with numbers. */
    put(j, v) { set(j, v) },
    spread(name, v) { if (Array.isArray(v) && v.length <= LIMITS.columns) v.forEach((y, i) => set(at(`${name} ${i + 1}`), y)); else if (v !== null) set(at(name), v) },
    end: write,
    /** The first rows, before they are added. */
    see(list) { for (const v of list) if (plain(v)) look(v, '', flat) },
    key(v) { set(key, v) },
    /** The column for the names of the rows. */
    keyed(name) { key = at(name) },
    name: at,
    /** A row as a list. */
    list(v) { if (v.length > LIMITS.columns) throw tooMany(); if (v.length > this.width) this.width = v.length; for (let j = 0; j < v.length; j++) set(j, v[j]); write() },
    one(v) { this.width = 1; set(0, v); write() },
  }
}

/** In UTF-8, if it is not that already. */
async function inUtf8(blob, letters, options) {
  const from = new TextDecoder(letters), to = new TextEncoder(), store = makeStore(options)
  for await (const p of partsOf(blob, { control: options.control })) await store.write(to.encode(from.decode(p, { stream: true })))
  await store.write(to.encode(from.decode()))
  return { blob: await store.done(), drop: store.drop }
}

/**
 * JSON as a text, see index.js. cut: only the beginning of it is in `blob`. Throws an error with the code 'more' when that is not enough to see what it holds.
 * used: so many bytes of the file went into the text
 */
export async function json(given, options) {
  const { name = '' } = options, head = await bytesOf(given, 0, 65536), letters = encodingOf(head, name, given.size <= 65536)
  if (letters === 'utf-8') try { return await tabled(given, options) } catch (e) { if (!(e instanceof TypeError) || e.friendly) throw e }       // a byte further on is not UTF-8 after all
  const old = letters === 'utf-8' || letters === 'windows-1252', changed = await inUtf8(given, old ? 'windows-1252' : letters, options)
  try {
    const plain = await tabled(changed.blob, options)
    if (old) plain.notes.push('The text is not written in UTF-8. It was read as Windows-1252, the usual one of older programs.')
    return plain
  } finally { await changed.drop() }
}

async function tabled(blob, options) {
  try { return await written(blob, options, DEEP) } catch (e) { if (e.reason !== 'COLUMNS' || !e.nested) throw e }
  return written(blob, options, 0)                                                 // objects that are large themselves stay one text each
}

async function written(blob, options, flat) {
  const { part, control, cut = false, most = Infinity } = options, mark = await bytesOf(blob, 0, 3), from = mark[0] === 0xef && mark[1] === 0xbb && mark[2] === 0xbf ? 3 : 0, named = /\.(?:jsonl|ndjson)$/i.test(options.name ?? '')
  // one value after the other, or one that holds everything?
  let sort = 0, second = false, at = from
  for (let size = 65536; ; size *= 4) {
    const b = new Uint8Array(16 + Math.min(size, blob.size - from)), end = b.length - 16
    b.set(await bytesOf(blob, from, from + end))
    let p = 0
    while (p < end && blank(b[p])) p++
    sort = b[p]; at = from + p
    if (p >= end) { if (end < blob.size - from) continue; throw friendly('There is nothing in here but empty lines.', 'EMPTY') }
    const split = makeSplit(2, () => {}), all = end >= blob.size - from
    split.cut = true
    let good
    try { good = split.step(b, p, end, all) } catch { good = 0 }
    if (split.n > 1 || (split.n === 1 && good < end && b.subarray(good, end).some((c) => c && !blank(c)))) { second = true; break }
    if (split.n === 1 || all || size >= ROW || (sort === LIST && size > 65536)) break
  }
  let table = null, tables = null
  if (second || (named && sort === OPEN)) table = { name: '', kind: 'rows', from, to: blob.size, way: 2, root: true }; else if (sort === LIST) table = { name: '', kind: 'rows', from: at + 1, to: blob.size, way: 0, root: true }; else if (sort !== OPEN) throw wrong('')
  let share = 1
  if (!table) {
    share = 0.5
    const outline = makeOutline(from)
    for await (const _ of through(partsOf(blob.slice(from), { control, onRead: (n) => options.onRead?.(Math.floor(n / 2), 0) }), outline, { tooLong: () => wrong('') })) { /* to its end */ }
    if (!outline.done) { if (cut) throw Object.assign(new Error('more'), { code: 'more' }); throw ends() }
    const all = tablesIn(outline.root.node), strong = all.filter((t) => t.size > 0), list = strong.length ? strong : all.slice(0, 1)
    if (!list.length) throw friendly('This JSON holds no table. A list of rows is needed: [{ "size": 3, "price": 20 }, …].', 'JSON')
    table = list.find((t) => t.name === part) ?? list.reduce((a, b) => (b.size > a.size ? b : a))
    if (list.length > 1) tables = list.slice(0, 500).map((t) => t.name)
  }

  const store = makeStore(options), to = makeRows(store), make = makeTable(to, flat), notes = []
  let used = 0, rows = 0, strange = 0, names = null, whole = true
  const onRead = (n) => { used += n; options.onRead?.(Math.ceil(n * share), rows) }, read = { control, onRead, size: MB / 4 }
  const full = async () => { if (to.full) { await to.flush(); await goOn(control) } return to.size > most }
  try {
    to.names(['-'])                                                              // the names are only known at the end, and go along beside the text
    if (table.kind === 'columns') {
      const { columns, way } = table, size = Math.max(16384, Math.min(MB, Math.floor((64 * MB) / columns.length)))
      const lanes = columns.map((m) => ({ lane: batches(blob, { from: m.node.from, to: m.node.to + 1, way }, { ...read, size }), values: [], marks: null, i: 0, done: false })), n = columns.reduce((a, m) => Math.max(a, m.node.n), 0), lead = lanes[columns.findIndex((m) => m.node.n === n)]
      const places = columns.map((m) => (m.node.kinds === ARRAY ? -1 : make.name(m.key)))
      for (let r = 0; r < n; r++) {
        for (const l of lanes) while (l.i >= l.values.length && !l.done) { const { done, value } = await l.lane.next(); if (done) { l.done = true; l.values = [] } else { l.values = value.values; l.marks = value.marks }; l.i = 0 }
        const mark = way === 1 ? lead.marks[lead.i] : 0
        for (let j = 0; j < lanes.length; j++) {
          const l = lanes[j]
          if (l.done) continue
          if (way === 1 && l.marks[l.i] !== mark) throw friendly('The columns of this JSON hold different rows, so they can\'t be put side by side. Save it as a list of rows, for example with pandas: df.to_json("table.json", orient="records").', 'FORMAT')
          if (places[j] < 0) make.spread(columns[j].key, l.values[l.i++]); else make.put(places[j], l.values[l.i++])
        }
        make.end(); rows++
        if ((r & 255) === 255 && await full()) { whole = r + 1 === n; break }
      }
      for (const l of lanes) await l.lane.return()
    } else {
      const { node, way, root } = table, by = table.kind === 'rows' && way === 1
      if (table.names) { names = []; for await (const b of batches(blob, { from: table.names.from, to: table.names.to + 1, way: 0 }, { control })) for (const v of b.values) names.push(v === null ? '' : typeof v === 'object' ? JSON.stringify(v).slice(0, SHOWN) : String(v)); if (names.length > LIMITS.columns) throw tooMany() }
      let form = null, first = true
      for await (const { values, keys } of batches(blob, { from: node?.from ?? table.from, to: node ? node.to + 1 : table.to, way, root, cut, keys: by }, read)) {
        if (!form) {
          form = table.names ? ARRAY : values.some(plain) ? OBJECT : values.some(Array.isArray) ? ARRAY : NUMBER
          if (form === OBJECT) make.see(values)
          if (by) make.keyed(values.some((v) => plain(v) && Object.hasOwn(v, 'key')) ? 'key of the row' : 'key')
        }
        for (let i = 0; i < values.length; i++) {
          const v = values[i]
          if (form === OBJECT) { if (plain(v)) { if (by) make.key(keys[i]); make.add(v); rows++ } else strange++ } else if (form === ARRAY) {
            if (!Array.isArray(v)) { strange++; continue }
            if (first && !table.names && v.length && v.every((c) => typeof c === 'string' && Number.isNaN(numberIn(c)))) { names = v; make.width = v.length; if (names.length > LIMITS.columns) throw tooMany() } else { make.list(v); rows++ }
            first = false
          } else { make.one(v); rows++ }
        }
        if (await full()) { whole = false; break }
      }
      if (names && !rows && !table.names) { make.list(names); rows++; names = null }       // one row of words: there is nothing under it
    }
    await to.flush()
    if (!rows) throw friendly('This JSON holds a table without rows.', 'EMPTY')
    const list = make.names.length ? make.names : names ?? (make.width === 1 && !tables && table.kind !== 'split' ? ['value'] : null), width = Math.max(1, list?.length ?? 0, make.width)
    if (tables) notes.push(`There are ${tables.length} tables in this file. This is "${table.name.slice(0, 60)}".`)
    if (strange) notes.push(`${count(strange, 'entry', 'entries')} of the list ${strange === 1 ? 'is' : 'are'} not a row and ${strange === 1 ? 'is' : 'are'} left out.`)
    const { size } = store, text = await store.done(), known = table.kind === 'columns' ? Math.max(...table.columns.map((m) => m.node.n)) : node(table)?.n, share2 = known ? rows / known : used / Math.max(1, table.to - table.from)
    return { blob: text, name: options.name, format: 'json', how: list ? { header: true, names: list, width } : { header: false, skip: 1, names: [], width }, loose: true, notes, tables, part: tables ? table.name : null, whole: whole && !cut, rows: known && !cut ? known : undefined, used, total: whole && !cut ? size : Math.max(size, size / Math.max(1e-9, share2)), drop: store.drop, place: store.place }
  } catch (e) { await store.drop(); throw e }
}
const node = (table) => table.node ?? null
