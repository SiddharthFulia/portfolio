// Numbers and times of runs in words.
import { languageOf } from '../code/languages.js'

export const timeSaid = (ms) => (ms === null || ms === undefined ? null : ms < 1 ? 'under 1 ms' : ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(ms < 9950 ? 2 : 1)} s`)
export const MB = 1048576
/** From bytes, as the server keeps them. */
export const memorySaid = (bytes) => { if (bytes === null || bytes === undefined) return null; const mb = bytes / MB; return mb < 0.1 ? 'under 0.1 MB' : `${mb < 9.95 ? Number(mb.toFixed(1)) : Math.round(mb)} MB` }
export const langSaid = (id) => languageOf(id)?.name ?? (id ? id[0].toUpperCase() + id.slice(1) : 'Unknown')
/** "C++23, GCC 15" or "Java 21", from the id of a version alone: an old run may be of one that is no longer there. */
export function versionSaid(lang, version) {
  const name = langSaid(lang), gcc = /^gcc(\d+)-(\d+)$/.exec(version ?? ''), pypy = /^pypy([\d.]+)$/.exec(version ?? '')
  if (gcc) return `${name}${gcc[2]}, GCC ${gcc[1]}`
  if (pypy) return `PyPy ${pypy[1]}`
  return !version ? name : lang === 'js' ? `${name}, Node.js ${version}` : `${name} ${version}`
}
export const many = (n, one, more = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : more}`

const DAY = 86_400_000
const clock = (at) => new Date(at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
const midnight = (at) => new Date(at).setHours(0, 0, 0, 0)
/** "just now", "12 minutes ago", "today, 14:05", "yesterday, 9:30", "28 Dec, 18:40"; underDay: where the day is said already, "14:05" */
export function whenSaid(at, underDay = false, now = Date.now()) {
  const ago = now - at, days = Math.round((midnight(now) - midnight(at)) / DAY)
  if (ago < 60_000) return 'just now'
  if (ago < 3_600_000) return `${many(Math.floor(ago / 60_000), 'minute')} ago`
  if (underDay) return clock(at)
  if (days <= 0) return `today, ${clock(at)}`
  if (days === 1) return `yesterday, ${clock(at)}`
  const year = new Date(at).getFullYear() === new Date(now).getFullYear() ? {} : { year: 'numeric' }
  return `${new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...year })}, ${clock(at)}`
}
/** The day a run was made, for the headings of the history. */
export function daySaid(at, now = Date.now()) {
  const days = Math.round((midnight(now) - midnight(at)) / DAY)
  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  const year = new Date(at).getFullYear() === new Date(now).getFullYear() ? {} : { year: 'numeric' }
  return new Date(at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', ...year })
}
