// Opens the problem pages of /algorithms in Chrome and uses them.
//
//   BASE_URL=http://localhost:4173 node scripts/test-algorithms-browser.mjs            all problems, then the panel
//   BASE_URL=… node scripts/test-algorithms-browser.mjs pair-with-given-sum            only these: the look, and our solution handed in
//   BASE_URL=… node scripts/test-algorithms-browser.mjs --panel                         overview, sections and the panel, without the problem pages
//   BASE_URL=… node scripts/test-algorithms-browser.mjs --once <names>                  every page once on a phone, and Run in Python
//   BASE_URL=… node scripts/test-algorithms-browser.mjs --submit <names>                only Submit, with our solution in every language
//   BASE_URL=… node scripts/test-algorithms-browser.mjs --old                           the page before a server that knows neither /api/algo nor /api/judge yet
//   PYODIDE=<folder>     files of Pyodide 0.24.1, to run Python without a download
//   COMPILERS=<folder>   jdk/ and gcc/: the stand-in for the compiler service then really compiles
//   SHOTS=<folder>       saves a picture of every page, wide and on a phone
//
// Needs a build that is served; never the live site. No request leaves this machine
// but the fonts: the files of Pyodide and the compiler service are answered here.
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { SECTIONS, sectionsOf } from '../src/algorithms/sections.js'
import { withoutMarks } from '../src/algorithms/code/languages.js'
import { countTests } from '../src/algorithms/code/tests.js'
import { allProblems } from './algorithms/files.mjs'

const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url)('playwright')
const BASE = process.env.BASE_URL ?? 'http://localhost:4173', { PYODIDE, COMPILERS, SHOTS } = process.env
const names = process.argv.slice(2).filter((a) => !a.startsWith('--')), oldOnly = process.argv.includes('--old'), panelOnly = process.argv.includes('--panel') || oldOnly, once = process.argv.includes('--once'), submitOnly = process.argv.includes('--submit')
const all = await allProblems(), problems = panelOnly ? [] : all.filter((p) => !names.length || names.includes(p.slug))
const strange = names.filter((n) => !all.some((p) => p.slug === n))
if (strange.length) { console.log(`FAIL there is no such problem here: ${strange.join(', ')}`); process.exit(1) }
if (SHOTS) mkdirSync(SHOTS, { recursive: true })
let bad = 0, handed = 0
const say = (ok, text) => { if (!ok) bad++; if (!ok || !names.length) console.log(`${ok ? '  ok ' : 'FAIL '} ${text}`) }

/* ── The compiler service, on this machine ── */
let service = 'compile'
const bin = (name) => `${COMPILERS}/${name}/${readdirSync(`${COMPILERS}/${name}`)[0]}/bin`
// A program that prints more is killed at once, and most of what it said is lost
const KEPT = 1024
// status is null when it did not end in time or could not start
const start = (exe, args, cwd, { env, timeout = 25000 } = {}, tries = 20) => new Promise((done) => {
  // Windows refuses a program for a moment while something still looks through it
  const later = (error) => { if (error.code !== 'EBUSY' || !tries) throw error; setTimeout(() => start(exe, args, cwd, { env, timeout }, tries - 1).then(done), 250) }
  try { run() } catch (error) { later(error) }
  function run() { execFile(exe, args, { cwd, env, timeout, encoding: 'utf8', maxBuffer: 2 ** 26, windowsHide: true }, (error, stdout, stderr) => done({ status: error ? (typeof error.code === 'number' ? error.code : null) : 0, stdout, stderr })) }
})
// Like the real service: Java is one step that starts the first class of the file, what a
// compiler says comes twice, a program may print about 1,000 letters in all, and after
// 3 seconds it is over (here 18, this machine is busy).
const killed = (stdout) => { tooLoud++; return { stdout: stdout.slice(0, 100), stderr: 'Sandbox keeper received fatal signal 6\n', exit_code: 134, runtime_ms: 700, compile_output: '', limits: { run_timeout_ms: 3000 } } }
let tooLoud = 0
async function compile({ language, code }) {
  const java = language === 'java', at = mkdtempSync(`${tmpdir()}/algo-page-`), env = java ? process.env : { ...process.env, PATH: `${bin('gcc')};${process.env.PATH}` }
  const file = `file0.code.${java ? 'java' : 'cpp'}`, told = (r, stderr = r.stderr) => Buffer.byteLength(r.stdout) > KEPT ? killed(r.stdout) : ({ stdout: r.stdout, stderr, exit_code: r.status ? 1 : r.status ?? 1, runtime_ms: r.status === null ? 3200 : 900, compile_output: r.status ? stderr : '', limits: { run_timeout_ms: 3000 } })
  try {
    writeFileSync(`${at}/${file}`, code)
    if (java) return told(await start(`${bin('jdk')}/java.exe`, ['--source', '15', '-Xss1m', file], at, { env, timeout: 18000 }))
    const made = await start(`${bin('gcc')}/g++.exe`, ['-std=c++17', '-O1', '-o', 'main.exe', file], at, { env })
    if (made.status) return told(made, `${made.stderr}chmod: cannot access 'a.out': No such file or directory\n`.repeat(2))
    return told(await start(`${at}/main.exe`, [], at, { env, timeout: 18000 }))
  } finally { try { rmSync(at, { recursive: true, force: true, maxRetries: 5 }) } catch { /* Windows still holds a program that was stopped: the folder stays behind */ } }
}
const posted = [], unknown = [] // what went to the compiler service, and what the server didn't know with --old
// The refusals of routes/codeRun, one that says when to come back and one that leaves it to the page
const NO = { 429: { message: 'You have used your runs for now.', retryAfterMs: 38000 }, 503: { message: 'The sandbox is having a rest. The next try is possible in 2 minutes.', retryAfterMs: 120000 } }
// middlewares/errorHandler.js of the server: no `code` in it
const NOT_KNOWN = { status: false, message: 'Not found', error: 'Not found' }
async function answer(route) {
  const body = route.request().postDataJSON(), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
  if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
  posted.push(body)
  if (service === 'dead') return route.abort()
  if (service === 'silent') return undefined
  if (service !== 'compile') return route.fulfill({ status: service, headers, json: { status: false, data: null, ...NO[service] } })
  const data = await compile(body)
  return route.fulfill({ headers, json: { status: true, data } }).catch(() => {}) // the page may have stopped waiting
}

