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
// page-text.mjs, titles and descriptions are in src/data/heads.js.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { withWords } from '../src/data/collections.js'
import { HOME_HEAD, ROLE, SITE, headFor, itemHead } from '../src/data/heads.js'
import { routeAt } from '../src/data/routes.js'
import { TOOL_CATEGORIES } from '../src/tools/categories.js'
import { toolAt } from '../src/tools/registry.js'
import { PLAYABLE_GAMES } from '../src/components/arcade/gameRegistry.js'
import { esc, link, list, p, textOf } from './page-text.mjs'
import { pictureOf, sitemapPaths } from './site-map.mjs'

/** Second addresses that stay: the hand page opens with the pen at /draw. They name the first as the right one. */
export const SECOND = { '/draw': '/hand' }

/** Every public page: { path, name, title, about, route, item, trail, picture }. */
export async function publicPages() {
  const items = new Map((await withWords()).map((i) => [i.path, i]))
  const nameOf = (path) => (path === '/' ? 'Home' : items.get(path)?.title ?? routeAt(path)?.title)
  const all = new Set(sitemapPaths())
  return [...all].map((path) => {
    const head = headFor(path)
    const route = routeAt(path)
    const item = route ? undefined : items.get(path)
    const steps = path === '/' ? [] : path.slice(1).split('/')
    // A problem of the algorithm library lies in its section, which its address does not say.
    const trail = ['/', ...steps.map((_, i) => `/${steps.slice(0, i + 1).join('/')}`)].flatMap((at) => (at === item?.path && item.within ? [item.within, at] : [at])).filter((at) => all.has(at)).map((at) => ({ path: at, name: nameOf(at) }))
    return { ...head, ...(item && itemHead(item, head)), path, name: path === '/' ? 'Siddharth Fulia' : nameOf(path), route, item, trail, picture: path === '/' ? null : pictureOf(item ?? route) }
  })
}

/* ── Structured data: only what the page shows ──────────────────────── */

const ME = `${SITE}/#siddharth`
/** The profiles the About page links to. */
export const PROFILES = ['https://www.linkedin.com/in/siddharth-fulia/', 'https://github.com/Sid-passion', 'https://www.codechef.com/users/fulia', 'https://codeforces.com/profile/Fulia6464']
const AUTHOR = { '@type': 'Person', '@id': ME, name: 'Siddharth Fulia', url: `${SITE}/about` }
const APP_KIND = { image: 'MultimediaApplication', media: 'MultimediaApplication', design: 'DesignApplication', code: 'DeveloperApplication', social: 'SocialNetworkingApplication', business: 'BusinessApplication', privacy: 'SecurityApplication' }
const IN_BROWSER = { operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, author: AUTHOR }

function factsOf(page) {
  const { path, name, about, item, trail, picture } = page
  const it = { name, url: SITE + path, description: about, ...(picture && { image: SITE + picture.file }) }
  if (path === '/') {
    return [
      { '@type': 'WebSite', '@id': `${SITE}/#site`, name: 'Siddharth Fulia', url: `${SITE}/`, description: about, inLanguage: 'en', author: { '@id': ME } },
      { '@type': 'Person', '@id': ME, name: 'Siddharth Fulia', url: `${SITE}/about`, jobTitle: ROLE, worksFor: { '@type': 'Organization', name: 'Passionfruit' }, sameAs: PROFILES },
    ]
  }
  const facts = []
  if ((page.route?.drawer && !item) || item?.kind === 'Problems') facts.push({ '@type': 'CollectionPage', ...it, inLanguage: 'en', isPartOf: { '@id': `${SITE}/#site` }, author: AUTHOR })
  if (item?.kind === 'Tool') facts.push({ '@type': 'WebApplication', ...it, applicationCategory: APP_KIND[toolAt(item.icon).cat] ?? 'UtilitiesApplication', ...IN_BROWSER })
  if (item?.kind === 'Game') facts.push({ '@type': ['VideoGame', 'WebApplication'], ...it, applicationCategory: 'GameApplication', genre: PLAYABLE_GAMES.find((g) => path === `/codex/${g.slug}`).category, gamePlatform: 'Web browser', ...IN_BROWSER })
  if (['Algorithm', 'Problem'].includes(item?.kind)) facts.push({ '@type': 'LearningResource', ...it, isAccessibleForFree: true, inLanguage: 'en', author: AUTHOR })
  if (trail.length > 2) facts.push({ '@type': 'BreadcrumbList', itemListElement: trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: SITE + t.path })) })
  return facts
}

/* ── One file ───────────────────────────────────────────────────────── */

