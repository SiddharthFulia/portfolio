// Clicks through what Settings → Storage recommends to remove, in Chrome, with a server that only
// pretends (scripts/care/stand-in.mjs with advice: true): the whole way with a finger on a phone,
// upright and sideways, on a slow line, with a locked screen, without a net and from another device;
// every mark, and every state the server's look can be in. Nothing real is touched.
//
//   VITE_BE_URL=http://localhost:3171 npm run build && node scripts/test-care-unused-browser.mjs [dist]
//   BASE=http://localhost:3188   a page that is served already, instead of a build
//   ONLY='phone|keyboard' …      only the parts with such a word in their name      SHOTS=some/folder …   also pictures
//   PORT=3170                    the page; the stand-in takes the port after it      BUILT=…   the API address in the build
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { standIn } from './care/stand-in.mjs'

const PORT = Number(process.env.PORT || 3170), API = PORT + 1, BUILT = process.env.BUILT || 'http://localhost:3171', BASE = process.env.BASE || `http://localhost:${PORT}`, { SHOTS, ONLY } = process.env
const wait = (ms) => new Promise((done) => setTimeout(done, ms)), PAGE = `${BASE}/settings?tab=storage`
const host = process.env.BASE ? null : spawn(process.execPath, [fileURLToPath(new URL('./host.mjs', import.meta.url)), process.argv[2] || 'dist', String(PORT)], { stdio: 'ignore' })
const browser = await chromium.launch({ channel: 'chrome' }), server = await standIn(API), wrong = []
let good = 0, name = ''
const ok = (what, yes, extra = '') => { if (yes) good += 1; else { wrong.push(`${name}: ${what}`); console.log(`FAIL  ${name}: ${what}  ${extra}`) } }
const tell = async (body) => { for (let i = 0; ; i++) try { return await fetch(`http://localhost:${API}/__set`, { method: 'POST', body: JSON.stringify(body) }) } catch (e) { if (i > 60) throw e; await wait(500) } }
const asked = async () => (await (await fetch(`http://localhost:${API}/__asked`)).json()).data
const orders = async () => (await asked()).filter((a) => a.at === 'POST /api/admin/care/jobs').map((a) => a.body)
const closers = []

