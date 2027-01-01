// Every place outside the settings that asks for the vault, in Chrome, on a screen and on a phone:
// the face studio, the live camera and the known faces of Sentinel, the image studio, a film to be
// deleted, the menu, and the door of the settings. Closed, a wrong password, closed by X, Escape
// and Back, opened. And the agent chat, which never asks. The server only pretends; its password is "sesame".
//
//   npm run build && node scripts/test-vault-places.mjs [dist]
//   ONLY='menu|films' …   only these parts      SHOTS=some/folder …   also pictures      SIZES=1366,390
//   PORT=3170   the page      BUILT=…   the address of the API in that build      SERVED=1   the page is there already
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const { PORT = '3170', BUILT = 'http://localhost:4001', SHOTS, ONLY, SERVED, SIZES = '1366,390' } = process.env, HOME = `http://localhost:${PORT}`
const wait = (ms) => new Promise((done) => setTimeout(done, ms)), PRIVATE = /^\/api\/(admin|deepfake|auth\/vault-status|sentinel\/faces|edit\/list)/
const host = !SERVED && spawn(process.execPath, [fileURLToPath(new URL('./host.mjs', import.meta.url)), process.argv[2] || 'dist', PORT], { stdio: 'ignore' })
const browser = await chromium.launch({ channel: 'chrome' }), wrong = []
let good = 0

function answer(r) {
  const q = r.request(), path = new URL(q.url()).pathname, headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', 'Content-Type': 'application/json' }
  const say = (status, body) => r.fulfill({ status, headers, body: JSON.stringify(body) }), yes = (data) => say(200, { status: true, data })
  if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers })
  if (path === '/api/auth/vault-login') return q.postDataJSON().password === 'sesame' ? yes({ token: 'next' }) : say(401, { status: false, message: 'Wrong password' })
  if ((PRIVATE.test(path) || q.method() === 'DELETE') && q.headers().authorization !== 'Bearer next') return say(401, { status: false, message: 'Vault auth required' })
  if (path === '/api/edit/list') return yes({ items: [{ id: 'a1', title: 'One film', createdAt: '2027-01-01T10:00:00Z', status: 'completed' }] })
  return yes(path.startsWith('/api/swarm/') ? { items: [] } : {})
}

