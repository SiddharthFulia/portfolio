// Numbers as the stage writes them: with the digits that count, a real minus sign, and powers of ten instead of long tails.
import { readable } from '../core/fit.js' // the one rule for the minus and for the comma in thousands

const UP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻' }
const power = (e) => `10${[...String(e)].map((c) => UP[c]).join('')}`
const minus = (s) => s.replace('-', '−')

/** 0.842 · 12,400 · 1.2·10⁹ · − for what is no number. */
export function num(v, digits = 3) {
  if (typeof v !== 'number') return v === null || v === undefined ? '–' : String(v)
  if (!Number.isFinite(v)) return Number.isNaN(v) ? '–' : v > 0 ? '∞' : '−∞'
  const a = Math.abs(v)
  if (a === 0) return '0'
  if (a >= 1e7 || a < 1e-4) { const [m, e] = v.toExponential(Math.min(2, digits - 1)).split('e'); return minus(`${Number(m)}·${power(Number(e))}`) }
  if (a >= 1000) return readable(Math.round(v))
  if (Number.isInteger(v)) return minus(String(v))
  return minus(String(Number(v.toPrecision(Math.max(digits, a >= 100 ? 4 : digits)))))
}

const DATED = /(\b(?:January|February|March|April|May|June|July|August|September|October|November|December|since|year)\s(?:1[7-9]|20)\d\d(?!\d|[.,]\d))/
/** A text that a model wrote, with its numbers as they are read. A year behind a month stays a year: since January 1975. */
export const told = (text) => String(text ?? '').split(DATED).map((t, i) => (i % 2 ? t : readable(t))).join('')

const known = new Map()
/** A name that a model wrote by hand, with its numbers as they are read: f = -1 → f = −1. Remembered, for it is asked for in every frame. */
export function label(text) {
  let out = known.get(text)
  if (out === undefined) { if (known.size > 2000) known.clear(); known.set(text, out = told(text)) }
  return out
}

/** All numbers of one table with the same digits behind the point, as many as the greatest asks for. */
export function even(list, most) {
  const whole = list.every((v) => !Number.isFinite(v) || Number.isInteger(v)), places = whole || !(most > 0) ? 0 : clampPlaces(1 - Math.floor(Math.log10(most * 0.9999)))
  return list.map((v) => (!Number.isFinite(v) ? num(v) : Math.abs(v) >= 1e5 ? num(v, 2) : minus(v.toFixed(places)).replace(/^−(0(\.0+)?)$/, '$1')))
}
const clampPlaces = (v) => Math.min(6, Math.max(0, v))

/** Clean places between two numbers and their labels: { at: [0, 0.5, 1], text: ['0', '0.5', '1'] }. */
export function ticksOf(lo, hi, most = 5, whole = false) {
  const span = hi - lo, out = { at: [], text: [] }
  if (!(span > 0) || !Number.isFinite(span) || most < 1) return out
  const raw = span / most, mag = 10 ** Math.floor(Math.log10(raw)), n = raw / mag
  const unit = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 && !whole ? 2.5 : n <= 5 ? 5 : 10, step = whole ? Math.max(1, unit * mag) : unit * mag
  const top = Math.max(Math.abs(lo), Math.abs(hi)), places = Math.max(0, -Math.floor(Math.log10(step) + 1e-9) + (unit === 2.5 ? 1 : 0))
  for (let i = Math.ceil(lo / step - 1e-9); out.at.length < 24 && i * step <= hi + step * 1e-9; i++) out.at.push(i * step || 0)
  const first = out.at[0]
  out.text = out.at.map((v, i) => {
    if (v === 0) return '0'
    if (top / step > 1e6) return i ? `+${num(v - first)}` : num(v, 4)        // all of them nearly alike: how much more than the first
    if (top >= 1e7 || step < 1e-4) return num(v)
    if (top >= 1e6) return minus(`${Number((v / 1e6).toFixed(Math.max(0, places + 6)))}M`)
    if (top >= 1e5) return minus(`${Number((v / 1e3).toFixed(Math.max(0, places + 3)))}k`)
    return readable(v.toFixed(Math.min(6, places)))
  })
  return out
}

/** heldOut → Held out, k-means → K-means */
export const words = (id) => { const s = String(id).replace(/([a-z\d])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').toLowerCase().trim(); return s.charAt(0).toUpperCase() + s.slice(1) }
export const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`
