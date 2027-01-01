// The page of a problem as a place to work: both halves, the bars between them, the whole
// window, the solution beside its picture, the results, and the two sides on a phone.
//
//   BASE_URL=http://localhost:4173 node scripts/test-algorithm-desk.mjs [desk] [solution] [results] [server] [phone] [light] [typing] [keys]
//   SHOTS=<folder>   saves a picture of each stage
//
// Needs the site served, never the live one. Nothing leaves this machine but the fonts.
import { mkdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { withoutMarks } from '../src/algorithms/code/languages.js'
import { countTests, testsOf } from '../src/algorithms/code/tests.js'
import { allProblems } from './algorithms/files.mjs'

const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url)('playwright')
const BASE = process.env.BASE_URL ?? 'http://localhost:4173', { SHOTS } = process.env
const only = process.argv.slice(2), due = (name) => !only.length || only.includes(name)
if (SHOTS) mkdirSync(SHOTS, { recursive: true })
let bad = 0
const say = (ok, text) => { if (!ok) bad++; console.log(`${ok ? '  ok ' : 'FAIL '} ${text}`) }

const p = (await allProblems()).find((x) => x.slug === 'pair-with-given-sum'), total = countTests(p)
const good = withoutMarks(p.approaches.at(-1).code.js).text, at = `/algorithms/${p.slug}?lang=js`
const WRONG = 'function findPair(nums, target) {\n  return [0, 1]\n}'
const SLOW = (ms) => `function findPair(nums, target) {\n  const end = Date.now() + ${ms}\n  while (Date.now() < end) {}\n  return [0, 1]\n}`

const PORT = +process.env.PORT || 3272

const browser = await chromium.launch({ channel: 'chrome' })
async function open({ w = 1366, h = 768, theme = 'dark', still = true, touch = false, path = at, played = false, before } = {}) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: still ? 'reduce' : 'no-preference', hasTouch: touch, isMobile: touch, permissions: ['clipboard-read', 'clipboard-write'] })
  await context.route('**/*', (r) => { const url = r.request().url(); return url.startsWith(BASE) || /^https:\/\/fonts\.(googleapis|gstatic)\.com/.test(url) || /^(data|blob):/.test(url) ? r.continue() : r.abort() })
  if (played) await context.route('**/api/judge/**', (r) => r.continue({ url: r.request().url().replace(/^https?:\/\/[^/]+/, `http://localhost:${PORT}`) }))
  await context.addInitScript((t) => { try { localStorage.setItem('sid-theme', t) } catch { /* the frame of the runner has none */ } }, theme)
  await before?.(context)
  const page = await context.newPage()
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error' && !/net::|ERR_|CORS policy|status of 503/.test(m.text())) page.errors.push(m.text().slice(0, 300)) })
  page.go = async (to) => { await page.goto(BASE + to, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('.alg-page .alg-stage', { timeout: 60000, state: 'attached' }); await page.waitForTimeout(250) }
  page.press = (name) => page.getByRole('button', { name, exact: true }).first().click()
  page.view = () => page.locator('.alg-page').getAttribute('data-view')
  page.box = (s) => page.locator(s).first().evaluate((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) } })
  page.code = page.locator('.alg-editor textarea'); page.status = page.locator('.alg-status')
  page.ends = async (look, ms = 30000) => { try { await page.waitForFunction(([t]) => { const el = document.querySelector('.alg-status[data-kind]'); return el && new RegExp(t).test(el.textContent) }, [look], { timeout: ms }); return true } catch { return false } }
  page.shot = async (name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` }) }
  page.end = async (name) => { for (const e of new Set(page.errors)) say(false, `an error on the page (${name}): ${e}`); await context.close() }
  await page.go(path)
  return page
}
const near = (a, b, by = 2) => Math.abs(a - b) <= by

/* ── Two halves ── */
if (due('desk')) {
  const page = await open()
  const halves = async () => [await page.box('.alg-asks'), await page.box('.alg-try')]
  let [left, right] = await halves()
  say(await page.view() === 'desk' && left.r < right.x && near(left.y, right.y) && near(left.b, right.b) && left.b <= 768, `1366 px: side by side from the start, ${left.w} and ${right.w} px, both on the screen`)
  const go = await page.box('.alg-go'), run = await page.box('.alg-go .ant-btn')
  say(go.b <= 768 && run.h >= 44 && (await page.box('.alg-editor')).h >= 150, 'Run and Submit are in sight below the editor')
  await page.mouse.move(left.x + 100, left.y + 300); await page.mouse.wheel(0, 400); await page.waitForTimeout(150)
  say(await page.locator('.alg-body').evaluate((el) => el.scrollTop) > 200 && await page.evaluate(() => scrollY) === 0, 'the left half scrolls on its own')

  const bar = page.getByRole('separator', { name: 'Question and code' }), from = await bar.boundingBox()
  await page.mouse.move(from.x + 8, from.y + 200); await page.mouse.down(); await page.mouse.move(from.x + 90, from.y + 210, { steps: 4 }); await page.mouse.move(from.x + 158, from.y + 180, { steps: 4 }); await page.mouse.up()
  const [wider] = await halves()
  say(near(wider.w, left.w + 150, 3), `the bar follows the pointer: ${left.w} → ${wider.w} px`)
  await page.reload(); await page.code.waitFor()
  say(near((await halves())[0].w, wider.w), 'and stands there again on the next visit')
  await bar.focus()
  const share = async () => +(await bar.getAttribute('aria-valuenow'))
  const before = await share(); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Shift+ArrowLeft')
  say(await share() === before - 12, `arrow keys move it: ${before} → ${await share()} %`)
  await page.keyboard.press('Home'); const least = await halves(); await page.keyboard.press('End'); const most = await halves()
  say(least[0].w > 330 && most[1].w > 400, `it stops where a half gets too narrow: ${least[0].w} px on the left, ${most[1].w} px on the right`)
  await page.keyboard.press('Enter')
  say(near((await halves())[0].w, left.w), 'Enter sets it back')
  await bar.dblclick({ position: { x: 8, y: 60 } })
  const low = page.getByRole('separator', { name: 'Code and tests' }), high = (await page.box('.alg-editor')).h
  await low.focus(); await page.keyboard.press('Shift+ArrowUp')
  say((await page.box('.alg-editor')).h < high - 30, 'the bar between code and tests moves as well')
  await page.keyboard.press('Enter')
  const grip = await low.boundingBox(); await page.mouse.move(grip.x + 200, grip.y + 7); await page.mouse.down(); await page.mouse.move(grip.x + 210, grip.y - 33, { steps: 4 }); await page.mouse.up()
  say(near((await page.box('.alg-editor')).h, high - 40, 3), `and follows the pointer: ${high} → ${(await page.box('.alg-editor')).h} px`)
  await low.dblclick()

  // The whole window. What is typed and what runs goes on.
  await page.code.fill(SLOW(700)); await page.press('Run'); await page.waitForTimeout(250)
  await page.press('Full screen')
  const whole = await page.box('.alg-page'), covered = await page.evaluate(() => document.elementFromPoint(innerWidth / 2, 20)?.closest('.alg-page') !== null)
  say(whole.y === 0 && whole.b === 768 && covered && (await page.box('.alg-editor')).w > 300, 'one button brings the desk over everything')
  await page.shot('desk-full')
  say(await page.ends('Wrong answer') && await page.code.inputValue() === SLOW(700), `a run that was under way comes to its end there: ${await page.status.textContent()}`)
  const is = () => page.locator('.alg-page').getAttribute('data-full')
  await page.keyboard.press('Escape'); const back = await is()
  await page.evaluate(() => document.activeElement.blur()); await page.keyboard.press('f'); const on = await is()
  await page.code.click(); await page.keyboard.press('Escape'); const still = await is(); await page.keyboard.press('Escape'); const off = await is()
  await page.code.click(); await page.keyboard.press('Alt+Enter'); const again = await is()
  say(back === null && on === 'true' && still === 'true' && off === null && again === 'true' && await page.code.inputValue() === SLOW(700), 'F and Alt+Enter open it, Escape closes it; in the editor the first Escape only frees the Tab key')
  await page.keyboard.type('f'); say(await is() === 'true' && (await page.code.inputValue()).includes('f'), 'an f that is typed stays an f')
  await page.keyboard.press('Alt+Enter')

  // The page to read, and back
  await page.code.fill(SLOW(600)); await page.press('Run'); await page.waitForTimeout(150); await page.press('Reading view')
  say(await page.view() === 'read' && await page.code.isHidden() && await page.locator('#solutions').isVisible(), 'the reading view has everything on one page')
  await page.waitForTimeout(2300); await page.press('Work side by side')
  say(await page.ends('Wrong answer', 4000) && await page.code.inputValue() === SLOW(600) && await page.evaluate(() => scrollY) === 0, 'the run ended meanwhile, and the code is still there')
  await page.press('Reading view'); await page.reload(); await page.waitForSelector('#solutions')
  say(await page.view() === 'read', 'the next page opens in the same view')
  await page.press('Open the editor')
  say(await page.view() === 'desk' && await page.evaluate(() => document.activeElement.tagName) === 'TEXTAREA', '“Open the editor” leads there with the cursor in it')

  // Hints and the other parts
  await page.getByRole('tab', { name: 'Hints' }).click(); await page.getByRole('button', { name: /^Hint 1/ }).click()
  say(await page.locator('.alg-hints li[data-open]').count() === 1 && /1 of \d/.test(await page.getByRole('tab', { name: /^Hints/ }).textContent()), 'hints open one by one, the tab says how many')
  await page.getByRole('tab', { name: 'Why it works' }).click()
  say(await page.getByRole('heading', { name: 'Common mistakes' }).isVisible() && await page.getByRole('heading', { name: 'Why it is right' }).first().isVisible(), 'why it works, mistakes and questions have a place of their own')
  for (const [w, want] of [[1024, 'desk'], [1000, 'desk'], [999, 'read'], [1920, 'desk']]) { await page.setViewportSize({ width: w, height: 768 }); await page.waitForTimeout(150); say(await page.view() === want && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${w} px: ${want}`)
    if (want === 'desk') { const short = await page.locator('.alg-parts button > span').evaluateAll((l) => l.filter((x) => x.scrollWidth > x.clientWidth).map((x) => x.textContent)); say(!short.length, `${w} px: no name of a tab is cut ${short.join(', ')}`) } }
  // The question again: while the buttons of its picture stick, they stand on the lower edge, and nothing of the drawing shows below them
  for (const [w, h] of [[1366, 768], [1920, 1080]]) {
    await page.setViewportSize({ width: w, height: h }); await page.getByRole('tab', { name: 'Question', exact: true }).click(); await page.waitForTimeout(200)
    const [stuck, gap] = await page.evaluate(async () => {
      const body = document.querySelector('.alg-body'), stage = body.querySelector('.alg-question .alg-stage'), bar = stage.querySelector('.alg-controls'), low = (e) => e.getBoundingClientRect().bottom, frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      body.scrollTop = body.scrollHeight; await frame(); const legend = low(stage) - low(bar); let n = 0, most = 0
      for (let y = 0; y < body.scrollHeight - body.clientHeight; y += 20) { body.scrollTop = y; await frame(); if (stage.getBoundingClientRect().top < low(body) - 140 && low(stage) - legend > low(body) + 1) { n++; most = Math.max(most, Math.abs(low(body) - low(bar))) } }
      body.scrollTop = 0; return [n, Math.round(most)]
    })
    say(stuck > 3 && gap <= 1, `${w} by ${h}: the buttons of the picture stick to the lower edge in ${stuck} positions, ${gap} px of the drawing show below them`)
  }
  await page.end('desk')
}

