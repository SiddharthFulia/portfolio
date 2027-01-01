// Arrays of NumPy (.npy) and several of them in a zip (.npz) as a text. Any kind of number, both orders of bytes, rows first or columns first, dates, texts
// and arrays with names for their columns. The first dimension is the rows; what lies behind the second one is put side by side.
// Of an .npz the arrays with the same number of rows come as one table, because X and y belong together; each can also be had alone.
import { LIMITS, friendly, many } from '../limits.js'
import { MB, bytesOf, damaged, goOn } from './source.js'
import { makeRows } from './rows.js'
import { makeStore } from './store.js'

const broken = () => damaged('NumPy file')
const TWO32 = 4294967296, SAFE = 9007199254740992, DAY = 86400
const latin = new TextDecoder('latin1'), strict = new TextDecoder('utf-8', { fatal: true })

// ── the head: a dictionary as Python writes it, { 'descr': '<f8', 'fortran_order': False, 'shape': (3, 4), } ──
function literal(text) {
  const words = text.match(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|-?\d+L?|True|False|None|[{}()[\],:]/g) ?? []
  let p = 0
  const value = (deep) => {
    const w = words[p++]
    if (w === undefined || deep > 20) throw broken()
    if (w === '{' || w === '[' || w === '(') {
      const shut = { '{': '}', '[': ']', '(': ')' }[w], out = w === '{' ? new Map() : []
      while (words[p] !== shut) {
        const v = value(deep + 1)
        if (w === '{') { if (words[p++] !== ':') throw broken(); out.set(v, value(deep + 1)) } else out.push(v)
        if (words[p] === ',') p++; else if (words[p] !== shut) throw broken()
      }
      p++
      return out
    }
    if (w[0] === '\'' || w[0] === '"') return w.slice(1, -1).replace(/\\(x[\da-f]{2}|u[\da-f]{4}|.)/gi, (_, c) => (c.length > 1 ? String.fromCharCode(parseInt(c.slice(1), 16)) : c))
    if (/^-?\d/.test(w)) return parseInt(w, 10)
    if (w === 'True' || w === 'False' || w === 'None') return w === 'None' ? null : w === 'True'
    throw broken()
  }
  return value(0)
}
const product = (list) => list.reduce((a, b) => a * b, 1)

