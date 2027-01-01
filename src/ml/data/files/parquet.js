// A Parquet file as a text. The table lies there in groups of rows, and in each group column after column, in pages of about a megabyte. Of every column one
// page is held at a time, so a file of any size goes through. How many rows there are and what the columns hold stands in its head.
// Columns in columns get names with dots. Columns of lists and of raw bytes are left out, with a note.
import { LIMITS, friendly, many } from '../limits.js'
import { CRC0, crcEnd, crcMore } from '../crc.js'
import { MB, bytesOf, goOn } from './source.js'
import { makeRows } from './rows.js'
import { makeStore } from './store.js'
import { broken, deltas, makeThrift, runs, unpacker } from './parquet-bytes.js'

const BOOL = 0, INT = 1, LONG = 2, OLD = 3, FLOAT = 4, DOUBLE = 5, BYTES = 6, FIXED = 7
const TWO32 = 4294967296, SAFE = 9007199254740992
const decoder = new TextDecoder(), strict = new TextDecoder('utf-8', { fatal: true })
const count = (n, one, more = `${one}s`) => `${many(n)} ${n === 1 ? one : more}`

async function headOf(blob) {
  const tail = await bytesOf(blob, Math.max(0, blob.size - 8), blob.size), sign = decoder.decode(tail.subarray(4)), size = tail.length === 8 ? new DataView(tail.buffer).getUint32(0, true) : 0
  if (sign === 'PARE') throw friendly('This Parquet file is encrypted. Save it without a key, then import it again.', 'LOCKED')
  if (sign !== 'PAR1' || size + 12 > blob.size) throw broken()
  const f = makeThrift(await bytesOf(blob, blob.size - 8 - size, blob.size - 8)).struct()
  if (!Array.isArray(f[2]) || !f[2].length || !Array.isArray(f[4] ?? []) || !(f[3] >= 0)) throw broken()
  return { fields: f[2], rows: f[3], groups: f[4] ?? [] }
}

/** The columns as they lie in each group: { name, type, size, as, scale, levels, repeat }. as: what the values mean. */
function columnsOf(fields) {
  const out = []
  let p = 1
  const walk = (n, path, levels, repeat) => {
    for (let i = 0; i < n; i++) {
      const s = fields[p++]
      if (!s || !s[4]) throw broken()
      const names = [...path, decoder.decode(s[4])], deep = levels + (s[3] ? 1 : 0), list = repeat || s[3] === 2
      if (names.length > 40) throw broken()
      if (s[5]) walk(s[5], names, deep, list); else out.push({ name: names.join('.'), type: s[1], size: s[2] ?? 0, levels: deep, repeat: list, ...meaning(s) })
    }
  }
  walk(fields[0][5] ?? 0, [], 0, false)
  return out
}
function meaning(s) {
  const type = s[1], old = s[6], now = s[10] ?? [], unit = (l) => (l[2]?.[1] ? 1e3 : l[2]?.[2] ? 1e6 : 1e9)
  if (now[5] || old === 5) return { as: 'decimal', scale: now[5]?.[1] ?? s[7] ?? 0 }
  if (now[6] || old === 6) return { as: 'date' }
  if (now[7] || old === 7 || old === 8) return { as: 'time', scale: now[7] ? unit(now[7]) : old === 7 ? 1e3 : 1e6 }
  if (now[8] || old === 9 || old === 10) return { as: 'stamp', scale: now[8] ? unit(now[8]) : old === 9 ? 1e3 : 1e6 }
  if (now[10] ? now[10][2] === false : old > 10 && old < 15) return { as: 'unsigned' }
  if (now[14]) return { as: 'uuid' }
  if (now[15]) return { as: 'half' }
  if (type === OLD) return { as: 'stamp96' }
  if (type < BYTES) return { as: 'number' }
  return { as: now[1] || now[4] || now[12] || old === 0 || old === 4 || old === 19 ? 'text' : now[13] || old === 20 || old === 21 || type === FIXED ? 'raw' : 'perhaps' }
}

