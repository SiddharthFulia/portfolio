// Sizes and times as people say them.
const KB = 1024, MB = KB * 1024, GB = MB * 1024
const few = (v) => (v < 9.95 ? String(Number(v.toFixed(1))) : Math.round(v).toLocaleString('en-US'))

export const rows = (n) => Math.round(n).toLocaleString('en-US')
/** 1,333 · 65,536 · 1.2 million · 48 million */
export const many = (n) => (n < 1e6 ? rows(n) : n < 1e9 ? `${few(n / 1e6)} million` : `${few(n / 1e9)} billion`)
export const size = (b) => (b >= GB * 0.995 ? `${few(b / GB)} GB` : b >= MB * 0.95 ? `${few(b / MB)} MB` : b >= KB ? `${Math.round(b / KB)} KB` : `${Math.round(b)} byte${Math.round(b) === 1 ? '' : 's'}`)
/** A time that was measured or runs down: 0.4 s · 24 s · 3 min · 2 h 10 min */
export function time(ms) {
  const s = ms / 1000
  if (s < 9.95) return `${Number(s.toFixed(1))} s`
  if (s < 90) return `${Math.round(s)} s`
  const m = Math.round(s / 60)
  return m < 90 ? `${m} min` : m < 2880 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${Math.round(m / 1440)} days`
}
/** An estimate, no more exact than it can be: under a second · about 4 s · about 20 s · about 3 min */
export function about(ms) {
  if (ms < 1000) return 'under 1 s'
  const s = ms / 1000
  return `about ${s < 10 ? `${Math.round(s)} s` : s < 57.5 ? `${Math.round(s / 5) * 5} s` : s < 90 ? '1 min' : time(ms)}`
}
/**
 * The time that is left, in steps that stay calm: minutes, then 50, 40, 30, 20, 10 s, then a few seconds. `before`: the step that was said last,
 * because the words only ever get smaller. Null where nobody knows, and where the last word has become wrong by far: better none than that one.
 */
export function stepLeft(ms, before = Infinity) {
  if (!(ms >= 0) || ms === Infinity) return null
  const s = ms / 1000, now = s >= 90 ? Math.round(s / 60) * 60 : s >= 55 ? 60 : s >= 8 ? Math.round(s / 10) * 10 : 0
  return now <= before ? now : s > 2 * before + 15 ? null : before
}
export const sayLeft = (step) => (step === null ? '' : step === 0 ? 'A few seconds left.' : `About ${step < 60 ? `${step} s` : step < 5400 ? `${step / 60} min` : time(step * 1000)} left.`)
/** For one run: say(ms, key) → the words, kept in order. Another key, a run or an attempt, begins anew. */
export function leftWords() {
  let of = null, step = Infinity
  return (ms, key) => { if (key !== of) { of = key; step = Infinity } const now = stepLeft(ms, step); if (now !== null) step = now; return sayLeft(now) }
}
export const until = (ms) => (ms < 90_000 ? `in ${Math.max(1, Math.ceil(ms / 1000))} s` : `in ${time(ms)}`)
/** a moment ago · 5 min ago · today 14:20 · yesterday · 3 days ago · 12 Dec */
export function when(at, now = Date.now()) {
  const day = (t) => { const d = new Date(t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000 }, ago = day(now) - day(at)
  if (now - at < 60_000) return 'a moment ago'
  if (now - at < 3_600_000) return `${Math.round((now - at) / 60_000)} min ago`
  if (ago === 0) return `today ${new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
  if (ago === 1) return 'yesterday'
  return ago < 7 ? `${ago} days ago` : new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(ago > 300 ? { year: 'numeric' } : {}) })
}
export const PLACE = { browser: 'This browser', server: 'The server', gpu: 'RTX 5090' }
export const IN = { browser: 'in this browser', server: 'on the server', gpu: 'on the graphics card' }
