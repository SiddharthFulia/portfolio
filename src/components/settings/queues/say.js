// What Settings → Queues knows and says: how a line stands, whether something is stuck, and every word for
// it. Nothing of the browser in here, so that node can test it (scripts/test-queues-owner.mjs).
//
//   Line     { queue, label, at: [names at the broker], where: 'PC' | 'server', waiting, working, places, finishedToday,
//              failedToday, typicalMs, oldestAt, broker: { ready, unacked, total, consumers } | null }
//   pc       { on, lastSeenAt, runs: { picture, video, … } }: the PC that fetches its orders from here, and which of its
//            programs run (the kinds of lib/pcWork.js)
//   Message  { id, queue, label, job, state, attempt, worker, queuedAt, startedAt, finishedAt, tookMs, error, can },
//            with its content, when it is fetched alone: order { kind, model, size, seconds, text }, body { … }
import { clock, count } from '../care/rules.js'

/* ── What the stream brings ── */
const newest = (a, b) => Date.parse(b.queuedAt) - Date.parse(a.queuedAt) || (b.id > a.id ? 1 : b.id < a.id ? -1 : 0)
/** A message that is known in a newer state than `next` keeps it: the answer to a press and the stream come side by side. */
const older = (was, next) => was && (next.attempt < was.attempt)
function put(items, more, gone = []) {
  const all = new Map(items.map((m) => [m.id, m]))
  for (const id of gone) all.delete(id)
  for (const m of more) if (!older(all.get(m.id), m)) all.set(m.id, m)
  return [...all.values()].sort(newest)
}
/** Does this belong on the list, as it is filtered now? `q`: the beginning of a number. */
export const fits = (m, { queue, state, q }) => (!queue || m.queue === queue) && (!state || m.state === state) && (!q || String(m.job).toLowerCase().startsWith(q.toLowerCase()))

/** One frame of /admin/queues/live put into what is known: { lines, items, next, messages, pc }. */
export function applyFrame(was, frame, filter = {}) {
  const lines = frame.whole || !was.lines ? frame.lines ?? [] : was.lines.map((l) => frame.lines?.find((n) => n.queue === l.queue) ?? l).concat((frame.lines ?? []).filter((n) => !was.lines.some((l) => l.queue === n.queue)))
  const messages = frame.messages ?? was.messages ?? true, sent = frame.items ?? [], come = sent.filter((m) => fits(m, filter)), known = { ...was, lines, messages, pc: frame.pc ?? was.pc ?? null }
  const fresh = () => put(was.items ?? [], come, [...(frame.gone ?? []), ...sent.filter((m) => !fits(m, filter)).map((m) => m.id)])
  // What is searched for comes with an answer of its own. The stream only keeps it fresh, and adds what fits.
  if (filter.q) return { ...known, items: was.items && fresh() }
  if (!frame.whole) return { ...known, items: fresh() }
  // The line broke and is back: the first page is new, and older pages that were fetched before stay below it.
  const last = come.at(-1), below = last && frame.next !== null ? (was.items ?? []).filter((m) => newest(last, m) < 0 && !come.some((c) => c.id === m.id)) : []
  return { ...known, items: [...come].sort(newest).concat(below), next: below.length ? was.next : frame.next }
}
/** An older page below what is there. */
export const addPage = (was, page) => ({ ...was, items: put(was.items ?? [], page.items ?? []), next: page.next ?? null })
/** One message as an answer gave it. */
export const addOne = (was, m, filter = {}) => ({ ...was, items: fits(m, filter) ? put(was.items ?? [], [m]) : (was.items ?? []).filter((o) => o.id !== m.id) })

/** Midnight of the owner's clock. */
export const dayStart = (now = Date.now()) => new Date(now).setHours(0, 0, 0, 0)