// ── one column of one group: page after page ──
const WIDTH = [0, 4, 8, 12, 4, 8]
function makeColumn(blob, column, meta, rows, { control, onRead, window }) {
  const { type, levels, size } = column, first = meta[11] > 0 && meta[11] < meta[9] ? meta[11] : meta[9], end = first + meta[7]
  if (meta[1] !== type || !(first >= 4) || !(end <= blob.size) || meta[5] < rows) throw broken()
  let at = first, hold = new Uint8Array(0), from = first, unpack = null, book = null, left = rows
  // so many bytes from `at` on, and a few more if there are some
  const need = async (n) => {
    if (at < from || at + n > from + hold.length) { await goOn(control); hold = await bytesOf(blob, at, Math.min(end, at + Math.max(n, window))); from = at }
    return hold.subarray(at - from)
  }
  const me = {
    n: 0, i: 0, k: 0, there: null, index: null, values: null,
    async more() {
      for (;;) {
        if (at >= end) throw broken()
        let head = null, bytes = await need(Math.min(end - at, 1024))
        for (let size = 1024; !head;) {
          try { const t = makeThrift(bytes), h = t.struct(); head = { h, at: t.at } } catch (e) { if (!(e instanceof RangeError) || size >= end - at || size > 16 * MB) throw broken(); size *= 8; bytes = await need(Math.min(end - at, size)) }
        }
        const { h } = head, full = h[2], packed = h[3]
        if (!(full >= 0 && packed >= 0) || full > 1024 * MB) throw broken()
        at += head.at
        if (at + packed > end) throw broken()
        const body = (await need(packed)).subarray(0, packed)
        at += packed
        onRead?.(head.at + packed)
        if (h[4] !== undefined && crcEnd(crcMore(CRC0, body)) !== h[4] >>> 0) throw broken()
        unpack ??= await unpacker(meta[4])
        if (h[1] === 2) { if (!h[7]) throw broken(); book = plain(await unpack(body, full), 0, h[7][1], column, WIDTH[type] ?? size); continue }
        if (h[1] === 0 && h[5]) page(await unpack(body, full), h[5][1], h[5][2], null); else if (h[1] === 3 && h[8]) {
          const v = h[8], skip = (v[6] ?? 0) + (v[5] ?? 0)
          if (v[6] || skip > packed) throw broken()
          const values = v[7] === false ? body.subarray(skip) : packed === skip ? new Uint8Array(0) : await unpack(body.subarray(skip), full - skip)
          page(values, v[1], v[4], body.subarray(0, skip))
        } else continue                                                          // the place of something else, like an index
        if (me.n) return
      }
    },
  }
  function page(b, n, way, before) {
    if (!(n >= 0) || n > left) throw broken()
    left -= n
    let p = 0, full = n
    me.there = null
    if (levels) {
      const bits = 32 - Math.clz32(levels)
      let from = 0, to = before?.length ?? 0, text = before
      if (!before) { if (b.length < 4) throw broken(); to = 4 + new DataView(b.buffer, b.byteOffset).getUint32(0, true); from = 4; text = b; p = to; if (to > b.length) throw broken() }
      const { list } = runs(text, from, to, bits, n)
      full = 0
      for (let i = 0; i < n; i++) if (list[i] === levels) { full++; list[i] = 1 } else list[i] = 0
      if (full < n) me.there = list
    }
    me.n = n; me.i = me.k = 0; me.index = null
    const wide = WIDTH[type] ?? size
    if (way === 2 || way === 8) {
      if (!book) { if (full) throw broken(); me.values = null; return }
      const bits = full ? b[p] : 0
      if (bits > 32) throw broken()
      me.index = full ? runs(b, p + 1, b.length, bits, full).list : null
      for (let i = 0; i < full; i++) if (me.index[i] >= book.n || me.index[i] < 0) throw broken()
      me.values = book
    } else if (way === 0) me.values = plain(b, p, full, column, wide); else if (way === 3 && type === BOOL) {
      me.values = { n: full, nums: Float64Array.from(full ? runs(b, p + 4, b.length, 1, full).list : []) }
    } else if (way === 5 && (type === INT || type === LONG)) me.values = full ? fromPairs(deltas(b, p, b.length, full), full, type, column) : null; else if (way === 6 && type === BYTES) {
      if (!full) { me.values = null; return }
      const sizes = deltas(b, p, b.length, full), a = new Int32Array(full), z = new Int32Array(full)
      if (sizes.n !== full) throw broken()
      for (let i = 0, q = sizes.at; i < full; i++) { a[i] = q; q += sizes.pairs[2 * i]; z[i] = q; if (q < a[i] || q > b.length) throw broken() }
      me.values = { n: full, buf: b, a, z }
    } else if (way === 7 && (type === BYTES || type === FIXED)) me.values = full ? prefixed(b, p, full) : null; else if (way === 9) me.values = plain(joined(b.subarray(p), wide, full), 0, full, column, wide); else throw friendly(`The column "${column.name.slice(0, 60)}" is written in a way that can't be read here. Save the file once more, for example with pandas, then import it again.`, 'FORMAT')
  }
  return me
}
/** Values one after the other. n: how many. */
function plain(b, p, n, { type, as }, wide) {
  const size = b.length - p
  if (!(n >= 0) || (type === BOOL ? n > size * 8 : n * (type === BYTES ? 4 : wide) > size)) throw broken()
  if (type === BOOL) { const nums = new Float64Array(n); for (let i = 0; i < n; i++) nums[i] = (b[p + (i >> 3)] >> (i & 7)) & 1; return { n, nums } }
  if (type === BYTES) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength), a = new Int32Array(n), z = new Int32Array(n)
    for (let i = 0; i < n; i++) { if (p + 4 > b.length) throw broken(); a[i] = p + 4; p = a[i] + v.getUint32(p, true); z[i] = p; if (p > b.length) throw broken() }
    return { n, buf: b, a, z }
  }
  if (type === FIXED || type === OLD) { if (!wide) throw broken(); return { n, buf: b, a: Int32Array.from({ length: n }, (_, i) => p + i * wide), z: Int32Array.from({ length: n }, (_, i) => p + i * wide + wide) } }
  const own = b.slice(p, p + n * wide).buffer
  if (type === DOUBLE) return { n, nums: new Float64Array(own) }
  if (type === FLOAT) return { n, nums: Float64Array.from(new Float32Array(own)) }
  if (type === INT) return { n, nums: Float64Array.from(as === 'unsigned' ? new Uint32Array(own) : new Int32Array(own)) }
  return fromPairs({ pairs: new Int32Array(own), n }, n, type, { as })
}
function fromPairs({ pairs, n: got }, n, type, { as }) {
  if (got !== n) throw broken()
  const nums = new Float64Array(n), whole = as === 'unsigned'
  if (type === INT) { for (let i = 0; i < n; i++) nums[i] = whole ? pairs[2 * i] >>> 0 : pairs[2 * i]; return { n, nums } }
  for (let i = 0; i < n; i++) nums[i] = (whole ? pairs[2 * i + 1] >>> 0 : pairs[2 * i + 1]) * TWO32 + (pairs[2 * i] >>> 0)
  return { n, nums, pairs }
}
/** All first bytes, then all second ones: put together again. */
function joined(b, wide, n) { if (!wide || n * wide > b.length) throw broken(); const out = new Uint8Array(n * wide); for (let k = 0; k < wide; k++) for (let i = 0, q = k * n, o = k; i < n; i++, o += wide) out[o] = b[q + i]; return out }
/** Each text as how much of the one before it keeps, and what follows. */
function prefixed(b, p, n) {
  const keep = deltas(b, p, b.length, n), more = deltas(b, keep.at, b.length, n), a = new Int32Array(n), z = new Int32Array(n)
  if (keep.n !== n || more.n !== n) throw broken()
  let total = 0, q = more.at
  for (let i = 0; i < n; i++) { const k = keep.pairs[2 * i], m = more.pairs[2 * i]; if (k < 0 || m < 0 || (i ? k > z[i - 1] - a[i - 1] : k > 0)) throw broken(); a[i] = total; total += k + m; z[i] = total; q += m; if (q > b.length || total > 1024 * MB) throw broken() }
  const buf = new Uint8Array(total)
  q = more.at
  for (let i = 0; i < n; i++) { const k = keep.pairs[2 * i], m = more.pairs[2 * i]; if (k) buf.copyWithin(a[i], a[i - 1], a[i - 1] + k); buf.set(b.subarray(q, q + m), a[i] + k); q += m }
  return { n, buf, a, z }
}

