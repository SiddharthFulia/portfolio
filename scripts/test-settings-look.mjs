// Clicks through Settings → Overview, Storage, Visualize, Database and Cloudinary in Chrome, with
// a server that only pretends (scripts/settings-look/stand-in.mjs): full, with one of everything,
// empty, slow and broken. Nothing real is touched.
//
//   VITE_BE_URL=http://localhost:3171 npm run build && node scripts/test-settings-look.mjs [dist]
//   ONLY='database|at 390' …   only the parts with such a word in their name
//   SHOTS=some/folder …   also pictures
//   PORT=3170         the page; the stand-ins take the three ports after it, or LANES=1 or 2 of them
//   BUILT=http://localhost:4199   the address of the API in that build, if it is another one than port 3171
//   SERVED=1          the page is there already, for example from npm run dev
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { standIn } from './settings-look/stand-in.mjs'

const PORT = Number(process.env.PORT || 3170), BUILT = process.env.BUILT || 'http://localhost:3171', SHOTS = process.env.SHOTS, ONLY = process.env.ONLY
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
const host = !process.env.SERVED && spawn(process.execPath, [fileURLToPath(new URL('./host.mjs', import.meta.url)), process.argv[2] || 'dist', String(PORT)], { stdio: 'ignore' })
const browser = await chromium.launch({ channel: 'chrome' })
const wrong = []
let good = 0
/** Every button that could be pressed, and those that were. Numbers don't count, and the same button of many rows is one,
    also the head of a column in a table of the database. The copied code of the Lab has a test of its own. */
const there = new Set(), pressed = new Set(), plainly = (name) => name.replace(/\s+/g, ' ').replace(/\d[\d,.]*/g, 'n').trim()
const keepBook = () => {
  const mine = '.hs button, .hs [role=radio], .cr-dock button, .ant-modal button', nameOf = (b) => (b.closest('[role=option]') ? 'a table of the list' : b.classList.contains('ov-table') ? 'a table of the overview' : /^Empty \w+_/.test(b.ariaLabel) ? 'empty a queue' : b.closest('.db-rows th, .db-result th') ? 'a column of a table' : /^Copy: |^Copied$/.test(b.ariaLabel || b.innerText) ? 'copy the SQL' : b.getAttribute('aria-label') || b.innerText || b.title)
  const ours = () => /^(overview|storage|visualize|database|cloudinary)$/.test(new URLSearchParams(location.search).get('tab') ?? 'overview') // the others have tests of their own
  setInterval(() => ours() && window.booked([...document.querySelectorAll(mine)].filter((b) => !b.disabled && !b.closest('.glass-surface, .lc') && !/^(Week of|\d+ weeks)/.test(b.ariaLabel || b.innerText) && !b.classList.contains('ant-btn-loading') && b.checkVisibility()).map(nameOf), null), 300)
  document.addEventListener('click', (e) => { const b = ours() && e.target.closest?.(mine); if (b) window.booked([nameOf(b)], nameOf(b)) }, true)
}
const tell = (api, body) => fetch(`http://localhost:${api}/__set`, { method: 'POST', body: JSON.stringify(body) })

async function open(api, name, { set = {}, tab = 'overview', more = '', size = [1366, 768], theme = 'dark', ...context } = {}) {
  await tell(api, { fresh: true, ...set })
  const [width, height] = size, phone = width < 800
  const c = await browser.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone, colorScheme: theme, permissions: ['clipboard-read', 'clipboard-write'], ...context })
  await c.addInitScript((t) => { if (!localStorage.getItem('put')) { localStorage.setItem('put', '1'); localStorage.setItem('sid-theme', t); localStorage.setItem('sid-vault-token', 'stand-in') } }, theme)
  await c.addInitScript(() => { let text = ''; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (x) => { text = String(x) }, readText: async () => text } }) }) // three pages at once would share the real one
  await c.exposeFunction('booked', (names, hit) => { for (const n of names) if (n) there.add(plainly(n)); if (hit) pressed.add(plainly(hit)) }); await c.addInitScript(keepBook)
  await c.route((u) => u.hostname !== 'localhost', (r) => r.abort())
  if (BUILT !== `http://localhost:${api}`) await c.route(`${BUILT}/**`, (r) => r.continue({ url: r.request().url().replace(BUILT, `http://localhost:${api}`) }))
  const page = await c.newPage(), errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|CORS policy|is deprecated/.test(m.text())) errors.push(m.text().slice(0, 240)) })
  const t = {
    page, context: c, errors, width,
    set: (body) => tell(api, body),
    asked: async (what) => (await (await fetch(`http://localhost:${api}/__asked`)).json()).data.filter((a) => !what || a.at.includes(what)),
    ok: (what, yes, extra = '') => { if (yes) good += 1; else { wrong.push(`${name}: ${what} ${extra}`); console.log(`FAIL  ${name}: ${what}  ${extra}`) } },
    pic: async (as) => SHOTS && (await wait(450), page.screenshot({ path: `${SHOTS}/${name.replace(/\W+/g, '-')}-${as}-${width}-${theme}.png` })),
    button: (label, exact = true) => page.getByRole('button', { name: label, exact }),
    choose: (label) => page.getByRole('radio', { name: label, exact: true }).click(),
    region: (label) => page.getByRole('region', { name: label }),
    dialog: page.locator('.ant-modal-confirm'), dock: page.locator('.cr-dock'),
    /** The box of the vault. */
    box: page.locator('.ant-modal').filter({ hasText: 'Unlock the Vault' }),
    shut: async () => { await t.box.getByRole('button', { name: 'Close' }).click(); await t.until('the box goes', async () => !await t.box.isVisible()) },
    staysShut: async (ms) => { for (const end = Date.now() + ms; Date.now() < end; await wait(100)) if (await t.box.isVisible()) return false; return true },
    type: async (password) => { await t.box.getByPlaceholder('Vault password').fill(password); await t.box.getByRole('button', { name: 'Unlock' }).click() },
    sees: async (what, text, ms = 15_000) => { const seen = await page.getByText(text).first().waitFor({ timeout: ms }).then(() => true, () => false); t.ok(what, seen, seen ? '' : `no "${text}"`); return seen },
    until: async (what, test, ms = 8000) => { const end = Date.now() + ms; let yes; while (!(yes = await test().catch(() => false)) && Date.now() < end) await wait(100); t.ok(what, yes); return yes },
    /** The first column of a table, from top to bottom. */
    column: (label, n = 0) => page.getByRole('table', { name: label }).locator('tbody tr:not(.tb-more)').evaluateAll((rows, i) => rows.map((r) => r.children[i].innerText.trim()), n),
    /** Room for a finger, nothing wider than the page, and every panel as wide as the row of tabs. */
    fits: async (where) => {
      // A tab slides in, and on a busy PC its first picture can be a while in coming: until then nothing seems to move.
      await Promise.race([wait(5000), page.evaluate(() => Promise.allSettled(document.getAnimations().filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime)).map((a) => a.finished)).then(() => null))])
      const left = () => page.evaluate(() => [...document.querySelectorAll('.hs > *')].map((e) => e.getBoundingClientRect().left).join())
      for (let was = null, now = await left(), i = 0; was !== now && i < 20; i++) { was = now; await wait(300); now = await left() }
      const small = await page.evaluate((touch) => [...document.querySelectorAll(`.hs button, .cr-dock button, .ant-modal button, .hs summary${touch ? ', .hs .ant-select, .hs .ant-input-affix-wrapper, .hs .ant-input-number' : ''}`)].filter((b) => b.checkVisibility() && !b.closest('.glass-surface, .ant-input-number-actions, .rail-more, [aria-label^="Week of"]') && !b.classList.contains('sr-only')).map((b) => [b, b.getBoundingClientRect()]).filter(([b, r]) => r.width && (r.height < 43.5 || (b.matches('button') && !b.closest('th') && r.width < 43.5))).map(([b, r]) => `${b.ariaLabel || b.innerText || b.className} ${Math.round(r.width)}x${Math.round(r.height)}`), width < 800)
      t.ok(`${where}: room for a finger`, !small.length, small.slice(0, 4).join(', '))
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); t.ok(`${where}: nothing is wider than the page`, over <= 0, `${over} px`)
      const edges = await page.evaluate(() => {
        const tabs = document.querySelector('[role=tablist]').closest('.rail, [class*=rail]')?.getBoundingClientRect(), edge = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)] }
        const all = [...document.querySelectorAll('.hs:not(.hs-over)')].filter((e) => e.checkVisibility()).flatMap((e) => [...e.children]).filter((e) => e.getBoundingClientRect().width > 0).map(edge), left = Math.min(...all.map((e) => e[0])), right = Math.max(...all.map((e) => e[1]))
        return { left, right, tabs: tabs && [Math.round(tabs.left), Math.round(tabs.right)], width: document.documentElement.clientWidth }
      })
      t.ok(`${where}: the panels keep the width of the page`, edges.left >= 11 && edges.width - edges.right >= 11 && Math.abs(edges.left - (edges.width - edges.right)) <= 1 && (!edges.tabs || Math.abs(edges.tabs[0] - edges.left) <= 2), JSON.stringify(edges))
      const out = await page.evaluate(() => [...document.querySelectorAll('.hs-panel *, .hs-over *')].filter((e) => e.checkVisibility() && e.childElementCount === 0 && e.textContent.trim() && !e.closest('.sr-only, thead, .tb-scroll, .rail, svg, [class*=rail]')).filter((e) => { const r = e.getBoundingClientRect(), box = e.closest('.hs-panel, .hs-over').getBoundingClientRect(); return r.width && (r.right > box.right + 1 || r.left < box.left - 1) }).map((e) => e.textContent.slice(0, 40)))
      t.ok(`${where}: no text runs out of its panel`, !out.length, out.slice(0, 3).join(' | '))
    },
  }
  await page.goto(`http://localhost:${PORT}/settings${tab === 'overview' ? '' : `?tab=${tab}`}${more}`, { timeout: 60_000 })
  return t
}
const numbers = (list) => list.map((x) => Number(x.replace(/[^\d.]/g, ''))), falls = (n) => n.every((x, i) => !i || n[i - 1] >= x), rises = (n) => falls([...n].reverse())
const sorted = (list) => [...list].sort(new Intl.Collator('en', { numeric: true, sensitivity: 'base' }).compare).join() === list.join()