/* ── The solution ── */
if (due('solution')) {
  const page = await open(), stage = '.alg-stage[data-fill]', count = () => page.locator(`${stage} .alg-count`).textContent()
  await page.code.fill('// mine'); await page.getByRole('tab', { name: 'Solutions' }).click(); await page.waitForSelector(`${stage} .alg-controls`)
  const place = async () => JSON.stringify([await page.box(`${stage} .alg-controls`), await page.box('.alg-given .alg-code'), await page.box('.alg-choose'), await page.box('.alg-given .alg-go')])
  const places = new Set([await place()])
  for (const way of p.approaches) { await page.getByRole('tab', { name: way.name }).first().click(); await page.waitForTimeout(80); places.add(await place()); say(page.url().includes(`way=${way.id}`), `${way.name}: an address of its own`) }
  for (const name of ['Java', 'C++', 'Python', 'JavaScript']) { await page.getByRole('combobox', { name: 'Language of the code' }).click(); await page.locator('.ant-select-dropdown:visible .ant-select-item-option', { hasText: new RegExp(`^${name.replace(/\+/g, '\\+')}$`) }).click(); await page.waitForTimeout(80); places.add(await place()) }
  say(places.size === 1, `approach and language change without anything moving${places.size > 1 ? `: ${[...places].join(' ')}` : ''}`)
  const lit = () => page.locator('.alg-given [data-lit]').evaluateAll((l) => l.map((x) => x.dataset.n).join())
  const first = await lit(), lines = new Set([first])
  await page.getByRole('button', { name: 'Step forward' }).last().click(); await page.getByRole('button', { name: 'Step forward' }).last().click(); lines.add(await lit())
  await page.evaluate(() => document.activeElement.blur()); await page.keyboard.press('ArrowRight'); lines.add(await lit())
  say(first && lines.size > 1 && (await count()).startsWith('4 /'), `buttons and arrow keys step, the lit lines go along: ${[...lines].join(' → ')}`)
  const code = await page.box('.alg-given .alg-code'), picture = await page.box(`${stage} .alg-ground`)
  say(code.b <= 768 && picture.b <= 768 && picture.h > 150 && code.h > 250, 'picture and code are on the screen together')
  await page.getByRole('slider', { name: 'Step' }).last().focus(); await page.keyboard.press('End')
  say(/^Answer/.test(await page.locator('.alg-end').innerText()) && await page.locator('.alg-end').isVisible(), `at the end stands the answer: ${(await page.locator('.alg-end').innerText()).replace(/\s+/g, ' ')}`)
  await page.press('Read all steps as text')
  say(await page.locator(`${stage} .alg-steps button`).count() > 3, 'all steps can be read as text in the place of the picture'); await page.press('Hide the text')
  await page.getByRole('button', { name: /^Input of the drawing/ }).click()
  const sheet = page.getByRole('group', { name: 'Input of the drawing' })
  await sheet.getByLabel('Numbers').fill('3, 9, 4'); await sheet.getByLabel('Target').fill('7'); await sheet.getByRole('button', { name: 'Show this' }).click()
  await page.getByRole('slider', { name: 'Step' }).last().focus(); await page.keyboard.press('End')
  say(/\[0, 2\]/.test(await page.locator('.alg-end').innerText()) && await sheet.count() === 0, 'the picture takes an input of one’s own, and the window for it closes')
  await page.getByRole('button', { name: /^Input of the drawing/ }).click(); await sheet.getByRole('button', { name: 'Random' }).click(); await page.keyboard.press('Escape')
  say(await sheet.count() === 0 && /^Input of the drawing/.test(await page.evaluate(() => document.activeElement.textContent)), 'Escape closes that window, and the focus goes back to its button')
  await page.shot('solution')
  await page.press('Beside my code')
  say(await page.locator('.alg-asks .alg-code').isVisible() && await page.code.isVisible() && await page.code.inputValue() === '// mine', 'the solution stands next to one’s own code')
  await page.shot('solution-beside')
  await page.press('Picture'); say(await page.locator(`${stage} svg.alg-svg`).first().isVisible() && await page.code.isVisible(), 'or its picture does')
  await page.press('Solution'); await page.press('Open in the editor')
  say(await page.code.isVisible() && await page.code.inputValue() === withoutMarks(p.approaches.at(-1).code.js).text, 'a solution goes into the editor'); await page.press('Bring mine back')
  say(await page.code.inputValue() === '// mine', 'and one’s own code comes back')
  await page.getByRole('tab', { name: 'Question' }).click(); say(!/way=/.test(page.url()), 'back at the question the address names no approach')
  const way = p.approaches[1] ?? p.approaches[0]
  await page.go(`/algorithms/${p.slug}?way=${way.id}&lang=java&code=alert(1)`)
  say(await page.getByRole('tab', { name: way.name }).first().getAttribute('aria-selected') === 'true' && /class Solution/.test(await page.locator('.alg-given').innerText()) && !(await page.code.inputValue()).includes('alert'), 'an old address opens its approach and language, and carries no code')
  await page.end('solution')
}

