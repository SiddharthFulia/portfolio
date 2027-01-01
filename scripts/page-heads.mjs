// Every public address gets an HTML file of its own in the build:
// dist/tools/mix-colors/index.html and so on, with its title, description,
// canonical address, link preview, structured data and a readable text. The app
// in all of them is the same one; it starts as before and replaces the text.
//
// app.html and 404.html are the same app without an address. vercel.json hands
// out the first for what has no file but exists (one match, one render, the
// vault), and the host sends the second, with status 404, for the rest. Search
// engines are told to keep neither.
//
// New entries of the collections need nothing here. What a page says is in
// page-text.mjs, titles and descriptions are in src/data/heads.js, and what search
// engines are told about it as data is in page-facts.mjs.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { withWords } from '../src/data/collections.js'
import { HOME_HEAD, SITE, headFor, itemHead } from '../src/data/heads.js'
import { routeAt } from '../src/data/routes.js'
import { factsOf } from './page-facts.mjs'
import { esc, link, list, p, textOf } from './page-text.mjs'
import { pictureOf, sitemapPaths } from './site-map.mjs'

/** Second addresses that stay: the hand page opens with the pen at /draw. They name the first as the right one. */
export const SECOND = { '/draw': '/hand' }

/** Pages that speak with the server first of all: the browser opens the way there while it still loads the app. */
const TALKS = new Set(['/play'])
const wayTo = (api) => (api ? [`<link rel="preconnect" href="${esc(new URL(api).origin)}" crossorigin />`] : [])

/** Pages that lead back to another one than their address says. */
const WITHIN = { '/chess-classic': '/projects' }

/** Every public page: { path, name, title, about, route, item, trail, picture }. */
export async function publicPages() {
  const items = new Map((await withWords()).map((i) => [i.path, i]))
  // In the menu a section is "Problems: Bits", on its page and in the links back to it only "Bits".
  const nameOf = (path) => { const i = items.get(path); return path === '/' ? 'Home' : (i?.kind === 'Problems' ? i.what : i?.title) ?? routeAt(path)?.title }
  const all = new Set(sitemapPaths())
  return [...all].map((path) => {
    const head = headFor(path)
    const route = routeAt(path)
    const item = route ? undefined : items.get(path), within = item?.within ?? WITHIN[path]
    const steps = path === '/' ? [] : path.slice(1).split('/')
    // A problem of the algorithm library lies in its section, which its address does not say.
    const trail = ['/', ...steps.map((_, i) => `/${steps.slice(0, i + 1).join('/')}`)].flatMap((at) => (at === path && within ? [within, at] : [at])).filter((at) => all.has(at)).map((at) => ({ path: at, name: nameOf(at) }))
    return { ...head, ...(item && itemHead(item, head)), path, name: path === '/' ? 'Siddharth Fulia' : nameOf(path), route, item, trail, picture: path === '/' ? null : pictureOf(item ?? route) }
  })
}

/* ── One file ───────────────────────────────────────────────────────── */

// Colours for the text: the app's own come with [data-theme], which only its script sets.
const HIDE = '<style>[data-theme] #plain{display:none}</style>'
const LOOK = `<noscript><style>#plain{max-width:46rem;margin:0 auto;padding:1.5rem 1.25rem 4rem;color:#ececf1;line-height:1.6}#plain h1{font-size:2rem;line-height:1.2;margin:1.5rem 0 .75rem}#plain h2{font-size:1.35rem;margin:2.25rem 0 .5rem}#plain h3{margin:1.25rem 0 .25rem;font-weight:600}#plain p,#plain ul{margin:.5rem 0}#plain ul{padding-left:1.25rem;list-style:disc}#plain a{color:#fbbf24;text-decoration:underline}#plain nav a{display:inline-block;padding:.65rem .9rem .65rem 0}#plain li>a:first-child{display:inline-block;padding:.6rem 0}#plain pre{overflow:auto;padding:1rem;border:1px solid #8886;border-radius:.5rem;font-size:.85rem}#plain table{display:block;overflow:auto}#plain td,#plain th{padding:.35rem 1rem .35rem 0;text-align:left}html,body{background:#0a0a0e;overflow:auto;height:auto}@media(prefers-color-scheme:light){html,body{background:#f7f5f2}#plain{color:#141218}#plain a{color:#8a5a06}}</style></noscript>`
const HEAD = /<title>[\s\S]*<meta name="twitter:card"[^>]*>/
const ROOT = '<div id="root"></div>'
const MAIN = [['/', 'Home'], ['/about', 'About'], ['/projects', 'Projects'], ['/tools', 'Tools'], ['/ai', 'AI'], ['/codex', 'Games'], ['/chess', 'Chess'], ['/lab', 'Lab'], ['/algorithms', 'Algorithms'], ['/ml', 'Machine learning'], ['/science', 'Space'], ['/explore', 'Playground'], ['/contact', 'Contact']]
const nav = (label, links) => `<nav aria-label="${label}">${links.map(([path, name]) => link(path, name)).join(' ')}</nav>`

