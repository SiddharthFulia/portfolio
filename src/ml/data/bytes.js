// A table read straight out of its bytes. Only cells that are not plain numbers ever become texts, so gigabytes go through quickly.
// The rules for quotes, line ends and trimming are those of makeCutter in cells.js, the meaning of a cell is that of numberIn and dateIn.
import { dateIn, isMissing, numberIn } from './cells.js'
import { LIMITS } from './limits.js'

const QUOTE = 34, LINE = 10, BACK = 13, SPACE = 32, TAB = 9
const strict = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }), old = new TextDecoder('windows-1252')
const textIn = (part, s) => { try { return strict.decode(part) } catch { s.old = true; return old.decode(part) } }     // old exports are often not UTF-8

const blank = (c) => c === SPACE || (c < 14 && c > 8)
// "Ann,1 … "Cid",3: a quote that was never closed ends at the next one that opens, in the middle of a cell of another row
const torn = (buf, a, q, end, s) => { for (let i = a; i < q; i++) if (buf[i] === LINE || buf[i] === BACK) return textIn(buf.subarray(q + 1, end), s).trim() !== ''; return false }

// The bounds of the cells of one row after the other. scan(buf, at, end, last) gives the place after the row, -1 when the row is not
// complete (open: so many bytes came since a quote that has no end yet), -2 when nothing is left, -3 when a quote ends in the middle of
// a cell of another row. buf needs one spare byte after `end`. Then: count, from[i], to[i], kind[i] (0 plain, 1 in quotes, 2 in quotes
// with "" or with something behind them). old: some cell was not written in UTF-8.
export function makeScanner({ separator = ',', framed = false, most = LIMITS.columns * 2 } = {}) {
  const sep = separator.charCodeAt(0), loose = separator === ' '
  const stops = new Uint8Array(256)
  stops[sep] = stops[LINE] = stops[BACK] = 1
  if (loose) stops[TAB] = 1
  const from = new Int32Array(most + 2), to = new Int32Array(most + 2), kind = new Uint8Array(most + 2)
  const me = {
    from, to, kind, count: 0, open: 0, old: false, text: null,
    scan(buf, start, end, last) {
      let at = start, count = 0
      me.open = 0
      if (at >= end) return -2
      buf[end] = LINE                                              // a guard: the loops below stop here without asking
      for (;;) {
        if (loose) while (at < end && (buf[at] === SPACE || buf[at] === TAB)) at++
        let a = at, k = 0, b
        if (buf[at] === QUOTE && at < end) {
          k = 1; a = at + 1
          let q = a
          for (;;) {
            while (q < end && buf[q] !== QUOTE) q++
            if (q >= end) { me.open = end - a + 1; return -1 }     // with `last`: a quote that is never closed
            if (q + 1 >= end && !last) return -1                   // the next bytes tell whether this quote is doubled
            if (q + 1 < end && buf[q + 1] === QUOTE) { k = 2; q += 2; continue }
            break
          }
          b = q; at = q + 1
          while (stops[buf[at]] === 0) at++
          if (at > end) at = end
          if (at > q + 1) { k = 2; b = at; if ((at < end || last) && torn(buf, a, q, at, me)) return -3 }
        } else {
          while (stops[buf[at]] === 0) at++
          b = at
        }
        if (!(loose && k === 0 && a === b)) { if (count < most) { from[count] = a; to[count] = b; kind[count] = k } count++ }
        if (at >= end) { if (!last) return -1; break }
        const c = buf[at]
        if (c === LINE) { at++; break }
        if (c === BACK) {
          if (at + 1 >= end && !last) return -1                    // \r\n may be cut in two
          at += at + 1 < end && buf[at + 1] === LINE ? 2 : 1
          break
        }
        at++
        if (at >= end) { if (!last) return -1; if (count < most) { from[count] = at; to[count] = at; kind[count] = 0 } count++; break }
      }
      me.count = count
      return at
    },
    // nothing but a line end: not even a row of the head
    line: (buf) => me.count === 0 || (me.count === 1 && none(buf, 0)),
    // What is this row below the head? 1 a row of data, 0 an empty line or the line under the head of a framed table (| --- | --- |),
    // -1 cells with nothing in any of them. Takes the two empty cells outside the frame away.
    data(buf) {
      if (me.line(buf)) return 0
      if (framed) {
        if (none(buf, 0)) { from.copyWithin(0, 1, me.count); to.copyWithin(0, 1, me.count); kind.copyWithin(0, 1, me.count); me.count-- }
        if (me.count > 1 && none(buf, me.count - 1)) me.count--
        let i = 0
        while (i < me.count && /^:?-+:?$/.test(cellText(buf, me, i))) i++
        if (i === me.count) return 0
      }
      for (let i = 0; i < me.count; i++) if (!none(buf, i)) return 1
      return -1
    },
  }
  const none = (buf, i) => i >= most || from[i] >= to[i] || ((kind[i] === 2 || blank(buf[from[i]]) || buf[from[i]] > 127) && cellText(buf, me, i) === '')
  return me
}