/* ── Results ── */
if (due('results')) {
  const page = await open({ theme: 'light' }), hidden = testsOf(p, 'submit').filter((t) => t.group === 'hidden')
  await page.locator('[data-group=hidden] .alg-test').nth(1).click()
  say(/hidden test/.test(await page.locator('.alg-detail').innerText()) && !/Input/.test(await page.locator('.alg-detail dl').count() ? 'Input' : ''), 'a hidden test shows its name only')
  const editor = await page.box('.alg-editor')
  await page.code.fill(WRONG); await page.press('Submit'); await page.ends('Wrong answer')
  say(JSON.stringify(await page.box('.alg-editor')) === JSON.stringify(editor), 'a result moves nothing')
  say(/Wrong answer.*of \d+ tests passed.*First to fail/.test(await page.status.textContent()), `the verdict: ${await page.status.textContent()}`)
  say(await page.locator('.alg-meter').count() > 0 && /of \d+ s$/.test((await page.locator('.alg-meter dd').first().innerText()).trim()), `time against its limit: ${(await page.locator('.alg-meter').first().innerText()).replace(/\s+/g, ' ')}`)
  const detail = page.locator('.alg-detail')
  say(await page.locator('.alg-test[aria-pressed=true]').getAttribute('data-status') === 'wrong' && await page.locator('.alg-pair > div').count() === 2 && /One right answer/.test(await detail.innerText()), 'the first failed test is open; where several answers are right it says so')
  const [want, got] = [await page.box('.alg-pair > div:nth-child(1)'), await page.box('.alg-pair > div:nth-child(2)')]
  say(near(want.y, got.y) && want.r < got.x && got.b <= (await page.box('.alg-one')).b, `wanted and got stand side by side and are in sight without scrolling (${got.b} of ${(await page.box('.alg-one')).b})`)
  const failed = page.locator('[data-group=hidden] .alg-test[data-status=wrong]').first()
  await failed.click(); say(await page.locator('.alg-locked').count() === 1 && await detail.locator('dl').count() === 0, 'a hidden test that failed still keeps its input to itself')
  await page.shot('results-locked')
  await detail.getByRole('button', { name: 'Open a solution' }).click(); await page.waitForSelector('.alg-given')
  await page.press('My code'); await failed.click()
  const name = (await failed.locator('span').innerText()).trim(), test = hidden.find((t) => t.name === name)
  say(/Input/.test(await detail.innerText()) && (!test.breaks || (await detail.innerText()).includes(test.breaks)), `once a solution was opened it shows itself: “${name}”${test.breaks ? `, ${test.breaks}` : ''}`)
  await page.code.fill(good); await detail.getByRole('button', { name: 'Run only this' }).click()
  say(await page.ends('Passed') && await page.locator(`.alg-test[data-status]`).count() > 1, `one test alone: ${await page.status.textContent()}`)
  await page.press('Submit')
  say(await page.ends(`Accepted.*All ${total} tests`) && await page.getByText('Solved', { exact: true }).isVisible() && await page.getByRole('link', { name: /^Next problem/ }).isVisible(), `all tests: ${await page.status.textContent()}`)
  await page.shot('results')
  await page.code.fill('function findPair() {\n  return [1, )\n}'); await page.press('Run')
  say(await page.ends('Compile error') && await page.locator('.alg-editor [data-err]').count() === 1, `code that cannot be read: ${await page.status.textContent()}`)
  await page.code.fill('function findPair() { while (true) {} }'); await page.press('Run'); await page.waitForTimeout(300)
  const live = await page.locator('.alg-cells > i').count(); await page.press('Stop')
  say(live === 3 && await page.ends('Stopped', 1500) && await page.getByRole('button', { name: 'Run', exact: true }).isVisible(), 'while it runs every test has its mark, and Stop ends it')
  // Own tests
  await page.press('Add a test of your own'); const own = page.locator('.alg-own')
  await own.getByLabel('Numbers').fill('1, x7'); await own.getByRole('button', { name: 'Add', exact: true }).click(); say(await own.getByRole('alert').count() === 1, `a wrong input: ${await own.getByRole('alert').innerText()}`)
  await own.getByLabel('Numbers').fill('5, 6, 7'); await own.getByLabel('Target').fill('13'); await own.getByRole('button', { name: 'Add', exact: true }).click()
  await page.code.fill(good); await page.press('Run')
  say(await page.ends('Right so far.*All 4') && await page.locator('[data-group=own] .alg-test').count() === 1, `with a test of one’s own: ${await page.status.textContent()}`)
  await page.locator('[data-group=own] .alg-test').click(); await page.getByRole('button', { name: /^Remove/ }).click(); say(await page.locator('[data-group=own]').count() === 0, 'it can be taken away')
  // An answer that is far too long to read: only the part around the first difference
  await page.getByRole('tab', { name: 'My runs' }).click(); await page.waitForSelector('.am-runs')
  say(await page.locator('.am-runs li').count() >= 3, `my runs: ${await page.locator('.am-runs li').count()} of this visit`)
  // The same run beside the editor and in the history: one name, one colour, one way to write its time
  const colour = (of) => of.evaluate((el) => getComputedStyle(el).color), colours = {}
  for (const [code, name] of [[good, 'Accepted'], [WRONG, 'Wrong answer'], ['function findPair() { for (;;); }', 'Time limit exceeded']]) {
    await page.code.fill(code); await page.press('Submit'); await page.ends(`^${name}`)
    const row = page.locator('.am-runs li').first(); await row.filter({ hasText: name }).waitFor()
    const meter = (await page.locator('.alg-meter dd').first().innerText()).split(' of ')[0], listed = await row.locator('[data-of=ms]').allInnerTexts()
    colours[name] = [await page.status.getAttribute('data-kind'), await colour(row.locator('.am-sign'))]
    await row.locator('.am-run-head').click(); const facts = await row.locator('.am-open p').first().innerText(); await page.shot(`runs-${name.split(' ')[0].toLowerCase()}`); await row.locator('.am-run-head').click()
    say(name.startsWith('Time') ? /^over 2 s/.test(meter) && !listed.length && !/timed/.test(facts) : listed[0] === meter && /timed in the browser, not on our server$/.test(facts), `${name}: “${meter}” beside the editor, “${listed.join()}” in the history, ${facts}`)
  }
  say(colours['Wrong answer'].join() === colours['Time limit exceeded'].join() && colours.Accepted.join() !== colours['Wrong answer'].join(), `one colour for everything that failed: ${JSON.stringify(colours)}`)
  await page.end('results')

  const primes = await open({ path: '/algorithms/all-primes-up-to-n?lang=js' })
  await primes.code.fill('function primesUpTo(n) {\n  const a = []\n  for (let i = 2; i <= n; i++) if (i % 2 || i === 2 || i === 500) a.push(i)\n  return a\n}'); await primes.press('Submit')
  say(await primes.ends('tests passed'), `a long answer: ${await primes.status.textContent()}`)
  await primes.locator('[data-group=sample] .alg-test[data-status=wrong]').first().click()
  say((await primes.locator('.alg-pair mark').allTextContents()).join().length > 0, `wanted and got, the difference marked: ${(await primes.locator('.alg-pair dd').allInnerTexts()).join('   ')} marks ${(await primes.locator('.alg-pair mark').allTextContents()).join(' ')}`)
  await primes.shot('marks'); await primes.end('long answer')
}