const fill = (html, head, text) => {
  if (!HEAD.test(html) || !html.includes(ROOT)) throw new Error('page-heads.mjs: index.html has lost its title block or its empty #root')
  return html.replace(HEAD, () => [head, HIDE, LOOK].join('\n    ')).replace(ROOT, () => `<div id="root"><div id="plain">${text}</div></div>`)
}

const meta = (key, name, content) => `<meta ${key}="${name}" content="${esc(content)}" />`

export async function pageHtml(shell, page, api) {
  const { path, name, title, about, trail, picture } = page
  const url = SITE + path
  const { file, width, height } = picture ?? { file: '/preview.jpg', width: 1200, height: 630 }
  const text = await textOf(page)
  const head = [
    ...wayTo(TALKS.has(path) && api),
    `<title>${esc(title)}</title>`, meta('name', 'description', about), `<link rel="canonical" href="${esc(url)}" />`,
    meta('property', 'og:type', 'website'), meta('property', 'og:site_name', 'Siddharth Fulia'), meta('property', 'og:title', title), meta('property', 'og:description', about), meta('property', 'og:url', url),
    meta('property', 'og:image', SITE + file), meta('property', 'og:image:width', width), meta('property', 'og:image:height', height),
    meta('name', 'twitter:card', 'summary_large_image'), meta('name', 'twitter:title', title), meta('name', 'twitter:description', about), meta('name', 'twitter:image', SITE + file),
    `<script type="application/ld+json" id="facts">${JSON.stringify({ '@context': 'https://schema.org', '@graph': factsOf(page, text) }).replace(/</g, '\\u003c')}</script>`,
  ].join('\n    ')
  const above = trail.length > 1 ? nav('Where you are', trail.slice(0, -1).map((t) => [t.path, t.name])) : ''
  return fill(shell, head, `${above}<h1>${esc(name)}</h1>${p(about)}${text}${nav('Main pages', MAIN.filter(([to]) => to !== path))}`)
}

const appHtml = (shell, title, heading, words, api) => fill(shell, [
  ...wayTo(api),
  `<title>${esc(title)}</title>`, meta('name', 'description', HOME_HEAD.about), meta('name', 'robots', 'noindex'),
  meta('property', 'og:site_name', 'Siddharth Fulia'), meta('property', 'og:title', HOME_HEAD.title), meta('property', 'og:description', HOME_HEAD.about),
  meta('property', 'og:image', `${SITE}/preview.jpg`), meta('property', 'og:image:width', 1200), meta('property', 'og:image:height', 630), meta('name', 'twitter:card', 'summary_large_image'),
].join('\n    '), `<h1>${heading}</h1>${p(words)}${list(MAIN.map(([path, name]) => link(path, name)))}`)

/** Called when the build is written: one HTML file for each page, next to the built index.html. `api`: where the server is. → address → HTML */
export async function writePages(dir, api) {
  const shell = readFileSync(join(dir, 'index.html'), 'utf8')
  writeFileSync(join(dir, 'app.html'), appHtml(shell, HOME_HEAD.title, 'This page needs JavaScript', 'It shows one result, one match or something behind a password. These pages can be read without it:', api))
  writeFileSync(join(dir, '404.html'), appHtml(shell, 'Page not found · Siddharth Fulia', 'There is nothing at this address', 'It may have moved. These pages are there:'))
  const pages = await publicPages(), written = new Map()
  for (const [at, page] of [...pages.map((x) => [x.path, x]), ...Object.entries(SECOND).map(([at, to]) => [at, pages.find((x) => x.path === to)])]) {
    const folder = join(dir, at)
    if (at !== '/' && existsSync(new URL(`../public${at}/index.html`, import.meta.url))) throw new Error(`public${at}/index.html is in the way of the page ${at}`)
    mkdirSync(folder, { recursive: true })
    const html = await pageHtml(shell, page, api)
    writeFileSync(join(folder, 'index.html'), html)
    if (at === page.path) written.set(at, html)
  }
  return written
}
