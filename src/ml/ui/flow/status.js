// How things stand on the server, on the card and with the own runs, for every part that shows it. One stream for a tab
// (GET /live), open while somebody looks and the tab is in view. Nothing is asked again and again: only a server of before, or
// a line that holds streams back, is asked every 12 seconds as it used to be, and the stream is tried again later. The same
// while all streams are taken: the server then says when to come back, and nobody has to hear of it.
//
//   useStatus(on)        the answer of GET /status; null while it is asked for the first time, { error } when none comes
//   useRuns(on, hear)    hear({ run }) a run of this visitor changed   hear({ id, gone: true })   hear({ again: true }) something may have been missed: ask for the list
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { getStatus, pauseOf, readLive } from '../../../api/ml.js'
import { listen, who } from '../../../lib/player/card'

const EVERY = 12_000, FIRST = 6000 // between two questions; so long the first event of a stream may take
const LATER = 300_000, AWAY = 4000 // until a stream that could not be had is tried again; a tab may be out of view so long without letting go
const PATIENT = 15_000 // a server that is restarted is back within seconds: what was known stays so long
let now = null, heard = 0, life = null, wake = null, leaving = 0, noStream = 0, mine = ''
const lookers = new Set(), hearers = new Set()

const tell = (next) => { now = next; for (const ear of lookers) ear() }
const say = (news) => { for (const ear of hearers) ear(news) }
const rest = (ms) => new Promise((go) => { const done = () => { clearTimeout(t); wake = null; go() }, t = setTimeout(done, ms); wake = done })

const PARTS = ['server', 'gpu', 'you']
/** What changed is laid over what is known: each part brings its new fields only. */
export const laidOver = (old, { type, ...news }) => ({ ...old, ...news, ...Object.fromEntries(PARTS.filter((p) => news[p]).map((p) => [p, { ...old[p], ...news[p] }])) })

/** One stream until it ends → { told: it gave a state, mute: nothing came although it was there, error } */
async function stream(signal) {
  const end = new AbortController(), stop = () => end.abort(), late = setTimeout(() => { mute = true; stop() }, FIRST)
  let told = false, mute = false, error = null
  signal.addEventListener('abort', stop)
  try {
    await readLive(end, (e) => {
      if (e.type === 'live.run') say(e.gone ? { id: e.id, gone: true } : { run: e.run })
      if (e.type !== 'live.status') return
      clearTimeout(late); heard = Date.now(); tell(laidOver(told ? now : {}, e))
      if (!told) { told = true; say({ again: true }) }
    })
  } catch (e) { error = e } finally { clearTimeout(late); signal.removeEventListener('abort', stop) }
  return { told, mute, error }
}
async function walk(signal) {
  let misses = 0
  while (!signal.aborted) {
    let tried = false
    if (Date.now() >= noStream) {
      const begun = Date.now(), { told, mute, error } = await stream(signal)
      if (signal.aborted) return
      if (told) { heard = Date.now(); misses = heard - begun > 10_000 ? 0 : misses + 1; await rest(pauseOf(misses, { first: 400, most: 60_000 })); continue }
      if (error?.code === 'BUSY') noStream = Date.now() + (error.retryAfterMs ?? 30_000) // there are only so many streams for everybody, and others have them now
      else if (error?.status === 429) noStream = Date.now() + Math.max(error.retryAfterMs ?? 0, 60_000)
      else if (error?.status >= 400 && error.status < 500) noStream = Date.now() + LATER
      else if (!mute && !misses) { misses = 1; await rest(pauseOf(0)); continue } // perhaps only a moment
      else tried = true
    }
    let trouble = null
    try { const got = await getStatus(signal); if (!signal.aborted) { heard = Date.now(); tell(got) } } catch (e) { trouble = e }
    if (signal.aborted) return
    if (trouble) {
      misses += 1
      if (!now || now.error || trouble.code === 'OFFLINE' || Date.now() - heard > PATIENT) tell({ error: trouble })
      await rest(pauseOf(misses, { first: 2000, most: 60_000 }))
      continue
    }
    if (tried) noStream = Date.now() + LATER // it answers, and only the stream does not come through
    misses = 0; say({ again: true })
    await rest(Math.min(EVERY, Math.max(1000, noStream - Date.now())))
  }
}

const wanted = () => lookers.size + hearers.size > 0
function letGo() { clearTimeout(leaving); leaving = 0; life?.abort(); life = null; wake?.() }
function look() {
  clearTimeout(leaving); leaving = 0
  if (wanted() && !document.hidden) { if (!life) { life = new AbortController(); walk(life.signal) } } else if (life) leaving = setTimeout(letGo, wanted() ? AWAY : 400)
}
const anew = () => { if (life) { letGo(); look() } }
const other = () => { const { kind, id } = who(), key = `${kind} ${id ?? ''}`; if (key !== mine) { mine = key; anew() } } // somebody else sees other runs
const back = () => wake?.()
let forget = null
function join(set, ear) {
  if (!wanted()) {
    const { kind, id } = who(), not = listen(other)
    mine = `${kind} ${id ?? ''}`
    document.addEventListener('visibilitychange', look); window.addEventListener('online', back); window.addEventListener('offline', anew)
    forget = () => { not(); document.removeEventListener('visibilitychange', look); window.removeEventListener('online', back); window.removeEventListener('offline', anew) }
  }
  set.add(ear); look()
  return () => { set.delete(ear); if (!wanted()) { forget(); forget = null } look() }
}

/** The same without React: followStatus(ear) → stop(), then statusNow(); followRuns(hear) → stop(). */
export const followStatus = (ear) => join(lookers, ear), followRuns = (hear) => join(hearers, hear), statusNow = () => now
const never = () => () => {}
export const useStatus = (on = true) => useSyncExternalStore(on ? followStatus : never, () => (on ? now : null))
export function useRuns(on, hear) {
  const newest = useRef(hear)
  newest.current = hear
  useEffect(() => (on ? followRuns((news) => newest.current(news)) : undefined), [on])
}
