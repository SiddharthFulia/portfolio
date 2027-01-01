// What a search engine gets from every public address:
//
//   npm run check:site                  the lists: titles, descriptions, texts, links, redirects
//   node scripts/check-heads.mjs dist   and the files of a finished build as well
//
// Fails when an address has no title of its own, a title or a description that
// is used twice, empty, too short or cut off in the results, when a page has no
// text, or when a route of App.jsx has no answer: every address has a file, a
// redirect or a rewrite in vercel.json, and all others are answered with 404.
// Pages that hardly anything links to, that say too little or nearly the same as
// another one are found by check-index.mjs, wrong structured data by check-facts.mjs.
// The block below a tool is in check-notes.mjs: its HTML says what the visitor sees.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { load } from 'js-yaml'
import { LEGACY_AI_PATHS } from '../src/data/aiStudios.js'
import { HOME_HEAD, SITE, headFor } from '../src/data/heads.js'
import { ALIASES, VAULT_PAGES } from '../src/data/routes.js'
import { TOOL_CATEGORIES } from '../src/tools/categories.js'
import { TOOLS } from '../src/tools/registry.js'
import { allProblems } from './algorithms/files.mjs'
import { KEY, SITE as ANNOUNCED, changedBy, changedSince, message } from './announce.mjs'
import { LIST, listText, newList, printOf, readList } from './changes.mjs'
import { factTroubles } from './check-facts.mjs'
import { indexTroubles } from './check-index.mjs'
import { noteTroubles } from './check-notes.mjs'
import { host } from './host.mjs'
import { SECOND, pageHtml, publicPages } from './page-heads.mjs'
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
  move('/explore/foodish', '/explore/food'),
  move('/simple-game/:id', '/simple-game'),
  move('/laserhands.html', '/hand?mode=laser'),
  move('/algorithms/problems', '/algorithms'),
  move('/algorithms/highest-point-of-a-hike', '/algorithms/highest-level-of-a-lake'),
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
const LISTED = ['/science/:module', '/explore/:module', '/tools/:slug', '/algorithms/:slug', '/algorithms/problems/:section', '/ml/:slug']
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
  need(!/<meta name="robots"[^>]*noindex/.test(html), `${path} is public and says noindex`)
  for (const [, to] of html.split('<div id="root">')[1].matchAll(/<a href="(\/[^"?#]*)/g)) need(pages.some((p) => p.path === to), `${path} links to ${to}, which is not a public page`)
  return need(html.split('<div id="root">')[1].replace(/<[^>]*>/g, ' ').split(/\s+/).length > 60, `${path} says too little without JavaScript`)
}

const dist = process.argv.slice(2).find((a) => !a.startsWith('-') && existsSync(join(a, 'index.html')))
const shell = read('index.html')
const written = new Map()
for (const page of pages) {
  try {
    const html = dist ? readFileSync(join(dist, page.path, 'index.html'), 'utf8') : await pageHtml(shell, page)
    written.set(page.path, html)
    check(page.path, html, page)
  } catch (e) { wrong.push(`${page.path}: ${e.message}`) }
}
wrong.push(...indexTroubles(written), ...factTroubles(written), ...(await noteTroubles(written, dist)))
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
  const list = readList(readFileSync(join(dist, LIST), 'utf8')), files = sitemapFiles((path) => list.pages[path]?.[1])
  need(same(Object.keys(list.pages), [...written.keys()]), `${LIST} has other addresses than the site`)
  for (const [path, [print, time]] of Object.entries(list.pages)) need(print === printOf(written.get(path) ?? '') && !(Date.parse(time) > Date.now() + 6e4), `${LIST} is wrong about ${path}: another text, or a time that is still to come`)
  for (const [name, xml] of Object.entries(files)) need(existsSync(join(dist, name)) && readFileSync(join(dist, name), 'utf8') === xml, `${name} is missing in the build or differs`)
  need(readdirSync(dist).filter((f) => /^sitemap.*xml$/.test(f)).length === Object.keys(files).length, 'the build has a sitemap file that sitemap.xml does not name')
}
const listed = [...Object.values(sitemapFiles()).join('').matchAll(/<url><loc>(.*?)<\/loc>/g)].map((m) => m[1])
need(same([...listed].sort(), pages.map((p) => SITE + p.path).sort()), `the sitemap has ${listed.length} addresses, the site ${pages.length}, and they are not the same`)
for (const url of listed) need(url === `${SITE}/` || /^https:\/\/www\.[a-z.]+(\/[a-z0-9-]+)+$/.test(url), `${url} is in the sitemap, but it is not how the site writes an address: no question, no slash at the end`)

