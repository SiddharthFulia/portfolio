// Values as people say them. Everything here is English, like the page.
let regions
/** 'DK' is Denmark. */
export function country(code) {
  if (!/^[a-z]{2}$/i.test(code || '')) return ''
  try {
    regions ??= new Intl.DisplayNames(['en'], { type: 'region' })
    return regions.of(code.toUpperCase()) || ''
  } catch { return code.toUpperCase() }
}
/** In a sentence: "in the Netherlands". */
export const inside = (code) => country(code).replace(/^(?=United|Netherlands|Philippines|Bahamas|Maldives|Gambia|Seychelles|Dominican|Central|Isle|.*Islands$)/, 'the ')

/** A name at the end of a sentence: "Cloudflare, Inc." brings its own full stop. */
export const ending = (name = '') => name.replace(/\.$/, '')

const LONG = { day: 'numeric', month: 'long', year: 'numeric' }
/** August 14, 1995. Days without a time are read as that day everywhere. */
export function day(value, how = LONG) {
  const t = new Date(value)
  return Number.isNaN(+t) ? '' : t.toLocaleDateString('en', { ...how, ...(/^\d{4}-\d{2}-\d{2}$/.test(value) && { timeZone: 'UTC' }) })
}
export const shortDay = (value) => day(value, { day: 'numeric', month: 'short', year: 'numeric' })

export const many = (n, one, more = `${one}s`) => `${num(n)} ${n === 1 ? one : more}`
export const num = (n, digits = 0) => Number(n).toLocaleString('en', { maximumFractionDigits: digits })

/** 31 years, 5 months, 12 days: the time between two dates in its largest unit. */
export function span(from, to = Date.now()) {
  const days = Math.abs(new Date(to) - new Date(from)) / 86_400_000
  if (days >= 730) return many(Math.floor(days / 365.25), 'year')
  if (days >= 60) return many(Math.floor(days / 30.44), 'month')
  if (days >= 1) return many(Math.floor(days), 'day')
  const hours = Math.floor(days * 24)
  return hours ? many(hours, 'hour') : 'less than an hour'
}

/** 972.4 billion */
export function big(n) {
  const v = Number(n)
  for (const [size, name] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']]) if (Math.abs(v) >= size) return `${num(v / size, v / size < 100 ? 2 : 1)} ${name}`
  return num(v, v < 1 ? 6 : 2)
}
export const dollars = (n) => (n == null ? null : `$${Math.abs(n) >= 1e6 ? big(n) : num(n, n > 1 ? 2 : 6)}`)

/** 1.2 million km */
export const km = (n) => (n >= 1e6 ? `${num(n / 1e6, n < 1e7 ? 2 : 1)} million km` : `${num(n)} km`)

export const degrees = (lat, lng) => `${num(Math.abs(lat), 2)}° ${lat < 0 ? 'S' : 'N'}, ${num(Math.abs(lng), 2)}° ${lng < 0 ? 'W' : 'E'}`

/** How long until a source answers again. */
export function inTime(seconds) {
  if (!seconds) return ''
  if (seconds < 90) return 'in a minute'
  if (seconds < 5400) return `in ${Math.ceil(seconds / 60)} minutes`
  return `in ${Math.round(seconds / 3600)} hours`
}
/** CLOUDFLARENET - Cloudflare, Inc. → [Cloudflare, Inc., CLOUDFLARENET] */
export function holder(text = '') {
  const [handle, ...rest] = text.split(/\s+-\s+/)
  return rest.length ? [rest.join(' - ').replace(/,\s*[A-Z]{2}$/, ''), handle] : [text, '']
}
