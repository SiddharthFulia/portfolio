// What is at work on the server, and what a restart does to it: how the page puts that
// together and says it. No browser and no React in here (scripts/test-care-work.mjs).
// The rows come from /admin/care/work/live. What becomes of them during a restart is only
// ever what the server has written into the log of that job, nothing is guessed.
import { count, inARow, playingSays } from './rules.js'

/** Which process has it in its hands. Work of the PC goes on, whatever happens here. */
const HOME = { api: 'sid-be', rooms: 'sid-be', learning: 'sid-be', messages: 'sid-be-consumer', editor: 'sid-be-editor', judge: 'sid-be-judge', pc: null }
export const placeOf = (item) => (item.where === 'pc' ? 'The PC with the graphics card' : HOME[item.where] ?? item.where)
export const touches = (item, names) => { const home = HOME[item.where]; return !!home && (names.includes('all') || names.includes(home)) }

/** One frame of the stream: the whole at first, then only what changed. */
export function applyFrame(was, frame) {
  if (frame.whole) return { items: frame.items ?? [], waiting: frame.waiting ?? [], requests: frame.requests ?? null, streams: frame.streams ?? null, ending: frame.ending ?? null }
  if (!was) return null
  const gone = new Set(frame.gone ?? []), news = new Map((frame.items ?? []).map((i) => [i.id, i])), next = { ...was }
  next.items = was.items.filter((i) => !gone.has(i.id)).map((i) => { const now = news.get(i.id); news.delete(i.id); return now ?? i }).concat([...news.values()])
  for (const key of ['waiting', 'requests', 'streams', 'ending']) if (key in frame) next[key] = frame[key]
  return next
}

/* ── What would happen ── */
const EFFECT = {
  normal: { finishes: 'gets time to finish', 'goes-back': 'goes back in line', 'goes-on': 'goes on', 'begins-again': 'begins again', ends: 'ends for good' },
  force: { finishes: 'finishes', 'goes-back': 'goes back in line', 'goes-on': 'goes on', 'begins-again': 'begins again', ends: 'ends for good' },
}
export const effect = (item, mode) => EFFECT[mode][item[mode]] ?? 'not known'
const NOTE = {
  finishes: 'It gets time to finish. If that isn\'t enough, it is taken up again afterwards.', 'goes-back': 'It goes back in line and comes again.',
  'goes-on': 'It goes on afterwards.', 'begins-again': 'It begins again from its start.', ends: 'It ends for good. Whoever waits for it has to send it again.',
}

/* ── What became of it ── */
export const isRestart = (job) => job?.kind === 'restart' || job?.kind === 'deploy'
/** Everything a restart has touched, in the order it was named, each with its last word. */
export function fateOf(lines = []) {
  const all = new Map()
  for (const l of lines) {
    if (l.step === 'affected') for (const i of l.items ?? []) { if (!all.has(i.id)) all.set(i.id, { ...i, state: null }) }
    if (l.step === 'item' && all.has(l.id)) all.set(l.id, { ...all.get(l.id), state: l.state })
  }
  return [...all.values()]
}
const STATE = {
  finishing: ['Finishing', 'now'], finished: ['Finished', 'good'], 'gave-back': ['Back in line', 'open'], kept: ['Kept for afterwards', 'open'], cut: ['Ended', 'bad'],
  'picked-up': ['At work again', 'now'], done: ['Done', 'good'], failed: ['Failed', 'bad'],
}
const OPEN = [null, undefined, 'finishing'] // nothing final was said about it yet
/** [words, tone] of a row. Without a last word of the server it is at work, and while nobody answers nobody knows.
    So it is when the job is over and the row isn't among what is at work either. */
