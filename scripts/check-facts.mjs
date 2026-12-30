// The structured data of all pages (page-facts.mjs), read from the finished HTML.
// check-heads.mjs calls it, so it is a part of `npm run check:site`.
//
//   it can be read      one block of JSON on each page, and small; the app finds it to take it away
//   it is complete      each type has what it needs, and only what belongs to it on schema.org;
//                       what is free says so and costs 0
//   it is true          name, description, address and breadcrumbs are those of the page; level,
//                       other names, languages and what one learns are in its text
//   it leads somewhere  addresses of this site are public pages or files of it, others are linked
//   it claims nothing   no ratings, reviews, dates, awards or numbers of users
//   one owner           with the same @id, name and address on all pages
//
//   node scripts/check-facts.mjs                      prints the sizes and which types there are
//   MSYS_NO_PATHCONV=1 node scripts/check-facts.mjs /chess     prints what is said about a page
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { LEVELS } from '../src/algorithms/sections.js'
import { ROLE, SITE } from '../src/data/heads.js'
import { APPS, LESSONS, LISTS, LOCKED, NEEDS } from './page-facts.mjs'

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
const LARGEST = 2000

// Type → what it has to have, and what it may have besides. All of it was compared with
// the vocabulary of schema.org: a new property needs a look at "Used on these types" there.
const PAGE = ['name url description inLanguage author', 'image isPartOf']
const APP = ['name url description applicationCategory operatingSystem browserRequirements author', 'image isAccessibleForFree offers']
const TYPES = {
  WebSite: ['@id name url description inLanguage author'],
  Person: ['@id name url', 'jobTitle worksFor sameAs'],
  Organization: ['name url'],
  WebPage: PAGE, ContactPage: PAGE, CollectionPage: PAGE,
  ProfilePage: ['name url description inLanguage mainEntity', 'image'],
  WebApplication: APP, VideoGame: [`${APP[0]} gamePlatform`, `${APP[1]} genre`],
  Offer: ['price priceCurrency'],
  LearningResource: [`${PAGE[0]} isAccessibleForFree`, `${PAGE[1]} alternateName learningResourceType educationalLevel teaches hasPart`],
  SoftwareSourceCode: ['name programmingLanguage'],
  BreadcrumbList: ['itemListElement'], ListItem: ['position name item'],
}
const LESSON = { Lesson: ['teaches', 'hasPart', 'isPartOf'], 'Practice problem': ['teaches', 'hasPart', 'isPartOf', 'educationalLevel'] }
// developers.google.com/search/docs/appearance/structured-data/software-app
const CATEGORIES = 'Game SocialNetworking Travel Shopping Sports Lifestyle Business Design Developer Driver Educational Health Finance Security Browser Communication DesktopEnhancement Entertainment Multimedia Home Utilities Reference'.split(' ').map((c) => `${c}Application`)
const CLAIMS = /^(\w*Rating|rating\w*|reviews?|date\w*|awards?|\w*[iI]nteraction\w*|\w+Count|potentialAction)$/

/** What a page has to be, by its address. null where it is free to say. */
function typeAt(path) {
  const under = (place) => path.startsWith(`/${place}/`)
  if (path === '/') return 'WebSite'
  if (path === '/about') return 'ProfilePage'
  if (under('codex') || APPS[path] === 'Game') return 'VideoGame'
  if (LISTS.includes(path) || under('algorithms/problems')) return 'CollectionPage'
  if (LESSONS.includes(path) || under('algorithms')) return 'LearningResource'
  return path in APPS || under('tools') || under('ai') ? 'WebApplication' : null
}
const said = (html) => html.replace(/<[^>]*>/g, ' ').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
const BLOCK = /<script type="application\/ld\+json"([^>]*)>([\s\S]*?)<\/script>/g
const typesOf = (x) => [x['@type'] ?? []].flat()
const list = (x) => [x ?? []].flat()
const words = (s) => (s ? s.split(' ') : [])
/** Every thing in the data, those inside others as well. */
const things = (x) => (Array.isArray(x) ? x.flatMap(things) : x && typeof x === 'object' ? [x, ...Object.values(x).flatMap(things)] : [])

