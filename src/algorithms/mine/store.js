// What belongs to the visitor in the library, in one place for all pages: which questions
// are starred, solved and tried, and the number of stars everybody gave.
//
//   useMine()                       { phase, stars, solved, tried, counts } and loads it once
//   useStar(slug)                   { on, count, trouble } of one question
//   star(slug, on)                  at once on the screen, put right by the server's answer
//   keepRun(slug, result, code)     after each press of Run or Submit; never throws, never waits
//
// phase: 'idle' nobody asked yet · 'loading' · 'ready' · 'away' no answer · 'old' a server
// without these routes: then the pages look as they did before there was any of this.
//
// The number on the screen is always the server's. Only between a press and its answer it
// is the last one of the server with the visitor's own press added.
import { useEffect, useSyncExternalStore } from 'react'
import { listen as onWho, who } from '../../lib/player/card'
import { alsoSolved, toldAll, untold } from '../ui/progress.js'
import { bringSolved, getCounts, getMine, putStar, sendRun } from './api.js'
import { known } from './begun.js'
import { VERDICTS, verdictId } from './verdicts.js'
import { MB } from './words.js'

const NOTHING = { stars: {}, solved: {}, tried: {} }
const EMPTY = { phase: 'idle', ...NOTHING, counts: { stars: {}, solved: {} }, counted: false, pressed: {}, trouble: {}, fresh: [] }
let now = EMPTY
const heard = new Set()
const set = (change) => { now = { ...now, ...change }; heard.forEach((f) => f()) }
const listen = (f) => { heard.add(f); return () => heard.delete(f) }
const without = (o, key) => { const { [key]: _, ...rest } = o; return rest }
const bySlug = (list, of) => Object.fromEntries((list ?? []).map((x) => [x.slug, of(x)]))

/* ── Loading ── */
const FRESH = 60_000, BROUGHT = 400 // marks in one request
const PATIENT = 14 * 86_400_000 // a question that the server doesn't know after that is one that is gone
let asking = null, at = 0, whose = null
const taken = ({ stars, solved, tried }) => {
  const own = { stars: bySlug(stars, (x) => x.at), solved: bySlug(solved, (x) => x), tried: bySlug(tried, (x) => x) }
  alsoSolved(bySlug(solved, (x) => x.at))
  return own
}

/** What was solved in this browser before the server kept it, or while there was no connection. */
async function bring(mine) {
  const open = untold(), missing = open.filter(({ slug }) => !mine.solved.some((x) => x.slug === slug))
  if (!open.length) return mine
  const when = Date.now()
  for (let i = 0; i < missing.length; i += BROUGHT) mine = await bringSolved(missing.slice(i, i + BROUGHT))
  toldAll(when, open.filter(({ slug, at }) => at > when - PATIENT && !mine.solved.some((x) => x.slug === slug)).map(({ slug }) => slug))
  return mine
}

async function load() {
  const me = who().id ?? null
  if (now.phase === 'idle' || now.phase === 'away') set({ phase: 'loading' })
  const own = known()
  const [counts, mine] = await Promise.allSettled([getCounts(), own ? getMine() : { stars: [], solved: [], tried: [] }])
  if ((who().id ?? null) !== me) { asking = null; return ask() } // somebody else plays here now
  const why = [counts, mine].map((r) => r.reason?.code)
  if (why.includes('OLD')) { set({ phase: 'old' }); return undefined }
  const change = {}
  if (counts.status === 'fulfilled') Object.assign(change, { counts: { stars: counts.value.stars ?? {}, solved: counts.value.solved ?? {} }, counted: true })
  if (mine.status === 'fulfilled' && (own || now.counted || change.counted)) {
    Object.assign(change, taken(mine.value), { phase: 'ready' })
    at = Date.now(); whose = me
    set(change)
    try { set(taken(await bring(mine.value))) } catch { /* the next page brings it */ }
    sendWaiting('later')
  } else set({ ...change, phase: 'away' })
  return undefined
}
function ask() { return (asking ??= load().catch(() => set({ phase: 'away' })).finally(() => { asking = null })) }
/** Once more, for a button "Try again". */
export const again = () => ask()