/* ── Is something stuck? ── */
const MIN = 60_000
/** So long the oldest may wait while nobody works, before it is called stuck. The PC may be busy with a start or a film of another line. */
export const PATIENCE = { server: 2 * MIN, PC: 10 * MIN }
const since = (iso, now) => { const t = Date.parse(iso ?? ''); return Number.isNaN(t) ? 0 : Math.max(0, now - t) }
/** 7 minutes ago, in one short word: "7 min". */
export const short = (ms) => { const min = Math.floor(ms / MIN), h = Math.floor(min / 60); return min < 1 ? 'under a minute' : h < 1 ? `${min} min` : h < 48 ? `${h} h${h < 10 && min % 60 ? ` ${min % 60} min` : ''}` : `${Math.floor(h / 24)} days` }

// What the PC calls the work of a line.
const KIND = { video: 'video', image: 'picture', lipsync: 'lipsync', audio: 'sound', mesh: 'model3d', deepfake: 'face', room: 'room', download: 'download', live: 'live', learning: 'training' }
/** The PC is on, but the program for this line isn't running. */
const without = (line, pc) => line.where === 'PC' && !!pc?.on && pc.runs?.[KIND[line.queue]] === false
/**
 * How a line stands: { tone, word, why }.
 *   bad    stuck: something waits and nobody takes it. Or everything fails
 *   slow   it goes on, but longer than it should
 *   now    at work     wait  something waits, and that is as it should be     none  nothing to do
 */
export function standing(line, now = Date.now(), pc = null) {
  const { waiting = 0, working = 0, finishedToday = 0, failedToday = 0, places, where } = line, waits = since(line.oldestAt, now)
  if (waiting && !working && waits >= PATIENCE[where === 'PC' ? 'PC' : 'server']) {
    const cause = where !== 'PC' ? 'The program for it is probably not running.' : without(line, pc) ? 'The PC is on, but the program for this isn\'t running.' : pc?.on ? 'The PC is on, but its program doesn\'t fetch them.' : pc ? `${pcSays(pc, now)}.` : 'The PC or its program is probably off.'
    return { tone: 'bad', word: 'Stuck', why: `${count(waiting, 'job waits', 'jobs wait')}, the oldest for ${short(waits)}, and nobody takes ${waiting === 1 ? 'it' : 'them'}. ${cause}` }
  }
  if (failedToday >= 3 && failedToday > finishedToday) return { tone: 'bad', word: finishedToday ? 'Most of it fails' : 'Everything fails', why: `${count(failedToday, 'job', 'jobs')} failed today, ${finishedToday ? `only ${finishedToday}` : 'none'} went well.` }
  if (waiting && line.typicalMs && waits > Math.max(30 * MIN, 10 * line.typicalMs)) return { tone: 'slow', word: 'Slow', why: `The oldest job waits for ${short(waits)}. Usually one takes ${span(line.typicalMs)}.` }
  if (working) return { tone: 'now', word: places && working >= places && waiting ? 'All places taken' : 'At work', why: null }
  if (waiting) return { tone: 'wait', word: where === 'PC' && pc && !pc.on ? 'Waits for the PC' : without(line, pc) ? 'Waits for its program' : 'Waiting', why: null }
  return { tone: 'none', word: 'Nothing to do', why: null }
}
/** The whole at one glance: { tone, head, text, bad: [lines] }. */
export function overall(lines, now = Date.now(), pc = null) {
  const all = lines.map((line) => ({ line, ...standing(line, now, pc) })), bad = all.filter((l) => l.tone === 'bad'), slow = all.filter((l) => l.tone === 'slow')
  const sum = (what) => lines.reduce((n, l) => n + (l[what] ?? 0), 0), working = sum('working'), waiting = sum('waiting')
  const stuck = bad.filter((l) => l.word === 'Stuck')
  // One cause for all of it: that is said once, and not five times.
  if (stuck.length && stuck.length === bad.length && pc && !pc.on && stuck.every((l) => l.line.where === 'PC')) {
    const waits = stuck.reduce((n, l) => n + l.line.waiting, 0), oldest = Math.max(...stuck.map((l) => since(l.line.oldestAt, now)))
    return { tone: 'bad', head: 'The PC is off', text: `${count(waits, 'job waits', 'jobs wait')} for it, the oldest for ${short(oldest)}.`, bad: [] }
  }
  if (stuck.length) return { tone: 'bad', head: stuck.length === 1 ? `${stuck[0].line.label}: stuck` : `${stuck.length} queues are stuck`, bad }
  if (bad.length) return { tone: 'bad', head: bad.length === 1 ? `${bad[0].line.label}: ${bad[0].word === 'Everything fails' ? 'everything fails' : 'most of it fails'}` : `Most fails in ${bad.length} queues`, bad }
  if (slow.length) return { tone: 'slow', head: slow.length === 1 ? `${slow[0].line.label}: slow today` : `${slow.length} queues are slow`, bad: slow }
  const later = all.filter((l) => l.word.startsWith('Waits for'))
  if (later.length) return { tone: 'slow', head: pc.on ? 'A program isn\'t running' : 'The PC is off', text: `${count(later.reduce((n, l) => n + l.line.waiting, 0), 'job waits', 'jobs wait')} for it.`, bad: [] }
  if (working || waiting) return { tone: 'good', head: 'Everything moves', text: `${working ? `${working} at work` : 'Nothing at work'}${waiting ? `, ${waiting} waiting` : ''}.`, bad: [] }
  return { tone: 'good', head: 'All quiet', text: 'Nothing waits and nothing is at work.', bad: [] }
}
/** Nothing waits, nothing is at work and nothing came today: these stand together under one line. */
export const isIdle = (l) => !l.waiting && !l.working && !l.finishedToday && !l.failedToday
export const sums = (lines) => ['waiting', 'working', 'finishedToday', 'failedToday'].map((what) => lines.reduce((n, l) => n + (l[what] ?? 0), 0))