/* ── Our own judge, played ── a line, tests one by one, a connection that breaks, refusals ── */
if (due('server')) {
  const MIB = 1048576, sleep = (ms) => new Promise((go) => { setTimeout(go, ms) }), V = (id, name, ...versions) => ({ id, name, ready: versions.length > 0, versions: versions.map(([v, said, standard], n) => ({ id: v, name: said, default: !n, ...(standard && { standard }) })) })
  // Names as the real server has them: several versions may share one, then the standard tells them apart
  const THERE = [V('python', 'Python', ['3.14', 'Python 3.14'], ['pypy3.12', 'PyPy 3.12']), V('js', 'JavaScript', ['24', 'Node.js 24'], ['22', 'Node.js 22']), V('java', 'Java', ['21', 'Java 21'], ['8', 'Java 8']),
    V('cpp', 'C++', ...[[15, 23], [15, 20], [15, 17], [13, 23], [13, 20], [11, 17]].map(([gcc, std]) => [`gcc${gcc}-${std}`, `GCC ${gcc}`, `C++${std}`])), V('rust', 'Rust', ['2024', 'Rust 1.101', 'edition 2024'], ['2021', 'Rust 1.101', 'edition 2021']), V('csharp', 'C#', ['14', 'C# 14', '.NET 10'], ['13', 'C# 13', '.NET 10']), V('kotlin', 'Kotlin')]
  let play = {}, asked = []
  // At 'go' in a list of events the server waits for the test, so that nothing depends on how busy this machine is
  let gate = null, early = 0
  const go = () => { if (gate) { const open = gate; gate = null; open() } else early++ }, waits = () => (early ? early-- : new Promise((ok) => { gate = ok }))
  const be = createServer(async (q, r) => {
    let body = ''
    for await (const x of q) body += x
    const cors = { 'Access-Control-Allow-Origin': q.headers.origin ?? '*', 'Access-Control-Allow-Credentials': 'true', 'Access-Control-Allow-Headers': 'X-Client-Key, X-Player, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, DELETE' }
    if (q.method === 'OPTIONS') { r.writeHead(204, cors); return r.end() }
    const json = (status, data) => { r.writeHead(status, { ...cors, 'Content-Type': 'application/json' }); r.end(JSON.stringify(data)) }
    if (/languages$/.test(q.url)) return json(200, { status: true, data: { ready: true, languages: THERE, queue: { waiting: 1, running: 1, slots: 2 } } })
    if (q.method === 'DELETE') { asked.push('stop'); return json(200, { status: true, data: {} }) }
    if (/runs$/.test(q.url)) { asked.push(JSON.parse(body)); return play.refuse ? json(503, { status: false, ...play.refuse }) : json(202, { status: true, data: { id: 'R'.repeat(22), position: 2, estimateMs: 7000 } }) }
    const after = +new URL(q.url, 'http://x').searchParams.get('after') || 0
    r.writeHead(200, { ...cors, 'Content-Type': 'text/event-stream' })
    for (const e of play.events((play.turn = (play.turn ?? 0) + 1))) {
      if (e === 'cut') { await sleep(40); return r.destroy() }
      if (e === 'go') { await waits(); continue }
      if (typeof e === 'number') { await sleep(e); continue }
      const { seq, ...data } = e
      if (!seq || seq > after) r.write(`${seq ? `id: ${seq}\n` : ''}data: ${JSON.stringify(data)}\n\n`)
    }
    return r.end()
  }).listen(PORT)
  const tests = testsOf(p, 'submit'), out = (n, more) => ({ n, name: tests[n].name, group: tests[n].group, status: 'right', ms: 3 + n, memory: (4 + n) * MIB, limit: 1000, ...more })
  const one = (from, n, more) => ({ seq: from + n, type: 'test', ...out(n, more) })
  const end = (more) => ({ seq: 9000, type: 'done', kind: 'submit', lang: 'rust', version: '2024', verdict: 'accepted', passed: total, total, ms: 740, memory: 31 * MIB, compileMs: 1500, stopped: false, tests: tests.map((_, n) => out(n, n === 12 ? { ms: 740, memory: 31 * MIB } : {})), ...more })
  const page = await open({ played: true }), pick = async (label, name) => { await page.getByRole('combobox', { name: label, exact: true }).click(); await page.waitForTimeout(150); const item = page.locator('.ant-select-dropdown:visible .ant-select-item-option', { hasText: name }).first(), off = await item.evaluate((el) => el.classList.contains('ant-select-item-option-disabled')); if (off) await page.keyboard.press('Escape'); else await item.click(); return !off }
  const where = () => page.locator('.alg-where').textContent(), until = (look) => page.waitForFunction(([t]) => new RegExp(t).test(document.querySelector('.alg-status').textContent), [look], { timeout: 8000, polling: 30 }).then(() => true, () => false)
  await page.getByRole('combobox', { name: 'Version' }).waitFor()
  say(/Run works in your browser, Submit on our server/.test(await where()), `JavaScript: ${await where()}`)
  say(!await pick('Language', /^Kotlin/) && await pick('Language', /^Rust$/) && /our server, in a room of its own/.test(await where()) && page.url().includes('lang=rust'), `a language the server has can be chosen, one it lacks can not: ${await where()}`)
  await pick('Version', 'Edition 2021, Rust 1.101'); await page.reload(); await page.getByRole('combobox', { name: 'Version' }).waitFor()
  say(/^Edition 2021/.test(await page.locator('.alg-version').innerText()), `the version is remembered, and an address with a language of the server opens it: ${await page.locator('.alg-version').innerText()}`)
  await page.code.fill('struct Solution;'); const editor = await page.box('.alg-editor')
  play = { events: () => [{ type: 'queued', position: 2, estimateMs: 12000 }, 'go', { type: 'queued', position: 1, estimateMs: 900 }, 'go', { seq: 1, type: 'compiling', total }, 'go', one(10, 0), one(10, 1), one(10, 2), 'go', one(10, 3, { status: 'slow', ms: 1000 }), 'go', 'cut'] }
  const second = ['go', one(10, 4), 100, ...tests.slice(5).map((_, i) => one(10, i + 5)), 60, end({ verdict: 'time', passed: total - 1, tests: tests.map((_, n) => out(n, n === 3 ? { status: 'slow', ms: 1000, fault: { fault: 'slow' } } : n === 12 ? { memory: 31 * MIB } : {})) }), 20, { type: 'saved', id: 'K1' }], first = play.events()
  play.events = (turn) => (turn === 1 ? first : second)
  await page.press('Submit')
  const placed = await until('Waiting Number 2 in line$')
  say(placed && await until('Waiting Number 2 in line, about 10 seconds$') && await page.locator('.alg-sign[data-now]').count() === 0, 'the place in the line, after two seconds with the time it may take'); await page.shot('server-line'); go()
  const nextUp = await until('Waiting You are next, about 5 seconds$'); go()
  say(nextUp && await until('^Compiling'), 'then next, then compiling'); go()
  say(await until('^Running Test 4 of'), 'then test by test'); await page.shot('server-running'); go(); await until('^Running Test 5 of'); go()
  say(await until('Connecting again'), 'a connection that breaks is said'); say(await page.locator('.alg-cells > i[data-status=right]').count() === 3 && await page.locator('.alg-cells > i[data-status=slow]').count() === 1, 'what has come so far stays'); go()
  say(await page.ends('Time limit exceeded 18 of 19') && JSON.stringify(await page.box('.alg-editor')) === JSON.stringify(editor), `and it goes on to its end, nothing has moved: ${await page.status.textContent()}`)
  const meters = (await page.locator('.alg-meter').allInnerTexts()).map((x) => x.replace(/\s+/g, ' '))
  say(/^Time over 1 s$/.test(meters[0]) && /^Memory about 40 of 256 MB$/.test(meters[1]) && await page.locator('.alg-meter[data-full]').count() === 1, `time and memory against their limits: ${meters.join(', ')}`); await page.shot('server-time')
  const sent = asked.find((x) => x.slug)
  say(sent.lang === 'rust' && sent.version === '2021' && sent.kind === 'submit' && sent.code === 'struct Solution;' && !sent.open, `the order: ${JSON.stringify(sent)}`)
  // Stopped in the first test: no time at all comes, and the bar says so
  play = { events: () => [{ seq: 1, type: 'compiling', total }, 60, end({ verdict: 'time', passed: 0, ms: null, memory: null, tests: tests.map((_, n) => out(n, { status: n ? 'skipped' : 'slow', ms: null, memory: null, ...(!n && { fault: { fault: 'cut' } }) })) })] }
  await page.press('Submit'); say(await page.ends(`^Time limit exceeded 0 of ${total}`) && /^Time\s+over 1 s$/.test((await page.locator('.alg-meter').allInnerTexts()).join('|').trim()), `stopped in the first test: ${(await page.locator('.alg-meter').allInnerTexts()).join('|').replace(/\s+/g, ' ')}, ${await page.locator('.alg-detail').textContent()}`)
  // It begins anew there
  play = { events: () => [{ seq: 1, type: 'compiling', total }, 60, one(10, 0), one(10, 1), one(10, 2), 'go', { type: 'queued', position: 1, estimateMs: 2000, again: true }, 'go', { seq: 500, type: 'compiling', total, again: true }, 250, one(510, 0), 400, ...tests.slice(1).map((_, i) => one(510, i + 1)), end()] }
  await page.press('Submit'); await until('^Running Test 4'); go()
  say(await until('Waiting You are next$') && await page.locator('.alg-cells > i[data-status]:not([data-status=now])').count() === 0, 'when it begins anew, the marks begin anew too'); go()
  say(await page.ends(`Accepted All ${total}`), `and it comes to a good end: ${await page.status.textContent()}`); await page.shot('server-accepted')
  // What a compiler says
  const TEXT = "error[E0308]: mismatched types\n --> src/main.rs:4:9\n  |\n4 |         vec![0, \"one\"]\n  |                 ^^^^^ expected `i64`, found `&str`\n\nerror: aborting due to 1 previous error"
  await page.code.fill('struct Solution;\nimpl Solution {\n    fn find_pair(nums: Vec<i64>, target: i64) -> Vec<i64> {\n        vec![0, "one"]\n    }\n}')
  play = { events: () => [{ seq: 1, type: 'compiling', total: 3 }, end({ kind: 'run', verdict: 'compile', passed: 0, total: 3, tests: [], error: TEXT, line: 4, ms: null, memory: null })] }
  await page.press('Run')
  say(await page.ends('Compile error It does not compile in line 4') && (await page.locator('.alg-out').innerText()).includes('expected `i64`') && await page.locator('.alg-editor [data-err][data-n="4"]').count() === 1, 'what the compiler says stands below the verdict, its line is marked'); await page.shot('server-compile')
  // Too much memory, and an answer that is far too long
  const big = JSON.stringify(Array.from({ length: 900 }, (_, i) => i)).slice(0, 2000)
  play = { events: () => [end({ kind: 'run', verdict: 'memory', passed: 1, total: 3, memory: 256 * MIB, tests: [out(0), out(1, { status: 'memory', memory: 256 * MIB, fault: { fault: 'memory' } }), out(2, { status: 'skipped', ms: null, memory: null })] })] }
  await page.press('Run')
  say(await page.ends('Memory limit exceeded') && /over 256 MB/.test(await page.locator('.alg-meter').nth(1).innerText()) && /more memory than it may have/.test(await page.locator('.alg-detail').innerText()), `too much memory: ${await page.status.textContent()}`)
  play = { events: () => [end({ kind: 'run', verdict: 'wrong', passed: 2, total: 3, tests: [out(0), out(1), out(2, { status: 'wrong', gotCut: { text: big, long: 52000 } })] })] }
  await page.press('Run'); await page.ends('Wrong answer')
  say(/The beginning of 52,000 letters/.test(await page.locator('.alg-detail').innerText()) && await page.locator('.alg-pair mark').count() === 0 && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'of a very long answer the beginning is shown'); await page.shot('server-long')
  // Full
  play = { refuse: { code: 'FULL', message: 'The line is full right now.', retryAfterMs: 20000 } }
  await page.press('Submit'); say(await page.ends('Not run.*The line is full right now.*Try again in 20 seconds'), `full, and only the server can do it: ${await page.status.textContent()}`)
  await pick('Language', /^JavaScript$/); await page.code.fill(good); await page.press('Submit')
  say(await page.ends('Accepted') && /full right now.*Your browser ran it/.test(await page.locator('.alg-instead').innerText()), `full, and the browser can: ${await page.locator('.alg-instead').innerText()}`); await page.shot('server-instead')
  // Stop tells the server
  asked = []; play = { events: () => [{ type: 'queued', position: 2, estimateMs: 7000 }, 5000] }
  await pick('Language', /^Rust$/); await page.press('Submit'); await until('^Waiting'); await page.press('Stop'); await page.waitForTimeout(300)
  say(asked.includes('stop') && /^Stopped/.test(await page.status.textContent()), 'Stop in the line gives the place away')
  await page.end('server')
  // The time grows once at most before somebody's eyes, then a sentence takes its place. Nothing around it moves on a desk
  for (const w of [1366, 320]) {
    const many = await open({ played: true, w, h: w === 320 ? 568 : 768, touch: w === 320, path: at.replace('lang=js', 'lang=rust') })
    if (w === 320) await many.getByRole('button', { name: 'Code', exact: true }).tap()
    await many.getByRole('combobox', { name: 'Version' }).waitFor()
    const reads = (look) => many.waitForFunction(([t]) => new RegExp(t).test(document.querySelector('.alg-status').textContent), [look], { timeout: 8000, polling: 30 }).then(() => true, () => false)
    play = { events: () => [{ type: 'queued', position: 37, estimateMs: 12000 }, 'go', { type: 'queued', position: 36, estimateMs: 40000 }, 'go', { type: 'queued', position: 36, estimateMs: 100000 }, 5000] }
    await many.press('Submit'); const first = await reads('Number 37 in line, about 10 seconds$'), before = [await many.box('.alg-editor'), await many.box('.alg-tests')]; go()
    const once = await reads('Number 36 in line, about 40 seconds$'); go()
    const twice = await reads('Number 36 in line\\. Many people are running programs right now, this takes a little longer\\.$'), after = [await many.box('.alg-editor'), await many.box('.alg-tests')]; await many.shot(`server-many-${w}`)
    say(first && once && twice && await many.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${w} px: grown once, then the sentence: ${await many.status.textContent()}`)
    say(w === 320 || JSON.stringify(before) === JSON.stringify(after), `${w} px: editor ${before[0].y} to ${before[0].b}, then ${after[0].y} to ${after[0].b}; tests from ${before[1].y}, then ${after[1].y}`)
    await many.end('many in line')
  }
  // Language, version and three buttons on phones, with the longest names, and the line there
  for (const w of [320, 360, 390]) for (const lang of ['js', 'python', 'cpp', 'rust', 'csharp']) {
    const phone = await open({ played: true, w, h: 640, touch: true, path: at.replace('lang=js', `lang=${lang}`) })
    await phone.getByRole('button', { name: 'Code', exact: true }).tap(); await phone.getByRole('combobox', { name: 'Version' }).waitFor()
    const row = await phone.locator('.alg-panel > .alg-bar').evaluate((el) => [...el.querySelectorAll('.ant-select, button')].filter((x) => x.checkVisibility()).map((x) => { const r = x.getBoundingClientRect(), t = x.querySelector('.ant-select-content'); return { a: r.left, b: r.right, h: r.height, cut: t ? t.scrollWidth - t.clientWidth : 0, said: t?.innerText ?? '' } }))
    say(row.length === 5 && row.every(({ a, b, h, cut }, i) => a >= 0 && b <= w && h >= 43.5 && cut <= 0 && (!i || a >= row[i - 1].b - 0.5)), `${w} px, ${row[0].said} ${row[1].said}: nothing lies on anything, nothing is cut: ${row.map(({ a, b }) => `${Math.round(a)}–${Math.round(b)}`).join(' ')}`)
    if (lang === 'cpp') {
      await phone.getByRole('combobox', { name: 'Version' }).tap(); await phone.waitForTimeout(200)
      const names = await phone.locator('.ant-select-dropdown:visible .ant-select-item-option').allInnerTexts()
      say(names.length === 6 && new Set(names).size === 6 && names.every((x) => /^C\+\+\d+, GCC \d+$/.test(x)), `each version has a name of its own: ${names.join(' | ')}`)
    }
    await phone.end(`the bar at ${w}`)
  }
  for (const w of [320, 390]) {
    const phone = await open({ played: true, w, h: w === 320 ? 568 : 844, touch: true, path: at.replace('lang=js', 'lang=cpp') })
    await phone.getByRole('button', { name: 'Code', exact: true }).tap(); await phone.getByRole('combobox', { name: 'Version' }).waitFor()
    play = { events: () => [{ type: 'queued', position: 2, estimateMs: 7000 }, 'go', { seq: 1, type: 'compiling', total }, 100, end({ lang: 'cpp', verdict: 'wrong', passed: 2, tests: tests.map((_, n) => out(n, n === 1 ? { status: 'wrong', got: [0, 1] } : {})) })] }
    await phone.code.fill('// 1'); await phone.code.blur(); await phone.press('Submit'); await phone.waitForFunction(() => /^Waiting/.test(document.querySelector('.alg-status').textContent)); await phone.shot(`server-line-${w}`); go()
    say(await phone.ends('Wrong answer') && await phone.locator('.alg-meter').count() === 2 && await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${w} px: ${await phone.status.textContent()}`); await phone.shot(`server-result-${w}`)
    await phone.end(`server on a phone of ${w}`)
  }
  be.closeAllConnections(); be.close()
}