// ── a value as a cell ──
const exact = (pairs, k, whole) => { const v = (BigInt(pairs[2 * k + 1]) << 32n) | BigInt(pairs[2 * k] >>> 0); return whole ? BigInt.asUintN(64, v) : v }
const bigOf = (b, a, z) => { let v = z > a && b[a] > 127 ? -1n : 0n; for (let i = a; i < z; i++) v = (v << 8n) | BigInt(b[i]); return v }
function pointed(v, scale) { const s = String(v < 0n ? -v : v).padStart(scale + 1, '0'); return (v < 0n ? '-' : '') + (scale > 0 ? `${s.slice(0, -scale)}.${s.slice(-scale)}` : s + (scale < 0 && v ? '0'.repeat(-scale) : '')) }
const hex = (b, a, z) => Array.from(b.subarray(a, z), (x) => x.toString(16).padStart(2, '0')).join('')
function half(lo, hi) { const e = (hi >> 2) & 31, m = ((hi & 3) << 8) | lo, s = hi > 127 ? -1 : 1; return e === 31 ? (m ? NaN : s * Infinity) : s * (e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -14 * (m / 1024)) }
/** (to, values, k): writes value k. */
function writerOf({ type, as, scale }) {
  if (type === BOOL) return (to, v, k) => to.flag(v.nums[k] === 1)
  if (as === 'date') return (to, v, k) => to.second(v.nums[k] * 86400)
  if (as === 'stamp') return (to, v, k) => to.second(Math.floor(v.nums[k] / scale))
  if (as === 'time') return (to, v, k) => to.number(Math.floor(v.nums[k] / scale) / 3600)
  if (as === 'stamp96') return (to, v, k) => { const d = new DataView(v.buf.buffer, v.buf.byteOffset + v.a[k], 12); to.second((d.getUint32(8, true) - 2440588) * 86400 + Math.floor((d.getUint32(0, true) + d.getUint32(4, true) * TWO32) / 1e9)) }
  if (as === 'decimal') return type > LONG ? (to, v, k) => to.text(pointed(bigOf(v.buf, v.a[k], v.z[k]), scale)) : (to, v, k) => to.text(pointed(Math.abs(v.nums[k]) < SAFE ? BigInt(v.nums[k]) : exact(v.pairs, k), scale))
  if (as === 'uuid') return (to, v, k) => to.text(hex(v.buf, v.a[k], v.z[k]).replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-'))
  if (as === 'half') return (to, v, k) => to.number(half(v.buf[v.a[k]], v.buf[v.a[k] + 1]))
  if (type > DOUBLE) return (to, v, k) => to.raw(v.buf, v.a[k], v.z[k])
  if (type === FLOAT) return (to, v, k) => to.single(v.nums[k])
  if (type === LONG) return (to, v, k) => { const x = v.nums[k]; if (Math.abs(x) < SAFE) to.number(x); else to.text(String(exact(v.pairs, k, as === 'unsigned'))) }
  return (to, v, k) => to.number(v.nums[k])
}
// A column of bytes that nobody calls a text: is it one?
function isText({ values }) { if (!values?.buf) return true; for (let i = 0; i < Math.min(200, values.n); i++) { const b = values.buf.subarray(values.a[i], values.z[i]); if (b.some((c) => c < 9)) return false; try { strict.decode(b) } catch { return false } } return true }

/** The table as a text, see index.js. */
export async function parquet(blob, options) {
  const { control, most = Infinity } = options, { fields, rows, groups } = await headOf(blob), all = columnsOf(fields)
  const nested = all.filter((c) => c.repeat), raw = all.filter((c) => !c.repeat && c.as === 'raw')
  let list = all.map((c, at) => ({ ...c, at })).filter((c) => !c.repeat && c.as !== 'raw')
  const store = makeStore(options), to = makeRows(store), limit = Math.max(4096 * MB, 100 * blob.size)
  if (!all.length) throw friendly('There are no columns in this Parquet file.', 'EMPTY')
  if (list.length > LIMITS.columns) throw friendly(`This table has more than ${many(LIMITS.columns)} columns. That is the most that can be read.`, 'COLUMNS')
  let whole = true, read = 0, hours = false
  const window = Math.min(MB, Math.max(65536, Math.floor((64 * MB) / Math.max(1, list.length))), most < 8 * MB ? MB / 4 : MB), onRead = (n) => options.onRead?.(n, read)
  const begin = (g, c) => { const meta = g[1]?.[c.at]?.[3]; if (!meta || g[1][c.at][1]) throw broken(); return makeColumn(blob, c, meta, g[3], { control, onRead, window }) }
  try {
    for (const c of list.filter((c) => c.as === 'perhaps')) { const g = groups.find((g) => g[3] > 0); if (!g) break; const first = begin(g, c); await first.more(); if (!isText(first)) { raw.push(c); list = list.filter((x) => x !== c) } }
    const names = list.map((c) => c.name)
    if (!list.length) throw friendly('The columns of this Parquet file hold only lists or raw bytes. A model here learns from numbers and classes.', 'EMPTY')
    to.names(names)
    for (const g of groups) {
      if (!(g[3] >= 0)) throw broken()
      if (!g[3]) continue
      const columns = list.map((c) => begin(g, c)), write = list.map(writerOf), d = list.length
      hours ||= list.some((c) => c.as === 'time')
      for (let left = g[3]; left > 0;) {
        let m = Math.min(left, 2000)
        for (const c of columns) { if (c.i === c.n) await c.more(); m = Math.min(m, c.n - c.i) }
        for (let r = 0; r < m; r++) {
          for (let j = 0; j < d; j++) {
            const c = columns[j]
            if (c.there !== null && c.there[c.i] === 0) to.gap(); else { const k = c.k++; write[j](to, c.values, c.index === null ? k : c.index[k]) }
            c.i++
          }
          to.end()
        }
        left -= m; read += m
        if (to.full) { await to.flush(); await goOn(control) }
        if (to.size > most) { whole = read === rows; break }
        if (to.size > limit) throw friendly('As a table, this file would be more than a hundred times as large. That is no ordinary one, so it was not read any further.', 'BOMB')
      }
      if (!whole || to.size > most) break
    }
    if (whole && read !== rows) { if (to.size > most) whole = false; else throw broken() }
    await to.flush()
    const notes = [], say = (l, what) => { if (l.length) notes.push(`${count(l.length, 'column')} ${l.length === 1 ? 'holds' : 'hold'} ${what} and ${l.length === 1 ? 'is' : 'are'} left out: ${l.slice(0, 3).map((c) => `"${c.name.slice(0, 60)}"`).join(', ')}${l.length > 3 ? ', …' : ''}.`) }
    say(nested, 'lists'); say(raw, 'raw bytes')
    if (hours) notes.push('Times of day are read as hours: 13:30 is 13.5.')
    if (to.blank) notes.push(`${count(to.blank, 'row')} without any value ${to.blank === 1 ? 'is' : 'are'} left out.`)
    const { size } = store, text = await store.done()
    return { blob: text, name: options.name, format: 'parquet', how: { header: true, names, width: names.length }, notes, tables: null, part: null, whole, rows, total: whole ? size : (size / read) * rows, drop: store.drop, place: store.place }
  } catch (e) { await store.drop(); throw e }
}
