// What a search engine gets from every public address:
//
//   npm run check:site                  the lists: titles, descriptions, redirects
//   node scripts/check-heads.mjs dist   and the files of a finished build as well
//
// Fails when an address has no title of its own, a title or a description that
// is used twice, empty, too short or cut off in the results, when a page has no
// text, or when a route of App.jsx has no answer: every address has a file, a
// redirect or a rewrite in vercel.json, and all others are answered with 404.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { LEGACY_AI_PATHS } from '../src/data/aiStudios.js'
import { HOME_HEAD, SITE, headFor } from '../src/data/heads.js'
import { ALIASES, VAULT_PAGES } from '../src/data/routes.js'
import { TOOL_CATEGORIES } from '../src/tools/categories.js'
import { TOOLS } from '../src/tools/registry.js'
import { allProblems } from './algorithms/files.mjs'
import { host } from './host.mjs'
import { PROFILES, SECOND, pageHtml, publicPages } from './page-heads.mjs'
import { SAYS } from './page-text.mjs'
import { sitemapFiles } from './site-map.mjs'

const root = new URL('..', import.meta.url)
const read = (file) => readFileSync(new URL(file, root), 'utf8')
const wrong = []
const need = (ok, words) => { if (!ok) wrong.push(words) }
const pages = await publicPages()

/* ── Titles and descriptions ────────────────────────────────────────── */

const seen = { title: new Map(), about: new Map() }
for (const page of pages) {
  const { path, title, about } = page
  need(title?.trim(), `${path} has no title`)
  need(path === '/' || title !== HOME_HEAD.title, `${path} has the title of the home page`)
  need(title.length <= 60, `${path} has a title of ${title.length} characters, 60 fit: ${title}`)
  need(about.length >= 50 && about.length <= 160, `${path} has a description of ${about.length} characters, 50 to 160 are good: ${about}`)
  need(page.path === headFor(path).path || page.item, `${path} names another address as the right one`)
  for (const key of ['title', 'about']) {
    const first = seen[key].get(page[key])
    need(!first, `${path} and ${first} have the same ${key === 'title' ? 'title' : 'description'}: ${page[key]}`)
    seen[key].set(page[key], path)
  }
}
for (const { path } of VAULT_PAGES) need(!pages.some((p) => p.path === path) && headFor(path).path === null, `${path} is locked and must stay out of the sitemap and the search results`)

/* ── Old addresses, in vercel.json as in the router ─────────────────── */

const move = (source, destination, more) => ({ source, destination, permanent: true, ...more })
const cinema = (from) => [move(from, '/ai/video?tab=cinema', { missing: [{ type: 'query', key: 'tab' }] }), move(from, '/ai/video')]
const redirects = [
  ...Object.entries(ALIASES).filter(([from]) => !SECOND[from]).map(([from, to]) => move(from, to)),
  move('/coffee', '/contact#coffee'),
  move('/arcade/:slug', '/codex/:slug'),
  move('/simple-game/:id', '/simple-game'),
  move('/laserhands.html', '/hand?mode=laser'),
  move('/algorithms/problems', '/algorithms'),
  move('/ai/:id(cv_[^/]+)', '/ai/chat/:id'),
  ...TOOLS.filter((t) => t.to).map((t) => move(`/tools/${t.slug}`, t.to)),
  ...TOOL_CATEGORIES.map((c) => move(`/tools/${c.id}`, `/tools#${c.id}`)),
  ...cinema('/ai/video/cinema'),
  ...LEGACY_AI_PATHS.flatMap(([from, to]) => [...(to === '/ai/video/cinema' ? cinema(from) : [move(from, to)]), move(`${from}/:path+`, `${to}/:path+`)]),
]
const vercel = JSON.parse(read('vercel.json'))
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const rules = vercel.redirects ?? []
for (const r of redirects) need(rules.some((x) => same(x, r)), `vercel.json needs this redirect: ${JSON.stringify(r)}`)
for (const r of rules) need(redirects.some((x) => same(x, r)), `vercel.json has a redirect that no list knows: ${JSON.stringify(r)}`)
for (const { source } of rules) need(!pages.some((p) => p.path === source), `vercel.json redirects ${source}, which is a public page`)

/* ── Every route of the router has an answer ────────────────────────── */

// Free parts that only take what is in a list: each of those has its own file, the rest is a 404.
const LISTED = ['/science/:module', '/explore/:module', '/tools/:slug', '/algorithms/:slug', '/algorithms/problems/:section']
const MOVED = { '/ai/:legacyId': '/ai/:id(cv_[^/]+)' } // only cv_… was ever a chat
const routes = []
const within = []
for (const line of read('src/App.jsx').split('\n')) {
  if (/<\/Route>/.test(line)) within.pop()
  if (!/<Route\b/.test(line) || line.includes('${')) continue
  const own = line.match(/\bpath='([^']*)'/)?.[1] ?? ''
  const path = own.startsWith('/') ? own : `${within.at(-1) ?? ''}${own && `/${own}`}`
  if (!/\/>\s*$/.test(line)) within.push(path)
  else if (!path.endsWith('*')) routes.push(path.replace(/\/:(\w+)\?$/, '/:$1'))
}
const rewritten = (vercel.rewrites ?? []).map((r) => r.source)
for (const path of new Set(routes)) {
  const known = path.includes(':') ? LISTED.includes(path) : pages.some((p) => p.path === path) || SECOND[path]
  need(known || rewritten.includes(path) || rules.some((r) => r.source === (MOVED[path] ?? path)), `vercel.json has no answer for the route ${path} of App.jsx: visitors would get a 404`)
}
for (const source of rewritten) need(routes.includes(source), `vercel.json rewrites ${source}, which is no route of App.jsx`)
need(rewritten.length && vercel.rewrites.every((r) => r.destination === '/app.html'), 'every rewrite in vercel.json has to go to /app.html, which says noindex')

