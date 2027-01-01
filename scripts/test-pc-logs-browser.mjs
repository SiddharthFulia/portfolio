// Clicks through the logs of the PC and the row of its script (Settings → Server) in Chrome,
// with a server and a PC that only pretend (scripts/care/stand-in.mjs, stand-in-logs.mjs):
// every button, 20,000 lines in a minute, a stream that breaks, a PC that goes and comes back.
// Whether the stream really ends is counted on the side of the server. Nothing real is touched.
//
//   VITE_BE_URL=http://localhost:3171 npm run build && node scripts/test-pc-logs-browser.mjs [dist]
//   ONLY='breaks|flood' …   only the parts with such a word in their name     SHOTS=some/folder …   also pictures
//   PORT=3170         the page; the two stand-ins take the ports after it
//   BUILT=http://localhost:4199   the address of the API in that build, if it is another one than port 3171
//   SERVED=1          the page is there already, for example from npm run dev
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { standIn } from './care/stand-in.mjs'

const PORT = Number(process.env.PORT || 3170), BUILT = process.env.BUILT || 'http://localhost:3171', SHOTS = process.env.SHOTS, ONLY = process.env.ONLY
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
const host = !process.env.SERVED && spawn(process.execPath, [fileURLToPath(new URL('./host.mjs', import.meta.url)), process.argv[2] || 'dist', String(PORT)], { stdio: 'ignore' })
const browser = await chromium.launch({ channel: 'chrome' }), wrong = []
let good = 0

/* Every button in the logs, in the script's row, above the programs and in the questions, and those that were pressed. Numbers don't count. */
const there = new Set(), pressed = new Set(), plainly = (name) => name.replace(/\s+/g, ' ').replace(/[\d.,]+/g, 'n').trim()
const keepBook = () => {
  const mine = '.pl button, #pc-script button, [aria-label="Graphics PC"] .wk-do button, [role=dialog] button', nameOf = (b) => b.getAttribute('aria-label') || b.innerText || b.title
  setInterval(() => window.booked([...document.querySelectorAll(mine)].filter((b) => !b.disabled && b.checkVisibility()).map(nameOf), null), 250)
  document.addEventListener('click', (e) => { const b = e.target.closest?.(mine); if (b) window.booked([], nameOf(b)) }, true)
}

async function open(api, name, { set = {}, size = [1366, 768], theme = 'dark', tab = 'server', ...more } = {}) {
  const post = (path, body) => fetch(`http://localhost:${api}${path}`, { method: 'POST', body: JSON.stringify(body) })
  await post('/__set', { fresh: true, live: true, calm: true, speed: 3, logs: true, whole: true, pc: 'on', ...set }); await post('/__logs', { fresh: true })
  const [width, height] = size, phone = width < 800
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone, colorScheme: theme, ...more })
  await context.addInitScript((t) => { localStorage.setItem('sid-theme', t); localStorage.setItem('sid-vault-token', 'stand-in') }, theme)
  await context.exposeFunction('booked', (names, hit) => { for (const n of names) if (n) there.add(plainly(n)); if (hit) pressed.add(plainly(hit)) }); await context.addInitScript(keepBook)
  await context.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => { window.taken = text } } }) }) // the real one is shared by both lanes, and with whoever works at this computer
  await context.route((u) => u.hostname !== 'localhost', (r) => r.abort())
  if (BUILT !== `http://localhost:${api}`) await context.route(`${BUILT}/**`, (r) => r.continue({ url: r.request().url().replace(BUILT, `http://localhost:${api}`) }))
  const page = await context.newPage(), errors = []
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|CORS policy/.test(m.text())) errors.push(m.text().slice(0, 240)) })
  const until = async (f, ms = 12_000) => { const end = Date.now() + ms; for (;;) { const x = await f(); if (x || Date.now() > end) return x; await wait(60) } }
  const t = {
    page, context, errors, until, box: page.getByRole('log', { name: 'What the programs on the PC write' }), dialog: page.getByRole('dialog'), script: page.locator('#pc-script'), pc: page.getByRole('region', { name: 'Graphics PC' }), stand: page.locator('.pl-stand'),
    set: (body) => post('/__set', body), logs: (body) => post('/__logs', body), count: async () => (await (await fetch(`http://localhost:${api}/__logs`)).json()).data,
    asked: async () => (await (await fetch(`http://localhost:${api}/__asked`)).json()).data,
    ok: (what, yes, extra = '') => { if (yes) good += 1; else { wrong.push(`${name}: ${what} ${extra}`); console.log(`FAIL  ${name}: ${what}  ${extra}`) } },
    is: async (what, f, ms, extra = async () => '') => { const yes = await until(f, ms); t.ok(what, yes, yes ? '' : await extra()) },
    button: (label, exact = true) => page.getByRole('button', { name: label, exact }),
    says: (what, text, ms) => t.is(what, async () => text.test(await t.stand.innerText().catch(() => '')), ms, () => t.stand.innerText().catch(() => 'no line')),
    row: (what, text, ms = 15_000) => t.is(what, async () => text.test(await t.script.innerText().catch(() => '')), ms, () => t.script.innerText().catch(() => 'no row')),
    pic: async (as) => SHOTS && (await wait(400), page.screenshot({ path: `${SHOTS}/${name.replace(/\W+/g, '-')}-${as}-${width}-${theme}.png` })),
    /** Opens the logs, with the password if it is asked for. */
    show: async () => { await t.button('Show the logs').click(); if (await until(() => page.locator('.pl .cr-key, .pl-row').count(), 5000) && await page.locator('.pl .cr-key').count()) { await page.locator('.pl').getByLabel('Vault password').fill('test'); await page.keyboard.press('Enter') } await page.locator('.pl-row').first().waitFor() },
    texts: () => page.locator('.pl-row > p').allInnerTexts(), sum: async () => page.locator('.pl-sum').innerText(),
    /** What "Copy" gives, line by line: everything on show, also what isn't drawn. */
    copied: async () => { await t.button('Copy these lines').click(); await wait(150); return (await page.evaluate(() => window.taken)).split('\n').map((l) => l.trimEnd()) },
    flood: async () => (await t.copied()).map((l) => Number(/flood (\d+) of/.exec(l)?.[1])).filter(Boolean),
    fits: async (where) => { // measured once nothing moves any more
      await wait(300); await Promise.race([wait(4000), page.evaluate(() => Promise.allSettled(document.getAnimations().filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime)).map((a) => a.finished)).then(() => null))])
      const small = await page.evaluate(() => [...document.querySelectorAll('.pl button, .pl .ant-select, .pl .ant-input-affix-wrapper, .pc-row button, [aria-label="Graphics PC"] .wk-do button, .ant-modal .cr-ask button')].filter((b) => b.checkVisibility() && !b.closest('.ant-input-suffix') && b.getBoundingClientRect().height < 43.9).map((b) => `${b.innerText || b.ariaLabel || b.className} ${b.getBoundingClientRect().height}`))
      t.ok(`${where}: every button has 44 px`, !small.length, small.slice(0, 4).join(', '))
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); t.ok(`${where}: nothing is wider than the page`, over <= 0, `${over} px`)
      const cut = await page.evaluate(() => [...document.querySelectorAll('.pl button, .pl .pl-stand, .pl .pl-box, .pl input, .pc-row button')].filter((b) => b.checkVisibility() && (b.scrollWidth > b.clientWidth + 1 || (b.placeholder && b.clientWidth < 84))).map((b) => `${b.innerText || b.placeholder || b.className}`.slice(0, 50)))
      t.ok(`${where}: nothing is cut`, !cut.length, cut.join(', '))
    },
  }
  await page.goto(`http://localhost:${PORT}/settings?tab=${tab}`); await page.locator('.pc-stand').first().waitFor({ timeout: 60_000 }).catch(() => {})
  return t
}
const runs = (ns) => ns.every((n, i) => !i || n === ns[i - 1] + 1), password = (t) => t.dialog.getByLabel('Vault password').fill('test')

