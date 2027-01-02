// What Settings → Queues knows and says: how a line stands, whether something is stuck, and every word for
// it. Nothing of the browser in here, so that node can test it (scripts/test-queues-owner.mjs).
//
//   Line     { queue, label, at: [names at the broker], where: 'PC' | 'server', kind: its name in `pc.runs` or null, waiting, working, places, finishedToday,
//              failedToday, typicalMs, oldestAt, broker: { ready, unacked, total, consumers } | null, can: ['empty'] or [],
//              keptMs: so long its messages are kept, null: 14 days, apart: its messages are not in the list of all }
//   pc       { on, lastSeenAt, runs: { picture, video, … } }: the PC that fetches its orders from here, and which of its
//            programs run (the kinds of lib/pcWork.js)
//   Message  { id, queue, label, job, state, attempt, worker, queuedAt, startedAt, finishedAt, tookMs, error, can },
//            with its content, when it is fetched alone: order { kind, language, model, size, seconds, text }, body { … }
import { clock, count, trouble } from '../care/rules.js'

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

/** The PC is on, but the program for this line isn't running. */
const without = (line, pc) => line.where === 'PC' && !!pc?.on && pc.runs?.[line.kind] === false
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
export const factsOf = (order) => (!order ? [] : [['Kind', order.kind], ['Language', order.language], ['Model', order.model], ['Size', order.size], ['Length', order.seconds ? span(order.seconds * 1000) : null]].filter(([, v]) => v))

/** Nothing in the list. `keptMs`: so long the line keeps its messages, without it they stay for 14 days. */
export const nothing = (state, keptMs) => {
  const hours = Math.max(1, Math.round((keptMs ?? 0) / (60 * MIN))), last = !keptMs ? '14 days' : hours === 1 ? 'hour' : hours < 48 ? `${hours} hours` : `${Math.round(hours / 24)} days`
  return { queued: 'Nothing waits.', processing: 'Nothing is at work.', finished: `Nothing was finished in the last ${last}.`, failed: `Nothing has failed in the last ${last}.`, stopped: `Nothing was stopped in the last ${last}.` }[state] ?? (keptMs ? `Nothing came in the last ${last}.` : 'There are no messages.')
}
/** Lines with so many short jobs that they would fill the list of all (`apart`): that says whose are missing. */
export const apartSays = (lines) => {
  const names = lines.filter((l) => l.apart).map((l) => l.label)
  return !names.length ? null : `${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]} ${names.length > 1 ? 'aren\'t in here. Choose one of them' : 'aren\'t in here. Choose that queue'} to see them.`
}

/** Is this message waiting or at work for longer than the line usually needs? */
export const isLong = (m, line, now = Date.now(), pc = null) => (m.state === 'processing' ? since(m.startedAt, now) > Math.max(30 * MIN, 6 * (line?.typicalMs ?? 0)) : m.state === 'queued' && !!line && since(m.queuedAt, now) >= PATIENCE[line.where === 'PC' ? 'PC' : 'server'] && standing(line, now, pc).tone === 'bad')

/** In a row there is no room for a number of 30 signs: its end tells it from the others. */
export const numberOf = (job) => `Number ${String(job).length > 14 ? `…${String(job).slice(-8)}` : job}`

/** The question before a message is taken out. What waits loses nothing but its place, what is at work loses its work. */
export const outOrder = (m, now = Date.now()) => ({
  id: m.id, free: true, look: 'danger', word: null, ok: m.state === 'processing' ? 'Stop it' : 'Take it out',
  title: m.state === 'processing' ? 'Stop this job?' : 'Take this out of the queue?',
  list: [{ key: m.id, name: m.label, note: `Number ${m.job}`, value: timesOf(m, now).long }],
  after: m.state === 'processing' ? 'What is done of it so far is lost. Whoever ordered it reads that you stopped it. You can try it again later.' : 'It won\'t be made. Whoever ordered it reads that you took it out. You can put it back later.',
})
/** Can this line be emptied, and is there anything to take out? A server from before doesn't say `can`, and has no such button. */
export const canEmpty = (line) => line.waiting > 0 && !!line.can?.includes('empty')
/** The question before a whole line is emptied. Its number goes on while it is open. What was taken out of the lines of others (`own`) has no way back. */
export const emptyOrder = ({ queue, label, waiting = 0, working = 0, own }) => ({
  id: queue, free: true, look: 'danger', word: null, ok: 'Empty it', title: `Empty the queue "${label}"?`,
  list: [{ key: queue, name: !waiting ? 'Nothing waits any more' : waiting === 1 ? '1 order waits' : `${waiting.toLocaleString('en-GB')} orders wait`, note: working ? `${working.toLocaleString('en-GB')} at work, ${working === 1 ? 'that one goes' : 'those go'} on` : 'Nothing is at work' }],
  after: !waiting ? 'So there is nothing to take out.' : `${waiting === 1 ? 'It won\'t be made. Whoever ordered it reads that you took it out.' : 'None of them will be made. Whoever ordered them reads that you took them out.'} ${own ? `${waiting === 1 ? 'It' : 'They'} can't be brought back.` : waiting === 1 ? 'You can put it back later.' : 'You can only put them back one by one.'}`,
})
/** The line is empty: its numbers and the list say so at once, without waiting for the next word of the stream. */
export function emptied(was, queue, { left = 0, line }, filter = {}, now = Date.now()) {
  const gone = left ? [] : (was.items ?? []).filter((m) => m.queue === queue && m.state === 'queued').map((m) => ({ ...m, state: 'stopped', finishedAt: new Date(now).toISOString(), can: [] }))
  return applyFrame(was, { lines: line ? [line] : [], items: gone }, filter)
}
/** And in words. `removed`: what the broker threw away, null when it didn't answer. The chat's line has nothing there. */
export const emptySays = ({ label, own }, { out, left = 0, removed }) => `${label}: ${out ? `${count(out, 'order', 'orders')} taken out` : 'nothing was taken out'}${left ? `, ${left.toLocaleString('en-GB')} still ${left === 1 ? 'waits' : 'wait'}` : out ? '' : ', nothing waited any more'}.${out && removed === null && !own ? ` The broker didn't answer, but the ${out === 1 ? 'order is' : 'orders are'} out all the same.` : ''}`
/** What went wrong with a press, in words. */
export const pressSays = (e, verb) => ({
  NOT_NOW: verb === 'again' ? 'It isn\'t stopped or failed any more, so there is nothing to try again.' : 'It is over already, so there is nothing to take out.',
  NO_MESSAGE: 'This job was deleted in the meantime.',
}[e?.code] ?? null)
/** The same for a whole line: what stayed. When nobody answered, nobody knows. */
export const emptyFails = (e) => ({
  NOT_NOW: 'This queue can\'t be emptied from here. Nothing was taken out.', NO_LINE: 'This queue isn\'t there any more.',
  AWAY: 'The server didn\'t answer, so it isn\'t clear yet if they are out. The number above shows what still waits. Pressing again does no harm.', OFFLINE: 'This device is offline. Nothing was taken out.',
}[e?.code] ?? `${trouble(e)} The number above is what still waits.`)
