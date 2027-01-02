// Does the site list everything it has?
//
//   npm run check:site                 (or: node scripts/check-workbench.mjs)
//   npm run check:site -- --left-out   also prints what is left out, and why
//
// Compares the <Route>s in src/App.jsx with every place that lists or counts
// things: the Workbench menu, the search, the footer, the index on the home page,
// the AI page, page titles, the sitemap, the prefetch table and the photo spiral.
// Fails when something exists and is not listed, when something is listed and does
// not exist, when an entry has no picture or the picture of another one, and when a
// number in a text is no longer right. Reads the lists for AI assistants (llms.mjs)
// and robots.txt the same way. Needs no browser and no server.
// scripts/smoke-effects.mjs runs it too.
//
// When it fails after you added a page: one line in src/data/routes.js (or
// aiStudios.js for an AI tool) puts it in the menu, search, footer and sitemap.
// Its picture comes from scripts/capture-media.mjs (demos and modules:
// scripts/capture-cards.mjs).
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { AI_STUDIOS, AI_TOOLS, LEGACY_AI_PATHS, listedTools } from '../src/data/aiStudios.js'
import { KINDS } from '../src/data/audioStudio.js'
import { CHESS_MODES, CHESS_PARTS } from '../src/data/chessModes.js'
import { COLLECTIONS, COLLECTION_ITEMS, EXTRAS, countOf, withWords } from '../src/data/collections.js'
import { COUNTS } from '../src/data/counts.js'
import { TOGETHER } from '../src/data/together.js'
import { HOME_HEAD, headFor } from '../src/data/heads.js'
import { LAB_DEMOS } from '../src/data/labDemos.js'
import { EXPLORE_MODULES, SCIENCE_MODULES } from '../src/data/modules.js'
import { OSINT_CATEGORIES, OSINT_TOOLS } from '../src/data/osintTools.js'
import { ALIASES, ROUTES, VAULT_PAGES, byCategory, mediaSlug, routeAt, search, toolRoutes } from '../src/data/routes.js'
import { THINGS } from '../src/data/things.js'
import { DRAWERS, FOCUS, PICKS, SHELVES } from '../src/data/workbench.js'
import { TOOL_DEFAULTS } from '../src/components/osint/defaults.js'
import { MODELS } from '../src/ml/list.js'
import { OWN_TOOLS } from '../src/tools/registry.js'
import { TOOL_CATEGORIES } from '../src/tools/categories.js'
import { outOfOrder } from '../src/tools/shelves.js'
import { LOWEST } from '../src/lib/chessBeginner.js'
import { PREFETCHED, importerFor } from '../src/lib/routePrefetch.js'
import { collect, thingsIn } from './photo-spiral-list.mjs'
import { allProblems } from './algorithms/files.mjs'
import { SECTIONS } from '../src/algorithms/sections.js'
import { AI_RUNS, ASKED, FILLED, NEEDS, OWN_ADDRESS, llmsFiles } from './llms.mjs'
import { settled } from './page-text.mjs'
import { SITE, sitemapPaths } from './site-map.mjs'
import { toolFields } from './tool-fields.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = (file) => readFileSync(root + file, 'utf8')

// ── Left out on purpose ──────────────────────────────────────────────

/** Pages that are in no list. The key is the route as App.jsx spells it. */
const LEFT_OUT = {
  ...Object.fromEntries(Object.entries(ALIASES).map(([from, to]) => [from, `second address of ${to}`])),
  '/': 'home page: the logo in the header',
  '/algorithms/problems': 'goes to /algorithms, where the sections are',
  '/algorithms/highest-point-of-a-hike': 'old address, goes to /algorithms/highest-level-of-a-lake',
  '/coffee': 'goes to the panel for Ko-fi on /contact',
  '/arcade/:slug': 'old address, goes to the same game in /codex',
  '/ai/video/cinema': 'old address, goes to Cinema on /ai/video',
  '/ai/:legacyId': 'old chat links',
  '/chess/m/:matchId': 'one online match: needs its link',
  '/play/:code': 'one room: needs its link',
  '/player': 'one person’s own card, progress and machine learning: the seal in the menu and beside every game leads there',
  '/ai/video/:id': 'one finished video',
  '/ai/video/edit/p/:id': 'one project of the video editor',
  '/ai/video/cinema/:id': 'one film',
  '/ai/video/cinema/render/:renderId': 'one render',
  '/ai/video/realism/job/:jobId': 'one Realism job',
  '/ai/video/lipsync/:id': 'one lip sync',
  '/ai/image/:id': 'one picture',
  '/ai/audio/:id': 'one recording',
  '/ai/vision/sentinel/r/:id': 'one recording',
  '/qr/s/:id': 'one shared code',
  '/simple-game/:id': 'one game of /simple-game, which has a single one',
  '/ai/*': 'page not found',
  '*': 'page not found',
}

