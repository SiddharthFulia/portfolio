// Is every page of the site in the Workbench?
//
//   node scripts/check-workbench.mjs
//
// Reads the <Route>s in src/App.jsx and compares them with what the menu lists
// (src/data). Fails when a page is in neither the menu nor LEFT_OUT below, when
// the menu links to an address that has no route, when a picture is missing, or
// when a number in a description no longer matches the list it counts.
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { COLLECTIONS, COLLECTION_ITEMS, countOf } from '../src/data/collections.js'
import { ROUTES, VAULT_PAGES, mediaSlug, routeAt, search, toolRoutes } from '../src/data/routes.js'
import { DRAWERS, FOCUS, PICKS, SHELVES } from '../src/data/workbench.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = (file) => readFileSync(root + file, 'utf8')

/** Left out on purpose. The key is the route as App.jsx spells it. */
const LEFT_OUT = {
  '/': 'home page: the logo in the header',
  '/learn': 'old address, goes to /algorithms',
  '/creative': 'old address, goes to /lab',
  '/arcade': 'old address, goes to /codex',
  '/arcade/:slug': 'old address, goes to the same game in /codex',
  '/ai/video/cinema': 'old address, goes to Cinema on /ai/video',
  '/ai/:legacyId': 'old chat links',
  '/game': 'second address of /runner',
  '/engineering': 'second address of /physics',
  '/routes': 'second address of /pathfinding',
  '/tools': 'second address of /osint',
  '/youtube': 'second address of /yt-dl',
  '/hands': 'second address of /hand',
  '/draw': 'second address of /hand',
  '/chess/m/:matchId': 'one online match: needs its link',
  '/ai/video/:id': 'one finished video',
  '/ai/video/cinema/:id': 'one film',
  '/ai/video/cinema/render/:renderId': 'one render',
  '/ai/video/realism/job/:jobId': 'one Realism job',
  '/ai/video/lipsync/:id': 'one lip sync',
  '/ai/image/:id': 'one picture',
  '/ai/audio/:id': 'one recording',
  '/ai/vision/sentinel/r/:id': 'one recording',
  '/qr/s/:id': 'one shared code',
  '/simple-game/:id': 'one saved game',
  '/ai/*': 'page not found',
  '*': 'page not found',
}

// ── Routes in App.jsx ────────────────────────────────────────────────
const routes = []
const parents = []
const join = (path) => [...parents, path].filter(Boolean).reduce((all, p) => (p.startsWith('/') ? p : `${all}/${p}`), '')
// One <Route> per line, as App.jsx is written. Those without a quoted path are the old AI prefixes.
for (const line of read('src/App.jsx').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').split('\n').map((l) => l.trim())) {
  if (line.startsWith('</Route>')) { parents.pop(); continue }
  if (!/^<Route\s/.test(line)) continue
  const path = line.match(/^<Route[^{]*?\bpath='([^']*)'/)?.[1]
  if (!line.endsWith('/>')) parents.push(path ?? '')
  else if (path === '*' && !parents.length) routes.push('*')
  else if (path != null || /^<Route index\b/.test(line)) routes.push(join(path ?? '').replace(/(?<=.)\/$/, ''))
}

// ── What the menu lists ──────────────────────────────────────────────
const HEADER = ['/about', '/projects', '/ai', '/contact']
const places = [
  ['header and phone list', HEADER.map(routeAt)],
  ['shelves', SHELVES.flatMap((s) => s.items)],
  ['drawers', DRAWERS.map((d) => d.page)],
  ...DRAWERS.map((d) => [`${d.page.title} drawer`, COLLECTIONS[d.id].flatMap((g) => g.items)]),
  ['vault', VAULT_PAGES],
  ['search only', ROUTES.filter((r) => r.unlisted && !r.shelf)],
]
const listed = new Map()
for (const [place, items] of places) for (const r of items) listed.set(r.path, [...(listed.get(r.path) ?? []), place])

const problems = []
const fail = (text) => problems.push(text)
const matcher = (route) => new RegExp(`^${route.replace(/\/:\w+\?/g, '(/[^/]+)?').replace(/:\w+/g, '[^/]+')}$`)
const address = (path) => path.split('?')[0]
const reached = (route) => [...listed.keys()].some((path) => matcher(route).test(address(path)))

const missing = routes.filter((r) => !LEFT_OUT[r] && !(r.includes('*') ? false : reached(r)))
missing.forEach((r) => fail(`${r} is a page, but the Workbench does not list it`))
const plain = routes.filter((r) => !r.includes('*') && !LEFT_OUT[r])
for (const path of listed.keys()) if (!plain.some((r) => matcher(r).test(address(path)))) fail(`the Workbench links to ${path}, which has no route`)
for (const r of Object.keys(LEFT_OUT)) if (!routes.includes(r)) fail(`LEFT_OUT names ${r}, which is no longer a route`)
for (const [path, where] of listed) if (where.length > 1) fail(`${path} is listed twice: ${where.join(', ')}`)

// ── The search finds each thing by its own name ──────────────────────
const everything = [...ROUTES, ...VAULT_PAGES, ...COLLECTION_ITEMS]
for (const r of everything) if (search(r.title, everything)[0]?.title !== r.title) fail(`searching “${r.title}” does not find it first`)

// ── Names, words and pictures ────────────────────────────────────────
const media = JSON.parse(read('public/media/manifest.json'))
const card = (id) => existsSync(`${root}public/cards/${id}-400.webp`) && existsSync(`${root}public/cards/${id}-800.webp`)
const picture = (r, slug = r.media) => r.glyph || (r.card ? card(r.card) : media[slug]?.poster?.dark && existsSync(`${root}public${media[slug].poster.dark}`))
for (const r of everything) {
  if (!r.title || !r.blurb) fail(`${r.path} has no name or description`)
  if (!r.kind && !r.what) fail(`${r.path} has no plain words (what)`)
  if (!r.vault && !picture(r, mediaSlug(r))) fail(`${r.path} has no picture`)
}
for (const d of DRAWERS) for (const p of d.fan) if (!picture(p)) fail(`${d.id}: picture ${p.card ?? p.media} is missing`)
for (const slug of Object.keys(FOCUS)) if (!media[slug]) fail(`FOCUS names ${slug}, which has no poster`)
if (PICKS.some((r) => !r)) fail('PICKS names a page that does not exist')
const number = { codex: 55, science: 11, explore: 9, lab: 31, algorithms: 30 }
for (const [id, written] of Object.entries(number)) if (countOf(id) !== written) fail(`texts say ${written} for ${id}, the list has ${countOf(id)}`)
const names = toolRoutes.map((r) => r.title)
names.filter((n, i) => names.indexOf(n) !== i).forEach((n) => fail(`two tools are called ${n}`))

// ── Report ───────────────────────────────────────────────────────────
console.log(`${routes.length} routes in App.jsx: ${routes.length - Object.keys(LEFT_OUT).length} in the Workbench, ${Object.keys(LEFT_OUT).length} left out on purpose`)
for (const [place, items] of places) console.log(`  ${String(items.length).padStart(3)}  ${place}`)
console.log(`  ${listed.size} different addresses in the menu`)
if (process.argv.includes('--left-out')) for (const [r, why] of Object.entries(LEFT_OUT)) console.log(`  ${r.padEnd(36)} ${why}`)
if (problems.length) { console.error(`\n${problems.length} problem(s):\n  ${problems.join('\n  ')}`); process.exit(1) }
console.log('Nothing is missing.')
