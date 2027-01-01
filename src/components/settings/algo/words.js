// How Settings → Algorithms says topics, languages, results and questions.
import { SECTION_BY_ID } from '../../../algorithms/sections'

export const spaced = (id) => String(id).replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())
const LANGS = { javascript: 'JavaScript', typescript: 'TypeScript', cpp: 'C++', csharp: 'C#', php: 'PHP', ocaml: 'OCaml', sql: 'SQL' }
// As the page of a problem and the history of a visitor say them. There "Too slow" is the word for a single test.
const VERDICTS = { 'time-limit': 'Time limit exceeded', 'memory-limit': 'Memory limit exceeded', 'output-limit': 'Output limit exceeded' }
const BY = { judge: 'On our server', browser: 'In the browser' }
const KIND = { run: 'Run with the samples', submit: 'Submitted' }

export const topicSaid = (id) => SECTION_BY_ID[id]?.name ?? spaced(id)
export const levelSaid = spaced
export const langSaid = (id) => LANGS[id] ?? spaced(id)
export const verdictSaid = (id) => VERDICTS[id] ?? spaced(id)
export const bySaid = (id) => BY[id] ?? spaced(id)
export const kindSaid = (id) => KIND[id] ?? spaced(id)
export const VERDICT_IDS = ['accepted', 'wrong-answer', 'time-limit', 'memory-limit', 'runtime-error', 'compile-error', 'output-limit']

/** 0.004 -> 'under 1 %', and 100 % only when it is all of them. */
export function shareSaid(part, whole) {
  if (!whole) return '0 %'
  const p = (part / whole) * 100
  return part && p < 1 ? 'under 1 %' : part < whole && p > 99 ? 'over 99 %' : `${Math.round(p)} %`
}

export const acceptedSaid = (part, whole) => (part ? `${shareSaid(part, whole)} accepted` : 'none accepted')

const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }), day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })
const midnight = (at) => new Date(at).setHours(0, 0, 0, 0)
/** 'just now', '12 min ago', '14:05', 'yesterday, 9:30', '28 Dec, 18:40' */
export function whenSaid(at, now = Date.now()) {
  const ago = now - at, days = Math.round((midnight(now) - midnight(at)) / 864e5)
  if (ago < 60_000) return 'just now'
  if (ago < 3_600_000) return `${Math.floor(ago / 60_000)} min ago`
  return days <= 0 ? clock.format(at) : `${days === 1 ? 'yesterday' : day.format(at)}, ${clock.format(at)}`
}
export const tookSaid = (ms) => (ms == null ? '' : ms < 1 ? 'under 1 ms' : ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`)

/** For a link to another tab or view: what it opens begins at the top, and who pressed it stood far below. */
export const toTop = (e) => { if (!e?.ctrlKey && !e?.metaKey && !e?.shiftKey) window.scrollTo(0, 0) }