const browser = await chromium.launch({ channel: 'chrome' })
async function open({ w = 1440, h = 900, theme = 'dark', still = true, touch = false } = {}) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: still ? 'reduce' : 'no-preference', hasTouch: touch, isMobile: touch, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] })
  const asked = []
  await context.route('**/*', (r) => {
    const url = r.request().url()
    if (url.startsWith(BASE) || /^https:\/\/fonts\.(googleapis|gstatic)\.com/.test(url) || /^(data|blob):/.test(url)) return r.continue()
    if (/\/code\/run|\/code-run/.test(url)) return answer(r)
    // As the live server says it for every address it doesn't know: without a word about cookies. The browser hides such
    // an answer from a request that brings them, and the page only sees that nothing came
    if (oldOnly && /\/api\/(algo|judge)(\/|$)/.test(new URL(url).pathname)) { unknown.push(`${r.request().method()} ${new URL(url).pathname}`); return r.fulfill({ status: 404, headers: { 'access-control-allow-origin': new URL(BASE).origin, vary: 'Origin' }, json: NOT_KNOWN }) }
    const file = PYODIDE && url.startsWith('https://cdn.jsdelivr.net/pyodide/') && `${PYODIDE}/${url.split('/').pop()}`
    if (file && existsSync(file)) { asked.push('pyodide'); return r.fulfill({ body: readFileSync(file), headers: { 'access-control-allow-origin': '*' } }) }
    if (url.includes('pyodide')) asked.push('pyodide')
    return r.abort()
  })
  await context.addInitScript((t) => { try { localStorage.setItem('sid-theme', t) } catch { /* the frame of the panel has none */ } }, theme)
  const page = await context.newPage()
  page.errors = []; page.asked = asked
  page.on('pageerror', (e) => page.errors.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error' && !/net::|ERR_|status of (429|500|503)|CORS policy/.test(m.text())) page.errors.push(m.text().slice(0, 300)) })
  return page
}

