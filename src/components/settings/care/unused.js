// Settings → Storage: what nobody uses. What the page makes of the server's look at its own
// disk, and how it says it. The server only recommends what it has looked at; a doubt is never
// chosen here. No browser and no React in here, so that node can test it (scripts/test-care.mjs).
//
//   advice of a thing    { verdict, why, usedBy, lastUsedAt, regrows } or null
//   advice of the whole  { ids, bytes, locked: { ids, bytes }, lookedAt, looking }, missing on an older server
import { count, inARow, size, worth } from './rules.js'

const MB = 1024 ** 2, HOUR = 3_600_000, DAY = 24 * HOUR
const GOES = new Set(['remove', 'fine'])

/* ── The mark of a row ── */
const WORDS = { remove: 'Not used', fine: 'Fills up again', look: 'Look first', keep: 'Needed' }
const CARE = ['keep', 'look', 'fine', 'remove'] // the most careful one first
const clean = (name) => String(name ?? '').replace(/\s+/g, ' ').trim(), short = (s) => (s.length > 28 ? `${s.slice(0, 27)}…` : s)
/** 'In use by PM2 and sid-be', and not a dozen names. */
export function usedSays(names = []) {
  const all = [...new Set((names ?? []).map(clean).filter(Boolean))]
  return all.length ? `In use by ${inARow(all.length > 2 ? [short(all[0]), `${all.length - 1} more`] : all.map(short))}` : WORDS.keep
}
const mark = (verdict, usedBy) => ({ verdict, text: verdict === 'keep' ? usedSays(usedBy) : WORDS[verdict] })
export const markOf = (advice) => (advice && Object.hasOwn(WORDS, advice.verdict) ? mark(advice.verdict, advice.usedBy) : null)
/** Every row of the measured disk has one. What people saved, what the site runs on and the system itself are needed, or partly
    needed where something in them may go. The others are what the things in them are; if those differ, the most careful one counts. */
export function rowMark(group, items = []) {
  const inside = items.map((i) => i.advice).filter((a) => markOf(a)).sort((a, b) => CARE.indexOf(a.verdict) - CARE.indexOf(b.verdict))
  if (['data', 'app', 'system', 'rest'].includes(group.kind) || group.id === 'temp') {
    const goes = items.filter((i) => i.can && worth(i) && markOf(i.advice) && i.advice.verdict !== 'keep')
    if (!goes.length) return mark('keep')
    return sum(goes) < 0.95 * group.sizeBytes ? { verdict: 'keep', text: 'Partly needed' } : markOf(inside[0])
  }
  return inside.length ? markOf(inside[0]) : mark(group.kind === 'go' ? 'fine' : 'look')
}

/** 'Last used 7 months ago'. null: the disk doesn't know, the time makes no sense, or the sentence beside it says a date already. */
export function lastUsed(advice, now = Date.now()) {
  const at = Date.parse(advice?.lastUsedAt ?? NaN), past = now - at
  if (!(at > Date.UTC(2001, 0)) || past < -DAY || /\b\d{1,2} \p{L}+ \d{4}\b/u.test(advice.why ?? '')) return null
  return `Last used ${past < HOUR ? 'less than an hour' : past < 36 * HOUR ? count(Math.round(past / HOUR), 'hour', 'hours') : past < 60 * DAY ? count(Math.round(past / DAY), 'day', 'days')
    : past < 730 * DAY ? count(Math.round(past / DAY / 30.4), 'month', 'months') : count(Math.round(past / DAY / 365), 'year', 'years')} ago`
}
/** 'just now', '3 minutes ago' */
export function ago(iso, now = Date.now()) {
  const min = Math.floor((now - Date.parse(iso)) / 60_000)
  return !(min >= 1) ? 'just now' : `${min < 60 ? count(min, 'minute', 'minutes') : min < 2880 ? count(Math.round(min / 60), 'hour', 'hours') : count(Math.round(min / 1440), 'day', 'days')} ago`
}

/* ── What is recommended, and what is chosen ── */
const sum = (items) => items.reduce((n, i) => n + (i.sizeBytes ?? 0), 0)
/** Does this server say what nobody uses? */
export const knows = (care) => !!care?.supported && !!care.advice && typeof care.advice === 'object'
/** The things recommended together, largest first. Only what stands in the list, can go from here, and was found to be good to go. */
export function picksOf(care, gone = new Set()) {
  const ids = new Set(knows(care) ? care.advice.ids : [])
  return (care?.items ?? []).filter((i) => ids.has(i.id) && i.can && !gone.has(i.id) && i.sizeBytes > MB && GOES.has(i.advice?.verdict)).sort((a, b) => b.sizeBytes - a.sizeBytes)
}
/** What is ticked: the recommended things, until somebody says otherwise. `touched`: id -> what the owner said of it. */
export const chosenOf = (all, picks, touched) => { const good = new Set(picks.map((i) => i.id)); return new Set(all.map((i) => i.id).filter((id) => touched.get(id) ?? good.has(id))) }
/** After a job what was added goes back to how it was; what was taken out stays out. */
export const afterJob = (touched) => new Map([...touched].filter(([, yes]) => !yes))

/** Things as they were last seen with their reason. What just went keeps the size that went, also where a rest of it is still there. */
export const seenWith = (was, items = [], went = new Set()) => new Map([...was, ...items.filter((i) => i.advice && i.sizeBytes > 0 && ['remove', 'fine'].includes(i.advice.verdict) && !(went.has(i.id) && was.has(i.id))).map((i) => [i.id, i])])

/** A kind of thing nobody has looked at yet has no line: it isn't even known if there is something of it. */
export const looked = (i) => i.can || i.sizeBytes !== null || !!i.advice