/** A device of its own. `phone`: with a finger, no mouse. */
async function device({ size = [1366, 768], theme = 'dark', phone = size[0] < 800 || size[1] < 500, token = 'stand-in', script, ...more } = {}) {
  const [width, height] = size, context = await browser.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone, colorScheme: theme, ...more })
  closers.push(() => context.close())
  await context.addInitScript(([t, k]) => { if (!localStorage.getItem('put')) { localStorage.setItem('put', '1'); localStorage.setItem('sid-theme', t); if (k) localStorage.setItem('sid-vault-token', k) } }, [theme, token])
  if (script) await context.addInitScript(script)
  // The times of the looks the page has heard of, of the server and of the home folder.
  await context.addInitScript(() => { window.looks = []; window.homeLooks = []; const real = window.fetch; window.fetch = async (...a) => { const r = await real(...a), at = String(a[0]?.url ?? a[0]); if (/\/admin\/care(\/home)?$/.test(at) && r.ok) r.clone().json().then((d) => { const home = at.endsWith('/home'), when = home ? d.data?.lookedAt : d.data?.advice?.lookedAt; if (when) window[home ? 'homeLooks' : 'looks'].push(when) }).catch(() => {}); return r } })
  await context.route((u) => u.hostname !== 'localhost', (r) => r.abort())
  if (BUILT !== `http://localhost:${API}`) await context.route(`${BUILT}/**`, (r) => r.continue({ url: r.request().url().replace(BUILT, `http://localhost:${API}`) }))
  const open = async (url = PAGE) => {
    const page = await context.newPage(), errors = []
    page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|CORS policy/.test(m.text())) errors.push(m.text().slice(0, 240)) })
    const press = (what) => (phone ? what.tap() : what.click()), dialog = page.getByRole('dialog'), dock = page.locator('.cr-dock'), card = page.locator('.ad')
    const t = {
      page, context, dialog, dock, card, errors, press, phone,
      cdp: await context.newCDPSession(page),
      pic: (as) => SHOTS && page.screenshot({ path: `${SHOTS}/${name.replace(/\W+/g, '-')}-${as}-${width}-${theme}.png` }),
      button: (label, exact = false) => page.getByRole('button', { name: label, exact }),
      go: card.locator('.ad-do button').first(), box: (label) => card.getByRole('checkbox', { name: label }), row: (label) => page.locator('.cr-item').filter({ hasText: label }).getByRole('checkbox'),
      says: async () => (await card.innerText()).replace(/\s+/g, ' '),
      sees: async (what, text, ms = 15_000) => { const seen = await page.getByText(text).first().waitFor({ timeout: ms }).then(() => true, () => false); ok(what, seen, seen ? '' : `no "${text}", the card says: ${(await card.innerText({ timeout: 500 }).catch(() => 'nothing')).replace(/\s+/g, ' ').slice(0, 200)}`); return seen },
      head: async (what, text, ms = 20_000) => { const seen = await dock.getByRole('heading', { name: text }).waitFor({ timeout: ms }).then(() => true, () => false); ok(what, seen, seen ? '' : `the edge says "${await dock.innerText().catch(() => 'nothing')}"`); return seen },
      ready: async () => ok('the card is there', await card.locator('.ad-hero').waitFor({ timeout: 60_000 }).then(() => true, () => false)),
      /** The large number runs to its value, so it is waited for. */
      number: async (what, text) => { let said; for (let i = 0; i < 20; i++) { said = await t.says(); if (said.includes(text)) return ok(what, true); await wait(250) } return ok(what, false, said.slice(0, 160)) },
      /** What just went isn't offered again, not for a moment: while the disk is measured and after it. */
      offers: async () => { const said = new Set(); for (let i = 0; i < 40; i++) { said.add(/[\d.]+ GB can go/.exec(await t.says())?.[0] ?? 'nothing'); await wait(80) } ok('what just went isn\'t offered again, not for a moment', [...said].join() === 'nothing', [...said].join(' · ')) },
      /** Everything a finger needs has 44 px, nothing is wider than the page, nothing in the card is cut or scrolls. */
      fits: async (where) => {
        await wait(400)
        const bad = await page.evaluate(() => {
          const seen = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.offsetParent), said = []
          for (const e of seen('.ad button, .ad label, .cr-dock button, .cr-lines button, .cr-home button, .ant-modal .cr-ask button, .ant-modal .ant-input-affix-wrapper')) { const r = e.getBoundingClientRect(); if (r.height < 43.5 || r.width < 43.5) said.push(`${(e.innerText || e.ariaLabel || e.className).slice(0, 30)} ${Math.round(r.width)}x${Math.round(r.height)}`) }
          for (const e of seen('.ad *')) { const s = getComputedStyle(e); if (/auto|scroll/.test(s.overflowY + s.overflowX) && e.tagName !== 'INPUT') said.push(`scrolls: ${e.className}`); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 24 && s.display !== 'inline') said.push(`cut: ${String(e.className).slice(0, 30)} ${e.scrollWidth}>${e.clientWidth}`) }
          const from = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().left }
          for (const li of seen('.cr-lines li:has(.ad-under)')) { const name = from(li.querySelector('.cr-item .ant-checkbox-wrapper > span:last-child, .cr-item > span')); for (const p of li.querySelectorAll(':scope > p')) if (Math.abs(from(p) - name) > 1.5) said.push(`not below its name: ${p.innerText.slice(0, 30)} ${from(p) - name}`) }
          const card = document.querySelector('.ad')?.getBoundingClientRect(), disk = document.querySelector('.ad ~ section')?.getBoundingClientRect()
          if (card && disk && (Math.abs(card.left - disk.left) > 1 || Math.abs(card.right - disk.right) > 1)) said.push(`the card isn't as wide as the one below: ${card.left} to ${card.right}, ${disk.left} to ${disk.right}`)
          const over = document.documentElement.scrollWidth - innerWidth; if (over > 0) said.push(`${over} px wider than the page`)
          return said
        })
        ok(`${where}: room for a finger, nothing cut, nothing scrolls`, !bad.length, bad.slice(0, 4).join(' · '))
      },
      /** One sum everywhere: the ticked boxes of the card, its button, and the boxes of the rows below. */
      same: async (where) => {
        const r = await page.evaluate(() => {
          const mb = (x) => { const [, n, u] = /([\d.]+) (GB|MB)/.exec(x) ?? []; return n ? n * (u === 'GB' ? 1024 : 1) : 0 }, rows = [...document.querySelectorAll('.ad-row')].filter((e) => e.querySelector('input')?.checked)
          const below = [...document.querySelectorAll('.cr-item')].filter((e) => e.querySelector('input')?.checked)
          return { card: rows.reduce((n, e) => n + mb(e.querySelector('.ad-size').innerText), 0), cards: rows.length, below: below.reduce((n, e) => n + mb(e.querySelector('button')?.innerText ?? ''), 0), belows: below.length, button: mb(document.querySelector('.ad-do button')?.innerText ?? ''), hidden: [...document.querySelectorAll('.ad-row')].length }
        })
        ok(`${where}: one sum everywhere`, Math.abs(r.below - r.button) < 80 && r.belows >= r.cards, JSON.stringify(r)); return r
      },
    }
    await page.goto(url, { timeout: 120_000, waitUntil: 'commit' })
    return t
  }
  return { context, open }
}
const slow = (t, kbit = 400) => t.cdp.send('Network.enable').then(() => t.cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: kbit * 128, uploadThroughput: kbit * 64 }))
const answer = async (t, { word = true } = {}) => { const secret = t.dialog.getByLabel('Vault password'); await t.press(secret); await t.page.keyboard.type('test'); if (word) { await t.press(t.dialog.getByLabel(/Type ollama/)); await t.page.keyboard.type('Ollama ') } }
/** Asks for everything that is recommended and starts it. */
const begin = async (t, how) => { await t.press(t.go); await t.dialog.waitFor(); await answer(t, how); await t.press(t.dialog.getByRole('button', { name: /^Free|^Clean/ })) }
const IDS = ['ollama', 'pip-cache', 'journal', 'old-packages', 'join-uploads', 'npm-cache', 'old-logs', 'apt-cache', 'site-logs', 'crash-dumps']

/** From the number to "got free", with a finger, on a slow line. */
async function wholeWay(size, theme) {
  await tell({ speed: 4 }); const t = await (await device({ size, theme })).open()
  await t.ready(); await slow(t); await t.fits('the card'); await t.pic('1-card')
  ok('the number, in one line', /17\.1 GB can go/.test(await t.says()), (await t.says()).slice(0, 60)); ok('before and after', /Free now 49\.\d GB Free afterwards 66\.\d GB/.test(await t.says()), (await t.says()).slice(0, 260)); await t.same('the card')
  await t.go.scrollIntoViewIfNeeded(); await t.press(t.go); await t.dialog.waitFor(); await wait(500)
  ok('no keyboard jumps up: the question can be read first', await t.page.evaluate(() => document.activeElement?.tagName !== 'INPUT')); ok('every thing stands there with its size', await t.dialog.locator('.cr-ask-list > li').count() === 10); await t.fits('the question'); await t.pic('2-question')
  const inView = await t.dialog.getByRole('button', { name: 'Free 17.1 GB' }).evaluate((e) => { const r = e.getBoundingClientRect(), at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.top >= 0 && r.bottom <= innerHeight && e.contains(at) }); ok('its button is in sight without scrolling', inView)
  await answer(t); await t.pic('3-filled'); const ready = t.dialog.getByRole('button', { name: 'Free 17.1 GB' }); ok('with password and word it is awake', await ready.isEnabled())
  const at = await ready.boundingBox(); await t.page.touchscreen.tap(at.x + at.width / 2, at.y + at.height / 2); await t.page.touchscreen.tap(at.x + at.width / 2, at.y + at.height / 2) // a thumb that taps twice
  await t.head('it runs', 'Cleaning 10 things'); await t.card.locator('[data-step="gone"]').first().waitFor({ timeout: 15_000 }).catch(() => ok('the card shows what is gone already', false)); await t.pic('4-at-work'); await t.fits('at work')
  await t.head('and it says what got free', /^Done, 17\.\d GB got free$/, 60_000); ok('the card, too', /17\.\d GB got free/.test(await settled(t)), (await t.says()).slice(0, 80)); await t.pic('5-done'); await t.fits('done')
  const sent = await orders(); ok('one order, for just these', sent.length === 1 && JSON.stringify([...sent[0].ids].sort()) === JSON.stringify([...IDS].sort()), JSON.stringify(sent)); await t.press(t.dock.getByRole('button', { name: 'Close' })); await t.sees('then there is nothing left', 'Nothing to clear', 20_000); ok('and the card is small', (await t.card.boundingBox()).height < 260, `${(await t.card.boundingBox()).height}`); await t.pic('6-nothing'); return t
}
/** A cleaning is at work on a phone, and something comes in between. */
async function between(size, what) { await tell({ speed: 0.7 }); const d = await device({ size }), t = await d.open(); await t.ready(); await slow(t); await begin(t); await t.head('it runs', 'Cleaning 10 things'); await t.card.locator('[data-step="gone"]').first().waitFor({ timeout: 20_000 }); await what(t, d) }
const once = async (t, where) => { const steps = await t.dock.locator('.cr-steps > li').allInnerTexts(); ok(`${where}: every line once`, new Set(steps).size === steps.length && steps.length === 22, `${steps.length} lines, ${new Set(steps).size} different`); ok(`${where}: one order`, (await orders()).length === 1) }