/* ── When a page changed, and who hears of it ───────────────────────── */

need(ANNOUNCED === SITE && read(`public/${KEY}.txt`) === KEY, `public/${KEY}.txt has to hold the key of announce.mjs, and nothing else`)
{
  const [one, two] = [...written.keys()].slice(1, 3), [A, B, C] = ['a', 'b', 'c'].map((c) => c.repeat(8)), days = [1, 2, 3].map((d) => `2026-01-0${d}T10:00:00Z`)
  const other = (html) => html.replace('<div id="plain">', '<div id="plain"><p>One more sentence.</p>'), around = (html) => html.replace('<div id="plain">', '<div id="plain"><aside>A new neighbour</aside>').replace(/\/assets\/index-\w+/g, '/assets/index-0')
  const first = newList(written, null, A, days[0]), again = (list) => readList(listText(list))
  const calm = newList(new Map([...written].map(([path, html]) => [path, around(html)])), again(first), B, days[1])
  need(!changedBy(calm, B).length && Object.values(calm.pages).every((x) => x.length === 1), 'changes.mjs: a version that changes no text has news, or a page has a time that nobody knows')
  const changed = new Map([...written, [one, other(written.get(one))]])
  changed.delete(two)
  const news = newList(changed, again(calm), B, days[1]), later = newList(changed, again(news), C, days[2])
  need(same(changedBy(news, B), [one, two]) && same(changedSince(news, first), [one, two]) && news.pages[one][1] === days[1], 'changes.mjs: a page that changed and one that is gone are not the news of that version')
  need(same(changedBy(later, B), [one, two]) && !changedBy(later, C).length && later.pages[one][1] === days[1], 'changes.mjs: the next version forgets when a page changed')
  const twice = newList(changed, again(news), B, days[2])
  need(!changedBy(twice, B).length && newList(changed, again(twice), C, days[2]).pages[one][1] === days[1], 'changes.mjs: a commit that is deployed again has its old news once more, or its pages lose their time')
  const back = newList(new Map([...changed, [two, other(written.get(two))]]), again(later), B, days[2])
  need(same(changedBy(back, B), [two]), 'changes.mjs: a commit that goes live once more after a newer one has other news than what is different now')
  for (const none of ['{"pages":{}}', '{"pages":[]}', '[]']) { let got; try { got = readList(none) } catch { got = null } need(!got, `changes.mjs: it takes ${none} for the list of the live version, and every page would be new`) }
  need(message([one, one]).urlList.length === 1 && message([one]).urlList[0] === SITE + one, 'announce.mjs: an address is there twice or has another form')

  // The script itself. Its fetch is replaced before it starts, so nothing can leave this computer: what it would send is printed.
  // ANSWERS are the ones of IndexNow, one after the other. Nobody waits for the 30 seconds between them.
  const fake = `data:text/javascript,${encodeURIComponent(`const answers = (process.env.ANSWERS || '200').split(' '), later = setTimeout; globalThis.setTimeout = (go, ms, ...more) => later(go, ms === 30000 ? 0 : ms, ...more); globalThis.fetch = async (url, o) => { if (o.method !== 'POST') return new Response(url.endsWith('.txt') ? '${KEY}' : process.env.LIST); console.log('SENT ' + o.body); return new Response('', { status: +(answers.length > 1 ? answers.shift() : answers[0]) }) }`)}`
  const start = (LIST, args, ANNOUNCE, ANSWERS = '') => spawnSync(process.execPath, ['--import', fake, fileURLToPath(new URL('scripts/announce.mjs', root)), ...args], { env: { ...process.env, LIST, ANNOUNCE, ANSWERS }, encoding: 'utf8', timeout: 15_000 })
  const sent = (...all) => start(...all).stdout.split('\n').filter((line) => line.startsWith('SENT ')).map((line) => JSON.parse(line.slice(5)).urlList.join(' ')).join(' and ')
  const small = (page, gone) => JSON.stringify({ commit: B, earlier: [A], gone: { '/gone': B, ...gone }, pages: { '/': ['1'], '/new': ['2', days[1], B], '/older': ['3', days[0], A], ...page } }), news2 = `${SITE}/new ${SITE}/gone`
  need(sent(small(), ['--send'], 'on') === news2, 'announce.mjs: it does not send the pages of the version that is live, once and nothing else')
  need(!sent(small(), ['--send']) && !sent(small(), ['--send'], 'off') && !sent(small(), [], 'on'), 'announce.mjs: it sends although ANNOUNCE is not on, or without --send')
  for (const [answers, times, code] of [['200', 1, 0], ['403 200', 2, 0], ['403', 2, 1], ['403 429', 2, 1], ['429', 1, 1], ['500', 1, 1]]) {
    const run = start(small(), ['--send'], 'on', answers), got = run.stdout.split('SENT ').length - 1
    need(got === times && run.status === code, `announce.mjs: when IndexNow answers ${answers} it sends ${got} times and ends with ${run.status}, instead of ${times} and ${code}`)
    need(run.stdout.includes('Once more in 30 seconds') === (times === 2), `announce.mjs: after ${answers} its log does not say rightly whether it tries again`)
  }
  for (const odd of ['//evil.example/x', '.evil.example/x', '@evil.example/x', '/../x', '/tools?x=1', '/app.html', '']) need(!sent(small({ [odd]: ['4', days[1], B] }), ['--send'], 'on') && !sent(small({}, { [odd]: B }), ['--send'], 'on'), `announce.mjs: it sends "${odd}", which is not an address of this site`)
  for (const broken of ['<!doctype html>', '[]', '{"pages":{}}', `{"commit":"${B}","pages":[["1","${days[1]}","${B}"]]}`]) need(!sent(broken, ['--send'], 'on'), `announce.mjs: it makes a message out of ${broken}`)
}
{
  // The action that runs it. What stands between ${{ and }} means the same in JavaScript, as far as it is used here.
  const { on, permissions, jobs: { announce: job } } = load(read('.github/workflows/announce.yml')), env = job.steps.at(-1).env
  const says = (words, { event = {}, inputs = {}, run_attempt = '1', first = '7' }) => new Function('github', 'inputs', 'steps', `return ${words.replace(/^\${{|}}$/g, '')}`)({ event_name: event.deployment ? 'deployment_status' : 'workflow_dispatch', event, run_attempt }, inputs, { first: { outputs: { id: first } } })
  const live = (state, environment) => ({ event: { deployment: { environment, sha: 'a'.repeat(40) }, deployment_status: { state, id: 7 } } })
  need(says(job.if, live('success', 'Production')) && !says(job.if, live('success', 'Preview')) && !says(job.if, live('failure', 'Production')) && says(job.if, {}), 'announce.yml: it has to run for a version that went live and by hand, and for nothing else')
  need(says(env.SEND, live('success', 'Production')) && says(env.SEND, { inputs: { send: true } }) && !says(env.SEND, { inputs: { send: false } }), 'announce.yml: a run by hand sends without being told to, or the others do not')
  need(!says(env.SEND, { ...live('success', 'Production'), first: '6' }) && !says(env.SEND, { ...live('success', 'Production'), run_attempt: '2' }) && !says(env.SEND, { inputs: { send: true }, run_attempt: '2' }), 'announce.yml: a second "success" of one deployment, or a second run, sends the same again')
  need(env.ANNOUNCE === '${{ vars.ANNOUNCE }}', 'announce.yml: the script has to be told the variable ANNOUNCE as it is')
  need(!job.steps.some((step) => step.run?.includes('${{')), 'announce.yml: a value of the event may only come as a variable (env), never inside of a command')
  need(Object.values(permissions).every((x) => x === 'read') && !job.permissions && on.workflow_dispatch, 'announce.yml: it only has to read')
}

console.log(`${pages.length} public addresses, each with a title, a description and a text of its own${dist ? `, all of them written in ${dist}` : ''}`)
console.log(`${rules.length} redirects and ${rewritten.length} rewrites in vercel.json, an answer for each of ${new Set(routes).size} routes, 404 for the rest`)
if (wrong.length) {
  console.error(`\n${wrong.slice(0, 80).join('\n')}\n\n${wrong.length} wrong.`)
  process.exit(1)
}