async function open(name, width, token) {
  const phone = width < 800, context = await browser.newContext({ viewport: { width, height: phone ? 844 : 768 }, hasTouch: phone, isMobile: phone, colorScheme: phone ? 'light' : 'dark' })
  await context.addInitScript(([theme, key]) => { localStorage.setItem('sid-theme', theme); if (key) localStorage.setItem('sid-vault-token', key) }, [phone ? 'light' : 'dark', token])
  await context.route((u) => u.origin !== HOME, (r) => (r.request().url().startsWith(`${BUILT}/`) ? answer(r) : r.abort()))
  const page = await context.newPage(), box = page.getByRole('dialog').filter({ hasText: 'Unlock the Vault' }), line = page.locator('.wb-vault').first()
  const until = async (f, ms = 10_000) => { const end = Date.now() + ms; for (;;) { const x = await f().catch(() => false); if (x || Date.now() > end) return !!x; await wait(60) } }
  const t = {
    page, box, line, phone, field: page.getByPlaceholder('Access phrase'),
    ok: (what, yes, extra = '') => { if (yes) good += 1; else { wrong.push(what); console.log(`FAIL  ${name} ${width}: ${what}  ${extra}`) } },
    is: async (what, f, ms) => t.ok(what, await until(f, ms)),
    stays: async (what, f, ms = 2500) => { const end = Date.now() + ms; let yes = true; while (yes && Date.now() < end) { yes = await f(); await wait(100) } t.ok(what, yes) },
    shown: async () => await box.count() > 0 && box.isVisible(), gone: async () => !(await t.shown()),
    go: async (path) => { await page.goto(HOME + path, { timeout: 120_000 }); await page.locator('h1, h2').first().waitFor({ timeout: 90_000 }) },
    at: () => new URL(page.url()).pathname, token: () => page.evaluate(() => localStorage.getItem('sid-vault-token')),
    pic: async (as) => SHOTS && page.screenshot({ path: `${SHOTS}/vault-${name}-${as}-${width}.png` }),
    menu: async () => { await page.getByRole('button', { name: phone ? /menu/i : /Workbench/ }).first().click(); await line.waitFor(); await wait(400) },
    type: async (word) => { await box.getByPlaceholder('Vault password').fill(word); await box.getByRole('button', { name: 'Unlock', exact: true }).click() },
    /** The box, opened by `press`: on top and large enough, a wrong password, X, a second press, Escape. */
    round: async (press) => {
      await press(); await t.is('the box opens', t.shown); await wait(450); await t.pic('box')
      const how = await box.evaluate((d) => {
        const size = (e) => e.getBoundingClientRect(), r = size([...d.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Unlock')), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        return { top: d.contains(top), small: [...d.querySelectorAll('button, .ant-input-affix-wrapper')].filter((e) => size(e).height < 43.9 || size(e).width < 43.9).map((e) => e.ariaLabel || e.innerText || 'the field') }
      })
      t.ok('it lies on top of everything', how.top); t.ok('its buttons and its field have 44 px', !how.small.length, how.small.join(', '))
      await t.type('nope'); await t.is('a wrong password is told', async () => /Wrong password/.test(await box.innerText())); t.ok('and opens nothing', !(await t.token())); await t.pic('wrong')
      await box.getByRole('button', { name: 'Close' }).click(); await t.is('X closes it', t.gone); await t.stays('and it stays closed', t.gone)
      await press(); await t.is('a press brings it back', t.shown); t.ok('empty', !/Wrong/.test(await box.innerText()) && !(await box.getByPlaceholder('Vault password').inputValue()))
      await wait(400); await page.keyboard.press('Escape'); await t.is('Escape closes it', t.gone)
    },
    /** A page behind its own door: a wrong password, Back, the right one. */
    door: async (path) => {
      await t.go('/about'); await t.go(path); await t.field.waitFor(); await t.stays('it has its own question, no box above it', t.gone); await t.pic('closed')
      await t.field.fill('nope'); await page.getByRole('button', { name: 'Unlock', exact: true }).click(); await t.is('a wrong password is told', () => page.getByRole('alert').filter({ hasText: 'Wrong password' }).isVisible()); t.ok('and opens nothing', !(await t.token())); await t.pic('wrong')
      await page.goBack(); await t.is('Back leads to the page before', async () => t.at() === '/about'); await page.goForward(); await t.field.waitFor()
      await t.field.fill('sesame'); await t.field.press('Enter'); await t.is('the right one opens it', async () => await t.token() === 'next' && await t.field.count() === 0); await wait(800); await t.pic('open')
      await page.goBack(); await t.is('Back again', async () => t.at() === '/about'); await page.goForward(); await t.is('and forward: still open', async () => t.at() === path && await t.field.count() === 0 && await page.locator('h1').count() > 0)
    },
  }
  return t
}

const PARTS = {
  async faces(t) {
    await t.door('/deepfake')
    await t.menu(); await t.is('the menu knows that it is open', async () => /unlocked/.test(await t.line.innerText())); await t.line.getByRole('button', { name: 'Log out' }).click(); await t.stays('after logging out nobody is asked for the password', t.gone, 5000)
  },
  async settings(t) { await t.door('/settings') },
  async sentinel(t) {
    const live = t.page.getByRole('tab', { name: /live/i }).or(t.page.getByRole('button', { name: /live camera/i })).first(), unlock = t.page.getByRole('button', { name: 'Unlock the Vault' }), faces = t.page.getByRole('switch', { name: /Known faces/ }).first()
    await t.go('/ai/vision'); await t.page.locator('a[href="/ai/vision/sentinel"]').first().evaluate((a) => a.click()); await live.waitFor(); await t.stays('no box by itself', t.gone)
    await t.round(() => faces.click()); t.ok('the switch is still off', await faces.getAttribute('aria-checked') !== 'true')
    await live.click(); await unlock.waitFor(); await t.pic('closed'); await unlock.click(); await t.is('the camera asks, too', t.shown)
    await t.page.goBack(); await t.is('Back takes the box with it', async () => t.at() === '/ai/vision' && t.gone()); await t.stays('for good', t.gone)
    await t.page.goForward(); await live.click(); await unlock.click(); await t.is('there a press brings it back', t.shown); await t.type('sesame'); await t.is('the right password shows the camera', async () => await t.gone() && await t.page.getByRole('button', { name: 'Start camera' }).count() > 0)
    await faces.click(); await t.is('and the switch goes on without a question', async () => await t.gone() && await faces.getAttribute('aria-checked') === 'true'); await t.pic('open')
  },
  async image(t) {
    const button = t.page.getByRole('button', { name: /Vault( open)?$/ }).first(), told = t.page.getByRole('alert').filter({ hasText: 'Wrong password' })
    await t.go('/ai/image'); await button.click(); await t.field.waitFor(); await wait(400); await t.field.fill('nope'); await t.field.press('Enter'); await t.is('a wrong password is told', () => told.isVisible()); await t.pic('wrong')
    await t.field.fill('sesame'); await t.field.press('Enter'); await t.is('the right one opens it', async () => await t.token() === 'next' && /Vault open/.test(await button.innerText())); await t.pic('open')
  },
  async films(t) { // the login has run out behind a question
    const ask = t.page.getByRole('dialog').filter({ hasText: 'Delete "One film"' })
    await t.go('/ai/video/edit/library'); await t.page.getByRole('button', { name: /delete/i }).first().waitFor(); await t.page.evaluate(() => localStorage.setItem('sid-vault-token', 'old'))
    await t.page.getByRole('button', { name: /delete/i }).first().click(); await ask.waitFor(); await wait(400); await ask.getByRole('button', { name: 'Delete' }).click(); await t.is('the box comes up above the question', t.shown); await wait(450); await t.pic('box')
    await t.page.keyboard.press('Escape'); await t.is('Escape closes it', t.gone); await t.stays('for good', t.gone)
  },
  async menu(t) {
    const press = async () => { await t.menu(); await t.line.getByRole('button', { name: 'Unlock' }).click() }
    await t.go('/about'); await t.round(press); await press(); await t.type('sesame'); await t.is('opened', async () => await t.gone() && await t.token() === 'next')
    await t.menu(); await t.is('the menu knows it', async () => /unlocked/.test(await t.line.innerText())); await t.line.getByRole('button', { name: 'Log out' }).click(); await t.is('logged out', async () => !(await t.token())); await t.stays('and not asked at once', t.gone)
  },
  async chat(t) { await t.go('/ai/chat'); await t.stays('a visitor is never asked', t.gone, 5000); t.ok('and reads nothing of a vault', !/vault/i.test(await t.page.locator('#root').innerText())) },
}

try {
  if (host) for (let i = 0; i < 100 && !(await fetch(HOME).catch(() => null)); i += 1) await wait(100)
  for (const width of SIZES.split(',').map(Number)) for (const [name, part] of Object.entries(PARTS)) {
    if (ONLY && !new RegExp(ONLY).test(name)) continue
    const t = await open(name, width, name === 'films' && 'next')
    try { await part(t); const over = await t.page.evaluate(() => document.documentElement.scrollWidth - innerWidth); t.ok('nothing is wider than the page', over <= 0, `${over} px`) } catch (e) { t.ok(`broke off: ${e.message.split('\n').slice(0, 3).join(' ')}`, false); await t.pic('broken').catch(() => {}) }
    await t.page.context().close()
  }
} finally { await browser.close(); host && host.kill() }
console.log(`${good} fine, ${wrong.length} not`)
process.exit(wrong.length ? 1 : 0)