const PARTS = {
  'phone upright': () => wholeWay([360, 640], 'dark'), 'phone upright 390': () => wholeWay([390, 844], 'light'), 'phone sideways': () => wholeWay([740, 360], 'dark'),
  'phone screen locked': () => between([360, 640], async (t) => {
    await t.page.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => window.locked, configurable: true }); Object.defineProperty(document, 'visibilityState', { get: () => (window.locked ? 'hidden' : 'visible'), configurable: true }); window.locked = true; document.dispatchEvent(new Event('visibilitychange')) })
    await t.cdp.send('Page.setWebLifecycleState', { state: 'frozen' }); await wait(9000); await t.cdp.send('Page.setWebLifecycleState', { state: 'active' }); await t.page.evaluate(() => { window.locked = false; document.dispatchEvent(new Event('visibilitychange')) })
    await t.head('to its end', /^Done, 17/, 60_000); await once(t, 'after the lock')
  }),
  'phone without a net': () => between([740, 360], async (t) => {
    await t.cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 }); await tell({ offNet: true, away: 200 }); await t.sees('it says so, calmly', 'No connection to the server', 20_000); await t.sees('and that the job goes on', 'The job goes on without this page.'); await t.fits('without a net'); await t.pic('away'); await wait(3000)
    await slow(t); await t.page.getByText('No connection to the server').waitFor({ state: 'hidden', timeout: 20_000 }).catch(() => ok('the net is back', false)); await t.head('to its end', /^Done, 17/, 60_000); await once(t, 'after the net came back')
  }),
  'phone page closed': () => between([360, 640], async (t, d) => {
    await t.page.close(); await wait(1500); const again = await d.open(); await again.head('opened again: the same job', 'Cleaning 10 things', 60_000); await again.sees('with its steps from the start', 'Cleaning begins.'); ok('the password wasn\'t asked', await again.dialog.count() === 0); await again.pic('found-again')
    await again.head('to its end', /^Done, 17/, 60_000); await once(again, 'opened again'); await again.page.close(); const later = await d.open(); await later.sees('opened after the end: what was done', /Last cleaned (just now|.* ago), 17\.\d GB got free\./, 60_000); await later.pic('after-the-end')
  }),
  'phone and another device': () => between([390, 844], async (t) => {
    const two = await (await device({ size: [768, 1024], theme: 'light' })).open(); await two.head('the other one shows the same job', 'Cleaning 10 things', 60_000); await two.card.locator('[data-step="gone"]').first().waitFor({ timeout: 20_000 }).catch(() => ok('and in the card what is gone', false)); ok('nothing can be started there meanwhile', await two.go.isDisabled()); await two.pic('the-other')
    await Promise.all([t.head('the first sees the end', /^Done, 17/, 60_000), two.head('the other one, too', /^Done, 17/, 60_000)]); await once(two, 'the other device')
    await tell({ fresh: true, advice: true, speed: 5 }); const three = await (await device({ size: [390, 844] })).open(); await three.ready(); await three.press(three.go); await three.dialog.waitFor(); ok('a device of its own needs the password', await three.dialog.getByLabel('Vault password').isVisible())
  }),
  /** The keyboard covers the lower part and only the visual viewport hears of it: as Chrome on Android and Safari do it. */
  'phone keyboard': async () => {
    for (const [size, left] of [[[360, 640], 352], [[390, 844], 470], [[740, 360], 168]]) {
      const t = await (await device({ size, script: () => { const v = new EventTarget(), real = window.visualViewport; Object.assign(v, { offsetTop: 0, offsetLeft: 0, scale: 1 }); Object.defineProperty(v, 'width', { get: () => real.width }); Object.defineProperty(v, 'height', { get: () => window.left ?? real.height }); Object.defineProperty(window, 'visualViewport', { get: () => v }); window.keyboard = (px) => { window.left = px; v.dispatchEvent(new Event('resize')) } } })).open()
      await t.ready(); await t.press(t.go); await t.dialog.waitFor(); await wait(400); const where = size.join('x')
      const inside = (sel) => t.page.evaluate(([s, max]) => { const e = [...document.querySelectorAll(s)].at(-1), r = e.getBoundingClientRect(), at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.top >= 0 && r.bottom <= max + 0.5 && (e.contains(at) || at?.contains(e) || !!e.parentElement.contains(at)) ? '' : `${Math.round(r.top)} to ${Math.round(r.bottom)} of ${max}` }, [sel, left])
      for (const [label, text] of [['Vault password', 'test'], [/Type ollama/, 'ollama']]) {
        const field = t.dialog.getByLabel(label); await t.press(field); await t.page.evaluate((px) => window.keyboard(px), left); await wait(350)
        const a = await inside('.cr-ask input:focus'), b = await inside('.cr-ask-end button'); ok(`${where}: ${label} can be seen above the keyboard`, !a, a); ok(`${where}: and the button, too`, !b, b); await t.page.keyboard.type(text); await t.pic(`field-${text}`)
        const how = await field.evaluate((e) => [e.getAttribute('autocapitalize'), e.getAttribute('autocorrect'), e.getAttribute('spellcheck'), parseFloat(getComputedStyle(e).fontSize) >= 16]); ok(`${where}: no capital letter, no correction, no zoom`, how.join() === 'none,off,false,true', how.join())
      }
      await t.press(t.dialog.getByRole('button', { name: 'Free 17.1 GB' })); await t.page.evaluate(() => window.keyboard(null)); await t.head(`${where}: it begins`, 'Cleaning 10 things'); ok('nothing is left behind', await t.page.evaluate(() => !document.documentElement.hasAttribute('data-typing') && !document.documentElement.style.getPropertyValue('--kb-room'))); await t.context.close(); await tell({ fresh: true, advice: true, speed: 5 })
    }
  },
  'phone enter goes on': async () => { const t = await (await device({ size: [360, 640] })).open(); await t.ready(); await t.press(t.go); await t.press(t.dialog.getByLabel('Vault password')); await t.page.keyboard.type('test'); await t.page.keyboard.press('Enter'); ok('to the word that is missing', await t.page.evaluate(() => /Type ollama/.test(document.activeElement.labels?.[0]?.innerText ?? ''))); ok('and nothing began', !(await orders()).length); await t.page.keyboard.type('ollama'); await t.page.keyboard.press('Enter'); await t.head('now it begins', 'Cleaning 10 things') },

  'one choice': async () => {
    const t = await (await device()).open(); await t.ready(); const all = await t.same('at first'); ok('all ten are chosen', all.cards === 10)
    await t.box(/^Ollama and its models/).uncheck(); await t.same('one less'); ok('button and bar follow', await t.button('Free 9.7 GB', true).first().isVisible() && /Free afterwards 59\.\d GB/.test(await settled(t)), await t.says()); ok('the number of what can go doesn\'t', /17\.1 GB can go/.test(await t.says())); ok('and its row below is empty, too', !await t.row('All of it').isChecked())
    await t.row('pip cache').uncheck(); ok('the other way round as well', !await t.box(/^pip cache/).isChecked()); await t.same('two less')
    await t.row('Old downloaded models').check(); await t.sees('what isn\'t sure can be chosen by hand, and is called that', 'Chosen by you'); await t.pic('own'); await t.press(t.go); ok('the question names it', /Old downloaded models/.test(await t.dialog.innerText()) && !/pip cache|Ollama/.test(await t.dialog.innerText())); ok('without Ollama no word is asked', await t.dialog.getByLabel(/Type/).count() === 0)
    await answer(t, { word: false }); const shown = (await t.dialog.locator('.cr-ask-list b').allInnerTexts()).length; await tell({ inUse: 'site-logs' }); await wait(200); await t.dialog.getByRole('button', { name: /^Free/ }).click(); await t.head('it runs', /^Cleaning \d things/); const sent = (await orders())[0].ids; ok('what was shown is what goes', sent.length === shown && sent.includes('old-models') && !sent.includes('ollama') && !sent.includes('pip-cache'), JSON.stringify(sent))
    await tell({ inUse: null }); await t.head('to its end', /^Done/, 60_000); await t.dock.getByRole('button', { name: 'Close' }).click(); await t.number('the rest is still recommended', '11.1 GB can go'); ok('and what was taken out stays out', !await t.box(/^Ollama/).isChecked() && await t.go.isDisabled()); await t.button('Choose all').click(); ok('until it is chosen again', await t.button('Free 11.1 GB', true).first().isVisible())
  },
  'a reason among many': async () => { // on a phone each thing of a cleaning has one line in the question, but why one needs a look is not left out
    for (const size of [[360, 640], [390, 844]]) {
      const t = await (await device({ size })).open(); await t.ready(); await t.press(t.button('Choose none')); for (const name of [/^pip cache/, /^npm cache/, /^APT cache/, /^Logs of the site/]) { await t.box(name).scrollIntoViewIfNeeded(); await t.press(t.box(name)) }
      const models = t.row('Old downloaded models'); await models.scrollIntoViewIfNeeded(); await t.press(models); await t.press(t.page.locator('.cr-dock').getByRole('button', { name: /^Free/ })); await t.dialog.waitFor(); await wait(600)
      const q = await t.dialog.innerText(); ok(`${size[0]}: five things in the question`, await t.dialog.locator('.cr-ask-list > li').count() === 5, q); ok(`${size[0]}: what each of them is stands on the page`, !/Downloaded Python packages/.test(q), q)
      const why = t.dialog.getByText(/No code of the site names them/); ok(`${size[0]}: why one needs a look stands in the question`, await why.isVisible(), q); await why.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {})
      const seen = (e) => { const r = e.getBoundingClientRect(); return [[r.left + 4, r.top + 4], [r.left + 4, r.bottom - 4]].every(([x, y]) => e.contains(document.elementFromPoint(x, y))) }; ok(`${size[0]}: all of it can be read`, await why.evaluate(seen, null, { timeout: 3000 }).catch(() => false)); ok(`${size[0]}: with the button in sight`, await t.dialog.locator('button[type=submit]').evaluate(seen)); await t.fits(`${size[0]}: the question`); await t.pic('reason')
    } },
  'nothing by itself': async () => { const t = await (await device()).open(); await t.ready(); await t.button('Choose none').click(); ok('nothing chosen: the button sleeps', await t.go.isDisabled() && /Nothing chosen/.test(await t.go.innerText())); ok('no lower edge either', await t.dock.count() === 0); await t.button('Choose all').click(); ok('all means what is recommended, never a doubt', !await t.row('Unused Docker images').isChecked() && !await t.row('Old downloaded models').isChecked()); await t.same('all again') },
  'lower edge': async () => {
    const t = await (await device({ size: [360, 640] })).open(); await t.ready(); await wait(400); ok('one button while it can be seen', await t.dock.count() === 0); await t.card.locator('.ad-row').nth(5).scrollIntoViewIfNeeded(); await t.page.mouse.wheel(0, 200); await t.dock.waitFor({ timeout: 4000 }).catch(() => ok('the other one comes when it is out of sight', false)); ok('with the same sum', /^10 things chosen\s+Free 17\.1 GB$/.test(await t.dock.innerText()), await t.dock.innerText()); await t.fits('the edge'); await t.pic('edge')
    await t.press(t.dock.getByRole('button')); await t.dialog.waitFor(); ok('and the same question', await t.dialog.locator('.cr-ask-list > li').count() === 10)
  },
  marks: async () => {
    await tell({ inUse: 'ollama' }); const t = await (await device()).open(); await t.ready(); const of = (title) => t.page.locator('li').filter({ has: t.page.getByRole('heading', { name: title, exact: true, level: 3 }) }).locator('.ad-mark').first().innerText()
    for (const [title, mark] of Object.entries({ 'Ollama and its models': 'In use by open-webui', Caches: 'Fills up again', 'Logs of the system': 'Fills up again', 'Videos uploaded for joining': 'Fills up again', 'System kernels': 'Partly needed', Docker: 'Partly needed', Database: 'Needed', 'Python and its packages': 'Needed', 'Other files in the home folder': 'Look first', 'Snap packages': 'Partly needed', 'Not assigned': 'Needed' })) ok(`${title}: ${mark}`, await of(title) === mark, await of(title))
    const rows = await t.page.locator('.ad ~ section li').filter({ has: t.page.getByRole('heading', { level: 3 }) }).evaluateAll((all) => all.filter((e) => !e.querySelector('.ad-mark')).map((e) => e.innerText.slice(0, 40))); ok('no row without a mark', !rows.length, rows.join(' · '))
    ok('a part that can go says so itself', /Old packages and kernels[\s\S]*Not used/.test(await t.page.locator('.cr-lines').filter({ hasText: 'Old packages' }).innerText())); ok('what is used isn\'t recommended and has no box', await t.box(/^Ollama/).count() === 0 && await t.row('All of it').count() === 0); await t.sees('why it isn\'t sure', 'No container uses them, but one was built on this server and could not be downloaded again.'); await t.fits('the rows'); await t.pic('rows')
    await t.press(t.button(/^Free .*: Old downloaded models$/)); await t.dialog.waitFor(); ok('the question says why it needs a look', /No code of the site names them/.test(await t.dialog.innerText()), await t.dialog.innerText()); await wait(500); await t.pic('look-question'); await t.press(t.dialog.getByRole('button', { name: 'Cancel' })); await t.dialog.waitFor({ state: 'hidden' })
    await t.button('See what lies there').click(); await t.page.getByLabel('Vault password').fill('test'); await t.button('Show', true).click(); await t.sees('the home folder', 'old-portfolio'); const files = t.page.locator('.cr-files > li'); ok('a mark for each thing there', /Look first/.test(await files.nth(0).innerText()) && /Last used 9 months ago/.test(await files.nth(1).innerText()) && /In use by python3/.test(await files.filter({ hasText: 'models' }).innerText()), await files.nth(1).innerText()); ok('what is in use says why once', (await files.filter({ hasText: 'models' }).innerText()).match(/python3 uses it right now/g)?.length === 1); await t.fits('the names'); await files.first().scrollIntoViewIfNeeded(); await t.pic('home')
  },
  looking: async () => {
    await tell({ looks: true }); const t = await (await device()).open(); await t.sees('it says that it looks', 'Looking for what nobody uses', 60_000); ok('nothing is recommended yet, nothing is chosen', await t.card.locator('button, input').count() === 0 && !/can go/.test(await t.says()) && await t.page.locator('.cr-item input:checked').count() === 0); ok('no row speaks of what isn\'t known', await t.page.getByText('This is being looked at right now.').count() === 0); await t.fits('looking'); await t.pic('first'); await wait(900)
    const top = () => t.page.evaluate(() => document.querySelector('.ad ~ section').getBoundingClientRect().top + scrollY), before = await top(), n = (await asked()).filter((a) => a.at === 'GET /api/admin/care').length; await t.page.evaluate(() => { window.tops = []; const el = document.querySelector('.ad ~ section'); const f = () => { window.tops.push(el.getBoundingClientRect().top + scrollY); requestAnimationFrame(f) }; f() })
    await tell({ looks: 1 }); await t.ready(); await wait(900); ok('asked again soon', (await asked()).filter((a) => a.at === 'GET /api/admin/care').length > n); const way = await t.page.evaluate(() => window.tops), steps = way.slice(1).map((y, i) => y - way[i]); ok('what stands below never goes up, and not in one jump', Math.min(...steps) > -1 && (way.at(-1) - before < 60 || Math.max(...steps) < (way.at(-1) - before) * 0.5), `${before} to ${way.at(-1)}, steps from ${Math.min(...steps)} to ${Math.max(...steps)}`); await t.same('then')
  },
  'looking for long': async () => { await tell({ looks: true }); const t = await (await device({ size: [360, 640] })).open('about:blank'); await t.page.clock.install(); await t.page.goto(PAGE, { waitUntil: 'commit' }); for (let i = 0; i < 20 && !await t.card.count(); i++) { await t.page.clock.runFor(1000); await wait(300) } await t.sees('it looks', 'Looking for what nobody uses'); await t.page.clock.fastForward(125_000); await t.sees('after two minutes it says that it takes longer', 'This takes longer than usual. Everything below works meanwhile.'); ok('and a single thing can be cleaned all the same', await t.button('Free 3.7 GB: pip cache').isEnabled()) },
  'looking again': async () => { await tell({ again: true }); const t = await (await device()).open(); await t.ready(); await t.sees('what it knew stays, and it says so', 'Looked at just now, and being looked at again.'); await t.same('meanwhile') },
  'nothing to recommend': async () => { await tell({ empty: true }); for (const size of [[360, 640], [1366, 768]]) { const t = await (await device({ size })).open(); await t.sees('said plainly', 'Nothing to clear', 60_000); ok('small, and without a button', (await t.card.boundingBox()).height < 200 && await t.card.getByRole('button').count() === 0); await t.fits('that'); await t.pic('nothing') } },
  'could not look': async () => { await tell({ notSeen: true }); const t = await (await device({ size: [360, 640] })).open(); await t.sees('said plainly', 'What can go isn\'t known right now', 60_000); ok('nothing chosen', await t.page.locator('.cr-item input:checked').count() === 0); await t.fits('that'); await t.pic('unknown'); await tell({ notSeen: false, looks: 1 }); await t.press(t.button('Look again')); await t.ready() },
  'no rights': async () => {
    await tell({ rights: 'own', noRoot: true }); const t = await (await device({ size: [360, 640] })).open(); await t.ready(); ok('no line to type, anywhere', await t.page.locator('.cr-line, code').count() === 0 && await t.page.getByText(/sudo|administrator rights, and/).count() === 0); ok('one calm sentence in one place', await t.page.getByText(/more could go, but it belongs to the system\. This page can only remove what belongs to the site/).count() === 1); await t.same('what can go'); await t.fits('that'); await t.pic('own')
    await t.sees('of Ollama only the models', 'Models of Ollama'); await t.press(t.button('Free 4.1 GB: Models of Ollama')); ok('and the question says what stays', /The program itself stays/.test(await t.dialog.innerText()) && await t.dialog.getByLabel(/Type ollama/).count() === 1)
  },
  'used again': async () => {
    await tell({ begins: 'ollama' }); const t = await (await device({ size: [390, 844] })).open(); await t.ready(); for (const label of ['Choose none']) await t.press(t.button(label)); await t.press(t.box(/^Ollama/)); await begin(t); await t.head('it says what happened', 'It may be in use, so nothing was removed'); ok('with the reason at the thing', /open-webui uses it since a moment, so it stays/.test(await t.says()), await t.says()); ok('and it isn\'t recommended any more', await t.box(/^Ollama/).count() === 0); await t.number('nor in the sum', '9.7 GB can go'); await t.pic('stays'); await t.press(t.dock.getByRole('button', { name: 'Close' })); await wait(500); ok('not after that either', !/Ollama/.test(await t.says())); await t.sees('its row says who', 'In use by open-webui')
    await tell({ fresh: true, advice: true, speed: 5, begins: 'pip-cache', rest: 'old-packages' }); await t.page.reload(); await t.ready(); await begin(t); await t.head('the others went', /^13\.\d GB got free, what may be in use stays$/, 40_000); ok('that is no alarm', await t.dock.locator('.cr-work').getAttribute('data-end') === 'used' && await t.dock.locator('li[data-how=bad]').count() === 0); ok('the one is marked in the card', await t.card.locator('[data-step="stays"]').count() === 1 && await t.card.locator('[data-step="gone"]').count() === 9); await t.sees('and says that it stayed', 'Nothing more can go right now. What stayed says why.'); ok('with what got free', /13\.\d GB got free/.test(await settled(t)), (await t.says()).slice(0, 120)); const went = (await t.card.locator('.ad-row').filter({ hasText: 'Old packages' }).innerText()).replace(/\s+/g, ' '); ok('what went keeps its size, although a rest is still there', /640 MB Gone\./.test(went), went); await t.pic('one-stays')
    await t.press(t.dock.getByRole('button', { name: 'Close' })); await t.offers();
  },
  'used since the look': async () => {
    await tell({ again: true }); const t = await (await device({ size: [390, 844] })).open(), looks = () => t.page.evaluate(() => window.looks.at(-1)), go = t.dialog.getByRole('button', { name: /^Free/ }); await t.ready()
    const first = await looks(); await t.press(t.go); await t.dialog.waitFor(); await tell({ touched: 'pip-cache', looks: 1 }); for (let i = 0; i < 40 && !(await looks() > first); i++) await wait(250); ok('the server has looked again while the question was open', await looks() > first, `${first} ${await looks()}`)
    await answer(t); await t.press(go); await t.head('one was used since: nothing of it all goes', 'Some of it may be in use, so nothing was removed', 40_000); const [order] = await orders(); ok('the order brings back what was on show, not what came later', order.lookedAt === first && Object.keys(order.shown).length === 10, `${order.lookedAt} instead of ${first}, ${Object.keys(order.shown ?? {})}`)
    ok('it says which one, and why', /It was used after this page has shown it, so it stays\./.test(await t.dock.innerText()), await t.dock.innerText()); ok('and that is no alarm', await t.dock.locator('.cr-work').getAttribute('data-end') === 'used' && await t.dock.locator('li[data-how=bad]').count() === 0); await t.pic('one-used'); await t.fits('one was used')
    await t.press(t.dock.getByRole('button', { name: 'Close' })); await t.number('everything is still there', '17.1 GB can go'); await t.pic('all-there'); await t.press(t.go); await t.dialog.waitFor(); await t.press(t.dialog.getByLabel(/Type ollama/)); await t.page.keyboard.type('ollama'); await t.press(go); await t.head('after the next look all of it goes', /^Done, 17\.\d GB got free$/, 40_000); await t.press(t.dock.getByRole('button', { name: 'Close' })); await t.offers()
    const again = (await orders())[1]; ok('by that look, with the new time of use', again.lookedAt > first && Date.parse(again.shown['pip-cache'].lastUsedAt) > Date.parse(first), JSON.stringify(again))
  },
  'used in the home folder': async () => {
    const t = await (await device({ size: [390, 844] })).open(); await t.ready(); await t.press(t.button('See what lies there')); await t.page.getByLabel('Vault password').fill('test'); await t.press(t.button('Show', true)); const old = t.button('To the trash: old-portfolio'), yes = t.dialog.getByRole('button', { name: 'Move to the trash' })
    await old.waitFor(); const first = await t.page.evaluate(() => window.homeLooks.at(-1)); await t.press(old); await t.dialog.waitFor(); await tell({ touched: 'h2' }); await t.press(yes); await t.head('it was opened since, so it stays', 'It may be in use, so it stays where it is'); const [order] = await orders(); ok('the order says when the list was made', order.lookedAt === first && order.shown.h2?.verdict === 'look', JSON.stringify(order))
    await t.press(t.dock.getByRole('button', { name: 'Close' })); await t.press(old); await t.press(yes); await t.head('with a new list it goes', 'It is in the trash')
  },
  'trash in use': async () => {
    await tell({ held: 1 }); const t = await (await device({ size: [390, 844] })).open(); await t.ready(); await t.press(t.button('See what lies there')); const field = t.page.getByLabel('Vault password'); await field.fill('test'); await t.press(t.button('Show', true))
    const put = async (name) => { await t.press(t.button(`To the trash: ${name}`)); await t.press(t.dialog.getByRole('button', { name: 'Move to the trash' })); await t.head('moved', 'It is in the trash'); await t.button(`Put back: ${name}`).waitFor({ timeout: 8000 }); await t.press(t.dock.getByRole('button', { name: 'Close' })) }
    await put('old-portfolio'); await t.sees('who uses it', 'node uses it right now.'); ok('with nothing else in it, it can\'t be emptied', await t.button('Empty the trash').isDisabled()); await put('notes und Bilder (2025).zip'); await t.press(t.button('Empty the trash')); ok('the question names only what goes', await t.dialog.locator('.cr-ask-list > li').count() === 1 && /old-portfolio/.test(await t.dialog.innerText()) && /One thing stays, because it is in use\./.test(await t.dialog.innerText()), await t.dialog.innerText())
    await t.press(t.dialog.getByLabel(/Type empty/)); await t.page.keyboard.type('empty'); await t.press(t.dialog.getByRole('button', { name: /^Free/ })); await t.head('the sentence of the server', /^One thing stays, because it is in use\. \d+ MB got free$/); const home = await t.page.evaluate(() => window.homeLooks), by = (await orders()).map((o) => o.lookedAt); ok('each order of the home folder says by which look', by.length === 3 && by.every((at) => at && home.includes(at)), `${by} of ${home}`); ok('and no alarm', await t.dock.locator('.cr-work').getAttribute('data-end') === 'used' && await t.dock.locator('li[data-how=bad]').count() === 0); await t.pic('end'); await t.sees('it still lies there', 'node uses it right now.'); await t.fits('the trash')
  },
  'it breaks': async () => {
    const t = await (await device({ size: [360, 640] })).open(); await t.ready(); const before = 0; await tell({ dies: true }); await begin(t); await t.sees('a job that died says so', /It broke off without a word/); ok('nothing is called gone that isn\'t', await t.card.locator('[data-step="gone"]').count() === 0, `${await t.card.locator('[data-step="gone"]').count()}`); await t.press(t.dock.getByRole('button', { name: 'Close' })); await t.number('and it can be tried again', '17.1 GB can go'); ok('with everything chosen', await t.go.isEnabled())
    await tell({ dies: false, lose: true }); await t.press(t.go); await t.press(t.dialog.getByLabel(/Type ollama/)); await t.page.keyboard.type('ollama'); await t.press(t.dialog.getByRole('button', { name: /^Free/ })); await t.head('a lost answer: found all the same', 'Cleaning 10 things'); ok('and it is one job, although the browser sends it again', (await t.page.evaluate(async (u) => (await (await fetch(`${u}/api/admin/care/jobs`, { headers: { authorization: 'Bearer stand-in' } })).json()).data.jobs.length, `http://localhost:${API}`)) === (before + 2)); await t.head('to its end', /^Done/, 60_000)
  },
  'no answer at first': async () => { await tell({ offNet: true, away: 4000 }); await wait(300); const t = await (await device()).open(); await t.sees('the page waits', /goes on by itself|doesn't answer/, 60_000); await t.ready(); await t.same('then') },
  'older server': async () => { await tell({ fresh: true }); const t = await (await device()).open(); await t.sees('as before', 'can go right now', 60_000); await wait(2800); ok('nothing new', await t.page.locator('.ad, .ad-mark, .ad-edge, .ad-under').count() === 0); ok('nothing chosen', await t.page.locator('.cr-item input:checked').count() === 0); await t.button('Choose all').click(); ok('and the edge as it was', /^9 chosen of 9 things/.test(await t.dock.innerText()), await t.dock.innerText())
    await t.press(t.button('Free 3.7 GB: pip cache')); await t.dialog.waitFor(); await answer(t, { word: false }); await t.press(t.dialog.getByRole('button', { name: /^Free/ })); await t.head('a cleaning works', /^Done, 3\.7 GB got free$/, 40_000); await t.press(t.dock.getByRole('button', { name: 'Close' }))
    await t.press(t.button('See what lies there')); await t.press(t.button('To the trash: old-portfolio')); await t.press(t.dialog.getByRole('button', { name: 'Move to the trash' })); await t.head('the home folder too', 'It is in the trash', 30_000); const all = await orders(); ok('and it hears nothing it doesn\'t know', all.length === 2 && all.every((o) => Object.keys(o).sort().join() === 'ids,kind'), JSON.stringify(all))
  },
  // The page was opened before the server learned to ask what was on show.
  'the server got newer': async () => {
    await tell({ fresh: true }); const t = await (await device({ size: [360, 640] })).open(), back = t.dialog.getByRole('button', { name: 'Back to the list' }), RENEWED = 'The list has just been renewed, so look at it once more before you press again.'
    const old = async (where) => { await t.dialog.getByText(RENEWED).waitFor({ timeout: 20_000 }).then(() => ok(`${where}: one sentence says so`, true), async () => ok(`${where}: one sentence says so`, false, await t.dialog.innerText())); await wait(300); ok(`${where}: the old order can't be pressed again`, await t.dialog.getByRole('button', { name: /^(Free|Clean|Move)/ }).count() === 0 && await t.dialog.locator('input').count() === 0); ok(`${where}: the way back has the focus`, await back.evaluate((e) => e === document.activeElement)); await t.fits(where); await t.pic(where.replace(/ /g, '-')); await t.press(back); await t.dialog.waitFor({ state: 'hidden' }) }
    await t.sees('as before', 'can go right now', 60_000); await t.press(t.button('Free 3.7 GB: pip cache')); await t.dialog.waitFor(); await tell({ advice: true, speed: 5 }); await answer(t, { word: false }); await t.press(t.dialog.getByRole('button', { name: /^Free/ })); await old('a cleaning')
    await t.ready(); await t.same('the new list is there'); ok('nothing was ordered', !(await t.page.evaluate(async (u) => (await (await fetch(`${u}/api/admin/care/jobs`, { headers: { authorization: 'Bearer stand-in' } })).json()).data.jobs.length, `http://localhost:${API}`))); await t.press(t.go); await t.press(t.dialog.getByLabel(/Type ollama/)); await t.page.keyboard.type('ollama'); await t.press(t.dialog.getByRole('button', { name: /^Free/ })); await t.head('now it goes', /^Done, 17\.\d GB got free$/, 40_000)
    await tell({ fresh: true }); await t.page.reload(); await t.sees('as before', 'can go right now', 60_000); await t.press(t.button('See what lies there')); await t.page.getByLabel('Vault password').fill('test'); await t.press(t.button('Show', true)); const move = t.button('To the trash: old-portfolio'), yes = t.dialog.getByRole('button', { name: 'Move to the trash' })
    await move.waitFor(); await t.press(move); await t.dialog.waitFor(); await tell({ advice: true, speed: 5 }); await t.press(yes); await old('the home folder'); await t.sees('the new names say more', /Last used 9 months ago/); await t.press(move); await t.press(yes); await t.head('now it goes, too', 'It is in the trash', 30_000)
  },
  'odd answers': async () => { await tell({ odd: true }); for (const size of [[320, 640], [1366, 768]]) { const t = await (await device({ size })).open(); await t.ready(); ok('only what is good to go', await t.box(/^pip cache/).count() === 1 && await t.box(/^(Ollama|Journal|Old downloaded)/).count() === 0); ok('what is in use has no button, even if the server says it can go', await t.button(/^Free 7\.4 GB/).count() === 0); ok('no time from nowhere', !/1970|in the future|56 years|NaN|null|undefined/.test(await t.says())); await t.sees('a dozen users are said short', /^In use by "><b>x<\/b> and 11 more$/); await t.fits('that'); await t.pic('odd') } },
  'by keys': async () => {
    const t = await (await device({ reducedMotion: 'reduce' })).open(); await t.ready(); await wait(300); ok('with less motion nothing moves', await t.page.evaluate(() => document.getAnimations().filter((a) => a.effect?.target?.closest?.('.ad')).length) === 0)
    const on = () => t.page.evaluate(() => { const e = document.activeElement; return e.ariaLabel || e.innerText || '' }), to = async (want, most = 40) => { for (let i = 0; i < most; i++) { if (want.test(await on())) return true; await t.page.keyboard.press('Tab') } return false }
    await t.page.getByRole('tab', { name: 'Storage' }).focus(); ok('Tab leads to the button', await to(/^Free 17\.1 GB$/)); ok('then to the boxes', await to(/^Ollama and its models, 7\.4 GB$/, 4), await on()); const ring = await t.page.evaluate(() => { const e = document.activeElement, seen = (x) => { const s = getComputedStyle(x); return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none' }; return seen(e) || seen(e.parentElement) || seen(e.closest('label')) }); ok('the focus can be seen', ring); await t.pic('focus')
    ok('its reason is read out, too', /No program, service or timer/.test(await t.page.evaluate(() => document.getElementById(document.activeElement.getAttribute('aria-describedby'))?.innerText ?? ''))); await t.page.keyboard.press('Space'); ok('Space takes it out', await t.button('Free 9.7 GB', true).first().isVisible()); ok('and the new sum is said', /9 things chosen, 59\.\d GB free afterwards/.test(await t.card.locator('[role=status]').last().innerText()), await t.card.locator('[role=status]').last().innerText())
    await t.go.focus(); await t.page.keyboard.press('Enter'); await t.dialog.waitFor(); await wait(300); await t.page.keyboard.type('test'); await t.page.keyboard.press('Enter'); await t.head('and it runs', 'Cleaning 9 things')
  },
}
const settled = async (t) => { await wait(700); return t.says() }
for (const [w, h, theme] of [[320, 640, 'dark'], [360, 640, 'light'], [768, 1024, 'dark'], [768, 1024, 'light'], [1366, 768, 'dark'], [1366, 768, 'light'], [1920, 1080, 'dark'], [1920, 1080, 'light']]) PARTS[`at ${w} ${theme}`] = async () => { const t = await (await device({ size: [w, h], theme })).open(); await t.ready(); await t.fits('the card'); await wait(600); await t.pic('top'); if (SHOTS) await t.card.screenshot({ path: `${SHOTS}/card-${w}-${theme}.png` }); await t.press(t.go); await t.dialog.waitFor(); await t.fits('the question'); await t.pic('question') }

const began = Date.now()
try {
  for (name of Object.keys(PARTS).filter((n) => !ONLY || new RegExp(ONLY).test(n))) {
    try { await tell({ fresh: true, advice: true, speed: 5, away: 2500 }); await PARTS[name]() } catch (e) { ok('goes through', false, e.message.split('\n').slice(0, 3).join(' ')) }
    await Promise.all(closers.splice(0).map((f) => f().catch(() => {}))); console.log(`${Math.round((Date.now() - began) / 1000)} s  ${name}`)
  }
} finally { await browser.close(); host?.kill(); server.stop() }
console.log(`${good} checks are fine, ${wrong.length} are not.`)
process.exit(wrong.length ? 1 : 0)
