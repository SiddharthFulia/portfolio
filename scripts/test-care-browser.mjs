// Clicks through Settings → Storage and Settings → Server in Chrome, with a server that only
// pretends (scripts/care/stand-in.mjs): cleaning, the home folder and its trash, deploying,
// restarting in both ways, the PC with the graphics card, and everything that can go wrong in
// between. Nothing real is touched.
//
//   VITE_BE_URL=http://localhost:3171 npm run build && node scripts/test-care-browser.mjs [dist]
//   ONLY='deploy|home' …   only the parts with such a word in their name
//   SHOTS=some/folder …   also pictures
//   PORT=3170         the page; the stand-ins take the three ports after it
//   BUILT=http://localhost:4199   the address of the API in that build, if it is another one than port 3171
//   SERVED=1          the page is there already, for example from npm run dev
//
// About a minute: three lanes side by side, each with a stand-in of its own. One deploy keeps
// the server off the net for the full 20 seconds.
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { standIn } from './care/stand-in.mjs'

const PORT = Number(process.env.PORT || 3170), BUILT = process.env.BUILT || 'http://localhost:3171', SHOTS = process.env.SHOTS, ONLY = process.env.ONLY
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
const host = !process.env.SERVED && spawn(process.execPath, [fileURLToPath(new URL('./host.mjs', import.meta.url)), process.argv[2] || 'dist', String(PORT)], { stdio: 'ignore' })
const browser = await chromium.launch({ channel: 'chrome' })
const wrong = []
let good = 0
/** Every button that could be pressed on the two tabs, in the dock and in the questions, and those that were. Sizes and numbers don't count, and the same
    button of many rows ("Clean: pip cache") is one. The programs and processes are counted one by one. */
const there = new Set(), pressed = new Set(), plainly = (name) => name.replace(/\s+/g, ' ').replace(/[\d.,]+ (?:GB|MB|KB|bytes?)/g, 'so much').replace(/\d+/g, 'n').replace(/: .*/, ': …').trim()
const keepBook = () => {
  // the tables of Storage (.tb) are pressed by test-settings-look.mjs
  const mine = '.hs button, .space-y-4 button, .cr-dock button, [role=dialog] button', nameOf = (b) => b.getAttribute('aria-label') || b.innerText || b.title
  setInterval(() => window.booked([...document.querySelectorAll(mine)].filter((b) => !b.disabled && !b.classList.contains('ant-btn-loading') && !b.closest('.tb') && b.checkVisibility()).map(nameOf), null), 300)
  document.addEventListener('click', (e) => { const b = e.target.closest?.(mine); if (b) window.booked([], nameOf(b)) }, true)
}

/** A page of its own with a fresh server: `set` is what the stand-in is told. */
const tell = async (api, body) => { for (let i = 0; ; i++) try { return await fetch(`http://localhost:${api}/__set`, { method: 'POST', body: JSON.stringify(body) }) } catch (e) { if (i > 60) throw e; await wait(500) } } // it may still be off the net
async function open(api, name, { set = {}, tab = 'storage', size = [1366, 768], theme = 'dark', token = 'stand-in', ...more } = {}) {
  await tell(api, { fresh: true, speed: 5, away: 2500, ...set })
  const [width, height] = size, phone = width < 800
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone, colorScheme: theme, permissions: ['clipboard-read', 'clipboard-write'], ...more })
  await context.addInitScript(([t, k]) => { if (!localStorage.getItem('put')) { localStorage.setItem('put', '1'); localStorage.setItem('sid-theme', t); if (k) localStorage.setItem('sid-vault-token', k) } }, [theme, token])
  await context.exposeFunction('booked', (names, hit) => { for (const n of names) if (n) there.add(plainly(n)); if (hit) pressed.add(plainly(hit)) }); await context.addInitScript(keepBook)
  await context.route((u) => u.hostname !== 'localhost', (r) => r.abort())
  if (BUILT !== `http://localhost:${api}`) await context.route(`${BUILT}/**`, (r) => r.continue({ url: r.request().url().replace(BUILT, `http://localhost:${api}`) }))
  const page = await context.newPage(), errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|CORS policy/.test(m.text())) errors.push(m.text().slice(0, 240)) })
  const t = {
    page, context, errors,
    set: (body) => tell(api, body),
    asked: async () => (await (await fetch(`http://localhost:${api}/__asked`)).json()).data,
    ok: (what, yes, extra = '') => { if (yes) good += 1; else { wrong.push(`${name}: ${what} ${extra}`); console.log(`FAIL  ${name}: ${what}  ${extra}`) } },
    pic: async (as) => SHOTS && (await page.waitForTimeout(350), page.screenshot({ path: `${SHOTS}/${name.replace(/\W+/g, '-')}-${as}-${width}-${theme}.png` })), // what comes in is in
    button: (label, exact = false) => page.getByRole('button', { name: label, exact }),
    dialog: page.getByRole('dialog'), dock: page.locator('.cr-dock'),
    close: () => page.locator('.cr-dock').getByRole('button', { name: 'Close' }).click(),
    sees: async (what, text, ms = 15_000) => { const seen = await page.getByText(text).first().waitFor({ timeout: ms }).then(() => true, () => false); t.ok(what, seen, seen ? '' : `no "${text}"`); return seen },
    head: async (what, text, ms = 20_000) => { const h = t.dock.getByRole('heading', { name: text }), seen = await h.waitFor({ timeout: ms }).then(() => true, () => false); t.ok(what, seen, seen ? '' : `the dock says "${await t.dock.innerText().catch(() => 'nothing')}"`); return seen },
    shut: async () => { await t.dialog.waitFor({ state: 'hidden', timeout: 4000 }).catch(() => t.ok('the question closes', false)) },
    /** The number and the sum of the lower edge are those of the ticked boxes one can see, and no box is left out by "Choose all". */
    same: async (where) => {
      const mb = (text) => { const [, n, unit] = /([\d.]+) (GB|MB)/.exec(text) ?? []; return n ? n * (unit === 'GB' ? 1024 : 1) : 0 }
      const rows = page.locator('.cr-item').filter({ has: page.getByRole('checkbox', { checked: true }) }), sum = (await rows.getByRole('button').allInnerTexts()).reduce((n, x) => n + mb(x), 0), edge = await t.dock.innerText(), said = mb(/Free .*$/m.exec(edge)?.[0] ?? '')
      const ticked = await rows.count(), boxes = await page.locator('.cr-item').getByRole('checkbox').count()
      t.ok(where, ticked === boxes && edge.startsWith(`${ticked} chosen of ${boxes} `) && Math.abs(sum - said) < 60, `${ticked} of ${boxes} boxes, ${Math.round(sum)} MB: ${edge}`)
    },
    /** Room for a finger, nothing wider than the page. */
    fits: async (where) => {
      await wait(350); await page.waitForFunction(() => [...document.querySelectorAll('.ant-modal')].every((e) => !e.getAnimations().length)) // a question grows while it opens, on a busy computer for longer
      const small = await page.evaluate(() => [...document.querySelectorAll('.cr-lines button, .cr-dock button, .cr-home button, .cr-full button, .sv-box button, .sv-box summary, .rr button:not([role=switch]), .rr summary, .rr-choices label, .sv-do button, .ant-modal .cr-ask button, .cr-lines .ant-checkbox-wrapper')].filter((e) => e.offsetParent).map((e) => [e.getBoundingClientRect(), e.innerText || e.ariaLabel]).filter(([r]) => r.height < 43.5 || r.width < 43.5).map(([r, n]) => `${n} ${Math.round(r.width)}x${Math.round(r.height)}`))
      t.ok(`${where}: every button has 44 px`, !small.length, small.slice(0, 4).join(', '))
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); t.ok(`${where}: nothing is wider than the page`, over <= 0, `${over} px`)
    },
  }
  await page.goto(`http://localhost:${PORT}/settings?tab=${tab}`)
  return t
}
const password = (t, text = 'test') => t.dialog.getByLabel('Vault password').fill(text)

/** The card of the code runner: itself, a press with its question and its end, and the last order the server got. */
const runner = (t) => {
  const box = t.page.getByRole('region', { name: 'Code runner' }), last = async () => (await t.asked()).findLast((a) => a.at === 'POST /api/admin/care/jobs' && a.body)?.body.ids.join(' ')
  const does = async (button, ok, order, end) => { await box.getByRole('button', { name: button, exact: true }).click(); await t.dialog.getByRole('button', { name: ok, exact: true }).click(); await t.shut(); await t.head(button, end, 30_000); t.ok(`${button}: the right order`, await last() === order, await last()); await t.close() }
  return { box, last, does }
}