const PARTS = {
  async overview(t) {
    await t.sees('the memory', '% of the memory in use'); await t.sees('the database', /^942 MB with/); await t.sees('the workers', '2 of 4 are running'); await t.sees('what a worker is', 'Machine learning'); t.ok('a worker says when', (await t.column('Workers', 2)).join() === 'just now,just now,4 h ago,12 days ago', (await t.column('Workers', 2)).join())
    const db = t.page.getByRole('table', { name: 'Tables of the database' }); t.ok('all tables, the largest first', (await t.column('Tables of the database')).length > 40 && falls(numbers(await t.column('Tables of the database', 2))))
    await db.getByRole('button', { name: 'Rows' }).click(); t.ok('the smallest first', rises(numbers(await t.column('Tables of the database', 2)))); t.ok('said to screen readers', await db.getByRole('columnheader', { name: 'Rows' }).getAttribute('aria-sort') === 'ascending')
    await db.getByRole('button', { name: 'Table', exact: true }).click(); t.ok('by name', sorted(await t.column('Tables of the database'))); await db.getByRole('button', { name: 'Table', exact: true }).click(); t.ok('by name, backwards', sorted((await t.column('Tables of the database')).reverse()))
    const scroll = db.locator('xpath=..'), top = () => db.locator('thead th').first().evaluate((e) => Math.round(e.getBoundingClientRect().top)), before = await top(); await scroll.evaluate((e) => { e.scrollTop = 400 }); await wait(200); t.ok('the head stays', Math.abs(await top() - before) < 2, `${before} ${await top()}`)
    const pc = t.page.getByRole('table', { name: 'Workers' }); for (const head of ['Program', 'State', 'Last seen']) await pc.getByRole('button', { name: head }).click(); t.ok('the last one seen is first', (await t.column('Workers', 2))[3] === '12 days ago')
    await pc.getByRole('button', { name: 'Details' }).first().click(); await t.sees('the details of a worker', 'Name of the program'); const line = pc.locator('tbody tr').first(); t.ok('the row says it is open', await pc.getByRole('button', { name: 'Details' }).first().getAttribute('aria-expanded') === 'true'); await line.locator('td').first().click(); await t.until('the row itself closes them', async () => await pc.locator('.tb-more').count() === 0)
    await db.getByRole('button', { name: 'Table', exact: true }).click(); await t.button('chess_games').click(); await t.until('a table leads to its rows', async () => /tab=database/.test(t.page.url()) && await t.page.getByRole('heading', { name: 'chess_games' }).isVisible()); await t.page.goBack(); await t.sees('and back leads here', '% of the memory in use')
  },
  async 'asks as often as said'(t) {
    await t.sees('there', '% of the memory in use'); await wait(4500); const two = (await t.asked('server-stats')).map((a) => a.time), gap = (list) => Math.round((list.at(-1) - list[0]) / (list.length - 1)); t.ok('every 2 s', gap(two) > 1800 && gap(two) < 2900, `${gap(two)} ms`)
    const boxes = () => t.page.evaluate(() => [...document.querySelectorAll('.hs-panel')].map((e) => { const r = e.getBoundingClientRect(); return [r.top + scrollY, r.height].map(Math.round).join() }).join(' ')), first = await boxes(); let moved = 0; for (let i = 0; i < 12; i++) { await wait(400); if (await boxes() !== first) moved += 1 } t.ok('nothing jumps meanwhile', !moved, `${moved} times`)
    const endless = await t.page.evaluate(() => document.getAnimations().filter((a) => a.effect?.target?.closest?.('.hs') && a.effect.getTiming().iterations === Infinity).map((a) => `${a.animationName} of ${a.effect.target.className?.baseVal ?? a.effect.target.className}`)); t.ok('nothing moves for ever', !endless.length, endless.slice(0, 3).join(' | '))
    const every = t.page.getByLabel('Refresh every'); await every.fill('5'); await every.press('Tab'); await wait(300); t.ok('it is kept', await t.page.evaluate(() => localStorage.getItem('sid-settings-poll-ms')) === '5000')
    await t.page.getByLabel('Seconds or milliseconds').click(); await t.page.locator('.ant-select-item-option').filter({ hasText: /^ms$/ }).click(); t.ok('in milliseconds', await every.inputValue() === '5000', await every.inputValue()); await t.page.reload(); await t.sees('still there', '% of the memory in use'); t.ok('also after a reload', await every.inputValue() === '5', await every.inputValue())
    t.ok('only what the tab shows is asked', !(await t.asked('disk-stats')).length && !(await t.asked('activity')).length)
  },
  // This server is one from before Settings → Queues. What the overview says with a newer one: scripts/test-queues-browser.mjs.
  async 'the queues of the broker'(t) {
    const name = 'Queues of the broker', queues = t.page.getByRole('table', { name }), ask = t.page.locator('.cr-modal'), gone = () => t.until('the question goes', async () => !await ask.isVisible())
    await t.sees('they stand there', 'yt_queue'); t.ok('what waits is first', (await t.column(name)).slice(0, 4).join() === 'yt_queue,video_fast_queue,video_failed_queue,mesh_queue', (await t.column(name)).join()); await t.button('Show all 10').click(); t.ok('all of them', (await t.column(name)).length === 10); await t.fits('the queues')
    for (const [head, n, test] of [['Queue', 0, sorted], ['Waiting', 1, (x) => falls(numbers(x))], ['Programs at it', 2, (x) => falls(numbers(x.map((v) => v.replace('none', '0'))))]]) { await queues.getByRole('button', { name: head, exact: true }).click(); t.ok(`by ${head}`, test(await t.column(name, n)), (await t.column(name, n)).join()) } await t.button('Show fewer').click()
    await t.button('Empty yt_queue').click(); await t.sees('it asks first', /^All 12 messages in it will be thrown away/); await ask.getByRole('button', { name: 'Cancel' }).click(); await gone(); t.ok('nothing was thrown away', !(await t.asked('POST queues/purge')).length); await t.button('Empty yt_queue').click(); await ask.getByRole('button', { name: 'Empty it' }).click(); await gone(); await t.until('then it is empty', async () => !await t.button('Empty yt_queue').count()); t.ok('once, and only this one', (await t.asked('POST queues/purge')).map((a) => a.body.queue).join() === 'yt_queue')
  },
  async 'six workers'(t) { await t.sees('six', /^2 of 6|^3 of 6/); t.ok('each has a row', (await t.column('Workers')).length === 6); t.ok('one was never seen', (await t.column('Workers', 2)).includes('never')); await t.set({ workers: 1 }); await t.sees('one', 'It is running'); await t.fits('one') },
  async 'overview with one'(t) { await t.sees('one table', /with 1 row in 1 table/); await t.sees('one worker', 'It is running'); await t.fits('one'); await t.pic('all') },
  async 'overview without anything'(t) { await t.sees('no tables', 'The database has no tables.'); await t.sees('no worker', 'No worker has reported yet.'); await t.fits('nothing'); await t.pic('all') },
  async 'overview, broken'(t) {
    await t.sees('the rest is there', '% of the memory in use'); await t.sees('the database isn\'t', 'The numbers of the database didn\'t come'); t.ok('a silent one still waits', await t.region('Workers').locator('.al-bar').count() > 0); await t.pic('all')
    await t.set({ fail: [], silent: [] }); await t.sees('it comes back by itself', /^942 MB with/); await t.set({ fail: ['db-stats'] }); await wait(2600); t.ok('what was there stays', await t.page.getByText(/^942 MB with/).isVisible())
  },
  async storage(t) {
    await t.sees('the disk', 'In total'); await t.sees('places', '10.75 GB in 6 places'); await t.sees('rows', 'Rows in the database'); const places = t.page.getByRole('table', { name: 'What belongs to the site' })
    t.ok('the largest first', (await t.column('What belongs to the site'))[0].startsWith('YouTube')); await places.getByRole('button', { name: 'Size' }).click(); t.ok('the smallest first', (await t.column('What belongs to the site'))[5].startsWith('YouTube')); await places.getByRole('button', { name: 'Files' }).click(); t.ok('by files', falls(numbers(await t.column('What belongs to the site', 2)))); await places.getByRole('button', { name: 'What' }).click(); t.ok('by name', (await t.column('What belongs to the site'))[0].startsWith('Combined'))
    const rows = t.page.getByRole('table', { name: 'Rows in the database' }); for (const [name, n, test] of [['What', 0, sorted], ['Rows', 1, (x) => falls(numbers(x))]]) { await rows.getByRole('button', { name }).click(); t.ok(`rows by ${name}`, test(await t.column('Rows in the database', n))) }
    await t.button('Measure the disk').click(); await t.until('it is measured', async () => (await t.asked('POST disk-stats/measure')).length === 1); await t.fits('storage')
  },
  async 'storage without anything'(t) { await t.sees('zero', '0 bytes in 6 places'); await t.fits('nothing'); await t.pic('all'); await t.set({ noDisk: true }); await t.sees('a server that can\'t say it', 'This server can\'t say how full its disk is') },
  async 'storage, broken'(t) { await t.sees('said', 'The numbers of the disk didn\'t come'); await t.pic('all'); await t.set({ fail: [] }); await t.sees('and back', 'In total') },
  async visualize(t) {
    await t.sees('how much', /new$/); await t.sees('by kind', 'By kind'); t.ok('14 days', (await t.asked('activity')).every((a) => /days=14/.test(a.at)))
    for (const [label, n] of [['7 days', 7], ['30 days', 30], ['14 days', 14]]) { await t.choose(label); await t.until(`${label} are asked for`, async () => (await t.asked(`activity?days=${n}`)).length > 0 && await t.page.getByText(`new in ${n} days`).or(t.page.getByText(`in ${n} days,`)).first().isVisible()); t.ok(`${label} in the address`, n === 14 ? !/days=/.test(t.page.url()) : t.page.url().includes(`days=${n}`)) }
    const slider = t.page.getByRole('slider', { name: 'What was new in the last 14 days' }), total = numbers([await t.region('Activity').locator('.hs-hero').innerText()])[0]; t.ok('the sum is that of the rows', numbers(await t.column('What was new', 3)).reduce((a, b) => a + b, 0) === total)
    await slider.focus(); await t.page.keyboard.press('ArrowLeft'); t.ok('a day says what it was', /new: .+ and \d+ more|new on .+: /.test(await slider.getAttribute('aria-valuetext')), await slider.getAttribute('aria-valuetext'))
    const kinds = t.page.getByRole('table', { name: 'What was new' }); for (const [head, n, test] of [['New', 3, (x) => rises(numbers(x))], ['What', 0, sorted], ['Last', 2, () => true]]) { await kinds.getByRole('button', { name: head, exact: true }).click(); t.ok(`by ${head}`, test(await t.column('What was new', n))) }
    await kinds.getByRole('button', { name: 'Details' }).first().click(); await t.until('a kind has its own days', () => t.page.getByRole('slider').nth(1).isVisible()); await t.pic('kind')
    const last = t.page.getByRole('table', { name: 'The last meshes' }); for (const head of ['State', 'Engine', 'Size', 'Asked for']) await last.getByRole('button', { name: head }).click(); await last.getByRole('button', { name: 'Details' }).first().click(); await t.sees('a mesh in full', 'Number of the job'); await t.fits('visualize')
    const at = (await t.asked('activity?days=14')).slice(-2).map((a) => a.time); await wait(Math.max(0, 5600 - (Date.now() - at[1]))); const now = (await t.asked('activity')).map((a) => a.time); t.ok('never more often than every 5 s', now.at(-1) - now.at(-2) > 4500, `${now.at(-1) - now.at(-2)} ms`); t.ok('what was opened stays open', await last.locator('.tb-more').count() === 1)
  },
  async 'visualize with one'(t) { await t.sees('one kind', 'Waiting videos'); await t.sees('one mesh', 'The last one'); await t.fits('one'); await t.pic('all') },
  async 'visualize without anything'(t) { await t.sees('said', 'Nothing new in the last 14 days'); await t.sees('no mesh', 'No mesh was made yet.'); await t.fits('nothing'); await t.pic('all') },
  async 'visualize, broken'(t) { await t.sees('said', 'The server doesn\'t answer'); await t.pic('all'); await t.set({ fail: [] }); await t.button('Try again').click(); await t.sees('and back', 'By kind'); await t.set({ fail: ['activity'] }); await t.sees('the numbers from before', 'These are the numbers from before.') },
  async 'visualize, slow'(t) { await t.sees('there', 'By kind'); await t.set({ slow: 1500 }); await t.choose('30 days'); await wait(200); await t.choose('7 days'); await wait(3600); t.ok('only the last choice counts', await t.page.getByText('in 7 days,').first().isVisible() && !await t.page.getByText('in 30 days,').count()) },
  async database(t) {
    const list = t.page.getByRole('listbox', { name: 'Tables' }), rows = (n) => t.page.getByRole('table', { name: `Rows of ${n}` })
    await t.until('the largest is chosen', () => rows('api_metrics').isVisible()); const top = await list.getByRole('option').first().innerText(); t.ok('the largest first', top.trim().startsWith('api_metrics'), JSON.stringify(top)); await t.sees('how far it goes', 'Only the first 100,000 can be looked at. Sort the other way round for the last ones.')
    t.ok('a long table is sorted by its key only', await rows('api_metrics').locator('th button').count() === 1 && await rows('api_metrics').getByTitle('This table is too long').count() > 5)
    await t.page.getByLabel('Find a table').fill('chess_g'); t.ok('the search', await list.getByRole('option').count() === 1); await t.page.getByLabel('Find a table').fill('zzz'); await t.sees('no such table', 'No table has "zzz" in its name.'); await t.page.getByLabel('Find a table').fill('')
    await list.getByRole('option').first().focus(); await t.page.keyboard.press('ArrowDown'); await t.page.keyboard.press('Enter'); await t.until('by the arrow keys', () => rows('chess_puzzles').isVisible())
    await list.getByRole('option', { name: /^videos / }).click(); await t.until('by a press', () => rows('videos').isVisible()); t.ok('the address has no name in it', !/videos/.test(t.page.url())); await t.page.reload(); await t.until('kept over a reload', () => rows('videos').isVisible())
    await t.sees('which rows', '1 to 50'); await t.button('Next page').click(); await t.sees('the next', '51 to 100'); await t.button('Last page').click(); await t.sees('the last', '401 to 412'); await t.button('Page before').click(); await t.sees('the one before', '351 to 400'); await t.button('First page').click(); await t.sees('the first', '1 to 50')
    const field = t.page.getByRole('spinbutton', { name: 'Page' }); await field.fill('3'); await field.press('Enter'); await t.sees('a page by its number', '101 to 150')
    await t.page.getByLabel('How many rows on a page').click(); await t.page.locator('.ant-select-item-option').filter({ hasText: '100 a page' }).click(); await t.sees('a larger page begins at the first', '1 to 100'); t.ok('so many were asked for', (await t.asked('db/tables/videos?')).at(-1).at.includes('limit=100&offset=0'))
    const head = (name) => rows('videos').getByRole('button', { name, exact: true }); await head('bytes').click(); await t.until('sorted, the largest first', async () => (await t.asked('order=desc&orderBy=bytes')).length === 1); await head('bytes').click(); await t.until('then the other way', async () => (await t.asked('orderBy=bytes')).length === 2); await wait(400); t.ok('the head shows it', await rows('videos').locator('th[aria-sort=ascending]').innerText() === 'bytes')
    await t.page.getByLabel('Find in these 100 rows').fill('lighthouse'); await wait(300); const found = await rows('videos').locator('tbody tr').count(); t.ok('a search in the rows', found > 0 && found < 60, `${found}`); await t.page.getByLabel('Find in these 100 rows').fill('nowhere at all'); await t.sees('nothing found', 'None of these rows has it'); await t.page.getByLabel('Find in these 100 rows').fill('')
    const asked = (await t.asked('db/tables/videos?')).length; await t.button('Refresh the rows').click(); await t.until('asked again', async () => (await t.asked('db/tables/videos?')).length === asked + 1)
    await rows('videos').locator('tbody td').nth(3).click(); await t.until('a press on a row opens it', () => rows('videos').locator('.tb-more').isVisible()); t.ok('with every column', await rows('videos').locator('.db-fields > div').count() === 11); await t.button('Copy the row').click(); t.ok('the row can be taken along', JSON.parse(await t.page.evaluate(() => navigator.clipboard.readText())).videoId.startsWith('vid_')); await t.page.keyboard.press('Shift+Tab'); await rows('videos').getByRole('button', { name: 'Details' }).first().click(); t.ok('and closes', await rows('videos').locator('.tb-more').count() === 0)
    await t.button('Refresh the list of tables').click(); await t.until('the list is counted anew', async () => (await t.asked('db/tables?refresh')).length === 1)
  },
  async 'database: columns'(t) { await t.sees('there', '1 to 50'); await t.page.getByRole('option', { name: /^jobs / }).click(); await t.choose('Columns'); t.ok('15 of them', (await t.column('Columns')).length === 15); for (const head of ['Column', 'Holds', 'Filled']) await t.page.getByRole('table', { name: 'Columns' }).getByRole('button', { name: head }).click(); t.ok('the key first', (await t.column('Columns'))[0] === 'videoId', (await t.column('Columns'))[0]); await t.page.getByRole('option', { name: /^videos / }).click(); await t.until('the view stays for the next table', async () => (await t.column('Columns')).length === 11); await t.choose('Rows'); await t.sees('and back', '1 to 50') },
  async 'database: in English'(t) {
    await t.sees('there', '1 to 50'); await t.page.getByRole('option', { name: /^videos / }).click(); await t.choose('Ask in English'); const ask = t.page.getByRole('textbox', { name: 'Ask about videos' }); t.ok('nothing to ask yet', await t.button('Ask').isDisabled())
    await ask.fill('How many of both for each provider?'); await t.button('Ask').click(); await t.sees('what it means', /^How many rows there are for each provider/); t.ok('only about this table', (await t.asked('POST db/ask')).at(-1).body.table === 'videos'); await t.until('as a chart', () => t.page.locator('.db-chart .recharts-bar').first().isVisible()); await t.choose('Table'); t.ok('as rows', (await t.column('Rows of the answer')).join() === 'local,worker,zsky'); await t.page.getByRole('table', { name: 'Rows of the answer' }).getByRole('button', { name: 'n', exact: true }).click(); t.ok('sorted here', falls(numbers(await t.column('Rows of the answer', 1)))); await t.page.getByRole('table', { name: 'Rows of the answer' }).getByRole('button', { name: 'provider' }).click(); await t.page.getByRole('table', { name: 'Rows of the answer' }).getByRole('button', { name: 'seconds' }).click(); await t.choose('Chart')
    for (const [q, what] of [['share', '.recharts-pie'], ['line', '.recharts-line']]) { await ask.fill(`The ${q}`); await ask.press('Control+Enter'); await t.until(`a ${q}`, () => t.page.locator(what).first().isVisible()) }
    await t.page.getByRole('button', { name: /^Copy: SELECT/ }).click(); t.ok('the SQL is copied', /GROUP BY provider$/.test(await t.page.evaluate(() => navigator.clipboard.readText())))
    await ask.fill('Delete all'); await t.button('Ask').click(); await t.sees('refused', /Disallowed keyword/); await t.sees('and why', /can't be done here/); await ask.fill('The weather'); await t.button('Ask').click(); await t.sees('no query for it', /knows nothing about the weather/); t.ok('then there is no SQL', !await t.button('Change it').count())
    await ask.fill('A list'); await t.button('Ask').click(); await t.sees('rows without a chart', '100 rows'); t.ok('no chart to choose', !await t.page.getByRole('radio', { name: 'Chart' }).count()); await t.page.getByRole('table', { name: 'Rows of the answer' }).getByRole('button', { name: 'Details' }).first().click(); await t.button('Copy the row').click()
    await t.button('Change it').click(); t.ok('it can be changed as SQL', await t.page.getByRole('textbox', { name: 'SQL' }).inputValue() === 'SELECT * FROM videos LIMIT 100'); await t.choose('Ask in English'); t.ok('the question is still there', await ask.inputValue() === 'A list')
    await t.set({ slow: 1200 }); await ask.fill('A list'); await t.button('Ask').click(); await t.page.getByRole('option', { name: /^jobs / }).click(); await wait(1800); t.ok('an answer for the table before is dropped', !await t.page.getByText('The newest rows.').count())
  },
  async 'database: SQL'(t) {
    await t.sees('there', '1 to 50'); await t.page.getByRole('option', { name: /^jobs / }).click(); await t.choose('Write SQL'); const sql = t.page.getByRole('textbox', { name: 'SQL' }); t.ok('begins with this table', await sql.inputValue() === 'SELECT * FROM jobs LIMIT 100')
    await t.button('Run').click(); await t.sees('rows', '100 rows'); t.ok('all of them', (await t.column('Rows of the answer')).length === 100)
    for (const [type, what] of [['bar', '.recharts-bar'], ['area', '.recharts-area'], ['line', '.recharts-line'], ['pie', '.recharts-pie']]) { await sql.fill(`-- chart:${type} xKey=provider yKeys=n,seconds title="By provider"\nSELECT provider, COUNT(*) AS n FROM jobs GROUP BY provider`); await sql.press('Control+Enter'); await t.until(`${type} as asked for`, () => t.page.locator(`.db-chart ${what}`).first().isVisible()) }
    t.ok('the line for the chart isn\'t sent', !(await t.asked('POST db/query')).at(-1).body.sql.includes('--')); await sql.fill('-- chart:scatter xKey=n yKeys=seconds\nSELECT n FROM jobs GROUP BY provider'); await t.button('Run').click(); await t.until('scatter', () => t.page.locator('.recharts-scatter').first().isVisible())
    await sql.fill('SELECT wrong FROM jobs'); await t.button('Run').click(); await t.sees('what is wrong', /no such column/); await sql.fill('DROP TABLE jobs'); await t.button('Run').click(); await t.sees('only questions', /Only SELECT/); await sql.fill('SELECT nothing FROM jobs'); await t.button('Run').click(); await t.sees('no rows', 'Nothing matches, the answer has no rows.')
    await t.page.getByText('With a chart').click(); await t.sees('how to get a chart', /Write a first line like this/); await t.page.getByRole('option', { name: /^videos / }).click(); t.ok('the next table begins anew', await sql.inputValue() === 'SELECT * FROM videos LIMIT 100' && !await t.page.locator('.db-result').count())
  },
  async 'database with one'(t) { await t.sees('one table', '1 table'); await t.sees('one row', /^1 row$/); await t.fits('one'); await t.pic('all') },
  async 'database without tables'(t) { await t.sees('said', 'The database has no tables'); await t.fits('nothing') },
  async 'an empty table'(t) { await t.sees('there', '1 to 50'); await t.page.getByRole('option', { name: /^keep_alive_history / }).click(); await t.sees('said', 'This table is empty'); await t.button('Look again').click(); await t.pic('all'); t.ok('no page to turn', !await t.button('Next page').count()) },
  async 'database, broken'(t) { await t.sees('said', 'The tables didn\'t come'); await t.sees('why', 'database is locked'); await t.pic('all'); await t.set({ fail: ['db/tables/*'] }); await t.button('Try again').click(); await t.sees('the list is back, the rows aren\'t', 'These rows didn\'t come'); await t.pic('rows'); await t.set({ fail: [] }); await t.button('Try again').click(); await t.sees('all is back', '1 to 50'); await t.set({ fail: ['db/*'] }); await t.button('Refresh the rows').click(); await t.sees('the rows from before', 'These are the numbers from before.'); await t.button('Refresh the list of tables').click(); await t.until('the list from before', async () => await t.page.getByText('These are the numbers from before.').count() === 2) },
  async 'database, slow'(t) { await t.sees('there', '1 to 50'); await t.set({ slow: 900 }); await t.page.getByRole('option', { name: /^jobs / }).click(); await wait(150); await t.page.getByRole('option', { name: /^videos / }).click(); await wait(2400); t.ok('only the last choice counts', await t.page.getByRole('table', { name: 'Rows of videos' }).isVisible() && !await t.page.getByRole('table', { name: 'Rows of jobs' }).count()); await t.button('Next page').click(); await t.button('Next page').click(); await t.sees('two pages on', '101 to 150') },
  async cloudinary(t) {
    await t.sees('the plan', /^Free plan, as of/); await t.sees('credits', '5.21'); await t.sees('files', 'Choose all 30'); const ticked = () => t.page.locator('.cl-file .ant-checkbox-input:checked').count()
    await t.page.locator('.cl-file').first().click({ position: { x: 80, y: 60 } }); await t.sees('one chosen', /^1 video chosen/); await t.page.getByRole('checkbox').nth(1).click(); await t.sees('two chosen', /^2 videos chosen/); await t.page.getByRole('checkbox').nth(1).click(); t.ok('and taken back', await ticked() === 1); await t.pic('chosen'); await t.dock.getByRole('button', { name: 'Choose none' }).click(); t.ok('none', await ticked() === 0 && !await t.dock.count())
    await t.button('Choose all 30').click(); await t.sees('all', /^30 videos chosen/); await t.page.locator('.hs-panel').getByRole('button', { name: 'Choose none' }).click(); t.ok('none again', await ticked() === 0)
    const first = () => t.page.locator('.cl-file b').first().innerText(), anew = async () => (await t.asked('max=30')).filter((a) => a.at.endsWith('max=30')).length, name = await first(), loads = await anew()
    await t.page.getByRole('checkbox').first().click(); await t.button('Delete 1').click(); await t.dialog.locator('.ant-modal-confirm-title').filter({ hasText: 'Delete this video?' }).waitFor(); await wait(300); await t.pic('question'); await t.dialog.getByRole('button', { name: 'Keep' }).click(); t.ok('kept', !(await t.asked('POST cloudinary/delete')).length); await t.button('Delete 1').click(); await t.dialog.getByRole('button', { name: 'Delete' }).click(); await t.sees('deleted', '1 video deleted'); const order = (await t.asked('POST cloudinary/delete'))[0].body; t.ok('only that one', order.publicIds.length === 1 && order.resourceType === 'video'); await t.until('nothing is chosen any more', async () => await ticked() === 0 && !await t.dock.count()); await t.until('it is gone from the list', async () => await first() !== name); t.ok('and the others stay where they are', await anew() === loads)
    await t.page.evaluate(() => scrollTo(0, document.querySelector('.cl-files').scrollHeight)); await t.until('more by scrolling', async () => (await t.asked('next=30')).length === 1); await t.until('60 are there', async () => await t.page.locator('.cl-file').count() >= 60); await t.page.locator('.hs-panel').getByRole('button', { name: /^Choose all/ }).click(); await t.sees('at most 50 at once', /the first 50 go at once/i); await t.button('Delete 50').click(); await t.dialog.locator('.ant-modal-confirm-title').filter({ hasText: 'Delete 50 videos?' }).waitFor(); await t.dialog.getByRole('button', { name: 'Delete' }).click(); await t.until('50 go', async () => (await t.asked('POST cloudinary/delete'))[1]?.body.publicIds.length === 50)
    await t.choose('Pictures'); await t.until('pictures', async () => (await t.asked('type=image')).length > 0 && await t.page.locator('.cl-file img').first().isVisible()); await t.choose('Other files'); await t.until('a list of other files', () => t.page.locator('.cl-list .cl-file').first().isVisible()); await t.fits('other files'); await t.pic('others'); await t.choose('Videos')
    await t.page.getByLabel('Folder, or the beginning of a name').fill('somewhere else'); await t.sees('no such folder', 'No videos here'); await t.pic('none'); await t.page.getByLabel('Folder, or the beginning of a name').fill(''); await t.until('without a name it is the usual one', async () => await t.page.locator('.cl-file').count() > 5)
    const n = (await t.asked('cloudinary/resources')).length; await t.button('Refresh the files').click(); await t.until('asked again', async () => (await t.asked('cloudinary/resources')).length > n); const u = (await t.asked('cloudinary/usage')).length; await t.button('Refresh what is used').click(); await t.until('asked again, too', async () => (await t.asked('cloudinary/usage')).length === u + 1)
  },
  async 'cloudinary with limits'(t) { await t.sees('the limit', 'of 25 GB'); t.ok('a full one is marked', await t.page.locator('.pt-meter[data-tone=bad]').count() === 1); await t.fits('limits'); await t.pic('all') },
  async 'cloudinary with one'(t) { await t.sees('one', 'Choose all 1'); await t.fits('one') },
  async 'cloudinary without anything'(t) { await t.sees('said', 'No videos here'); await t.fits('nothing') },
  async 'cloudinary, broken'(t) { await t.sees('said', 'The server doesn\'t answer'); await t.pic('all'); await t.set({ fail: [] }); await t.region('What is used').getByRole('button', { name: 'Try again' }).click(); await t.sees('the numbers are back', '5.21'); await t.region('Files').getByRole('button', { name: /again/i }).click(); await t.sees('the files, too', 'Choose all 30'); await t.set({ fail: ['cloudinary/*'] }); await t.page.getByRole('checkbox').first().click(); await t.button('Delete 1').click(); await t.dialog.getByRole('button', { name: 'Delete' }).click(); await t.sees('not deleted', /^Not deleted:/); t.ok('it is still chosen', await t.dock.isVisible()); await t.button('Refresh what is used').click(); await t.sees('the numbers from before', 'These are the numbers from before.') },
  async 'a closed vault'(t) {
    const old = 'The vault is closed, so nothing new comes in.', again = async () => { await t.set({ key: 'third' }); await t.until('the vault asks again after it was open', () => t.box.isVisible()) }
    await t.sees('the numbers', '% of the memory in use'); await t.set({ key: 'next' }); await t.until('the vault asks', () => t.box.isVisible()); await t.pic('asks'); await t.shut(); await t.sees('it says so', old); await t.fits('closed'); await t.pic('closed')
    await t.set({ asked: [] }); t.ok('closed is closed', await t.staysShut(6500)); t.ok('nobody asks meanwhile', !(await t.asked('refused')).length, (await t.asked('refused')).map((a) => a.at).join()); await t.sees('the numbers stay', '% of the memory in use')
    await t.button('Open the vault').click(); await t.until('a press brings it back', () => t.box.isVisible()); await t.shut(); await t.button('Empty yt_queue').click(); await t.page.locator('.cr-modal').getByRole('button', { name: 'Empty it' }).click(); await t.until('so does a change', () => t.box.isVisible()); await t.type('wrong'); await t.sees('a wrong password', 'Wrong password'); await t.type('sesame')
    await t.until('the change went out', async () => (await t.asked('POST queues/purge')).length === 1); await t.until('the line is gone', async () => !await t.page.getByText(old).count()); await t.until('the numbers come again', async () => (await t.asked('GET server-stats')).length > 1)
    await again(); await t.shut(); await t.page.reload(); await t.until('a reload asks for it, too', () => t.page.getByPlaceholder('Access phrase').isVisible(), 15_000)
  },
  async 'visualize, a closed vault'(t) {
    await t.sees('the numbers', 'By kind'); await t.set({ key: 'next' }); await t.until('the vault asks', () => t.box.isVisible(), 12_000); await t.shut(); t.ok('closed is closed, also after the time for the next question', await t.staysShut(7000)); await t.sees('the numbers stay', 'These are the numbers from before.')
    await t.choose('30 days'); await t.until('a press brings it back', () => t.box.isVisible()); await t.shut(); await t.sees('in place of what never came', 'Open it to see what stands here.'); await t.fits('closed'); await t.pic('closed'); await t.button('Open the vault').first().click(); await t.type('sesame'); await t.until('it goes on once the vault is open', async () => !await t.page.getByText(/The vault is closed|from before/).count()); await t.sees('the numbers of 30 days', 'By kind')
  },
  async 'a closed vault in every tab'(t) {
    for (const tab of ['storage', 'server', 'visualize', 'database', 'apis', 'cloudinary', 'keepalive', 'scoreboards', 'rooms', 'players', 'games', 'algorithms', 'ml']) {
      await t.page.evaluate(() => localStorage.setItem('sid-vault-token', 'stand-in')); await t.set({ key: null }); await t.page.goto(`http://localhost:${PORT}/settings`); await t.page.getByText('% of the memory in use').waitFor(); await t.set({ key: 'next' })
      await t.page.getByRole('tab', { name: { ml: 'Machine learning', keepalive: 'Keep-alive' }[tab] ?? new RegExp(`^${tab}$`, 'i') }).click()
      const said = async () => await t.page.getByText(/The vault is closed|behind the vault/).filter({ visible: true }).count() > 0; await t.until(`${tab}: it asks, or it says so`, async () => await t.box.isVisible() || await said(), 20_000); await wait(700); if (await t.box.isVisible()) await t.shut()
      await t.until(`${tab}: it says so`, said)
      t.ok(`${tab}: closed is closed`, await t.staysShut(4500)); await t.pic(tab)
      await t.page.getByRole('button', { name: /^Open (the vault|it)$/ }).first().click(); await t.until(`${tab}: a press brings it back`, () => t.box.isVisible()); await t.shut()
    }
    await t.set({ key: null }); await t.page.evaluate(() => localStorage.setItem('sid-vault-token', 'stand-in')); await t.page.goto(`http://localhost:${PORT}/settings?tab=agents`); await t.page.getByRole('region', { name: 'System Oracle' }).getByRole('textbox').fill('How full is the disk?'); await t.set({ key: 'next' }); await t.page.keyboard.press('Enter'); await t.until('agents: a question brings it up', () => t.box.isVisible()); await t.shut()
  },
  /** The list lies under what was chosen, in a <dialog>: the box has to stand above that, and Escape closes the box alone. */
  async 'a closed vault on a phone'(t) {
    await t.page.getByRole('option', { name: /^jobs / }).click(); await t.sees('its rows', '1 to 50'); await t.set({ key: 'next' }); await t.page.getByLabel('Sort by').click(); await t.page.locator('.ant-select-item-option').filter({ hasText: /^status$/ }).click()
    await t.until('the vault asks', () => t.box.isVisible()); await t.pic('asks'); await t.page.keyboard.press('Escape'); await t.until('Escape closes it', async () => !await t.box.isVisible()); t.ok('and only that', await t.page.locator('dialog[open]').count() === 1); t.ok('closed is closed', await t.staysShut(3000)); await t.fits('closed'); await t.pic('closed')
    await t.button('Open the vault').last().click(); await t.type('sesame'); await t.until('it goes on', async () => !await t.page.getByText('The vault is closed').count() && await t.page.getByText('1 to 50').count() > 0)
  },
  /** ?tab=database&table=jobs, as the tab Algorithms leads there. */
  async 'led to a table'(t) {
    const at = () => new URL(t.page.url()).search, go = (to) => t.page.evaluate((u) => { history.pushState(null, '', u); dispatchEvent(new PopStateEvent('popstate', { state: null })) }, to)
    const wide = t.width >= 1024, head = (name) => t.page.getByRole('heading', { level: 3, name, exact: true }), chosen = () => t.page.locator('.db-table[aria-selected=true]')
    await t.until('it is open', () => head('jobs').isVisible(), 15_000); t.ok('the address says so', at() === '?tab=database&table=jobs', at())
    if (wide) t.ok('the list shows it', await chosen().evaluate((e) => { const a = e.getBoundingClientRect(), b = e.parentElement.getBoundingClientRect(); return e.innerText.startsWith('jobs') && a.top >= b.top - 1 && a.bottom <= b.bottom + 1 && scrollY === 0 }))
    await t.pic('there'); await t.page.reload(); await t.until('also after a reload', () => head('jobs').isVisible(), 15_000)
    await go('/settings?tab=database&table=videos'); await t.until('another address while the tab is open', () => head('videos').isVisible()); await t.sees('its rows', /^412 rows with/)
    if (wide) { await t.page.getByRole('option', { name: /^swarm_runs / }).click(); await t.until('another table', () => head('swarm_runs').isVisible()) } else { await t.button('All tables').click(); await t.until('back to the list', async () => !await t.page.locator('dialog[open]').count()) }
    t.ok('then it is out of the address', at() === '?tab=database', at())
    await go('/settings?tab=database&table=of_nobody'); await wait(600); t.ok('a name that no table has', wide ? await head('api_metrics').isVisible() : !await t.page.locator('dialog[open]').count())
    await go('/settings?tab=database&table=jobs'); await t.until('and a good one again', () => head('jobs').isVisible()); if (!wide) return
    await t.page.getByRole('tab', { name: 'Storage' }).click(); await t.until('another tab takes it out, too', async () => at() === '?tab=storage')
  },
  async 'less motion'(t) { await t.sees('there', 'By kind'); await t.page.getByRole('button', { name: 'Details' }).first().click(); await wait(150); const moving = await t.page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.target?.closest?.('.hs')).map((a) => `${a.animationName ?? a.transitionProperty} of ${a.effect.target.tagName} ${a.effect.target.className?.baseVal ?? a.effect.target.className}`.slice(0, 90))); t.ok('nothing moves', !moving.length, moving.join()) },
  async 'by keys'(t) { await t.sees('there', '1 to 50'); await t.page.getByLabel(/^Find in these/).focus(); const on = () => t.page.evaluate(() => { const e = document.activeElement; return e.getAttribute('aria-label') || e.innerText }); const to = async (name, most = 30) => { for (let i = 0; i < most; i++) { if (name.test(await on())) return true; await t.page.keyboard.press('Tab') } return false }; t.ok('the head by Tab', await to(/^id$/)); await t.page.keyboard.press('Enter'); await t.until('Enter sorts', async () => (await t.asked('orderBy=id')).length === 1); await wait(500); t.ok('the focus stays on it', await on() === 'id', await on()); t.ok('a row by Tab', await to(/^Details$/)); await t.page.keyboard.press('Enter'); t.ok('Enter opens it', await t.page.locator('.tb-more').count() === 1); const ring = await t.page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle); t.ok('the focus can be seen', ring !== 'none', ring) },
}

