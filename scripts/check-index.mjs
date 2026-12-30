// What makes a search engine leave a page out, looked for in the finished HTML of
// all pages. check-heads.mjs calls it, so it is a part of `npm run check:site`.
//
//   nobody links to it          every page is named by at least three others, and is
//                               reached from the home page in three steps
//   it says nearly nothing      at least 20 words of its own: without the menu and the
//                               lists that lead to other pages
//   it says what another says   the share of three-word pieces that two pages have in
//                               common: below 70% of their own text, below 90% of all of it
//
//   node scripts/check-index.mjs         prints the numbers, the thinnest pages and the closest pairs
import { fileURLToPath } from 'node:url'
import { ownText } from './changes.mjs'

export const LIMITS = { links: 3, steps: 3, words: 20, own: 0.7, all: 0.9 }

const body = (html) => html.split('<div id="plain">')[1].split(/<script|<\/body>/)[0].replace(/<nav\b[\s\S]*?<\/nav>/g, ' ')
const wordsOf = (text) => text.replace(/<[^>]*>/g, ' ').replace(/&#?\w+;/g, ' ').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []

/** Pairs that share more than `least`: [share, address, address], the closest first. */
export function alike(texts, least) {
  const seen = new Map(), sizes = [], hits = []
  texts.forEach(([path, words], i) => {
    const pieces = new Set(words.slice(2).map((_, n) => words.slice(n, n + 3).join(' '))), shared = new Map()
    sizes.push(pieces.size)
    for (const piece of pieces) {
      const on = seen.get(piece)
      if (!on) { seen.set(piece, [i]); continue }
      for (const j of on) shared.set(j, (shared.get(j) ?? 0) + 1)
      on.push(i)
    }
    for (const [j, n] of shared) { const share = n / (pieces.size + sizes[j] - n); if (share > least) hits.push([share, texts[j][0], path]) }
  })
  return hits.sort((a, b) => b[0] - a[0])
}

/** `html`: address → HTML of every public page. */
export function lookAt(html) {
  const links = new Map([...html].map(([path, text]) => [path, new Set([...text.split('<div id="plain">')[1].matchAll(/<a href="(\/[^"?#]*)/g)].map((m) => m[1]).filter((to) => to !== path))]))
  const from = new Map([...html.keys()].map((path) => [path, 0]))
  for (const to of links.values()) for (const path of to) from.set(path, (from.get(path) ?? 0) + 1)
  const steps = new Map([['/', 0]])
  for (const at of steps.keys()) for (const to of links.get(at) ?? []) if (!steps.has(to)) steps.set(to, steps.get(at) + 1)
  const own = [...html].map(([path, text]) => [path, wordsOf(ownText(text))]), all = [...html].map(([path, text]) => [path, wordsOf(body(text))])
  return { from, steps, words: own.map(([path, w]) => [path, w.length]).sort((a, b) => a[1] - b[1]), own: alike(own, 0.4), all: alike(all, 0.5) }
}

/** What is wrong, in sentences. */
export function indexTroubles(html, { from, steps, words, own, all } = lookAt(html)) {
  const pair = (what) => ([share, a, b]) => `${a} and ${b} are nearly the same page: ${Math.round(share * 100)}% of ${what}`
  return [
    ...[...from].filter(([path, n]) => path !== '/' && n < LIMITS.links).map(([path, n]) => `${path} is named by ${n} other page${n === 1 ? '' : 's'}, ${LIMITS.links} are needed: search engines find it late or never`),
    ...[...html.keys()].filter((path) => !(steps.get(path) <= LIMITS.steps)).map((path) => `${path} is ${steps.has(path) ? `${steps.get(path)} steps` : 'on no way at all'} from the home page`),
    ...words.filter(([, n]) => n < LIMITS.words).map(([path, n]) => `${path} has ${n} words of its own, ${LIMITS.words} are the least (page-text.mjs)`),
    ...own.filter(([s]) => s > LIMITS.own).map(pair('their own text')), ...all.filter(([s]) => s > LIMITS.all).map(pair('all their text')),
  ]
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { readFileSync } = await import('node:fs')
  const { pageHtml, publicPages } = await import('./page-heads.mjs')
  const shell = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), html = new Map()
  for (const page of await publicPages()) html.set(page.path, await pageHtml(shell, page))
  const found = lookAt(html), least = [...found.from].filter(([path]) => path !== '/').sort((a, b) => a[1] - b[1])
  const pairs = (list) => list.slice(0, 20).map(([s, a, b]) => `  ${s.toFixed(2)}  ${a}  ${b}`).join('\n')
  console.log(`${html.size} pages, at most ${Math.max(...found.steps.values())} steps from the home page, the least linked: ${least.slice(0, 5).map(([path, n]) => `${path} ${n}`).join(', ')}`)
  console.log(`Words of their own: ${found.words[found.words.length >> 1][1]} in the middle. Fewest:\n${found.words.slice(0, 20).map(([path, n]) => `  ${n}  ${path}`).join('\n')}`)
  console.log(`Closest in their own text (${found.own.filter(([s]) => s > 0.6).length} pairs above 0.6):\n${pairs(found.own)}\nClosest in all their text (${found.all.filter(([s]) => s > 0.6).length} above 0.6):\n${pairs(found.all)}`)
  const wrong = indexTroubles(html, found)
  if (wrong.length) { console.error(`\n${wrong.join('\n')}`); process.exitCode = 1 }
}
