// Times as a table says them: in words that are short enough for a column, and exactly
// for whoever asks. A day alone ('2026-12-31') stays a day.
const DAY_ONLY = /^\d{4}-\d\d-\d\d$/, SQLITE = /^\d{4}-\d\d-\d\d \d\d:\d\d(:\d\d(\.\d+)?)?$/ // SQLite writes UTC and doesn't say so

/** A Date, or null. Takes what databases hold: text, milliseconds or seconds. */
export function timeOf(at) {
  if (at == null || at === '') return null
  const d = new Date(typeof at === 'number' ? (Math.abs(at) < 1e11 ? at * 1000 : at) : SQLITE.test(at) ? `${at.replace(' ', 'T')}Z` : at)
  return Number.isNaN(d.getTime()) ? null : d
}

const as = (options) => new Intl.DateTimeFormat('en-GB', options)
const SHORT = as({ day: 'numeric', month: 'short' }), YEAR = as({ day: 'numeric', month: 'short', year: 'numeric' })
const EXACT = as({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })
const ONLY = as({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const some = (n, unit) => `${n} ${unit}${n !== 1 && unit === 'day' ? 's' : ''}`

/** 'just now', '4 min ago', '3 h ago', 'yesterday', '9 days ago', '12 Nov', '12 Nov 2025'; what is still to come is 'in 3 h'. */
export function lately(at, now = Date.now()) {
  const d = timeOf(at)
  if (!d) return ''
  if (DAY_ONLY.test(at)) return YEAR.format(d)
  const past = now - d.getTime(), s = Math.abs(past) / 1000, far = s < 3570 ? some(Math.max(1, Math.round(s / 60)), 'min') : s < 84600 ? some(Math.round(s / 3600), 'h') : some(Math.round(s / 86400), 'day')
  if (s < 45) return 'just now'
  if (s >= 14 * 86400) return (d.getFullYear() === new Date(now).getFullYear() ? SHORT : YEAR).format(d)
  return past < 0 ? `in ${far}` : far === '1 day' ? 'yesterday' : `${far} ago`
}

/** 'Saturday, 2 January 2027 at 19:10:22' */
export function exact(at) {
  const d = timeOf(at)
  return !d ? '' : (DAY_ONLY.test(at) ? ONLY : EXACT).format(d)
}
