// The values that go into a solution and come out of it: types, reading what a
// visitor typed, comparing answers.
//
// Types: int long double bool string char, with [] for lists (int[], int[][]);
// tree (level by level, null for a gap), list (a linked list, written as a list),
// ring (a linked list whose last node leads back: { cells: [4, 7, 9], back: 1 }, null for an end).
import { spell } from '../scene/words.js'
import { typeOf } from './forms.js'

export { typeOf }
const NUMBER = { int: 'whole number', long: 'whole number', double: 'number' }
const NAMES = { int: 'whole number', long: 'whole number', double: 'number', bool: 'true or false', string: 'text', char: 'single letter', tree: 'tree', list: 'list of whole numbers', ring: 'linked list' }

/** How a list or a tree is typed, shown with the first entries of a sample. `values` are those of the samples. */
export function hintOf(type, values) {
  const { base, depth } = typeOf(type), value = values.find((v) => v?.length)
  if (base === 'ring') { const v = values.find((x) => x.back !== null) ?? values[0]; return `Such as ${typed(type, v)}${v.back === null ? '' : `. The last node leads back to place ${v.back}, counted from 0${values.some((x) => x.back === null && x.cells.length) ? '. Leave this out for a list with an end' : ''}`}` }
  if (!value || base === 'calls' || (!depth && !['tree', 'list'].includes(base))) return ''
  let n = depth === 2 ? 2 : base === 'tree' ? 7 : 4
  while (n > 1 && typed(type, value.slice(0, n)).length > 44) n--
  return `${base === 'tree' ? 'Level by level, null for a gap: ' : 'Such as '}${typed(type, value.slice(0, n)).replace(/(, null)+$/, '')}`
}

/** How an input is written into its field. A plain list goes without its outer brackets. */
export function typed(type, value) {
  const { base, depth } = typeOf(type)
  const words = (v) => (Array.isArray(v) ? v.map(words).join(', ') : v === null ? 'null' : String(v))
  if (base === 'ring') return `${words(value.cells)}${value.back === null ? '' : ` back to ${value.back}`}`
  if (base === 'tree' || base === 'list' || depth === 1) return words(value)
  if (type === 'calls') return value.map(([name, ...args]) => [name, ...args.map(spell)].join(' ')).join(', ')
  if (depth) return value.map((row) => `[${words(row)}]`).join(', ')
  return words(value)
}

const fail = (text) => { throw new Error(text) }
const short = (t) => `“${t.length > 24 ? `${t.slice(0, 24)}…` : t}”`
function one(base, text, name) {
  const t = text.trim()
  if (base in NUMBER) {
    if (!/^-?\d+(\.\d+)?$/.test(t) || (base !== 'double' && t.includes('.'))) fail(t ? `${name}: ${short(t)} is not a ${NUMBER[base]}.` : `${name} is empty.`)
    const n = Number(t)
    if (base === 'int' && Math.abs(n) > 2147483647) fail(`${name}: ${short(t)} is too large for a 32-bit number.`)
    return n || 0
  }
  if (base === 'bool') return /^(true|yes|1)$/i.test(t) ? true : /^(false|no|0)$/i.test(t) ? false : fail(`${name}: ${short(t)} is neither true nor false.`)
  const plain = /^(["']).*\1$/s.test(t) ? t.slice(1, -1) : t
  if (base === 'char' && [...plain].length !== 1) fail(`${name}: ${short(plain)} is not a single letter.`)
  const odd = plain.search(/[^\x20-\x7e]/)
  if (odd >= 0) fail(`${name}: only plain letters, digits and signs work here, not ${short([...plain.slice(odd)][0])} at place ${odd + 1}.`)
  return plain
}
// Splits at the commas (or spaces, for numbers) that are not inside brackets or quotes.
function parts(text, spaces) {
  const out = []
  let depth = 0, quote = '', from = 0
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quote) { if (c === quote) quote = '' } else if (c === '"') quote = c
    else if (c === '[' || c === '(') depth++
    else if (c === ']' || c === ')') depth--
    else if (!depth && (c === ',' || (spaces && /\s/.test(c)))) { out.push(text.slice(from, i)); from = i + 1 }
    if (depth < 0) fail(`There is a closing bracket too many, at place ${i + 1}.`)
    if (depth > 2) fail(`There are too many brackets inside each other, at place ${i + 1}.`)
  }
  if (quote) fail('A quotation mark is not closed.')
  if (depth) fail('A bracket is not closed.')
  out.push(text.slice(from))
  return out.map((p) => p.trim()).filter((p) => p || !spaces)
}
const open = (t) => (/^\[.*\]$/s.test(t) ? t.slice(1, -1).trim() : t)

