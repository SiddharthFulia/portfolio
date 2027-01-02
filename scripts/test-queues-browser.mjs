// In Chrome, with a server that only pretends (scripts/queues/stand-in.mjs): an order that is pressed twice, cut,
// or interrupted by a reload is made once; what becomes of it stands on the page; and Settings → Queues with
// every button. Nothing real is touched.
//
//   VITE_BE_URL=http://localhost:3171 npm run build && node scripts/test-queues-browser.mjs [dist]
//   node scripts/test-queues-browser.mjs http://localhost:3170     a dev server that runs already
//   ONLY='key|sheet' …  only the parts with such a word in their name     SHOTS=some/folder …  also pictures
//   PORT=3170  the page; the stand-in takes the port after it
//   BUILT=http://localhost:4199   the address of the API in that build, if it is another one than that port
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { standIn } from './queues/stand-in.mjs'

const PORT = Number(process.env.PORT || 3170), FROM = process.argv[2] || 'dist', SHOTS = process.env.SHOTS, ONLY = process.env.ONLY && new RegExp(process.env.ONLY)
const { BUILT } = process.env, API = `http://localhost:${PORT + 1}`
const SITE = FROM.startsWith('http') ? FROM : `http://localhost:${PORT}`, LINK = 'https://www.youtube.com/watch?v=aqz-KE-bpKQ'
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
const host = FROM.startsWith('http') ? null : spawn(process.execPath, [fileURLToPath(new URL('./host.mjs', import.meta.url)), FROM, String(PORT)], { stdio: 'ignore' })
const s = standIn(PORT + 1), browser = await chromium.launch({ channel: 'chrome' }), wrong = []
let good = 0

async function open(name, path, { size = [1366, 860], theme = 'dark', token = 'stand-in', how = {}, before, still = false } = {}) {
  s.fresh(); s.set(how); before?.()
  const [width, height] = size, phone = width < 800
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone, colorScheme: theme, reducedMotion: still ? 'reduce' : 'no-preference' })
  await context.addInitScript(([t, k]) => { localStorage.setItem('sid-theme', t); if (k && !localStorage.getItem('put')) { localStorage.setItem('put', '1'); localStorage.setItem('sid-vault-token', k) } }, [theme, token])
  await context.route((u) => u.hostname !== 'localhost', (r) => r.abort())
  if (BUILT && BUILT !== API) await context.route(`${BUILT}/**`, (r) => r.continue({ url: r.request().url().replace(BUILT, API) }))
  const errors = [], tab = async () => {
    const page = await context.newPage()
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|CORS policy|EventSource/.test(m.text())) errors.push(m.text().slice(0, 240)) })
    await page.goto(SITE + path, { timeout: 90_000 })
    return page
  }
  const page = await tab()
  const t = {
    page, context, errors, tab,
    ok: (what, yes, extra = '') => { if (yes) good += 1; else { wrong.push(`${name}: ${what} ${extra}`); console.log(`FAIL  ${name}: ${what}  ${extra}`) } },
    sees: async (what, text, ms = 12_000, on = page) => { const seen = await on.getByText(text).filter({ visible: true }).first().waitFor({ timeout: ms }).then(() => true, () => false); t.ok(what, seen, seen ? '' : `no "${text}"`); return seen },
    until: async (what, yes, ms = 12_000) => { const end = Date.now() + ms; let is; while (!(is = await yes()) && Date.now() < end) await wait(60); t.ok(what, is); return is },
    button: (label, on = page) => on.getByRole('button', { name: label }).filter({ visible: true }).first(),
    pic: async (as) => { if (SHOTS) { await wait(500); await page.screenshot({ path: `${SHOTS}/${name.replace(/\W+/g, '-')}-${as}-${width}-${theme}.png` }) } },
    /** Room for a finger, nothing wider than the page, no word cut off without dots. */
    fits: async (where, inside = '.hs') => {
      await wait(350)
      const small = await page.evaluate((box) => [...document.querySelectorAll(`:is(${box}) :is(button, summary, input:not([type=search]))`)].filter((b) => b.offsetParent && !b.closest('.ant-select, .ant-input-affix-wrapper') && !b.classList.contains('qu-open') && b.getBoundingClientRect().height < 43.5).map((b) => `${b.innerText.slice(0, 20) || b.getAttribute('aria-label')} ${Math.round(b.getBoundingClientRect().height)}`), inside)
      t.ok(`${where}: every button has 44 px`, !small.length, small.slice(0, 5).join(', '))
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); t.ok(`${where}: nothing is wider than the page`, over <= 0, `${over} px`)
      const out = await page.evaluate((box) => [...document.querySelectorAll(`:is(${box}) :is(p, dd, dt, b, h3, h4, span, code, time)`)].filter((e) => { if (!e.offsetParent || e.closest('[aria-hidden=true], .hs-scroll, .ant-select, [data-cards] thead') || getComputedStyle(e).position === 'absolute') return false; const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1) && !e.closest('[role=tablist], .rail, [data-rail]') }).map((e) => e.textContent.slice(0, 30)), inside)
      t.ok(`${where}: no word is outside of the window`, !out.length, out.slice(0, 4).join(' | '))
    },
  }
  return t
}