/* ── A phone on its side: code and results beside each other ── */
if (due('phone')) for (const [w, h] of [[844, 390], [667, 375], [568, 320]]) {
  const page = await open({ w, h, touch: true })
  await page.getByRole('button', { name: 'Code', exact: true }).first().tap(); await page.code.fill(WRONG); await page.code.blur(); await page.press('Submit'); await page.ends('Wrong answer')
  const [code, out, low] = [await page.box('.alg-editor'), await page.box('.alg-outcome'), await page.box('.alg-go')], buttons = await page.locator('.alg-go button').evaluateAll((l) => l.map((b) => b.getBoundingClientRect()).every((r) => r.top >= 0 && r.bottom <= innerHeight && r.height >= 43.5))
  say(buttons && low.b === h && code.h >= 100 && code.r <= out.x + 1 && out.h >= 100 && near(out.r, w), `${w} by ${h}: code ${code.w} by ${code.h}, results beside it ${out.w} by ${out.h}, Run and Submit whole at the edge (${low.y} to ${low.b})`); await page.shot(`side-${w}`)
  await page.end(`a phone on its side, ${w}`)
}

/* ── A phone and a tablet ── */
if (due('phone')) for (const [w, h] of [[320, 568], [390, 844], [768, 1024]]) {
  const page = await open({ w, h, touch: true }), tap = (name) => page.getByRole('button', { name, exact: true }).first().tap()
  say(await page.view() === 'read' && await page.code.isHidden() && (await page.box('.alg-dock')).b === h, `${w} px: the question first, the switch at the lower edge`)
  await page.evaluate(() => window.scrollTo({ top: 500, behavior: 'instant' })); await page.waitForTimeout(150); const was = await page.evaluate(() => scrollY)
  await page.evaluate(() => document.querySelector('.alg-stage').scrollIntoView({ block: 'start', behavior: 'instant' })); await page.waitForTimeout(200)
  const player = await page.box('.alg-stage .alg-controls'), dock = await page.box('.alg-dock')
  say(player.b <= dock.y + 1 && player.b > 0, `${w} px: the buttons of the picture end above the switch`)
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), was); await page.waitForTimeout(100)
  await tap('Code'); await page.waitForTimeout(150)
  const go = await page.box('.alg-go'), all = await page.locator('.alg-go button').evaluateAll((l) => l.map((b) => b.getBoundingClientRect()).map((r) => [Math.round(r.left), Math.round(r.right), Math.round(r.height)]))
  say(await page.view() === 'code' && go.b === h && all.every(([a, b, high]) => a >= 0 && b <= w && high >= 44), `${w} px: code over the whole screen, Run and Submit at the thumb (${all.map(([a, b]) => `${a}–${b}`).join(' ')})`)
  await page.code.tap(); await page.keyboard.press('Control+a'); await page.keyboard.press('Delete')
  await page.keyboard.type('function findPair(nums, target) {'); await page.setViewportSize({ width: w, height: Math.round(h * 0.55) }); await page.waitForTimeout(150) // the keyboard comes up
  for (const name of ['New line', 'Indent', '(', '1']) { if (name === '1') await page.keyboard.type('1'); else await page.getByRole('group', { name: 'Signs for the code' }).getByRole('button', { name, exact: true }).tap() }
  const typed = await page.code.inputValue(), keys = await page.box('.alg-keys')
  say(typed.includes('{\n') && /\(1\)/.test(typed) && await page.evaluate(() => document.activeElement.tagName) === 'TEXTAREA', `${w} px: the signs above the keyboard write, and the keyboard stays: ${JSON.stringify(typed)}`)
  await page.code.fill(`${'// one more line\n'.repeat(60)}function findPair() { return [0, 1] }`); await page.keyboard.press('Control+End'); await page.keyboard.type(' '); await page.waitForTimeout(100)
  const caret = await page.evaluate(() => { const box = document.querySelector('.alg-editor').getBoundingClientRect(), last = [...document.querySelectorAll('.alg-editor .alg-row')].at(-1).getBoundingClientRect(); return [Math.round(box.top), Math.round(last.top), Math.round(last.bottom), Math.round(box.bottom)] })
  say(caret[1] >= caret[0] && caret[2] <= caret[3] + 1 && keys.b <= Math.round(h * 0.55) && near(caret[3], keys.y, 2), `${w} px: the line being typed is above the keyboard (${caret.join(' ')}, signs at ${keys.y})`)
  await page.shot(`phone-${w}-typing`)
  await page.getByRole('group', { name: 'Signs for the code' }).getByRole('button', { name: 'Run' }).tap(); await page.setViewportSize({ width: w, height: h })
  say(await page.ends('Wrong answer') && await page.evaluate(() => document.activeElement.tagName) !== 'TEXTAREA' && await page.locator('.alg-tests').isVisible(), `${w} px: Run puts the keyboard away and shows the tests`)
  await page.shot(`phone-${w}-results`)
  const wide = await page.evaluate(() => [...document.querySelectorAll('.alg-try *')].filter((e) => e.checkVisibility() && e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.alg-code, .alg-list-of-tests, .alg-keys')).map((e) => e.className).slice(0, 3))
  say(!wide.length, `${w} px: nothing stands out at the side ${wide.join(' ')}`)
  await tap('Hide the tests'); say(await page.locator('.alg-tests').isHidden(), `${w} px: the tests can be put away`)
  const kept = await page.code.inputValue(); await tap('Question'); await page.waitForTimeout(150)
  say(await page.view() === 'read' && near(await page.evaluate(() => scrollY), was, 3), `${w} px: the question stands where it was left (${was})`)
  await tap('Code'); say(await page.code.inputValue() === kept && /Wrong answer/.test(await page.status.textContent()), `${w} px: code and result are still there`)
  await tap('Show the tests'); await page.locator('[data-group=hidden] .alg-test').first().tap(); await tap('Open a solution'); await page.waitForTimeout(200)
  say(await page.view() === 'read' && (await page.box('#solutions')).y < h / 2, `${w} px: “Open a solution” leads to the solutions`)
  await page.end(`phone ${w}`)
}

/* ── Typing ── */
if (due('light')) {
  // The lists of languages and the runs are fetched when somebody can see them, and the box of the language stands before
  const asked = [], watch = (c) => c.on('request', (q) => { const f = /\/(LangLists|MyRuns)\b/.exec(q.url()); if (f) asked.push(f[1]) })
  const phone = await open({ w: 390, h: 844, touch: true, before: watch }); await phone.waitForTimeout(1500)
  say(!asked.length, `a phone fetches neither lists nor runs while the question is read: ${asked.join(', ') || 'none'}`)
  await phone.getByRole('button', { name: 'Code', exact: true }).tap(); await phone.getByRole('combobox', { name: 'Language', exact: true }).waitFor()
  say(asked.join() === 'LangLists', `the lists come with the editor: ${asked.join(', ')}`); await phone.end('light, phone')
  // Held back: the same size before and after
  let free; const held = new Promise((ok) => { free = ok })
  const page = await open({ path: at.replace('lang=js', 'lang=cpp'), before: (c) => c.route(/\/LangLists\b/, async (q) => { await held; await q.continue() }) })
  const bar = '.alg-panel > .alg-bar', early = await page.box(`${bar} .alg-lang`), look = () => page.locator(`${bar} .alg-lang`).evaluate((el) => { const s = getComputedStyle(el); return [s.borderTopWidth, s.borderTopColor, s.borderRadius, s.fontSize, s.color, s.backgroundColor].join(' ') })
  const first = await look(); say(await page.locator(`${bar} .alg-lang`).innerText() === 'C++' && await page.getByRole('combobox', { name: 'Language', exact: true }).count() === 0, 'the language stands there before its list has come'); await page.shot('light-before')
  free(); await page.getByRole('combobox', { name: 'Language', exact: true }).waitFor(); await page.waitForTimeout(300)
  const late = await page.box(`${bar} .alg-lang`), then = await look(); await page.shot('light-after')
  say(JSON.stringify(early) === JSON.stringify(late) && first === then, `nothing moves or changes when it comes: ${JSON.stringify(early)} ${first}, then ${JSON.stringify(late)} ${then}`); await page.end('light')
  // Never there: the browser's own lists
  const poor = await open({ before: (c) => c.route(/\/LangLists\b/, (q) => q.abort()) }), list = poor.locator(`${bar} select.alg-lang`)
  await list.waitFor(); await list.selectOption('java')
  say(/class Solution/.test(await poor.code.inputValue()) && poor.url().includes('lang=java'), 'without them the browser’s own list changes the language'); await poor.end('light, without lists')
}

if (due('typing')) {
  const page = await open(), many = Array.from({ length: 400 }, (_, i) => `  const value${i} = nums[${i}] + target * ${i} // line ${i}`).join('\n')
  await page.code.fill(`function findPair(nums, target) {\n${many}\n}`); await page.waitForTimeout(600); await page.code.click()
  const times = await page.evaluate(async () => {
    const el = document.querySelector('.alg-editor textarea'), out = [], frame = () => new Promise((r) => requestAnimationFrame(r))
    el.focus(); el.setSelectionRange(9000, 9000)
    for (let i = 0; i < 60; i++) { await frame(); const t = performance.now(); document.execCommand('insertText', false, 'x'); document.body.getBoundingClientRect(); document.querySelector('.alg-editor pre').getBoundingClientRect(); out.push(performance.now() - t) }
    return out.sort((a, b) => a - b)
  })
  const [mid, late] = [times[30], times[57]].map((x) => Math.round(x * 10) / 10)
  say(late < 16, `typing in 400 lines: ${mid} ms a letter in the middle, ${late} ms for 95 of 100`)
  await page.end('typing')
}

/* ── Keys only ── */
if (due('keys')) {
  const page = await open(), now = () => page.evaluate(() => { const el = document.activeElement; return `${el.getAttribute('role') ?? el.tagName.toLowerCase()} ${el.getAttribute('aria-label') ?? el.textContent.slice(0, 30)}` })
  const seen = []
  await page.locator('.alg-top').evaluate((el) => { el.tabIndex = -1; el.focus() })
  for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); const name = await now(); if (seen.includes(name) && /textarea/.test(name)) break; seen.push(name); if (/^textarea/.test(name)) await page.keyboard.press('Escape'); if (/Submit/.test(name)) break }
  const want = ['Full screen', 'tab Question', 'separator Question and code', 'Language', 'textarea Your solution', 'separator Code and tests', 'Sample 1', 'Run', 'Submit'], missing = want.filter((x) => !seen.some((s) => s.includes(x)))
  say(!missing.length, `Tab goes through the whole desk in ${seen.length} steps${missing.length ? `, but not to: ${missing.join(', ')} (${seen.join(' · ')})` : ''}`)
  await page.getByRole('tab', { name: 'Question' }).focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight')
  say(await page.locator('.alg-walk').isVisible() && /Solution/.test(await now()), `arrow keys choose the tab: ${await now()}`)
  await page.keyboard.press('Home'); await page.code.focus(); await page.keyboard.press('Control+a'); await page.keyboard.insertText(good); await page.keyboard.press('Control+Enter')
  say(await page.ends('Right so far'), `Ctrl+Enter runs the samples: ${await page.status.textContent()}`)
  await page.locator('.alg-test[aria-pressed=true]').focus(); await page.keyboard.press('ArrowDown')
  say(/Sample 2/.test(await page.locator('.alg-detail h4').textContent()), 'arrow keys go through the tests')
  const ring = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return s.outlineStyle !== 'none' || s.boxShadow !== 'none' })
  say(ring, 'what has the focus is seen')
  await page.end('keys')
}

await browser.close()
console.log(bad ? `\n${bad} thing(s) to mend.` : '\nAll right.')
process.exit(bad ? 1 : 0)
