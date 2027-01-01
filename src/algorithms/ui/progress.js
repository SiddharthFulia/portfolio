// What a visitor has solved and where they were. It lies in their own browser, so it is
// there at once; an account takes it along (lib/player/saves.js). What the server knows
// besides (mine/store.js) is laid over it while the page is open.
import { useSyncExternalStore } from 'react'

const KEY = 'algo-progress', DRAFT = 'algo-draft:', MOST_DRAFTS = 40
const EMPTY = { solved: {}, last: null, lang: null, work: false, told: 0, later: [] }
const read = () => {
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return x && typeof x === 'object' ? { solved: x.solved && typeof x.solved === 'object' ? x.solved : {}, last: typeof x.last?.slug === 'string' ? x.last : null, lang: typeof x.lang === 'string' ? x.lang : null, work: x.work === true, told: Number(x.told) || 0, later: Array.isArray(x.later) ? x.later.filter((s) => typeof s === 'string') : [] } : EMPTY
  } catch { return EMPTY }
}
let now = typeof localStorage === 'undefined' ? EMPTY : read()
let besides = {}, shown = now // solved according to the server, and both together
const heard = new Set()
const tell = () => { shown = Object.keys(besides).length ? { ...now, solved: { ...besides, ...now.solved } } : now; heard.forEach((f) => f()) }
const write = (change) => { now = { ...read(), ...change }; try { localStorage.setItem(KEY, JSON.stringify(now)) } catch { /* full or forbidden: it lasts for this visit */ } tell() }
// Another tab wrote it, or the account brought it from another device.
const onStorage = (e) => { if (e.key === KEY || e.detail?.includes?.(KEY)) { now = read(); tell() } }
const SIGNS = ['storage', 'sid-progress']
const listen = (f) => {
  if (!heard.size) SIGNS.forEach((s) => window.addEventListener(s, onStorage))
  heard.add(f)
  return () => { heard.delete(f); if (!heard.size) SIGNS.forEach((s) => window.removeEventListener(s, onStorage)) }
}

export const useProgress = () => useSyncExternalStore(listen, () => shown, () => EMPTY)
/** { slug: when } of the server. What is only there isn't written into the browser. */
export const alsoSolved = (solved) => { besides = solved; tell() }
/** Solved here and not told the server yet: [{ slug, at }]. What it was told once is never
    told again, or something deleted on another device would come back. Only what it didn't know
    (`later`) is told again: the website can have a new question some minutes before the server. */
export const untold = () => { const { solved, told, later } = read(); return Object.entries(solved).filter(([slug, at]) => at > told || later.includes(slug)).map(([slug, at]) => ({ slug, at })) }
export const toldAll = (at = Date.now(), later = []) => write({ told: at, later })
/** No solved marks any more, here. */
export const forgetSolved = () => { besides = {}; write({ solved: {}, told: Date.now(), later: [] }) }
export const markSolved = (slug) => write({ solved: { ...read().solved, [slug]: Date.now() } })
export const markOpened = ({ slug, title }) => write({ last: { slug, title } })
export const chooseLang = (lang) => write({ lang })
export const langNow = () => now.lang
/** Question and editor side by side, or the page to read. */
export const chooseWork = (work) => write({ work })
export const workNow = () => now.work

/* What was typed into the editor, for each problem and language */
export const draftOf = (slug, lang) => { try { return JSON.parse(localStorage.getItem(`${DRAFT}${slug}:${lang}`) ?? 'null')?.code ?? null } catch { return null } }
export function keepDraft(slug, lang, code) {
  try {
    const key = `${DRAFT}${slug}:${lang}`
    if (code === null) { localStorage.removeItem(key); return }
    localStorage.setItem(key, JSON.stringify({ code, at: Date.now() }))
    const mine = Object.keys(localStorage).filter((k) => k.startsWith(DRAFT))
    if (mine.length > MOST_DRAFTS) mine.map((k) => [JSON.parse(localStorage.getItem(k))?.at ?? 0, k]).sort((a, b) => a[0] - b[0]).slice(0, mine.length - MOST_DRAFTS).forEach(([, k]) => localStorage.removeItem(k))
  } catch { /* not kept */ }
}
