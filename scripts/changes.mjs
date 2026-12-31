// When did a page change? The build writes the answer to /pages.json, next to index.html:
//
//   { "commit": "bfaef9d8", "earlier": ["b7aaaa2b", …], "gone": { "/old": "bfaef9d8" },
//     "pages": { "/tools/merge-pdf": ["3f1c09ab77e2", "2026-12-31T20:42:15Z", "bfaef9d8"], … } }
//
// A page has a print of what it says itself, and the time and commit of the version
// that changed it. A new version reads the list of the one that is live at that moment:
// same print, same time; another print, or a new page: now. So the times are true
// without the history of the repository, of which the host gets only ten commits.
//
//   lastmod in the sitemap    that time. No time is known before the first change: then there is no lastmod
//   scripts/announce.mjs      tells search engines the pages of one commit
//
// Only the version that goes live asks (VERCEL_ENV is "production"). When there is no
// answer, all pages are without a time again, and none gets a wrong one.
// PAGES_BEFORE=old.json asks a file instead, for trying it out.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { SITE } from '../src/data/heads.js'
import { ADDRESS } from './announce.mjs'

export const LIST = 'pages.json'
const EARLIER = 30

/** The text of a page without the menu and the lists that lead elsewhere: a new neighbour is no news about this page. */
export const ownText = (html) => html.split('<div id="plain">')[1].split(/<script|<\/body>/)[0].replace(/<(nav|aside)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()

const HEAD = [/<title>[\s\S]*?<\/title>/, /<meta name="description"[^>]*>/, /<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/]
/** Changes when the title, the description, the facts or the own text do, and with nothing else: the files of the app have new names in every build. */
export const printOf = (html) => createHash('sha256').update([...HEAD.map((part) => html.match(part)?.[0] ?? ''), ownText(html)].join('\n')).digest('hex').slice(0, 12)

const TIME = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/, COMMIT = /^[0-9a-f]{8}$/
/** Anything that isn't such a list is none. */
export function readList(text) {
  const list = JSON.parse(text)
  if (!list?.pages?.['/']) throw new Error('it is not a list of pages')
  const pages = Object.fromEntries(Object.entries(list.pages).filter(([path, x]) => ADDRESS.test(path) && Array.isArray(x) && typeof x[0] === 'string').map(([path, [print, time, commit]]) => [path, TIME.test(time) ? [print, time, COMMIT.test(commit) ? commit : ''] : [print]]))
  return { commit: COMMIT.test(list.commit) ? list.commit : '', earlier: (list.earlier ?? []).filter((c) => COMMIT.test(c)), gone: Object.fromEntries(Object.entries(list.gone ?? {}).filter(([path, c]) => ADDRESS.test(path) && COMMIT.test(c))), pages }
}

async function before() {
  if (process.env.PAGES_BEFORE) return readList(readFileSync(process.env.PAGES_BEFORE, 'utf8'))
  if (process.env.VERCEL_ENV !== 'production') return null
  let why
  for (const wait of [0, 2000, 5000]) {
    await new Promise((go) => setTimeout(go, wait))
    try {
      const answer = await fetch(`${SITE}/${LIST}`, { signal: AbortSignal.timeout(8000) })
      if (answer.status === 404) { console.log(`${LIST}: the live site has none yet, so this one is the first`); return null }
      if (answer.ok) return readList(await answer.text())
      why = `status ${answer.status}`
    } catch (e) { why = e.message }
  }
  console.warn(`${LIST}: the live one can't be read (${why}). The sitemap goes out without times, and nothing of this version is announced.`)
  return null
}

/**
 * `pages`: address → HTML; `old`: the list that is live, or null.
 * One commit can go live twice, when it is deployed again or after a newer one. What it
 * changed the first time is no news of the second: those pages keep their time, not the commit.
 */
export function newList(pages, old, commit, now) {
  const list = { commit, earlier: old ? [old.commit, ...old.earlier].filter((c, i, all) => c && c !== commit && all.indexOf(c) === i).slice(0, EARLIER) : [], gone: {}, pages: {} }
  for (const [path, html] of pages) {
    const print = printOf(html), was = old?.pages[path]
    list.pages[path] = !old ? [print] : was?.[0] !== print ? [print, now, commit] : was[2] === commit ? [print, was[1], ''] : was
  }
  if (old) {
    for (const [path, c] of Object.entries(old.gone)) if (!pages.has(path) && list.earlier.includes(c)) list.gone[path] = c
    for (const path of Object.keys(old.pages)) if (!pages.has(path)) list.gone[path] = commit
  }
  return list
}

/** The list of this build. */
export const listOf = async (pages) => newList(pages, await before(), (process.env.VERCEL_GIT_COMMIT_SHA ?? '').slice(0, 8), new Date().toISOString().replace(/\.\d+Z$/, 'Z'))
export const listText = (list) => `${JSON.stringify(list).replace(/("[^"]+":\[)/g, '\n$1')}\n`