/** What was chosen lies over the list on a narrow window, and Back closes it. */
const walkDatabase = async (t) => {
  const wide = t.width >= 1024
  await t.sees('the tables', /^46 tables$/); await t.fits('the tables'); await t.pic('tables'); await t.page.getByRole('option', { name: /^jobs / }).click(); await t.sees('its rows', '1 to 50'); await t.fits('the rows'); await t.pic('rows')
  if (t.width < 640) { await t.page.getByLabel('Sort by').click(); await t.page.locator('.ant-select-item-option').filter({ hasText: /^status$/ }).click(); await t.until('sorted by a choice', async () => (await t.asked('order=desc&orderBy=status')).length === 1); await t.button('Largest first').click(); await t.until('the other way', async () => (await t.asked('order=asc&orderBy=status')).length === 1); await t.button('Smallest first').click(); await wait(300) }
  await t.button('Details').nth(1).click(); await t.button('Copy the row').scrollIntoViewIfNeeded(); await t.fits('a row in full'); await t.pic('row')
  for (const [view, as] of [['Columns', 'columns'], ['Ask in English', 'ask'], ['Write SQL', 'sql']]) { await t.choose(view); if (as === 'ask') { await t.page.getByRole('textbox', { name: 'Ask about jobs' }).fill('How many of both?'); await t.button('Ask').click(); await t.page.locator('.db-chart').waitFor() } if (as === 'sql') { await t.button('Run').click(); await t.sees('an answer', '100 rows') } await t.fits(as); await t.pic(as) }
  if (!wide) { await t.button('All tables').click(); await t.until('back to the list', async () => !await t.page.locator('dialog[open]').count()); await t.page.getByRole('option', { name: /^videos / }).click(); await t.sees('another one', /^412 rows with/); await wait(400); await t.page.goBack(); await t.until('Back closes it', async () => !await t.page.locator('dialog[open]').count()); await t.page.getByRole('option', { name: /^videos / }).click(); await wait(500); await t.page.keyboard.press('Escape'); await t.until('Escape closes it', async () => !await t.page.locator('dialog[open]').count()) }
}
const show = async (t, name) => { await t.page.getByRole('region', { name }).evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 90)); await wait(250) }
const way = async (t) => {
  const go = (tab) => t.page.goto(`http://localhost:${PORT}/settings?tab=${tab}`)
  await t.sees('overview', '% of the memory in use'); await t.sees('workers', '2 of 4 are running'); await t.fits('overview'); await show(t, 'Server'); await t.pic('overview'); await show(t, 'Database'); if (t.width < 520) { await t.button('Show all 46').click(); t.ok('all tables', (await t.column('Tables of the database')).length === 46); await t.button('Show fewer').click(); await show(t, 'Workers') } await t.button('Details').first().click(); await t.fits('the lower part'); await t.pic('overview-below')
  await go('storage'); await t.sees('storage', 'In total'); await t.fits('storage'); await show(t, 'Disk'); await t.pic('storage'); await show(t, 'What belongs to the site'); await t.pic('storage-below')
  await go('visualize'); await t.sees('visualize', 'By kind'); await t.fits('visualize'); await show(t, 'Activity'); await t.pic('visualize'); await show(t, 'By kind'); await t.button('Details').first().click(); await t.pic('visualize-kinds'); await show(t, '3D meshes'); await t.fits('the meshes'); await t.pic('visualize-meshes')
  await go('cloudinary'); await t.sees('cloudinary', 'Choose all 30'); await t.choose('Pictures'); await t.sees('pictures', 'Choose all 30'); await t.page.getByRole('checkbox').first().click(); await t.fits('cloudinary'); const [h, r] = await Promise.all([t.page.getByRole('heading', { name: 'Cloudinary' }), t.button('Refresh what is used')].map((x) => x.boundingBox())); t.ok('the button to refresh stands beside the heading', r.y < h.y + h.height, `${Math.round(r.y)} ${Math.round(h.y + h.height)}`); await t.page.evaluate(() => scrollTo(0, 900)); await wait(500); t.ok('nothing lies over the bar', await t.dock.getByRole('button', { name: 'Delete 1' }).evaluate((b) => { const r = b.getBoundingClientRect(); return [0.1, 0.5, 0.9].every((x) => b.contains(document.elementFromPoint(r.left + r.width * x, r.top + r.height / 2))) })); await show(t, 'What is used'); await t.pic('cloudinary'); await show(t, 'Files'); await t.pic('cloudinary-files')
  await go('database'); await walkDatabase(t)
}
const HOW = {
  'six workers': { set: { workers: 6 } }, 'overview with one': { set: { much: 'one' } }, 'overview without anything': { set: { much: 'none' } }, 'overview, broken': { set: { fail: ['db-stats'], silent: ['workers'] } },
  storage: { tab: 'storage' }, 'storage without anything': { tab: 'storage', set: { much: 'none' } }, 'storage, broken': { tab: 'storage', set: { fail: ['disk-stats'] } },
  visualize: { tab: 'visualize' }, 'visualize with one': { tab: 'visualize', set: { much: 'one' }, theme: 'light' }, 'visualize without anything': { tab: 'visualize', set: { much: 'none' } }, 'visualize, broken': { tab: 'visualize', set: { fail: ['activity'] } }, 'visualize, slow': { tab: 'visualize' },
  database: { tab: 'database' }, 'database: columns': { tab: 'database' }, 'database: in English': { tab: 'database' }, 'database: SQL': { tab: 'database', theme: 'light' }, 'database with one': { tab: 'database', set: { much: 'one' } }, 'database without tables': { tab: 'database', set: { much: 'none' } }, 'an empty table': { tab: 'database' }, 'database, broken': { tab: 'database', set: { fail: ['db/*'] } }, 'database, slow': { tab: 'database' },
  cloudinary: { tab: 'cloudinary' }, 'cloudinary with limits': { tab: 'cloudinary', set: { limits: true } }, 'cloudinary with one': { tab: 'cloudinary', set: { much: 'one' } }, 'cloudinary without anything': { tab: 'cloudinary', set: { much: 'none' } }, 'cloudinary, broken': { tab: 'cloudinary', set: { fail: ['cloudinary/*'] } },
  'visualize, a closed vault': { tab: 'visualize' }, 'a closed vault on a phone': { tab: 'database', size: [390, 844] }, 'led to a table': { tab: 'database&table=jobs' }, 'led to a table, on a phone': { tab: 'database&table=jobs', size: [390, 844], theme: 'light' }, 'less motion': { tab: 'visualize', reducedMotion: 'reduce' }, 'by keys': { tab: 'database' },
}
PARTS['led to a table, on a phone'] = PARTS['led to a table']
for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1024, 768], [1366, 768], [1920, 1080]]) for (const theme of ['dark', 'light']) { PARTS[`at ${w}, ${theme}`] = way; HOW[`at ${w}, ${theme}`] = { size: [w, h], theme } }