const PARTS = {
  async 'show and hide'(t) {
    await t.button('Show the logs').waitFor(); await wait(1500); t.ok('closed: nothing is asked for', (await t.count()).opened === 0)
    await t.button('Show the logs').click(); const field = t.page.locator('.pl').getByLabel('Vault password'); await field.waitFor(); await t.is('the password has the focus', () => field.evaluate((e) => e === document.activeElement)); await t.fits('the password'); t.ok('still nothing is asked for', (await t.count()).opened === 0)
    await field.fill('nope'); await t.button('Show').click(); await t.is('a wrong password is called one', async () => /isn't the vault password/.test(await t.page.locator('.pl').innerText())); await field.fill('test'); await t.button('Show').click()
    await t.says('it is live', /^Live$/); await t.is('the lines are there', async () => (await t.texts()).length > 5); let c = await t.count(); t.ok('one stream', c.open === 1 && c.opened === 1, JSON.stringify(c)); await t.pic('open')
    await t.button('Hide the logs').click(); await t.is('hidden: the stream has ended', async () => (await t.count()).open === 0, 3000); const { sent } = await t.count(); await t.logs({ write: 50, over: 200 }); await wait(1200); t.ok('and no line is sent', (await t.count()).sent === sent); t.ok('no lines in the page', await t.page.locator('.pl-row').count() === 0)
    await t.button('Show the logs').click(); await t.is('shown again, without the password', async () => (await t.flood()).length === 50); const all = await t.copied(); t.ok('no line is there twice', new Set(all).size === all.length, `${all.length - new Set(all).size} double`); c = await t.count(); t.ok('it asked from its last line on', c.open === 1 && c.asked[1].after > 0)
    await t.logs({ quiet: true }); await t.box.hover(); await t.page.mouse.wheel(0, -500); await wait(400); const top = () => t.page.evaluate(() => { const b = document.querySelector('.pl-box').getBoundingClientRect(); return [...document.querySelectorAll('.pl-row')].find((r) => r.getBoundingClientRect().bottom > b.top + 1)?.dataset.n }), was = await top()
    const to = (name) => t.page.getByRole('tab', { name }).click(); await to(/^Storage/); await t.is('another tab of the settings: the stream has ended', async () => (await t.count()).open === 0, 3000); await t.logs({ write: 30, over: 100 }); await wait(1200); t.ok('and no line is sent', (await t.count()).open === 0)
    await to(/^Server/); await t.is('back: it goes on by itself', async () => (await t.flood()).filter((n) => n <= 30).length === 60, 5000, async () => `${(await t.flood()).length}`); t.ok('and what was read is where it was', await top() === was, `${was} became ${await top()}`)
  },
  async 'another page'(t) { await t.show(); await t.is('one stream', async () => (await t.count()).open === 1); await t.page.evaluate(() => scrollTo(0, 0)); await wait(700); await t.page.locator('header a[href="/about"]').first().click(); await t.is('another page: the stream has ended', async () => (await t.count()).open === 0, 4000); await wait(1500); t.ok('and none began anew', (await t.count()).open === 0) },
  async 'every button'(t) {
    await t.show(); await t.logs({ quiet: true }); await wait(500)
    for (const [name, label] of [['script', 'The script'], ['comfyui', 'ComfyUI'], ['sound', 'Sound'], ['learning', 'Machine learning'], ['all', 'All programs']]) {
      await t.page.getByLabel('Lines of').click(); await t.page.locator('.ant-select-item-option').filter({ hasText: new RegExp(`^${label}$`) }).click(); await wait(700)
      const who = await t.page.locator('.pl-who').allInnerTexts(), rest = name === 'all' ? [] : who.filter((w) => w !== label && w !== 'The script'); t.ok(`${label}: only its lines`, !rest.length && (name === 'sound' ? !who.length : who.length > 0), rest.join()); const c = await t.count(); t.ok(`${label}: one stream, and for it`, c.open === 1 && c.asked.at(-1).program === name, JSON.stringify(c.asked.at(-1)))
    }
    t.ok('with all, the newest is in sight', await t.box.evaluate((e) => e.scrollHeight - e.scrollTop - e.clientHeight < 2))
    await t.button('Only warnings and errors').click(); t.ok('pressed', await t.button('Only warnings and errors').getAttribute('aria-pressed') === 'true'); const levels = await t.page.locator('.pl-row').evaluateAll((rows) => rows.map((r) => r.dataset.level)); t.ok('only warnings and errors', levels.length >= 3 && !levels.includes('info'), levels.join()); t.ok('each says it in a word', (await t.texts()).every((x) => /^(Warning|Error)/.test(x))); await t.pic('bad')
    t.ok('the sum', /^\d errors and \d warnings?$/.test(await t.sum()), await t.sum())
    await t.page.getByRole('button', { name: 'Show what came before and after it' }).nth(1).click(); await wait(400); t.ok('all lines are back', (await t.copied()).length >= 11 && await t.button('Only warnings and errors').getAttribute('aria-pressed') === 'false')
    const lit = await t.page.evaluate(() => { const r = document.querySelector('.pl-row[data-lit]')?.getBoundingClientRect(), b = document.querySelector('.pl-box').getBoundingClientRect(); return r && r.top >= b.top && r.bottom <= b.bottom }); t.ok('and the line is lit and in sight', lit)
    const find = t.page.getByLabel('Find a word'); await find.fill('CUDA'); await wait(200); const hits = await t.texts(); t.ok('only lines with the word', hits.length === 1 && /CUDA/.test(hits[0]), `${hits.length}`); t.ok('and it is marked', await t.page.locator('.pl-row mark').count() === 1); await t.pic('word'); await find.fill('nowhere at all'); await t.is('none: it is said', async () => /No line with “nowhere at all”/.test(await t.box.innerText())); t.ok('nothing to copy', await t.button('Copy these lines').isDisabled()); t.ok('nothing to save', await t.button('Save these lines as a text file').isDisabled())
    await t.page.locator('.pl .ant-input-clear-icon').click(); await t.is('cleared: all are back', async () => (await t.texts()).length > 5)
    const text = await t.copied(); t.ok('copied with day, time, program and level', text.some((l) => /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d {2}ComfyUI {2}ERROR {2}torch\.OutOfMemoryError/.test(l)), text[0]); t.ok('the button says so', /Copied/.test(await t.button('Copy these lines').innerText()))
    const [file] = await Promise.all([t.page.waitForEvent('download'), t.button('Save these lines as a text file').click()]); t.ok('saved under a plain name', /^pc-logs-\d{4}-\d\d-\d\d-\d{4}\.txt$/.test(file.suggestedFilename()), file.suggestedFilename()); t.ok('the same lines', readFileSync(await file.path(), 'utf8').trimEnd().split('\n').length === text.length)
    await t.logs({ write: 300, over: 300 }); await wait(1200); await t.box.hover(); await t.page.mouse.wheel(0, -900); await wait(300); await t.logs({ write: 12, over: 100 }); await t.is('12 new lines, in these words', () => t.button('12 new lines').count(), 4000); await t.button('12 new lines').click(); await t.is('down at the newest line', async () => /flood 12 of 12/.test((await t.texts()).at(-1)), 4000); await wait(300); t.ok('the button is gone', await t.page.locator('.pl-new').count() === 0)
    await t.box.hover(); await t.page.mouse.wheel(0, -900); await t.button('To the newest line').click(); await t.is('and again without new ones', () => t.box.evaluate((e) => e.scrollHeight - e.scrollTop - e.clientHeight < 2), 4000)
  },
  async 'a flood'(t) { // 20,000 lines in a minute
    await t.show(); await t.logs({ quiet: true })
    await t.page.evaluate(() => { window.slow = []; new PerformanceObserver((l) => window.slow.push(...l.getEntries().map((e) => e.duration))).observe({ type: 'longtask' }); window.most = 0; window.late = 0; let was = performance.now(); setInterval(() => { window.most = Math.max(window.most, document.querySelectorAll('.pl-row, .pl-left').length) }, 100); const frame = (now) => { window.late = Math.max(window.late, now - was); was = now; requestAnimationFrame(frame) }; requestAnimationFrame(frame) })
    const began = Date.now(); await t.logs({ write: 20_000, over: 60_000 }); await wait(6000); const near = Number(/flood (\d+)/.exec((await t.texts()).at(-1))?.[1]), due = ((Date.now() - began) / 60_000) * 20_000; t.ok('it follows the newest', Math.abs(due - near) < 700, `${near} of ${Math.round(due)}`)
    await t.box.hover(); await t.page.mouse.wheel(0, -700); await wait(700)
    const at = () => t.page.evaluate(() => { const b = document.querySelector('.pl-box').getBoundingClientRect(), r = [...document.querySelectorAll('.pl-row')].find((x) => x.getBoundingClientRect().top > b.top + 60); return { n: r.dataset.n, y: Math.round(r.getBoundingClientRect().top - b.top) } }), where = (n) => t.page.evaluate((k) => { const r = document.querySelector(`.pl-row[data-n="${k}"]`), b = document.querySelector('.pl-box').getBoundingClientRect(); return r ? Math.round(r.getBoundingClientRect().top - b.top) : null }, n)
    const first = await at(), say1 = await t.page.locator('.pl-new').innerText(); let still = true, worst = 0
    for (let i = 0; i < 60; i += 1) { const y = await where(first.n); if (y === null || Math.abs(y - first.y) > 2) { still = false; worst = y } await wait(400) }
    t.ok('what is read stays where it is, for 24 seconds and 8,000 lines', still, `${first.y} became ${worst}`); const say2 = await t.page.locator('.pl-new').innerText(), num = (s) => Number(s.replace(/\D/g, '')); t.ok('the new ones are counted', num(say2) > num(say1) && num(say2) > 7000 && / new lines$/.test(say2), `${say1}, ${say2}`); await t.pic('reading')
    await t.page.locator('.pl-new').click(); await wait(500); t.ok('and it follows again', await t.box.evaluate((e) => e.scrollHeight - e.scrollTop - e.clientHeight < 2))
    await t.is('the last line is there', async () => /flood 20000 of 20000/.test((await t.texts()).at(-1) ?? ''), 60_000, async () => (await t.texts()).at(-1)); const sum = await t.sum(); t.ok('at most 5,000 are kept, and it is said', num(sum.split(' lines')[0]) <= 5000 && /older ones are no longer kept here/.test(sum), sum)
    const ns = await t.flood(); t.ok('without a hole and without a double line', ns.length > 4900 && runs(ns), `${ns.length}`)
    const { most, slow, late } = await t.page.evaluate(() => ({ most: window.most, slow: window.slow, late: window.late })); t.ok('only what can be seen is in the page', most < 70, `${most} rows`); t.ok('no lag', Math.max(0, ...slow) < 250, `longest ${Math.round(Math.max(0, ...slow))} ms, ${slow.length} over 50 ms`)
    console.log(`      flood: at most ${most} rows, longest task ${Math.round(Math.max(0, ...slow))} ms, ${slow.length} over 50 ms, longest frame ${Math.round(late)} ms`)
    await t.page.getByLabel('Find a word').fill('flood 1999'); await t.is('a word is found in all of them', async () => (await t.texts()).some((x) => /flood 1999\d/.test(x)), 3000)
  },
  async 'too much at once'(t) { await t.show(); await t.logs({ quiet: true }); await t.logs({ write: 9000, over: 300 }); await t.is('left out lines are said', async () => (await t.copied()).some((l) => /^\(\d[\d,]* lines were left out here, because too many came at once\)$/.test(l))); await t.is('the newest is there', async () => /flood 9000 of 9000/.test((await t.texts()).at(-1))); const all = await t.copied(), left = all.map((l) => Number(/^\(([\d,]+) line/.exec(l)?.[1].replace(',', '')) || 0).reduce((a, b) => a + b, 0), ns = await t.flood(); t.ok('every line is there or counted', left + ns.length === 9000, `${left} and ${ns.length}`); await t.pic('left') },
  async 'breaks'(t) {
    await t.show(); await t.logs({ quiet: true }); await t.logs({ write: 300, over: 9000 })
    for (let i = 0; i < 5; i += 1) { await wait(1500); await t.logs({ cut: true }) }
    await t.is('all lines came', async () => (await t.flood()).length === 300, 15_000, async () => `${(await t.flood()).length}`); const ns = await t.flood(); t.ok('in order, without a hole and without a double one', runs(ns)); const c = await t.count(); t.ok('each time from the last line on', c.opened >= 6 && c.asked.slice(1).every((a) => a.after > 0) && c.most === 1, JSON.stringify(c)); t.ok('and it is live', /^Live/.test(await t.stand.innerText()))
  },
  async 'the server is away'(t) { await t.show(); await t.logs({ quiet: true }); await t.context.route(/\/admin\/pc\/logs/, (r) => r.abort()); await t.logs({ cut: true }); await t.says('it is said with the time', /^The server hasn't answered since \d\d:\d\d\. The lines go on by themselves/); await t.pic('away'); await t.logs({ write: 40, over: 300 }); await wait(1500); await t.context.unroute(/\/admin\/pc\/logs/); await t.says('it goes on by itself', /^Live/, 20_000); await t.is('with what was written meanwhile', async () => { const ns = await t.flood(); return ns.length === 40 && runs(ns) }) },
  async 'the PC goes and comes'(t) {
    await t.show(); await t.logs({ quiet: true }); await t.logs({ write: 20, over: 200 }); await t.is('lines', async () => (await t.flood()).length === 20); await t.logs({ pc: false }); await t.says('a calm line with the time', /^The PC has no connection since \d\d:\d\d\. It goes on by itself as soon as it is back\.$/); await t.fits('without the PC'); await t.pic('gone')
    await t.logs({ write: 30, over: 200 }); await wait(900); t.ok('meanwhile nothing comes', (await t.flood()).length === 20); t.ok('what is there can still be read', (await t.texts()).length > 5); await t.logs({ pc: true }); await t.says('back, with the time', /^Live, connected again since \d\d:\d\d$/); await t.is('with everything that was written', async () => (await t.flood()).length === 50, 8000, async () => `${(await t.flood()).length}`); t.ok('nothing twice', new Set(await t.copied()).size === (await t.copied()).length); t.ok('over the same stream', (await t.count()).opened === 1)
  },
  async 'out of sight'(t) {
    const hide = (yes) => t.page.evaluate((h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')) }, yes)
    await t.show(); await t.logs({ quiet: true }); await hide(true); await wait(5000); await hide(false); await wait(26_500); t.ok('a short look elsewhere ends nothing', (await t.count()).open === 1 && (await t.count()).opened === 1)
    await hide(true); await wait(20_000); t.ok('after 20 seconds it still runs', (await t.count()).open === 1); await t.is('after 30 it has ended', async () => (await t.count()).open === 0, 14_000); await t.logs({ write: 60, over: 300 }); await wait(1500); const { sent } = await t.count(); await wait(1500); t.ok('nothing is sent', (await t.count()).sent === sent && (await t.count()).open === 0)
    await hide(false); await t.is('looked at again: it goes on by itself, with what came meanwhile', async () => { const ns = await t.flood(); return ns.length === 60 && runs(ns) }, 6000); t.ok('one stream', (await t.count()).open === 1); const all = await t.copied(); t.ok('nothing twice', new Set(all).size === all.length)
  },
  async 'refused'(t) {
    await t.show(); await t.logs({ quiet: true }); await t.logs({ full: true }); await t.logs({ cut: true }); await t.says('too many pages', /^These logs are open in too many places/); await t.logs({ full: false }); await t.says('and then it goes on', /^Live/)
    await t.set({ keyOver: true }); await t.logs({ cut: true }); const field = t.page.locator('.pl').getByLabel('Vault password'); await field.waitFor({ timeout: 8000 }).catch(() => t.ok('the key is over: the password is asked for', false)); t.ok('what was there stays', (await t.texts()).length > 5); t.ok('the field doesn\'t take the focus by itself', await field.evaluate((e) => e !== document.activeElement)); await t.pic('key-over'); await field.fill('test'); await t.button('Show').click(); await t.says('and on', /^Live/)
    await t.logs({ can: false }); await t.says('an older script', /older than this page/); await t.logs({ can: true }); await t.says('and a newer one', /^Live/); await t.logs({ listens: 'starter' }); await t.says('the script is over', /^The script isn't running right now/); await t.logs({ begins: true }); await t.says('and begins', /^Live/)
  },
  async 'not heard for a moment'(t) {
    const say = 'The script on the PC has not been heard of for a moment. Press again in a few seconds.'; await t.context.route(/\/admin\/care\/pc$/, (r) => (r.request().method() === 'POST' ? r.fulfill({ status: 409, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ status: false, code: 'SILENT', message: say, data: null }) }) : r.fallback()))
    await t.button('Stop Downloads').click(); await password(t); await t.dialog.getByRole('button', { name: 'Stop', exact: true }).click(); await t.is('the sentence of the server, in the question', async () => (await t.dialog.innerText()).includes(say)); await t.context.unroute(/\/admin\/care\/pc$/); await t.dialog.getByRole('button', { name: 'Stop', exact: true }).click(); await t.is('pressed again it works', async () => /is stopped\./.test(await t.page.locator('#pc-downloads').innerText()), 20_000)
  },
  async 'only the starter is heard'(t) {
    await t.set({ watcher: false }); await t.is('nobody claims to know how the programs are', async () => (await t.pc.locator('.pc-row:not(#pc-script) .sv-status').allInnerTexts()).every((x) => x === 'Not known right now'), 9000); t.ok('so they take no orders', await t.pc.locator('.pc-row:not(#pc-script) button, .wk-do button').count() === 0); t.ok('it is said, calmly', /hasn't said anything for a moment/.test(await t.pc.innerText())); t.ok('the script itself can be told what to do', await t.script.getByRole('button').count() === 2); await t.pic('quiet')
    await t.set({ watcher: true }); await t.is('heard again: all is as before', async () => await t.button('Stop Downloads').count() === 1 && await t.button('Stop all programs').count() === 1, 9000)
  },
  async 'the vault closes'(t) { await t.show(); await t.logs({ quiet: true }); await t.context.route(/\/admin\/pc\/logs/, (r) => r.fulfill({ status: 401, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"success":false,"code":"VAULT_REQUIRED","error":"Vault login required"}' })); await t.logs({ cut: true }); await t.says('it is said', /^The vault is closed, so no more lines come\.$/); await wait(2500); t.ok('and nothing tries on and on', (await t.count()).open === 0); t.ok('what is there can still be read', (await t.texts()).length > 5); await t.pic('closed'); await t.context.unroute(/\/admin\/pc\/logs/); await t.page.locator('.pl').getByRole('button', { name: 'Open the vault' }).click(); await t.dialog.locator('input[type=password]').fill('test'); await t.pic('password'); await t.button('Unlock').click(); await t.says('open again: it goes on', /^Live/) },
  async 'older server'(t) { await t.pc.getByText('The PC is on').waitFor(); await wait(800); t.ok('no button for the logs', await t.button('Show the logs').count() === 0); t.ok('no row for the script', await t.script.count() === 0); t.ok('the programs are there', await t.pc.locator('.pc-row').count() === 6); for (const name of ['Stop', 'Start', 'Restart']) { await t.button(`${name} all`).click({ timeout: 15_000 }); if (name === 'Stop') await password(t); if (await t.until(() => t.dialog.count(), 800)) await t.dialog.getByRole('button', { name, exact: true }).click(); await t.dialog.waitFor({ state: 'hidden' }); await t.is(`${name} all, in the old words`, async () => await t.button(name === 'Stop' ? 'Start all' : 'Stop all').isEnabled(), 20_000) } t.ok('nobody asks for the logs', !(await t.asked()).some((a) => /pc\/logs/.test(a.at))) },
  async 'older script'(t) { await t.set({ script: null }); await t.page.reload(); await t.pc.getByText('The PC is on').waitFor(); await wait(800); t.ok('no row for the script', await t.script.count() === 0); t.ok('the logs are there', await t.button('Show the logs').count() === 1); await t.logs({ can: false }); await t.button('Show the logs').click(); await t.page.locator('.pl').getByLabel('Vault password').fill('test'); await t.button('Show').click(); await t.says('and say why they are empty', /older than this page/); t.ok('no tools and no box for lines that can\'t come', await t.page.locator('.pl-tools, .pl-box').count() === 0); await t.pic('why'); await t.logs({ can: true }); await t.says('the newer one is there: they come by themselves', /^Live/); await t.is('with the tools', () => t.page.locator('.pl-row').count()) },
  async 'restart the script'(t) {
    t.ok('it stands first', await t.pc.locator('.pc-row').first().evaluate((e) => e.id === 'pc-script')); await t.row('it runs', /Running\s+for 2 hours/); await t.button('Restart the program on the PC').click(); const text = await t.dialog.innerText(); t.ok('both kinds, in the words of the server', /Restart the program on the PC\?/.test(text) && /Force restart/.test(text)); t.ok('its work is named', /A video, 30%/.test(text) && /goes back in line/.test(text)); await t.fits('the question'); await t.pic('question')
    await t.dialog.getByRole('button', { name: 'Cancel' }).click(); await t.dialog.waitFor({ state: 'hidden' }); t.ok('Cancel: nothing was ordered', !(await t.asked()).some((a) => a.at === 'POST /api/admin/care/pc')); await t.button('Restart the program on the PC').click(); await password(t); await t.dialog.getByRole('button', { name: 'Restart', exact: true }).click()
    await t.is('the logs open by themselves', async () => await t.page.locator('.pl-row').count() > 3); t.ok('with the steps beside them', await t.page.getByRole('complementary', { name: 'Steps' }).isVisible()); await t.is('in sight', () => t.page.locator('.pl-box').evaluate((e) => e.getBoundingClientRect().bottom <= innerHeight + 4), 4000); await t.row('the row says what happens', /Shutting down/); await t.is('the programs take no orders meanwhile', async () => await t.pc.locator('.pc-row:not(#pc-script) button').count() === 0); await t.pic('at-work')
    await t.is('each step is said', async () => /no new work begins/.test(await t.page.locator('.pl-steps').innerText())); await t.row('it runs again', /It runs again\.[\s\S]*Running/, 25_000); const steps = await t.page.locator('.pl-steps').innerText(); t.ok('the steps stay to be read', /A new one is being opened/.test(steps) && /ComfyUI: started/.test(steps)); await t.is('the lines of the new one follow', async () => (await t.copied()).some((l) => /The script has begun/.test(l))); t.ok('one stream through all of it', (await t.count()).most === 1); await t.pic('done')
    await t.button('Hide the logs').click(); await t.button('Restart the program on the PC').click(); await t.dialog.getByRole('button', { name: 'Restart', exact: true }).click(); await t.is('the next one opens them again', async () => await t.page.locator('.pl-row').count() > 3); await t.button('Hide the logs').click(); await wait(1500); t.ok('closed by hand they stay closed', await t.page.locator('.pl-row').count() === 0 && (await t.count()).open === 0)
  },
  async 'force in the middle'(t) {
    await t.button('Shut down the program on the PC').click(); t.ok('it can be started again from here', /started again from here/.test(await t.dialog.innerText())); t.ok('no word to type', await t.dialog.getByLabel(/^Type/).count() === 0); await password(t); await t.dialog.getByRole('button', { name: 'Shut down', exact: true }).click(); const now = t.button('Force it now: the program on the PC'); await now.waitFor({ timeout: 6000 }).catch(() => t.ok('by force can be asked for at once', false)); await now.click(); const text = await t.dialog.innerText(); t.ok('only by force, the other way is at work already', await t.dialog.getByRole('radio').count() === 0); t.ok('what is lost is said', /Only what wasn't saved yet is lost/.test(text), text); await t.pic('question'); await t.dialog.getByRole('button', { name: 'Force shutdown', exact: true }).click()
    await t.row('it is over', /Shut down since \d\d:\d\d/); t.ok('only "Start" is left', (await t.script.getByRole('button').allInnerTexts()).join() === 'Start'); await t.says('the logs say why nothing comes', /^The script isn't running right now/); await t.pic('ended'); const order = (await t.asked()).filter((a) => a.at === 'POST /api/admin/care/pc'); t.ok('two orders, the second by force', order.length === 2, `${order.length}`)
    await t.button('Start the program on the PC').click(); if (await t.until(() => t.dialog.count(), 800)) await t.dialog.getByRole('button', { name: 'Start', exact: true }).click(); await t.row('it runs again', /Running/, 20_000); await t.says('and its lines come', /^Live/); await t.button('Hide the logs').click()
  },
  async 'without the starter'(t) {
    await t.set({ windows: false, script: { starter: false } }); await t.page.reload(); await t.button('Shut down the program on the PC').click(); const shut = t.dialog.getByRole('button', { name: 'Shut down', exact: true }); t.ok('what it means is said', /somebody has to open start\.bat there/.test(await t.dialog.innerText())); await password(t); t.ok('it asks once more', await shut.isDisabled()); await t.pic('question'); await t.fits('the question')
    await t.dialog.getByRole('button', { name: 'Restart instead' }).click(); await t.is('a restart is what it suggests', async () => /Restart the program on the PC\?/.test(await t.dialog.innerText())); await t.dialog.getByRole('button', { name: 'Close' }).click(); await t.dialog.waitFor({ state: 'hidden' }); await t.button('Shut down the program on the PC').click(); await password(t); await t.dialog.getByLabel(/^Type shut down/).fill('shut down'); t.ok('with the word it can be done', await shut.isEnabled()); await t.set({ noStarter: true }); await shut.click(); await t.row('a starter that can\'t be woken: it goes on running, and says why', /could not be started on the PC[\s\S]*Running/); await t.pic('kept')
  },
  async 'silent and away'(t) {
    await t.button('Restart the program on the PC').click(); await password(t); await t.dialog.getByRole('button', { name: 'Restart', exact: true }).click(); await t.row('an order that worked', /It runs again\.[\s\S]*Running/, 25_000); await t.set({ script: { state: 'silent' } }); await t.row('it doesn\'t answer', /Doesn't answer/); t.ok('and then nothing says that it runs', !/It runs again/.test(await t.script.innerText())); await t.button('Restart the program on the PC').click(); t.ok('only by force', await t.dialog.getByRole('radio').count() === 0 && /Everything ends at once/.test(await t.dialog.innerText()) && await t.dialog.getByRole('button', { name: 'Force restart', exact: true }).count() === 1); await t.pic('silent'); await t.dialog.getByRole('button', { name: 'Force restart', exact: true }).click(); await t.row('and that helps', /It runs again\.[\s\S]*Running/, 25_000)
    await t.set({ script: { state: 'stopped', since: new Date(Date.now() - 60_000).toISOString(), starter: null }, pcOn: false }); const has = (what, text) => t.is(what, async () => text.test(await t.pc.innerText()), 12_000, () => t.pc.innerText()); await has('ended in order', /Shut down since \d?\d? ?\w*,? ?\d\d:\d\d/); t.ok('and not "no connection"', !/No connection/.test(await t.pc.innerText())); await t.pic('stopped')
    await t.set({ script: { state: null, since: null } }); await has('not known: both are said', /No connection since[\s\S]*can't be known which one/); t.ok('and not "shut down"', !/Shut down since/.test(await t.pc.innerText())); await t.pic('unknown'); t.ok('no button that can\'t work', await t.pc.locator('.pc-row button, .wk-do button').count() === 0)
  },
  async 'all programs'(t) { for (const name of ['Stop', 'Start', 'Restart']) { await t.button(`${name} all programs`).click({ timeout: 15_000 }); if (name === 'Stop') await password(t); if (await t.until(() => t.dialog.count(), 800)) await t.dialog.getByRole('button', { name, exact: true }).click(); await t.dialog.waitFor({ state: 'hidden' }); await t.is(`${name}: and it is over`, async () => await t.button(name === 'Stop' ? 'Start all programs' : 'Stop all programs').count() === 1 && !(await t.script.innerText()).includes('Shutting'), 20_000) } t.ok('the script ran all the time', /Running/.test(await t.script.innerText())) },
  async 'by keys'(t) {
    const on = () => t.page.evaluate(() => document.activeElement?.ariaLabel || document.activeElement?.innerText || document.activeElement?.id || ''), to = async (name, most = 60) => { for (let i = 0; i < most; i += 1) { if (name.test(await on())) return true; await t.page.keyboard.press('Tab') } return false }
    await t.button('Show the logs').waitFor(); await t.button('Restart the program on the PC').focus(); t.ok('the button by Tab', await to(/^Show the logs/)); await t.page.keyboard.press('Enter'); await wait(500); await t.page.keyboard.type('test'); await t.page.keyboard.press('Enter'); await t.page.locator('.pl-row').first().waitFor(); await t.logs({ quiet: true }); await t.logs({ write: 300, over: 200 }); await wait(1200)
    await t.button('Hide the logs').focus(); t.ok('the lines by Tab', await to(/^What the programs on the PC write/, 12)); const ring = await t.box.evaluate((e) => { const s = getComputedStyle(e); return s.outlineStyle !== 'none' || s.boxShadow !== 'none' }); t.ok('the focus can be seen', ring); await t.page.keyboard.press('Home'); await t.is('Home leads to the first one', () => t.box.evaluate((e) => e.scrollTop < 2), 3000); await t.page.keyboard.press('Tab'); t.ok('then the way down', /newest line|new line/.test(await on()), await on()); await t.page.keyboard.press('Enter'); await t.is('and it is there', () => t.box.evaluate((e) => e.scrollHeight - e.scrollTop - e.clientHeight < 2), 3000); t.ok('the focus stays with the lines', /^What the programs/.test(await on()))
    t.ok('new lines are not read out one by one', await t.box.getAttribute('aria-live') === 'off'); const moves = await t.page.evaluate(() => document.getAnimations().filter((a) => a.effect?.target?.closest?.('.pl')).length); t.ok('with less motion nothing moves', moves === 0, `${moves}`)
  },
}
const HOW = { 'older server': { set: { logs: false, whole: false, speed: 8 } }, 'force in the middle': { set: { speed: 1 }, theme: 'light' }, 'restart the script': { set: { speed: 2 } }, 'by keys': { reducedMotion: 'reduce' }, 'the PC goes and comes': { theme: 'light' }, 'without the starter': { size: [390, 844] }, 'silent and away': { set: { speed: 8 }, theme: 'light' }, 'all programs': { set: { speed: 8 } } }
// How it looks at every size: the lines, only the bad ones, and an order with its steps.
for (const [w, h] of [[320, 640], [360, 740], [768, 1024], [1366, 768], [1920, 1080]]) for (const theme of ['dark', 'light']) {
  PARTS[`at ${w}, ${theme}`] = async (t) => {
    await t.script.waitFor(); await t.fits('closed'); await t.script.scrollIntoViewIfNeeded(); await t.pic('row'); await t.show(); await wait(1200); await t.fits('open'); const edge = await t.page.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), a = r('.pl-in'), b = r('.sv-list'); return [a.left - b.left, a.right - b.right].map(Math.abs) }); t.ok('as wide as the rows above', Math.max(...edge) < 1, edge.join()); await t.page.locator('.pl').evaluate((e) => e.scrollIntoView({ block: 'start' })); await t.pic('open')
    await t.button('Only warnings and errors').click(); await t.fits('only bad ones'); await t.pic('bad'); await t.button('Only warnings and errors').click(); await t.button('Restart the program on the PC').click(); await t.fits('the question'); await t.dialog.getByRole('button', { name: 'Restart', exact: true }).click(); await t.page.locator('.pl-steps').waitFor(); await wait(2500); await t.fits('with the steps'); await t.page.locator('.pl').evaluate((e) => e.scrollIntoView({ block: 'start' })); await t.pic('steps')
  }
  HOW[`at ${w}, ${theme}`] = { size: [w, h], theme, set: { speed: 2 } }
}

const todo = Object.keys(PARTS).filter((name) => !ONLY || new RegExp(ONLY).test(name)).sort((a, b) => /flood|out of/.test(b) - /flood|out of/.test(a)), started = Date.now()
async function lane(api) {
  const server = await standIn(api)
  for (let name; (name = todo.shift());) {
    let t
    try { t = await open(api, name, HOW[name]); await PARTS[name](t); t.ok('no error in the page', !t.errors.length, t.errors.slice(0, 2).join(' | ')) } catch (e) { wrong.push(`${name}: ${e.message}`); console.log(`FAIL  ${name}: ${e.message.split('\n').slice(0, 3).join(' ')}`); await t?.pic('stuck') } finally { await t?.context.close() }
    if (t && !await t.until(async () => (await t.count()).open === 0, 3000)) { wrong.push(name); console.log(`FAIL  ${name}: the window is closed and a stream is still open`) }
    console.log(`${Math.round((Date.now() - started) / 1000)} s  ${name}`)
  }
  server.stop()
}
try { await Promise.all([1, 2].map((n) => lane(PORT + n))) } finally { await browser.close(); if (host) host.kill() }
const left = [...there].filter((n) => !pressed.has(n)).sort(); if (!ONLY) { if (left.length) wrong.push('buttons'); else good += 1 }
console.log(`${there.size} buttons, ${left.length ? `never pressed: ${left.join(' | ')}` : 'every one was pressed'}`)
console.log(`${good} checks are fine, ${wrong.length} are not.`)
process.exit(wrong.length ? 1 : 0)
