// Uses the lists, the search, the stars and the history of /algorithms in Chrome as a
// visitor does, and counts after every press what should be there from the files.
//
//   BASE_URL=http://localhost:4173 node scripts/test-algo-hub-browser.mjs              everything
//   BASE_URL=… node scripts/test-algo-hub-browser.mjs set stars                        only these
//   SHOTS=<folder>       saves pictures
//   PLAYWRIGHT_FROM=…    a package.json beside which Playwright is installed
//
// Needs a build that is served, or the development server; never the live site. What the
// pages ask /api/algo is answered here (algorithms/stand-in.mjs), nothing leaves this machine.
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { LEVELS, SECTION_BY_ID, sectionsOf } from '../src/algorithms/sections.js'
import { allProblems } from './algorithms/files.mjs'
import { standIn } from './algorithms/stand-in.mjs'

const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url)('playwright')
const BASE = process.env.BASE_URL ?? 'http://localhost:4173', { SHOTS } = process.env
if (SHOTS) mkdirSync(SHOTS, { recursive: true })
const wanted = process.argv.slice(2), all = await allProblems(), bySlug = new Map(all.map((p) => [p.slug, p]))
// A free port of its own for the stand-in, so that two runs never meet; STAND_PORT names one.
const { server, state } = await standIn(Number(process.env.STAND_PORT ?? 0), { problems: all }), { say: says, people } = state, { port: PORT } = server.address()
let bad = 0
const say = (ok, text) => { if (!ok) bad++; console.log(`${ok ? '  ok ' : 'FAIL '} ${text}`) }
const pathOf = (p) => LEVELS.find((l) => l.id === p.level).path

/* ── A visitor with a past ── */
const DAY = 864e5, KEY = 'hub-test-'.padEnd(48, 'k'), OTHER = 'hub-test-'.padEnd(48, 'o')
const VERDICTS = ['accepted', 'wrong-answer', 'time-limit', 'runtime-error', 'compile-error', 'accepted', 'memory-limit', 'wrong-answer', 'output-limit']
function past(key = KEY, { runs = 70, stars = 30, solved = 60 } = {}) {
  const me = { stars: new Map(), solved: new Map(), tried: new Map(), runs: [] }, now = Date.now()
  for (let i = 0; i < solved; i++) me.solved.set(all[(i * 13) % all.length].slug, { at: now - i * DAY / 2, lang: 'python', langs: i % 5 ? ['python'] : ['python', 'javascript'], ms: 12 })
  for (let i = 0; i < runs; i++) {
    const p = all[(i * 37) % all.length], verdict = VERDICTS[i % VERDICTS.length], at = now - i * i * 9e6 - i * 61e3, lang = ['python', 'javascript', 'java', 'cpp'][i % 4]
    me.runs.push({ id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`, slug: p.slug, kind: i % 3 ? 'submit' : 'run', lang, version: '1', verdict, passed: 5, total: 24, ms: verdict === 'compile-error' ? null : 3 + i * 31, memory: i % 4 ? (18 + i) * 1048576 : null, failed: /accepted|compile/.test(verdict) ? null : { name: 'A long list', group: 'hidden' }, error: verdict === 'compile-error' ? 'line 7: expected ;' : null, code: `print("run ${i}")`, by: 'browser', at })
    if (verdict !== 'accepted' && !me.solved.has(p.slug)) me.tried.set(p.slug, { at, runs: 1 })
  }
  for (let i = 0; i < stars; i++) me.stars.set(all[(i * 53) % all.length].slug, now - i * 7e7)
  people.set(key, me)
  return me
}
const clean = () => { Object.keys(says).forEach((k) => delete says[k]); people.clear(); state.others.stars = {}; state.heard.length = 0 }

/* ── The browser ── */
const browser = await chromium.launch({ channel: 'chrome' })
async function open(path, { w = 1366, h = 800, theme = 'dark', still = false, key = KEY, store = {} } = {}) {
  const c = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, reducedMotion: still ? 'reduce' : 'no-preference', hasTouch: w < 900, isMobile: w < 900, permissions: ['clipboard-read', 'clipboard-write'] })
  await c.route((u) => u.origin !== BASE && !/fonts\./.test(u.host), async (r) => {
    const u = new URL(r.request().url())
    if (!u.pathname.startsWith('/api/algo/')) return r.abort()
    try { return await r.fulfill({ response: await r.fetch({ url: `http://127.0.0.1:${PORT}${u.pathname}${u.search}` }) }) } catch { return r.abort().catch(() => {}) }
  })
  await c.addInitScript(([t, k, s]) => { try { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('sid-theme', t); if (k) localStorage.setItem('sid-ytdl-key', k); for (const [a, b] of Object.entries(s)) localStorage.setItem(a, b) } catch { /* not a page of ours */ } }, [theme, key, store])
  const p = await c.newPage(); p.setDefaultTimeout(20_000); p.errors = []
  p.on('pageerror', (e) => e.message !== 'Event' && p.errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::|\[antd|Monaco/.test(m.text())) p.errors.push(m.text().slice(0, 300)) })
  await p.goto(BASE + path, { waitUntil: 'domcontentloaded' })
  return p
}
const close = async (p, name) => { for (const e of new Set(p.errors)) say(false, `an error, ${name}: ${e}`); await p.context().close() }
const shot = (p, name) => SHOTS && p.screenshot({ path: `${SHOTS}/${name}.png` })
const until = async (f, ms = 6000) => { const end = Date.now() + ms; for (;;) { let is = false; try { is = await f() } catch { /* the page is on its way */ } if (is || Date.now() > end) return is; await new Promise((r) => setTimeout(r, 60)) } }
const ready = (p) => until(() => p.evaluate(() => !document.querySelector('[data-page-boot]')), 20_000)
const query = (p) => new URL(p.url()).searchParams
const total = async (p) => Number((await p.locator('.as-total b').textContent()).replace(/\D+/g, ''))
const rowsOf = (p) => p.locator('.as-list .tp-line').evaluateAll((l) => l.map((x) => x.querySelector('a').getAttribute('href').split('/').pop()))
const level = (p, name) => p.locator('.as-levels button', { hasText: new RegExp(`^${name}`) })
async function choose(p, label, option) {
  await p.getByRole('combobox', { name: label }).locator('xpath=ancestor::*[contains(@class,"ant-select")][1]').click()
  await p.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option', { hasText: option }).first().click()
}