const quiet = typeof window !== 'undefined' && window.requestIdleCallback ? (f) => window.requestIdleCallback(f, { timeout: 1500 }) : (f) => setTimeout(f, 200)
let started = false
/** Asks the server as soon as the page is quiet; useMine() and useStar() do it by themselves. */
export function start() {
  if (started) { if (now.phase === 'away') ask(); return }
  started = true
  quiet(ask) // the page first
  const back = () => { if (now.phase !== 'old' && !document.hidden && Date.now() - at > FRESH) ask() }
  window.addEventListener('focus', back)
  window.addEventListener('online', () => { ask(); sendWaiting('away') })
  onWho(() => { if ((who().id ?? null) !== whose && now.phase !== 'idle' && now.phase !== 'old') { set({ ...NOTHING }); ask() } })
}
export const mineNow = () => now
export function useMine() {
  useEffect(start, [])
  return useSyncExternalStore(listen, () => now, () => EMPTY)
}

/* ── Stars ── */
const starred = (slug) => now.pressed[slug] ?? slug in now.stars
const number = (slug) => Math.max(0, (now.counts.stars[slug] ?? 0) + (starred(slug) ? 1 : 0) - (slug in now.stars ? 1 : 0))
/** { on, count: null while it isn't known, trouble: why the last press was not kept, old } */
export function useStar(slug) {
  useEffect(start, [])
  const read = () => (now.phase === 'old' ? 'old' : `${starred(slug) ? 1 : 0}|${now.counted ? number(slug) : ''}|${now.trouble[slug] ?? ''}`)
  const is = useSyncExternalStore(listen, read, () => '0||')
  if (is === 'old') return { old: true, on: false, count: null, trouble: '' }
  const [on, count, ...trouble] = is.split('|')
  return { on: on === '1', count: count === '' ? null : Number(count), trouble: trouble.join('|') }
}

const sending = new Set()
async function send(slug) {
  if (sending.has(slug)) return // the answer on its way looks again at what is wanted
  sending.add(slug)
  const on = now.pressed[slug]
  let failed = null
  try {
    const got = await putStar(slug, on)
    const stars = got.starred ? { ...now.stars, [slug]: now.stars[slug] ?? Date.now() } : without(now.stars, slug)
    const settled = now.pressed[slug] === got.starred
    set({ stars, counts: { ...now.counts, stars: { ...now.counts.stars, [slug]: got.count } }, ...(settled ? { pressed: without(now.pressed, slug) } : {}) })
  } catch (e) { failed = e } finally { sending.delete(slug) }
  if (failed) {
    set({ pressed: without(now.pressed, slug), trouble: { ...now.trouble, [slug]: failed.code === 'AWAY' ? `Not saved. ${failed.message}` : failed.message }, ...(failed.code === 'OLD' ? { phase: 'old' } : {}) })
    setTimeout(() => set({ trouble: without(now.trouble, slug) }), 6000)
  } else if (slug in now.pressed) send(slug)
}
export function star(slug, on = !starred(slug)) {
  set({ pressed: { ...now.pressed, [slug]: on }, trouble: without(now.trouble, slug) })
  send(slug)
}

/* ── Runs ── */
const PAUSES = [4_000, 15_000, 60_000], MOST_CODE = 50_000
let nth = 0
const failedIn = (tests) => { const t = tests?.find((x) => !/^(right|unknown|skipped|accepted)$/.test(x.status)); return t ? { name: t.name, group: t.group } : null }
/** What the language itself said, of the whole program or of the first test that has such words, with its line. */
function errorOf(result) {
  const what = result.fault?.text ? result.fault : result.tests?.find((t) => t.text)
  return what ? `${what.line && !/\bline \d/i.test(what.text) ? `Line ${what.line}: ` : ''}${what.text}` : null
}