/* ── Every page: the look ── */
const LOOK = () => {
  const main = document.querySelector('.tp-hub, .tp-page, .alg-page'), out = [] // the topics, one topic, a problem
  if (!main) return ['the page did not come']
  if (document.querySelectorAll('h1').length !== 1) out.push(`${document.querySelectorAll('h1').length} h1`)
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`wider than the window: ${document.documentElement.scrollWidth}`)
  const seen = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' }
  if (innerWidth < 600) for (const el of main.querySelectorAll('button, a[href], input:not([type=hidden]), [role=radio], [role=tab]')) {
    const r = el.getBoundingClientRect(), box = el.closest('.ant-select, .ant-input-affix-wrapper')?.getBoundingClientRect() ?? r
    if (seen(el) && !el.closest('p, .alg-facts > span') && box.height < 43.5) out.push(`${Math.round(box.height)} px to press: ${(el.textContent || el.getAttribute('aria-label') || el.tagName).slice(0, 40)}`)
  }
  for (const el of main.querySelectorAll('button, input, textarea, select')) if (seen(el) && !el.closest('[aria-hidden=true]') && !(el.textContent.trim() || el.getAttribute('aria-label') || el.labels?.length || el.getAttribute('aria-labelledby'))) out.push(`no name: ${el.outerHTML.slice(0, 80)}`)
  const slides = (el) => { for (let q = el.parentElement; q && q !== main; q = q.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(q).overflowX)) return true; return false }
  for (const el of main.querySelectorAll('p, a, li, b, code, dd, th, td, button, h1, h2, h3')) { const r = el.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.left < -1) && seen(el) && !slides(el)) out.push(`cut off at the side: ${el.textContent.slice(0, 40)}`) }
  if (innerWidth < 768) for (const el of main.querySelectorAll('.alg-code')) if (el.scrollWidth > el.clientWidth + 1) out.push(`code that has to be pushed sideways: ${el.getAttribute('aria-label') ?? 'editor'}`)
  if (main.dataset.view === 'desk') {
    const box = (s) => main.querySelector(s).getBoundingClientRect(), walk = main.querySelector('.alg-walk'), given = main.querySelector('.alg-given')
    if (Math.max(box('.alg-asks').bottom, box('.alg-try').bottom) > innerHeight + 1 || main.parentElement.scrollHeight > innerHeight + 90) out.push('the two halves are not on one screen')
    if (walk?.checkVisibility()) {
      const ground = walk.querySelector('.alg-ground'), g = ground.getBoundingClientRect(), bar = walk.querySelector('.alg-controls').getBoundingClientRect()
      if (bar.bottom > innerHeight + 1 || g.height < 120) out.push(`picture to ${Math.round(g.bottom)}, buttons to ${Math.round(bar.bottom)} of ${innerHeight}`)
      if (given.checkVisibility() && given.querySelector('.alg-code').getBoundingClientRect().height < 200) out.push('the code beside the picture has no room')
      if (ground.scrollWidth > ground.clientWidth + 1 && !ground.querySelector('.alg-wide')) out.push('the picture is wider than its half')
    } else {
      if (box('.alg-outcome').bottom > innerHeight || box('.alg-go').bottom > innerHeight + 1) out.push('editor, tests and Run are not on one screen')
      if (box('.alg-editor').height < 120) out.push(`the editor is ${Math.round(box('.alg-editor').height)} px high`)
    }
  }
  for (const ground of main.querySelectorAll('.alg-ground')) {
    const g = ground.getBoundingClientRect()
    for (const el of ground.querySelectorAll('.alg-name')) { const r = el.getBoundingClientRect(); if (r.width && !el.closest('.alg-wide') && (r.left < g.left || r.right > g.right)) out.push(`a name in the drawing is cut off: ${el.textContent}`) }
    for (const el of ground.querySelectorAll('.alg-split')) { const r = el.getBoundingClientRect(), box = el.previousElementSibling.getBoundingClientRect(); if (box.width && (r.left < box.left || r.right > box.right || r.bottom > box.bottom + 1)) out.push('the line of a pair stands outside its box') }
  }
  for (const strip of main.querySelectorAll('.alg-strip > [data-on]')) { const n = [...strip.querySelectorAll('[data-n]')].map((x) => x.dataset.n); if (new Set(n).size < n.length) out.push(`the lines under the sentence are there twice: ${n}`)
    const box = strip.parentElement, less = box.clientHeight > 0 && strip.getBoundingClientRect().bottom > box.getBoundingClientRect().bottom; if (less !== box.hasAttribute('data-more') && box.clientHeight) out.push(`lines under the sentence are hidden without a word: ${n}`) }
  for (const svg of main.querySelectorAll('svg.alg-svg')) if (svg.checkVisibility() && svg.getBoundingClientRect().width < 40) out.push('an empty drawing')
  return [...new Set(out)]
}
// With the top of the drawing right below the navigation, its sentence and its buttons are on the screen too,
// and nothing lies on the drawing. Where a drawing is too high for a phone, at least sentence and buttons stay.
// On a phone the navigation is away: it leaves with the first scroll down and comes back on the way up.
const TOGETHER = async () => {
  const out = [], bar = innerWidth < 640 ? 0 : 74, frame = () => new Promise((r) => requestAnimationFrame(r))
  for (const s of document.querySelectorAll('.alg-stage')) if (s.checkVisibility()) {
    const box = (q) => s.querySelector(q).getBoundingClientRect(), sheet = s.dataset.sheet
    for (let i = 0; i < 2; i++) { window.scrollBy({ top: box('.alg-views').top - bar, behavior: 'instant' }); await frame() }
    const low = Math.max(...[...s.querySelectorAll('.alg-views svg')].map((x) => x.getBoundingClientRect().bottom)), say = box('.alg-say'), buttons = box('.alg-controls'), free = s.dataset.side ? innerHeight : buttons.top
    if (buttons.bottom > innerHeight + 1 || say.bottom > buttons.top + 1 || (!sheet && low > free + 1)) out.push(`${innerWidth} by ${innerHeight}: drawing to ${Math.round(low)}, sentence to ${Math.round(say.bottom)}, buttons from ${Math.round(buttons.top)} to ${Math.round(buttons.bottom)} are not on the screen together`)
  }
  window.scrollTo({ top: 0, behavior: 'instant' })
  return out
}
const look = async (path, name) => {
  for (const [w, theme] of once ? [[390, path.length % 2 ? 'dark' : 'light']] : [[1440, 'dark'], [1024, 'light'], [390, 'dark'], [360, 'light']]) {
    const page = await open({ w, theme, touch: w < 600, ...(once && { h: 844 }) })
    await page.goto(BASE + path + (once && name ? '?lang=python' : ''))
    await page.waitForSelector('.tp-hub, .tp-page, .alg-page', { timeout: 15000 }).catch(() => {})
    await page.waitForTimeout(500)
    let found = await page.evaluate(LOOK)
    if (name && w > 1000) {
      // Side by side: each approach at its first and its last step, picture and code together
      const size = async (width, height) => { await page.setViewportSize({ width, height }); await page.waitForTimeout(150); found = found.concat((await page.evaluate(LOOK)).map((t) => `side by side, ${width} by ${height}: ${t}`)) }
      for (const [width, height] of w === 1440 ? [[1366, 768], [1920, 1080]] : [[1024, 768]]) await size(width, height)
      await page.getByRole('tab', { name: 'Solutions' }).click()
      for (const [width, height] of w === 1440 ? [[1920, 1080], [1366, 768]] : [[1024, 768]]) {
        await page.setViewportSize({ width, height })
        for (const tab of await page.locator('.alg-choose [role=tab]').all()) {
          await tab.click(); await size(width, height)
          await page.locator('.alg-walk').getByRole('slider', { name: 'Step', exact: true }).focus(); await page.keyboard.press('End'); await page.waitForTimeout(60)
          found = found.concat((await page.evaluate(LOOK)).map((t) => `solution at its end, ${width} by ${height}: ${t}`))
        }
      }
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-solution-${w}.png` })
      await page.getByRole('button', { name: 'Reading view' }).click(); await page.waitForTimeout(200)
      found = found.concat(await page.evaluate(LOOK))
    }
    // The page to read. Each approach to its end, which draws every view in its last state
    // and through its steps on a small phone, where names have the least room
    if (name) for (const tab of await page.locator('.alg-ways [role=tab]').all()) {
      await tab.click()
      const next = page.locator('#solutions').getByRole('slider', { name: 'Step', exact: true })
      await next.focus()
      if (w === 360) for (let i = +(await next.getAttribute('aria-valuemax')); i > 1; i--) { await page.keyboard.press('ArrowRight'); if (i % 3 === 0) { await page.waitForTimeout(30); found = found.concat(await page.evaluate(LOOK)) } }
      await page.keyboard.press('End')
      await page.waitForTimeout(60)
      found = found.concat(await page.evaluate(LOOK))
      if (w === 390) { await page.setViewportSize({ width: w, height: 844 }); await page.waitForTimeout(60) }
      if (w === 390 || w === 1440) found = found.concat(await page.evaluate(TOGETHER))
    }
    if (once && name) {
      // The question and the solution have a drawing each. It comes one frame after a change of the approach.
      await page.waitForFunction(() => ['.alg-question', '#solutions'].every((at) => [...document.querySelectorAll(`${at} svg.alg-svg`)].some((svg) => svg.childElementCount)), null, { timeout: 5000 }).catch(() => found.push('a drawing is missing'))
      await page.getByRole('button', { name: 'Code', exact: true }).click()
      await page.locator('.alg-editor textarea').fill(withoutMarks(all.find((p) => p.slug === name).approaches.at(-1).code.python).text)
      await page.getByRole('button', { name: 'Run', exact: true }).first().click()
      await page.waitForFunction(() => /Right so far All \d+ passed/.test(document.querySelector('.alg-status')?.textContent ?? ''), null, { timeout: 45000 }).catch(async () => found.push(`Run in Python: ${await page.locator('.alg-status').textContent()}`))
    }
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${(name ?? path.replaceAll('/', '_'))}-${w}.png`, fullPage: true })
    for (const t of new Set([...found, ...page.errors])) say(false, `${path} at ${w}: ${t}`)
    await page.context().close()
  }
}
const looks = problems.map((p) => [`/algorithms/${p.slug}`, p.slug])
if (!names.length) looks.push(['/algorithms'], ...SECTIONS.filter((s) => all.some((p) => p.section === s.id)).map((s) => [`/algorithms/problems/${s.id}`]))
if (submitOnly || oldOnly) looks.length = 0
await Promise.all([0, 1, 2].map(async () => { for (let x = looks.shift(); x; x = looks.shift()) await look(...x) }))
if (!submitOnly && !oldOnly) say(!bad, `${panelOnly ? 'overview and sections' : `${problems.length} problem pages`} at ${once ? '390 by 844, and Run in Python' : '1440, 1024, 390 and 360 px'}`)