// The text of cell i, as makeCutter gives it.
export function cellText(buf, s, i) {
  if (i >= s.count || i >= s.from.length) return ''
  const a = s.from[i], b = s.to[i]
  if (a >= b) return ''
  if (s.kind[i] < 2) return textIn(buf.subarray(a, b), s).trim()
  let out = '', at = a
  for (;;) {                                                       // "" is one quote, and what follows the closing quote belongs to the cell
    let q = at
    while (q < b && buf[q] !== QUOTE) q++
    if (q >= b) return (out + textIn(buf.subarray(at, b), s)).trim()
    if (buf[q + 1] === QUOTE && q + 1 < b) { out += textIn(buf.subarray(at, q + 1), s); at = q + 2; continue }
    return (out + textIn(buf.subarray(at, q), s) + textIn(buf.subarray(q + 1, b), s)).trim()
  }
}

const TEN = Float64Array.from({ length: 23 }, (_, i) => Number(`1e${i}`))
const ascii = (buf, a, b) => { let t = ''; for (let i = a; i < b; i++) t += String.fromCharCode(buf[i]); return t }
const BIG = 9007199254740992
const SPLIT = 134217729
// A plain number between two places, exactly what Number() gives; undefined when it is not plain, then numberIn has to look at it.
// m is exact below 2^53 and so are the powers of ten up to 22, so one division rounds once, as it should.
export function plainNumber(buf, a, b, dec) {
  const size = b - a
  if (size < 11 && size > 0) {                                     // most numbers are short: whole arithmetic is enough for 9 digits
    const sign = buf[a] === 45 ? 1 : 0
    let m = 0, dot = -1, p = a + sign
    if (buf[p] !== 48 || p + 1 === b || buf[p + 1] === dec) {
      for (; p < b; p++) {
        const c = buf[p] - 48
        if (c >= 0 && c <= 9) m = (m * 10 + c) | 0
        else if (buf[p] === dec && dot < 0) dot = p
        else break
      }
      const digits = size - sign - (dot < 0 ? 0 : 1)
      if (p === b && digits > 0 && digits < 10) { const v = dot < 0 ? m : m / TEN[b - dot - 1]; return sign ? -v : v }
    }
  }
  let i = a, c = buf[i], minus = false
  if (c === 45) { minus = true; i++ } else if (c === 43) i++
  const first = i
  let m = 0, low = 0, more = 0
  while (i < b && (c = buf[i] - 48) >= 0 && c <= 9) { if (m < 1e14) m = m * 10 + c; else { low = low * 10 + c; more++ } i++ }
  const whole = i - first
  if (whole > 1 && buf[first] === 48 && i === b) return undefined                       // 007 is a code, not an amount
  let e = 0
  if (i < b && buf[i] === dec) {
    const f = ++i
    while (i < b && (c = buf[i] - 48) >= 0 && c <= 9) { if (m < 1e14) m = m * 10 + c; else { low = low * 10 + c; more++ } i++ }
    e = f - i
    if (whole === 0 && e === 0) return undefined
  } else if (whole === 0) return undefined
  if (i < b && (buf[i] | 32) === 101) {
    let s = 1, x = 0
    i++
    if (buf[i] === 45) { s = -1; i++ } else if (buf[i] === 43) i++
    const f = i
    while (i < b && (c = buf[i] - 48) >= 0 && c <= 9) { x = x * 10 + c; i++ }
    if (i === f || i - f > 5) return undefined
    e += s * x
  }
  if (i !== b) return undefined
  if (more) {
    // 16 to 22 digits: m and the rest stay apart
    if (more > 7) return undefined
    const v = long(m, low, more, e)
    return v === undefined ? undefined : minus ? -v : v
  }
  if (e < -22 || e > 22) { if (m === 0) return minus ? -0 : 0; return undefined }
  const v = e < 0 ? m / TEN[-e] : m * TEN[e]
  return minus ? -v : v
}
// (m · 10^more + low) · 10^e for 16 to 22 digits. Worked out with a second double for the remainder; when the result lies too near to the
// middle between two doubles to be sure, undefined.
function long(m, low, more, e) {
  if (e > 0 || e < -22) return undefined
  const p = TEN[more]
  // hi + lo = m · p exactly (Dekker), then + low
  let t = SPLIT * m; const mh = t - (t - m), ml = m - mh
  t = SPLIT * p; const ph = t - (t - p), pl = p - ph
  let hi = m * p, lo = ((mh * ph - hi) + mh * pl + ml * ph) + ml * pl
  const s = hi + low, bb = s - hi
  lo += (hi - (s - bb)) + (low - bb); hi = s
  if (e === 0) { const v = hi + lo; return sure(v, (hi - v) + lo) ? v : undefined }
  const d = TEN[-e], q = hi / d
  // the remainder of the first division
  t = SPLIT * q; const qh = t - (t - q), ql = q - qh
  t = SPLIT * d; const dh = t - (t - d), dl = d - dh
  const w = q * d, we = ((qh * dh - w) + qh * dl + ql * dh) + ql * dl
  const r = (((hi - w) - we) + lo) / d, v = q + r
  return sure(v, (q - v) + r) ? v : undefined
}
// is the rest clearly smaller than half the distance to the next double?
const one = new Float64Array(1), two = new Uint32Array(one.buffer)
const sure = (v, rest) => { one[0] = v; two[1] &= 0x7ff00000; two[0] = 0; return Math.abs(rest) < one[0] * 1.1091e-16 }      // 2^-53 and a little less