/* ── Words ── */
/** How long something takes: "40 s", "3 min 20 s", "2 h 5 min". */
export const span = (ms) => (ms == null ? null : ms < 1000 ? 'under a second' : clock(ms / 1000).replace(/^(\d+ min) 0 s$/, '$1').replace(/^(\d+ h) 0 min$/, '$1'))
/** Is the PC there? */
export const pcSays = (pc, now = Date.now()) => (pc.on ? 'The PC is on' : pc.lastSeenAt ? `The PC was last heard of ${short(since(pc.lastSeenAt, now))} ago` : 'Nothing was heard of the PC yet')
/** Who works on a line. The PC isn't somebody who listens at the broker all the time: it fetches from here. */
export const whoSays = (line, pc, now = Date.now()) => [line.where === 'PC' ? `The PC fetches from here${pc ? (without(line, pc) ? ', it is on, but the program for this isn\'t running' : pc.on ? ', it is on' : pc.lastSeenAt ? `, last seen ${short(since(pc.lastSeenAt, now))} ago` : '') : ''}` : 'This server', line.places ? `${line.places === 1 ? 'one' : line.places} at a time` : null].filter(Boolean).join(', ')
/** What the broker itself counts, for the line that was chosen. */
export const brokerSays = (b) => (b ? `The broker counts ${b.ready} ready and ${b.unacked} unacknowledged, ${b.total} in total.` : null)

export const STATES = [['queued', 'Waiting', 'wait'], ['processing', 'At work', 'now'], ['finished', 'Finished', 'good'], ['failed', 'Failed', 'bad'], ['stopped', 'Stopped', 'none']]
const WORD = Object.fromEntries(STATES.map(([key, word, tone]) => [key, { word, tone }]))
export const stateOf = (m) => WORD[m.state] ?? { word: m.state, tone: 'none' }

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), HOUR = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })
/** "14:05" today, otherwise with the day. */
export const at = (iso, now = Date.now()) => { const t = Date.parse(iso ?? ''); return Number.isNaN(t) ? '' : t >= dayStart(now) && t < dayStart(now) + 86_400_000 ? HOUR.format(t) : DAY.format(t) }