/* ── Our own solution is accepted, on every page and in every language ── */
if (!panelOnly && !once) {
  const langs = ['js', ...(PYODIDE ? ['python'] : []), ...(COMPILERS ? ['java', 'cpp'] : [])], rest = [...problems]
  const before = bad
  let again = 0
  await Promise.all([0, 1, 2].map(async () => {
    const page = await open()
    for (let p = rest.shift(); p; p = rest.shift()) for (const lang of langs) {
      const code = p.approaches.at(-1).code[lang], status = page.locator('.alg-status')
      if (!code) continue
      await page.goto(`${BASE}/algorithms/${p.slug}?lang=${lang}`)
      await page.locator('.alg-editor textarea').fill(withoutMarks(code).text)
      let said = ''
      // The stand-in is slow when this machine has much to do, which says nothing about the page
      for (let n = 0; n < 4 && (!n || /(does|did) not answer|before the first test began/.test(said)); n++) {
        if (n) again++
        await page.getByRole('button', { name: 'Submit', exact: true }).first().click()
        await page.waitForSelector('.alg-status[data-kind]', { timeout: 90000 }).catch(() => {})
        said = await status.textContent()
      }
      handed++
      if (!/Accepted All \d+ tests passed/.test(said)) say(false, `${p.slug}, ${lang}: our last solution is not accepted: ${said}`)
    }
    for (const t of new Set(page.errors)) say(false, `while handing in: ${t}`)
    await page.context().close()
  }))
  say(bad === before, `our solution was handed in ${handed} times: ${problems.length} problems in ${langs.join(', ')}${again ? `. The stand-in for the compiler service was too slow ${again} times and was asked again` : ''}`)
}

/* ── The panel and the player, on one problem ── */
/* ── Before a server that is older than the page ── */
if (oldOnly) for (const [w, h] of [[390, 844], [1366, 768]]) {
  const p = all.find((x) => x.slug === 'pair-with-given-sum'), way = p.approaches[1], page = await open({ w, h, touch: w < 600 }), at = `${w}: `, total = countTests(p)
  let loads = 0; const go = async (path, wait) => { loads++; await page.goto(`${BASE}${path}`); await page.waitForSelector(wait, { timeout: 60000 }); await page.waitForTimeout(900) }
  const words = async () => (await page.locator('main, #root').first().innerText()).replace(/\s+/g, ' '), stars = () => page.locator('.am-star button').count()
  await go('/algorithms', '.tp-hub'); await page.waitForFunction(() => !/Starred|History/.test(document.querySelector('.tp-hub').innerText), null, { timeout: 15000 }).catch(() => {}); const hub = await words()
  say(!/Starred|History/.test(hub) && !await stars(), `${at}the overview has neither stars nor a history`)
  await go(`/algorithms/problems/${p.section}`, '.tp-line'); say(!await stars(), `${at}the topic has its problems and no stars`)
  await go(`/algorithms/${p.slug}?lang=js`, '.alg-page .alg-stage'); if (w < 1000) await page.getByRole('button', { name: 'Code', exact: true }).first().click()
  say(!await stars() && !/couldn|can’t|went wrong/i.test(await words()), `${at}the question has no star and no complaint`)
  await page.getByRole('combobox', { name: 'Language', exact: true }).click(); const list = page.locator('.ant-select-dropdown:visible .ant-select-item-option'); await list.first().waitFor()
  const rows = await list.evaluateAll((l) => l.map((x) => [x.textContent.trim(), x.getAttribute('aria-disabled') === 'true' || x.classList.contains('ant-select-item-option-disabled')])), may = rows.filter(([, off]) => !off).map(([n]) => n)
  say(['Python', 'JavaScript', 'Java', 'C++'].every((n) => may.some((m) => m.startsWith(n))), `${at}to choose: ${may.join(', ')}; not yet: ${rows.filter(([, off]) => off).map(([n]) => n).join(', ') || 'none'}`)
  await page.keyboard.press('Escape')
  const box = page.locator('.alg-editor textarea'), status = page.locator('.alg-status'), langs = ['js', ...(may.some((m) => m.startsWith('TypeScript')) ? ['ts'] : []), ...(PYODIDE ? ['python'] : []), ...(COMPILERS ? ['java', 'cpp'] : [])]
  for (const lang of langs) {
    await go(`/algorithms/${p.slug}?lang=${lang}`, '.alg-page .alg-stage'); if (w < 1000) await page.getByRole('button', { name: 'Code', exact: true }).first().click()
    const before = posted.length
    for (const press of ['Run', 'Submit']) {
      await box.fill(withoutMarks(way.code[lang] ?? way.code.js).text); await box.blur(); await page.getByRole('button', { name: press, exact: true }).first().click()
      await page.waitForFunction(() => document.querySelector('.alg-status[data-kind]') && !/^(Waiting|Running|Loading|Compiling)/.test(document.querySelector('.alg-status').textContent), null, { timeout: 90000 }).catch(() => {})
      const got = await status.textContent(); say(press === 'Run' ? /^Right so far/.test(got) : got.startsWith(`Accepted All ${total} tests passed`), `${at}${lang}, ${press}: ${got}`)
    }
    const sent = posted.length - before; say(['java', 'cpp'].includes(lang) ? sent >= 2 : !sent, `${at}${lang}: ${sent} times to the compiler service, ${(await page.locator('.alg-where').allInnerTexts()).join(' ')}`)
  }
  if (w < 1000) await page.getByRole('button', { name: 'Question', exact: true }).first().click(); else await page.getByRole('tab', { name: 'My runs' }).click()
  await page.locator('.am-runs li').first().waitFor(); const mine = (await page.locator('.am-runs').first().innerText()).replace(/\s+/g, ' ')
  say(await page.locator('.am-runs li').count() === 2 && /until you leave the page/.test(mine) && !/Not saved/.test(mine), `${at}my runs: ${mine.slice(0, 200)}`)
  await go('/algorithms?view=history', '.am-history'); say(/can’t be kept right now/.test(await words()), `${at}the address of the history says that runs can’t be kept right now`)
  await go('/algorithms?view=starred', '.tp-hub'); say(/Stars can’t be kept right now/.test(await words()), `${at}the address of the stars says so too`)
  await go('/player', 'h1'); say(!/Not saved|went wrong/.test(await words()), `${at}the page of the player has nothing to complain about`)
  await go(`/algorithms/${p.slug}?lang=js`, '.alg-page .alg-stage'); const quiet = unknown.length; await page.waitForTimeout(8000)
  const often = Object.entries(unknown.reduce((n, x) => ({ ...n, [x]: (n[x] ?? 0) + 1 }), {})); say(unknown.length === quiet, `${at}no more questions to the server in 8 quiet seconds`)
  say(often.every(([, n]) => n <= loads), `${at}${loads} pages loaded, asked in vain: ${often.map(([x, n]) => `${x} ${n}`).join(', ') || 'nothing'}`)
  for (const e of new Set(page.errors.filter((x) => !/status of 404/.test(x)))) say(false, `${at}an error on the page: ${e}`)
  unknown.length = 0; await page.context().close()
}