/* ── An order is made once ── */
const field = (on) => on.getByRole('textbox', { name: 'YouTube link' }), download = async (t, on = t.page, url = LINK) => { await field(on).fill(url); await t.button(/Download MP4/, on).click() }
const made = () => s.jobs.size, keys = () => new Set(s.orders.map((o) => o.key)).size
const rows = (on) => on.locator('.yt-row').count()

const PARTS = {
  'key, one press': ['/yt-dl', {}, async (t) => {
    await download(t); await t.until('the download stands in the list', async () => await rows(t.page) === 1)
    t.ok('one order', made() === 1 && s.orders.length === 1); t.ok('with a key and who it is', /^[\w-]{16,64}$/.test(s.orders[0].key) && !!s.orders[0].who)
    await download(t); await t.until('the same once more is another order', async () => made() === 2); t.ok('under another key', keys() === 2)
  }],
  'key, pressed twice': ['/yt-dl', { how: { slow: 700 } }, async (t) => {
    await field(t.page).fill(LINK); await t.button(/Download MP4/).dblclick(); await t.page.keyboard.press('Enter')
    await t.until('the download stands in the list', async () => await rows(t.page) === 1); await wait(900); t.ok('one job', made() === 1, `${made()} jobs`)
  }],
  'key, cut before the server had it': ['/yt-dl', { how: { cut: 'before' } }, async (t) => {
    await download(t); await t.until('it goes out again by itself', async () => s.orders.length === 2 && await rows(t.page) === 1)
    t.ok('the same key, one job', s.orders.length === 2 && keys() === 1 && made() === 1, `${s.orders.length} sent, ${keys()} keys, ${made()} jobs`); t.ok('no fault is shown', !(await t.page.locator('#yt-link-note').innerText()).trim())
  }],
  'key, cut after the server had it': ['/yt-dl', { how: { cut: 'after', away: 3500 } }, async (t) => {
    await download(t); await t.until('it goes out again by itself, also over a restart', async () => s.orders.length === 2, 20_000); await t.until('the field is empty again', async () => await field(t.page).inputValue() === ''); t.ok('the download stands in the list', await rows(t.page) === 1)
    t.ok('the same key, one job', s.orders.length === 2 && keys() === 1 && made() === 1, `${s.orders.length} sent, ${keys()} keys, ${made()} jobs`)
  }],
  'key, loaded anew in the middle': ['/yt-dl', { how: { cut: 'after', away: 4000 } }, async (t) => {
    await download(t); await t.until('the server has it, and the line is cut', async () => s.orders.length === 1); await wait(300)
    await t.page.reload(); await wait(4200); await download(t); await t.until('the download stands in the list', async () => await rows(t.page) === 1)
    t.ok('the same press, one job', keys() === 1 && made() === 1, `${keys()} keys, ${made()} jobs`)
  }],
  'key, two tabs': ['/yt-dl', {}, async (t) => {
    const other = await t.tab(); await Promise.all([download(t), download(t, other)]); await t.until('each tab gets its own', async () => made() === 2); t.ok('two keys, one person', keys() === 2 && new Set(s.orders.map((o) => o.who)).size === 1)
  }],
  'key, a server from before': ['/yt-dl', { how: { keeps: false, cut: 'after' } }, async (t) => {
    await download(t); await t.until('the page says that no answer came', async () => !!(await t.page.locator('#yt-link-note').innerText()).trim(), 20_000)
    t.ok('nothing is sent twice by itself', s.orders.length === 1); await t.button(/Download MP4/).click(); await t.until('a press is a press', async () => s.orders.length === 2); t.ok('under a new key', keys() === 2)
  }],
  'key, a picture': ['/ai/image?tab=t2i', { how: { cut: 'after' } }, async (t) => {
    await t.page.locator('#image-prompt').fill('a lighthouse in a storm'); await t.page.locator('.st-go').filter({ visible: true }).first().dblclick(); await t.until('it goes out again under its key', async () => s.orders.length === 2)
    t.ok('one picture', made() === 1 && keys() === 1, `${made()} jobs`); await t.page.locator('.ol-head').first().waitFor(); t.ok('what becomes of it stands below', /Waiting in line/.test(await t.page.locator('.ol-head').first().innerText())); await t.pic('ordered')
  }],
  'key, a message of the chat': ['/ai/chat', { how: { cut: 'after' } }, async (t) => {
    const box = t.page.getByRole('textbox', { name: 'Message' }); await box.fill('Good morning'); await t.page.keyboard.press('Enter'); await t.page.keyboard.press('Enter'); await t.until('it goes out again under its key', async () => s.orders.length === 2); await wait(1200)
    t.ok('one answer is made', made() === 1 && keys() === 1, `${made()} runs, ${s.orders.length} sent`)
  }],

  /* ── What becomes of it ── */
  'log on a page': ['/yt-dl', {}, async (t) => {
    await download(t); const log = t.page.locator('.ol'), head = log.locator('.ol-head'); await head.waitFor()
    t.ok('closed it is one line', await log.locator('li').count() === 0 && /Waiting in line/.test(await head.innerText())); t.ok('and asks the server nothing', s.logs === 0 && !s.seen.some((x) => x.includes('/log')))
    await head.click(); await t.sees('open it says what happened', 'Your order was received.'); t.ok('one stream', s.logs === 1); t.ok('the one line knows how many are before it', /2 before it/.test(await head.innerText()))
    s.tell({ lines: [{ n: 2, at: new Date().toISOString(), step: 'line', say: 'In line, 1 before it.', before: 1 }] }); await t.sees('a line goes on in its place', 'In line, 1 before it.'); t.ok('and stands there once', await log.locator('li').count() === 2)
    s.tell({ state: 'processing', lines: [{ n: 3, at: new Date().toISOString(), step: 'taken', say: 'The PC has taken it.' }, { n: 4, at: new Date().toISOString(), step: 'work', say: 'It is being fetched.', part: 0.3 }] }); await t.until('the line follows', async () => /Being made, 30%/.test(await head.innerText()))
    await t.fits('the log', '.ol'); await t.pic('log')
    await head.click(); await t.until('closed the stream ends', async () => s.logs === 0); await head.click(); await t.until('open it goes on from its last line', async () => s.seen.some((x) => /log\?since=\d/.test(x)) || s.logs === 1)
    await hide(t.page, true); await t.until('not while another tab is in front', async () => s.logs === 0); await hide(t.page, false); await t.until('back again', async () => s.logs === 1)
  }],
  'log that isn\'t there': ['/yt-dl', { how: { log: 'none' } }, async (t) => { await download(t); await t.page.locator('.ol-head').click(); await t.sees('it says so', 'There is no log for this one.'); await wait(1500); t.ok('and isn\'t asked for again', s.seen.filter((x) => x.includes('/log')).length === 1) }],

  /* ── The PC ── */
  'pc on without the program': ['/yt-dl', { how: { pc: { on: true, runs: { picture: true } } } }, async (t) => { await t.sees('the sentence', 'My PC is on, but the program for this isn\'t running. It waits and starts when it\'s back.'); await t.fits('the page', '.wp'); await t.pic('idle') }],
  'pc hints stay': ['/ai/audio', { how: { pc: { on: true, runs: { picture: true } } } }, async (t) => { await t.sees('the sentence', /My PC is on, but the program for this isn't running\. It waits in line and starts when it runs again\./); t.ok('the faster ways are offered', await t.button('Instant voice').isVisible()); t.ok('nothing says soon', !/starts? soon|starting soon/i.test(await t.page.locator('main, #root').first().innerText())); await t.pic('idle') }],
  'pc runs it': ['/ai/audio', { how: { pc: { on: true, runs: { sound: true } } } }, async (t) => { await t.sees('the PC is on', 'My PC is on'); t.ok('no hint', !(await t.page.getByText('Works right away').count())) }],
  'pc off': ['/ai/audio', { how: { pc: { on: false, runs: {} } } }, async (t) => { await t.sees('the PC is off', 'My PC is off right now. It waits in line and starts when the PC is back.') }],
  'pc, a server from before': ['/ai/audio', { how: { pc: false } }, async (t) => { await t.sees('as ever', 'My PC is on') }],
  'pc on the hub': ['/ai', { how: { pc: { on: true, runs: { video: true } } } }, async (t) => { await t.sees('tools without their program are marked', 'Later, its program is off'); t.ok('and only those', await t.page.locator('.ai-later').count() === 3, String(await t.page.locator('.ai-later').count())) }],
}
const hide = (page, yes) => page.evaluate((h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')) }, yes)

/* ── Settings → Queues ── */
const TAB = '/settings?tab=queues', list = (t) => t.page.locator('.qu-row'), card = (t) => t.page.locator('.qu-card').filter({ visible: true })
const posts = (verb) => s.seen.filter((x) => x.startsWith('POST') && x.endsWith(`/${verb}`)).length
const LINE = '.qu-table tbody > tr'
const ready = async (t) => { await t.page.locator(LINE).first().waitFor({ timeout: 60_000 }); await list(t).first().waitFor() }
Object.assign(PARTS, {
  'queues at a glance': [TAB, {}, async (t) => {
    await ready(t); await t.sees('all is well', 'Everything moves'); t.ok('the PC stands there', await t.page.getByText('The PC is on', { exact: true }).isVisible())
    t.ok('no rows of zeros', await t.page.locator(LINE).filter({ visible: true }).count() === 5); await t.button('Show all 15').click(); t.ok('they can be opened', await t.page.locator(LINE).filter({ visible: true }).count() === 15)
    t.ok('the technical name is beside it', await t.page.getByText('video_fast_queue, video_quality_queue').isVisible()); t.ok('nobody is never said of the PC', !/nobody/i.test(await t.page.locator('.hs').innerText())); await t.fits('everything open')
    const at = () => t.page.locator(`${LINE} > [data-num]`).evaluateAll((all) => all.map((e) => Math.round(e.getBoundingClientRect().right))), was = await at(); s.line('image', { waiting: 128, finishedToday: 1024 }); await t.sees('numbers change by themselves', '1,024'); t.ok('and nothing moves', JSON.stringify(await at()) === JSON.stringify(was))
    s.line('image', { waiting: 3, working: 0, oldestAt: new Date(Date.now() - 20 * 60_000).toISOString() }); await t.sees('stuck is said at once', 'Pictures: stuck'); await t.pic('stuck')
    await t.button('Show the messages of Pictures').click(); await t.until('its button leads to what waits', async () => await list(t).count() === 3 && /Waiting/.test(await list(t).first().innerText()))
    s.pc({ on: false, lastSeenAt: new Date(Date.now() - 3 * 3600_000).toISOString(), runs: {} }); await t.sees('the cause, if it is the PC', 'The PC is off'); await t.sees('and since when', 'The PC was last heard of 3 h ago')
    s.pc({ on: true, runs: { picture: false } }); await t.sees('or one of its programs', /The PC is on, but the program for this isn't running\./)
  }],
  'queues, a line and its messages': [TAB, {}, async (t) => {
    await ready(t); await t.page.getByRole('button', { name: 'Videos', exact: true }).click(); await t.until('only its messages', async () => (await list(t).allInnerTexts()).every((x) => /Videos/.test(x)) && await list(t).count() > 5)
    t.ok('the focus goes along', await t.page.evaluate(() => document.activeElement?.classList.contains('qu-side'))); await t.sees('what the broker says', /broker/i); await t.pic('line')
    const n = await list(t).count(); s.add({ ...s.world.messages.find((m) => m.queue === 'video' && m.state === 'queued'), id: '99001', job: '99001', queuedAt: new Date().toISOString() }); await t.sees('a new one comes by itself', 'Number 99001'); t.ok('on top', /99001/.test(await list(t).first().innerText()) && await list(t).count() === n + 1)
    s.change('99001', { state: 'processing', startedAt: new Date().toISOString(), attempt: 1 }); await t.until('and goes on', async () => /At work/.test(await list(t).first().innerText()))
    s.add({ ...s.world.messages.find((m) => m.queue === 'image'), id: '99002', job: '99002' }); await wait(400); t.ok('others stay away', !(await t.page.getByText('Number 99002').count()))
    await t.page.getByRole('button', { name: 'Failed', exact: true }).or(t.page.getByRole('tab', { name: 'Failed', exact: true })).or(t.page.getByRole('radio', { name: 'Failed', exact: true })).first().click(); await t.until('only failed ones', async () => await list(t).count() > 0 && (await list(t).allInnerTexts()).every((x) => /Failed/.test(x)))
  }],
  'queues, search and older ones': [TAB, {}, async (t) => {
    await ready(t); t.ok('50 at first', await list(t).count() === 50); await t.button('Show older ones').click(); await t.until('50 more', async () => await list(t).count() === 100); s.set({ queues: 'again' }); await wait(1500); t.ok('they stay when the line broke', await list(t).count() === 100)
    await t.button('Show older ones').click(); await t.until('the last ones', async () => await list(t).count() === s.world.messages.length); t.ok('then there are no more', !(await t.page.getByRole('button', { name: 'Show older ones' }).count()))
    const find = t.page.getByLabel('Find a message by the beginning of its number'), job = s.world.messages[60].job; await find.fill(`#${job}`); await t.until('found by its number', async () => await list(t).count() === 1 && (await list(t).first().innerText()).includes(job))
    await find.fill('777'); await t.sees('nothing is found', 'No number begins with "777".'); await t.button('Show all messages').click(); await t.until('all of them again', async () => await list(t).count() === 50); t.ok('the field is empty', await find.inputValue() === '')
  }],
  'queues, one message': [TAB, {}, async (t) => {
    await ready(t); await t.page.getByRole('button', { name: /damaged/ }).click(); const c = card(t)
    await t.sees('its content', '1024 x 1024'); t.ok('its way', /Received[\s\S]*In line[\s\S]*Taken[\s\S]*Failed/.test(await c.locator('.qu-way').innerText())); t.ok('which attempt', /3rd try/.test(await c.innerText())); t.ok('the fault in words', /could not be opened/.test(await c.locator('.qu-fault').innerText()))
    await c.getByText('The message itself').click(); t.ok('as it goes to the broker', /jobId/.test(await c.locator('.qu-body').innerText())); await t.sees('its log', 'The PC has taken it.')
    await c.getByRole('button', { name: 'Try again' }).dblclick(); await t.sees('it is back', /back in line/); t.ok('a double click is one press', posts('again') === 1, String(posts('again'))); await t.until('its state follows', async () => /Waiting/.test(await c.locator('.qu-now').innerText())); await t.until('its log goes on', async () => /Waiting in line/.test(await c.locator('.ol-head').innerText()))
    const out = c.getByRole('button', { name: 'Take it out' }); await out.click(); const ask = t.page.getByRole('dialog').filter({ hasText: 'Take this out of the queue?' }); await ask.waitFor(); t.ok('no second password', !(await ask.locator('input[type=password]').count())); await t.pic('question')
    await t.page.keyboard.press('Escape'); await ask.waitFor({ state: 'hidden' }); t.ok('nothing happened', posts('out') === 0); await out.click(); await ask.getByRole('button', { name: 'Take it out' }).dblclick(); await t.sees('it is out', /taken out\./); t.ok('once', posts('out') === 1, String(posts('out'))); await t.until('and says so', async () => /Stopped/.test(await c.locator('.qu-now').innerText()))
    t.ok('the focus isn\'t lost', await t.page.evaluate(() => document.activeElement && document.activeElement !== document.body))
  }],
  'queues, stop what is at work': [TAB, {}, async (t) => {
    await ready(t); await list(t).filter({ hasText: 'At work' }).filter({ hasText: 'Pictures' }).click(); await card(t).getByRole('button', { name: 'Stop it' }).click(); const ask = t.page.getByRole('dialog').filter({ hasText: 'Stop this job?' }); await ask.waitFor(); t.ok('the question says what is lost', /is lost/.test(await ask.innerText())); await ask.getByRole('button', { name: 'Stop it' }).click(); await t.until('stopped', async () => /Stopped/.test(await card(t).locator('.qu-now').innerText()))
  }],
  'queues, empty a whole one': [TAB, { how: { tell: 6000 } }, async (t) => {
    await ready(t); const go = () => t.button('Empty this queue'), ask = t.page.getByRole('dialog'), asked = () => s.seen.filter((x) => /\/empty/.test(x)).length, row = (name) => t.page.locator(LINE).filter({ hasText: name }).first()
    t.ok('not for all at once', !(await go().count())); await t.page.getByRole('button', { name: 'Exports of the editor', exact: true }).click(); s.line('export', { waiting: 1 }); await wait(300); t.ok('not where it can\'t be done', !(await go().count())); await t.page.getByRole('button', { name: 'Downloads', exact: true }).click(); await wait(300); t.ok('not where nothing waits', !(await go().count()))
    await t.page.getByRole('button', { name: 'Pictures', exact: true }).click(); await go().waitFor(); t.ok('the button is a quiet one', !/danger/.test(await go().getAttribute('class'))); await t.fits('the line'); await t.pic('button'); await go().click(); await t.sees('the question names the queue', 'Empty the queue "Pictures"?'); await t.sees('and how many', '3 orders wait'); await t.sees('and what goes on', '1 at work, that one goes on'); await t.sees('and the way back', /only put them back one by one/)
    t.ok('Cancel has the focus', /Cancel/.test(await t.page.evaluate(() => document.activeElement?.innerText))); await t.pic('question'); s.add({ ...s.world.messages.find((m) => m.queue === 'image' && m.state === 'queued'), id: '99003', job: '99003' }); s.line('image', { waiting: 4 }); await t.sees('the number goes on', '4 orders wait')
    await t.page.keyboard.press('Escape'); await ask.waitFor({ state: 'hidden' }); t.ok('nothing was asked for', asked() === 0); await go().click(); const at = Date.now(); await ask.getByRole('button', { name: 'Empty it' }).dblclick(); await ask.waitFor({ state: 'hidden' })
    await t.sees('it says what became of it', 'Pictures: 4 orders taken out.'); t.ok('asked for once, with the owner\'s day', asked() === 1 && s.seen.some((x) => /lines\/image\/empty\?since=\d+$/.test(x)), s.seen.filter((x) => /empty/.test(x)).join(' ')); t.ok('nothing waits in the list', !(await list(t).filter({ hasText: 'Waiting' }).count())); t.ok('before the stream has said so', Date.now() - at < 6000, `${Date.now() - at} ms`)
    t.ok('the row says so too', await row('Pictures').locator('[data-num]').first().innerText() === '0', await row('Pictures').innerText()); t.ok('what is at work goes on', await list(t).filter({ hasText: 'At work' }).count() === 1); t.ok('the button is gone, the focus is not lost', !(await go().count()) && await t.page.evaluate(() => document.activeElement?.classList.contains('qu-side'))); await wait(Math.max(0, at + 6600 - Date.now()))
    t.ok('the stream agrees', !(await list(t).filter({ hasText: 'Waiting' }).count()) && await list(t).filter({ hasText: 'Stopped' }).count() >= 4); t.ok('other queues are left alone', s.world.messages.some((m) => m.queue === 'video' && m.state === 'queued')); await t.pic('empty')
    s.line('agents', { waiting: 2 }); await t.page.getByRole('button', { name: 'Chat', exact: true }).click(); await go().click(); await t.sees('the chat has no way back', /They can't be brought back/)
  }],
  'queues, emptying that fails': [TAB, {}, async (t) => {
    await ready(t); await t.page.getByRole('button', { name: 'Pictures', exact: true }).click(); await t.button('Empty this queue').click(); const ask = t.page.getByRole('dialog'), go = ask.getByRole('button', { name: 'Empty it' }), says = async (what, text) => t.until(what, async () => text.test(await ask.getByRole('alert').innerText()))
    s.set({ press: 'broken' }); await go.click(); await says('a fault is said, and where to read what stayed', /could not write that down.*still waits/); await t.sees('all of them stayed', '3 orders wait'); await t.pic('fault')
    s.set({ press: 'lost' }); await go.click(); await says('a lost answer claims nothing', /isn't clear yet/); await t.sees('the stream brings the truth', 'Nothing waits any more'); s.set({ press: null }); await go.click(); await t.sees('pressing again does no harm', 'Pictures: nothing was taken out, nothing waited any more.')
    await t.page.getByRole('button', { name: 'Videos', exact: true }).click(); s.set({ press: 'quiet', tell: 50, late: 2500 }); await t.button('Empty this queue').click(); await go.click()
    await t.until('the stream is quicker than the answer', async () => !s.world.lines.find((l) => l.label === 'Videos').waiting); await wait(900); t.ok('the question stands still once it is pressed', /1 order waits/.test(await ask.innerText()) && !/Nothing waits/.test(await ask.innerText()), await ask.innerText()); await t.pic('waits'); await t.sees('a broker that says nothing is no failure', 'Videos: 1 order taken out. The broker didn\'t answer, but the order is out all the same.'); await t.pic('quiet')
  }],
  ...Object.fromEntries([[320, 'dark'], [360, 'light']].map(([width, theme]) => [`queues, empty one on a phone ${width}`, [TAB, { size: [width, 780], theme }, async (t) => {
    await ready(t); await t.page.getByRole('button', { name: 'Videos', exact: true }).click(); await t.button('Empty this queue').waitFor(); await t.fits('the line'); await wait(500); await t.pic('button'); await t.button('Empty this queue').click(); await t.sees('one alone is called one', '1 order waits'); await t.fits('the question', '.cr-ask'); await t.pic('question')
    await t.page.getByRole('dialog').getByRole('button', { name: 'Empty it' }).click(); await t.sees('done', 'Videos: 1 order taken out.')
  }]])),
  ...Object.fromEntries([[1366, 'dark'], [360, 'light']].map(([width, theme]) => [`queues, programs of visitors ${width}`, [TAB, { how: { programs: true }, size: [width, 860], theme }, async (t) => {
    await ready(t); await t.sees('their messages are not among all, and that is said', 'Programs of visitors aren\'t in here. Choose that queue to see them.'); t.ok('none of them is there', !/run_|Two numbers/.test(await list(t).first().evaluate((e) => e.closest('ul').innerText))); await t.fits('the list of all')
    await t.page.getByRole('button', { name: 'Programs of visitors', exact: true }).click(); await t.until('its own five', async () => await list(t).count() === 5); t.ok('the sentence is gone', !(await t.page.getByText(/aren't in here/).count())); t.ok('it can\'t be emptied from here', !(await t.button('Empty this queue').count())); t.ok('the way without a question carries the name of the queue', /Programs of visitors/.test(await list(t).nth(3).innerText())); await t.fits('the line'); await t.pic('line')
    await list(t).nth(2).click(); const c = card(t); await t.until('language and kind', async () => /Language\s*C\+\+23, GCC 15/.test(await c.innerText()) && /Kind\s*Submit/.test(await c.innerText())); t.ok('nothing to press for it', !(await c.getByRole('button', { name: /Try again|Take it out|Stop it/ }).count())); t.ok('one try isn\'t counted', !/ try/.test(await c.innerText())); await t.fits('the card'); await t.pic('card')
    if (width < 1024) { await t.button('All messages').click(); await wait(500) }
    await t.page.getByRole('button', { name: 'Stopped', exact: true }).or(t.page.getByRole('tab', { name: 'Stopped', exact: true })).or(t.page.getByRole('radio', { name: 'Stopped', exact: true })).first().click(); await t.sees('so long they are kept', 'Nothing was stopped in the last hour.')
  }]])),
  'queues, a press that fails': [TAB, {}, async (t) => {
    await ready(t); await t.page.getByRole('button', { name: /damaged/ }).click(); s.set({ press: 'broken' }); await t.sees('the content may fail', 'What was ordered'); const go = card(t).getByRole('button', { name: 'Try again' }).first()
    await go.click(); await t.until('a fault is said', async () => !!(await card(t).locator('.qu-wrong').innerText()).trim()); s.set({ press: null })
    Object.assign(s.world.messages.find((m) => m.attempt === 3), { can: [] }); await go.click(); await t.sees('too late isn\'t a fault', /nothing to try again/)
  }],
  'queues, the server goes and comes back': [TAB, {}, async (t) => {
    await ready(t); s.set({ queues: 'silent' }); await t.sees('it says that this is from before', /numbers from before/); t.ok('and keeps them', await list(t).count() === 50); await t.pic('away'); s.set({ queues: 'again' }); await t.until('it goes on by itself', async () => !(await t.page.getByText(/numbers from before/).count()))
    await hide(t.page, true); await t.until('nobody looks, nothing is open', async () => s.watching() === 0); await hide(t.page, false); await t.until('somebody looks', async () => s.watching() === 1)
    await t.page.getByRole('tab', { name: 'Keep-alive' }).click(); await t.until('another tab of the settings ends it', async () => s.watching() === 0); await t.page.getByRole('tab', { name: 'Queues' }).click(); await t.until('back in it, it goes on', async () => s.watching() === 1 && await list(t).count() === 50)
  }],
  'queues, vault closed': [TAB, { how: { queues: 'vault' } }, async (t) => { await t.sees('it says so', 'The vault is closed'); t.ok('with a button', await t.button('Open the vault').isVisible()); const n = s.seen.length; await wait(3000); t.ok('nobody asks meanwhile', s.seen.length === n, s.seen.slice(n).join()); s.set({ queues: 'new' }); await t.page.evaluate(() => { localStorage.setItem('sid-vault-token', 'stand-in'); dispatchEvent(new Event('sid-vault-change')) }); await ready(t); t.ok('once it is open, it goes on by itself', true) }],
  'queues, a server from before': [TAB, { how: { queues: 'old' } }, async (t) => { await t.sees('it says so', 'This server can\'t show that yet') }],
  'queues, no list yet': [TAB, { how: { queues: 'none' } }, async (t) => { await t.sees('the lines are there', 'Every queue'); await t.sees('and why there are no messages', /hasn't made its list of messages yet/) }],
  'queues, nobody answers': [TAB, { how: { queues: 'silent' } }, async (t) => { await t.page.getByRole('alert').first().waitFor(); s.set({ queues: 'again' }); await t.button('Try again').click(); await ready(t); t.ok('then it is there', true) }],
  'queues as a sheet': [TAB, { size: [360, 780] }, async (t) => {
    await ready(t); t.ok('a short list', await list(t).count() === 12); await t.button('Show more').click(); t.ok('more of it', await list(t).count() === 37); t.ok('nothing is chosen by itself', !(await card(t).count()))
    const sheet = t.page.locator('dialog.hs-over[open]'); await list(t).nth(3).click(); await sheet.waitFor(); await wait(500); const box = await sheet.boundingBox(); t.ok('from below, as wide as the window', Math.abs(box.y + box.height - 780) < 2 && box.width === 360 && box.y > 40, JSON.stringify(box)); await t.fits('the sheet', 'dialog[open]'); await t.pic('sheet')
    await t.page.goBack(); await sheet.waitFor({ state: 'hidden' }); t.ok('back closes it', /tab=queues/.test(t.page.url())); await list(t).nth(3).click(); await sheet.waitFor(); await wait(400); await t.page.touchscreen.tap(180, 20); await sheet.waitFor({ state: 'hidden' }); t.ok('a tap beside it too', true)
    await list(t).filter({ hasText: 'Waiting' }).first().click(); await sheet.waitFor(); await sheet.getByRole('button', { name: 'Take it out' }).click(); const ask = t.page.getByRole('dialog').filter({ hasText: 'Take this out of the queue?' }).last(); await ask.getByRole('button', { name: 'Cancel' }).waitFor(); await t.pic('question'); await t.page.keyboard.press('Escape'); await ask.getByRole('button', { name: 'Cancel' }).waitFor({ state: 'hidden' }); t.ok('Escape takes back the question, not the sheet', await sheet.isVisible() && posts('out') === 0); await sheet.getByRole('button', { name: 'Take it out' }).first().click(); await ask.getByRole('button', { name: 'Cancel' }).waitFor(); await ask.getByRole('button', { name: 'Take it out' }).last().click(); await t.until('a question over the sheet works', async () => posts('out') === 1); await t.until('the message says so', async () => /Stopped/.test(await card(t).locator('.qu-now').innerText())); await sheet.getByRole('button', { name: 'All messages' }).click(); await sheet.waitFor({ state: 'hidden' })
  }],
  'queues with the keyboard': [TAB, { still: true }, async (t) => {
    await ready(t); const line = t.page.getByRole('button', { name: 'Chat', exact: true }); await line.focus(); await t.page.keyboard.press('Enter'); await t.until('a line by Enter', async () => (await list(t).allInnerTexts()).every((x) => /Chat/.test(x))); await list(t).nth(1).focus(); await t.page.keyboard.press('Space'); t.ok('a message by the space bar', await list(t).nth(1).getAttribute('aria-pressed') === 'true'); await t.sees('beside the list', 'What was ordered')
    const moves = await t.page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.target?.closest?.('.hs') && a.effect.getTiming().iterations === Infinity).length); t.ok('less movement is respected', moves === 0, String(moves))
  }],
  'one line on the overview': ['/settings', {}, async (t) => { await t.sees('how they stand', /Queues: everything moves/); t.ok('the old table is gone', !(await t.page.getByText(/Purge/).count())); await t.pic('overview'); await t.button('Open the queues').click(); await ready(t); t.ok('it leads there', /tab=queues/.test(t.page.url())) }],
  ...Object.fromEntries([[1366, 'dark'], [360, 'light']].map(([width, theme]) => [`one line on the overview, a server from before ${width}`, ['/settings', { how: { queues: 'old' }, size: [width, 860], theme }, async (t) => {
    const box = t.page.getByRole('region', { name: 'Queues' }), ask = t.page.getByRole('dialog'), purges = () => s.seen.filter((x) => /purge/.test(x)).length
    await t.sees('the queues of its broker', 'image_enhance_queue'); const line = (n) => box.locator('tbody > tr').nth(n).innerText().then((x) => x.replace(/\s+/g, ' ')); t.ok('what waits', /^image_enhance_queue .*\b3\b.*\b1\b/.test(await line(0)), await line(0)); t.ok('and where no program comes', /^video_quality_queue .*\b1\b.*none/.test(await line(1)), await line(1)); t.ok('no way to a tab that can\'t show them', !(await t.button('Open the queues').count()))
    await box.scrollIntoViewIfNeeded(); await t.fits('the list', 'section[aria-label=Queues]'); await t.pic('before'); const gap = await box.evaluate((e) => { const r = e.getBoundingClientRect(); return Math.min(...[...e.querySelectorAll('h2, h3, p, td button')].filter((x) => x.offsetParent).flatMap((x) => { const q = x.getBoundingClientRect(); return [q.left - r.left, r.right - q.right] })) }); t.ok('nothing touches the edge', gap >= 12, `${gap} px`); await box.getByRole('button', { name: 'Show all 9' }).click(); await t.sees('the others too', 'keep_alive'); await t.fits('the whole list', 'section[aria-label=Queues]')
    await t.button('Empty image_enhance_queue').click(); await t.sees('it asks first', /All 3 messages in it will be thrown away/); t.ok('Cancel has the focus', /Cancel/.test(await t.page.evaluate(() => document.activeElement?.innerText))); await t.pic('question'); await ask.getByRole('button', { name: 'Cancel' }).click(); await ask.waitFor({ state: 'hidden' }); t.ok('nothing was thrown away', purges() === 0)
    s.set({ press: 'broken' }); await t.button('Empty image_enhance_queue').click(); await ask.getByRole('button', { name: 'Empty it' }).click(); await t.until('a fault is said in the question', async () => (await ask.getByRole('alert').innerText()).length > 10); t.ok('it still has them', s.broker[0].messageCount === 3)
    s.set({ press: null }); await ask.getByRole('button', { name: 'Empty it' }).dblclick(); await ask.waitFor({ state: 'hidden' }); await t.until('then it is empty', async () => !(await t.button('Empty image_enhance_queue').count())); t.ok('once, and only this one', purges() === 2 && s.broker[0].messageCount === 0 && s.broker[1].messageCount === 1, `${purges()} requests`)
    s.set({ queues: 'new' }); await t.page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await t.sees('the next version brings the line', /Queues: everything moves/)
  }]])),
})
for (const width of [320, 360, 768, 1366, 1920]) for (const theme of ['dark', 'light']) PARTS[`look ${width} ${theme}`] = [TAB, { size: [width, width < 800 ? 780 : 900], theme }, async (t) => {
  await ready(t); await t.fits('the tab'); await t.pic('top')
  const edges = await t.page.evaluate(() => [...new Set([...document.querySelectorAll('.hs > section, .hs > .hs-two')].map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.left)} ${Math.round(r.right)}` }))]); t.ok('every part has the width of the page', edges.length === 1, edges.join(', '))
  await t.page.locator('.qu-side').scrollIntoViewIfNeeded(); await t.page.evaluate(() => document.querySelector('.qu-side').scrollIntoView({ block: 'start' })); await t.pic('messages')
}]

for (const [name, [path, how, part]] of Object.entries(PARTS)) {
  if (ONLY && !ONLY.test(name)) continue
  let t; const from = Date.now(), before = wrong.length
  try { t = await open(name, path, how); await part(t); t.ok('no fault in the console', !t.errors.length, t.errors.slice(0, 2).join(' | ')) } catch (e) { wrong.push(`${name}: ${e.message.split('\n')[0]}`); console.log(`FAIL  ${name}: ${e.message.split('\n').slice(0, 4).join(' ')}`); if (SHOTS) await t?.page.screenshot({ path: `${SHOTS}/${name.replace(/\W+/g, '-')}-fail.png` }).catch(() => {}) }
  console.log(`${wrong.length > before ? 'bad ' : 'good'}  ${name}  ${((Date.now() - from) / 1000).toFixed(1)} s`)
  await t?.context.close()
}
await browser.close(); s.close(); host?.kill()
console.log(`\n${good} good, ${wrong.length} wrong`); for (const w of wrong) console.log(`  ${w}`)
process.exit(wrong.length ? 1 : 0)