// ── what one value is, and how it becomes a cell: write(to, view, at) ──
function half(w) { const e = (w >> 10) & 31, m = w & 1023, s = w > 32767 ? -1 : 1; return e === 31 ? (m ? NaN : s * Infinity) : s * (e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -14 * (m / 1024)) }
const SPANS = { W: 7 * DAY, D: DAY, h: 3600, m: 60, s: 1, ms: 1e-3, us: 1e-6, ns: 1e-9, ps: 1e-12, fs: 1e-15, as: 1e-18 }
function kindOf(descr, seen) {
  const m = /^([<>=|])?([a-zA-Z])(\d*)(?:\[(\d*)([a-zA-Z]+)\])?$/.exec(descr)
  if (!m) throw broken()
  const little = m[1] !== '>', kind = m[2], size = Number(m[3] || (kind === 'b' || kind === 'B' ? 1 : 0))
  const pair = (v, at) => (little ? [v.getUint32(at, true), v.getInt32(at + 4, true)] : [v.getUint32(at + 4), v.getInt32(at)]), long = (v, at) => { const [lo, hi] = pair(v, at); return hi * TWO32 + lo }
  const give = (write, bytes = size) => ({ size: bytes, write })
  if (kind === 'f' && size === 8) return give((to, v, at) => to.number(v.getFloat64(at, little)))
  if (kind === 'f' && size === 4) return give((to, v, at) => to.number(v.getFloat32(at, little)))
  if (kind === 'f' && size === 2) return give((to, v, at) => to.number(half(v.getUint16(at, little))))
  if (kind === 'f' && (size === 16 || size === 12) && little) return give((to, v, at) => { const e = v.getUint16(at + 8, true), w = v.getUint32(at + 4, true) * TWO32 + v.getUint32(at, true), x = e & 32767, s = e > 32767 ? -1 : 1; to.number(x === 32767 ? (w > 2 ** 63 ? NaN : s * Infinity) : x < 15000 ? 0 : s * (w / 2 ** 63) * 2 ** (x - 16383)) })       // 80 bits, as the processors of a PC have them
  if (kind === 'b' && size === 1) return give((to, v, at) => to.flag(v.getUint8(at) !== 0))
  if (kind === 'i' || kind === 'u') {
    const whole = kind === 'u', get = { 1: whole ? 'getUint8' : 'getInt8', 2: whole ? 'getUint16' : 'getInt16', 4: whole ? 'getUint32' : 'getInt32' }[size]
    if (get) return give((to, v, at) => to.number(v[get](at, little)))
    if (size === 8) return give((to, v, at) => { const [lo, hi] = pair(v, at), x = (whole ? hi >>> 0 : hi) * TWO32 + lo; if (Math.abs(x) < SAFE) to.number(x); else to.text(String(whole ? v.getBigUint64(at, little) : v.getBigInt64(at, little))) })
  }
  if ((kind === 'M' || kind === 'm') && size === 8) {
    const unit = m[5], by = Number(m[4] || 1), none = (v, at) => { const [lo, hi] = pair(v, at); return lo === 0 && hi === -2147483648 }
    if (kind === 'm') { if (SPANS[unit]) seen.hours = true; return give((to, v, at) => { if (none(v, at)) to.gap(); else to.number(SPANS[unit] ? (long(v, at) * by * SPANS[unit]) / 3600 : long(v, at) * by) }) }
    if (unit === 'Y' || unit === 'M') return give((to, v, at) => { if (none(v, at)) { to.gap(); return } const k = long(v, at) * by; to.second(Date.UTC(1970 + (unit === 'Y' ? k : Math.floor(k / 12)), unit === 'Y' ? 0 : ((k % 12) + 12) % 12) / 1000) })
    if (SPANS[unit]) { const s = SPANS[unit], part = Math.round(1 / s); return give((to, v, at) => { if (none(v, at)) to.gap(); else to.second(s < 1 ? Math.floor((long(v, at) * by) / part) : long(v, at) * by * s) }) }
    return give((to, v, at) => { if (none(v, at)) to.gap(); else to.number(long(v, at)) })
  }
  if (kind === 'S' || kind === 'a') return give((to, v, at) => { let z = at + size; while (z > at && v.getUint8(z - 1) === 0) z--; const b = new Uint8Array(v.buffer, v.byteOffset + at, z - at); let text; try { text = strict.decode(b) } catch { text = latin.decode(b) } to.text(text) })
  if (kind === 'U') return give((to, v, at) => { let text = ''; for (let i = 0; i < size; i++) { const c = v.getUint32(at + 4 * i, little); if (!c) break; text += c > 0x10ffff ? '\ufffd' : String.fromCodePoint(c) } to.text(text) }, 4 * size)
  if (kind === 'V') return { size, write: null }
  if (kind === 'O') throw friendly('This NumPy file holds objects of Python, and those can only be read by Python. Save plain numbers, for example numpy.save("table.npy", array.astype(float)).', 'FORMAT')
  if (kind === 'c') throw friendly('This NumPy file holds complex numbers. Save their two parts as two columns, then import it again.', 'FORMAT')
  throw friendly('This NumPy file holds a kind of value that can\'t be read here. Save it as numbers, for example numpy.save("table.npy", array.astype(float)).', 'FORMAT')
}
/** The places of the values in one item. A plain array has one without a name, one with named columns has several. */
function fieldsOf(descr, seen, name = null, from = 0, out = []) {
  if (typeof descr === 'string') { const kind = kindOf(descr, seen); if (kind.write) out.push({ name, at: from, write: kind.write }); return { out, size: kind.size } }
  if (!Array.isArray(descr) || !descr.length) throw broken()
  let at = 0
  for (const f of descr) {
    if (!Array.isArray(f) || f.length < 2) throw broken()
    const own = String(Array.isArray(f[0]) ? f[0][1] : f[0]), path = name ? `${name}.${own}` : own, times = f[2] === undefined ? 1 : product([f[2]].flat())
    if (!(times >= 0) || times > 20000 || out.length > 20000) throw broken()
    for (let k = 0; k < times; k++) at += fieldsOf(f[1], seen, times > 1 ? `${path}.${k + 1}` : path, from + at, out).size
  }
  return { out, size: at }
}

/** The head of an array: { rows, width, item, fields, shape, turned, from, hours }, or null when `b` is too short for it. */
function headOf(b) {
  if (b.length < 12) return null
  if (b[0] !== 0x93 || latin.decode(b.subarray(1, 6)) !== 'NUMPY') throw broken()
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), one = b[6] === 1, size = one ? v.getUint16(8, true) : v.getUint32(8, true), from = (one ? 10 : 12) + size
  if (size > 16 * MB) throw broken()
  if (b.length < from) return null
  const head = literal((b[6] === 3 ? new TextDecoder() : latin).decode(b.subarray(one ? 10 : 12, from))), shape = head.get?.('shape'), descr = head.get?.('descr'), seen = { hours: false }
  if (!Array.isArray(shape) || !shape.every((n) => Number.isInteger(n) && n >= 0) || descr === undefined) throw broken()
  const { out: fields, size: item } = fieldsOf(descr, seen)
  if (!shape.length) throw friendly('This NumPy file holds a single value and no table.', 'EMPTY')
  return { rows: shape[0], width: product(shape.slice(1)), item, fields, shape, turned: head.get('fortran_order') === true && shape.length > 1, from, hours: seen.hours }
}

