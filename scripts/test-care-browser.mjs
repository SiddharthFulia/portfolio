// Clicks through Settings → Storage and Settings → Server in Chrome, with a server that only
// pretends (scripts/care/stand-in.mjs): cleaning, the home folder and its trash, deploying,
// restarting, and everything that can go wrong in between. Nothing real is touched.
//
//   VITE_BE_URL=http://localhost:3171 npm run build && node scripts/test-care-browser.mjs [dist]
//   ONLY='deploy|home' …   only the parts with such a word in their name
//   SHOTS=some/folder …   also pictures
//   PORT=3170         the page; the stand-ins take the three ports after it
//
// About a minute: three lanes side by side, each with a stand-in of its own. One deploy keeps
// the server off the net for the full 20 seconds.
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { standIn } from './care/stand-in.mjs'

const PORT = Number(process.env.PORT || 3170), BUILT = 'http://localhost:3171', SHOTS = process.env.SHOTS, ONLY = process.env.ONLY
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
const host = spawn(process.execPath, [fileURLToPath(new URL('./host.mjs', import.meta.url)), process.argv[2] || 'dist', String(PORT)], { stdio: 'ignore' })
const browser = await chromium.launch({ channel: 'chrome' })
const wrong = []
let good = 0

/** A page of its own with a fresh server: `set` is what the stand-in is told. */
const tell = async (api, body) => { for (let i = 0; ; i++) try { return await fetch(`http://localhost:${api}/__set`, { method: 'POST', body: JSON.stringify(body) }) } catch (e) { if (i > 60) throw e; await wait(500) } } // it may still be off the net
async function open(api, name, { set = {}, tab = 'storage', size = [1366, 768], theme = 'dark', token = 'stand-in', ...more } = {}) {
  await tell(api, { fresh: true, speed: 5, away: 2500, ...set })
  const [width, height] = size, phone = width < 800
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone, colorScheme: theme, permissions: ['clipboard-read', 'clipboard-write'], ...more })
  await context.addInitScript(([t, k]) => { if (!localStorage.getItem('put')) { localStorage.setItem('put', '1'); localStorage.setItem('sid-theme', t); if (k) localStorage.setItem('sid-vault-token', k) } }, [theme, token])
  await context.route((u) => u.hostname !== 'localhost', (r) => r.abort())
  if (api !== 3171) await context.route(`${BUILT}/**`, (r) => r.continue({ url: r.request().url().replace(BUILT, `http://localhost:${api}`) }))
  const page = await context.newPage(), errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|CORS policy/.test(m.text())) errors.push(m.text().slice(0, 240)) })
  const t = {
    page, context, errors,
    set: (body) => tell(api, body),
    asked: async () => (await (await fetch(`http://localhost:${api}/__asked`)).json()).data,
    ok: (what, yes, extra = '') => { if (yes) good += 1; else { wrong.push(`${name}: ${what} ${extra}`); console.log(`FAIL  ${name}: ${what}  ${extra}`) } },
    pic: (as) => SHOTS && page.screenshot({ path: `${SHOTS}/${name.replace(/\W+/g, '-')}-${as}-${width}-${theme}.png` }),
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
      await wait(350) // a question grows while it opens
      const small = await page.evaluate(() => [...document.querySelectorAll('.cr-lines button, .cr-dock button, .cr-home button, .cr-full button, .sv-box button, .sv-box summary, .sv-do button, .ant-modal .cr-ask button, .cr-lines .ant-checkbox-wrapper')].filter((e) => e.offsetParent).map((e) => [e.getBoundingClientRect(), e.innerText || e.ariaLabel]).filter(([r]) => r.height < 43.5 || r.width < 43.5).map(([r, n]) => `${n} ${Math.round(r.width)}x${Math.round(r.height)}`))
      t.ok(`${where}: every button has 44 px`, !small.length, small.slice(0, 4).join(', '))
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); t.ok(`${where}: nothing is wider than the page`, over <= 0, `${over} px`)
    },
  }
  await page.goto(`http://localhost:${PORT}/settings?tab=${tab}`)
  return t
}
const password = (t, text = 'test') => t.dialog.getByLabel('Vault password').fill(text)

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
    await t.head('it runs', 'Cleaning 3 things'); await t.sees('with its steps', /Ollama and its models It is being cleaned/); await t.page.reload()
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
    await t.button('Empty the trash').click(); t.ok('only what is in the trash', await t.dialog.locator('.cr-ask-list > li').count() === 1); await t.dialog.getByLabel(/Type empty/).fill('empty'); await t.pic('empty'); await t.dialog.getByRole('button', { name: 'Free 96 MB' }).click()
    await t.head('emptied', 'Done, 96 MB got free'); await t.sees('and it says so', 'The trash is empty.')
  },
  async 'without root'(t) {
    await t.sees('the reason', 'This needs administrator rights'); const line = 'sudo journalctl --rotate && sudo journalctl --vacuum-size=200M'
    await t.button(`Copy: ${line}`).click(); t.ok('the line is copied', await t.page.evaluate(() => navigator.clipboard.readText()) === line); t.ok('no button for what can\'t be done', await t.button(/Free .*Journal/).count() === 0); await t.button(`Copy: ${line}`).scrollIntoViewIfNeeded(); await t.pic('commands')
    await t.button('Choose all').click(); t.ok('only what can go is chosen', /^4 chosen/.test(await t.dock.innerText()), await t.dock.innerText()); await t.same('just what can be seen'); await t.button(/^2 small ones, together 53/).click(); await t.same('with the small rows open, too')
  },
  async 'not measured'(t) { await t.page.locator('.cr-lines').waitFor(); await t.sees('a list without sizes', 'How much it frees is only known afterwards.'); t.ok('nine things', await t.page.locator('.cr-lines > li').count() === 9); await t.pic('list'); await t.button('Clean: pip cache').click(); await password(t); await t.page.keyboard.press('Enter'); await t.head('it can be cleaned all the same', /^Done/); await t.sees('and then the disk is measured', /^Measured/) },
  async 'nothing to clean'(t) { await t.sees('said plainly', 'Nothing to clean. What can go is gone already.'); t.ok('no buttons', await t.page.locator('.cr-lines').count() === 0) },
  async 'older server'(t) {
    await t.sees('the page as before', 'Measured 26 minutes ago'); await wait(500); t.ok('nothing new in the rows', await t.page.locator('.cr-lines, .cr-dock, .cr-home').count() === 0)
    await t.page.getByRole('tab', { name: 'Server' }).click(); await t.sees('and the new tab says why it is empty', 'This server can\'t do that yet')
  },
  async 'not Linux'(t) { await t.sees('the sentence of the server', 'This server runs on Windows.'); await t.page.getByRole('tab', { name: 'Storage' }).click(); await t.sees('storage as before', 'can only be measured on the Linux server'); t.ok('no lower edge', await t.dock.count() === 0) },
  async 'no connection'(t) {
    await t.sees('tab', '3'); await t.set({ offNet: true, away: 5000 }); await t.page.reload(); await t.sees('the gate waits and says so', 'This page goes on by itself as soon as it does.'); await t.pic('gate')
    await t.sees('and opens without the password', 'changes not deployed yet')
  },
  async 'vault closed'(t) {
    await t.sees('tab', 'changes not deployed yet'); await t.page.evaluate(() => localStorage.setItem('sid-vault-token', 'old')); await t.button('Restart sid-be-editor').click(); await password(t, 'no'); await t.page.keyboard.press('Enter'); await t.sees('a wrong password', 'That isn\'t the vault password.')
    await password(t); await t.page.keyboard.press('Enter'); await t.head('one password opens both', 'Restarting sid-be-editor'); await t.head('to its end', 'sid-be-editor is running again')
    await t.page.evaluate(() => localStorage.setItem('sid-vault-token', 'old')); await t.button('Refresh').click(); await t.sees('closed in the background: said, without a window', 'The vault is closed'); t.ok('no window by itself', await t.dialog.count() === 0); await t.pic('closed')
    await t.button('Open the vault').click(); await t.page.getByPlaceholder('Vault password').fill('test'); await t.page.keyboard.press('Enter'); await t.page.getByText('The vault is closed').waitFor({ state: 'hidden', timeout: 5000 }).catch(() => t.ok('and open again', false))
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
    await t.page.clock.fastForward(123_000); await t.sees('after two minutes it says so', /The server hasn't answered for 2 min/); await t.fits('the help'); await t.pic('late'); await t.button('Copy: pm2 status').click(); t.ok('with a line to copy', await t.page.evaluate(() => navigator.clipboard.readText()) === 'pm2 status')
    await t.button('Try now').click(); await t.head('and still goes on when it is back', 'Everything is running again', 25_000)
  },
  async 'restart one'(t) {
    await t.sees('one that fell over is called that', 'Crashed'); await t.button('Restart sid-be-consumer').click(); t.ok('the games are not mentioned', !/playing/.test(await t.dialog.innerText())); await password(t); await t.page.keyboard.press('Enter'); await t.head('it runs', 'Restarting sid-be-consumer')
    await t.page.getByRole('tab', { name: 'Storage' }).click(); await t.head('the other tab shows the same job', /sid-be-consumer/); await t.head('to its end', 'sid-be-consumer is running again')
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
  async 'not on a full disk'(t) {
    await t.sees('sizes', 'can go right now'); const why = /^The disk is full, and PM2 may stop/, row = t.page.locator('.cr-lines li').filter({ hasText: 'PM2 may stop' }); await t.button('Choose all').click(); const all = Number(/^(\d+) chosen/.exec(await t.dock.innerText())[1]); await t.button('Choose none').click()
    for (const name of ['npm cache', 'Logs of the site']) await t.page.getByRole('checkbox', { name }).check(); await t.sees('two are chosen', '2 chosen'); await t.set({ tight: true, left: 300 * 1024 ** 2 }); await t.button('Refresh').click().catch(() => {}); await t.sees('the reason stands in its row', why, 20_000); await t.sees('and it is no longer chosen', /^1 chosen/); t.ok('the button names only what goes', await t.dock.getByRole('button', { name: 'Free 471 MB', exact: true }).isVisible())
    t.ok('no box and no button in that row', await row.locator('input, button').count() === 0); await row.scrollIntoViewIfNeeded(); await t.fits('the reason'); await t.pic('reason'); await t.button('Choose none').click(); await t.button('Choose all').click(); await t.sees('all is one less', new RegExp(`^${all - 1} chosen`)); await t.same('and just what can be seen'); await t.button('Choose none').click()
    await t.set({ tight: false }); await t.page.getByRole('checkbox', { name: 'Logs of the site' }).waitFor({ timeout: 20_000 }).catch(() => t.ok('later it can go', false)); for (const name of ['npm cache', 'Logs of the site']) await t.page.getByRole('checkbox', { name }).check()
    await t.dock.getByRole('button', { name: /^Free \d+ MB$/ }).click(); await password(t); await t.set({ tight: true }); await t.page.keyboard.press('Enter'); await t.head('changed while the question was open: said at the end', 'Not all of it worked, 471 MB got free'); await t.sees('the other one went', /npm cache\s*Done: 471 MB/); const bad = t.dock.locator('li[data-how=bad]'); t.ok('the reason stands with the thing', /Logs of the site[\s\S]*The disk is full, and PM2 may stop/.test(await bad.first().innerText()), await bad.first().innerText()); await t.pic('left-out'); await t.fits('the end')
  },
  async 'nearly full'(t) {
    await t.sees('said in one line', 'Only 1.8 GB are free. Clean something before it is full: on a full disk a restart may not come back.'); await t.fits('that'); await t.pic('line'); t.ok('and nothing is locked for it', await t.button('Restart all').isEnabled()); await t.button('Go to Storage').click(); await t.sees('it leads to where it can be cleaned', 'can go right now'); await t.sees('and stands there, too', /^Only 1\.8 GB are free/)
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
  await t.head('it runs', 'Cleaning pip cache'); await wait(500); await t.pic('at-work'); await t.head('it ends', /^Done/); await t.fits('the end'); await t.button('See what lies there').click(); await t.sees('names', 'old-portfolio'); await t.fits('the names'); await t.button('To the trash: old-portfolio').scrollIntoViewIfNeeded(); await t.pic('home')
  await t.page.goto(`http://localhost:${PORT}/settings?tab=server`); await t.sees('server', 'changes not deployed yet'); await t.fits('server'); await t.pic('server'); await t.button('Restart sid-be', true).click(); await password(t); await t.page.keyboard.press('Enter'); await t.sees('away', 'It can\'t answer until it is back.'); await t.fits('away'); await t.pic('away'); await t.head('back', 'sid-be is running again')
}
const HOW = {
  'clean one': { set: { speed: 1 } }, 'clean several': { set: { speed: 0.6 } }, 'GitHub deploys': { tab: 'server' }, 'too many tabs': { set: { speed: 1 } },
  'home folder': { set: { speed: 8 } }, 'without root': { set: { noRoot: true } }, 'not measured': { set: { measured: false } }, 'nothing to clean': { set: { empty: true } }, 'older server': { set: { old: true } }, 'not Linux': { set: { notLinux: true }, tab: 'server' },
  'no connection': { tab: 'server' }, 'vault closed': { tab: 'server' }, deploy: { tab: 'server', set: { away: 20_000 } }, 'deploy and reload': { tab: 'server', set: { away: 5000 } }, 'deploy that goes back': { tab: 'server', set: { fail: 'deploy' }, theme: 'light' }, 'away for too long': { tab: 'server', set: { away: 9000 } },
  'not on a full disk': { size: [320, 640] }, 'a cut off answer': { set: { cut: true } }, 'a slow server': { tab: 'server', set: { slowly: 18_000 } }, 'nearly full': { tab: 'server', set: { left: 1.8 * 1024 ** 3 } },
  'restart one': { tab: 'server', set: { down: 'sid-be-editor' } }, 'not known': { tab: 'server', set: { behind: null, playing: 0 } }, 'by keys': { reducedMotion: 'reduce' },
}
for (const [w, h, theme] of [[320, 640, 'light'], [390, 844, 'dark'], [768, 1024, 'light'], [1366, 768, 'light'], [1920, 1080, 'dark']]) { PARTS[`at ${w}`] = way; HOW[`at ${w}`] = { size: [w, h], theme } }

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
try { await Promise.all([1, 2, 3].map((n) => lane(PORT + n))) } finally { await browser.close(); host.kill() }
console.log(`${good} checks are fine, ${wrong.length} are not.`)
process.exit(wrong.length ? 1 : 0)
