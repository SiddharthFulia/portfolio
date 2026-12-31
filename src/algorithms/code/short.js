// The compiler service takes a program of 20 KB with all its tests. A list of 100,000
// numbers fits into that only when it is regular, and the hardest inputs mostly are: all
// equal, rising, the same few again and again. So such a list is written as steps:
//
//   n, back, add     the next n numbers: each is the one `back` places before, plus `add`
//   -n, a, b, …      n numbers as they are
//
//   [5, 6, 7, …, 1000]   ->   -1, 5, 995, 1, 1
//
// Letters go as their numbers. A list of lists goes as two: how long each one is, and
// all that is in them. langs/java.js and langs/cpp.js make the values again (`many`).
import { typeOf } from './values.js'

const LONG = 60 // entries; a shorter list is written as it is
const FAR = 64 // how far back it looks for a pattern
const SAME = 6 // from here on a step is shorter than the numbers

export function pack(x) {
  const out = []
  let from = 0
  const plain = (to) => { if (to > from) { out.push(from - to); for (let i = from; i < to; i++) out.push(x[i]) } }
  for (let i = 0; i < x.length;) {
    let most = 0, far = 0
    for (let back = 1; back <= FAR && back <= i && i + most < x.length; back++) {
      const add = x[i] - x[i - back]
      let n = 1
      while (i + n < x.length && x[i + n] - x[i + n - back] === add) n++
      if (n > most) [most, far] = [n, back]
    }
    if (most < SAME) { i++; continue }
    plain(i)
    out.push(most, far, x[i] - x[i - far])
    from = i += most
  }
  plain(x.length)
  return out
}
/** The other way round, as the programs do it. */
export function unpack(steps) {
  const x = []
  for (let i = 0; i < steps.length;) {
    const n = steps[i++]
    if (n > 0) { const back = steps[i++], add = steps[i++]; for (let k = 0; k < n; k++) x.push(x[x.length - back] + add) } else for (let k = n; k < 0; k++) x.push(steps[i++])
  }
  return x
}

const codes = (list) => list.map((c) => c.codePointAt(0))
// What is in a value, as lists of numbers. Null where there is no way to say it in numbers.
function numbersOf(type, v) {
  const { base, depth } = typeOf(type)
  if (base === 'tree') return depth ? null : { gone: v.map((x) => +(x === null)), all: v.filter((x) => x !== null) }
  if (base === 'list') return depth ? null : { all: v }
  if (base === 'ring') return { all: v.cells }
  const deep = depth + (base === 'string')
  if (!['int', 'long', 'char', 'bool', 'string'].includes(base) || deep < 1 || deep > 2) return null
  const rows = deep === 2 ? v.map((r) => [...r]) : null, all = rows ? rows.flat() : [...v]
  return { ...(rows && { wide: rows.map((r) => r.length) }), all: base === 'char' || base === 'string' ? codes(all) : base === 'bool' ? all.map(Number) : all }
}
const kept = new WeakMap()
/** { wide?, gone?, all } in steps, for a long list that gets much shorter that way; otherwise null. */
export function short(type, v) {
  if (v === null || typeof v !== 'object') return typeof v === 'string' && v.length >= LONG ? work(type, v) : null
  if (!kept.has(v)) kept.set(v, work(type, v))
  return kept.get(v)
}
function work(type, v) {
  const parts = numbersOf(type, v)
  // Letters outside ASCII are more than one byte in C++, and a double-sized number is not exact here.
  if (!parts || Object.values(parts).reduce((n, x) => n + x.length, 0) < LONG || (/char|string/.test(type) && parts.all.some((c) => c > 126 || c < 32)) || parts.all.some((x) => Math.abs(x) > 2 ** 51)) return null
  const steps = Object.fromEntries(Object.entries(parts).map(([k, x]) => [k, pack(x)]))
  const letters = (x) => Object.values(x).reduce((sum, list) => sum + list.reduce((n, y) => n + String(y).length + 1, 0), 0)
  return letters(steps) + 60 < letters(parts) * (/char|string/.test(type) ? 0.3 : 0.8) ? steps : null
}