/** One array: its columns, and its rows one block after the other. */
function makeArray(blob, head, name) {
  const { rows, width, item, fields, shape, turned, from } = head, line = item * width, named = typeof fields[0]?.name === 'string', d = width * fields.length
  const own = (j, f) => [name, width > 1 ? j + 1 : '', named ? f.name : ''].filter((v) => v !== '').join(' ')
  let view = null, first = 0, last = 0
  // the places of the columns in a block of rows: side by side, or one column after the other when the array is turned.
  // With more than two dimensions and turned, the first index runs fastest, then the second and so on
  const order = Array.from({ length: d <= 20000 ? width : 0 }, (_, j) => { if (!turned) return j; let at = 0, by = 1, rest = j, all = width; const place = shape.slice(1).map((n) => { all /= n; const i = Math.floor(rest / all); rest -= i * all; return i }); place.forEach((i, k) => { at += i * by; by *= shape[k + 1] }); return at })
  return {
    rows, d, named, hours: head.hours,
    get names() { return order.flatMap((_, j) => fields.map((f) => own(j, f))) },
    has: (r) => r < last,
    async load(r, options) {
      await goOn(options.control)
      first = r
      if (turned) {
        const size = blob.size <= 64 * MB ? rows : Math.max(1, Math.floor((32 * MB) / line))
        last = Math.min(rows, r + size)
        const n = last - r, block = new Uint8Array(n * line)
        if (r === 0 && last === rows) block.set(await bytesOf(blob, from, from + rows * line)); else for (let j = 0; j < width; j++) block.set(await bytesOf(blob, from + (j * rows + r) * item, from + (j * rows + r + n) * item), j * n * item)
        view = new DataView(block.buffer)
      } else {
        last = Math.min(rows, r + Math.max(1, Math.floor(MB / line)))
        const b = await bytesOf(blob, from + r * line, from + last * line)
        if (b.length !== (last - r) * line) throw broken()
        view = new DataView(b.buffer, b.byteOffset, b.byteLength)
      }
      options.onRead?.((last - r) * line)
    },
    write(to, r) {
      const n = last - first, i = r - first
      for (let j = 0; j < width; j++) { const at = turned ? (order[j] * n + i) * item : (i * width + j) * item; for (const f of fields) f.write(to, view, at + f.at) }
    },
  }
}

const tooWide = (shape, d) => friendly(`This array has ${shape.map(many).join(' × ')} values, so its table would have ${many(d)} columns. ${many(LIMITS.columns)} is the most that can be read.`, 'COLUMNS')
function check({ rows, width, item, fields, shape, from }, size) {
  if (!rows) throw friendly('This array has no rows.', 'EMPTY')
  if (!width || !item || !fields.length) throw friendly('There are no values in this array.', 'EMPTY')
  if (width * fields.length > LIMITS.columns) throw tooWide(shape, width * fields.length)
  if (from + rows * width * item > size) throw broken()
}

/** Arrays with the same number of rows, side by side, as a text. */
async function written(arrays, options, more) {
  const { control, most = Infinity } = options, store = makeStore(options), to = makeRows(store), { rows } = arrays[0], alone = arrays.length === 1 && !arrays[0].named, names = alone ? [] : arrays.flatMap((a) => a.names), width = arrays.reduce((n, a) => n + a.d, 0)
  let r = 0
  const one = { control, onRead: options.onRead && ((n) => options.onRead(n, r)) }
  try {
    if (names.length) to.names(names)
    for (; r < rows; r++) {
      for (const a of arrays) { if (!a.has(r)) await a.load(r, one); a.write(to, r) }
      to.end()
      if (to.full) { await to.flush(); await goOn(control) }
      if (to.size > most) { r++; break }
    }
    await to.flush()
    const { size } = store, blob = await store.done(), notes = [...more]
    if (alone && width > 1) notes.push('An array has no names, so the columns are numbered.')
    if (arrays.some((a) => a.hours)) notes.push('Spans of time are read as hours.')
    if (to.blank) notes.push(`${many(to.blank)} ${to.blank === 1 ? 'row' : 'rows'} without any value ${to.blank === 1 ? 'is' : 'are'} left out.`)
    return { blob, name: options.name, format: 'npy', how: { header: names.length > 0, names, width }, notes, tables: null, part: null, whole: r >= rows, rows, total: (size / r) * rows, drop: store.drop, place: store.place }
  } catch (e) { await store.drop(); throw e }
}
const deepNote = ({ shape, width, rows }) => (shape.length > 2 ? [`This array has ${shape.length} dimensions, ${shape.map(many).join(' × ')}. Each of its ${many(rows)} parts is a row, with its ${many(width)} values side by side.`] : [])