async function sendOne(key) {
  const waiting = now.fresh.find((r) => r.key === key)
  if (!waiting || waiting.id || waiting.going) return
  const change = (c) => set({ fresh: now.fresh.map((r) => (r.key === key ? { ...r, ...c } : r)) })
  change({ going: true })
  const { slug, kind, lang, version, verdict, passed, total, ms, memory, failed, error, code } = waiting
  try {
    const { id } = await sendRun({ slug, kind, lang, version, verdict, passed, total, ms, memory, failed, error, code })
    change({ id, going: false, not: null })
  } catch (e) {
    change({ going: false, not: e.code === 'OLD' ? 'old' : e.code === 'NO_QUESTION' ? 'later' : e.code === 'AWAY' || e.status >= 500 ? 'away' : e.message })
    if (e.code === 'AWAY' || e.status >= 500) { const wait = PAUSES[waiting.tries]; if (wait) { change({ tries: waiting.tries + 1 }); setTimeout(() => sendOne(key), wait) } }
  }
}
const sendWaiting = (not) => now.fresh.filter((r) => !r.id && r.not === not).forEach((r) => sendOne(r.key))

/** `result` as the judge gives it: { kind, lang, version, verdict, passed, total, ms, memory, tests, stopped }, memory in MB.
    One that our own judge made has an `id`: the server has written it down already. */
export function keepRun(slug, result, code) {
  try {
    // A try with input of one's own, where nobody knows the right answer, is not kept.
    if (!result || result.stopped || !VERDICTS.some((v) => v.id === verdictId(result.verdict))) return
    const when = Date.now(), accepted = verdictId(result.verdict) === 'accepted', solves = accepted && result.kind === 'submit'
    const error = errorOf(result), cut = result.tests?.some((t) => t.fault === 'cut') // stopped: how long it would have taken nobody knows, the server says no time either
    const run = {
      key: `new-${nth += 1}`, id: result.id ?? null, slug, kind: result.kind, lang: result.lang, version: result.version ?? null, verdict: verdictId(result.verdict),
      passed: result.passed ?? 0, total: result.total ?? 0, ms: Number.isFinite(result.ms) && !cut ? Math.round(result.ms * 10) / 10 : null, memory: Number.isFinite(result.memory) ? Math.round(result.memory * MB) : null,
      failed: result.failed ?? failedIn(result.tests), error: error ? String(error).slice(0, 4000) : null, code: String(code ?? '').slice(0, MOST_CODE), by: result.id ? 'judge' : 'browser', where: result.where ?? null, at: when, tries: 0, not: null,
    }
    const langs = [...new Set([...(now.solved[slug]?.langs ?? []), run.lang])]
    set({
      fresh: [run, ...now.fresh].slice(0, 60),
      ...(solves ? { solved: { ...now.solved, [slug]: { slug, at: now.solved[slug]?.at ?? when, lang: run.lang, langs, ms: run.ms } }, tried: without(now.tried, slug) }
        : slug in now.solved ? {} : { tried: { ...now.tried, [slug]: { slug, at: when, runs: (now.tried[slug]?.runs ?? 0) + 1 } } }),
    })
    if (now.phase !== 'old' && !run.id) sendOne(run.key)
  } catch { /* a run that can't be kept never stands in the way of the next one */ }
}
/** Runs of this visit, newest first; `not`: why one isn't saved ('away', 'old', 'later': the server doesn't know the question yet, or a sentence). */
export const dropFresh = (run) => set({ fresh: now.fresh.filter((r) => r.key !== run.key && (!run.id || r.id !== run.id)) })

/** After "delete all". */
export const emptied = (what) => set({ ...(what.includes('runs') ? { tried: {}, fresh: [] } : {}), ...(what.includes('solved') ? { solved: {} } : {}), ...(what.includes('stars') ? { stars: {}, pressed: {} } : {}) })