const MOST_TYPED = 20000
/** What was typed, as a value. Throws a sentence for the visitor. */
export function parse(type, text, name = 'This field') {
  if (text.length > MOST_TYPED) fail(`${name}: up to ${MOST_TYPED.toLocaleString('en-US')} letters can be typed here, this is ${text.length.toLocaleString('en-US')}.`)
  const { base, depth } = typeOf(type), t = text.trim()
  const each = (list, f) => list.map((x, i) => f(x, `${name}, ${depth === 2 ? 'row' : 'value'} ${i + 1}`))
  if (type === 'calls') return t ? parts(t).map((c) => { const [verb, ...args] = c.split(/[\s(]+/).filter(Boolean); return [verb, ...args.map((a) => { const x = a.replace(/\)$/, ''); return /^-?\d+(\.\d+)?$/.test(x) ? Number(x) : x.replace(/^"|"$/g, '') })] }) : []
  if (base === 'tree') { const list = open(t) ? each(parts(open(t), true), (x, at) => (/^(null|none|-|#)$/i.test(x) ? null : one('int', x, at))) : []; while (list.at(-1) === null) list.pop(); return list }
  if (base === 'list') return parse('int[]', text, name)
  if (base === 'ring') {
    const [, front, to] = t.match(/^(.*?)(?:[\s,]*(?:back\s+to|->)\s*(.*))?$/is), cells = parse('int[]', front, name)
    if (to === undefined || /^(null|none|-1)$/i.test(to)) return { cells, back: null }
    const back = one('int', to, `${name}, back to`)
    if (back < 0 || back >= cells.length) fail(cells.length ? `${name}: it can lead back to a place from 0 to ${cells.length - 1}, not to ${back}.` : `${name}: an empty list has no place to lead back to.`)
    return { cells, back }
  }
  if (!depth) return base === 'string' ? one(base, t, name) : one(base, t, name)
  const numbers = base in NUMBER || base === 'bool' || base === 'char'
  if (depth === 1) { const inner = open(t); return inner ? each(parts(inner, numbers), (x, at) => one(base, x, at)) : [] }
  // [[1, 2], [3]] and [1, 2], [3] both mean the same.
  const inner = /^\[\s*\[/.test(t) ? open(t) : t
  return inner ? each(parts(inner, true), (x, at) => (/^\[.*\]$/s.test(x) ? parse(type.slice(0, -2), x, at) : fail(`${at}: a row needs brackets around it.`))) : []
}

const sizes = (v) => (v?.cells ? [v.cells.length] : Array.isArray(v) ? [v.length, ...v.filter(Array.isArray).map((x) => x.length)] : typeof v === 'string' ? [v.length] : [])
const DRAWN = 9999
const count = (n) => n.toLocaleString('en-US')
/**
 * A sentence when an input is outside what the task takes, else nothing.
 * min, max, least and upTo of a field are the task's own limits. With `drawn` the
 * input also has to fit into the diagram: `most` entries (or the largest value of
 * a plain number), and no number longer than four digits.
 */
export function problemWith(call, input, drawn = true) {
  for (const [key, field] of Object.entries(call.takes)) {
    const name = field.label ?? key, value = input[key]
    const numbers = [value?.cells ?? value].flat(3).filter((x) => typeof x === 'number')
    const plain = typeOf(field.type).base in NUMBER && !typeOf(field.type).depth
    const [from, to] = [field.min ?? -1e9, field.max ?? 1e9]
    if (['int', 'long', 'list', 'tree', 'ring'].includes(typeOf(field.type).base) && numbers.some((x) => !Number.isInteger(x))) return `${name}: only whole numbers.`
    if (numbers.some((x) => x < from || x > to)) return `${name}: only numbers from ${count(from)} to ${count(to)}.`
    if (drawn && plain && field.most !== undefined && value > field.most) return `${name}: the diagram shows up to ${field.most}.`
    if (drawn && numbers.some((x) => Math.abs(x) > DRAWN)) return `${name}: the diagram shows numbers up to four digits.`
    if (field.letters && typeof value === 'string' && !new RegExp(`^[${field.letters}]*$`).test(value)) return `${name}: ${field.lettersSay ?? `only ${field.letters}`}.`
    if (field.type === 'calls') {
      const verbs = Object.entries(call.does), say = verbs.map(([v, { takes = {} }]) => [v, ...Object.keys(takes)].join(' ')).join(', ')
      if (value.some(([verb, ...args]) => !Object.hasOwn(call.does, verb) || Object.values(call.does[verb].takes ?? {}).length !== args.length)) return `${name}: use ${say}, with commas between them.`
      for (const [verb, ...args] of value) for (const [i, type] of Object.values(call.does[verb].takes ?? {}).entries()) if ((typeOf(type).base in NUMBER) !== (typeof args[i] === 'number')) return `${name}: ${verb} takes a ${NAMES[typeOf(type).base]}.`
    }
    if (plain) continue
    if (field.type === 'ring' && value.back !== null && !(value.back >= 0 && value.back < value.cells.length)) return `${name}: there is no place ${value.back} to lead back to.`
    const [size] = sizes(typeOf(field.type).base === 'tree' ? value.filter((x) => x !== null) : value)
    if (size !== undefined && size < (field.least ?? 0)) return `${name}: at least ${field.least}, please.`
    if (size > (field.upTo ?? Infinity)) return `${name}: at most ${count(field.upTo)}.`
    if (drawn && size > (field.most ?? 12)) return `${name}: at most ${field.most ?? 12} fit into the diagram.`
  }
  return call.valid?.(input)
}

// Numbers with a point may differ by a millionth. Whole numbers may not, however large they are.
const near = (a, b) => a === b || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b)))
const alike = (is) => function equal(a, b) { return Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((x, i) => equal(x, b[i])) : is(a ?? null, b ?? null) }
const [exactly, nearly] = [alike((a, b) => a === b), alike(near)]
/** The types of all that a solution gives back; a class has one for each of its calls. */
export const givesOf = (call) => [call.gives, ...Object.values(call.does ?? {}).map((d) => d.gives)].filter(Boolean)
export const hasPoint = (call) => givesOf(call).some((t) => t.startsWith('double'))
const before = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
// Every entry becomes text once, however often it is compared.
const sorted = (v) => v.map((x) => [JSON.stringify(x), x]).sort((a, b) => before(a[0], b[0])).map(([, x]) => x)
const within = (v) => v.map((x) => (Array.isArray(x) ? sorted(x) : x))
const long = (v) => (Array.isArray(v) ? v.length : -1)
/**
 * Is it the right answer? `same` of the problem says what counts:
 *   nothing        exactly the same, a `double` up to a millionth
 *   "any order"    a list whose order does not matter
 *   "any order inside too"   neither does the order in each of its lists
 *   "any order inside"       the lists have their order, but not what is in them
 *   (got, want, input) => true   for tasks with several right answers
 */
export function sameAnswer(problem, got, want, input) {
  const { same, call } = problem, equal = hasPoint(call) ? nearly : exactly
  // No first node: an empty tree or list. Some languages say null for it, others []. In a class each call has an answer of its own.
  const none = (v, type) => (/^(tree|list)$/.test(type) ? v ?? [] : /^(tree|list)\[\]$/.test(type) && Array.isArray(v) ? v.map((x) => x ?? []) : v), calls = call.does && input?.[Object.keys(call.takes).find((k) => call.takes[k].type === 'calls')]
  const whole = (v) => (calls && Array.isArray(v) ? v.map((x, i) => none(x, call.does[calls[i]?.[0]]?.gives)) : none(v, call.gives))
  got = whole(got); want = whole(want)
  if (typeof same === 'function') { try { return !!same(got, want, input) } catch { return false } }
  if (!same || !Array.isArray(got) || !Array.isArray(want)) return equal(got, want)
  // An answer of another length is wrong before anything is sorted: it may be millions of entries long.
  if (got.length !== want.length) return false
  if (same === 'any order') return equal(sorted(got), sorted(want))
  const sizes = [got, want].map((v) => v.map(long))
  if (same === 'any order inside') return equal(...sizes) && equal(within(got), within(want))
  return equal(...sizes.map((v) => v.sort((a, b) => a - b))) && equal(sorted(within(got)), sorted(within(want)))
}

/** Numbers by a fixed rule, so that a test can be repeated. */
export function dice(seed) {
  let s = (seed * 2654435761) >>> 0 || 1
  const next = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 }
  for (let i = 0; i < 4; i++) next()
  const int = (a, b) => a + Math.floor(next() * (b - a + 1))
  const r = {
    int,
    chance: (p) => next() < p,
    pick: (list, ...more) => { if (more.length) throw new Error('pick takes one list: r.pick([a, b])'); return list[int(0, list.length - 1)] },
    list: (n, f) => Array.from({ length: n }, (_, i) => f(i)),
    ints: (n, a, b) => Array.from({ length: n }, () => int(a, b)),
    word: (n, letters = 'abc') => Array.from({ length: n }, () => letters[int(0, letters.length - 1)]).join(''),
    shuffle: (list) => { const out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = int(0, i); [out[i], out[j]] = [out[j], out[i]] } return out },
    // a binary tree of n values, level by level
    tree: (n, a = 1, b = 99) => {
      if (!n) return []
      const f = () => int(a, b)
      const out = [f()]
      let made = 1, at = 0
      while (made < n) {
        for (let i = at, end = out.length; i < end; i++) { at = i + 1; if (out[i] === null) continue; for (let side = 0; side < 2; side++) { const put = made < n && next() < 0.72; out.push(put ? f() : null); if (put) made++ } }
        if (!out.slice(at).some((x) => x !== null)) { out[out.length - 1] = f(); made++ }
      }
      while (out.at(-1) === null) out.pop()
      return out
    },
  }
  return r
}