const PARTS = {
  async 'clean one'(t) {
    await t.sees('what can go stands there', 'can go right now')
    const go = t.button('Free 3.7 GB: pip cache'); await go.click()
    t.ok('the question names it', /Clean pip cache\?/.test(await t.dialog.innerText()) && /3\.7 GB/.test(await t.dialog.innerText()))
    t.ok('the password has the focus', await t.page.evaluate(() => document.activeElement?.type === 'password'))
    await t.pic('question'); await t.fits('the question')
    await password(t, 'nope'); await t.page.keyboard.press('Enter'); await t.sees('a wrong password is called one', 'That isn\'t the vault password.')
    t.ok('and the field is empty and ready again', await t.page.evaluate(() => document.activeElement?.type === 'password' && !document.activeElement.value))
    await t.page.keyboard.press('Escape'); await t.shut(); t.ok('Escape: nothing was started', !(await t.asked()).some((a) => a.at === 'POST /api/admin/care/jobs'))
    t.ok('and the focus is back on the button', /pip cache/.test(await t.page.evaluate(() => document.activeElement?.ariaLabel ?? '')))
    await go.click(); await password(t); await t.dialog.getByRole('button', { name: 'Free 3.7 GB' }).click()
    await t.head('the job is on show', 'Cleaning pip cache'); await t.shut(); await wait(400)
    t.ok('the focus is on it', await t.page.evaluate(() => document.activeElement?.closest('.cr-dock') !== null), await t.page.evaluate(() => document.activeElement?.outerHTML.slice(0, 90)))
    t.ok('meanwhile nothing else can be started', await t.button('Free 7.4 GB: Ollama').isDisabled())
    await t.pic('at-work'); await t.head('the end says what got free', 'Done, 3.7 GB got free'); await t.pic('done')
    await t.sees('the row knows it', /pip cache: cleaned/); t.ok('the disk is measured again', (await t.asked()).some((a) => a.at.endsWith('/measure')))
    await t.sees('and then it is gone', 'Measured just now'); await wait(600); t.ok('no line for what is empty', await t.page.locator('.cr-lines').getByText('pip cache').count() === 0)
    t.ok('measured once, not again and again', (await t.asked()).filter((a) => a.at.endsWith('/measure')).length === 1)
    await t.close(); await t.sees('the choice is back', 'can go right now')
    t.ok('the password is in no storage', !/test/.test(await t.page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))))
  },
  async 'clean several'(t) {
    await t.sees('sizes', 'can go right now'); await t.button('Choose all').click(); await t.same('all that is chosen can be seen')
    t.ok('the sum says that one size is missing', await t.button(/^Free 16\.\d GB or more$/).isVisible()); await t.button('Choose none').click()
    for (const name of ['All of it', 'npm cache', 'Journal of the system']) await t.page.getByRole('checkbox', { name }).check()
    await t.pic('chosen'); await t.dock.getByRole('button', { name: /^Free 11\.5 GB$/ }).click()
    const ok = t.dialog.getByRole('button', { name: 'Free 11.5 GB' }); await password(t)
    t.ok('three things stand in the question', await t.dialog.locator('.cr-ask-list > li').count() === 3); t.ok('without the word nothing starts', await ok.isDisabled())
    await t.dialog.getByLabel(/Type ollama/).fill('olama'); t.ok('a wrong word is no word', await ok.isDisabled()); await t.dialog.getByLabel(/Type ollama/).fill(' Ollama '); await t.pic('question'); await ok.click()
    await t.head('it runs', 'Cleaning 3 things'); await t.sees('with its steps', /npm cache It is being cleaned/); await t.page.reload()
    await t.head('after a reload it is found again', 'Cleaning 3 things'); await t.sees('with every step from the start', 'Cleaning begins.')
    await t.head('to its end', 'Done, 11.5 GB got free'); t.ok('one line for each thing', await t.dock.locator('li[data-how=good]').count() === 4 && await t.dock.getByText('npm cache Done: 471 MB.').count() > 0)
    t.ok('the job was ordered with exactly these', JSON.stringify((await t.asked()).find((a) => a.at === 'POST /api/admin/care/jobs').body.ids.sort()) === '["journal","npm-cache","ollama"]')
    await t.button('Hide the steps').click(); t.ok('the steps can be folded', !await t.dock.locator('.cr-steps').isVisible())
  },
  async 'clean in trouble'(t) {
    await t.sees('sizes', 'can go right now'); await t.set({ fail: 'clean' }); await t.button('Free 3.7 GB: pip cache').click(); await password(t); await t.page.keyboard.press('Enter')
    await t.head('a failure is called one', 'The cleaning didn\'t finish'); t.ok('the step that failed is marked', await t.dock.locator('li[data-how=bad]').first().innerText().then((x) => /^pip cache A program began to use it/.test(x))); await t.pic('failed'); await t.close()
    await t.set({ fail: null, dies: true, speed: 20 }); await t.button('Free 3.7 GB: pip cache').click(); t.ok('the password is not asked again', await t.dialog.getByLabel('Vault password').count() === 0)
    t.ok('without a word to type Cancel has the focus', /Cancel/.test(await t.page.evaluate(() => document.activeElement?.innerText)))
    await t.dialog.getByRole('button', { name: 'Free 3.7 GB' }).click(); await t.sees('a job that died says so', /It broke off without a word/); await t.close()
    await t.set({ dies: false, lose: true, speed: 5 }); await t.button('Free 471 MB: npm cache').click(); await t.dialog.getByRole('button', { name: 'Free 471 MB' }).click()
    await t.head('a lost answer: the job is found all the same', 'Cleaning npm cache'); await t.head('and followed', /^Done/); await t.close()
    await t.set({ deaf: 9 }); await t.button('Free 7.4 GB: Ollama').click(); await t.dialog.getByLabel(/Type ollama/).fill('ollama'); await t.dialog.getByRole('button', { name: 'Free 7.4 GB' }).click()
    await t.sees('no answer at all: nothing is claimed', /it isn't clear yet if this has begun/); await t.dialog.getByRole('button', { name: 'Cancel' }).click(); await t.shut(); await t.set({ deaf: 0 })
    await t.set({ dropKeys: true }); await t.button('Free 7.4 GB: Ollama').click(); await t.dialog.getByLabel(/Type ollama/).fill('ollama'); await t.dialog.getByRole('button', { name: 'Free 7.4 GB' }).click()
    await t.sees('a key that is over: the password once more', 'The 15 minutes are over.'); await t.dialog.getByLabel('Vault password').waitFor()
    await t.set({ run: ['clean', ['old-logs']], speed: 3 }); await password(t); await t.dialog.getByRole('button', { name: 'Free 7.4 GB' }).click()
    await t.sees('another job at work', 'Another job is at work.'); await t.dialog.getByRole('button', { name: 'Cancel' }).click(); await t.head('and it is the one on show', 'Cleaning old logs of the system'); await t.head('to its end', /^Done/)
  },
  async 'GitHub deploys'(t) {
    await t.sees('tab', 'changes not deployed yet'); await t.set({ github: true }); await t.button('Restart sid-be-editor').click(); await password(t); await t.page.keyboard.press('Enter'); await t.sees('another job is at work', 'Another job is at work.'); await t.dialog.getByRole('button', { name: 'Cancel' }).click(); await t.shut()
    await t.head('and the page says which', 'A deploy is at work'); t.ok('meanwhile nothing can be started', await t.button('Restart all').isDisabled()); await t.pic('at-work'); await t.fits('that')
    await t.set({ offNet: true, away: 6000 }); await t.sees('its restart is no fault', 'It can\'t answer until it is back.'); t.ok('no red line', await t.page.getByText('The server didn\'t answer.').count() === 0); await t.pic('away'); await t.set({ github: false })
    await t.dock.waitFor({ state: 'detached', timeout: 12_000 }).catch(() => t.ok('it goes by itself', false)); t.ok('and the buttons are back', await t.button('Restart all').isEnabled())
  },
  async 'too many tabs'(t) {
    await t.sees('sizes', 'can go right now'); await t.set({ full: true }); await t.button('Free 3.7 GB: pip cache').click(); await password(t); await t.page.keyboard.press('Enter'); await t.head('it runs', 'Cleaning pip cache'); await t.sees('no steps, and why', 'This page is open in too many places.')
    t.ok('the server is not called away', await t.page.getByText('No connection to the server').count() === 0); await t.pic('held'); await t.head('its end is known all the same', /^Done, 3\.7 GB/)
  },
  async 'too many tries'(t) {
    await t.sees('sizes', 'can go right now'); await t.button('Free 3.7 GB: pip cache').click()
    for (let i = 0; i < 6; i++) { await password(t, `no${i}`); await t.page.keyboard.press('Enter'); await wait(150) }
    await t.sees('it says for how long', 'Too many wrong tries. Try again in 11 minutes.')
  },
  async 'home folder'(t) {
    await t.sees('sizes', 'can go right now'); await t.button('See what lies there').click(); const field = t.page.getByLabel('Vault password'); await field.fill('no'); await t.page.keyboard.press('Enter')
    await t.sees('a wrong password', 'That isn\'t the vault password.'); await field.fill('test'); await t.button('Show', true).click(); await t.sees('the names', 'old-portfolio'); await t.fits('the list'); await t.pic('list')
    t.ok('what is in use stays', await t.button('To the trash: models').count() === 0 && await t.page.getByText('A process is using it.').isVisible())
    for (const name of ['old-portfolio', 'notes und Bilder (2025).zip']) {
      await t.button(`To the trash: ${name}`).click(); t.ok('the question names it', (await t.dialog.innerText()).includes(name)); await t.dialog.getByRole('button', { name: 'Move to the trash' }).click()
      await t.head('moved', 'It is in the trash'); await t.button(`Put back: ${name}`).waitFor({ timeout: 5000 }).catch(() => t.ok('it lies in the trash', false)); await t.close()
    }
    await t.button('Put back: old-portfolio').click(); await t.head('put back', 'It is back in the home folder'); await t.button('To the trash: old-portfolio').waitFor({ timeout: 5000 }).catch(() => t.ok('it lies in the home folder again', false)); await t.close()
    await t.button('Empty the trash').click(); await t.dialog.waitFor(); t.ok('only what is in the trash', await t.dialog.locator('.cr-ask-list > li').count() === 1); await t.dialog.getByLabel(/Type empty/).fill('empty'); await t.pic('empty'); await t.dialog.getByRole('button', { name: 'Free 96 MB' }).click()
    await t.head('emptied', 'Done, 96 MB got free'); await t.sees('and it says so', 'The trash is empty.')
  },
  async 'without root'(t) {
    await t.sees('the reason', 'This needs administrator rights'); const line = 'sudo journalctl --rotate && sudo journalctl --vacuum-size=200M'
    await t.button(`Copy: ${line}`).click(); t.ok('the line is copied', await t.page.evaluate(() => navigator.clipboard.readText()) === line); t.ok('no button for what can\'t be done', await t.button(/Free .*Journal/).count() === 0); await t.button(`Copy: ${line}`).scrollIntoViewIfNeeded(); await t.pic('commands')
    await t.button('Choose all').click(); t.ok('only what can go is chosen', /^4 chosen/.test(await t.dock.innerText()), await t.dock.innerText()); await t.same('just what can be seen'); await t.button(/^2 small ones, together 53/).click(); await t.same('with the small rows open, too')
  },
  async 'not measured'(t) { await t.page.locator('.cr-lines').waitFor(); await t.sees('a list without sizes', 'How much it frees is only known afterwards.'); t.ok('nine things', await t.page.locator('.cr-lines > li').count() === 9); await t.pic('list'); await t.button('Clean: pip cache').click(); await password(t); await t.page.keyboard.press('Enter'); await t.head('it can be cleaned all the same', /^Done/); await t.sees('and then the disk is measured', /^Measured/) },
  async 'measured by hand'(t) {
    await t.button('Measure the disk').click(); await t.sees('measured', /^Measured/); await t.button('Measure again').click(); await t.sees('and once more', 'Measured just now')
    const more = t.button(/small ones, together|^One small one/); await more.click(); await t.button(/^Hide the small one/).click(); t.ok('the small ones are away again', await more.count() === 1)
  },
  async 'nothing to clean'(t) { await t.sees('said plainly', 'Nothing to clean. What can go is gone already.'); t.ok('no buttons', await t.page.locator('.cr-lines').count() === 0) },
  async 'older server'(t) {
    await t.sees('the page as before', 'Measured 26 minutes ago'); await wait(500); t.ok('nothing new in the rows', await t.page.locator('.cr-lines, .cr-dock, .cr-home').count() === 0)
    await t.page.getByRole('tab', { name: 'Server' }).click(); await t.sees('and the new tab says why it is empty', 'This server can\'t do that yet')
  },
  async 'not Linux'(t) { await t.sees('the sentence of the server', 'This server runs on Windows.'); await t.page.getByRole('tab', { name: 'Storage' }).click(); await t.sees('storage as before', 'can only be measured on the Linux server'); t.ok('no lower edge', await t.dock.count() === 0) },
  async 'no connection'(t) {
    await t.sees('tab', '3'); await t.set({ offNet: true, away: 12_000 }); await t.page.reload(); await t.sees('the gate waits and says so', 'This page goes on by itself as soon as it does.'); await t.pic('gate')
    await t.sees('and opens without the password', 'changes not deployed yet')
  },
  async 'vault closed'(t) {
    await t.sees('tab', 'changes not deployed yet'); await t.page.evaluate(() => localStorage.setItem('sid-vault-token', 'old')); await t.button('Restart sid-be-editor').click(); await password(t, 'no'); await t.page.keyboard.press('Enter'); await t.sees('a wrong password', 'That isn\'t the vault password.')
    await password(t); await t.page.keyboard.press('Enter'); await t.head('one password opens both', 'Restarting sid-be-editor'); await t.head('to its end', 'sid-be-editor is running again')
    await t.page.evaluate(() => localStorage.setItem('sid-vault-token', 'old')); await t.button('Refresh').click(); await t.sees('closed in the background: said, without a window', 'The vault is closed'); t.ok('no window by itself', await t.dialog.count() === 0); await t.pic('closed')
    await t.button('Open the vault').click(); await t.page.getByPlaceholder('Vault password').fill('test'); await t.page.keyboard.press('Enter'); for (const still = Date.now() + 5000; Date.now() < still && await t.page.getByText('The vault is closed').count();) await wait(100)
    const shut = await t.page.getByText('The vault is closed').evaluateAll((all) => all.map((e) => `${e.closest('section')?.ariaLabel}: ${e.innerText}`)); t.ok('and open again', !shut.length, shut.join(' | '))
  },
  async 'deploy'(t) {
    await t.sees('how many changes', 'changes not deployed yet'); await t.pic('before'); await t.fits('the tab'); await t.button('Deploy the newest version').click(); const text = await t.dialog.innerText()
    t.ok('from where to where, and who is playing', /Runs now/.test(text) && /3 changes newer/.test(text) && /2 people are playing/.test(text)); await password(t); await t.dialog.getByLabel(/Type deploy/).fill('deploy'); await t.pic('question'); await t.page.keyboard.press('Enter')
    await t.head('it runs', 'Deploying the newest version'); await t.sees('the restart is announced calmly', 'It can\'t answer until it is back.', 20_000); await wait(2000); await t.pic('away'); const from = Date.now()
    t.ok('no red line above', !/Request failed|Failed to fetch/.test(await t.page.locator('header').last().innerText().catch(() => '')) && await t.page.getByText(/Failed to fetch/).count() === 0)
    await t.sees('the same job goes on', /^sid-be It answers, after/, 30_000); t.ok('it was away for real', Date.now() - from > 15_000, `${Date.now() - from} ms`); await t.head('and ends', 'The deploy is done'); await t.sees('now it is the newest', 'Up to date')
    const steps = await t.dock.locator('.cr-steps > li').allInnerTexts(); t.ok('every step once', new Set(steps).size === steps.length && steps.length === 11, `${steps.length}`); await t.pic('done')
    await t.close(); await t.page.locator('.sv-past').first().click(); await t.sees('the steps of old jobs can be read', 'The packages are installed. This can take some minutes.'); await t.pic('last-jobs')
    await t.button('Install and restart anyway').click(); t.ok('said in other words', /Install and restart this version again\?/.test(await t.dialog.innerText())); await t.dialog.getByLabel(/Type deploy/).fill('deploy'); await t.dialog.getByRole('button', { name: 'Cancel' }).click()
  },
  async 'deploy and reload'(t) {
    await t.sees('tab', 'changes not deployed yet'); await t.button('Deploy the newest version').click(); await password(t); await t.dialog.getByLabel(/Type deploy/).fill('deploy'); await t.page.keyboard.press('Enter'); await t.sees('away', 'It can\'t answer until it is back.'); await t.page.reload()
    await t.sees('the gate waits', 'This page goes on by itself'); await t.sees('the same job with all its steps', 'Looking for the newest version.'); await t.head('and its end', 'The deploy is done'); await t.close(); await t.page.reload(); await t.sees('closed stays closed', 'Up to date'); await wait(500); t.ok('no old job comes back', await t.dock.count() === 0)
  },
  async 'deploy that goes back'(t) {
    await t.sees('tab', 'changes not deployed yet'); await t.button('Deploy the newest version').click(); await password(t); await t.dialog.getByLabel(/Type deploy/).fill('deploy'); await t.page.keyboard.press('Enter')
    await t.head('said honestly', 'The deploy went back to the version from before'); await t.sees('with what became of it', 'The new version does not answer. The version before is put back.'); t.ok('still not deployed', await t.page.getByText('changes not deployed yet').isVisible()); await t.pic('failed')
  },
  async 'away for too long'(t) {
    await t.sees('tab', 'changes not deployed yet'); await t.button('Restart all').click(); t.ok('all four are named', await t.dialog.locator('.cr-ask-list > li').count() === 4); await password(t); await t.page.keyboard.press('Enter'); await t.sees('away', 'It can\'t answer until it is back.'); t.ok('no process is called running meanwhile', await t.page.locator('.sv-status').getByText('Running').count() === 0)
    await t.page.clock.fastForward(123_000); await t.sees('after two minutes it says so', /The server hasn't answered for 2 min/); await t.fits('the help'); await t.pic('late'); for (const line of (await t.dock.getByRole('button', { name: /^Copy: / }).all())) { const text = (await line.getAttribute('aria-label')).slice(6); await line.click(); t.ok(`a line to copy: ${text}`, await t.page.evaluate(() => navigator.clipboard.readText()) === text) }
    await t.button('Try now').click(); await t.head('and still goes on when it is back', 'The restart is done', 25_000)
  },
  async 'restart one'(t) {
    await t.sees('one that fell over is called that', 'Crashed'); await t.button('Restart sid-be-consumer').click(); t.ok('the games are not mentioned', !/playing/.test(await t.dialog.innerText())); await password(t); await t.page.keyboard.press('Enter'); await t.head('it runs', 'Restarting sid-be-consumer')
    await t.page.getByRole('tab', { name: 'Storage' }).click(); await t.head('the other tab shows the same job', /sid-be-consumer/); await t.head('to its end', 'sid-be-consumer is running again')
  },
  async 'one stays stopped'(t) {
    const row = t.page.getByRole('region', { name: 'Processes' }).locator('li').filter({ hasText: 'sid-be-editor' }), seen = new Set(); await t.sees('it is stopped', 'Stopped'); await t.button('Restart', true).click(); await password(t); await t.dialog.getByRole('button', { name: 'Restart', exact: true }).click(); await t.head('it runs', 'Restarting everything')
    for (const end = Date.now() + 40_000; Date.now() < end && !/^It took/m.test(await t.dock.innerText());) { seen.add(/Restarting|Stopped|Running|Not known now/.exec(await row.innerText())?.[0]); await wait(120) }
    t.ok('it is never called restarting', !seen.has('Restarting') && !seen.has('Running') && seen.has('Stopped'), [...seen].join(', ')); await t.head('the heading is true all the same', 'The restart is done'); await t.sees('and it is named', /Still stopped, as before: sid-be-editor/)
  },
  async 'not known'(t) { await t.sees('said honestly', 'couldn\'t be found out just now'); await t.sees('nobody', 'Nobody is playing with others right now.'); await t.button('Deploy the newest version').click(); t.ok('only what is known', await t.dialog.locator('.cr-ask-list > li').count() === 1); await t.page.keyboard.press('Escape'); await t.shut(); await t.set({ nameless: true }); await t.button('Refresh').click(); await t.sees('not even its own version', 'Which version runs couldn\'t be found out just now.'); await t.button('Deploy the newest version').click(); t.ok('and still a question', /Deploy the newest version\?/.test(await t.dialog.innerText())) },
  async 'a slow server'(t) {
    await t.sees('it says that it takes long', 'The server is still looking.'); await t.pic('server'); await t.sees('and waits for it', 'changes not deployed yet', 30_000); await t.page.getByRole('tab', { name: 'Storage' }).click(); await t.button('See what lies there').click(); await t.page.getByLabel('Vault password').fill('test'); await t.button('Show', true).click(); await t.sees('what it does is said', 'Measuring what lies there. The first time this can take up to two minutes.'); await t.button('Measure again').evaluate((e) => e.scrollIntoView()); await t.pic('home')
    t.ok('and no word of a silent server', await t.page.getByText('doesn\'t answer').count() === 0); await t.sees('the names', 'old-portfolio', 30_000)
  },
  async 'a cut off answer'(t) {
    await t.sees('sizes', 'can go right now'); await t.button('See what lies there').click(); await t.page.getByLabel('Vault password').fill('test'); await t.button('Show', true).click(); await t.sees('meanwhile it is measuring', 'Measuring what lies there.'); await wait(3500); t.ok('the cut is no news', await t.page.getByText(/doesn't answer/).count() === 0); await t.sees('the second try brings the names', 'old-portfolio')
    await t.button('Hide the names').click(); await t.page.reload(); await t.set({ fails: true }); await t.button('See what lies there').click(); await t.page.getByLabel('Vault password').fill('test'); await t.button('Show', true).click(); await t.sees('a failure with status 200 is one', 'The server could not be asked just now. Try again in a minute.'); await t.button('Try again').click(); await t.sees('and the next try', 'old-portfolio')
  },
  async 'what is hidden'(t) {
    await t.sees('in one line', 'What the measurement can\'t see: 3.4 GB or more'); t.ok('in place of the folders without a size', await t.page.getByText('counted as not assigned').count() === 0); await t.page.getByText('What the measurement can\'t see').click(); await t.sees('Docker, once', 'Docker itself says that 1.2 GB of it is no longer used.'); await t.sees('files nobody sees', 'Deleted files that node still has open'); await t.sees('unknown is called unknown', 'not known')
    t.ok('only told: no button', await t.page.locator('.cr-hidden button, .cr-hidden input').count() === 0); await t.page.locator('.cr-hidden').scrollIntoViewIfNeeded(); await t.fits('that'); await t.pic('open')
  },
  async 'Ollama on a phone'(t) {
    await t.button('Free 7.4 GB: Ollama').click(); const p = t.dialog.getByText('isn\'t found. Its models can\'t be brought back.'); await p.waitFor(); await wait(400)
    const box = await p.boundingBox(); t.ok('what the server can\'t find stands there without scrolling', box.y >= 0 && box.y + box.height <= 640 && box.x >= 0 && box.x + box.width <= 320, JSON.stringify(box))
    await t.fits('the question'); await t.pic('question')
  },
  async 'not on a full disk'(t) {
    await t.sees('sizes', 'can go right now'); const why = /^The disk is full, and PM2 may stop/, row = t.page.locator('.cr-lines li').filter({ hasText: 'PM2 may stop' }); await t.button('Choose all').click(); const all = Number(/^(\d+) chosen/.exec(await t.dock.innerText())[1]); await t.button('Choose none').click()
    for (const name of ['npm cache', 'Logs of the site']) await t.page.getByRole('checkbox', { name }).check(); await t.sees('two are chosen', '2 chosen'); await t.set({ tight: true, left: 300 * 1024 ** 2 }); await t.button('Refresh').click().catch(() => {}); await t.sees('the reason stands in its row', why, 20_000); await t.sees('and it is no longer chosen', /^1 chosen/); t.ok('the button names only what goes', await t.dock.getByRole('button', { name: 'Free 471 MB', exact: true }).isVisible())
    t.ok('no box and no button in that row', await row.locator('input, button').count() === 0); await row.scrollIntoViewIfNeeded(); await t.fits('the reason'); await t.pic('reason'); await t.button('Choose none').click(); await t.button('Choose all').click(); await t.sees('all is one less', new RegExp(`^${all - 1} chosen`)); await t.same('and just what can be seen'); await t.button('Choose none').click()
    await t.set({ tight: false }); await t.page.getByRole('checkbox', { name: 'Logs of the site' }).waitFor({ timeout: 20_000 }).catch(() => t.ok('later it can go', false)); for (const name of ['npm cache', 'Logs of the site']) await t.page.getByRole('checkbox', { name }).check()
    await t.dock.getByRole('button', { name: /^Free \d+ MB$/ }).click(); await password(t); await t.set({ tight: true }); await t.page.keyboard.press('Enter'); await t.head('changed while the question was open: said at the end', 'Not all of it worked, 471 MB got free'); await t.sees('the other one went', /npm cache\s*Done: 471 MB/); const bad = t.dock.locator('li[data-how=bad]'); t.ok('the reason stands with the thing', /Logs of the site[\s\S]*The disk is full, and PM2 may stop/.test(await bad.first().innerText()), await bad.first().innerText()); await t.pic('left-out'); await t.fits('the end')
  },
  async 'nearly full'(t) {
    await t.sees('said in one line', 'Only 1.8 GB are free. Clean something before it is full: on a full disk a restart may not come back.'); await t.fits('that'); await t.pic('line'); t.ok('and nothing is locked for it', await t.button('Restart all').isEnabled()); await t.page.locator('.cr-full').getByRole('button', { name: 'Go to Storage' }).click(); await t.sees('it leads to where it can be cleaned', 'can go right now'); await t.sees('and stands there, too', /^Only 1\.8 GB are free/)
  },
  async 'at work'(t) {
    await t.sees('the panel', 'At work right now'); const list = t.page.getByRole('list', { name: 'What is at work' }), rows = list.getByRole('listitem'); t.ok('eight things', await rows.count() === 8, await rows.count()); await t.sees('in one sentence', '8 things are at work, 4 in line and 2 open requests.'); await t.sees('with what waits', 'Videos 3, Agent chat 1')
    t.ok('each says what both would do to it', /Cutting a video[\s\S]*Restart\s+gets time to finish\s+Force\s+ends for good/.test(await rows.nth(1).innerText()), await rows.nth(1).innerText()); const before = await rows.nth(0).innerText(); await wait(2500); t.ok('the numbers move by themselves', await rows.nth(0).innerText() !== before)
    t.ok('everything is restarted from here, not twice', await t.button('Restart all', true).count() === 0); await t.fits('the tab'); await t.page.getByRole('region', { name: 'At work right now' }).scrollIntoViewIfNeeded(); await t.pic('list')
    await t.button('Restart sid-be-editor').click(); t.ok('one process: only its own work', await t.dialog.locator('.cr-ask-list > li').allInnerTexts().then((x) => x.length === 1 && /Making a film in the editor\s+It goes back in line/.test(x[0]))); await t.page.keyboard.press('Escape'); await t.shut()
    await t.button('Restart', true).first().click(); await t.pic('question'); await t.fits('the question'); const names = () => t.dialog.locator('.cr-ask-list > li').count(); t.ok('seven things, without the one on the PC', await names() === 7, await names()); t.ok('no word for the normal one', await t.dialog.getByLabel(/Type force/).count() === 0)
    await t.dialog.getByRole('radio', { name: /Force restart/ }).check(); t.ok('the other way says something else', /Force all 4 processes to restart\?/.test(await t.dialog.innerText()) && /It ends for good\. Whoever waits for it has to send it again\./.test(await t.dialog.innerText())); await t.dialog.getByLabel(/Type force/).waitFor(); await wait(400); t.ok('its buttons are in view', await t.dialog.getByRole('button', { name: 'Force restart' }).evaluate((e) => e.getBoundingClientRect().bottom <= innerHeight - 8)); await t.pic('question-force'); await t.fits('the other question'); await t.page.keyboard.press('Escape'); await t.shut(); t.ok('nothing was started', !(await t.asked()).some((a) => a.at === 'POST /api/admin/care/jobs'))
  },
  async 'normal restart'(t) {
    await t.sees('the panel', 'At work right now'); const list = t.page.getByRole('list', { name: 'What is at work' }), row = (name) => list.getByRole('listitem').filter({ hasText: name }), is = async (what, name, state, ms = 20_000) => { const seen = await row(name).getByText(state, { exact: true }).waitFor({ timeout: ms }).then(() => true, () => false); t.ok(what, seen, seen ? '' : await row(name).innerText().catch(() => 'no such row')) }
    await t.button('Restart', true).first().click(); await password(t); await t.dialog.getByRole('button', { name: 'Restart' }).click(); await t.head('it runs', 'Restarting everything'); await is('a row that may finish', 'Joining videos', 'Finishing'); await is('one that goes back', 'Making a film in the editor', 'Back in line')
    await t.sees('with a clock', /What is at work has up to 1 min \d+ s more to finish/); t.ok('every process still runs', await t.page.getByRole('region', { name: 'Processes' }).getByText('Running', { exact: true }).count() === 4, await t.page.getByRole('region', { name: 'Processes' }).innerText()); t.ok('and a way not to wait', await t.dock.getByRole('button', { name: 'Force it now' }).isVisible()); await t.shut(); await t.fits('meanwhile'); await t.pic('finishing'); t.ok('what was ordered', (await t.asked()).find((a) => a.at === 'POST /api/admin/care/jobs').body.mode === 'normal')
    await is('one is through', 'An answer of the agents', 'Finished'); const names = async () => (await list.locator('.wk-name b').allInnerTexts()).slice(0, 7).join(); const order = await names()
    await t.sees('then the server goes', 'It can\'t answer until it is back.'); t.ok('the sentence claims no more than the rows', /^2 finished, 1 back in line, 3 kept for afterwards, 1 not known\.$/.test(await t.page.getByRole('region', { name: 'At work right now' }).getByRole('status').innerText()), await t.page.getByRole('region', { name: 'At work right now' }).getByRole('status').innerText()); t.ok('nothing to force any more', await t.button('Force it now').count() === 0); t.ok('every row kept its place', await names() === order, `${order} / ${await names()}`); await is('what was said stays', 'A film on the way to its next shot', 'Kept for afterwards'); await t.pic('away')
    await is('what the server said last comes when it is back', 'Joining videos', 'Finished'); await t.head('it runs again long before the job is over', 'The restart is done'); await t.sees('and says what it still does', 'Still looking after what was at work'); t.ok('and every process runs again', await t.page.getByRole('region', { name: 'Processes' }).getByText('Running', { exact: true }).count() === 4); t.ok('the server takes other orders again', await t.button('Restart sid-be-editor').isEnabled()); await is('picked up again', 'Making a film in the editor', 'At work again'); await t.pic('back'); await is('to its end', 'Making a film in the editor', 'Done')
    await t.dock.getByText(/^It took/).waitFor({ timeout: 15_000 }).catch(() => t.ok('the job ends', false)); await t.sees('the sum', '4 finished, 3 at work again.'); await t.pic('end'); await t.close(); await t.sees('and it is as always', /^\d things are at work/); t.ok('no row twice', new Set(await list.locator('.wk-name b').allInnerTexts()).size === await list.getByRole('listitem').count())
    await t.page.locator('.sv-past').first().click(); await t.sees('the old job tells all of it', 'An answer of the agents: finished')
  },
  async 'force in the middle'(t) {
    await t.sees('the panel', 'At work right now'); await t.button('Restart', true).first().click(); await password(t); await t.dialog.getByRole('button', { name: 'Restart' }).click(); const now = t.dock.getByRole('button', { name: 'Force it now' }); await t.sees('what is saved goes on afterwards', /^A model that learns.*: kept for afterwards/); await now.click({ timeout: 15_000 }); await t.sees('asked once more', 'Stop waiting and force it now?'); t.ok('only what isn\'t over', /Joining videos/.test(await t.dialog.innerText()) && !/A model that learns/.test(await t.dialog.innerText()), await t.dialog.innerText()); await t.pic('question')
    await t.page.reload(); await t.sees('what gets done is over', /^Cutting a video: finished/); await now.click({ timeout: 15_000 }); const word = t.dialog.getByLabel(/Type force/); if (await word.count()) await word.fill('force'); const pass = t.dialog.getByLabel('Vault password'); if (await pass.count()) await pass.fill('test'); await t.dialog.getByRole('button', { name: 'Force it now' }).click()
    await t.sees('it doesn\'t wait any longer', 'Everything that is at work is ended now.'); await t.sees('what had to begin again is kept', 'Joining videos: kept for afterwards'); await t.sees('to its end', /^It took/, 25_000); await t.pic('end')
  },
  async 'another one right after'(t) {
    await t.sees('the panel', 'At work right now'); await t.button('Restart', true).first().click(); await password(t); await t.dialog.getByRole('button', { name: 'Restart' }).click(); await t.head('it runs', 'Restarting everything'); t.ok('asleep while it is at work', await t.button('Restart sid-be-editor').isDisabled())
    await t.head('everything is back', 'The restart is done', 30_000); await t.button('Restart sid-be-editor').click({ timeout: 3000 }); await t.dialog.getByRole('button', { name: 'Restart' }).click(); await t.head('the next one is followed', /^Restarting sid-be-editor/); await t.pic('next'); await t.head('to its end', 'sid-be-editor is running again')
    const past = t.page.getByRole('region', { name: 'The last jobs' }); await past.getByText('Restart everything').waitFor({ timeout: 15_000 }).catch(() => t.ok('the first one stands in the list', false)); t.ok('both are kept', (await t.asked()).filter((a) => a.at === 'POST /api/admin/care/jobs').length === 2)
  },
  async 'a deploy waits too'(t) {
    await t.sees('the panel', 'At work right now'); await t.button('Deploy the newest version').click(); await t.dialog.getByLabel(/Type deploy/).fill('deploy'); await password(t); await t.pic('question'); await t.dialog.getByRole('button', { name: 'Deploy' }).click(); await t.head('it runs', /^Deploying/)
    const now = t.dock.getByRole('button', { name: 'Force it now' }); await t.sees('the files come first', 'The new files come.'); t.ok('nothing to force yet', await now.count() === 0); await t.sees('then it waits', 'What is at work may end first. That takes two minutes at most.'); await now.click({ timeout: 10_000 }); await t.sees('asked once more', 'Stop waiting and force it now?'); await t.pic('force')
    const word = t.dialog.getByLabel(/Type force/); if (await word.count()) await word.fill('force') // only as long as something would be lost
    await t.dialog.getByRole('button', { name: 'Force it now' }).click(); await t.sees('it goes on at once', 'The programs are restarted.'); t.ok('and nothing is left to force', await now.count() === 0); await t.head('it is there', 'The deploy is done', 30_000); await t.sees('to its end', /^It took/, 25_000); await t.pic('end')
  },
  async 'too late to force'(t) {
    await t.sees('the panel', 'At work right now'); await t.button('Restart', true).first().click(); await password(t); await t.dialog.getByRole('button', { name: 'Restart' }).click(); await t.dock.getByRole('button', { name: 'Force it now' }).click({ timeout: 15_000 }); await t.sees('asked', 'Stop waiting and force it now?')
    await t.head('everything is back meanwhile', 'The restart is done', 30_000); await t.sees('the question knows that nothing is left', 'Nothing that is known here still has to finish.'); await t.dialog.getByRole('button', { name: 'Force it now' }).click(); await t.sees('said kindly', 'This one does not wait any more, so there is nothing to force.'); await t.pic('late'); await t.dialog.getByRole('button', { name: 'Cancel' }).click(); await t.shut()
  },
  async 'force restart'(t) {
    await t.sees('the panel', 'At work right now'); await t.button('Force restart').click(); const ok = t.dialog.getByRole('button', { name: 'Force restart' }); await password(t); t.ok('not without the word', await ok.isDisabled()); await t.dialog.getByLabel(/Type force/).fill('force'); await ok.click(); await t.head('called what it is', 'Forcing a restart of everything'); await t.sees('nothing waits', 'Cutting a video: ended'); t.ok('no clock', await t.page.getByText(/more to finish/).count() === 0); await t.sees('a lost thing is called lost', /1 ended/); await t.pic('rows'); await t.sees('to its end', /^It took/, 25_000); t.ok('what was ordered', (await t.asked()).find((a) => a.at === 'POST /api/admin/care/jobs').body.mode === 'force'); await t.close(); await t.sees('and its name in the list', 'Force restart everything')
  },
  async 'nothing at work'(t) { await t.sees('said plainly', 'Nothing is at work.'); await t.sees('and what that means', 'Nothing long is at work. A restart would interrupt nothing.'); await t.button('Restart', true).first().click(); await t.sees('the question says so, too', 'Nothing is at work there right now.'); await t.dialog.getByRole('radio', { name: /Force restart/ }).check(); t.ok('no word for nothing', await t.dialog.getByLabel(/Type force/).count() === 0) },
  async 'the PC'(t) {
    const pc = t.page.getByRole('region', { name: 'Graphics PC' }), row = (id) => t.page.locator(`#pc-${id}`), has = async (what, id, text, ms = 15_000) => { const seen = await row(id).getByText(text).first().waitFor({ timeout: ms }).then(() => true, () => false); t.ok(what, seen, seen ? '' : await row(id).innerText()) }
    await t.sees('it is there', 'The PC is on'); const text = await pc.innerText(); t.ok('its card', /71 °C/.test(text) && /2\.4 GB of 4 GB/.test(text) && /96%/.test(text), text.slice(0, 300)); t.ok('six programs', await pc.locator('.pc-row').count() === 6); await has('with what they do', 'pictures', /A video, 30%/); await has('one that waits says for what', 'learning', 'Waits for the card to be free'); t.ok('one that is switched off has no button', await row('sentinel').getByRole('button').count() === 0)
    await pc.scrollIntoViewIfNeeded(); await t.fits('the PC'); await t.pic('on'); await t.button('Start Sound').click(); await password(t); await t.pic('start'); await t.dialog.getByRole('button', { name: 'Start' }).click(); await has('an order is followed in its row', 'sound', 'Sound runs.'); t.ok('the focus is in its row', await t.page.evaluate(() => !!document.activeElement?.closest('#pc-sound')), await t.page.evaluate(() => document.activeElement?.outerHTML.slice(0, 120))); t.ok('the lower edge stays free for the server', await t.dock.count() === 0)
    await t.button('Stop Pictures and videos').click(); t.ok('the question names its work', /At work: A video, 30%/.test(await t.dialog.innerText())); await t.pic('stop'); await t.dialog.getByRole('button', { name: 'Stop', exact: true }).click(); await has('it may finish', 'pictures', 'Pictures and videos may finish what it is doing.'); await t.pic('finishing')
    await t.button('Restart sid-be-editor').click(); await t.dialog.getByRole('button', { name: 'Restart' }).click(); await t.head('the server can be restarted meanwhile', 'Restarting sid-be-editor')
    await t.button('Stop Pictures and videos at once').click(); await t.dialog.getByRole('button', { name: 'Stop at once' }).click(); await has('at once', 'pictures', /is stopped\.$/); await t.button('Start Pictures and videos').waitFor({ timeout: 8000 }).catch(() => t.ok('and can be started again', false)); await t.button('Start Pictures and videos').click(); await has('without a question, the key is good', 'pictures', 'Pictures and videos runs.'); t.ok('no question', await t.dialog.count() === 0)
    await t.button('Restart all', true).click(); t.ok('all but the one that is switched off', /Restart all 5 programs\?/.test(await t.dialog.innerText())); await t.dialog.getByRole('radio', { name: /Restart at once/ }).check(); await t.dialog.getByRole('button', { name: 'Restart at once' }).click(); await has('all of them', 'learning', /is stopped|Starting|Running/); await t.button('Restart all', true).waitFor({ timeout: 20_000 }); await t.button('Show what was done there').click(); await t.sees('its log', 'ComfyUI runs.'); await t.pic('log')
  },
  async 'the PC is off'(t) { await t.sees('said kindly', 'The PC is off or asleep'); await t.sees('with the time', /It was last heard of on/); const pc = t.page.getByRole('region', { name: 'Graphics PC' }); t.ok('no button that can\'t work', await pc.locator('.pc-row, .wk-do button').count() === 0); await pc.scrollIntoViewIfNeeded(); await t.pic('off'); await t.set({ pc: 'never' }); await t.sees('never heard of: what to do once', /double-click install-starter\.bat/, 9000); await t.pic('never') },
  async 'the PC starts'(t) { await t.sees('only the starter listens', 'None of its programs is running. They can be started from here.'); t.ok('nothing to stop', await t.button(/^Stop/).count() === 0); await t.button('Start all', true).click(); await password(t); await t.page.keyboard.press('Enter'); await t.page.locator('#pc-comfyui').getByText('Running').waitFor({ timeout: 20_000 }).catch(() => t.ok('and then it runs', false)); await t.button('Stop all', true).waitFor({ timeout: 15_000 }).catch(() => t.ok('now it can be stopped', false)); await t.set({ pc: 'manual' }); await t.sees('nobody has set up the starter', 'Everything works as long as its window stays open.', 9000) },
  async 'opened meanwhile'(t) {
    const shut = () => t.page.getByText('The vault is closed').evaluateAll((all) => all.map((e) => `${e.closest('section')?.ariaLabel}: ${e.innerText}`)), pc = async () => (await t.asked()).filter((a) => a.at === 'GET /api/admin/care/pc')
    await t.sees('the PC', 'The PC is on'); await t.set({ lateNo: 4000 }); await t.page.evaluate(() => localStorage.setItem('sid-vault-token', 'old'))
    for (const end = Date.now() + 15_000; Date.now() < end && !(await pc()).some((a) => a.refused);) await wait(100)
    t.ok('a question is under way with the old key', (await pc()).some((a) => a.refused)); const before = (await pc()).length
    await t.page.evaluate(() => { localStorage.setItem('sid-vault-token', 'stand-in'); window.dispatchEvent(new Event('sid-vault-change')) })
    const said = new Set(); for (const end = Date.now() + 7000; Date.now() < end;) { for (const x of await shut()) said.add(x); await wait(150) }
    t.ok('its refusal says nothing about the vault of now', !said.size, [...said].join(' | ')); t.ok('the PC is asked with the new key', (await pc()).slice(before).some((a) => !a.refused))
  },
  async 'every program of the PC'(t) {
    const row = (id) => t.page.locator(`#pc-${id}`), is = async (what, id, text) => { const seen = await row(id).getByText(text, { exact: true }).first().waitFor({ timeout: 15_000 }).then(() => true, () => false); t.ok(`${id} ${what}`, seen, seen ? '' : await row(id).innerText()) }
    await t.sees('the starter listens', 'None of its programs is running. They can be started from here.'); await t.button('Start all', true).click(); await password(t); await t.dialog.getByRole('button', { name: 'Start', exact: true }).click(); await is('runs', 'learning', 'Running')
    for (const [id, name] of [['comfyui', 'ComfyUI'], ['pictures', 'Pictures and videos'], ['sound', 'Sound'], ['downloads', 'Downloads'], ['sentinel', 'Live video'], ['learning', 'Machine learning']]) {
      await t.button(`Stop ${name}`, true).click({ timeout: 15_000 }); await t.dialog.getByRole('button', { name: 'Stop', exact: true }).click(); await is('is stopped', id, 'Stopped')
      await t.button(`Start ${name}`, true).click({ timeout: 15_000 }); await is('runs again', id, 'Running'); await t.button(`Restart ${name}`, true).click({ timeout: 15_000 }); await t.dialog.getByRole('button', { name: 'Restart', exact: true }).click(); await is('says that it was restarted', id, new RegExp(`^${name} (runs|run)\\.$`))
    }
    await t.button('Stop all', true).click({ timeout: 15_000 }); await t.dialog.getByRole('button', { name: 'Stop', exact: true }).click(); await is('is stopped with the rest', 'comfyui', 'Stopped'); await t.button('Show what was done there').click(); await t.button('Hide what was done there').click(); t.ok('the list is closed', await t.page.getByRole('log', { name: 'Log of the PC' }).count() === 0)
    const before = t.page.getByRole('region', { name: 'The last jobs' }), rows = () => before.locator('.sv-past').count(), few = await rows(); await t.button(/^Show all \d+$/).click(); const all = await rows(); await t.button('Show fewer', true).click(); t.ok('all of the last jobs, and the few again', all > few && await rows() === few, `${few}, ${all}, ${await rows()}`)
  },
  async 'each process'(t) {
    for (const name of ['sid-be-consumer', 'sid-be-editor', 'face-service', 'sid-be']) { await t.button(`Restart ${name}`, true).click({ timeout: 15_000 }); await t.dialog.waitFor(); if (await t.dialog.getByLabel('Vault password').count()) await password(t); await t.dialog.getByRole('button', { name: 'Restart', exact: true }).click(); await t.head(`${name} runs again`, `${name} is running again`); await t.dock.getByText(/^It took/).waitFor({ timeout: 15_000 }); if (name === 'sid-be-consumer') { await t.dock.getByRole('button', { name: 'Hide the steps' }).click(); t.ok('the steps are away', !await t.dock.getByRole('log').isVisible()); await t.dock.getByRole('button', { name: 'Show the steps' }).click(); t.ok('and back', await t.dock.getByRole('log').isVisible()) } await t.close() }
  },
  async 'the same version again'(t) {
    await t.sees('nothing newer', 'Up to date'); await t.button('Install and restart anyway').click(); await t.dialog.getByLabel(/Type deploy/).fill('deploy'); await password(t); await t.dialog.getByRole('button', { name: 'Install and restart' }).click(); await t.head('it runs through', 'The deploy is done', 30_000)
  },
  async 'without all sizes'(t) {
    await t.sees('sizes', 'can go right now'); await t.button('Choose all').click(); const go = t.dock.getByRole('button', { name: /^Free .* or more$/ }); await go.click(); await password(t); const word = t.dialog.getByLabel(/Type ollama/); if (await word.count()) await word.fill('ollama'); await t.dialog.getByRole('button', { name: /^Free .* or more$/ }).click(); await t.head('it runs', /^Cleaning/); await t.head('to its end', /^(Done|Not all)/, 40_000)
  },
  async 'code runner'(t) { // from nothing to everything and back, every button of it
    const { box, does, last } = runner(t), sw = box.getByRole('switch', { name: /Renew once a day by itself/ })
    await t.sees('said how it stands', 'Not set up'); t.ok('one button to press', await box.getByRole('button').count() === 1); await t.fits('not set up'); await box.scrollIntoViewIfNeeded(); await t.pic('not-set-up')
    await box.getByText('All languages').click(); t.ok('the other size can be chosen', await box.getByRole('radio', { name: /All languages/ }).isChecked()); await box.getByRole('button', { name: 'Set up the code runner' }).click()
    await t.dialog.getByText('Up to 7 versions of a language.').waitFor(); await t.dialog.getByRole('button', { name: 'Cancel' }).click(); await t.shut(); await box.getByText('Small', { exact: true }).click(); await box.getByRole('button', { name: 'Set up the code runner' }).click()
    const q = await t.dialog.innerText(); t.ok('the question says what, how much and how long', /C and C\+\+, Java, Python/.test(q) && /Rust/.test(q) && /1\.7 GB/.test(q) && /553 MB/.test(q) && /about 7 minutes/.test(q), q); await t.fits('the question'); await password(t); await t.pic('question')
    await t.dialog.getByRole('button', { name: 'Set it up' }).click(); await t.shut(); await t.head('it is at work', 'Setting up the code runner'); await box.getByText('At work').waitFor(); await t.sees('the steps come', /C and C\+\+: GCC 15\.2: 66 MB to load/); await t.pic('at-work')
    t.ok('meanwhile nothing else can be ordered', await box.getByRole('button', { name: 'Set up the code runner' }).isDisabled()); await t.head('it is ready', 'The code runner is ready', 30_000); t.ok('ordered as the server knows it', await last() === 'install small'); await t.close()
    await box.getByText('Ready', { exact: true }).waitFor(); t.ok('its languages stand there', /C\+\+\s+GCC 15/.test(await box.getByRole('list', { name: 'Languages' }).innerText())); t.ok('how long it may go without', /78\s+days/.test(await box.innerText())); await t.fits('ready')
    await does('Add more languages', 'Add them', 'install all', 'The code runner is ready'); await box.getByText('Kotlin', { exact: true }).waitFor(); t.ok('nothing more to add', await box.getByRole('button', { name: 'Add more languages' }).count() === 0)
    await does('Check everything', 'Check', 'check', 'The check is done'); await does('Renew', 'Renew', 'renew', 'The code runner is up to date'); await box.getByText(/^90\s*days$/).waitFor()
    t.ok('the daily renewal is off until its owner wants it', !(await sw.isChecked())); const seen = await sw.evaluate((e) => parseFloat(getComputedStyle(e, '::after').height)); t.ok('the switch has room for a finger', seen >= 43.5, `${seen} px`)
    await sw.click(); await t.head('switched at once with a good key', 'It renews itself once a day now'); t.ok('with the right order', await last() === 'switch-on'); await t.close(); await box.getByRole('switch', { checked: true }).waitFor()
    await sw.click(); await t.head('and off again', 'It no longer renews itself'); t.ok('with the other order', await last() === 'switch-off'); await t.close(); await box.getByRole('switch', { checked: false }).waitFor()
    await box.getByText('Details').click(); await t.sees('the details', /gVisor 20270101, made on 1 Jan 2027/); await t.sees('and its renewals', /: Renewed/); await t.fits('the details'); await box.scrollIntoViewIfNeeded(); await t.pic('ready')
    await does('Remove the code runner', 'Remove it', 'undo', 'The code runner is removed'); await box.getByText('Not set up').waitFor()
  },
  async 'code runner in trouble'(t) { // each way it can stand: one sentence, and the button that helps
    const { box, last } = runner(t); await box.waitFor()
    for (const [room, text, button, ok, order, set = {}] of [
      ['half', 'The setup stopped halfway. What is there stays', 'Go on with the setup', 'Go on', 'install'], ['half-renewed', 'Renewing it stopped halfway', 'Go on with the setup', 'Go on', 'install'],
      ['wall', 'One of its walls doesn\'t hold', 'Check everything again', 'Check', 'check'], ['behind', 'The site has become newer than its code runner', 'Bring it up to date', 'Bring it up to date', 'install'],
      ['old', 'The walls haven\'t been renewed for 104 days, so no program runs.', 'Renew', 'Renew', 'renew'], ['soon', 'Renew them within 56 days', 'Renew', 'Renew', 'renew'],
      ['back', 'was taken back', 'Try to renew again', 'Renew', 'renew'], ['failed', 'didn\'t work. The walls from before', 'Try to renew again', 'Renew', 'renew'], ['before', 'Rust is still missing here, and the site has code in it.', 'Add Rust', 'Add it', 'install small'], ['empty', 'none of the languages works', 'Check everything again', 'Check', 'check'],
      ['none', 'works all the same, with one lock less', 'Set up the code runner', 'Set it up', 'install small', { noRoot: true }],
    ]) {
      await t.set({ room, noRoot: false, ...set }); await t.button('Refresh').click(); await t.sees(`${room}: said plainly`, text); await t.fits(room); if (['half', 'old', 'wall', 'before'].includes(room)) { await box.scrollIntoViewIfNeeded(); await t.pic(room) }
      await box.getByRole('button', { name: button, exact: true }).click(); if (await t.dialog.getByLabel('Vault password').count()) await password(t); await t.dialog.getByRole('button', { name: ok, exact: true }).click(); await t.shut()
      await t.dock.getByRole('button', { name: 'Close' }).waitFor({ timeout: 30_000 }); t.ok(`${room}: the order that helps`, await last() === order, await last()); await t.close(); await box.getByText('Ready', { exact: true }).waitFor({ timeout: 8000 }).catch(() => t.ok(`${room}: and then it is ready`, false))
    }
    for (const [fail, head] of [['WALL', 'A wall doesn\'t hold, so no program runs'], ['MISSING', 'Something is missing on the server'], ['NO_ROOM', 'Nothing was changed, the disk is too full'], ['NOT_READY', 'Nothing was changed, its setup is already at work'], ['NOT_DONE', 'The setup didn\'t finish']]) {
      await t.set({ room: 'half', fail: `judge:${fail}` }); await t.button('Refresh').click(); await box.getByRole('button', { name: 'Go on with the setup' }).click(); await t.dialog.getByRole('button', { name: 'Go on' }).click(); await t.shut(); await t.head(`${fail}: how it ended`, head); await t.close()
    }
    await t.set({ room: 'small', fail: null, github: true }); await t.button('Refresh').click(); await t.sees('another job: said', 'Another job is at work. This can begin as soon as it is done.'); t.ok('another job: nothing can be pressed', await box.getByRole('button', { disabled: false }).count() === 0); await t.set({ github: false })
    await t.set({ room: 'unknown' }); await t.button('Refresh').click(); await t.sees('not known: said', 'couldn\'t be found out just now'); await t.set({ room: 'small' }); await box.getByRole('button', { name: 'Look again' }).click(); await box.getByText('Ready', { exact: true }).waitFor()
    for (const [room, text] of [['never', 'This version of the site has no room for programs yet.'], [null, 'This server can\'t do that yet.']]) { await t.set({ room }); await t.page.reload(); await t.sees('only one sentence', text); t.ok('and no dead button', await box.getByRole('button').count() === 0) }
    await t.set({ room: 'small', left: 3 * 1024 ** 3 }); await t.page.reload(); await t.sees('no room for more', /For more languages, .* more have to be free/); await box.getByRole('button', { name: 'Go to Storage' }).click(); await t.page.locator('.cr-lines').first().waitFor()
    for (const room of ['none', 'half']) { await t.set({ room, left: 1.9 * 1024 ** 3 }); await t.page.goto(`http://localhost:${PORT}/settings?tab=server`); await t.sees(`${room}: too little room`, 'lean something first.'); await box.scrollIntoViewIfNeeded(); await t.pic(`${room}-full`); await box.getByRole('button', { name: 'Go to Storage' }).click(); await t.page.locator('.cr-lines').first().waitFor(); t.ok(`${room}: leads to Storage`, true) }
  },
  async 'by keys'(t) {
    await t.sees('sizes', 'can go right now'); const on = () => t.page.evaluate(() => { const e = document.activeElement; return e.ariaLabel || e.closest('label')?.innerText || e.innerText || e.type || '' })
    const to = async (name, most = 90) => { for (let i = 0; i < most; i++) { if (name.test(await on())) return true; await t.page.keyboard.press('Tab') } return false }
    await t.page.getByRole('button', { name: 'Measure again' }).focus(); t.ok('a box by Tab', await to(/^All of it/)); await t.page.keyboard.press('Space'); t.ok('Space chooses', /^1 chosen/.test(await t.dock.innerText())); await t.page.keyboard.press('Space')
    t.ok('the button of a row by Tab', await to(/^Free 3\.7 GB: pip/)); const ring = await t.page.evaluate(() => { const s = getComputedStyle(document.activeElement); return s.outlineStyle !== 'none' || s.boxShadow !== 'none' }); t.ok('the focus can be seen', ring)
    const clear = await t.page.evaluate(() => { const a = document.activeElement.getBoundingClientRect(), d = document.querySelector('.cr-dock').getBoundingClientRect(); return a.bottom <= d.top || a.top >= d.bottom }); t.ok('and isn\'t under the lower edge', clear)
    await t.page.keyboard.press('Enter'); await t.dialog.waitFor(); await wait(300); await t.page.keyboard.type('test'); await t.page.keyboard.press('Tab'); await to(/^Cancel/, 6); await t.page.keyboard.press('Tab'); t.ok('Tab leads to the button', /^Free 3\.7/.test(await on()), await on()); await t.page.keyboard.press('Enter'); await t.head('and it runs', 'Cleaning pip cache'); await t.head('to its end', /^Done/); t.ok('Close by Tab', await to(/^Close/, 8)); await t.page.keyboard.press('Enter'); await t.sees('closed', 'can go right now')
    const still = await t.page.evaluate(() => document.getAnimations().filter((a) => a.effect?.target?.closest?.('.cr-dock')).length); t.ok('with less motion nothing moves there', still === 0, `${still}`)
  },
}
// The way most people go, at every other size.
const way = async (t) => {
  await t.sees('sizes', 'can go right now'); await t.fits('storage'); await t.button('Free 3.7 GB: pip cache').scrollIntoViewIfNeeded(); await t.pic('rows'); await t.button('Free 3.7 GB: pip cache').click(); await password(t); await t.fits('the question'); await wait(300); await t.pic('question'); await t.dialog.getByRole('button', { name: 'Free 3.7 GB' }).click()
  await t.head('it runs', 'Cleaning pip cache'); await wait(500); await t.pic('at-work'); await t.head('it ends', /^Done/); await t.fits('the end'); await t.button('See what lies there').click(); await t.sees('names', 'old-portfolio'); await t.fits('the names'); await t.button('To the trash: old-portfolio').scrollIntoViewIfNeeded(); await t.pic('home'); await t.close()
  await t.page.goto(`http://localhost:${PORT}/settings?tab=server`); await t.sees('server', 'changes not deployed yet'); await t.fits('server'); await t.pic('server'); for (const name of ['At work right now', 'Graphics PC']) { await t.page.getByRole('region', { name }).evaluate((e) => e.scrollIntoView({ block: 'start' })); await wait(300); await t.pic(name.toLowerCase().replace(/ /g, '-')) }
  await t.button('Restart sid-be', true).click(); await t.dialog.getByRole('radio', { name: /Force restart/ }).check(); await t.fits('both kinds'); await t.pic('restart-question'); await t.dialog.getByRole('radio', { name: /^Restart/ }).check(); await password(t); await t.page.keyboard.press('Enter'); await t.sees('it may finish', /more to finish/); await t.fits('waiting'); await t.pic('waiting'); await t.sees('away', 'It can\'t answer until it is back.'); await t.fits('away'); await t.pic('away'); await t.head('back', 'sid-be is running again'); await t.sees('and over', /^It took/)
}
const HOW = {
  'clean one': { set: { speed: 1 } }, 'clean several': { set: { speed: 0.3 } }, 'GitHub deploys': { tab: 'server' }, 'too many tabs': { set: { speed: 1 } },
  'home folder': { set: { speed: 8 } }, 'without root': { set: { noRoot: true } }, 'not measured': { set: { measured: false } }, 'measured by hand': { set: { measured: false } }, 'nothing to clean': { set: { empty: true } }, 'older server': { set: { old: true } }, 'not Linux': { set: { notLinux: true }, tab: 'server' },
  'no connection': { tab: 'server' }, 'vault closed': { tab: 'server' }, deploy: { tab: 'server', set: { away: 20_000 } }, 'deploy and reload': { tab: 'server', set: { away: 5000 } }, 'deploy that goes back': { tab: 'server', set: { fail: 'deploy' }, theme: 'light' }, 'away for too long': { tab: 'server', set: { away: 9000 } },
  'not on a full disk': { size: [320, 640] }, 'Ollama on a phone': { size: [320, 640], theme: 'light' }, 'what is hidden': { size: [390, 844], theme: 'light', set: { hidden: true } }, 'a cut off answer': { set: { cut: true } }, 'a slow server': { tab: 'server', set: { slowly: 18_000 } }, 'nearly full': { tab: 'server', set: { left: 1.8 * 1024 ** 3 } }, 'at work': { tab: 'server', set: { live: true, speed: 1 } }, 'normal restart': { tab: 'server', set: { live: true, speed: 1.5, hold: 5000, away: 14_000 } }, 'force in the middle': { tab: 'server', set: { live: true, speed: 2, hold: 90_000, away: 4000 }, theme: 'light' }, 'force restart': { tab: 'server', set: { live: true, speed: 2 } }, 'another one right after': { tab: 'server', set: { live: true, speed: 2, hold: 1000, away: 1500 } }, 'a deploy waits too': { tab: 'server', set: { live: true, speed: 3, hold: 90_000, away: 3000 } }, 'too late to force': { tab: 'server', set: { live: true, speed: 2, hold: 4000, away: 1500 } }, 'nothing at work': { tab: 'server', set: { live: true, calm: true } },
  'the PC': { tab: 'server', set: { live: true, pc: 'on', speed: 1.5 } }, 'the PC is off': { tab: 'server', set: { pc: 'off' } }, 'the PC starts': { tab: 'server', set: { pc: 'starter' } }, 'opened meanwhile': { tab: 'server', set: { live: true, pc: 'on' } }, 'every program of the PC': { tab: 'server', set: { live: true, pc: 'starter', speed: 6 } }, 'each process': { tab: 'server', set: { live: true, calm: true, speed: 4, away: 1200 } }, 'the same version again': { tab: 'server', set: { behind: 0, away: 1500 } },
  'code runner': { tab: 'server', size: [390, 844], set: { room: 'none', speed: 3 } }, 'code runner in trouble': { tab: 'server', set: { speed: 30 } },
  'restart one': { tab: 'server', set: { down: 'sid-be-editor', speed: 0.5 } }, 'one stays stopped': { tab: 'server', set: { stopped: 'sid-be-editor', live: true, calm: true, speed: 2, away: 1500 } }, 'not known': { tab: 'server', set: { behind: null, playing: 0 } }, 'by keys': { reducedMotion: 'reduce' },
}
for (const [w, h, theme] of [[320, 640, 'light'], [360, 740, 'dark'], [390, 844, 'dark'], [768, 1024, 'light'], [1366, 768, 'light'], [1920, 1080, 'dark']]) { PARTS[`at ${w}`] = way; HOW[`at ${w}`] = { size: [w, h], theme, set: { live: true, pc: 'on', hold: 3000, away: 6000 } } }

const todo = Object.keys(PARTS).filter((name) => !ONLY || new RegExp(ONLY).test(name)).sort((a, b) => (b === 'deploy') - (a === 'deploy')), started = Date.now()
async function lane(api) {
  const server = await standIn(api)
  for (let name; (name = todo.shift());) {
    let t
    try {
      t = await open(api, name, HOW[name])
      if (name === 'away for too long') { await t.page.clock.install(); await t.page.reload() }
      await PARTS[name](t)
      t.ok('no error in the page', !t.errors.length, t.errors.slice(0, 2).join(' | '))
    } catch (e) { wrong.push(`${name}: ${e.message}`); console.log(`FAIL  ${name}: ${e.message.split('\n').slice(0, 3).join(' ')}`); await t?.pic('stuck') } finally { await t?.context.close() }
    console.log(`${Math.round((Date.now() - started) / 1000)} s  ${name}`)
  }
  server.stop()
}
try { await Promise.all([1, 2, 3].map((n) => lane(PORT + n))) } finally { await browser.close(); if (host) host.kill() }
const left = [...there].filter((n) => !pressed.has(n)).sort(); if (!ONLY) { if (left.length) wrong.push('buttons'); else good += 1 }
console.log(`${there.size} buttons, ${left.length ? `never pressed: ${left.join(' | ')}` : 'every one was pressed'}`)
console.log(`${good} checks are fine, ${wrong.length} are not.`)
process.exit(wrong.length ? 1 : 0)