const lost = (row, away, over) => OPEN.includes(row.state) && (away || (over && !row.here))
export const stateOf = (row, away, over = false) => (lost(row, away, over) ? ['Not known', 'open'] : STATE[row.state] ?? ['At work', 'now'])
/** The rows on show: what a restart has touched keeps its place to the end, the rest comes and goes. */
export function rowsOf(work, job, lines) {
  const live = work?.items ?? [], fate = isRestart(job) ? fateOf(lines) : [], now = new Map(live.map((i) => [i.id, i])), mine = new Set(fate.map((i) => i.id))
  return [...fate.map((i) => ({ ...i, progress: now.get(i.id)?.progress ?? (['finished', 'done'].includes(i.state) ? 1 : null), startedAt: now.get(i.id)?.startedAt ?? i.startedAt, here: now.has(i.id), touched: true })), ...live.filter((i) => !mine.has(i.id))]
}
const TALLY = [[['finished', 'done'], 'finished'], [['picked-up'], 'at work again'], [['finishing'], 'still finishing'], [[null], 'still at work'], [['gave-back'], 'back in line'], [['kept'], 'kept for afterwards'], [['cut'], 'ended'], [['failed'], 'failed']]
/** '3 finished, 1 back in line'. `away` and `over` as in stateOf: the sentence says no more than the rows do. */
export const tally = (rows, away = false, over = false) => [...TALLY, [['?'], 'not known']].map(([states, word]) => [rows.filter((r) => r.touched && states.includes(lost(r, away, over) ? '?' : r.state)).length, word]).filter(([n]) => n).map(([n, word]) => `${n.toLocaleString('en-GB')} ${word}`).join(', ')
/** From the line 'after' on everything runs again and the server takes other orders. The job only listens for what was interrupted. */
export const letsGo = (job, lines) => isRestart(job) && lines.some((l) => l.step === 'after')
/** Is everything back, and the job only looks after what was at work? That can take ten minutes more.
    `processes`: what the server says runs here. What was stopped on purpose stays that way, and face-service is no part of a deploy. */
export function isBack(job, lines, processes = []) {
  if (!isRestart(job)) return false
  if (letsGo(job, lines)) return true
  const all = job.kind === 'deploy' || !job.ids?.length || job.ids.includes('all'), names = !all ? job.ids : processes.filter((p) => p.status !== 'stopped' && (job.kind === 'restart' || p.name.startsWith('sid-be'))).map((p) => p.name)
  return names.length > 0 && names.every((name) => lines.findLast((l) => l.step === name)?.ok === true)
}
const ABOUT_WORK = ['affected', 'item', 'settled']
/** Does this job, a restart or a deploy, wait right now for what is at work? That can be cut short. It begins with the line
    'wait' and is over with the next one that isn't about the work itself. With nothing open it takes only a moment, so
    nothing is offered then, unless it takes longer all the same. */
export function canForce(job, lines, now = Date.now()) {
  if (!isRestart(job) || job.end || (job.mode ?? 'normal') !== 'normal') return false
  const from = lines.findLastIndex((l) => l.step === 'wait')
  if (from < 0 || lines.slice(from + 1).some((l) => !ABOUT_WORK.includes(l.step))) return false
  return fateOf(lines).some((i) => OPEN.includes(i.state)) || now - Date.parse(lines[from].at) > 5000
}
/** Until when a normal restart waits, or null: then there is nothing left to force. */
export const secondsLeft = (ending, now = Date.now()) => (ending?.until ? Math.max(0, Math.ceil((Date.parse(ending.until) - now) / 1000)) : null)

/* ── How it stands, in one sentence ── */
export function standing(work) {
  const n = work.items.length, waiting = work.waiting.reduce((sum, q) => sum + q.count, 0), open = work.requests?.open ?? 0
  const rest = [waiting > 0 && `${waiting.toLocaleString('en-GB')} in line`, open > 0 && count(open, 'open request', 'open requests')].filter(Boolean)
  return `${n ? `${count(n, 'thing is', 'things are')} at work` : 'Nothing is at work'}${rest.length ? `, ${inARow(rest)}` : ''}.`
}
export const inLine = (waiting) => waiting.map((q) => `${q.queue} ${q.count.toLocaleString('en-GB')}`).join(', ')