/** What is wrong, in sentences. `html`: address → HTML of every public page. */
export function factTroubles(html) {
  const wrong = [], footer = read('src/components/redesign/sections/MegaFooter.jsx')
  const about = `${footer}${read('src/pages/About.jsx')}${read('src/constants/index.js').split('export const competitiveProgramming')[1]}${read('src/components/GitHubHeatmap.jsx')}`
  const linked = (url, path) => (path === '/about' ? about : footer).includes(url) || (path === '/about' && url === `https://github.com/${about.match(/<GitHubHeatmap username="([^"]*)"/)?.[1]}`)
  const ours = (url) => { const at = url.slice(SITE.length); return html.has(at) || (/\.\w+$/.test(at) && existsSync(new URL(`../public${at}`, import.meta.url))) }
  if (!read('src/components/PageHead.jsx').includes('document.getElementById("facts")?.remove()')) wrong.push('PageHead.jsx does not take the structured data away when somebody goes to another page: it would be about the first one still')
  for (const path of [APPS, NEEDS].flatMap(Object.keys).concat(LISTS, LESSONS, LOCKED)) if (!html.has(path)) wrong.push(`page-facts.mjs names ${path}, which is no public page`)

  for (const [path, page] of html) {
    const need = (ok, what) => { if (!ok) wrong.push(`${path}, structured data: ${what}`) }
    const blocks = [...page.matchAll(BLOCK)]
    need(blocks.length === 1 && blocks[0][1].includes('id="facts"'), `${blocks.length} blocks, one with id="facts" is needed`)
    if (!blocks.length) continue
    let data
    try { data = JSON.parse(blocks[0][2]) } catch { need(false, 'it is not JSON'); continue }
    const size = Buffer.byteLength(blocks[0][2]), graph = list(data['@graph']), [it] = graph, all = things(graph)
    need(size <= LARGEST, `${size} bytes, ${LARGEST} are the most`)
    need(data['@context'] === 'https://schema.org' && graph.length === 2, 'it needs schema.org as its context, and two things: what the page is, and where it lies')
    if (!it) continue

    for (const x of all) {
      const types = typesOf(x), name = types.join(' and ')
      if (!types.length) { need(Object.keys(x).join() === '@id' && graph.some((g) => g['@id'] === x['@id']), `a thing without a type, or a reference to one that is not on this page: ${JSON.stringify(x).slice(0, 80)}`); continue }
      const known = types.filter((t) => TYPES[t])
      need(known.length === types.length, `${name} is a type that check-facts.mjs does not know`)
      const must = x === it.isPartOf ? ['name', 'url'] : known.flatMap((t) => words(TYPES[t][0])), may = known.flatMap((t) => words(TYPES[t][1]))
      for (const key of must) need(x[key] !== undefined && x[key] !== '' && list(x[key]).length, `${name} has no ${key}`)
      for (const [key, value] of Object.entries(x)) {
        if (key === '@type') continue
        need(!CLAIMS.test(key), `${name} has ${key}: nothing on the page says that`)
        need(CLAIMS.test(key) || must.includes(key) || may.includes(key), `${key} does not belong to ${name}`)
        for (const v of list(value)) if (typeof v === 'string' && /^http/.test(v) && key !== '@id') need(v.startsWith(`${SITE}/`) ? ours(v) : linked(v, path), `${key} leads to ${v}, which is ${v.startsWith(SITE) ? 'no public page and no file of the site' : 'no link of this page'}`)
      }
      if (types.includes('Person')) need(x['@id'] === `${SITE}/#siddharth` && x.name === 'Siddharth Fulia' && x.url === `${SITE}/about`, `another owner: ${x['@id']} ${x.name} ${x.url}`)
      if (types.includes('Offer')) need(x.price === 0 && /^[A-Z]{3}$/.test(x.priceCurrency), `a price of ${x.price} ${x.priceCurrency}: everything here is free`)
      if (types.includes('Person') && x.jobTitle) need(['/', '/about'].includes(path) && x.jobTitle === ROLE && page.split('</title>')[0].includes(ROLE), `the owner is a ${x.jobTitle} here, and that is not what the page says`)
    }

    const text = page.split('<div id="plain">')[1].split(/<script|<\/body>/)[0], heading = said(text.match(/<h1>([\s\S]*?)<\/h1>/)?.[1] ?? '')
    const right = typeAt(path), types = typesOf(it), has = (s) => said(text).toLowerCase().includes(String(s).toLowerCase())
    need(!right || types.includes(right), `${types.join(' and ')}, it should be ${right}`)
    need(it.url === SITE + path, `it is about ${it.url}`)
    need(it.name === heading, `the name is "${it.name}", the heading "${heading}"`)
    need(it.description === said(page.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? ''), 'its description is not the one of the page')
    if (types.includes('WebApplication')) {
      need(CATEGORIES.includes(it.applicationCategory), `${it.applicationCategory} is no category that Google knows`)
      need(!types.includes('VideoGame') === (it.applicationCategory !== 'GameApplication'), 'a game that is no VideoGame, or the other way round')
      need(LOCKED.includes(path) ? !it.offers && !it.isAccessibleForFree : it.offers && it.isAccessibleForFree === true, LOCKED.includes(path) ? 'a part of this page is locked, so it can\'t say that it is free' : 'it has to say that it is free, with a price of 0')
    }
    if (types.includes('LearningResource')) {
      need(LESSONS.includes(path) || it.learningResourceType in LESSON, `${it.learningResourceType} is neither a lesson nor a problem`)
      for (const key of LESSON[it.learningResourceType] ?? []) need(it[key], `${it.learningResourceType} without ${key}`)
      need(!it.educationalLevel || (LEVELS.some((l) => l.name === it.educationalLevel) && has(`Level: ${it.educationalLevel}.`)), `the level is ${it.educationalLevel}, the page says something else`)
      for (const language of list(it.hasPart?.programmingLanguage)) need(text.includes(`<h3>${language}</h3><pre>`), `the page has no code in ${language}`)
    }
    for (const word of [it.alternateName, it.teaches, it.genre].flatMap(list)) need(has(word), `"${word}" is not in the text of the page`)
    need(!it.isPartOf || page.includes(`<a href="${it.isPartOf.url.slice(SITE.length)}">`), `it is a part of ${it.isPartOf?.url}, but does not link to it`)

    if (path === '/') { need(typesOf(graph[1] ?? {}).includes('Person'), 'the home page has to say whose site it is'); continue }
    need(!all.some((x) => typesOf(x).includes('WebSite')), 'only the home page is the WebSite')
    // Google wants at least two steps. They are the links above the heading, and then the page itself.
    const row = text.match(/<nav aria-label="Where you are">([\s\S]*?)<\/nav>/)?.[1] ?? ''
    const steps = [...[...row.matchAll(/<a href="([^"]*)">([^<]*)<\/a>/g)].map(([, to, name]) => [SITE + said(to), said(name)]), [SITE + path, heading]]
    const crumbs = list(graph[1]?.itemListElement)
    need(steps.length > 1 && JSON.stringify(crumbs.map((c) => [c.item, c.name])) === JSON.stringify(steps), `the breadcrumbs are ${crumbs.map((c) => c.name).join(' > ')}, the page says ${steps.map((s) => s[1]).join(' > ')}`)
    need(crumbs.every((c, i) => c.position === i + 1), 'the breadcrumbs are not counted from 1')
  }
  return wrong
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { pageHtml, publicPages } = await import('./page-heads.mjs')
  const shell = read('index.html'), html = new Map(), one = process.argv[2]
  for (const page of await publicPages()) if (!one || page.path === one) html.set(page.path, await pageHtml(shell, page))
  const facts = [...html].map(([path, page]) => [path, [...page.matchAll(BLOCK)][0][2]])
  if (one) console.log(JSON.stringify(JSON.parse(facts[0]?.[1] ?? null), null, 2))
  else {
    const sizes = facts.map(([path, json]) => [Buffer.byteLength(json), path]).sort((a, b) => a[0] - b[0]), kinds = {}
    for (const [path, json] of facts) (kinds[typesOf(JSON.parse(json)['@graph'][0]).join(' and ')] ??= []).push(path)
    console.log(`${sizes.length} pages, ${sizes[sizes.length >> 1][0]} bytes in the middle, the most ${sizes.at(-1).join(' ')}`)
    for (const [kind, paths] of Object.entries(kinds)) console.log(`  ${String(paths.length).padStart(4)}  ${kind}: ${paths.slice(0, 4).join(', ')}`)
    const wrong = factTroubles(html)
    if (wrong.length) { console.error(`\n${wrong.slice(0, 80).join('\n')}\n\n${wrong.length} wrong.`); process.exitCode = 1 }
  }
}
