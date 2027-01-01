// Numbers and times of runs in words.
import { languageOf } from '../code/languages.js'

/** The one way a time is written, after a run and in the history. Cut, not rounded up: what was in time never reads like the limit. */
export function timeSaid(ms) {
  if (ms === null || ms === undefined) return null
  return ms < 1 ? 'under 1 ms' : ms < 1000 ? `${Math.floor(ms)} ms` : ms < 10_000 ? `${(Math.floor(ms / 10) / 100).toFixed(2)} s` : `${(Math.floor(ms / 100) / 10).toFixed(1)} s`
}
/** Said only if a run was timed on somebody's own computer, which may be faster or slower than our server.
    A saved run has `by`, and the server calls everything 'browser' that it didn't run itself, also what the
    outside compiler service did: then the language decides. A run of this visit knows it from `where`.
    Not "your browser": somebody with an account sees the run on other computers too. */
export function whereTimed({ ms, lang, by, where }) {
  const browser = where ? where === 'here' : by === 'browser' && languageOf(lang)?.runs === 'here'
  return browser && timeSaid(ms) ? 'timed in the browser, not on our server' : null
}
export const MB = 1048576
const ROOMS = [256, 512, 1024] // what a program may have
/** From bytes, as the server keeps them. Measured from outside, a program seems to take up to 15 MB less than it does:
    so "about", up to the next ten, but never above the limit that it kept to. */
export function memorySaid(bytes) {
  if (bytes === null || bytes === undefined) return null
  const mb = bytes / MB, most = ROOMS.find((room) => mb <= room) ?? Infinity
  return mb < 10 ? 'under 10 MB' : `about ${Math.min(most, Math.ceil(mb / 10) * 10)} MB`
}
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