// One cell as a number: NaN when it is missing or not one. s: the scanner after a row; s.text is the cell when it had to be read as a text, else null.
export function numberCell(buf, s, i, dec, decimal) {
  s.text = null
  if (i >= s.count) return NaN
  let a = s.from[i], b = s.to[i]
  if (s.kind[i] < 2) {
    while (a < b && blank(buf[a])) a++
    while (b > a && blank(buf[b - 1])) b--
    if (a === b) return NaN
    const v = plainNumber(buf, a, b, dec)
    if (v !== undefined) return v > LIMITS.largest || v < -LIMITS.largest ? NaN : v
    if (b - a > 400 && !onlyNumber(buf, a, b, dec)) return NaN
    if (buf[a + 4] === 45 && buf[a + 7] === 45 && plainDate(buf, a, b) !== undefined) return NaN                // 2021-03-04 is no number, and a column of dates is long
    if (dec === 46 && b - a < 40 && onlyNumber(buf, a, b)) { const w = numberIn(ascii(buf, a, b), decimal); return Math.abs(w) <= LIMITS.largest ? w : NaN }
  }
  const text = s.text = cellText(buf, s, i)
  if (isMissing(text)) return NaN
  const v = numberIn(text, decimal)
  return Math.abs(v) <= LIMITS.largest ? v : NaN
}
const onlyNumber = (buf, a, b, dec = 46) => { for (let i = a; i < b; i++) { const c = buf[i]; if (!((c >= 48 && c <= 57) || c === dec || c === 45 || c === 43 || c === 101 || c === 69)) return false } return true }