/** Pages the footer does not name, although the menu does. */
const NOT_IN_FOOTER = {
  '/chess-classic': 'part of the Algorithms drawer',
  '/ml/studio': 'part of the Machine Learning drawer, and the first button of that page',
  '/play': 'part of the Codex drawer, and the first card of the Codex',
  '/simple-game': 'part of the Algorithms drawer',
  '/ai/video/realism/library': 'opened from Realism',
  '/ai/video/edit/library': 'part of Splice, which links to it',
  '/deepfake': 'behind the vault password: has its own strip on the home page',
  '/settings': 'behind the vault password: has its own strip on the home page',
}

/** Module ids that open something but are second names. */
const SECOND_NAMES = { explore: ['foodish'] }

/** A number and a noun that look like one of our counts and are something else. */
const OTHER_COUNTS = {
  'two games': 'chess: “No two games look the same”',
  'three feeds': 'the three feeds of Space Weather',
  'two feeds': 'the three feeds of Space Weather',
  'six live feeds': 'the strip at the top of /osint',
  '21 game': 'a problem known as “New 21 game”',
  'three in a game': 'Defender: “You have three in a game”, the warps',
  'one the game': 'Simon: “Without one the game is over”, a second try',
}

const problems = []
const fail = (text) => problems.push(text)
const same = (what, a, b) => {
  const [x, y] = [new Set(a), new Set(b)]
  for (const i of x) if (!y.has(i)) fail(`${what}: ${i} is listed, but does not exist`)
  for (const i of y) if (!x.has(i)) fail(`${what}: ${i} exists, but is not listed`)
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
const address = (path) => path.split(/[?#]/)[0]
const matcher = (route) => new RegExp(`^${route.replace(/\/:\w+\?/g, '(/[^/]+)?').replace(/:\w+/g, '[^/]+')}$`)
const plain = routes.filter((r) => !r.includes('*') && !LEFT_OUT[r])
// Every address that opens a page, also second and detail ones. /ai/:legacyId would swallow any typo.
const real = routes.filter((r) => !r.includes('*') && r !== '/ai/:legacyId')
const isPage = (path, among = plain) => among.some((r) => matcher(r).test(address(path)))

// ── The menu, and the index on the home page (the same shelves) ──────
const HEADER = ['/about', '/projects', '/ai', '/contact']
const places = [
  ['header and phone list', HEADER.map(routeAt)],
  ['shelves', SHELVES.flatMap((s) => s.items)],
  ['drawers', DRAWERS.map((d) => d.page)],
  ...DRAWERS.map((d) => [`${d.page.title} drawer`, COLLECTIONS[d.id].flatMap((g) => g.items)]),
  ['vault', VAULT_PAGES],
  ['search only', ROUTES.filter((r) => r.unlisted && !r.shelf)],
  ...Object.entries(EXTRAS).map(([path, items]) => [`search only, inside ${routeAt(path)?.title}`, items]),
]
const listed = new Map()
for (const [place, items] of places) for (const r of items) listed.set(r.path, [...(listed.get(r.path) ?? []), place])

for (const r of routes) if (!LEFT_OUT[r] && !r.includes('*') && ![...listed.keys()].some((p) => matcher(r).test(address(p)))) fail(`${r} is a page, but the Workbench does not list it`)
for (const path of listed.keys()) if (!isPage(path)) fail(`the Workbench links to ${path}, which has no route`)
for (const r of Object.keys(LEFT_OUT)) if (!routes.includes(r)) fail(`LEFT_OUT names ${r}, which is no longer a route`)
for (const [path, where] of listed) if (where.length > 1) fail(`${path} is listed twice: ${where.join(', ')}`)
same('tools on the shelves', [...SHELVES.flatMap((s) => s.items), ...DRAWERS.map((d) => d.page)].map((r) => r.path), toolRoutes.map((r) => r.path))

// ── What is inside a page, against the page itself ───────────────────
const keysOf = (file, name) => {
  const body = read(file).match(new RegExp(`const ${name} = \\{([\\s\\S]*?)\\n\\}`))?.[1] ?? ''
  return [...body.matchAll(/^ {2}'?([\w-]+)'?:/gm)].map((m) => m[1])
}
const ids = (list) => list.map((i) => i.id)
const without = (list, ...names) => list.filter((i) => !names.includes(i))
same('models of machine learning', MODELS.map((m) => m.slug), readdirSync(`${root}src/ml/models`).filter((f) => f[0] !== '_'))
same('lab demos', ids(LAB_DEMOS), keysOf('src/pages/Lab.jsx', 'COMPONENTS'))
same('science modules', ids(SCIENCE_MODULES), keysOf('src/pages/ScienceModule.jsx', 'COMPONENTS'))
same('games with other people', ids(TOGETHER), readdirSync(`${root}src/components/play/games`).filter((id) => existsSync(`${root}src/components/play/games/${id}/View.jsx`)))
same('explore modules', ids(EXPLORE_MODULES), without(keysOf('src/pages/ExploreModule.jsx', 'COMPONENTS'), ...SECOND_NAMES.explore))
same('lookup tools', ids(OSINT_TOOLS), Object.keys(TOOL_DEFAULTS))
same('chess modes', ids(CHESS_MODES), keysOf('src/components/chess/variants.jsx', 'ICONS').concat([...read('src/components/chess/variants.jsx').matchAll(/(\w+): [A-Z]\w+,/g)].map((m) => m[1])))
same('parts of the chess page', ids(CHESS_PARTS), without([...read('src/pages/Chess.jsx').match(/const TABS = \[[\s\S]*?\n\]/)[0].matchAll(/value: '(\w+)'/g)].map((m) => m[1]), 'play'))
for (const t of OSINT_TOOLS) if (!OSINT_CATEGORIES.some((c) => c.slug === t.cat)) fail(`lookup tool ${t.id} has the unknown category ${t.cat}`)
for (const d of DRAWERS) if (countOf(d.id) !== COUNTS[d.id]) fail(`${d.id}: ${COUNTS[d.id]} exist, the drawer shows ${countOf(d.id)}. A category without a group?`)

// ── The search finds each thing by its own name ──────────────────────
await withWords()
const everything = [...ROUTES, ...VAULT_PAGES, ...COLLECTION_ITEMS]
for (const r of everything) if (search(r.title, everything)[0]?.title !== r.title) fail(`searching “${r.title}” does not find it first`)
same('the search', everything.map((r) => r.path), listed.keys())
// The number that the header, the end of a page and the menu say. The problems are found, but not counted.
same('the number of the Workbench', THINGS.map((t) => t.entry.path), [...toolRoutes, ...COLLECTION_ITEMS].map((r) => r.path).filter((p) => !EXTRAS['/algorithms'].some((x) => x.path === p)))
if (new Set(THINGS.map((t) => t.entry.path)).size !== THINGS.length) fail('src/data/things.js counts something twice')

// ── The footer and the AI page ───────────────────────────────────────
const footerFile = read('src/components/redesign/sections/MegaFooter.jsx')
const footer = new Set([
  ...byCategory.flatMap((c) => c.items.map((r) => r.path)),
  ...HEADER.filter((p) => footerFile.includes(`to="${p}"`) || (p === '/ai' && footerFile.includes('to={AI_HOME}'))),
])
const pages = [...ROUTES, ...VAULT_PAGES].map((r) => r.path)
for (const p of pages) if (!footer.has(p) && !NOT_IN_FOOTER[p]) fail(`the footer does not name ${p}`)
for (const p of Object.keys(NOT_IN_FOOTER)) if (footer.has(p) || !pages.includes(p)) fail(`NOT_IN_FOOTER names ${p}, which is in the footer or gone`)
const hub = read('src/pages/ai/AIHub.jsx')
for (const s of AI_STUDIOS) if (!hub.includes(`card("${s.id}")`)) fail(`the AI page has no card for the ${s.name} studio`)

// ── Titles, descriptions, names and pictures ─────────────────────────
const media = JSON.parse(read('public/media/manifest.json'))
const card = (id) => existsSync(`${root}public/cards/${id}-400.webp`) && existsSync(`${root}public/cards/${id}-800.webp`)
const inPublic = (file) => !!file && existsSync(`${root}public${file}`)
/** A match has one picture for both themes: a game looks the same in both. */
const twin = (slug, { dark, light }) => light ?? (slug.startsWith('play-') ? dark : null)
const poster = (slug) => ['poster', 'thumb'].every((size) => !media[slug]?.[size] || (inPublic(media[slug][size].dark) && inPublic(twin(slug, media[slug][size]))))
// A tool shows its icon: src/tools/icons/<shelf>.js
const icons = new Set(OWN_TOOLS.filter((t) => new RegExp(`(?<![\\w-])${t.slug}"?:`).test(read(`src/tools/icons/${t.cat}.js`))).map((t) => t.slug))
for (const what of outOfOrder()) fail(`src/tools/shelves.js: ${what}`)
const picture = (r, slug = r.media) => (r.icon ? icons.has(r.icon) : r.card ? card(r.card) : !!media[slug]?.poster && poster(slug))
const titles = new Map()
for (const r of [...ROUTES, ...VAULT_PAGES]) {
  const [pathname, query] = r.path.split('?')
  const { title, about } = headFor(pathname, query ? `?${query}` : '')
  if (title === HOME_HEAD.title || !about) fail(`${r.path} has no title or description of its own`)
  if (titles.has(title)) fail(`${r.path} and ${titles.get(title)} have the same title: ${title}`)
  titles.set(title, r.path)
}
const bare = []
for (const r of everything) {
  if (!r.title || !r.blurb) fail(`${r.path} has no name or description`)
  if (!r.kind && !r.what) fail(`${r.path} has no plain words (what)`)
  // a new game with other people shows an empty table until its match is filmed
  if (r.kind === 'Together' && !media[r.media]) bare.push(r.title)
  else if (!r.vault && !picture(r, mediaSlug(r))) fail(`${r.path} has no picture`)
  if (r.added && !(Date.parse(r.added) <= Date.now() + 864e5)) fail(`${r.path}: added is ${r.added}, which is no date or still to come`)
}
// Each thing has a picture of its own. Parts of a page (a chess mode, one lookup) show their page.
const parts = new Map(Object.entries(EXTRAS).flatMap(([page, list]) => list.map((r) => [r, mediaSlug(routeAt(page))])))
const shown = new Map()
for (const r of everything) {
  if (r.vault || r.icon || !picture(r, mediaSlug(r))) continue
  if (parts.has(r)) { if (r.card || r.media !== parts.get(r)) fail(`${r.path} shows ${r.card ?? r.media}, not the picture of its page`); continue }
  const file = r.card ? `/cards/${r.card}-800.webp` : media[mediaSlug(r)].poster.dark
  const print = createHash('sha1').update(readFileSync(`${root}public${file}`)).digest('hex')
  if (shown.has(print)) fail(`${r.path} has the same picture as ${shown.get(print)}: ${file}`)
  shown.set(print, r.path)
}
// The topics are drawings: both themes, and a file for the small previews that stays small.
for (const r of COLLECTION_ITEMS.filter((r) => r.kind === 'Algorithm')) {
  const slug = mediaSlug(r), thumb = media[slug]?.thumb
  if (!thumb) { fail(`${r.path} has no small picture. Run TOPICS=1 FILTER=${slug} node scripts/capture-media.mjs`); continue }
  for (const file of Object.values(thumb)) if (inPublic(file) && statSync(`${root}public${file}`).size > 8192) fail(`${file} is over 8 KB, and a search loads many of them`)
}
for (const d of DRAWERS) for (const p of d.fan) if (!picture(p)) fail(`${d.id}: picture ${p.card ?? p.media ?? p.icon} is missing`)
for (const slug of Object.keys(FOCUS)) if (!media[slug]) fail(`FOCUS names ${slug}, which has no poster`)
if (PICKS.some((r) => !r)) fail('PICKS names a page that does not exist')
const names = toolRoutes.map((r) => r.title)
names.filter((n, i) => names.indexOf(n) !== i).forEach((n) => fail(`two tools are called ${n}`))

// ── Sitemap, prefetch, second addresses ──────────────────────────────
const inSitemap = new Set(sitemapPaths())
/** The vault, and one chat of a visitor: nobody else is to find these. */
const isClosed = (path) => VAULT_PAGES.some((v) => path === v.path || path.startsWith(`${v.path}/`)) || path.startsWith('/ai/chat/')
for (const p of inSitemap) if (p !== '/' && !isPage(p)) fail(`the sitemap names ${p}, which has no route`)
for (const p of inSitemap) if (isClosed(p)) fail(`the sitemap names ${p}, which is not for everybody`)
for (const r of plain) if (!VAULT_PAGES.some((v) => v.path === r) && !sitemapPaths().some((p) => matcher(r).test(p))) fail(`${r} is not in the sitemap`)
const picturePath = read('index.html').match(/og:image" content="https:\/\/[^/]+(\/[^"]+)"/)?.[1]
if (!picturePath || !existsSync(`${root}public${picturePath}`)) fail('index.html has no picture for link previews')
for (const p of listed.keys()) if (!importerFor(p) && !importerFor(address(p))) fail(`routePrefetch.js has nothing to load ahead for ${p}`)
for (const p of PREFETCHED) if (!isPage(p, real)) fail(`routePrefetch.js names ${p}, which has no route`)
for (const [from, to] of [...Object.entries(ALIASES), ...LEGACY_AI_PATHS]) if (!isPage(to) && to !== '/ai/video/cinema') fail(`${from} leads to ${to}, which has no route`)

// ── The photo spiral ─────────────────────────────────────────────────
const spiral = JSON.parse(read('src/components/effects/photo-spiral/pictures/list.json'))
const { things } = JSON.parse(read('src/components/effects/photo-spiral/pictures/summary.json'))
const now = collect()
same('photo spiral (run node scripts/photo-spiral.mjs)', spiral.map(([title, to]) => `${title} ${to}`), now.map((p) => `${p.title} ${p.to}`))
if (things !== thingsIn(now)) fail(`the photo spiral says ${things} things, there are ${thingsIn(now)}. Run node scripts/photo-spiral.mjs`)
for (const [, to] of spiral) if (!isPage(to)) fail(`the photo spiral links to ${to}, which has no route`)

// ── What AI assistants read: llms.txt and the lists behind it ────────
const fields = await toolFields().catch((e) => { fail(`the fields of the tools can't be read: ${e.message}`); return new Map() })
const lists = await llmsFiles(new Map(fields))
/** Do the values of an address exist on its page? The ones that no list has are read from the page. */
const quotedIn = (file, look) => [...read(file).matchAll(look)].map((m) => m[1])
const MAY = {
  '/tools?find': () => true,
  '/chess?elo': (v) => +v >= LOWEST && +v <= 3190 && read('src/pages/Chess.jsx').includes('Math.min(3190, Math.max(LOWEST'),
  '/ai/audio?kind': (v) => KINDS.some((k) => k.value === v),
  '/ai/vision?tool': (v) => quotedIn('src/pages/FaceDetection.jsx', /\{ id: '(\w+)', label/g).includes(v),
}
const knows = (path, id, value) => {
  const slug = path.match(/^\/tools\/(.+)/)?.[1]
  if (!slug) return MAY[`${path}?${id}`]?.(value) ?? false
  if (OWN_ADDRESS[slug]) return OWN_ADDRESS[slug].includes(id) && read(`src/tools/kits/${OWN_TOOLS.find((t) => t.slug === slug).kit.split('#')[0]}.jsx`).includes(`asked.get("${id}")`)
  const f = fields.get(slug)?.find((x) => x.id === id)
  return !!f && (!f.options || f.options.includes(value)) && (f.type !== 'slider' || (+value >= f.min && +value <= f.max))
}
/** The part of a page that a link opens: a shelf of /tools, a kind of game. */
const HASHES = { '/tools': TOOL_CATEGORIES.map((c) => c.id), '/codex': COLLECTIONS.codex.map((g) => g.label.toLowerCase()) }
const isKnown = (link) => {
  const [address, hash] = link.split('#'), [path, query] = address.split('?')
  if (hash != null && !HASHES[path]?.includes(hash)) return false
  if (/\.\w+$/.test(path)) return !!lists[path.slice(1)]
  // not isPage: that one also knows a single chat, one render, and the vault
  if (!inSitemap.has(path)) return false
  if (!query || listed.has(link)) return true
  const asks = [...new URLSearchParams(query)], lookup = path === '/osint' && TOOL_DEFAULTS[asks[0][1]]
  return asks.every(([id, value], i) => (lookup ? (i ? id in lookup : id === 'tool') : knows(path, id, value)))
}
const linksIn = (text) => [...text.matchAll(/https:\/\/www\.siddharthfulia\.com([^\s)`]*)/g)].map((m) => m[1] || '/')
const mine = [read('src/lib/mail.js').match(/EMAIL = "([^"]+)"/)[1], read('src/pages/Contact.jsx').match(/tel:\+(\d+)/)[1].slice(-10), 'api.siddharthfulia', 'localhost']
for (const [file, text] of Object.entries(lists)) {
  for (const link of new Set(linksIn(text))) {
    if (/[.,;:]$/.test(link)) fail(`${file}: a sign stands right behind ${link} and would be read as a part of it`)
    else if (!isKnown(link)) fail(`${file} links to ${link}, and nothing on the site knows that address`)
  }
  if (!/^# [^\n]+\n\n> [^\n]+\n/.test(text)) fail(`${file} does not begin with a title and a summary`)
  if (/undefined|\[object|\bNaN\b|\]\(\)/.test(text)) fail(`${file} has a hole in it: ${text.match(/.{0,60}(?:undefined|\[object|\bNaN\b|\]\(\)).{0,20}/)[0]}`)
  for (const secret of mine) if (text.replaceAll(' ', '').includes(secret)) fail(`${file} names ${secret}, which belongs in no list`)
  // The whole address, and not one that only begins like it: /algorithms/settings-that-please-guests-with-three-wishes is a question.
  for (const { path } of VAULT_PAGES) if (new RegExp(`${path}(?![\\w-])`).test(text)) fail(`${file} names ${path}, which belongs in no list`)
}
// Every place has a line of its own, in llms-full.txt and in the list of its part. The parts are
// put together here once more, so that a fault in llms.mjs can't hide the page it forgets.
const linesOf = (text) => [...text.matchAll(/^- \[([^\]]+)\]\(https:\/\/www\.siddharthfulia\.com([^\s)]*)\)(?:: (.*))?$/gm)].map(([, name, path, about]) => ({ name, path: path || '/', about }))
const paths = (items) => items.map((i) => i.path)
const PARTS = {
  'llms-full.txt': [...inSitemap, ...paths(COLLECTION_ITEMS)],
  'llms.txt': [...paths(ROUTES.filter((r) => !r.inside && !AI_TOOLS.some((t) => t.path === r.path))), ...paths(AI_STUDIOS.flatMap((s) => listedTools(s)))],
  ...Object.fromEntries(TOOL_CATEGORIES.map((c) => [`tools/${c.id}.md`, paths(OWN_TOOLS.filter((t) => t.cat === c.id))])),
  ...Object.fromEntries(Object.entries(COLLECTIONS).filter(([id]) => id !== 'tools').map(([id, groups]) => [`${id}.md`, [...paths(groups.flatMap((g) => g.items)), ...paths(EXTRAS[`/${id}`] ?? [])]])),
  'chess.md': ['/chess', ...paths(EXTRAS['/chess'])],
  'osint.md': paths(EXTRAS['/osint']),
  'ai.md': paths(AI_TOOLS),
  'about.md': ['/about', '/projects', '/contact'],
}
for (const [file, all] of Object.entries(PARTS)) {
  const there = new Set(linesOf(lists[file]).map((l) => l.path))
  for (const p of new Set(all)) if (!there.has(p)) fail(`${file} has no line for ${p}`)
}
const solvable = await allProblems()
for (const [slug, group] of [...OWN_TOOLS.map((t) => [t.path, 'tools']), ...solvable.map((p) => [`/algorithms/${p.slug}`, 'problems'])]) if (!inSitemap.has(slug)) fail(`the ${group} have ${slug}, and the sitemap does not`)
// What a line says. An assistant quotes it, so each has a sentence, and every list says what is free.
const NUMBERS = {
  tools: [COUNTS.tools, OWN_TOOLS.filter((t) => t.server).length, OWN_TOOLS.filter((t) => !t.server && !t.where).length, OWN_TOOLS.filter((t) => t.secret).length, [...fields.values()].filter((f) => f.length).length + Object.keys(OWN_ADDRESS).length, ...TOOL_CATEGORIES.map((c) => OWN_TOOLS.filter((t) => t.cat === c.id).length)],
  problems: [solvable.length], lessons: [COUNTS.algorithms], lookups: [COUNTS.osint], shelves: [TOOL_CATEGORIES.length],
}
for (const [file, text] of Object.entries(lists)) {
  for (const { name, path, about } of linesOf(text)) if ((about ?? '').split(' ').length < 3) fail(`${file} says nothing about ${name} (${path}): “${about ?? ''}”`)
  for (const [n, noun] of text.matchAll(/(?<![\w.,/#=-])\d[\d,]*(?= (?:of the \d+ |of these |algorithm |free )?(tools|problems|lessons|lookups|shelves)\b)/g)) if (!NUMBERS[noun].includes(+n.replaceAll(',', ''))) fail(`${file} says ${n} ${noun}, and there are ${[...new Set(NUMBERS[noun])].join(', ')}`)
  for (const v of VAULT_PAGES) if (text.includes(`[${v.title}]`) || (/ /.test(v.title) && text.includes(v.title))) fail(`${file} names ${v.title}, which is behind the vault`)
  if (settled(text) !== text) fail(`${file} quotes a number that is not settled: see settled in page-text.mjs`)
  if (!['about.md', 'projects.md'].includes(file) && !/\bfree\b[^\n]{0,80}\baccount\b/i.test(text.split('\n## ')[0])) fail(`${file} does not say at its start that it is free and needs no account`)
}
const front = lists['llms.txt'], frontSize = Buffer.byteLength(front)
if (frontSize > 31000) fail(`llms.txt has ${frontSize} bytes. It is meant to be read whole: 31,000 are the limit, the lists behind it may be long`)
const onShelves = [...front.matchAll(/\/(tools\/\w+\.md)\): (\d+) tools/g)].map(([, file, n]) => {
  const there = lists[file].split('\n## On other pages')[0].match(/^- \[/gm).length
  if (there !== +n) fail(`llms.txt says ${n} tools for ${file}, which has ${there}`)
  return there
})
if (onShelves.reduce((a, b) => a + b, 0) !== COUNTS.tools) fail(`the shelves of llms.txt have ${onShelves.reduce((a, b) => a + b, 0)} tools, there are ${COUNTS.tools}`)
for (const id of ['codex', 'lab', 'ml', 'science', 'explore']) { const n = lists[`${id}.md`].match(/^- \[/gm).length - ROUTES.filter((r) => r.inside === id).length; if (n !== COUNTS[id]) fail(`${id}.md has ${n} entries, there are ${COUNTS[id]}`) }
same('AI_RUNS in llms.mjs', Object.keys(AI_RUNS), ids(AI_TOOLS))
for (const p of Object.keys(NEEDS)) if (!isPage(p)) fail(`NEEDS in llms.mjs names ${p}, which has no route`)
for (const [p] of [...ASKED, ...FILLED]) if (!isKnown(p)) fail(`llms.mjs recommends ${p}, and nothing on the site knows that address`)
for (const [, url] of front.matchAll(/\]\((https:\/\/(?!www\.siddharthfulia\.com)[^)]+)\)/g)) if (!read('src/pages/Contact.jsx').includes(url)) fail(`llms.txt links to ${url}, which the contact page does not`)

// ── robots.txt: who may come, and where to ───────────────────────────
const robots = read('public/robots.txt').replaceAll('\r', '').replace(/#.*$/gm, '').split('\n').map((l) => l.match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/)?.slice(1)).filter(Boolean)
const groups = []
for (const [key, value] of robots) {
  if (/^user-agent$/i.test(key)) { if (!groups.length || groups.at(-1).rules.length) groups.push({ names: [], rules: [] }); groups.at(-1).names.push(value) }
  else if (/^(dis)?allow$/i.test(key)) groups.at(-1)?.rules.push([key.toLowerCase(), value])
}
const crawlers = groups.flatMap((g) => g.names)
// The closed pages say noindex themselves, and a list of them here would only point there.
for (const { path } of VAULT_PAGES) if (read('public/robots.txt').includes(path)) fail(`public/robots.txt names ${path}`)
if (!crawlers.includes('*')) fail('public/robots.txt has no group for everybody')
crawlers.filter((n, i) => crawlers.indexOf(n) !== i).forEach((n) => fail(`public/robots.txt names ${n} twice`))
for (const g of groups) {
  const closed = g.rules.filter(([key, value]) => key === 'disallow' && value).map(([, value]) => value), who = `the group of ${g.names[0]}`
  // the longest rule wins, and nothing here is longer than the address of a page
  for (const p of [...sitemapPaths(), ...Object.keys(lists).map((f) => `/${f}`), '/sitemap.xml']) if (closed.some((c) => p.startsWith(c))) fail(`public/robots.txt: ${who} forbids ${p}`)
}
const maps = robots.filter(([key]) => /^sitemap$/i.test(key)).map(([, value]) => value)
if (maps.join() !== `${SITE}/sitemap.xml`) fail(`public/robots.txt names the sitemap ${maps.join() || 'nowhere'}, it is ${SITE}/sitemap.xml`)
if (!read('public/robots.txt').includes(`${SITE}/llms.txt`)) fail('public/robots.txt does not say where llms.txt is')

// ── What notices that something comes into view ──────────────────────
// A slow device hands over several messages at once, the oldest first. Read the last one
// (`entries.at(-1)`), or any of them (`entries.some(…)`) where something only starts once.
for (const file of readdirSync(`${root}src`, { recursive: true }).map((f) => `src/${f.replaceAll('\\', '/')}`).filter((f) => /\.[jt]sx?$/.test(f))) {
  if (/IntersectionObserver\((?:async )?(?:\(\[|\(?(\w+)\)? =>[^;]*?\b\1\[0\])/.test(read(file))) fail(`${file}: an IntersectionObserver reads only the first message, which is the oldest. Use entries.at(-1) or entries.some(…)`)
}

// ── Every text of the site: links to nowhere, numbers that are wrong ─
const files = ['index.html', ...readdirSync(`${root}src`, { recursive: true }).map((f) => `src/${f.replaceAll('\\', '/')}`)
  .filter((f) => /\.jsx?$/.test(f) && !/__tests__/.test(f))]
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const COUNTED = [
  [COUNTS.codex, 'games?'],
  [COUNTS.lab, '(?:lab |browser-native |interactive )?demos'],
  // The lessons are pages of their own; the topics are the shelves that the problems stand on.
  [COUNTS.algorithms, '(?:scrubbable |interactive |step-through )?(?:algorithm |DSA )(?:lessons|visuali[sz]ers|pages)'],
  [SECTIONS.length, '(?:algorithm |DSA )topics'],
  [COUNTS.science, '(?:NASA modules|feeds)'],
  [COUNTS.explore, '(?:public APIs|web toys|ways to \\*?explore)'],
  [COUNTS.osint, '(?:lookup tools|OSINT tools)'],
  [COUNTS.chess, '(?:ways to play|variants|modes)', /chess|engine/i],
  [toolRoutes.length, 'interactive tools'],
  [THINGS.length, 'tools, games and demos'],
  [things, 'things (?:built|I built)'],
].map(([n, noun, about]) => [n, about, new RegExp(`(?<![\\w.,×/-])(\\d+|${WORDS.join('|')})(\\+?) ((?:[a-z]+(?:-[a-z]+)? ){0,2}?${noun})`, 'gi')])
const numbersIn = (file, text) => {
  for (const [n, about, look] of COUNTED) for (const { 0: said, 1: number, 2: plus, index } of text.matchAll(look)) {
    const line = text.slice(text.lastIndexOf('\n', index) + 1, text.indexOf('\n', index))
    if (OTHER_COUNTS[said.toLowerCase()] || (about && !about.test(line))) continue
    const typed = /\d/.test(number) ? +number : WORDS.indexOf(number.toLowerCase())
    if (plus ? typed > n : typed !== n) fail(`${file} says “${said}”, there are ${n}. Use COUNTS from src/data/counts.js`)
  }
}
for (const [file, text] of Object.entries(lists)) numbersIn(file, text)
let links = 0
for (const file of files) {
  // Comments may say what they like.
  let text = read(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;,{}])\/\/.*$/gm, '$1')
  if (file.startsWith('src/tools/')) text = text.replace(/<(?:link|a) [^>]*>/g, '') // HTML that a tool writes or reads; links of our own are <Link>
  for (const [said, noun] of text.matchAll(/COUNTS\.algorithms\}? *([a-z]+(?: [a-z]+)?)/g)) if (!/\blessons\b/.test(noun)) fail(`${file} says “${said}”: COUNTS.algorithms counts the lessons, there are ${SECTIONS.length} topics`)
  if (!file.startsWith('src/algorithms/problems/')) numbersIn(file, text) // the exercises tell of games and feeds of their own
  for (const [, , quoted] of text.matchAll(/(?:\b(?:to|href|route)\s*[=:]\s*\{?\s*|\bnavigate\(\s*)(["'`])(\/(?!\/)[^"'`\n]*)\1/g)) {
    // `/codex/${slug}` is fine when there is any route like it; anything cleverer is skipped.
    const to = address(quoted.replace(/(?<=\/)\$\{[^{}]*\}/g, '…'))
    if (to.includes('${')) continue
    links++
    if (to.includes('…')) {
      const like = new RegExp(`^${to.replaceAll('…', '[^/]+')}$`)
      if (!routes.some((r) => like.test(r))) fail(`${file} links to ${to}, and no route looks like that`)
      continue
    }
    if (/\.\w+$/.test(to)) { if (!existsSync(`${root}public${to}`) && !lists[to.slice(1)]) fail(`${file} links to ${to}, which is not in public/`) }
    else if (to !== '/' && !isPage(to, real)) fail(`${file} links to ${to}, which has no route`)
  }
}

// ── Clips ────────────────────────────────────────────────────────────
// VP9 in 4:4:4 plays on few phones, and in the full colour range Chrome stops after a moment.
// Both stand at the start of the first picture, around its three bytes 49 83 42.
for (const folder of ['media', 'media/how'].filter((dir) => existsSync(`${root}public/${dir}`))) {
  for (const name of readdirSync(`${root}public/${folder}`).filter((n) => n.endsWith('.webm'))) {
    const bytes = readFileSync(`${root}public/${folder}/${name}`), at = bytes.indexOf(Buffer.from([0x49, 0x83, 0x42]))
    if (at < 1) fail(`${folder}/${name} is no VP9 clip`)
    else if (bytes[at - 1] & 0x30 || bytes[at + 3] & 0x10) fail(`${folder}/${name} does not play everywhere: it needs yuv420p in the tv range, as scripts/capture-media.mjs makes it`)
  }
}

// ── Report ───────────────────────────────────────────────────────────
console.log(`${routes.length} routes in App.jsx: ${plain.length} in the Workbench, ${routes.length - plain.length} left out on purpose`)
for (const [place, items] of places) console.log(`  ${String(items.length).padStart(3)}  ${place}`)
console.log(`  ${listed.size} different addresses in the menu and its search, ${footer.size} in the footer, ${sitemapPaths().length} in the sitemap`)
console.log(`  ${links} links and all counts read in ${files.length} files, ${things} things in the photo spiral`)
if (bare.length) console.log(`  still without a picture of a match: ${bare.join(', ')}. Run scripts/play-media.mjs`)
console.log(`  ${Object.keys(lists).length} lists for AI assistants, llms.txt with ${(frontSize / 1024).toFixed(1)} KB, ${new Set([...fields.keys(), ...Object.keys(OWN_ADDRESS)]).size} tools that a link can fill in, ${crawlers.length - 1} crawlers named in robots.txt`)
if (process.argv.includes('--left-out')) {
  for (const [title, list] of [['No list', LEFT_OUT], ['Not in the footer', NOT_IN_FOOTER], ['Other counts', OTHER_COUNTS]]) {
    console.log(`\n${title}`)
    for (const [what, why] of Object.entries(list)) console.log(`  ${what.padEnd(36)} ${why}`)
  }
}
if (problems.length) { console.error(`\n${problems.length} problem(s):\n  ${problems.join('\n  ')}`); process.exit(1) }
console.log('Nothing is missing.')