/** When, and how long: two short facts below the state. */
export function timesOf(m, now = Date.now()) {
  const tries = m.attempt > 1 ? `${m.attempt}${m.attempt === 2 ? 'nd' : m.attempt === 3 ? 'rd' : 'th'} try` : null
  const when = { queued: `since ${at(m.queuedAt, now)}`, processing: `since ${at(m.startedAt ?? m.queuedAt, now)}` }[m.state] ?? at(m.finishedAt ?? m.queuedAt, now)
  const long = m.state === 'queued' ? `waits for ${short(since(m.queuedAt, now))}` : m.state === 'processing' ? `at it for ${short(since(m.startedAt ?? m.queuedAt, now))}` : m.tookMs != null && m.startedAt ? `took ${span(m.tookMs)}` : null
  // In a list there is little room: how long it has been going on, or when it ended.
  const going = m.state === 'queued' ? m.queuedAt : m.state === 'processing' ? m.startedAt ?? m.queuedAt : null, gone = going && since(going, now)
  return { when, long, tries, brief: !going ? when : gone < 60_000 ? 'just now' : `for ${short(gone)}` }
}
/** The way of a message, as far as it has come: [{ key, name, at, note, on }]. What is still to come has no time. */
export function wayOf(m, now = Date.now()) {
  const over = ['finished', 'failed', 'stopped'].includes(m.state), waited = m.queuedAt ? (Date.parse(m.startedAt ?? m.finishedAt ?? '') || now) - Date.parse(m.queuedAt) : null
  return [
    { key: 'received', name: 'Received', at: at(m.queuedAt, now), done: true },
    { key: 'line', name: 'In line', at: waited == null ? '' : m.state === 'queued' ? `for ${short(waited)}` : waited < 1000 ? 'not at all' : span(waited), done: m.state !== 'queued', on: m.state === 'queued' },
    { key: 'taken', name: 'Taken', at: at(m.startedAt, now), done: !!m.startedAt && over, on: m.state === 'processing', skipped: over && !m.startedAt },
    { key: 'end', name: m.state === 'failed' ? 'Failed' : m.state === 'stopped' ? 'Stopped' : 'Done', at: over ? at(m.finishedAt, now) : '', done: over, tone: over ? stateOf(m).tone : null },
  ]
}
/** What was ordered, as facts and as the words of whoever ordered it. */
export const factsOf = (order) => (!order ? [] : [['Kind', order.kind], ['Model', order.model], ['Size', order.size], ['Length', order.seconds ? span(order.seconds * 1000) : null]].filter(([, v]) => v))

/** Is this message waiting or at work for longer than the line usually needs? */
export const isLong = (m, line, now = Date.now(), pc = null) => (m.state === 'processing' ? since(m.startedAt, now) > Math.max(30 * MIN, 6 * (line?.typicalMs ?? 0)) : m.state === 'queued' && !!line && since(m.queuedAt, now) >= PATIENCE[line.where === 'PC' ? 'PC' : 'server'] && standing(line, now, pc).tone === 'bad')

/** The question before a message is taken out. What waits loses nothing but its place, what is at work loses its work. */
export const outOrder = (m, now = Date.now()) => ({
  id: m.id, free: true, look: 'danger', word: null, ok: m.state === 'processing' ? 'Stop it' : 'Take it out',
  title: m.state === 'processing' ? 'Stop this job?' : 'Take this out of the queue?',
  list: [{ key: m.id, name: m.label, note: `Number ${m.job}`, value: timesOf(m, now).long }],
  after: m.state === 'processing' ? 'What is done of it so far is lost. Whoever ordered it reads that you stopped it. You can try it again later.' : 'It won\'t be made. Whoever ordered it reads that you took it out. You can put it back later.',
})
/** What went wrong with a press, in words. */
export const pressSays = (e, verb) => ({
  NOT_NOW: verb === 'again' ? 'It isn\'t stopped or failed any more, so there is nothing to try again.' : 'It is over already, so there is nothing to take out.',
  NO_MESSAGE: 'This job was deleted in the meantime.',
}[e?.code] ?? null)