/** An .npy as a text, see index.js. */
export async function npy(blob, options) {
  let head = null
  for (let size = 4096; !head; size *= 16) { head = headOf(await bytesOf(blob, 0, Math.min(blob.size, size))); if (!head && size >= blob.size) throw broken() }
  check(head, blob.size)
  return written([makeArray(blob, head, '')], options, deepNote(head))
}

/** An .npz as a text. entries: what is in the zip, nothing but arrays. */
export async function npz(entries, options) {
  const { control, part, most = Infinity } = options, all = []
  for (const e of entries.slice(0, 500)) {
    let head = null, why = null
    const list = []
    let n = 0
    try {
      for await (const p of e.parts({ control, size: 65536 })) { list.push(p); n += p.length; if ((head = headOf(new Uint8Array(await new Blob(list).arrayBuffer())))) break }
      if (!head) throw broken()
      check(head, e.size)
    } catch (x) { if (x.friendly && x.reason !== 'DAMAGED' && x.reason !== 'LOCKED') why = x; else throw x }
    all.push({ e, head, why, name: e.name.replace(/\.npy$/i, '') })
  }
  const good = all.filter((a) => !a.why)
  if (!good.length) throw all[0].why
  // X and y: what has the same number of rows stands side by side
  const groups = new Map()
  for (const a of good) groups.set(a.head.rows, [...(groups.get(a.head.rows) ?? []), a])
  const wide = (list) => list.reduce((n, a) => n + a.head.width * a.head.fields.length, 0), called = (list) => (list.length > 5 ? `${list.slice(0, 4).map((a) => a.name).join(' + ')} + ${list.length - 4} more` : list.map((a) => a.name).join(' + '))
  const tables = [...groups.values()].flatMap((list) => [...(list.length > 1 && wide(list) <= LIMITS.columns ? [{ name: called(list), list }] : []), ...list.map((a) => ({ name: a.name, list: [a] }))])
  const cells = (t) => t.list[0].head.rows * wide(t.list), taken = tables.find((t) => t.name === part) ?? tables.reduce((a, b) => (cells(b) > cells(a) ? b : a))
  const stores = [], arrays = []
  const drop = async () => { for (const s of stores) await s.drop() }
  try {
    for (const { e, head, name } of taken.list) {
      let bytes
      if (e.plain) { bytes = await e.blob(); for await (const _ of most < Infinity ? [] : e.parts({ control })) { /* its check sum */ } } else {
        // unpacked first, as far as it is needed: a cell has two letters at least
        const store = makeStore(options), enough = head.turned ? Infinity : head.from + Math.ceil(most / 2 / (head.width * head.fields.length) + 1) * head.item * head.width + MB
        stores.push(store)
        for await (const p of e.parts({ control, onRead: options.onRead })) { await store.write(p); if (store.size >= enough) break }
        bytes = await store.done()
      }
      arrays.push(makeArray(bytes, head, tables.length > 1 ? name : ''))
    }
    const notes = [], left = all.filter((a) => a.why)
    if (tables.length > 1) notes.push(taken.list.length > 1 ? `The ${taken.list.length} arrays with ${many(taken.list[0].head.rows)} rows stand side by side here: ${taken.list.slice(0, 6).map((a) => `"${a.name.slice(0, 40)}"`).join(', ')}${taken.list.length > 6 ? ', …' : ''}.` : `There are ${good.length} arrays in this file. This is "${taken.name.slice(0, 60)}".`)
    if (left.length) notes.push(`${left.length} ${left.length === 1 ? 'array is' : 'arrays are'} no table and left out: ${left.slice(0, 3).map((a) => `"${a.name.slice(0, 40)}"`).join(', ')}${left.length > 3 ? ', …' : ''}.`)
    const plain = await written(arrays, { ...options, onRead: null }, [...notes, ...(taken.list.length === 1 ? deepNote(taken.list[0].head) : [])])
    await drop()
    return { ...plain, tables: tables.length > 1 ? tables.map((t) => t.name) : null, part: tables.length > 1 ? taken.name : null }
  } catch (e) { await drop(); throw e }
}