/* ── The question ── */
export const MODES = [
  ['normal', 'Restart', 'What is at work gets up to 2 minutes to finish. What needs longer is taken up again afterwards.'],
  ['force', 'Force restart', 'Everything ends at once and starts again. Nobody is asked first.'],
]
/** The restart of some processes, or of ['all'], as it stands this second. */
export function restartWork(names, mode, { processes = [], playing = null, work }) {
  const all = names.includes('all'), list = work.items.filter((i) => touches(i, names)), lost = mode === 'force' && list.some((i) => i.force === 'ends'), force = mode === 'force', open = names.includes('all') || names.includes('sid-be') ? work.requests?.open ?? 0 : 0
  const what = all ? (processes.length ? `all ${processes.length} processes` : 'everything') : names[0]
  return {
    kind: 'restart', ids: names, mode, modes: MODES, look: force ? 'danger' : 'primary', word: lost ? 'force' : null, title: force ? `Force ${what} to restart?` : `Restart ${what}?`, ok: force ? 'Force restart' : 'Restart',
    list: list.map((i) => ({ key: i.id, name: i.label, note: NOTE[i[mode]], bad: i[mode] === 'ends' })),
    none: 'Nothing is at work there right now.',
    after: [
      open > 0 && (force ? `${count(open, 'open request gets', 'open requests get')} no answer any more.` : `${count(open, 'open request is', 'open requests are')} answered first.`),
      (all || names.includes('sid-be')) && playing > 0 && playingSays(playing), 'Nothing that is saved is deleted.',
    ].filter(Boolean).join(' '),
  }
}
/** In the middle of a normal one: everything that is still not over, at once. */
export function forceNow(job, rows) {
  const list = rows.filter((r) => r.touched && OPEN.includes(r.state))
  return {
    force: job.id, look: 'danger', word: list.some((i) => i.force === 'ends') ? 'force' : null, title: 'Stop waiting and force it now?', ok: 'Force it now',
    list: list.map((i) => ({ key: i.id, name: i.label, note: NOTE[i.force], bad: i.force === 'ends' })), none: 'Nothing that is known here still has to finish.', after: null,
  }
}

/* ── The log ── */
/** A line of a job in words. Lines that only count, and need none, give null. */
export function lineSays(line, labels) {
  if (line.say) return line.say
  // By force the API writes one list for all of them. A list without a place is one of the PC: its first line has said it.
  if (line.step === 'affected' && !line.of) return line.items?.some((i) => i.where) ? `At work on the server: ${count(line.items.length, 'thing', 'things')}` : null
  if (line.step === 'affected') return line.items?.length ? `At work in ${line.of ?? 'the server'}: ${count(line.items.length, 'thing', 'things')}` : `Nothing is at work in ${line.of ?? 'the server'}`
  if (line.step === 'item') return `${labels.get(line.id) ?? 'Something'}: ${(STATE[line.state]?.[0] ?? String(line.state)).toLowerCase()}`
  if (line.step === 'settled') return line.left > 0 ? `${count(line.left, 'thing is', 'things are')} still not over in ${line.of ?? 'the server'}. It goes on without being watched.` : `Everything that was at work in ${line.of ?? 'the server'} is over or goes on`
  return null
}
/** The lines worth showing, each with its sentence and its sign. */
export function spoken(lines) {
  const labels = labelsOf(lines)
  return lines.map((l) => ({ ...l, say: lineSays(l, labels), ok: toneOf(l) })).filter((l) => l.say)
}
export const toneOf = (line) => (line.ok === true || line.ok === false ? line.ok : line.step === 'item' ? { good: true, bad: false }[STATE[line.state]?.[1]] ?? null : null)
export const labelsOf = (lines) => new Map(lines.filter((l) => l.step === 'affected').flatMap((l) => (l.items ?? []).map((i) => [i.id, i.label])))