// 2021-03-04, also with a time behind it (2021-03-04 05:06:07), as days since 1970 straight from the bytes. undefined: written in another way.
export function plainDate(buf, a, b) {
  const size = b - a
  if ((size !== 10 && size !== 19 && size !== 16) || buf[a + 4] !== 45 || buf[a + 7] !== 45) return undefined
  const two = (p) => { const u = buf[p] - 48, v = buf[p + 1] - 48; return u >= 0 && u <= 9 && v >= 0 && v <= 9 ? u * 10 + v : 10000 }
  const y = two(a) * 100 + two(a + 2), m = two(a + 5), d = two(a + 8)
  if (y < 100 || y > 9999 || m < 1 || m > 12 || d < 1 || d > (m === 2 ? (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28) : m === 4 || m === 6 || m === 9 || m === 11 ? 30 : 31)) return undefined
  const day = days(y, m, d)
  if (size === 10) return day
  if ((buf[a + 10] !== 32 && buf[a + 10] !== 84) || buf[a + 13] !== 58 || (size === 19 && buf[a + 16] !== 58)) return undefined
  const h = two(a + 11), min = two(a + 14), s = size === 19 ? two(a + 17) : 0
  return h > 24 || min > 59 || s > 60 ? undefined : (day * 86400000 + ((h * 60 + min) * 60 + s) * 1000) / 86400000
}
// The cells of a column of dates. All other ways to write one are left to dateIn; its last text is remembered, because dates often repeat.
export function makeDates(order) {
  let text = null, value = NaN
  return (buf, s, i) => {
    if (i >= s.count) return NaN
    if (s.kind[i] < 2) { const v = plainDate(buf, s.from[i], s.to[i]); if (v !== undefined) return v }
    const t = cellText(buf, s, i)
    if (t !== text) { text = t; value = isMissing(t) ? NaN : dateIn(t, order) }
    return value
  }
}
// Days since 1970 of a date of the Gregorian calendar, for years after 0: March first, so that the leap day is the last day of a year.
function days(y, m, d) {
  const a = m < 3 ? y - 1 : y, c = Math.floor(a / 400), in400 = a - c * 400
  const day = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1
  return c * 146097 + in400 * 365 + Math.floor(in400 / 4) - Math.floor(in400 / 100) + day - 719468
}

// Words with a number each, found by their bytes: no text is made for a word that was seen before. add = false only looks.
// index(buf, s, i) gives the place of the cell's text in `words`, -1 when it is missing, -2 when it is new and there is no room (or add is false).
export function makeWords(most, { longest = 4 * LIMITS.nameChars, add = true, known = null } = {}) {
  const size = 1024, slots = new Int32Array(size).fill(-1), hash = [], parts = [], place = [], words = [], byText = new Map()
  const enter = (h, bytes, at) => { let k = h & (size - 1); while (slots[k] >= 0) k = (k + 1) & (size - 1); slots[k] = hash.length; hash.push(h); parts.push(bytes); place.push(at) }
  if (known) known.forEach((w, i) => { words.push(w); byText.set(w, i) })
  return {
    words,
    index(buf, s, i) {
      if (i >= s.count) return -1
      let a = s.from[i], b = s.to[i]
      while (a < b && blank(buf[a])) a++
      while (b > a && blank(buf[b - 1])) b--
      if (a === b && s.kind[i] < 2) return -1
      const n = b - a
      if (n > longest && Number.isNaN(numberIn(cellText(buf, s, i)))) return -2
      let h = n
      for (let p = a; p < b; p++) h = Math.imul(h ^ buf[p], 16777619)
      h ^= h >>> 15
      h ^= s.kind[i] === 2 ? 0x55555555 : 0
      let k = h & (size - 1)
      for (let e; (e = slots[k]) >= 0; k = (k + 1) & (size - 1)) {
        if (hash[e] !== h) continue
        const w = parts[e]
        if (w.length !== n) continue
        let j = 0
        while (j < n && w[j] === buf[a + j]) j++
        if (j === n) return place[e]
      }
      // the first time these bytes come: what do they say?
      const text = cellText(buf, s, i)
      let at = isMissing(text) ? -1 : byText.get(text) ?? -2
      if (at === -2 && add) { if (words.length >= most || (text.length > LIMITS.nameChars && Number.isNaN(numberIn(text)))) return -2; at = words.length; words.push(text); byText.set(text, at) }
      if (hash.length < size / 2) enter(h, buf.slice(a, b), at)
      return at
    },
  }
}

// UTF-16 (Excel calls it "Unicode text") as UTF-8, piece by piece. units(buf, a, b): how many letters of two bytes these UTF-8 bytes were.
export function wideReader(label) {
  const decoder = new TextDecoder(label), encoder = new TextEncoder()
  return (bytes, last) => encoder.encode(decoder.decode(bytes, { stream: !last }))
}
export function units(buf, a, b) {
  let n = 0
  for (let i = a; i < b; i++) { const c = buf[i]; if (c < 128 || c >= 192) n += c >= 240 ? 2 : 1 }
  return n
}