const todo = Object.keys(PARTS).filter((name) => !ONLY || new RegExp(ONLY).test(name)), started = Date.now()
async function lane(api) {
  const server = await standIn(api)
  for (let name; (name = todo.shift());) {
    let t
    try {
      t = await open(api, name, HOW[name])
      await PARTS[name](t)
      t.ok('no error in the page', !t.errors.length, t.errors.slice(0, 2).join(' | '))
    } catch (e) { wrong.push(`${name}: ${e.message}`); console.log(`FAIL  ${name}: ${e.message.split('\n').slice(0, 9).join(' ')}`); await t?.pic('stuck') } finally { await t?.context.close() }
    console.log(`${Math.round((Date.now() - started) / 1000)} s  ${name}`)
  }
  server.stop()
}
try { await Promise.all([1, 2, 3].slice(0, process.env.LANES || 3).map((n) => lane(PORT + n))) } finally { await browser.close(); if (host) host.kill() }
const left = [...there].filter((n) => !pressed.has(n)).sort(); if (!ONLY) { if (left.length) wrong.push('buttons'); else good += 1 }
console.log(`${there.size} buttons, ${left.length ? `never pressed: ${left.join(' | ')}` : 'every one was pressed'}`)
console.log(`${good} checks are fine, ${wrong.length} are not.`)
process.exit(wrong.length ? 1 : 0)