// Colours for the text: the app's own come with [data-theme], which only its script sets.
const HIDE = '<style>[data-theme] #plain{display:none}</style>'
const LOOK = `<noscript><style>#plain{max-width:46rem;margin:0 auto;padding:1.5rem 1.25rem 4rem;color:#ececf1;line-height:1.6}#plain h1{font-size:2rem;line-height:1.2;margin:1.5rem 0 .75rem}#plain h2{font-size:1.35rem;margin:2.25rem 0 .5rem}#plain h3{margin:1.25rem 0 .25rem;font-weight:600}#plain p,#plain ul{margin:.5rem 0}#plain ul{padding-left:1.25rem;list-style:disc}#plain a{color:#fbbf24;text-decoration:underline}#plain nav a{display:inline-block;padding:.65rem .9rem .65rem 0}#plain li>a:first-child{display:inline-block;padding:.6rem 0}#plain pre{overflow:auto;padding:1rem;border:1px solid #8886;border-radius:.5rem;font-size:.85rem}#plain table{display:block;overflow:auto}#plain td,#plain th{padding:.35rem 1rem .35rem 0;text-align:left}html,body{background:#0a0a0e;overflow:auto;height:auto}@media(prefers-color-scheme:light){html,body{background:#f7f5f2}#plain{color:#141218}#plain a{color:#8a5a06}}</style></noscript>`
const HEAD = /<title>[\s\S]*<meta name="twitter:card"[^>]*>/
const ROOT = '<div id="root"></div>'
const MAIN = [['/', 'Home'], ['/about', 'About'], ['/projects', 'Projects'], ['/tools', 'Tools'], ['/ai', 'AI'], ['/codex', 'Games'], ['/chess', 'Chess'], ['/lab', 'Lab'], ['/algorithms', 'Algorithms'], ['/science', 'Space'], ['/explore', 'Playground'], ['/contact', 'Contact']]
const nav = (label, links) => `<nav aria-label="${label}">${links.map(([path, name]) => link(path, name)).join(' ')}</nav>`

const fill = (html, head, text) => {
  if (!HEAD.test(html) || !html.includes(ROOT)) throw new Error('page-heads.mjs: index.html has lost its title block or its empty #root')
  return html.replace(HEAD, () => [head, HIDE, LOOK].join('\n    ')).replace(ROOT, () => `<div id="root"><div id="plain">${text}</div></div>`)
}

const meta = (key, name, content) => `<meta ${key}="${name}" content="${esc(content)}" />`

export async function pageHtml(shell, page) {
  const { path, name, title, about, trail, picture } = page
  const url = SITE + path
  const { file, width, height } = picture ?? { file: '/preview.jpg', width: 1200, height: 630 }
  const facts = factsOf(page)
  const head = [
    `<title>${esc(title)}</title>`, meta('name', 'description', about), `<link rel="canonical" href="${esc(url)}" />`,
    meta('property', 'og:type', 'website'), meta('property', 'og:site_name', 'Siddharth Fulia'), meta('property', 'og:title', title), meta('property', 'og:description', about), meta('property', 'og:url', url),
    meta('property', 'og:image', SITE + file), meta('property', 'og:image:width', width), meta('property', 'og:image:height', height),
    meta('name', 'twitter:card', 'summary_large_image'), meta('name', 'twitter:title', title), meta('name', 'twitter:description', about), meta('name', 'twitter:image', SITE + file),
    facts.length ? `<script type="application/ld+json" id="facts">${JSON.stringify({ '@context': 'https://schema.org', '@graph': facts }).replace(/</g, '\\u003c')}</script>` : '',
  ].join('\n    ')
  const above = trail.length > 1 ? nav('Where you are', trail.slice(0, -1).map((t) => [t.path, t.name])) : ''
  return fill(shell, head, `${above}<h1>${esc(name)}</h1>${p(about)}${await textOf(page)}${nav('Main pages', MAIN.filter(([to]) => to !== path))}`)
}

const appHtml = (shell, title, heading, words) => fill(shell, [
  `<title>${esc(title)}</title>`, meta('name', 'description', HOME_HEAD.about), meta('name', 'robots', 'noindex'),
  meta('property', 'og:site_name', 'Siddharth Fulia'), meta('property', 'og:title', HOME_HEAD.title), meta('property', 'og:description', HOME_HEAD.about),
  meta('property', 'og:image', `${SITE}/preview.jpg`), meta('property', 'og:image:width', 1200), meta('property', 'og:image:height', 630), meta('name', 'twitter:card', 'summary_large_image'),
].join('\n    '), `<h1>${heading}</h1>${p(words)}${list(MAIN.map(([path, name]) => link(path, name)))}`)

/** Called when the build is written: one HTML file for each page, next to the built index.html. → address → HTML */
export async function writePages(dir) {
  const shell = readFileSync(join(dir, 'index.html'), 'utf8')
  writeFileSync(join(dir, 'app.html'), appHtml(shell, HOME_HEAD.title, 'This page needs JavaScript', 'It shows one result, one match or something behind a password. These pages can be read without it:'))
  writeFileSync(join(dir, '404.html'), appHtml(shell, 'Page not found · Siddharth Fulia', 'There is nothing at this address', 'It may have moved. These pages are there:'))
  const pages = await publicPages(), written = new Map()
  for (const [at, page] of [...pages.map((x) => [x.path, x]), ...Object.entries(SECOND).map(([at, to]) => [at, pages.find((x) => x.path === to)])]) {
    const folder = join(dir, at)
    if (at !== '/' && existsSync(new URL(`../public${at}/index.html`, import.meta.url))) throw new Error(`public${at}/index.html is in the way of the page ${at}`)
    mkdirSync(folder, { recursive: true })
    const html = await pageHtml(shell, page)
    writeFileSync(join(folder, 'index.html'), html)
    if (at === page.path) written.set(at, html)
  }
  return written
}