/* ── What a page says ───────────────────────────────────────────────── */

const about = read('src/pages/About.jsx') + read('src/constants/index.js').split('export const competitiveProgramming')[1] + read('src/components/GitHubHeatmap.jsx')
for (const url of PROFILES) need(about.includes(url.replace(/^https:\/\/github\.com\//, '')), `${url} is named as a profile, but the About page does not link to it`)

// Sentences repeated from a page have to be on it still.
const sources = readdirSync(new URL('src', root), { recursive: true }).filter((f) => /\.jsx?$/.test(f)).map((f) => read(`src/${f.replaceAll('\\', '/')}`)).join(' ').replace(/&apos;|\\'/g, "'").replace(/\s+/g, ' ')
for (const [path, words] of Object.entries(SAYS)) for (const s of words.flat()) need(sources.includes(s), `page-text.mjs has a sentence for ${path} that no page says any more: ${s}`)

const count = (html, pattern) => html.match(pattern)?.length ?? 0
// A problem may be about NaN or undefined, and says so in its file.
const meant = new Map((await allProblems()).filter((p) => p.means).map((p) => [`/algorithms/${p.slug}`, new RegExp(`\\b(${p.means.join('|')})\\b`, 'g')]))
function check(path, html, page) {
  need(count(html, /<title>/g) === 1 && count(html, /<meta name="description"/g) === 1, `${path} needs one title and one description`)
  need(count(html, /<h1>/g) === 1, `${path} needs one h1`)
  need(count(html, /<div id="root">/g) === 1 && !/undefined|\[object |NaN/.test(html.split('<div id="root">')[1].replace(/<pre>[\s\S]*?<\/pre>/g, '').replace(meant.get(path) ?? '', '')), `${path} has a hole in its text`)
  if (!page) return need(html.includes('content="noindex"') && !html.includes('rel="canonical"'), `${path} must stay out of the search results`)
  need(count(html, /rel="canonical"/g) === 1 && html.includes(`<link rel="canonical" href="${SITE}${path}" />`), `${path} needs itself as the one canonical address`)
  need(!html.includes('noindex'), `${path} is public and says noindex`)
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try { need(JSON.parse(json)['@graph'].every((x) => x['@type']), `${path} has structured data without a type`) } catch { wrong.push(`${path} has structured data that is not JSON`) }
  }
  for (const [, to] of html.split('<div id="root">')[1].matchAll(/<a href="(\/[^"?#]*)/g)) need(pages.some((p) => p.path === to), `${path} links to ${to}, which is not a public page`)
  return need(html.split('<div id="root">')[1].replace(/<[^>]*>/g, ' ').split(/\s+/).length > 60, `${path} says too little without JavaScript`)
}

const dist = process.argv.slice(2).find((a) => !a.startsWith('-') && existsSync(join(a, 'index.html')))
const shell = read('index.html')
for (const page of pages) {
  try { check(page.path, dist ? readFileSync(join(dist, page.path, 'index.html'), 'utf8') : await pageHtml(shell, page), page) } catch (e) { wrong.push(`${page.path}: ${e.message}`) }
}
if (dist) {
  for (const name of ['app.html', '404.html']) check(name, readFileSync(join(dist, name), 'utf8'))
  const ask = host(dist)
  for (const { path } of pages) { const a = ask(path); need(a.status === 200 && a.file === join(dist, path, 'index.html'), `${path} is answered with ${a.status} ${a.location ?? a.file}`) }
  const sample = (source) => source.replace(/:\w+\((\w+)[^)]*\)/g, '$1a1').replace(/:\w+\+/g, 'a1/b2').replace(/:\w+/g, 'a1')
  for (const { source } of vercel.rewrites) need(ask(sample(source)).file === join(dist, 'app.html'), `${sample(source)} does not start the app`)
  for (const { source, missing } of rules) {
    const to = ask(sample(source) + (missing ? '' : '?tab=x')).location
    need(to && !ask(to).location, `${sample(source)} needs more than one step: ${to} → ${to && ask(to).location}`)
  }
  for (const path of ['/nothing', '/tools/nothing', '/science/nothing', '/ai/nothing', '/codex/tetris/nothing', '/algorithms/nothing', '/algorithms/problems/nothing', '/assets/nothing.js']) { const a = ask(path); need(a.status === 404 && a.file === join(dist, '404.html'), `${path} does not exist and is answered with ${a.status}`) }
  for (const [name, xml] of Object.entries(sitemapFiles())) need(existsSync(join(dist, name)) && readFileSync(join(dist, name), 'utf8') === xml, `${name} is missing in the build or differs`)
  need(readdirSync(dist).filter((f) => /^sitemap.*xml$/.test(f)).length === Object.keys(sitemapFiles()).length, 'the build has a sitemap file that sitemap.xml does not name')
}
const listed = Object.values(sitemapFiles()).join('').match(/<url>/g).length
need(listed === pages.length, `the sitemap has ${listed} addresses, the site ${pages.length}`)

console.log(`${pages.length} public addresses, each with a title, a description and a text of its own${dist ? `, all of them written in ${dist}` : ''}`)
console.log(`${rules.length} redirects and ${rewritten.length} rewrites in vercel.json, an answer for each of ${new Set(routes).size} routes, 404 for the rest`)
if (wrong.length) {
  console.error(`\n${wrong.slice(0, 80).join('\n')}\n\n${wrong.length} wrong.`)
  process.exit(1)
}