// The classes that have a style in the files of this section. Each page loads only some of
// these files, so one of its parts could stand there without its style.
const CSS = new URL('../src/algorithms/', import.meta.url)
const STYLED = [...new Set(readdirSync(CSS, { recursive: true }).filter((f) => f.endsWith('.css')).flatMap((f) => readFileSync(new URL(f.replaceAll('\\', '/'), CSS), 'utf8').match(/(?<=\.)(?:as|am|tp|alg)-[\w-]+/g) ?? []))]
const bare = (p) => p.evaluate((styled) => {
  const has = new Set(), read = (rules) => { for (const x of rules) { for (const c of x.selectorText?.match(/(?<=\.)[\w-]+/g) ?? []) has.add(c); if (x.cssRules) read(x.cssRules) } }
  for (const s of document.styleSheets) { try { read(s.cssRules) } catch { /* the fonts of another host */ } }
  return styled.filter((c) => !has.has(c) && document.getElementsByClassName(c).length)
}, STYLED)

const PARTS = {
  async views() {
    clean(); past()
    const p = await open('/algorithms'); await p.waitForSelector('.tp-hub-topic')
    await until(() => p.locator('.tp-hub-count b').count())
    say(await p.getByRole('tab').count() === 5, 'five views')
    for (const [name, id] of [['Lessons', 'lessons'], ['Problems', 'problems'], ['Starred', 'starred'], ['History', 'history'], ['Topics', null]]) {
      await p.getByRole('tab', { name: new RegExp(`^${name}`) }).click(); await ready(p)
      say(query(p).get('view') === id && await p.getByRole('tab', { name: new RegExp(`^${name}`) }).getAttribute('aria-selected') === 'true' && await p.evaluate(() => scrollY) === 0, `${name}: address, choice, still at the top`)
    }
    await p.goBack(); await ready(p); say(query(p).get('view') === 'history' && await p.locator('.am-history').count() === 1, 'Back leads to the view before')
    await p.goto(`${BASE}/algorithms`); await p.waitForSelector('.tp-hub-look-levels')
    await until(() => p.locator('.tp-hub-count b').count())
    await p.locator('.tp-hub-topic', { hasText: 'Graphs' }).first().hover(); await until(async () => /Graphs/.test(await p.locator('.tp-hub-look').textContent()))
    await p.locator('.tp-hub-look-levels a').first().click(); await p.waitForSelector('.tp-page .as-levels')
    say(/\/algorithms\/problems\/graph-search\?level=easy$/.test(p.url()) && await p.locator('.as-levels [aria-pressed="true"]').count() === 1, 'a level in the card of a topic leads to this level of it')
    await close(p, 'views')
  },

  async search() {
    clean(); past()
    const p = await open('/algorithms'); await p.waitForSelector('.tp-hub-topic')
    await p.keyboard.press('/'); const field = p.getByLabel('Search topics, lessons and problems')
    say(await field.evaluate((el) => el === document.activeElement) && await field.inputValue() === '', '/ goes to the field and types nothing')
    await field.pressSequentially('tow pointrs', { delay: 40 }); await p.waitForSelector('.tp-hub-hit')
    await until(async () => /Two pointers/.test(await p.locator('.tp-hub-hit').first().textContent()))
    say(/Two pointers/.test(await p.locator('.tp-hub-hit').first().textContent()), 'typing mistakes are forgiven')
    await until(() => query(p).get('q') === 'tow pointrs'); say(query(p).get('q') === 'tow pointrs', 'the address follows')
    await field.fill('two sum'); await p.waitForSelector('.as-list .tp-line')
    await until(async () => /pair-with-given-sum/.test((await rowsOf(p))[0])); say((await rowsOf(p))[0] === 'pair-with-given-sum', 'another name leads to the problem')
    // How long from a key to the hits on the screen
    const took = []
    for (const word of ['binary tree', 'shortest path', 'matrix', 'palindrome']) {
      await field.fill(''); await p.waitForTimeout(120)
      for (const letter of word) {
        took.push(await p.evaluate(async (c) => {
          const el = document.activeElement, began = performance.now()
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, el.value + c); el.dispatchEvent(new Event('input', { bubbles: true }))
          await new Promise((r) => requestAnimationFrame(() => setTimeout(r)))
          return performance.now() - began
        }, letter)); await p.waitForTimeout(30)
      }
    }
    took.sort((a, b) => a - b); console.log(`      from a key to the next picture: half of them under ${took[took.length >> 1].toFixed(0)} ms, 9 of 10 under ${took[Math.floor(took.length * 0.9)].toFixed(0)} ms, the slowest ${took.at(-1).toFixed(0)} ms`)
    await field.fill('qqqqzzzzxxxx'); await p.waitForSelector('.alg-none')
    await p.getByRole('button', { name: 'Show all topics' }).click(); await p.waitForSelector('.tp-hub-topic'); say(!p.url().includes('q='), 'nothing found: a way back to the topics')
    await close(p, 'search on the overview')
    // The window on the other pages
    for (const path of ['/algorithms/problems/heaps', '/algorithms/graphs', '/algorithms/pair-with-given-sum']) {
      const q = await open(path); await q.waitForSelector('[aria-keyshortcuts="/"]', { state: 'attached' }); await ready(q); await q.waitForTimeout(800)
      await q.keyboard.press('/'); const box = q.locator('dialog[open] input'); await box.waitFor()
      await box.pressSequentially('dijkstra', { delay: 30 }); await until(() => q.locator('dialog[open] [role="option"]').count())
      const first = await q.locator('dialog[open] [role="option"]').first().textContent()
      await q.keyboard.press('ArrowDown'); await q.keyboard.press('ArrowUp'); await q.keyboard.press('Enter')
      await until(async () => !await q.locator('dialog[open]').count())
      say(new URL(q.url()).pathname !== path, `${path}: / opens the search, Enter goes to "${first.slice(0, 40)}"`)
      await q.goBack(); await q.waitForTimeout(500); await q.keyboard.press('/'); await q.locator('dialog[open] input').waitFor(); await q.keyboard.press('Escape')
      say(await until(async () => !await q.locator('dialog[open]').count()), `${path}: Escape closes it`)
      await close(q, `search on ${path}`)
    }
  },

  async set() {
    clean(); const me = past()
    const p = await open('/algorithms?view=problems'); await p.waitForSelector('.as-list .tp-line'); await until(() => p.locator('.am-star [data-on]').count().then(() => p.locator('.as-levels b').count()))
    const check = async (what, fits) => { const n = all.filter(fits).length, ok = await until(async () => (n ? await total(p) === n : await p.locator('.alg-none').count() === 1), 4000), rows = n ? await rowsOf(p) : []; say(ok && rows.every((s) => fits(bySlug.get(s))), `${what}: ${n}${ok ? '' : `, but it says ${await p.locator('.as-total b').textContent().catch(() => 'nothing')}`}`) }
    const inLevel = (...l) => (x) => l.includes(pathOf(x)), inTopic = (...t) => (x) => sectionsOf(x).some((id) => t.includes(id)), both = (...fs) => (x) => fs.every((f) => f(x))
    await check('everything', () => true)
    for (const l of LEVELS) { const text = await level(p, l.name).textContent(), rows = all.filter(inLevel(l.path)), done = rows.filter((x) => me.solved.has(x.slug)).length; say(text.replace(/,/g, '') === `${l.name}${done ? `${done}/` : ''}${rows.length}`, `${l.name} says ${text}`) }
    await level(p, 'Easy').click(); await check('easy', inLevel('easy'))
    await level(p, 'Hard').click(); await check('easy and hard', inLevel('easy', 'hard')); say(query(p).get('level') === 'easy,hard', 'both in the address')
    await p.getByRole('checkbox', { name: /^Arrays, / }).click(); await p.getByRole('checkbox', { name: /^Heaps, / }).click(); await check('of two topics', both(inLevel('easy', 'hard'), inTopic('arrays', 'heaps')))
    await p.getByRole('checkbox', { name: 'All of Trees and graphs' }).click(); const trees = ['arrays', 'heaps', ...Object.values(SECTION_BY_ID).filter((s) => s.family === 'trees' || s.family === 'graphs').map((s) => s.id)]
    say((query(p).get('section') ?? '').split(',').length > 4, `a whole shelf with one press: ${query(p).get('section')}`); void trees
    await p.getByRole('button', { name: 'Show all', exact: true }).click(); await check('Show all', () => true)
    await choose(p, 'Solved, tried or starred', /^Solved$/); await check('solved', (x) => me.solved.has(x.slug))
    await choose(p, 'Solved, tried or starred', /^Tried/); await check('tried', (x) => me.tried.has(x.slug))
    await choose(p, 'Solved, tried or starred', /^Starred$/); await check('starred', (x) => me.stars.has(x.slug))
    await choose(p, 'Solved, tried or starred', /^Not solved/); await check('not solved', (x) => !me.solved.has(x.slug))
    await choose(p, 'Solved, tried or starred', /^Solved or not/)
    await choose(p, 'Solved in a language', /Java$/); await check('solved in Java', (x) => me.solved.get(x.slug)?.langs.includes('java'))
    await choose(p, 'Solved in a language', /C\+\+$/); await check('solved in C++', () => false); await p.getByRole('button', { name: 'Show all problems' }).click(); await check('and back', () => true)
    const tag = 'two pointers'; await choose(p, 'Technique', /^Two pointers/); await check(`technique ${tag}`, (x) => x.tags.includes(tag))
    await p.getByRole('button', { name: 'Show all', exact: true }).click()
    await choose(p, 'Order', /^From easy/); await until(() => p.locator('h3.as-group', { hasText: 'Easy' }).count()); say(query(p).get('order') === 'steps', 'in the order of the levels')
    await choose(p, 'Order', /^Topics take/); await until(() => query(p).get('order') === 'turns'); await p.waitForTimeout(200)
    const sections = (await rowsOf(p)).slice(0, 12).map((s) => bySlug.get(s).section); say(new Set(sections).size === 12, 'topics take turns: twelve neighbours from twelve topics')
    await choose(p, 'Order', /^What I did last/); await until(() => query(p).get('order') === 'last'); await p.waitForTimeout(200)
    const last = (s) => Math.max(me.solved.get(s)?.at ?? 0, me.tried.get(s)?.at ?? 0, me.stars.get(s) ?? 0), times = (await rowsOf(p)).map(last); say(times.every((t, i) => !i || times[i - 1] >= t) && times[0] > 0, 'what I did last comes first')
    await choose(p, 'Order', /^Topic by topic/)
    // Pages
    await p.getByRole('navigation', { name: 'Pages', exact: true }).getByRole('button', { name: 'Page 3', exact: true }).scrollIntoViewIfNeeded(); const before = await rowsOf(p)
    await p.getByRole('navigation', { name: 'Pages', exact: true }).getByRole('button', { name: 'Page 3', exact: true }).click(); await until(() => query(p).get('page') === '3'); await p.waitForTimeout(500)
    const at = await p.evaluate(() => ({ top: document.querySelector('.as-list').getBoundingClientRect().top, focus: document.activeElement.className })), third = await rowsOf(p)
    say(!third.some((s) => before.includes(s)) && at.top > 40 && at.top < 200 && /as-list/.test(at.focus), `page 3: other rows, its top at ${Math.round(at.top)} px, the focus with it`)
    const link = p.locator('.as-list .tp-line a').nth(12); await link.scrollIntoViewIfNeeded(); const y = await p.evaluate(() => Math.round(scrollY)); await link.click(); await until(() => !/view=problems/.test(p.url())); await p.waitForTimeout(600)
    await p.goBack(); await p.waitForSelector('.as-list .tp-line'); await p.waitForTimeout(900); const back = await rowsOf(p), now = await p.evaluate(() => Math.round(scrollY))
    say(back.join() === third.join() && Math.abs(now - y) < 60, `Back from a problem: the same page, at ${now} px (was ${y})`)
    await p.evaluate(() => scrollTo(0, 0)); await level(p, 'Medium').click(); say(await until(() => query(p).get('page') === null && query(p).get('level') === 'medium'), 'another choice begins at the first page')
    await p.getByRole('checkbox', { name: /^Maths, / }).click(); await p.waitForTimeout(200)
    for (let i = 0; i < 2; i++) { await p.getByRole('button', { name: 'Surprise me' }).click(); await until(() => !/view=problems/.test(p.url())); const got = bySlug.get(new URL(p.url()).pathname.split('/').pop()); say(got && both(inLevel('medium'), inTopic('numbers'))(got) && !me.solved.has(got.slug), `surprise me: ${got?.slug}`); await p.goBack(); await p.waitForSelector('.as-list .tp-line') }
    await close(p, 'the set')
    // The sheet of a phone
    const q = await open('/algorithms?view=problems', { w: 390, h: 844 }); await q.waitForSelector('.as-list .tp-line')
    await q.getByRole('button', { name: /^Topics and filters/ }).click(); await q.waitForSelector('dialog[open]')
    await q.getByRole('checkbox', { name: /^Strings, / }).click(); await choose(q, 'Solved, tried or starred', /^Not solved/)
    const left = all.filter(both(inTopic('strings'), (x) => !me.solved.has(x.slug))).length, button = q.getByRole('button', { name: `Show ${left} problems` })
    say(await until(async () => await button.count() === 1), `the sheet says how many are left: ${left}`); await shot(q, 'sheet-390'); await button.click()
    say(await until(async () => !await q.locator('dialog[open]').count() && await total(q) === left) && /2 chosen/.test(await q.getByRole('button', { name: /^Topics and filters/ }).textContent()), 'and the list has them, the button says 2')
    await q.getByRole('button', { name: /^Topics and filters/ }).click(); await q.getByRole('button', { name: 'Clear' }).click(); await q.keyboard.press('Escape'); say(await until(async () => await total(q) === all.length), 'Clear, and Escape closes the sheet')
    await close(q, 'the sheet')
  },

  async stars() {
    clean(); const me = past(); const [one, two] = all.filter((x) => x.section === 'heaps' && !me.stars.has(x.slug))
    state.others.stars[two.slug] = 4
    const p = await open('/algorithms/problems/heaps'); const key = (x, page = p) => page.locator('.tp-line', { has: page.locator(`a[href$="/${x.slug}"]`) }).locator('.am-star button')
    await key(two).waitFor(); await until(async () => /4 stars/.test(await key(two).getAttribute('aria-label')))
    says.slow = 700; await key(two).click(); await p.waitForTimeout(80)
    say(await key(two).getAttribute('aria-pressed') === 'true' && /5 stars/.test(await key(two).getAttribute('aria-label')) && !me.stars.has(two.slug), 'a press shows at once, before the server answers')
    say(await until(async () => me.stars.has(two.slug)), 'and the server has it'); await p.waitForTimeout(300)
    for (let i = 0; i < 5; i++) await key(one).click({ delay: 10 })
    await until(async () => me.stars.has(one.slug), 9000); await p.waitForTimeout(1800); says.slow = 0
    say(me.stars.has(one.slug) && await key(one).getAttribute('aria-pressed') === 'true' && /1 star$/.test(await key(one).getAttribute('aria-label')), 'five quick presses end as the last one wanted')
    // Two people at the same moment
    const other = await open('/algorithms/problems/heaps', { key: OTHER }), third = all.filter((x) => x.section === 'heaps' && !me.stars.has(x.slug))[2]
    await key(third, other).waitFor(); await key(third).scrollIntoViewIfNeeded(); await key(third, other).scrollIntoViewIfNeeded(); await p.waitForTimeout(1500)
    await Promise.all([key(third).click(), key(third, other).click()]); await p.waitForTimeout(700)
    const numbers = [await key(third).getAttribute('aria-label'), await key(third, other).getAttribute('aria-label')]
    say(numbers.some((t) => /2 stars/.test(t)) && state.people.get(OTHER).stars.has(third.slug), `two people at once: ${numbers.map((t) => t.split(', ').pop()).join(' and ')}, the later answer has both`)
    await close(other, 'the other person')
    says.refuse = 'RATE_MINUTE'; await key(two).click(); await p.waitForSelector('.am-trouble')
    say(await key(two).getAttribute('aria-pressed') === 'true' && /5 stars/.test(await key(two).getAttribute('aria-label')), `refused: it goes back and says "${await p.locator('.am-trouble').textContent()}"`); await shot(p, 'star-refused'); delete says.refuse
    says.down = true; await key(two).click(); await until(async () => /Not saved/.test(await p.locator('.am-trouble').textContent())); say(await key(two).getAttribute('aria-pressed') === 'true', `no connection: "${await p.locator('.am-trouble').textContent()}"`); delete says.down
    await key(one).focus(); await p.keyboard.press('Space'); say(await until(async () => !me.stars.has(one.slug)), 'by the key Space')
    say(new URL(p.url()).pathname === '/algorithms/problems/heaps', 'a press never opens the problem'); await close(p, 'stars')
    // The list of them
    const q = await open('/algorithms?view=starred'); await q.waitForSelector('.am-starred .tp-line'); const order = Object.values(SECTION_BY_ID).map((s) => s.id); void order
    await until(async () => await total(q) === me.stars.size); const rows = await rowsOf(q); say(await total(q) === me.stars.size && rows.every((s) => me.stars.has(s)), `${me.stars.size} starred`)
    const groups = await q.locator('.as-list section').evaluateAll((l) => l.map((s) => [...s.querySelectorAll('.tp-line .alg-level')].map((x) => x.textContent.trim()))), step = (t) => LEVELS.findIndex((l) => l.name === t)
    say(groups.every((g) => g.every((t, i) => !i || step(g[i - 1]) <= step(t))), 'in each topic from easy to very hard')
    const gone = rows[0]; await q.locator('.tp-line .am-star button').first().click(); await until(async () => !me.stars.has(gone)); await q.waitForTimeout(200)
    say((await rowsOf(q))[0] === gone && await total(q) === me.stars.size, 'without its star it stays until the page is left, so it can be pressed again'); await q.reload(); await q.waitForSelector('.am-starred .tp-line'); await until(async () => await total(q) === me.stars.size); say(!(await rowsOf(q)).includes(gone), 'afterwards it is gone')
    await level(q, 'Hard').click(); await q.waitForTimeout(250); const hard = [...me.stars.keys()].filter((s) => pathOf(bySlug.get(s)) === 'hard'); say((await rowsOf(q)).sort().join() === hard.sort().join(), `only the ${hard.length} hard ones`)
    await close(q, 'the starred ones')
  },

  async history() {
    clean(); const me = past()
    const p = await open('/algorithms?view=history'); await p.waitForSelector('.am-run'); const n = async () => Number((await p.locator('.am-runs-top h2 span').textContent()).replace(/\D/g, ''))
    say(await n() === me.runs.length && await p.locator('.am-run').count() === 30, `${me.runs.length} runs, 30 at first`)
    await p.getByRole('button', { name: /^Older runs/ }).click(); await until(async () => await p.locator('.am-run').count() === 60); await p.getByRole('button', { name: /^Older runs/ }).click(); say(await until(async () => await p.locator('.am-run').count() === me.runs.length && !await p.getByRole('button', { name: /^Older runs/ }).count()), 'all of them after two presses, then no button')
    const filter = async (label, option, what, fits) => { await choose(p, label, option); const k = me.runs.filter(fits).length; say(await until(async () => await n() === k), `${what}: ${k}`) }
    await filter('Result', 'Wrong answer', 'wrong answers', (r) => r.verdict === 'wrong-answer'); await filter('Language', 'JavaScript', 'of them in JavaScript', (r) => r.verdict === 'wrong-answer' && r.lang === 'javascript')
    say(query(p).get('verdict') === 'wrong-answer' && query(p).get('lang') === 'js', 'the address knows it'); await filter('Result', 'Any result', 'all in JavaScript', (r) => r.lang === 'javascript'); await filter('Language', 'Any language', 'all', () => true)
    await filter('Level', /^Hard/, 'hard ones', (r) => pathOf(bySlug.get(r.slug)) === 'hard'); await filter('Level', 'Any level', 'all', () => true); await filter('Topic', 'Arrays', 'in Arrays', (r) => sectionsOf(bySlug.get(r.slug)).includes('arrays')); await filter('Topic', 'Any topic', 'all', () => true)
    // The weeks
    const box = p.locator('.am-weeks-days'), line = p.locator('.am-weeks figcaption span').first(); await box.focus(); await p.keyboard.press('ArrowLeft'); const today = await line.textContent(); await p.keyboard.press('ArrowUp'); say(/: (\d+ runs?, \d+ accepted|nothing)/.test(today) && await line.textContent() !== today, `arrow keys go through the days: "${today}"`)
    await box.locator('i').nth(30).hover(); say(/^\w+ \d+ \w+: /.test(await line.textContent()) || /^\w+, \d+ \w+: /.test(await line.textContent()), `and the pointer: "${await line.textContent()}"`)
    // One run
    const run = me.runs.find((r) => r.verdict === 'wrong-answer'), row = p.locator('.am-run', { hasText: bySlug.get(run.slug).title }).first(); await row.locator('.am-run-head').click(); await row.locator('.alg-code').waitFor()
    const text = await row.textContent(); say(/It failed at A long list, a hidden test/.test(text) && text.includes(run.code) && /5 of 24 tests right/.test(text), 'opened: the failed test, the code, how many were right'); await shot(p, 'run-open')
    await row.getByRole('button', { name: 'Copy' }).click(); await until(() => row.getByRole('button', { name: 'Copied' }).count()); say(await p.evaluate(() => navigator.clipboard.readText()) === run.code, 'Copy')
    await row.getByRole('button', { name: 'Open in the editor' }).click(); await until(() => p.url().includes(`/algorithms/${run.slug}?lang=js`)); await p.waitForSelector('.am-history', { state: 'detached' }); const typed = p.locator('textarea[aria-description^="Tab indents"]'); say(run.lang === 'javascript' && await until(async () => await typed.inputValue({ timeout: 500 }) === run.code), 'the code stands in the editor of its problem, in its language')
    await p.goBack(); await p.waitForSelector('.am-run'); await p.waitForTimeout(700); const again = p.locator('.am-run', { hasText: bySlug.get(run.slug).title }).first(); await again.locator('.am-run-head').click(); await again.getByRole('button', { name: 'Delete' }).click(); say(me.runs.some((r) => r.id === run.id), 'one press on Delete deletes nothing'); await again.getByRole('button', { name: 'Really delete it' }).click()
    say(await until(async () => !me.runs.some((r) => r.id === run.id) && await n() === me.runs.length), 'the second one does')
    await p.getByRole('link', { name: /^\d+ solved$/ }).click(); await p.waitForSelector('.as-list .tp-line'); say(query(p).get('state') === 'solved' && await until(async () => await total(p) === me.solved.size), 'the number of solved ones leads to them'); await p.goBack(); await p.waitForSelector('.am-run')
    // All of it
    await p.getByRole('button', { name: 'Delete' }).first().click(); await p.waitForSelector('dialog[open]'); await p.waitForTimeout(300); await shot(p, 'delete-all'); await p.getByRole('button', { name: 'Keep everything' }).click(); say(me.runs.length > 0 && !await p.locator('dialog[open]').count(), 'Keep everything')
    await p.getByRole('button', { name: 'Delete' }).first().click(); says.down = true; await p.getByRole('button', { name: 'Delete for good' }).click(); await p.locator('dialog[open] [role="alert"]').waitFor(); say(me.runs.length > 0, `no connection: "${await p.locator('dialog[open] [role="alert"]').textContent()}"`); delete says.down
    await p.getByRole('checkbox', { name: /^Solved marks/ }).click(); await p.getByRole('button', { name: 'Delete for good' }).click(); say(await until(async () => !me.runs.length && !me.solved.size && me.stars.size === 30), 'runs and marks are deleted, the stars stay')
    await until(async () => /Nothing yet/.test(await p.locator('.am-runs').textContent())); say(/Nothing yet/.test(await p.locator('.am-runs').textContent()) && !await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('algo-progress') ?? '{}').solved ?? {}).length), 'and the browser has forgotten them too'); await p.reload(); await p.waitForSelector('.am-none'); await p.waitForTimeout(800); say(!me.solved.size, 'they don’t come back after a reload')
    await close(p, 'history')
  },

  // Each state says what it is.
  async states() {
    clean()
    const nobody = await open('/algorithms?view=starred', { key: null }); await nobody.waitForSelector('.am-none'); say(/Nothing starred yet/.test(await nobody.locator('.am-none').textContent()), 'a new visitor: nothing starred yet'); await shot(nobody, 'none-starred')
    await nobody.getByRole('tab', { name: /^History/ }).click(); await nobody.waitForSelector('.am-runs .am-none'); say(/Nothing yet/.test(await nobody.locator('.am-runs').textContent()) && !await nobody.locator('.am-filters').count(), 'no runs yet, and no filters for them'); await shot(nobody, 'none-history')
    say(!state.heard.some((h) => h.path !== '/counts'), 'for somebody new only the numbers of all are asked for'); await close(nobody, 'a new visitor')
    // Solved before there was a server for it
    const before = all.slice(3, 15).map((x) => x.slug), guest = await open('/algorithms', { key: null, store: { 'algo-progress': JSON.stringify({ solved: Object.fromEntries(before.map((s, i) => [s, Date.now() - i * DAY])), last: null }) } })
    say(await until(async () => [...people.values()].some((x) => x.solved.size === before.length), 9000), `${before.length} problems solved before this release are taken along`); await close(guest, 'solved before')
    // An older server
    clean(); says.old = true; const old = await open('/algorithms', { store: { 'algo-progress': JSON.stringify({ solved: { [all.find((x) => x.section === 'arrays').slug]: Date.now() } }) } }); await until(async () => await old.getByRole('tab').count() === 3); say(await old.getByRole('tab').count() === 3, 'an older server: three views, as before'); await shot(old, 'old-hub')
    await old.getByRole('tab', { name: /^Problems/ }).click(); await old.waitForSelector('.tp-line'); await old.waitForTimeout(400); say(!await old.locator('.am-star').count() && await old.locator('.alg-mark[data-done], .tp-line [data-done]').count() >= 1, 'no stars, the solved mark is there'); await shot(old, 'old-set')
    await old.goto(`${BASE}/algorithms?view=history`); await old.waitForSelector('.am-history'); await until(async () => /can’t be kept/.test(await old.locator('.am-runs').textContent())); say(/can’t be kept/.test(await old.locator('.am-runs').textContent()), 'the address of the history says so')
    const asked = state.heard.length; await old.waitForTimeout(1500); say(state.heard.length === asked, `it is not asked again (${state.heard.map((h) => h.path).join(', ')})`)
    // What is asked with cookies at the same time as the numbers is hidden by the browser, which writes that down. The numbers themselves have to come through
    old.errors = old.errors.filter((e) => !/\/api\/algo\/(mine|runs)\b.*blocked by CORS/.test(e)); await close(old, 'an older server')
    // No connection
    clean(); past(); says.down = true; const away = await open('/algorithms?view=history'); await until(() => away.getByRole('button', { name: 'Try again' }).count()); say(await away.getByRole('button', { name: 'Try again' }).count() === 1, `no connection: "${(await away.locator('.am-none').textContent()).replace('Try again', '').trim()}"`); await shot(away, 'away-history')
    delete says.down; await away.getByRole('button', { name: 'Try again' }).click(); await away.waitForSelector('.am-run'); say(true, 'Try again brings them'); await close(away, 'no connection')
    says.down = true; const stars = await open('/algorithms?view=starred'); await until(() => stars.getByRole('button', { name: 'Try again' }).count()); delete says.down; await stars.getByRole('button', { name: 'Try again' }).click(); await stars.waitForSelector('.am-starred .tp-line'); say(true, 'the same for the starred ones'); await close(stars, 'starred without a connection')
    // Slow
    says.slow = 2500; const slow = await open('/algorithms?view=history'); await slow.waitForSelector('.am-runs [aria-label="Loading your runs"]'); say(true, 'a slow server: it says that it loads'); await slow.waitForSelector('.am-run'); await close(slow, 'a slow server'); delete says.slow
  },

  async topic() {
    clean(); const me = past(), mine = all.filter((x) => sectionsOf(x).includes('graph-search'))
    const p = await open('/algorithms/problems/graph-search'); await p.waitForSelector('.tp-line'); await until(() => p.locator('.as-levels b').count())
    const heads = await p.locator('.tp-parts h2').allTextContents(); say(heads.map((h) => LEVELS.findIndex((l) => h.startsWith(l.name))).every((x, i, l) => x >= 0 && (!i || l[i - 1] < x)), `the levels in their order: ${heads.join(', ')}`)
    for (const l of LEVELS) { const rows = mine.filter((x) => pathOf(x) === l.path), done = rows.filter((x) => me.solved.has(x.slug)).length, text = await level(p, l.name).textContent(); say(text === `${l.name}${done ? `${done}/` : ''}${rows.length}`, `${l.name} says ${text}`) }
    const slugs = () => p.locator('.tp-parts .tp-line a').evaluateAll((l) => l.map((a) => a.getAttribute('href').split('/').pop()))
    for (let i = 0; i < 4 && await p.locator('.tp-rest').count(); i++) { await p.locator('.tp-rest').first().click(); await p.waitForTimeout(120) }
    say((await slugs()).length === mine.length && await p.evaluate(() => document.activeElement.classList.contains('tp-row')), `Show all: ${mine.length}, the focus on the first that came`)
    await level(p, 'Easy').click(); await p.waitForTimeout(150); say((await slugs()).length === mine.filter((x) => x.level === 'easy').length && query(p).get('level') === 'easy', 'only easy ones')
    await level(p, 'Easy').click(); await level(p, 'Hard').click(); await p.waitForTimeout(150); say((await slugs()).every((s) => bySlug.get(s).level === 'hard'), 'only hard ones'); await level(p, 'Hard').click()
    const part = p.getByRole('radio').nth(3), name = await part.textContent(); await part.click(); await p.waitForTimeout(150); const shown = await slugs(), n = Number(/\d+$/.exec(name)?.[0]); say(shown.length === n && await p.locator('.tp-part-about').count() === 1, `the part ${name}: ${shown.length}, with its sentence`)
    await level(p, 'Very hard').click(); await p.waitForTimeout(150); if (await p.locator('.tp-none').count()) { await p.getByRole('button', { name: 'Show all levels' }).click(); await p.waitForTimeout(150); say((await slugs()).length === n, 'nothing of this level: a way back to all') } else await level(p, 'Very hard').click()
    await p.goBack(); await p.waitForTimeout(400); say(query(p).get('part') === null && await p.locator('.as-levels').count() === 1, 'Back leads to all parts'); await close(p, 'a topic')
  },

  async player() {
    clean(); past(); const p = await open('/player'); await p.waitForSelector('.am-player .am-run'); say(await p.locator('.am-player .am-run').count() === 3 && await p.locator('.am-player .am-bars li').count() > 2, 'on /player: the levels, the weeks, three runs'); await p.locator('.am-player').scrollIntoViewIfNeeded(); await p.waitForTimeout(500); await shot(p, 'player')
    await p.locator('.am-player .am-run-head').first().click(); await p.waitForSelector('.am-open .alg-row'); say(await p.locator('.am-open .alg-row').first().evaluate((e) => getComputedStyle(e).display) === 'grid' && !(await bare(p)).length, 'a run opens there with its code, each line beside its number'); await shot(p, 'player-run')
    await p.getByRole('link', { name: 'All of your history' }).click(); await p.waitForSelector('.am-history'); say(query(p).get('view') === 'history', 'and the way to all of it'); await close(p, '/player')
    clean(); const q = await open('/player', { key: null }); await q.waitForSelector('.pl-progress'); await q.waitForTimeout(2500); say(!await q.locator('.am-player').count(), 'nothing of it for somebody who never solved one'); await close(q, '/player of somebody new')
  },

  // Every view in five widths and on a phone on its side, in both themes: nothing wider than the page, all in one line with the
  // heading, and for a finger nothing lower than 44 px.
  async looks() {
    clean(); past(); for (let i = 0; i < 400; i++) state.others.stars[all[(i * 7) % all.length].slug] = 1 + (i * i) % 1300
    const views = { hub: '/algorithms', set: '/algorithms?view=problems', starred: '/algorithms?view=starred', history: '/algorithms?view=history', found: '/algorithms?q=tree', topic: '/algorithms/problems/graph-search', player: '/player' }
    for (const [w, h] of [[320, 640], [390, 844], [844, 390], [768, 1024], [1366, 768], [1920, 1080]]) for (const theme of ['dark', 'light']) {
      const wrong = []
      for (const [name, path] of Object.entries(views)) {
        const p = await open(path, { w, h, theme, still: w === 768 }); await ready(p); await p.waitForSelector({ hub: '.tp-hub-topic', set: '.tp-line', starred: '.tp-line', history: '.am-run', found: '.tp-hub-hit', topic: '.tp-line', player: '.am-player .am-run' }[name]); await p.waitForTimeout(name === 'hub' ? 900 : 700)
        const is = await p.evaluate(([touch]) => {
          const mine = '.as-set, .am-history, .am-starred, .am-player, .tp-page, .tp-hub-bar, .tp-hub-look', out = { over: document.documentElement.scrollWidth - innerWidth, low: [], cut: [] }
          for (const el of document.querySelectorAll(mine)) for (const b of el.querySelectorAll('button, a, .ant-select')) {
            const r = b.getBoundingClientRect(); if (!r.width || getComputedStyle(b).visibility === 'hidden' || b.closest('.sr-only')) continue
            if (touch && r.height < 43.5 && !b.closest('p, h3, .as-total') && !b.matches('.ant-select *')) out.low.push(`${b.className.toString().slice(0, 20)} "${b.textContent.slice(0, 20)}" ${Math.round(r.height)}`)
            if (r.right > innerWidth + 0.5 || r.left < -0.5) out.cut.push(b.textContent.slice(0, 20))
            for (const t of b.querySelectorAll('span, b, small, code')) { const x = t.getBoundingClientRect(); if (x.width && getComputedStyle(t).overflow === 'visible' && !t.closest('.sr-only, .am-star, .rail') && x.right > r.right + 1) out.cut.push(`${t.textContent.slice(0, 24)} out of its button`) }
          }
          return out
        }, [w < 900])
        const none = await bare(p); if (none.length) wrong.push(`${name}: no style for ${none.join(', ')}`)
        if (h < 480 && name !== 'topic' && name !== 'player') { const low = await p.locator('.tp-hub-bar').evaluate((e) => e.getBoundingClientRect().bottom); if (low > h * 0.72) wrong.push(`${name}: search and views end at ${Math.round(low)} of ${h} px`) }
        if (is.over > 0) wrong.push(`${name} is ${is.over} px wider than the window`)
        if (is.low.length) wrong.push(`${name}: low ${[...new Set(is.low)].slice(0, 4).join(' | ')}`)
        if (is.cut.length) wrong.push(`${name}: cut ${[...new Set(is.cut)].slice(0, 4).join(' | ')}`)
        await shot(p, `${name}-${w}-${theme}`); await close(p, `${name} at ${w} ${theme}`)
      }
      say(!wrong.length, `${w} px, ${theme}${wrong.length ? `: ${wrong.join('; ')}` : ''}`)
    }
  },
}

for (const [name, part] of Object.entries(PARTS)) {
  if (wanted.length && !wanted.includes(name)) continue
  console.log(`\n${name}`)
  try { await part() } catch (e) { say(false, `${name} stopped: ${e.message.split('\n').slice(0, 3).join(' ')}\n      ${e.stack.split('\n').find((l) => l.includes('test-algo-hub-browser'))?.trim() ?? ''}`) }
}
await browser.close(); server.close()
console.log(bad ? `\n${bad} wrong` : '\nAll right.')
process.exit(bad ? 1 : 0)