/** How the look at the disk stands:
    'old' no such thing here   'looking' for the first time   'unknown' it couldn't look   'some' can go   'nothing' can */
export function standOf(care, picks) {
  if (!knows(care)) return 'old'
  if (!care.advice.lookedAt) return care.advice.looking ? 'looking' : 'unknown'
  return picks.length ? 'some' : 'nothing'
}

/** The disk as one bar, in bytes: { stays, unused, back, own, free, after }. `went`: what is gone since `disk` was asked for. */
export function barOf(disk, chosen, went = 0) {
  if (!(disk?.sizeBytes > 0) || disk.freeBytes == null) return null
  const of = (test) => sum(chosen.filter(test)), all = disk.sizeBytes, free = Math.min(all, disk.freeBytes + went)
  const unused = of((i) => i.advice?.verdict === 'remove'), back = of((i) => i.advice?.verdict === 'fine'), own = of((i) => !GOES.has(i.advice?.verdict))
  const after = Math.min(all, free + unused + back + own)
  return { all, free, after, unused, back, own, stays: all - after }
}

/* ── While a cleaning runs ── */
/** What its lines say of one thing: 'waits', 'now', 'gone', 'stays'. null: it isn't about that. */
export function stepOf(id, job, lines = []) {
  if (job?.kind !== 'clean' || !job.ids?.includes(id)) return null
  const own = lines.findLast((l) => l.step === id)
  if (own?.ok === true) return 'gone'
  if (own?.ok === false) return 'stays'
  return job.end ? (job.end === 'done' ? 'gone' : 'stays') : own ? 'now' : 'waits'
}
/** What didn't go because something uses it again: id -> { at, say }. */
export const refusals = (lines = []) => new Map(lines.filter((l) => l.step && l.ok === false && l.used).map((l) => [l.step, { at: l.at, say: l.say }]))
/** What a cleaning has removed: id -> { at }. It is gone until the sizes are newer than that. */
export const departures = (job, lines = []) => new Map(job?.kind !== 'clean' ? [] : lines.filter((l) => l.ok === true && job.ids?.includes(l.step)).map((l) => [l.step, { at: l.at }]))
/** Those of them the server hasn't looked at again since. Until then its recommendation is older than what happened. */
export const stillIn = (stayed, since) => new Set([...stayed].filter(([, { at }]) => !(new Date(since ?? NaN).getTime() > Date.parse(at))).map(([id]) => id))

/* ── Sentences ── */
// Of what fills up again only the copies are loaded again. An old log or an uploaded video is gone for good, and that is said.
const COPIES = new Set(['pip-cache', 'npm-cache', 'apt-cache']), KINDS = { journal: 'old logs', 'old-logs': 'old logs', 'site-logs': 'old logs', 'join-uploads': 'uploads' }
const isCopy = (i) => COPIES.has(i.id), kindsOf = (items) => inARow([...new Set(items.map((i) => (Object.hasOwn(KINDS, i.id) ? KINDS[i.id] : 'old versions')))].sort())
export function goSays(picks) {
  const unused = picks.filter((i) => i.advice.verdict === 'remove'), back = picks.filter((i) => i.advice.verdict === 'fine'), copies = back.filter(isCopy), olds = back.filter((i) => !isCopy(i))
  const only = [unused, copies, olds].filter((l) => l.length).length === 1
  return [
    unused.length && (only ? 'Nothing on the server uses it.' : `Nothing on the server uses ${size(sum(unused))} of it.`),
    copies.length && (only ? 'These are copies that programs load again when they need them.' : `${size(sum(copies))} are copies that programs load again.`),
    olds.length && (only ? `These are ${kindsOf(olds)}. They are gone for good, and new ones come.` : `${size(sum(olds))} are ${kindsOf(olds)}, gone for good.`),
  ].filter(Boolean).join(' ')
}
/** The same over the group of what fills up again. */
export function fillsSays(items) {
  const olds = items.filter((i) => !isCopy(i)), words = olds.length ? kindsOf(olds) : ''
  return [olds.length < items.length && 'Programs load their copies again when they need them.', words && `${words[0].toUpperCase()}${words.slice(1)} are gone for good, and new ones come.`].filter(Boolean).join(' ')
}
/** What the server isn't sure about. It stands in the list below and is never chosen by the page. */
export function looksSays(care, gone = new Set()) {
  const those = (care?.items ?? []).filter((i) => i.can && worth(i) && !gone.has(i.id) && i.advice?.verdict === 'look')
  if (!those.length) return null
  const known = sum(those), one = those.length === 1, room = known ? `, ${size(known)},` : ''
  return one ? `One more thing${room} needs a look from you first. It stands in the list below and isn't chosen.`
    : `${those.length} more things${room} need a look from you first. They stand in the list below and aren't chosen.`
}
/** In one place, and not beside each thing: what the site has no right to remove. */
export function rightsSays(care) {
  if (care?.rights !== 'own') return null
  const { ids = [], bytes = 0 } = care.advice?.locked ?? {}
  return `${ids.length && bytes > 0 ? `${size(bytes)} more could go, but it belongs to the system. ` : ''}This page can only remove what belongs to the site, and leaves the system alone.`
}
/** Needs rights the site doesn't have: then its row says nothing of its own, and shows no line to type. */
export const beyond = (care, item) => care?.rights === 'own' && !item.can && !!item.command
/** For who comes back later, or from another device. */
export function lastCleaned(jobs, now = Date.now()) {
  const last = jobs?.find((j) => ['clean', 'empty-trash'].includes(j.kind) && j.end), at = Date.parse(last?.endedAt)
  if (!last || !(now - at < 7 * DAY) || !(last.freedBytes > 0)) return null
  return `Last cleaned ${ago(last.endedAt, now)}, ${size(last.freedBytes)} got free.`
}
