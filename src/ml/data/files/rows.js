// A table on its way into a text: cells in, CSV in UTF-8 out. Everything is written as bytes, because most cells come as bytes or numbers.
//   const to = makeRows(store); to.text('a'); to.number(1.5); to.gap(); to.end(); if (to.full) await to.flush()
// Numbers are written as JavaScript writes them, so reading them gives the same number again to the last bit. Infinity becomes 1e999: a number, and too large to be one.
import { LIMITS } from '../limits.js'
import { MB } from './source.js'

const TEN = Float64Array.from({ length: 13 }, (_, i) => Number(`1e${i - 4}`)), UP = Float64Array.from({ length: 23 }, (_, i) => Number(`1e${i}`))
const COMMA = 44, LINE = 10, QUOTE = 34, BACK = 13, coder = new TextEncoder()

export function makeRows(store) {
  let buf = new Uint8Array(1.25 * MB), at = 0, row = 0, cells = 0, filled = 0, before = -1, head = new Uint8Array(10)
  const room = (n) => { if (at + n > buf.length) { const big = new Uint8Array(Math.max(buf.length * 2, at + n)); big.set(buf); buf = big } }
  const cell = (n) => { room(n + 2); if (cells++) buf[at++] = COMMA }
  const digits = (v, n) => { for (let p = at + n - 1; p >= at; p--) { buf[p] = 48 + (v % 10); v = (v / 10) | 0 } at += n }
  const ascii = (s) => { for (let i = 0; i < s.length; i++) buf[at++] = s.charCodeAt(i) }
  const me = {
    /** Rows that were written, without the head. */
    rows: 0, blank: 0,
    get full() { return at > MB },
    get size() { return store.size + at },
    gap() { cell(0) },
    /** UTF-8 from a to b. */
    raw(from, a, b) {
      if (b - a > LIMITS.cellChars) { b = a + LIMITS.cellChars; while (b > a && (from[b] & 0xc0) === 0x80) b-- }       // longer ones would be taken for a quote that never closes
      let odd = false
      for (let i = a; i < b; i++) { const c = from[i]; if (c === COMMA || c === QUOTE || c === LINE || c === BACK) { odd = true; break } }
      if (b > a) filled++
      cell(odd ? 2 * (b - a) + 2 : b - a)
      if (!odd) { if (b - a < 24) for (let i = a; i < b; i++) buf[at++] = from[i]; else { buf.set(from.subarray(a, b), at); at += b - a } return }
      buf[at++] = QUOTE
      for (let i = a; i < b; i++) { if (from[i] === QUOTE) buf[at++] = QUOTE; buf[at++] = from[i] }
      buf[at++] = QUOTE
    },
    text(s) {
      const n = s.length
      let plain = true
      for (let i = 0; i < n; i++) { const c = s.charCodeAt(i); if (c > 127 || c === COMMA || c === QUOTE || c === LINE || c === BACK) { plain = false; break } }
      if (!plain || n > LIMITS.cellChars) { const b = coder.encode(s); me.raw(b, 0, b.length); return }
      if (n) filled++
      cell(n); ascii(s)
    },
    number(v) {
      if (v !== v) { cell(0); return }
      filled++
      cell(26)
      if (v === (v | 0) && v < 1e9 && v > -1e9) {
        if (v < 0) { buf[at++] = 45; v = -v }
        digits(v, v < 10 ? 1 : v < 100 ? 2 : v < 1000 ? 3 : v < 10000 ? 4 : v < 1e5 ? 5 : v < 1e6 ? 6 : v < 1e7 ? 7 : v < 1e8 ? 8 : 9)
      } else ascii(v === Infinity ? '1e999' : v === -Infinity ? '-1e999' : String(v))
    },
    /** A number of 32 bits in as few digits as tell it from its neighbours: 0.1 and not 0.10000000149011612. */
    single(v) {
      const a = v < 0 ? -v : v
      if (!(a >= 1e-4 && a < 1e7) || v === (v | 0)) { me.number(v); return }
      let e = -4
      while (a >= TEN[e + 5]) e++
      for (let k = 6 - e; ; k++) {                                                // 7 digits, then 8, and 9 are always enough
        const p = UP[k]
        let m = (a * p + 0.5) | 0                                                // below 2^31: at most 9 digits
        if (Math.fround(m / p) !== a && k < 8 - e) continue
        while (k > 0 && m % 10 === 0) { m = (m / 10) | 0; k-- }
        filled++
        cell(26)
        if (v < 0) buf[at++] = 45
        let n = k + 1
        while (m >= UP[n]) n++                                                   // at least one digit before the point
        for (let q = at + n, i = 0; i <= n; i++, q--) { if (i === k) { buf[q] = 46; continue } buf[q] = 48 + (m % 10); m = (m / 10) | 0 }
        at += n + 1
        return
      }
    },
    flag(v) { filled++; cell(5); ascii(v ? 'true' : 'false') },
    /** Days since 1970, with a fraction for the time of day, to the second. */
    day(v) { me.second(Math.round(v * 86400)) },
    /** Whole seconds since 1970 as a date. */
    second(all) {
      const day = Math.floor(all / 86400), s = all - day * 86400
      if (!(day > -719163 && day < 2932897)) { cell(0); return }                    // the years 1 to 9999
      filled++; cell(19)
      if (day !== before) {
        // from the days to the date: March first, so that the leap day is the last one of a year
        const z = day + 719468, c = Math.floor(z / 146097), d = z - c * 146097, y = Math.floor((d - Math.floor(d / 1460) + Math.floor(d / 36524) - Math.floor(d / 146096)) / 365), e = d - (365 * y + Math.floor(y / 4) - Math.floor(y / 100)), m = Math.floor((5 * e + 2) / 153)
        const from = at
        digits(y + c * 400 + (m > 9 ? 1 : 0), 4); buf[at++] = 45; digits(m < 10 ? m + 3 : m - 9, 2); buf[at++] = 45; digits(e - Math.floor((153 * m + 2) / 5) + 1, 2)
        head = buf.slice(from, at); before = day
      } else { buf.set(head, at); at += 10 }
      if (s) { buf[at++] = 32; digits((s / 3600) | 0, 2); buf[at++] = 58; digits(((s / 60) | 0) % 60, 2); buf[at++] = 58; digits(s % 60, 2) }
    },
    /** Empty cells up to so many in all. */
    upTo(width) { while (cells < width) cell(0) },
    get cells() { return cells },
    /** Takes the row out again that was just written, and puts one in that was. skip: so many empty cells at its beginning are dropped. */
    cut() { const out = { bytes: buf.slice(row, at), cells, filled }; at = row; cells = filled = 0; return out },
    paste(cut, skip) { const b = cut.bytes.subarray(skip); room(b.length); buf.set(b, at); at += b.length; cells = cut.cells - skip; filled = cut.filled },
    /** The row is done. One without anything in it would be an empty line in a table of one column: it is only counted. */
    end() {
      if (cells < 2 && !filled) { me.blank++; at = row } else { room(1); buf[at++] = LINE; me.rows++ }
      row = at; cells = filled = 0
    },
    /** The names of the columns. */
    names(list) { for (const n of list) me.text(n); if (list.length === 1 && !list[0]) { at = row; cells = 0; me.text('value') } me.end(); me.rows = 0; me.blank = 0 },
    /** The rows that are done go to the store. */
    async flush() { if (row) { const n = row; await store.write(buf.subarray(0, n)); buf.copyWithin(0, n, at); at -= n; row = 0 } },
  }
  return me
}