if (!names.length && !oldOnly) {
  const p = all.find((x) => x.slug === 'pair-with-given-sum'), way = p.approaches.find((a) => a.time === 'O(n)')
  const page = await open(), at = `${BASE}/algorithms/${p.slug}`
  const editor = page.locator('.alg-editor textarea'), status = page.locator('.alg-status')
  const press = (name) => page.getByRole('button', { name, exact: true }).first().click()
  const ends = async (look, ms = 60000) => { try { await page.waitForFunction(([t]) => new RegExp(t).test(document.querySelector('.alg-status')?.textContent ?? ''), [look], { timeout: ms }); return true } catch { return false } }
  const put = async (code) => { await editor.fill(code) }
  const good = (lang) => withoutMarks(way.code[lang]).text
  const total = countTests(p)

  await page.goto(`${at}?lang=js`); await editor.waitFor()
  await put(good('js')); await press('Run')
  say(await ends('Right so far All 3 passed'), `JavaScript, Run: ${await status.textContent()}`)
  await press('Submit')
  say(await ends(`Accepted All ${total} tests passed`), `JavaScript, Submit: ${await status.textContent()}`)
  say(await page.evaluate((s) => !!JSON.parse(localStorage.getItem('algo-progress')).solved[s], p.slug), 'solved is kept in the browser')
  await put('function findPair(nums, target) {\n  return [0, 1]\n}'); await press('Submit')
  say(await ends('Wrong answer.*of .* tests passed'), `a wrong answer: ${await status.textContent()}`)
  say(/(Wanted|One right answer).*Got/s.test(await page.locator('.alg-detail').textContent()), 'it shows input, wanted and got')
  const list = await page.locator('.alg-test[data-status]').evaluateAll((els) => els.map((el) => el.dataset.status)), chosen = page.locator('.alg-test[aria-pressed=true]')
  say(list.length === total && await chosen.count() === 1 && await chosen.evaluate((el) => el === document.querySelector('.alg-test[data-status=wrong]')), `of all tests in their order the first that failed is open: ${list.filter((x) => x === 'wrong').length} wrong, ${list.filter((x) => x === 'right').length} right`)
  const inSight = (of) => of.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight })
  say(await inSight(chosen) && await inSight(page.locator('.alg-detail')), 'the first failed test is in sight without scrolling')

  // Both views: more about them in test-algorithm-desk.mjs
  const top = page.locator('.alg-page')
  say(await top.getAttribute('data-view') === 'desk' && await inSight(page.locator('.alg-editor')) && await inSight(page.getByRole('heading', { level: 1 })), 'title, question and editor are on one screen')
  await press('Reading view'); await page.waitForTimeout(200)
  say(await top.getAttribute('data-view') === 'read' && await page.locator('#solutions').isVisible(), 'the page to read has question, hints and solutions below each other')
  await press('Work side by side'); await page.waitForTimeout(200)
  say(/return \[0, 1\]/.test(await editor.inputValue()) && await page.locator('.alg-test[data-status]').count() === total, 'side by side keeps the code and the results')
  await put(withoutMarks(p.approaches[0].code.js).text); await press('Submit')
  say(await ends('Time limit|Accepted'), `the slow approach: ${await status.textContent()}`)
  await put('function findPair(nums, target) {\n  while (true) {}\n}'); await press('Run'); await page.waitForTimeout(500); await press('Stop')
  say(await ends('Stopped', 1500) && await page.locator('iframe[sandbox]').count() === 0, 'Stop ends it and takes the frame away')

  // What is typed and printed stays text.
  const evil = '<img src=x onerror="window.hit=1"><script>window.hit=1</script>'
  await put(`function findPair() { console.log(${JSON.stringify(evil)}); throw new Error(${JSON.stringify(evil)}) } // ${evil}`); await press('Run')
  await ends('tests passed|rror')
  say((await page.locator('.alg-detail').textContent()).includes(evil) && !(await page.evaluate(() => window.hit || document.querySelector('.alg-page img[src="x"]'))), 'HTML in code, prints and errors stays text')
  await page.evaluate(() => { const t = document.querySelector('.alg-editor textarea'); t.focus(); t.setSelectionRange(0, t.value.length); const d = new DataTransfer(); d.setData('text', 'x'.repeat(3e6)); t.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })) })
  say(/up to 20 KB/.test(await page.locator('.alg-where').textContent()), `3 MB pasted: ${await page.locator('.alg-where').textContent()}`)

  // Reset and back, drafts, languages
  await put('// mine'); await press('Reset'); await press('Bring mine back')
  say(await editor.inputValue() === '// mine', 'reset can be taken back')
  // No wait before leaving, in none of the three: the last letters count too
  await put('// typed, and gone'); await page.reload(); await editor.waitFor()
  say(await editor.inputValue() === '// typed, and gone', 'the code is there again after a reload')
  await put('// mine'); await page.getByRole('link', { name: 'Hash maps', exact: true }).first().click(); await page.waitForURL(/problems\/hashing/); await page.goBack(); await editor.waitFor()
  say(await editor.inputValue() === '// mine', 'and after a look at the topic')
  const speak = async (name) => { await page.getByRole('combobox', { name: 'Language', exact: true }).click(); await page.locator('.ant-select-dropdown:visible .ant-select-item-option', { hasText: new RegExp(`^${name}$`) }).click() }
  await speak('Java')
  say(/class Solution/.test(await editor.inputValue()) && page.url().includes('lang=java'), 'another language brings its own empty solution and changes the address')

  // Editor keys
  await speak('JavaScript')
  await put(''); await editor.click()
  await page.keyboard.type('function a() {'); await page.keyboard.press('Enter'); await page.keyboard.type('b(1')
  const typed = await editor.inputValue()
  say(typed === 'function a() {\n  b(1)\n}', `brackets and indents while typing: ${JSON.stringify(typed)}`)
  await page.keyboard.press('Control+/')
  say((await editor.inputValue()).includes('// b(1)'), 'Ctrl+/ makes a comment')
  await page.keyboard.press('Control+z')
  say(await editor.inputValue() === typed, 'and undo takes it back')
  await page.keyboard.press('Escape'); await page.keyboard.press('Tab')
  say(await page.evaluate(() => document.activeElement.tagName !== 'TEXTAREA'), 'Escape, then Tab leaves the editor')

  // Own tests
  await press('Add a test of your own')
  const own = page.locator('.alg-own')
  await own.getByLabel('Numbers').fill('1, 2, x7'); await own.getByRole('button', { name: 'Add', exact: true }).click()
  say(/value 3.*x7.*not a whole number/.test(await own.getByRole('alert').textContent()), `a wrong input: ${await own.getByRole('alert').textContent()}`)
  await own.getByLabel('Numbers').fill('alert(1)'); await own.getByRole('button', { name: 'Add', exact: true }).click()
  say(await own.getByRole('alert').count() === 1, `code as input: ${await own.getByRole('alert').textContent()}`)
  await own.getByLabel('Numbers').fill('5, 6, 7'); await own.getByLabel('Target').fill('13'); await own.getByRole('button', { name: 'Add', exact: true }).click()
  await put(good('js')); await press('Run')
  say(await ends('Right so far All 4 passed'), `with an own test: ${await status.textContent()}`)

  // Hints, solutions and drawing on the page to read
  await press('Reading view'); await page.waitForTimeout(200)
  for (const n of [1, 2]) await page.getByRole('button', { name: new RegExp(`^Hint ${n}`) }).click()
  say(await page.locator('.alg-hints li[data-open]').count() === 2, 'hints open one after the other')
  await page.getByRole('tab', { name: way.name }).click()
  say(page.url().includes(`way=${way.id}`), 'an approach has its own address')
  const bench = page.locator('.alg-bench'), count = () => bench.locator('.alg-count').textContent()
  await bench.getByRole('button', { name: 'Step forward' }).click()
  say((await count()).startsWith('2 /') && await bench.locator('.alg-right [data-lit]').count() > 0, 'a step forward, its lines are lit')
  await page.evaluate(() => { document.activeElement.blur(); document.querySelector('.alg-bench').scrollIntoView({ block: 'center' }) }); await page.waitForTimeout(300)
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowLeft')
  say((await count()).startsWith('3 /'), 'the arrow keys step')
  await bench.getByLabel('Numbers').fill('3, 9, 4'); await bench.getByLabel('Target').fill('7'); await bench.getByRole('button', { name: 'Show this' }).click()
  await bench.getByRole('slider', { name: 'Step', exact: true }).focus(); await page.keyboard.press('End')
  say((await bench.locator('.alg-answer').textContent()) === 'Answer [0, 2]', `the drawing takes an own input: ${await bench.locator('.alg-answer').textContent()}`)
  await bench.getByLabel('Numbers').fill('1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12'); await bench.getByRole('button', { name: 'Show this' }).click()
  say(/at most 10 fit/.test(await bench.getByRole('alert').textContent()), `too much for the drawing: ${await bench.getByRole('alert').textContent()}`)
  await bench.getByRole('button', { name: 'Random' }).click()
  await press('Read all steps as text')
  say(await page.locator('.alg-steps button').count() === 5, 'the question can be read as text')
  const [file] = await Promise.all([page.waitForEvent('download'), bench.getByRole('button', { name: 'Download' }).click()])
  say(/\.js$/.test(file.suggestedFilename()), `download: ${file.suggestedFilename()}`)
  await bench.getByRole('button', { name: 'Copy' }).click()
  say((await page.evaluate(() => navigator.clipboard.readText())).replaceAll('\r', '') === good('js'), 'copy gives the code without marks')
  await bench.getByRole('button', { name: 'Open in the editor' }).click(); await page.waitForTimeout(300)
  say(await editor.inputValue() === good('js'), 'a solution goes into the editor')
  say(!page.asked.includes('pyodide'), 'Python was not downloaded until now')

  // A link brings the approach and the language, never code.
  await page.goto(`${at}?way=${way.id}&lang=cpp&code=alert(1)`); await editor.waitFor({ state: 'attached' })
  const named = page.locator('.alg-choose [role=tab][aria-selected=true], .alg-ways [role=tab][aria-selected=true]')
  await named.first().waitFor(); say((await named.first().textContent()).startsWith(way.name) && await page.locator('.alg-given .alg-code, #solutions .alg-code').first().isVisible() && !(await editor.inputValue()).includes('alert'), 'a link opens the solution with its approach and language, and carries no code')

  // The compiler service
  if (COMPILERS) for (const lang of ['java', 'cpp']) {
    service = 'compile'
    await page.goto(`${at}?lang=${lang}`); await editor.waitFor(); await put(good(lang)); posted.length = 0; await press('Submit')
    // The stand-in may be too slow to compile in time when this machine has much to do, which says nothing about the page
    for (let n = 0; n < 3; n++) {
      await page.waitForSelector('.alg-status[data-kind]', { timeout: 60000 }).catch(() => {})
      if (!/(does|did) not answer|before the first test began/.test(await status.textContent())) break
      console.log(`      ${lang}: the stand-in was too slow, asked again`); posted.length = 0; await press('Submit')
    }
    say(await ends(`Accepted All ${total} tests passed`) && posted.length === 1, `${lang}: ${await status.textContent()} (${posted.length} request, ${posted[0]?.code.length} letters)`)
    await put(good(lang).replace(';', '')); await press('Run')
    say(await ends('does not compile in line \\d+'), `${lang}, a missing semicolon: ${await status.textContent()}`)
    say(await page.locator('.alg-editor [data-err]').count() === 1, `${lang}: the line is marked`)
    await put(good(lang).replace(/(findPair\([^)]*\)\s*\{)/, '$1 for (int i = 0; ; i = 1 - i) if (i > 1) break;')); await press('Run')
    say(await ends('Time limit exceeded', 90000) && /It took longer than/.test(await page.locator('.alg-detail').textContent()), `${lang}, an endless loop: ${await page.locator('.alg-detail').textContent()}`)
    // A solution that prints a lot must not cost any answers.
    await put(good(lang).replace(/(findPair\([^)]*\)\s*\{)/, lang === 'java' ? '$1 for (int i = 0; i < 500; i++) System.out.println("step " + i);' : '$1 for (int i = 0; i < 500; i++) { cout << "step " << i << endl; printf("more\\n"); }').replace(/^/, lang === 'java' ? '' : '#include <cstdio>\n#include <iostream>\n')); await press('Submit')
    say(await ends(`Accepted All ${total} tests passed`), `${lang}, a solution that prints a lot: ${await status.textContent()}`)
    await page.locator('.alg-test').first().click()
    say(/Printed.*step 0[\s\S]*more letters/.test(await page.locator('.alg-detail').textContent()), `${lang}, its prints: ${(await page.locator('.alg-detail').textContent()).slice(-160)}`)
    // Wrong only where the answer is too long to be printed.
    const primes = all.find((x) => x.slug === 'all-primes-up-to-n')
    await page.goto(`${BASE}/algorithms/${primes.slug}?lang=${lang}`); await editor.waitFor()
    await put(withoutMarks(primes.approaches.at(-1).code[lang]).text.replace(/(primesUpTo\([^)]*\)\s*\{)/, '$1 if (n > 2000) n /= 2;')); await press('Submit')
    const wrong = await ends('Wrong answer.*of .* tests passed')
    // A hidden test shows what came out of it once a solution was opened and it has run again. The page remembers that for the second language
    const closed = page.locator('.alg-detail').getByRole('button', { name: 'Open a solution' })
    if (lang === 'java') { await closed.click(); await press('My code'); await press('Submit') } else say(!await closed.count(), `${lang}, the solution was opened before, so nothing is hidden any more`)
    say(wrong && await ends('Wrong answer.*of .* tests passed') && /A different answer, too long to show here/.test(await page.locator('.alg-detail').textContent()), `${lang}, a long wrong answer: ${await status.textContent()} ${(await page.locator('.alg-detail').textContent()).slice(-90)}`)
  }
  for (const [is, text] of [[500, 'Not run The server did not answer properly'], [429, 'Not run You have used your runs for now\\. Try again in 38 seconds\\.'], [503, 'having a rest. The next try is possible in 2 minutes.$'], ['dead', 'does not answer right now|The server did not answer'], ['silent', 'does not answer right now']]) {
    service = is
    await page.goto(`${at}?lang=cpp`); await editor.waitFor(); await put(good('cpp')); await press('Run')
    say(await ends(text, 40000), `the service says ${is}: ${await status.textContent()}`)
  }
  say(await page.getByText('are sent to an outside service').count() === 1, 'it says beside the button that the code is sent away')

  if (PYODIDE) {
    await page.goto(`${at}?lang=python`); await editor.waitFor()
    await put(good('python')); await press('Submit')
    say(await ends(`Accepted All ${total} tests passed`), `Python: ${await status.textContent()}`)
    await put('def find_pair(nums, target):\n    while True:\n        pass'); await press('Run')
    say(await ends('Time limit exceeded'), `Python, endless loop: ${await page.locator('.alg-detail').textContent()}`)
    await page.getByRole('link', { name: 'Hash maps', exact: true }).first().click(); await page.waitForTimeout(600)
    say(page.workers().length === 0, `${page.workers().length} workers left after leaving the page`)
  }
  for (const e of page.errors) say(false, `an error on the page: ${e}`)
  await page.context().close()

  // A phone: what is typed breaks into lines at the same places as the colours under it
  const phone = await open({ w: 360, h: 640, touch: true })
  await phone.goto(`${at}?lang=js`); await phone.getByRole('button', { name: 'Code', exact: true }).click()
  const long = p.approaches.map((a) => withoutMarks(a.code.java).text).join('\n') + `\n// ${'word '.repeat(40)}\n${'x'.repeat(130)}\n    y`
  await phone.locator('.alg-editor textarea').fill(long)
  const [field, colours, sideways] = await phone.evaluate(() => { const t = document.querySelector('.alg-editor textarea'), pre = document.querySelector('.alg-editor pre'), box = document.querySelector('.alg-editor'); t.style.height = '10px'; const h = t.scrollHeight; t.style.height = ''; return [h, pre.scrollHeight, box.scrollWidth - box.clientWidth] })
  say(Math.abs(field - colours) < 2 && !sideways, `long lines on a phone: the field is ${field} px high, the colours ${colours} px, nothing to push sideways`)
  const up = phone.locator('button.fixed[aria-label="Back to top"]'), bar = phone.locator('#solutions .alg-controls')
  await phone.goto(`${BASE}/algorithms/shortest-path-in-a-weighted-graph`); await phone.waitForSelector('#solutions .alg-stage')
  await phone.evaluate(() => document.querySelector('#solutions .alg-ground').scrollIntoView({ block: 'start' })); await phone.waitForTimeout(400)
  const [low, under] = await bar.evaluate((el) => { const r = el.getBoundingClientRect(), v = document.querySelector('#solutions .alg-vars').getBoundingClientRect(); return [Math.round(innerHeight - r.bottom), Math.round(r.top - v.bottom)] })
  say(low >= 0 && under >= 0 && !(low < 60 && await up.isVisible()), `360 by 640: the bar of the player ends ${low} px above the edge, the values ${under} px above the bar, nothing lies on it`)
  await phone.context().close()

  // The overview: the topics first, lessons and problems as views of their own
  const hub = await open()
  await hub.goto(`${BASE}/algorithms`); await hub.waitForSelector('.tp-hub-topic')
  const topics = await hub.locator('.tp-hub-topic').count(), counted = (await hub.locator('.tp-hub-topic .tp-hub-count').allTextContents()).reduce((n, t) => n + parseInt(t), 0), height = await hub.evaluate(() => innerHeight)
  const starts = await hub.locator('.tp-hub-shelf h2').evaluateAll((l) => l.map((h) => Math.round(h.getBoundingClientRect().top)))
  const places = all.reduce((n, x) => n + sectionsOf(x).length, 0) // a problem counts in every topic it belongs to, as on the pages of the topics
  say(topics === new Set(all.map((x) => x.section)).size && counted === places, `${topics} topics, ${all.length} problems in ${counted} places`)
  say(starts.every((y) => y < height), `all ${starts.length} families begin on the first screen (${starts.join(', ')} of ${height} px)`)
  await hub.getByLabel('Search topics, lessons and problems').fill('prefix sums'); await hub.waitForSelector('.tp-hub-hit')
  say(await hub.locator('.tp-hub-hit').first().getAttribute('href') === '/algorithms/problems/arrays?part=prefix-sums', 'the search finds a part of a topic first')
  await hub.goto(`${BASE}/algorithms?kind=trees#lessons`); await hub.waitForSelector('#lessons [data-stay]')
  const lessons = await hub.locator('#lessons [data-stay]').count()
  say(lessons > 0 && lessons === +(/, (\d+) lessons?$/.exec(await hub.locator('#lessons [aria-selected="true"], #lessons [aria-checked="true"]').getAttribute('aria-label')) ?? [])[1], `an old address leads to the ${lessons} lessons on trees`)
  await hub.goto(`${BASE}/algorithms#problems`); await hub.waitForSelector('.as-list .tp-line')
  await hub.locator('.as-levels button', { hasText: /^Hard/ }).click(); await hub.waitForFunction(() => /level=hard/.test(location.search))
  // The problems stand on pages of 25.
  const found = hub.locator('.as-list .tp-line'), number = async () => Number((await hub.locator('.as-total b').textContent()).replace(/\D/g, '')), wanted = all.filter((x) => x.level === 'hard').length
  await hub.waitForTimeout(300)
  const hard = await number(), others = (await found.allTextContents()).filter((t) => !/hard/i.test(t)).length
  say(hard === wanted && !others, `the filter leaves ${hard} hard ones${others ? `, ${others} of them not hard` : ''}`)
  // The way back from a problem leads to the same list, and so does the address.
  await hub.getByLabel('Search topics, lessons and problems').fill('tree'); await hub.waitForTimeout(900)
  const left = await number(), where = hub.url()
  await hub.locator('.as-list .tp-line a').first().click(); await hub.waitForSelector('.alg-editor')
  await hub.goBack(); await hub.waitForSelector('.as-list .tp-line')
  say(left > 0 && left < hard && hub.url() === where && /level=hard/.test(where) && /q=tree/.test(where) && await number() === left, `search and level are in the address (${where.split('?')[1]}): ${left} problems, and as many after the way back`)
  // Somebody who opens a hit while the address still waits for the end of the typing gets there, and Back finds the search.
  const thrown = []
  for (const wait of [0, 150, 300, 450]) {
    await hub.goto(`${BASE}/algorithms`); await hub.getByLabel('Search topics, lessons and problems').fill('tree')
    await hub.waitForFunction(() => /tree/i.test(document.querySelector('.as-list .tp-line')?.textContent || '')); await hub.waitForTimeout(wait)
    await hub.locator('.as-list .tp-line a').first().click(); await hub.waitForTimeout(1500)
    const opened = !new URL(hub.url()).pathname.endsWith('/algorithms'); if (opened) { await hub.goBack(); await hub.waitForTimeout(400) }
    if (!opened || !/q=tree/.test(hub.url())) thrown.push(`${wait} ms: ${opened ? 'Back forgot the search' : 'led back to the list'}`)
  }
  say(!thrown.length, `a hit opened right after typing opens, and Back finds the search ${thrown.join(', ')}`)
  for (const e of hub.errors) say(false, `an error on the overview: ${e}`)
  await hub.context().close()

  // Plays by itself, once, as soon as it is in view (it stands below the question), and stands still for those who want that.
  const calm = await open(), lively = await open({ still: false })
  for (const x of [calm, lively]) { await x.goto(at); await x.waitForSelector('.alg-question .alg-stage'); await x.evaluate(() => document.querySelector('.alg-question .alg-stage').scrollIntoView({ block: 'center' })); await x.waitForTimeout(6500) }
  const step = (x) => x.locator('.alg-question .alg-count').textContent()
  say((await step(calm)).startsWith('1 /'), `with less motion the question stands still: ${await step(calm)}`)
  say(!(await step(lively)).startsWith('1 /'), `otherwise it plays: ${await step(lively)}`)
  await lively.goto(`${BASE}/algorithms/constructor`); await lively.waitForTimeout(1200)
  say(await lively.locator('.alg-page').count() === 0 && lively.errors.every((e) => /status of 404/.test(e)), `an unknown address: ${await lively.locator('h1').textContent()}`)
}
await browser.close()
if (COMPILERS) say(!tooLoud, `${tooLoud} programs printed more than ${KEPT} letters`)
console.log(bad ? `\n${bad} thing(s) to mend.` : `All right. ${panelOnly ? 'The overview' : `${problems.length} pages${handed ? `, our solution handed in ${handed} times` : ''}`}.`)
process.exit(bad ? 1 : 0)
