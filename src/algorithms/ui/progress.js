// What a visitor has solved and where they were, in their own browser only.
import { useSyncExternalStore } from 'react'

const KEY = 'algo-progress', DRAFT = 'algo-draft:', MOST_DRAFTS = 40
const EMPTY = { solved: {}, last: null, lang: null, work: false }
const read = () => {
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return x && typeof x === 'object' ? { solved: x.solved && typeof x.solved === 'object' ? x.solved : {}, last: typeof x.last?.slug === 'string' ? x.last : null, lang: typeof x.lang === 'string' ? x.lang : null, work: x.work === true } : EMPTY
  } catch { return EMPTY }
}
let now = typeof localStorage === 'undefined' ? EMPTY : read()
const heard = new Set()
const tell = () => heard.forEach((f) => f())
const write = (change) => { now = { ...read(), ...change }; try { localStorage.setItem(KEY, JSON.stringify(now)) } catch { /* full or forbidden: it lasts for this visit */ } tell() }
const onStorage = (e) => { if (e.key === KEY) { now = read(); tell() } }
const listen = (f) => {
  if (!heard.size) window.addEventListener('storage', onStorage)
  heard.add(f)
  return () => { heard.delete(f); if (!heard.size) window.removeEventListener('storage', onStorage) }
}

export const useProgress = () => useSyncExternalStore(listen, () => now, () => EMPTY)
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
