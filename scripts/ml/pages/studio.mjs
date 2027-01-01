// /ml/studio: every way in, every part of the sentence, every place, and everything one takes along.
import { appendFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { crc32, deflateRawSync, gzipSync } from 'node:zlib'
import { runModel } from '../../../src/ml/core/run.js'
import { loadSet, sets } from '../../../src/ml/data/index.js'
import { read as readRows } from '../../../src/ml/data/reading.js'
import { LIMITS } from '../../../src/ml/data/limits.js'
import { MODELS } from '../../../src/ml/list.js'
import { num } from '../../../src/ml/stage/fmt.js'
import { modelsOnCard } from '../../../src/ml/ui/studio/advice.js'
import { secondsOn, settingsOn } from '../../../src/ml/ui/studio/measured.js'
import { endingOf } from '../../../src/ml/ui/studio/ending.js'
import { leftWords } from '../../../src/ml/ui/flow/fmt.js'
import { onlyMeasured } from '../../../src/ml/ui/run/revive.js'
import { BASE, SIZES, look, open as openPage, pressAll, quiet, say, shot } from './kit.mjs'
import { rightAfter, standIn } from './server.mjs'

let last = null // the page a test was on when it stopped
const open = async (...a) => { last = await openPage(...a); if (process.env.SLOW) await (await last.page.context().newCDPSession(last.page)).send('Emulation.setCPUThrottlingRate', { rate: +process.env.SLOW }); return last } // SLOW=6: as on a computer that is so many times slower
const AT = '/ml/studio', TOWNS = ['North', 'South', 'East']
const flats = (n, sep = ',', point = '.') => ['size', 'rooms', 'town', 'price'].join(sep) + '\n' + Array.from({ length: n }, (_, i) => [`${40 + (i * 7) % 60}${point}5`, 1 + (i % 5), TOWNS[i % 3], (40 + (i * 7) % 60) * 3000 + (i % 3) * 9000 + (i % 7) * 400].join(sep)).join('\n')
const wide = (n, d) => [Array.from({ length: d }, (_, j) => `c${j}`).join(',') + ',answer', ...Array.from({ length: n }, (_, i) => `${Array.from({ length: d }, (_, j) => ((i * 31 + j * 17) % 97) / 10).join(',')},${i % 2 ? 'yes' : 'no'}`)].join('\n')
const as = (text, name = 'flats.csv') => ({ name, mimeType: 'text/csv', buffer: Buffer.from(text) })

const sentence = (p) => p.locator('.mlst-sentence').innerText()
/** Reads until it is as it should be: on a busy machine the page is later, not wrong. */
const soon = async (read, ok, ms = 20000) => { const end = Date.now() + ms; for (;;) { const now = await read().catch((e) => `nothing: ${e.message.slice(0, 80)}`); if (ok(now) || Date.now() > end) return now; await new Promise((r) => setTimeout(r, 80)) } }
const says = async (p, want, text) => { const now = await soon(() => sentence(p), (t) => want.test(t)); return say(want.test(now), text, now) }
const ready = (p) => p.locator('[data-train]:not([disabled])').waitFor({ timeout: 40000 })
const part = async (p, name) => { const b = p.locator(`[data-part="${name}"]`); if (await b.getAttribute('aria-expanded') !== 'true') await b.click(); await p.locator(`[data-part="${name}"][aria-expanded="true"]`).waitFor(); await p.locator('#mlst-open').waitFor(); await p.waitForTimeout(350) }
const place = (p, name) => p.locator('#mlst-open').getByRole('radio', { name: new RegExp(`^${name}`) }).click({ timeout: 10000 })
const give = async (p, file) => { await p.locator('.mlst-drop input[type=file]').setInputFiles(file) }
const train = async (p) => { await p.locator('[data-train]').click(); await p.locator('#mlst-open').waitFor({ state: 'detached' }); await p.locator('.mlst-running').waitFor() } // the open part folds when the run begins
const result = (p, timeout = 90000) => p.locator('#mlst-good').waitFor({ timeout })
const save = async (p, name, dir) => { const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name }).click()]), at = join(dir, d.suggestedFilename()); await d.saveAs(at); return at }
const answer = async (p) => { await p.waitForFunction(() => !/^\s*–?\s*$/.test(document.querySelector('.mlst-said')?.innerText ?? ''), null, { timeout: 20000 }).catch(() => {}); return p.locator('.mlst-said').innerText() }
const pick = async (p, field, text) => { const item = p.locator('.ant-select-dropdown:visible .ant-select-item', { hasText: text }).first(); for (let i = 0; i < 4 && !await item.isVisible(); i++) { await field.click(); await item.waitFor({ timeout: 6000 }).catch(() => {}) } await item.click(); await p.waitForTimeout(400) }
const through = (p) => p.evaluate(async () => { for (let y = scrollY; y < document.documentElement.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)) } })

/** What lies on the button in the strip, once everything that fades has faded. Its right half is the corner of the button back to the top. */
const onTrain = async () => {
  const find = () => { const e = document.querySelector('.mlst-bottom .mlst-go'); return e?.checkVisibility() ? e : null }
  if (!find()) return null
  await Promise.all([find().closest('.mlst-bottom'), document.querySelector('[aria-label="Back to top"]')].flatMap((e) => e?.getAnimations() ?? []).map((a) => a.finished.catch(() => {})))
  const go = find(); if (!go) return null // gone in the meantime
  const r = go.getBoundingClientRect(), out = r.left < 0 || r.right > innerWidth || r.bottom > innerHeight ? [`Train is not whole in the window at ${Math.round(scrollY)}`] : []
  for (const q of [0.5, 0.7, 0.9]) { const e = document.elementFromPoint(r.left + r.width * q, r.top + r.height / 2); if (!go.contains(e)) out.push(`“${e?.closest('button, a')?.getAttribute('aria-label') ?? e?.tagName}” lies on Train at ${Math.round(scrollY)}`) }
  return out
}
/** The button at the lower edge of a phone: a solid strip, only over the open part, never over the training or what follows, and nothing over it. */
async function strip(on, when) {
  const wrong = await on.page.evaluate(async () => {
    const all = [], wait = (ms) => new Promise((r) => setTimeout(r, ms))
    const at = async (y) => {
      const out = []
      const bar = document.querySelector('.mlst-bottom')
      if (!bar || getComputedStyle(bar).display === 'none') return out
      await Promise.all(bar.getAnimations().map((a) => a.finished.catch(() => {})))
      const r = bar.getBoundingClientRect(), s = getComputedStyle(bar), sheet = document.querySelector('#mlst-open')
      if (innerWidth >= 760 && innerHeight >= 500) out.push(`there at ${y}`)
      if (Math.round(r.left) !== 0 || Math.round(r.right) !== innerWidth || Math.round(r.bottom) !== innerHeight || !/^rgb\(/.test(s.backgroundColor)) out.push(`not a solid edge at ${y}`)
      for (const [x, t] of [[6, r.top + 6], [innerWidth - 6, r.top + 6], [innerWidth / 2, r.top + 20], [6, r.bottom - 4], [innerWidth - 6, r.bottom - 4]]) {
        const under = document.elementsFromPoint(x, t).filter((e) => !bar.contains(e) && !sheet?.contains(e) && e.matches('h1, h2, h3, button, a, canvas, svg, img, input, [role="slider"]'))
        if (under.length) out.push(`over ${under[0].tagName} at ${y}`)
      }
      return out
    }
    for (let y = 0; y < document.documentElement.scrollHeight; y += 400) {
      scrollTo(0, y); await wait(90)
      if ((await at(y)).length) { await wait(600); all.push(...await at(y)) } // it hides a moment after a jump, on a busy machine later
    }
    scrollTo(0, 0); return [...new Set(all)]
  })
  say(!wrong.length, `${on.name}, ${when}: the button at the edge covers nothing else`, wrong.slice(0, 4).join(' | '))
  const jumps = [], turns = [], { width, height } = on.page.viewportSize(), end = await on.page.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < end; y += 400) { await on.page.evaluate((to) => scrollTo({ top: to, behavior: 'instant' }), y); await on.page.waitForTimeout(120); jumps.push(await on.page.evaluate(onTrain)) } // one scroll and no more, as with a key
  await on.page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await on.page.mouse.move(width / 2, height / 2)
  for (let y = 0; y < end; y += 300) { await on.page.mouse.wheel(0, 300); await on.page.waitForTimeout(120); turns.push(await on.page.evaluate(onTrain)) }
  for (const [how, all] of [['a jump', jumps], ['the wheel', turns]]) if (all.some(Boolean)) say(!all.flat().some(Boolean), `${on.name}, ${when}: nothing lies on Train at the edge after ${how}`, [...new Set(all.flat().filter(Boolean))].slice(0, 3).join(' | '))
  await on.page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
}

/* ── The ways in ── */
async function waysIn() {
  const on = await open(AT), { page: p } = on
  const first = await p.evaluate(() => [...document.querySelectorAll('.mlst-drop, .mlst-samples, .mlst-path')].map((e) => Math.round(e.getBoundingClientRect().bottom)))
  say(first.length === 3 && first.every((b) => b <= 768), `${AT}: the first screen has all ways in and what will happen`, String(first))
  await shot(on, 'studio-empty')

  // a sample is two presses
  await p.locator('.mlst-sample', { hasText: 'Palmer penguins' }).click(); await ready(p)
  await says(p, /Palmer penguins and predict species from 4 columns with .+ in this browser/, `${AT}: a sample makes the whole sentence`)
  await train(p); await result(p); say(p.url().includes('set=penguins'), `${AT}: the sample stands in the address`); quiet(on, 'two presses')
  const credit = await p.locator('.mlst-take .ml-credit').evaluate((e) => ({ text: e.innerText, links: e.querySelectorAll('a[href^="https://"]').length }))
  const dir = mkdtempSync(join(tmpdir(), 'studio-')); try { const saved = JSON.parse(readFileSync(await save(p, 'Download the model', dir), 'utf8')); say(credit.links === 2 && /licence CC0/.test(credit.text) && /Licence: CC0/.test(saved.data), `${AT}: a trained model names the source of its sample, on the page and in the file`, credit.text) } finally { rmSync(dir, { recursive: true, force: true }) }
  await p.evaluate(() => scrollTo(0, 0)); await part(p, 'data'); say(await p.locator('#mlst-open .ml-credit a[href^="https://"]').count() === 2, `${AT}: so does the table of a sample`); await p.getByRole('button', { name: 'Another table' }).click()

  // pasted, and dropped anywhere
  await p.getByRole('button', { name: 'Paste a table' }).click(); await p.locator('.mlst-paste textarea').fill(flats(40)); await p.getByRole('button', { name: 'Read this table' }).click(); await ready(p)
  await says(p, /Pasted table and predict price from 3 columns/, `${AT}: a pasted table is understood`)
  const drop = (text, name) => p.evaluate(([text, name]) => { const d = new DataTransfer(); d.items.add(new File([text], name, { type: 'text/csv' })); for (const type of ['dragenter', 'dragover', 'drop']) window.dispatchEvent(Object.assign(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: d }))) }, [text, name])
  await drop(flats(50, ';', ','), 'homes.csv'); await p.waitForFunction(() => /homes/.test(document.querySelector('.mlst-sentence')?.innerText), null, { timeout: 20000 }).catch(() => {}); await ready(p)
  await says(p, /homes and predict price from 3 columns/, `${AT}: a file dropped on the page replaces the table, with semicolons and decimal commas`)
  say(/decimal sign is a comma/i.test(await p.locator('#mlst-open').innerText()), `${AT}: what was odd about it is said`); say(/sends these columns to our server\. They are deleted/.test(await p.locator('#mlst-open').innerText()), `${AT}: saving says before the press that it sends the table`)
  await p.evaluate((text) => { const d = new DataTransfer(); d.setData('text/plain', text); document.body.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, clipboardData: d })) }, flats(30, '\t'))
  await p.waitForFunction(() => /Pasted/.test(document.querySelector('.mlst-sentence')?.innerText), null, { timeout: 20000 }).catch(() => {}); await says(p, /Pasted table/, `${AT}: cells pasted anywhere on the page are read`); await ready(p); quiet(on, 'ways in')
  await p.getByRole('button', { name: 'Another table' }).click()

  // files that can't be a table
  for (const [name, text, want] of [['empty.csv', '', /nothing in here/i], ['page.html', '<!doctype html><html><body>hello</body></html>', /web page/i], ['names.csv', 'a,b,c\n', /no rows/i], ['broken.json', '{"a": [1, 2', /./]]) {
    await give(p, as(text, name)); await p.locator('.mlf-trouble').waitFor({ timeout: 20000 }).catch(() => {})
    const words = await p.locator('.mlf-trouble').innerText().catch(() => '')
    say(want.test(words) && !/undefined|Error|TypeError/.test(words) && await p.locator('.mlst-drop').isVisible(), `${AT}: ${name} is refused in plain words`, words.replaceAll('\n', ' ').slice(0, 160))
  }
  quiet(on, 'files that are no table')
  await give(p, as(wide(60, 300), 'wide.csv')); await ready(p)
  const cells = await p.locator('.mlst-table [role="columnheader"], .mlst-th').count()
  say(/from 300 columns/.test(await sentence(p)) && cells > 3 && cells < 40, `${AT}: 300 columns, and only those in view are drawn`, `${await sentence(p)}, ${cells} heads`)
  await part(p, 'columns'); await p.getByLabel('Search the columns').fill('c29'); await p.waitForTimeout(300)
  say(await p.locator('#mlst-open .mlst-tile').count() === 11, `${AT}: the columns can be searched`, String(await p.locator('#mlst-open .mlst-tile').count()))
  await p.getByRole('button', { name: 'Leave these out' }).click(); await says(p, /from 289 columns/, `${AT}: and left out together`)
  await train(p); await result(p); quiet(on, '300 columns')
  await on.close()
}

/* ── Every part of the sentence ── */
async function parts() {
  const on = await open(AT), { page: p } = on
  const gaps = flats(90).split('\n').map((l, i) => (i % 9 === 4 ? l.replace(/^[^,]*/, '') : l)).join('\n')
  await give(p, as(gaps)); await ready(p); await part(p, 'data')
  say(/missing/.test(await p.locator('.mlst-th').first().innerText()), `${AT}: the number of missing values stands over the column`)
  const reads = (t, to) => t.split('\n').some((l) => l.trim().startsWith(to) || /^Left out/.test(l))
  const kind = async (name, to) => { await p.locator('.mlst-th', { hasText: name }).locator('button').click(); const box = p.locator('.mlst-about:visible'); await box.waitFor(); await pick(p, box.locator('.ant-select'), to); await p.keyboard.press('Escape'); await box.waitFor({ state: 'hidden' }); return soon(() => p.locator('.mlst-th', { hasText: name }).innerText(), (t) => reads(t, to)) }
  for (const [name, to] of [['rooms', 'Category'], ['rooms', 'Number'], ['town', 'Text'], ['town', 'Category'], ['size', 'Name of the row'], ['size', 'Number']]) { const now = await kind(name, to); say(reads(now, to), `${AT}: ${name} read as ${to}`, now.replaceAll('\n', ' ').slice(0, 160)) }
  quiet(on, 'kinds of a column')
  await p.getByRole('button', { name: 'Show as pictures' }).click(); await p.locator('.mla').first().waitFor({ timeout: 20000 }); say(true, `${AT}: the table as pictures`)
  await p.getByRole('button', { name: 'Hide the pictures' }).click()
  await p.getByRole('button', { name: 'Read it differently' }).click()
  const how = p.locator('#mlst-open > .mlst-choices .ant-select')
  for (const [first, rows, text] of [['Data already', /91 rows/, 'the first row can be data'], ['Names of the columns', /90 rows/, 'and names again']]) { await pick(p, how.nth(2), first); const head = await soon(() => p.locator('#mlst-open header').innerText(), (t) => rows.test(t)); say(rows.test(head), `${AT}: ${text}`, head) }

  await part(p, 'question'); await p.getByRole('radio', { name: /town/ }).click(); await says(p, /predict town from/, `${AT}: another answer`)
  for (const [name, want] of [['Find groups', /find groups by/], ['Make fewer columns', /make fewer columns out of/], ['Find unusual rows', /find unusual rows by/], ['Predict a number', /predict (price|size|rooms) from/], ['Predict a category', /predict town from/]]) {
    await p.locator('#mlst-open').getByText(name, { exact: true }).click(); await says(p, want, `${AT}: ${name}`)
  }
  await p.getByRole('radio', { name: /^price/ }).click()
  await part(p, 'columns'); await p.getByRole('checkbox', { name: /town/ }).click(); await says(p, /from 2 columns/, `${AT}: a column less`); await p.getByRole('checkbox', { name: /town/ }).click()
  await p.getByRole('button', { name: 'Use none' }).click(); say(await p.locator('[data-train]').isDisabled(), `${AT}: without a column nothing can be trained`); await p.getByRole('button', { name: 'Use all' }).click()
  const choices = p.locator('#mlst-open .mlst-choices .ant-select')
  say(await choices.count() === 3, `${AT}: gaps, categories and sizes have their choices`, String(await choices.count()))
  await pick(p, choices.nth(0), 'average'); await pick(p, choices.nth(1), 'One column'); await pick(p, choices.nth(2), 'Between 0 and 1'); quiet(on, 'columns')

  await part(p, 'model'); await p.getByRole('button', { name: /^All \d+ models/ }).click(); await p.getByLabel('Search models').fill('ridge'); await p.waitForTimeout(250)
  await p.locator('.mlst-modelrow', { hasText: /^Ridge regression/ }).click(); await ready(p); await says(p, /with Ridge regression/, `${AT}: a model found by its name`)
  await p.getByLabel('Search models').fill(''); const no = p.locator('.mlst-modelrow[aria-disabled]'); say(await no.count() > 3 && (await no.first().innerText()).length > 25, `${AT}: models that can't take the table say why`, await no.first().innerText())
  await p.getByRole('button', { name: 'Show fewer models' }).click()
  const number = p.locator('.mlst-params .ant-input-number-input').first()
  if (await number.count()) { await number.fill('3'); await number.press('Enter') }
  await p.getByRole('button', { name: 'Find good settings for me' }).click(); await p.getByRole('button', { name: 'Start the search' }).click()
  await p.getByRole('button', { name: 'Search again' }).waitFor({ timeout: 90000 }); say(await p.locator('.mlst-try[data-best]').count() === 1 && await p.locator('.mlst-try:not([data-empty])').count() > 3, `${AT}: the search marks the best of its tries`, String(await p.locator('.mlst-try:not([data-empty])').count()))
  await p.locator('button.mlst-try').first().click(); await p.getByRole('button', { name: 'Back to my settings' }).click(); quiet(on, 'search for settings'); await shot(on, 'studio-search')
  await p.getByRole('button', { name: 'Search again' }).click(); await p.getByRole('button', { name: 'Stop the search' }).click().catch(() => {}); await p.getByRole('button', { name: 'Search again' }).waitFor({ timeout: 30000 })
  await pressAll(on, { scope: '#mlst-open', skip: /Train|Fold it away|Another table/ })
  await train(p); await result(p); quiet(on, 'after all parts')
  await on.close()
}

/* ── What comes after the training, and everything one takes along ── */
async function after() {
  const dir = mkdtempSync(join(tmpdir(), 'studio-')), on = await open(AT), { page: p } = on
  try {
    const risky = flats(80).replace('town', '=town, "odd"').split('\n').map((l, i) => (i ? l : l.replace('=town, "odd"', '"=town, ""odd"""'))).join('\n')
    await give(p, as(risky)); await ready(p); await train(p)
    const gap = await p.waitForTimeout(900).then(() => p.evaluate(() => { const h = document.querySelector('#mlst-run-name').getBoundingClientRect(), s = document.querySelector('.mlst-sentence').getBoundingClientRect(); return [Math.round(h.top), Math.round(s.bottom)] }))
    say(gap[0] >= 60 && gap[0] < 200 && gap[1] <= 0, `${AT}: after the press the training stands below the bar and the sentence is out of sight`, String(gap))
    await result(p); await through(p); await p.locator('#mlst-try').scrollIntoViewIfNeeded()
    say(await p.locator('.mla h3, .mla h4').count() > 3, `${AT}: the analysis is there`); quiet(on, 'analysis')
    const before = await answer(p), field = p.locator('.mlst-number input').first(); await field.fill('95'); await field.press('Enter'); await p.waitForTimeout(400)
    say(await answer(p) !== before, `${AT}: another value, another answer`, `${before}, ${await answer(p)}`)
    await pick(p, p.locator('.mlst-form .ant-select').first(), 'South'); const slider = p.locator('.mlst-form [role="slider"]').first(); await slider.focus(); const was = await answer(p); for (let i = 0; i < 30; i++) await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(400)
    say(await answer(p) !== was, `${AT}: the answer moves with the slider, by keyboard`); await p.getByRole('button', { name: 'Take another row' }).click(); await p.waitForTimeout(300); quiet(on, 'own values')

    const csv = await save(p, 'Download the answers', dir), text = readFileSync(csv), table = await readRows(new Blob([text]), { name: 'answers.csv' })
    say(table.n === 80 && table.columns.length === 5, `${AT}: the answers as CSV: every row, one more column`, `${table.n} × ${table.columns.length}`)
    say(!/(^|[,\n"])=/.test(text.toString('utf8').replace(/^\uFEFF/, '').replaceAll('"\'=', '').replaceAll('\'=', '')), `${AT}: no cell of it is a formula`, text.toString('utf8').slice(0, 120))
    const model = await save(p, 'Download the model', dir), kept = JSON.parse(readFileSync(model, 'utf8'))
    say(kept.recipe?.columns.length === 3 && kept.state && kept.fields.length === 3, `${AT}: the model as JSON, with its columns`)
    await p.locator('input[data-second]').setInputFiles(as(flats(12, ';', ',').split('\n').map((l) => l.split(';').slice(0, 3).join(';')).join('\n').replace('town', '"=town, ""odd"""'), 'new.csv')); await p.locator('.mlst-second').waitFor({ timeout: 20000 })
    say(/12 rows answered/.test(await p.locator('.mlst-second').innerText()), `${AT}: a second table is answered`)
    const other = await readRows(new Blob([readFileSync(await save(p, 'Download this table', dir))]), { name: 'x.csv' }); say(other.n === 12 && other.columns.length === 4, `${AT}: and taken along`, `${other.n} × ${other.columns.length}`)
    await p.locator('input[data-second]').setInputFiles(as('color,weight\nred,1\nblue,2', 'wrong.csv')); await p.locator('.mlst-take .mlf-trouble').waitFor({ timeout: 20000 }); say(/size/.test(await p.locator('.mlst-take .mlf-trouble').innerText()), `${AT}: a table without the columns says which one is missing`, await p.locator('.mlst-take .mlf-trouble').innerText()); quiet(on, 'second table')
    await shot(on, 'studio-after'); await look(on, 'with a result')

    // the model again, on an empty page
    await p.goto(p.url().split('?')[0], { waitUntil: 'load' }); await give(p, model); await p.locator('.mlst-try-it').waitFor({ timeout: 20000 })
    say(/^[\d,.-]+$/.test((await answer(p)).trim()), `${AT}: a downloaded model answers again`, await answer(p)); await look(on, 'a model out of a file')
    writeFileSync(model, readFileSync(model, 'utf8').slice(0, 300)); await p.getByRole('button', { name: 'Start with a table' }).click(); await give(p, model); await p.locator('.mlf-trouble').waitFor({ timeout: 20000 }); say(/could not be opened/.test(await p.locator('.mlf-trouble').innerText()), `${AT}: a torn one is refused`); quiet(on, 'models out of files')
  } finally { rmSync(dir, { recursive: true, force: true }); await on.close() }
}

/* ── A model that gives no answers, on tables whose answers are known: down to the last chapter and the report ── */
async function silent() {
  const only = sets.find((s) => s.only)
  for (const [set, drawn] of [['digits', true], ['penguins', true], [only.id, false]]) {
    const at = `${AT}?set=${set}&model=autoencoder`, on = await open(at, { api: standIn().answer }), { page: p } = on
    await ready(p); await train(p); await result(p); await through(p); await p.waitForTimeout(600)
    const chapters = await soon(() => p.locator('.mlst-analysis [data-go]').evaluateAll((all) => all.map((e) => [e.dataset.go, e.querySelector('h3')?.innerText ?? '', e.innerText.replace(e.querySelector('h3')?.innerText ?? '', '').trim().length, e.querySelectorAll('canvas, svg, table, .mla-len').length])), (l) => l.length && l.every(([, head, text, seen]) => head && text > 20 && seen))
    say(Array.isArray(chapters) && chapters.some(([, head]) => head === 'How the training went') && chapters.every(([, head, text, seen]) => head && text > 20 && seen), `${at}: every chapter of the analysis is there and filled`, JSON.stringify(chapters))
    say(!await p.locator('[data-lost]').count(), `${at}: no part of it broke`, (await p.locator('[data-lost]').evaluateAll((l) => l.map((e) => e.dataset.lost))).join(', ')); quiet(on, `${set}, analysis without answers`)
    const print = p.locator('dialog[open] button:not([disabled])', { hasText: 'Print or save as PDF' }), from = Date.now(); await p.getByRole('button', { name: 'Report', exact: true }).click(); await print.waitFor({ timeout: 40000 }); const took = Date.now() - from
    say(took < 3000, `${at}: the report stands within three seconds`, `${took} ms`)
    const sheet = p.frameLocator('dialog[open] iframe'); await sheet.locator('h1').waitFor({ timeout: 10000 }); const pictures = await soon(() => sheet.locator('img').evaluateAll((l) => l.map((i) => i.naturalWidth)), (l) => l.length > 0 === drawn && l.every((w) => w > 300), 5000)
    say(Array.isArray(pictures) && pictures.length > 0 === drawn && pictures.every((w) => w > 300), `${at}: the report ${drawn ? 'has the drawing of the model' : 'of a run without drawings leaves no gap for one'}`, JSON.stringify(pictures)); quiet(on, `${set}, report without answers`); await on.close()
  }
}

/* ── Groups keep their own number and names, whatever classes the table has ── */
async function groups() {
  const at = `${AT}?set=digits&model=gaussian-mixture`, on = await open(at), { page: p } = on
  await ready(p); await train(p); await result(p); await p.locator('#mlst-try').scrollIntoViewIfNeeded(); await p.locator('.mlst-proba li').first().waitFor({ timeout: 20000 }); await soon(() => p.locator('.mlst-along path').count(), (n) => n > 0)
  const said = await answer(p), chances = await p.locator('.mlst-proba li > span').allInnerTexts(), drawn = await p.locator('.mlst-along path').evaluateAll((l) => l.map((e) => e.getAttribute('d')))
  say(chances.length > 0 && chances.every((t) => /^Group \d+$/.test(t)) && chances[0] === said, `${at}: the chances are those of the groups, the likeliest is the answer`, `${said}: ${chances}`)
  say(drawn.length > 0 && !drawn.some((t) => /NaN/.test(t)), `${at}: every small curve has all its values`, drawn.find((t) => /NaN/.test(t))?.slice(0, 90) ?? `${drawn.length} drawn`); quiet(on, 'groups'); await on.close()
}

/* ── The other places ── */
async function places() {
  const far = standIn({ line: true }), on = await open(AT, { api: far.answer }), { page: p } = on
  const choose = async (n) => { await part(p, 'where'); await place(p, n); await p.waitForTimeout(250) }
  await p.locator('.mlst-sample', { hasText: 'Palmer penguins' }).click(); await ready(p); await choose('The server'); await says(p, /on the server/, `${AT}: the server is chosen`)
  await train(p); await p.locator('.mlf-wait, .mlst-meanwhile').first().waitFor({ timeout: 20000 }); await p.waitForTimeout(500)
  say(await p.locator('.mlst-meanwhile').isVisible(), `${AT}: in the line there is the look at the data`); say(/run=/.test(p.url()), `${AT}: the run stands in the address`); await shot(on, 'studio-line')
  const link = p.url(); await p.goto(new URL(AT, link).href, { waitUntil: 'load' }); await p.locator('.mlst-going').waitFor({ timeout: 20000 })
  say(/waits for its turn on the server/.test(await p.locator('.mlst-going').innerText()), `${AT}: the empty page tells of a run that goes on`, await p.locator('.mlst-going').innerText())
  await p.getByRole('button', { name: 'Show it' }).click(); await p.locator('.mlst-running').waitFor({ timeout: 20000 }); far.go(); await result(p)
  await says(p, /Palmer penguins and predict species/, `${AT}: a run found again has its table and its plan`); await p.locator('.mlst-try-it').waitFor(); say((await answer(p)).length > 2, `${AT}: and its model answers`, await answer(p)); quiet(on, 'the server')

  // own rows on the card: they are not there on another day, the model is
  await p.evaluate(() => scrollTo(0, 0)); await part(p, 'data'); await p.getByRole('button', { name: 'Another table' }).click(); await give(p, as(flats(60))); await ready(p); await choose('RTX 5090'); await train(p); await result(p)
  say(/graphics card/.test(await p.locator('.mlst-running > header').innerText()) && /warm|°C/.test(await p.locator('.mlst-running > header').innerText()), `${AT}: the card, with its memory and temperature`, await p.locator('.mlst-running > header').innerText())
  // what the stage shows at the end is what was learned, also when pictures were left out on the way
  const size = p.locator('.mlst-stage').getByText('size', { exact: true }).locator('xpath=..'), { w } = [...far.runs.values()].at(-1).state
  await p.waitForFunction(() => /(\d+)\s*of \1\b/.test(document.querySelector('.mlst-stage')?.innerText), null, { timeout: 40000 }).catch(() => {})
  const bar = (await size.last().innerText()).split('\n').at(-1).trim(); say(Math.abs(w[0]) > 1 && !/^[−-]?0?$/.test(bar) && bar !== '–', `${AT}: the stage ends with the weights that were learned`, `${bar}, learned ${num(w[0])}`)
  await p.goto(p.url(), { waitUntil: 'load' }); await p.locator('.mlst-try-it').waitFor({ timeout: 40000 }); say(/^[\d,.-]+$/.test((await answer(p)).trim()), `${AT}: a run with own rows is found again and answers`, await answer(p)); quiet(on, 'the card'); await look(on, 'a run found again')
  await p.getByRole('button', { name: 'Start with a table' }).click()

  // saved tables, runs, models
  await give(p, as(flats(60), 'homes.csv')); await ready(p); await part(p, 'data'); await p.getByRole('button', { name: 'Save this table' }).click(); await p.getByRole('button', { name: 'Saved', exact: true }).waitFor({ timeout: 20000 }); await p.getByRole('button', { name: 'Another table' }).click()
  await p.getByRole('button', { name: 'Saved work' }).click(); const work = p.locator('.mlst-work'); await work.getByText('homes').or(work.getByText(/Palmer/)).first().waitFor({ timeout: 20000 }); await look(on, 'saved work')
  await work.getByText('Tables', { exact: true }).click(); await work.getByRole('button', { name: /homes/ }).first().click(); await ready(p); await says(p, /homes and predict price from 3 columns/, `${AT}: a saved table opens with its question`)
  await train(p); await result(p); quiet(on, 'saved work')
  await p.goto(new URL(`${AT}?run=r000000000000000000999`, link).href, { waitUntil: 'load' }); await p.locator('.mlf-trouble').waitFor({ timeout: 20000 }); say(await p.locator('.mlst-drop').isVisible() && !p.url().includes('run='), `${AT}: a run that is gone says so, and the page goes on`); on.errors.length = 0
  await on.close()

  // a run that ends while the empty page is open: its line says how it stands, and goes, without a question in between
  const line = standIn({ line: true }), start = await open(`${AT}?set=penguins`, { api: line.answer }), { page: q } = start, told = q.locator('.mlst-going')
  await ready(q); await part(q, 'where'); await place(q, 'The server'); await train(q); await q.waitForURL(/run=/)
  await q.context().addInitScript(() => {
    const real = window.fetch, text = new TextEncoder(); window.opened = 0
    window.fetch = (at, how) => { if (!String(at?.url ?? at).endsWith('/api/ml/live')) return real(at, how); window.opened++; return Promise.resolve(new Response(new ReadableStream({ start(c) { window.tell = (type, more) => c.enqueue(text.encode(`event: ${type}\ndata: ${JSON.stringify({ type, ...more })}\n\n`)); window.tell('live.status', { server: { on: true }, gpu: { on: true }, you: {}, limits: {} }) } }), { headers: { 'content-type': 'text/event-stream' } })) }
  })
  await q.goto(BASE + AT, { waitUntil: 'load' }); await told.waitFor({ timeout: 20000 }); await q.waitForFunction(() => window.opened === 1, null, { timeout: 20000 }); await q.waitForTimeout(600)
  const first = await told.innerText(), quietly = line.asked.length, [run] = [...line.runs.values()].map(({ events, state, result: r, order, ...x }) => x), tell = (more) => q.evaluate((x) => window.tell('live.run', x), { run: { ...run, ...more } }) // eslint-disable-line no-unused-vars
  await tell({ status: 'running', where: 'gpu' }); const now = await soon(() => told.innerText(), (t) => /still training/.test(t), 3000); await tell({ status: 'done', finishedAt: Date.now() }); await told.waitFor({ state: 'detached', timeout: 3000 }).catch(() => {})
  say(/waits for its turn on the server/.test(first) && /still training on the graphics card/.test(now) && !await told.count(), `${AT}: the line about a run follows it, and goes with it`, `${first} | ${now} | ${await told.count()}`)
  await q.waitForTimeout(2500); say(line.asked.length === quietly && await q.evaluate(() => window.opened) === 1, `${AT}: and the server is asked nothing for that`, line.asked.slice(quietly).join(', ')); quiet(start, 'the line about a run'); await start.close()

  const off = await open(AT); await off.page.locator('.mlst-sample').first().click(); await ready(off.page); await part(off.page, 'where'); await off.page.waitForTimeout(1500)
  say(/does not answer/.test(await off.page.locator('#mlst-open').innerText()), `${AT}: without a server the other places say so`); await train(off.page); await result(off.page); say(true, `${AT}: and this browser works`); await off.close()
}

/* ── The place that picks itself, and the log of what happened ── */
async function itself() {
  // as in a browser that counts so slowly that a journey is worth it
  const slowly = async (path, how) => { const on = await open(AT, how); await on.page.evaluate(() => localStorage.setItem('sid-ml-speed', '{"browser":50000}')); await on.page.goto(BASE + path, { waitUntil: 'load' }); return on }
  const goes = (p) => p.locator('.mlst-goes'), head = (p) => p.locator('.mlst-running > header').innerText(), log = (p) => p.locator('.mlf-log'), sheet = (p) => p.locator('#mlst-open'), picked = (p) => sheet(p).locator('[role=radio][aria-checked=true]').evaluate((e) => document.getElementById(e.getAttribute('aria-labelledby').split(' ')[0]).textContent)

  const small = standIn(), near = await open(`${AT}?set=penguins`, { api: small.answer }), { page: q } = near; await ready(q); await q.waitForTimeout(1500)
  say(!await goes(q).count() && !small.asked.length && /in this browser/.test(await sentence(q)), `${AT}: a small table stays in this browser, without a word about it and without a question to the server`, small.asked.join(', '))
  await train(q); await result(q); await log(q).waitFor(); const lines = (await log(q).locator('li').evaluateAll((l) => l.map((e) => `${e.querySelector('time').textContent} ${e.querySelector('span').textContent}`))), box = async (s) => q.locator(s).boundingBox(), [pictures, told] = [await box('.mlst-stage'), await box('.mlf-log')]
  say(!small.runs.size && lines.length > 2 && /in this browser/i.test(lines[0]), `${AT}: the log begins with the place`, lines.slice(0, 3).join(' | ')); say(/^\d\d:\d\d:\d\d Done/i.test(lines.at(-1)), `${AT}: and its last line says how it ended`, lines.at(-1))
  say(told.y >= pictures.y + pictures.height && Math.abs(told.x - pictures.x) < 2 && Math.abs(told.width - pictures.width) < 2, `${AT}: it lies below the pictures, as wide as they are`, JSON.stringify([pictures, told]))
  await part(q, 'where'); say(await picked(q) === 'Automatic', `${AT}: Automatic is what is picked at first`, await picked(q)); await place(q, 'The server'); await train(q); await result(q); const own = [...small.runs.values()].at(-1)
  say(own.order.where === 'server' && /on the server/.test(await head(q)) && await part(q, 'where').then(() => picked(q)) === 'The server', `${AT}: what is picked by hand is ordered and stays picked`, `${own.order.where}, ${await head(q)}`); quiet(near, 'a small table'); await near.close()

  for (const size of ['narrow', 'wide']) { // the server takes the other place than the page thought
    const far = standIn({ takes: 'gpu', line: true }), on = await slowly(`${AT}?model=neural-network`, { api: far.answer, size, theme: size === 'wide' ? 'dark' : 'light' }), { page: p } = on, at = `${AT} ${size}`
    await give(p, as(wide(10000, 10), 'visits.csv')); await ready(p); const words = await soon(() => goes(p).innerText(), (t) => /^On the/.test(t))
    say(/^On the server, about \d+ s\. This browser would need about .+\. The table is sent there for this run\.$/.test(words.trim()), `${at}: where it goes, why, and what is sent stands at Train`, words); await says(p, /on the server\.$/, `${at}: and the sentence has the same place`); await look(on, 'a run that is sent')
    say(/On the server\. The table is sent there for this run\./.test(await sheet(p).locator('> footer').innerText()), `${at}: so it does at the Train of the open sheet`, await sheet(p).locator('> footer').innerText())
    if (size === 'narrow') { await sheet(p).evaluate((e) => e.scrollIntoView({ block: 'start', behavior: 'instant' })); await p.locator('.mlst-bottom').waitFor(); say(/10,000 rows, sent to the server/.test(await p.locator('.mlst-bottom').innerText()) && !(await p.evaluate(onTrain)).length, `${at}: and at the lower edge`, await p.locator('.mlst-bottom').innerText()); await look(on, 'the strip of a run that is sent'); await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })) }
    await shot(on, `studio-itself-${size}`); await part(p, 'where'); say(await picked(p) === 'Automatic' && !await goes(p).count() && /On the server, about/.test(await sheet(p).innerText()), `${at}: in the open sheet it is said once`); await look(on, 'the places'); await shot(on, `studio-itself-places-${size}`)
    await train(p); const on1 = await soon(() => head(p), (t) => /graphics card/.test(t)), [run] = [...far.runs.values()]; await says(p, /on the graphics card\.$/, `${at}: while it trains the sentence has the place of the run`); say(!await goes(p).count(), `${at}: and nothing advises another one`); say(run.order.where === 'auto' && /on the graphics card/.test(on1), `${at}: the order leaves the place open, and the page says which one it became`, `${run.order.where}: ${on1}`)
    far.move(run.id, 'server'); const moved = await soon(() => head(p), (t) => /on the server/.test(t)); say(/on the server/.test(moved), `${at}: a run that is moved while it waits is where it was moved to`, moved); far.go(); await result(p); await log(p).waitFor()
    say((await log(p).getAttribute('data-open') !== null) === (size === 'wide'), `${at}: the log is ${size === 'wide' ? 'open' : 'closed and shows its newest line'}`); await look(on, 'the log'); await log(p).evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await p.waitForTimeout(700); await shot(on, `studio-itself-log-${size}`)
    if (size === 'narrow') { await log(p).getByRole('button', { name: /^Log/ }).click(); await log(p).locator('li').first().waitFor(); await look(on, 'the open log') } quiet(on, 'a run that is sent'); await on.close()
  }

  // a sample is made there from its name; the run comes back with its place left open; a server of before gets the place that the page has picked
  const old = standIn({ old: true }), by = await slowly(`${AT}?set=moons-large&model=neural-network`, { api: old.answer, size: 'phone' }), { page: p } = by; await ready(p); const words = await soon(() => goes(p).innerText(), (t) => /^On the/.test(t))
  say(/^On the server, about/.test(words) && !/sent/.test(words), `${AT}: of a sample nothing is said to be sent`, words); await train(p); await result(p); const [run] = [...old.runs.values()]; say(run.order.where === 'server' && run.order.data.set === 'moons-large', `${AT}: an older server gets the place by its name`, run.order.where)
  run.auto = true; await p.goto(p.url(), { waitUntil: 'load' }); await result(p); await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await part(p, 'where'); say(await picked(p) === 'Automatic', `${AT}: a run that is opened again still leaves the place open`, await picked(p)); quiet(by, 'an older server'); await by.close()
}

/* ── A run that is cut says why, in the picture and above its scores ── */
async function ended() {
  for (const [what, t, words] of [['to its end', { state: 'done', result: { stopped: null } }, /^null$/], ['a moment ago', { state: 'stopped', result: null }, /scores of what it has learned are being worked out/], ['by the visitor', { state: 'stopped', result: { steps: 9, stopped: 'user' } }, /^You stopped it before it was done/], ['by the time', { state: 'stopped', result: { steps: 9, stopped: 'time', ms: 600000 } }, /time was up after 10 minutes/], ['by the memory', { state: 'stopped', result: { steps: 9, stopped: 'memory' } }, /limit of its memory/], ['with words of its own', { state: 'stopped', result: { steps: 9, stopped: 'time', words: 'Its own.' } }, /^Its time was up before it was done\. Fewer rows or smaller settings help\. Its own\.$/], ['by the visitor, with words of its own', { state: 'stopped', result: { steps: 9, stopped: 'user', words: 'Its own.' } }, /^Its own\.$/]]) say(words.test(String(endingOf(t))), `${AT}: why a run ended, ${what}`, String(endingOf(t)))
  // the models say at their end what is kept, and most of them not that they were cut
  const mute = []; let told = 0
  for (const [slug, id] of [['k-means', 'penguins'], ['gradient-boosting', 'penguins'], ['second-order-boosting', 'penguins'], ['adaboost', 'penguins'], ['dbscan', 'penguins'], ['kernel-svm', 'penguins'], ['quantile-regression', 'auto-mpg']]) for (const after of [3, 30]) {
    const run = runModel((await import(`../../../src/ml/models/${slug}/model.js`)).default, { data: await loadSet(id) }); let n = 0
    for await (const f of run) if (f && ++n === after) run.stop('time')
    const result = await run.result, line = `${endingOf({ state: 'stopped', result })}`; if (result.stopped !== 'time') continue // it was done before
    told += +!!result.words; if (!/^Its time was up after [^.]+ before it was done\. /.test(line) || /(^| )0 (rounds|trees|steps)|ended early|core point|are ready/.test(line) || line.match(/Fewer rows/g)?.length !== 1 || (/are kept|is kept|vote/.test(result.words) && !/(^| )0 /.test(result.words) && !line.endsWith(result.words))) mute.push(`${slug} after ${after}: ${line}`)
  }
  say(!mute.length && told >= 6, `${AT}: a model whose time was up is first said to be cut, then what it kept, and never that it kept nothing`, `${told} with words | ${mute.join(' | ')}`)
  const why = async (p) => [await p.locator('.mlst-running .mlst-ending').innerText({ timeout: 20000 }), await p.locator('.mlst-analysis .mlst-ending').innerText({ timeout: 40000 })]
  const same = ([a, b]) => b.startsWith(a) && /scores of what it had learned by then/.test(b)

  for (const [model, cut, kept] of [['k-means', 7, /(Try \d is|The centres are) kept/], ['gradient-boosting', 30, /rounds? (is|are) kept|was lowest/]]) {
    const at = `${AT}?set=penguins&model=${model}`, server = standIn({ cut }), on = await open(at, { api: server.answer, size: 'narrow' }), { page: p } = on
    await ready(p); await part(p, 'where'); await place(p, 'The server'); await p.waitForTimeout(250); await train(p); await result(p)
    const words = await why(p); say(same(words) && /^Its time was up after [^.]+ before it was done\. Fewer rows/.test(words[0]) && kept.test(words[0]), `${at}: cut by its time it says so first, and then what it kept`, words.join(' | '))
    await p.goto(BASE + AT, { waitUntil: 'load' }); await p.getByRole('button', { name: 'Saved work' }).click(); const row = p.locator('.mlst-work .mlf-saved-row').first(); const good = (t) => /ended early: time was up/.test(t) && /%|\d\.\d|under/.test(t), line = await soon(async () => (await row.innerText()).replace(/\s+/g, ' '), good)
    say(good(line), `${at}: and so does the list of saved runs, beside its score`, line); await look(on, `a run of ${model} that was cut, in the list`); await shot(on, `studio-cut-${model}`); quiet(on, `${model}, time is up`); await on.close()
  }

  const far = standIn({ ms: 1 }), on = await open(`${AT}?set=penguins`, { api: far.answer }), { page: p } = on
  await ready(p); await part(p, 'where'); await place(p, 'The server'); await p.waitForTimeout(250); await train(p); await result(p)
  const late = await why(p); say(same(late) && /^Its time was up after a second, before it was done\. Fewer rows/.test(late[0]), `${AT}: a run on the server whose time is up says so`, late.join(' | ')); await look(on, 'a run that was cut'); quiet(on, 'time is up'); await on.close()

  // stopped on a server that has to end it at once: nothing of it is left, and no scores are promised
  const hard = standIn({ slow: 250 }), cut = await open(`${AT}?set=penguins`, { api: hard.answer }), c = cut.page
  await ready(c); await part(c, 'where'); await place(c, 'The server'); await c.waitForTimeout(250); await train(c); await c.waitForFunction(() => /\d\s*of \d/.test(document.querySelector('.mlst-stage')?.innerText), null, { timeout: 30000 }); await c.locator('[data-stop]').click()
  await c.waitForFunction(() => /are being worked out/.test(document.querySelector('.mlst-running .mlst-ending')?.innerText), null, { timeout: 5000, polling: 20 }).catch(() => {}); say(/^Watch it learn\s+It has stopped: [^]*are being worked out/.test(await c.locator('.mlst-running > header').innerText()) && !await c.locator('[data-stop]').count(), `${AT}: after a stop it says that the scores are being worked out, and can't be stopped twice`, await c.locator('.mlst-running > header').innerText())
  await c.waitForFunction(() => /before there was a result/.test(document.querySelector('.mlst-running .mlst-ending')?.innerText), null, { timeout: 20000 }).catch(() => {}); await c.waitForTimeout(600)
  say(/before there was a result/.test(await c.locator('.mlst-running > header').innerText()) && !await c.locator('#mlst-good').count(), `${AT}: a run that left nothing behind shows no empty scores`, await c.locator('.mlst-running > header').innerText()); quiet(cut, 'nothing left'); await cut.close()

  // stopped by hand, with a model that says itself how far it came
  let s = 1; const r = () => (s = (s * 48271) % 2147483647) / 2147483647
  const near = await open(`${AT}?model=kernel-svm`), q = near.page; await give(q, as(`a,b,c,answer\n${Array.from({ length: 12000 }, () => `${r().toFixed(3)},${r().toFixed(3)},${r().toFixed(3)},${r() < 0.5 ? 'yes' : 'no'}`).join('\n')}`)); await ready(q)
  await train(q); await q.waitForFunction(() => /\d\s*of \d/.test(document.querySelector('.mlst-stage')?.innerText), null, { timeout: 60000 }); await q.locator('[data-stop]').click(); await result(q)
  const own = await why(q); say(same(own) && /^It ended early, after .+ off by/.test(own[0]), `${AT}: a run that was stopped says it in the words of its model`, own.join(' | ')); await look(near, 'a run that was stopped'); quiet(near, 'stopped by hand'); await shot(near, 'studio-ended'); await near.close()

  // stopped before the code of the model is there: everything that is fetched after Train comes a second later
  const soonest = await open(`${AT}?set=penguins`), e = soonest.page; await ready(e)
  await soonest.page.context().route(/\.m?jsx?(\?|$)/, async (route) => { await new Promise((r) => setTimeout(r, 1000)); await route.continue().catch(() => {}) })
  await e.evaluate(() => { window.heads = []; new MutationObserver(() => { const t = document.querySelector('.mlst-running > header')?.innerText.replace(/\s+/g, ' '); if (t && t !== window.heads.at(-1)) window.heads.push(t) }).observe(document.body, { subtree: true, childList: true, characterData: true }) })
  await e.locator('[data-train]').click(); await e.locator('[data-stop]').click(); await result(e)
  const heads = await soon(() => e.evaluate(() => window.heads), (l) => /Stopped early|It has learned/.test(l.at(-1)), 60000)
  say(heads.some((t) => /It has stopped/.test(t)) && /Stopped early: .+ You stopped it before it was done/.test(heads.at(-1)) && !heads.some((t) => /It has learned/.test(t)), `${AT}: a stop before the model is there ends the run`, heads.join(' | ')); await look(soonest, 'stopped at once'); quiet(soonest, 'stopped at once'); await shot(soonest, 'studio-ended-at-once'); await soonest.close()
}

/* ── Runs beside each other ── */
async function beside() {
  const far = standIn(), on = await open(`${AT}?set=penguins`, { api: far.answer }), { page: p } = on
  await ready(p); await train(p); await result(p); await p.waitForTimeout(600); say(!await p.locator('#mlst-beside').count(), `${AT}: one run alone is not compared`)
  await p.getByRole('button', { name: 'Try another model' }).click(); await p.locator('#mlst-open').waitFor(); await p.locator('.mlst-model[aria-checked="false"]').first().click(); await ready(p); await train(p); await result(p)
  await p.getByRole('button', { name: 'Beside your other runs' }).click(); await p.locator('.mla-side').waitFor({ timeout: 20000 }); say(await p.locator('.mla-side thead th').count() === 2, `${AT}: two models of one visit stand beside each other`); await look(on, 'two runs')

  await p.evaluate(() => scrollTo(0, 0))
  for (const model of ['Logistic regression', 'Softmax regression', 'Random forest']) { await part(p, 'model'); await p.locator('.mlst-model', { hasText: new RegExp(`^${model}`) }).click(); await ready(p); await part(p, 'where'); await place(p, 'The server'); await p.waitForTimeout(250); await train(p); await p.waitForFunction(() => /It has learned/.test(document.querySelector('.mlst-now')?.innerText), null, { timeout: 90000 }); await p.evaluate(() => scrollTo(0, 0)) }
  await part(p, 'data'); await p.getByRole('button', { name: 'Another table' }).click(); await p.getByRole('button', { name: 'Saved work' }).click(); await p.getByRole('button', { name: 'Compare runs' }).click()
  const boxes = p.locator('.mlst-work').getByRole('checkbox'); await boxes.first().waitFor(); for (let i = 0; i < 3; i++) await boxes.nth(i).click()
  await p.getByRole('button', { name: 'Compare 3 runs' }).click(); await p.locator('.mla-side').waitFor({ timeout: 20000 }); say(await p.locator('.mla-side thead th').count() === 3 && /compare=/.test(p.url()), `${AT}: chosen runs stand beside each other, with an address`, p.url()); await look(on, 'chosen runs'); await shot(on, 'studio-compare')
  await p.reload({ waitUntil: 'load' }); await p.locator('.mla-side').waitFor({ timeout: 40000 }); await p.locator('.mla-side').getByRole('button', { name: /^Take .+ out of the comparison$/ }).first().click(); await p.waitForTimeout(500)
  say(await p.locator('.mla-side thead th').count() === 2, `${AT}: the address brings them back, and one can be taken out`); await p.locator('.mla-side').getByRole('button', { name: /^Open / }).first().click(); await result(p); say(/run=/.test(p.url()) && !/compare=/.test(p.url()), `${AT}: and one can be opened`, p.url()); quiet(on, 'runs beside each other')
  await p.goto(`${p.url().split('?')[0]}?compare=r1,r2`, { waitUntil: 'load' }); await p.locator('.mlf-trouble').waitFor({ timeout: 20000 }); await p.getByRole('button', { name: 'Back to the start' }).click(); say(await p.locator('.mlst-drop').isVisible() && !/compare=/.test(p.url()), `${AT}: runs that are gone lead back to the start`); await on.close()
}

/* ── A file that fits is read whole: its table is there early, the training waits for its last row ── */
async function halves(p, dir, body, block) {
  const file = join(dir, 'half.csv'), many = Math.ceil(LIMITS.fileBytes * 0.35 / block.length), all = (many * (body.length - 1)).toLocaleString('en-US'); writeFileSync(file, `${body[0]}\n`); for (let i = 0; i < many; i++) appendFileSync(file, block)
  // every button that trains, at every moment of the reading
  const watch = (q) => q.evaluate(async () => { const out = new Set(), tells = new Set(); for (let i = 0; i < 4000; i++) { const open = document.querySelector('#mlst-open')?.innerText, all = [...document.querySelectorAll('.mlst-go')]; if (open && all.length) { const reading = /still reading/.test(open); out.add(`${reading ? 'reading' : 'read'}, ${all.every((b) => b.disabled) ? 'waits' : 'can train'}`); if (reading) { tells.add(all.at(-1).innerText.trim()); document.querySelector('[data-train]').click() } else if (!all[0].disabled) break } await new Promise((r) => setTimeout(r, 10)) } return { states: [...out], tells: [...tells] } })
  const fine = ({ states, tells }) => states.includes('reading, waits') && !states.includes('reading, can train') && states.at(-1) === 'read, can train' && tells.length > 1 && tells.every((t) => /^Reading, \d+%$/.test(t))
  const show = (o) => `${o.states.join(' | ')}: ${o.tells.slice(0, 4).join(' ')}`
  await give(p, file); const wide = await watch(p); say(fine(wide), `${AT}: nothing is trained on half a file, and the button says how far the reading is`, show(wide))
  say((await p.locator('#mlst-open header').innerText()).includes(`${all} rows`) && !await p.locator('.mlst-running').count(), `${AT}: and then all of its rows are there`, await p.locator('#mlst-open header').innerText())

  // another table in the middle of it
  const middle = () => p.waitForFunction(() => /still reading/.test(document.querySelector('#mlst-open')?.innerText), null, { timeout: 30000, polling: 10 })
  await p.getByRole('button', { name: 'Another table' }).click(); await give(p, file); await middle(); await p.getByRole('button', { name: 'Another table' }).click(); await p.locator('.mlst-sample').first().click(); await ready(p); await says(p, /Palmer penguins/, `${AT}: another table during the reading can be trained at once`)
  await p.locator('[data-part="data"]').click().catch(() => {}); if (!await p.getByRole('button', { name: 'Another table' }).count()) await p.locator('[data-part="data"]').click(); await p.getByRole('button', { name: 'Another table' }).click()

  const phone = await open(AT, { size: 'phone' }), q = phone.page; await give(q, file); await q.locator('#mlst-open').waitFor(); await q.locator('[data-part="model"]').click()
  const bar = await q.evaluate(async () => { const out = new Set(); for (let i = 0; i < 4000; i++) { if (scrollY < 500) scrollTo({ top: 500, behavior: 'instant' }); const b = document.querySelector('.mlst-bottom .mlst-go'); if (b) { out.add(`${b.innerText.trim().replace(/\d+/, 'n')}, ${b.disabled ? 'waits' : 'can train'}`); b.click(); if (!b.disabled) break } await new Promise((r) => setTimeout(r, 10)) } return [...out] })
  say(bar.join(' | ') === 'Reading, n%, waits | Train, can train', `${AT}: the bar at the edge of a phone waits as well`, bar.join(' | ')); await q.locator('.mlst-running').waitFor({ timeout: 20000 }); await look(phone, 'after the reading'); quiet(phone, 'half a file'); await phone.close()
}

/* ── Files and rows that are learned from in pieces ── */
async function large() {
  const dir = mkdtempSync(join(tmpdir(), 'studio-')), file = join(dir, 'many.csv'), body = flats(21 * 5 * 7 * 4).split('\n'), block = `${body.slice(1).join('\n')}\n`
  writeFileSync(file, `${body[0]}\n`); let rows = 0; for (let size = 0; size < LIMITS.fileBytes * 1.1; size += block.length, rows += body.length - 1) appendFileSync(file, block)
  const all = rows.toLocaleString('en-US')
  const on = await open(AT), { page: p } = on, rest = p.locator('.mlf-rest'), head = () => p.locator('.mlst-running > header').innerText(), now = async (re) => { await p.waitForFunction((t) => new RegExp(t).test(document.querySelector('.mlst-running > header')?.innerText), re, { timeout: 90000 }).catch(() => {}); return head() }
  const learns = () => p.waitForFunction(() => document.querySelector('.mlf-flow h3')?.innerText === 'Training', null, { timeout: 60000 })
  const pictures = async () => { await p.locator('.mlst-analysis .mla-ch').nth(1).waitFor({ timeout: 30000 }).catch(() => {}); return [await p.locator('.mlst-analysis .mla-ch').count(), (await p.locator('.mlst-analysis').innerText()).match(/The pictures.* use [\d,]+ of these [\d,]+ rows, picked by chance\./)?.[0]] }, drawn = ([n, told]) => n > 1 && !!told
  const pause = async () => { await p.locator('.mlf-flow').getByRole('button', { name: 'Pause' }).click({ timeout: 60000 }); await rest.waitFor(); await p.waitForTimeout(900) } // nobody closes a page in the same moment
  try {
    await halves(p, dir, body, block)
    await give(p, file); await ready(p); say(/The first [\d,]+ of about [\d,]+ rows/.test(await p.locator('#mlst-open').innerText()), `${AT}: of a large file the beginning is shown at once`, await p.locator('#mlst-open header').innerText())
    await train(p); await p.locator('.mlf-flow').waitFor({ timeout: 30000 }); await result(p); say((await head()).includes(` on ${all} rows and 3 columns, in this browser`) && /It has learned/.test(await head()), `${AT}: a large file is learned from in pieces, all of its ${all} rows`, await head())
    const seen = await pictures(); say(drawn(seen), `${AT}: a large file has the pictures of the analysis, and says from how many rows`, seen.join(', '))
    await p.locator('.mlst-try-it').scrollIntoViewIfNeeded(); say(/\d/.test(await answer(p)), `${AT}: and the model answers`, await answer(p)); await look(on, 'large file'); await shot(on, 'studio-large')

    // pause, close the page, another file, the same file
    await p.evaluate(() => scrollTo(0, 0)); await part(p, 'model'); await p.getByRole('button', { name: /^All \d+ models/ }).click().catch(() => {}); await p.locator('.mlst-model', { hasText: /^Neural network/ }).first().click(); await ready(p); await train(p)
    const early = await p.evaluate(async () => { const out = new Set(); for (let i = 0; i < 800; i++) { const h = document.querySelector('.mlf-flow h3')?.innerText; if (h === 'Training') break; if (h) out.add(`${h}: ${[...document.querySelectorAll('.mlf-flow > header button')].map((b) => b.innerText.trim())}`); await new Promise((r) => setTimeout(r, 25)) } return [...out] })
    say(early.some((t) => /^Looking through the file: $/.test(t)) && !early.some((t) => /^Looking.*Pause/.test(t)), `${AT}: during the first look through a file there is no pause, because nothing could be kept`, early.join(' | ')); await learns(); await pause()
    say(/It rests/.test(await now('It rests')), `${AT}: a run can be paused`, await head()); await p.reload({ waitUntil: 'load' }); await rest.waitFor({ timeout: 40000 })
    await rest.getByRole('button', { name: 'End the run' }).click(); await p.locator('.mlf-end').waitFor(); await p.keyboard.press('Escape'); say(!await p.locator('.mlf-end').count() && await rest.isVisible(), `${AT}: ending a resting run asks first, Escape keeps it`)
    await p.locator('.mlf-again input[type=file]').setInputFiles(as(flats(40), 'many.csv')); await rest.locator('.mlf-trouble').waitFor(); say(/another file/i.test(await rest.innerText()), `${AT}: another file with the same name is refused`); await look(on, 'another file')
    await p.locator('.mlf-again input[type=file]').setInputFiles(file); await result(p); say(/It has learned/.test(await now('has learned')), `${AT}: after the page was closed, the same file lets the run go on to its end`, await head())
    const again = await pictures(); say(drawn(again) && (await head()).includes(` on ${all} rows`), `${AT}: and the pictures and the number of rows are there as well`, `${again.join(', ')} ${await head()}`); quiet(on, 'large file')
    // stopped before it has learned anything
    await p.evaluate(() => scrollTo(0, 0)); await p.getByRole('button', { name: 'Start with a table' }).click(); await give(p, file); await ready(p); await train(p); await p.locator('[data-stop]').click(); await p.locator('.mlst-nothing').waitFor({ timeout: 20000 }); say(!/run=/.test(p.url()) && !await p.locator('.mlst-stage').count(), `${AT}: stopped during the first look, it says that nothing was learned`, await head()); quiet(on, 'stopped early')
  } finally { rmSync(dir, { recursive: true, force: true }) }

  // rows that are made while the model learns
  await p.goto(p.url().split('?')[0], { waitUntil: 'load' }); await p.getByRole('button', { name: 'Make a large one' }).click(); await p.getByText('4 GB').click(); await p.getByRole('button', { name: /^Use these/ }).click(); await ready(p); await train(p); await now('is learning'); await learns(); await pause()
  await p.goto(p.url().split('?')[0], { waitUntil: 'load' }); await p.locator('.mlst-going').waitFor({ timeout: 30000 }); say(/rests and can go on/.test(await p.locator('.mlst-going').innerText()), `${AT}: the first page says that a run rests`)
  await p.getByRole('button', { name: 'Show it' }).click(); await rest.waitFor({ timeout: 40000 }); await rest.getByRole('button', { name: 'Go on' }).click(); say(/It is learning: .+ on [\d,]+ rows and 10 columns/.test(await now('is learning')), `${AT}: made rows go on without a file, and the table is there again`, await head())
  await pause(); await rest.getByRole('button', { name: 'End the run' }).click(); await result(p); say(/Stopped early/.test(await now('Stopped')), `${AT}: ended while its page is open, it shows what it has learned`, await head())
  await p.evaluate(() => scrollTo(0, 0)); await ready(p); await train(p); await now('is learning'); await learns(); await pause(); await p.reload({ waitUntil: 'load' }); await rest.waitFor({ timeout: 40000 }); await rest.getByRole('button', { name: 'End the run' }).click(); await p.locator('.mlf-end').getByRole('button', { name: 'End it' }).click(); await rest.waitFor({ state: 'detached', timeout: 20000 })
  await p.goto(p.url().split('?')[0], { waitUntil: 'load' }); await p.waitForTimeout(1500); say(!await p.locator('.mlst-going').count(), `${AT}: an ended run is not offered again`); quiet(on, 'made rows'); await on.close()
}

/* ── Links and the keyboard, then all sizes ── */
/** Every sample of the list opens with a click. One that only the card has shows what is known of it, trains there and is found again. */
/** The server makes a sample itself, but of a part of it the rows are sent: the choice of the place says which it is, and the order is the same. */
async function sent() {
  for (const [model, whole] of [['linear-regression', true], ['gaussian-process', false]]) {
    const at = `${AT}?set=line-large&model=${model}`, far = standIn(), on = await open(at, { api: far.answer }), { page: p } = on; await ready(p); await part(p, 'where'); await place(p, 'The server'); await p.waitForTimeout(500)
    const words = await p.locator('#mlst-open').innerText(), told = /are sent there for this run/.test(words); await ready(p); await train(p); await result(p); const { data } = [...far.runs.values()].at(-1).order
    say(told === !whole && !!data?.set === whole, `${at}: ${whole ? 'nothing is sent, and nothing is said of it' : 'a part of its rows is sent, and that is said before'}`, `said ${told}, the order ${data?.set ? 'names the set' : 'brings rows'}`); quiet(on, `sent, ${model}`); await on.close()
  }
  // another question to a sample: its numbers are still those of the sample, until a column is left out
  const at = `${AT}?set=penguins`, far = standIn(), on = await open(at, { api: far.answer, size: 'phone' }), { page: p } = on, ask = async (words) => { await part(p, 'question'); await p.locator('#mlst-open').getByText(words, { exact: true }).first().click(); await ready(p) }, orderOf = async () => { await part(p, 'where'); await place(p, 'The server'); await p.waitForTimeout(400); const told = /are sent there for this run/.test(await p.locator('#mlst-open').innerText()); await ready(p); await train(p); await result(p); return { told, ...[...far.runs.values()].at(-1).order } }
  await ready(p); await ask('Make fewer columns'); const few = await orderOf(); say(few.data?.set === 'penguins' && !few.told, `${at}: asked for fewer columns, the server makes the sample itself`, `${few.model} ${Object.keys(few.data ?? {})} ${few.told}`)
  const again = p.url(); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear() }); await p.goto(again, { waitUntil: 'load' }); await result(p); await p.waitForTimeout(4000); const chapters = await p.locator('.mlst-analysis .mla-go').evaluateAll((l) => l.map((e) => e.dataset.go)); say(chapters.includes('map') && !/no longer at hand/.test(await p.locator('.mlst-analysis').innerText()), `${at}: and opened again the run has its rows, so the map of them is there`, chapters.join(' | ')); await shot(on, 'studio-fewer-again')
  await p.goto(BASE + at, { waitUntil: 'load' }); await ready(p); await ask('Find groups'); const groups = await orderOf(); say(groups.data?.set === 'penguins', `${at}: for groups as well`, `${groups.model} ${Object.keys(groups.data ?? {})}`)
  await p.goto(BASE + at, { waitUntil: 'load' }); await ready(p); await ask('Find groups'); await part(p, 'columns'); await p.locator('#mlst-open .mlst-tiles [role=checkbox]').first().click(); await ready(p); const part3 = await orderOf(); say(!part3.data?.set && part3.told !== undefined, `${at}: without one of its columns the rows are sent`, `${Object.keys(part3.data ?? {})}`); quiet(on, 'another question'); await on.close()
}
/** The address keeps its sample until somebody leaves it: when the page is loaded again before the sample is there, and when it does not come. */
async function address() {
  const file = (u) => /\/penguins[\w.-]*\.js$/.test(u.pathname), at = `${AT}?set=penguins`, on = await open(AT), { page: p } = on, asks = () => new URL(p.url()).searchParams.get('set'), kept = [], waits = []
  await p.route(file, (r) => { waits.push(r) })
  for (const go of [() => p.goto(BASE + at, { waitUntil: 'domcontentloaded' }), () => p.reload({ waitUntil: 'domcontentloaded' })]) { const n = waits.length; await go(); await soon(async () => waits.length, (k) => k > n); await p.waitForTimeout(700); kept.push(asks()) }
  say(kept.join() === 'penguins,penguins', `${at}: while the sample is on its way, the address keeps it, also when the page is loaded again`, kept.join()); await p.unroute(file); await Promise.all(waits.map((r) => r.continue().catch(() => {})))
  await ready(p); await says(p, /Take Palmer penguins/, `${at}: and it arrives`)
  await p.route(file, (r) => r.abort()); await p.reload({ waitUntil: 'domcontentloaded' }); await p.locator('.mlf-trouble').waitFor({ timeout: 30000 }); await p.waitForTimeout(400); say(asks() === 'penguins', `${at}: a sample that did not arrive stays in the address, so that loading the page again helps`, `${asks()}`)
  await p.unroute(file); await p.reload({ waitUntil: 'load' }); await ready(p); await p.getByRole('button', { name: 'Another table' }).click(); await p.locator('.mlst-drop').waitFor(); await p.waitForTimeout(400); say(asks() === null, `${at}: “Another table” takes it out`, `${asks()}`); await on.close()
}
/** What the page says while the card learns in rounds: how much is right and on which pictures, how far it is, and how long it still takes. */
async function rounds() {
  const size = (t) => (/^A few/.test(t) ? 0 : +/\d+/.exec(t)[0] * (/min/.test(t) ? 60 : 1)), calm = (list) => list.every((t) => /^(About \d+ min|About [1-5]0 s|A few seconds) left\.$/.test(t)) && list.every((t, i) => !i || size(t) < size(list[i - 1])), changes = (list) => list.filter((v, i) => v && v !== list.slice(0, i).findLast(Boolean))
  const words = leftWords(), told = []; for (let t = 0; t <= 200; t += 0.5) told.push(words((200 - t) * 1000 * (1 + 0.15 * Math.sin(t)), 'one'))
  say(calm(changes(told)) && changes(told).length >= 8, `${AT}: the time left is said in calm steps that only get smaller`, changes(told).join(' ')); say(words(300000, 'another') === 'About 5 min left.' && words(NaN, 'another') === '', `${AT}: and begins anew with another run`)
  const sift = onlyMeasured(), frames = sift([1, 50, 100, 150, 200, 250].map((step, i) => ({ step, values: { loss: 1, held: [2.4, 2.4, 0.4, 0.4, 0.3, 0.3][i], right: [0.1, 0.1, 0.8, 0.8, 0.9, 0.9][i] } })))
  say(frames.map((f) => f.values.held ?? '').join() === ',,0.4,,0.3,' && frames.every((f) => f.values.loss === 1), `${AT}: what was measured once a round is drawn where it was measured`, frames.map((f) => f.values.held ?? '').join())

  const only = sets.find((s) => s.only), server = standIn({ rounds: true })
  const spy = () => { window.seen = []; window.drawn = new Set(); const write = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { window.drawn.add(String(t)); return write.call(this, t, ...a) }; let last = ''; window.spy = setInterval(() => {
    const q = (s) => document.querySelector(s), e = q('.mlst-rounds'), b = e?.getBoundingClientRect(), text = (s) => e?.querySelector(s)?.innerText.trim() ?? '', now = e && { share: text('.mlst-rounds-share b'), where: text('.mlst-rounds-share > span > span'), foot: text('.mlst-rounds-foot > span'), left: text('.mlst-rounds-foot > span + span'), high: Math.round(b.height), step: +(q('.mls-count b')?.innerText.replace(/,/g, '') ?? 0), top: Math.round(b.top - q('.mlst-stage').getBoundingClientRect().top), bars: e.querySelectorAll('.mlst-rounds-bars > i').length, full: e.querySelectorAll('.mlst-rounds-bars > i[data-done]').length, said: e.querySelector('[aria-live]').textContent, head: [...document.querySelectorAll('.mlst-running > header .ml-small')].map((x) => x.innerText).join(' '), under: b.top >= (q('.mls-plot')?.getBoundingClientRect().bottom ?? 0) - 1, running: q('[data-stop]') !== null }
    if (now && JSON.stringify(now) !== last) { last = JSON.stringify(now); window.seen.push(now) }
  }, 30) }
  for (const [model, of, width] of [['convolutional-network', 'aside', 'wide'], ['convolutional-network', 'aside', 'phone'], ['neural-network', 'own', 'wide'], ['residual-network', 'own', 'narrow'], ['autoencoder', 'none', 'phone']]) {
    const at = `${AT}?set=${only.id}&model=${model}, ${width}`, on = await open(`${AT}?set=${only.id}&model=${model}`, { api: server.answer, size: width, calm: width === 'phone' }), { page: p } = on, all = settingsOn(only.id, model).params.rounds
    await ready(p); if (of === 'aside') { await part(p, 'model'); const list = await p.locator('#mlst-open').innerText(); say(list.includes(MODELS.find((m) => m.slug === model).title) && !/\bdigits?\b/i.test(list), `${at}: no model is said to read digits where clothes are to be told apart`, /.{0,80}\bdigits?\b/i.exec(list)?.[0]) }
    await p.evaluate(spy); await train(p); await result(p); await soon(() => p.locator('.mlst-rounds-foot').innerText(), (t) => /^All/.test(t), 30000); await p.waitForTimeout(100); const { seen, drawn } = await p.evaluate(() => { clearInterval(window.spy); return { seen: window.seen, drawn: [...window.drawn] } }), shares = changes(seen.map((s) => s.share)), last = seen.at(-1)
    const want = (r) => (r ? `${(100 * (of === 'own' && r === 1 ? (8 * rightAfter(1) + 0.09) / 9 : rightAfter(r))).toFixed(of === 'aside' ? 1 : 0)}%` : '–'), odd = seen.find((s) => s.share !== want(s.full)) // two rounds can come in one report; the first batch of all counts in round 1
    say(seen.length > 5 && seen[0].full === 0 && seen[0].bars === all && last.full === last.bars, `${at}: a bar for each of the ${all} rounds is there from the start, and fills`, JSON.stringify([seen[0], last]))
    const { aside = 0, size: batch } = { ...Object.fromEntries((await import(`../../../src/ml/models/${model}/model.js`)).default.params.map((q) => [q.id, q.def])), ...settingsOn(only.id, model).params }, per = Math.ceil(56000 * (1 - aside) / batch), late = seen.filter((s) => s.step && s.full !== Math.floor(s.step / per)) // the two are not written in the same moment
    say(late.length < seen.length / 5, `${at}: a round is over when its last step is, though the card counts its steps too high at first`, `${late.length} of ${seen.length}: ${JSON.stringify(late.slice(0, 3).map((s) => [s.step, s.full]))}`)
    if (of === 'none') say(seen.every((s) => !s.share && !/%/.test(s.said)), `${at}: a model without answers says no share`, shares.join())
    else {
      say(!odd && shares.length > 4, `${at}: the share is a dash until the first round is over, and then changes once a round to what was measured`, odd ? `${odd.share} after round ${odd.full}, and not ${want(odd.full)}` : shares.join())
      say(seen.every((s) => (of === 'aside' ? /on 5,600 pictures kept aside/ : /on the pictures it learns from/).test(s.where)), `${at}: it says on which pictures`, last.where)
      if (of === 'aside') say(drawn.some((t) => /Held-out loss/.test(t)) && drawn.some((t) => /0\.3[0-4]/.test(t)) && !drawn.some((t) => /2\.39/.test(t)), `${at}: the curve of the pictures kept aside begins with the first round, not before it`, drawn.filter((t) => /Held|2\.39|0\.3/.test(t)).join(' | '))
    }
    const left = changes(seen.map((s) => s.left).filter((t) => /left/.test(t))), said = changes(seen.filter((s) => s.running).map((s) => s.said))
    say(left.length > 1 && calm(left) && !seen.some((s) => /left/.test(s.head)), `${at}: how long it still takes stands beside the rounds and only gets smaller`, `${left.join(' ')} ${seen.find((s) => /left/.test(s.head))?.head ?? ''}`)
    say(said.length > 1 && said.length <= all, `${at}: a screen reader hears it once a round at most`, `${said.length} of ${all}: ${said[0]}`); say(new Set(seen.map((s) => s.high)).size === 1, `${at}: its height stays the same`, [...new Set(seen.map((s) => s.high))].join())
    say(new Set(seen.map((s) => s.top)).size === 1, `${at}: and its place: no word and no curve that comes pushes it away`, [...new Set(seen.map((s) => `${s.top}`))].join())
    say(seen.some((s) => s.under) === (width !== 'wide') && (width === 'wide' || seen.every((s) => s.under)), `${at}: it stands ${width === 'wide' ? 'beside' : 'under'} the curve`); say(new RegExp(`All ${all} rounds are done\\.`).test(last.foot) && /^It took /.test(last.left), `${at}: in the end it says how long it took`, `${last.foot} ${last.left}`)
    if (width === 'phone') say(await p.locator('.mlst-rounds-bars > i').first().evaluate((e) => getComputedStyle(e, '::after').transitionDuration.replace('s', '')) < 0.01, `${at}: for somebody who asked for less movement the bars don't grow`)
    await p.locator('.mlst-stage').scrollIntoViewIfNeeded(); await look(on, `rounds of ${model}`); await shot(on, `studio-rounds-${model}-${width}`)
    if (of === 'aside' && width === 'wide') { // its text was written for digits
      await through(p); await p.getByRole('button', { name: 'Report', exact: true }).click(); const sheet = p.frameLocator('dialog[open] iframe'); await sheet.locator('h1').waitFor({ timeout: 30000 }); const text = `${await sheet.locator('body').innerText()} ${await p.locator('.ml').innerText()}`
      say(text.length > 2000 && !/\bdigits?\b/i.test(text), `${at}: nothing on the page or in the report speaks of digits`, /.{0,60}\bdigits?\b.{0,40}/i.exec(text)?.[0].replace(/\s+/g, ' ')); await p.keyboard.press('Escape')
    }
    quiet(on, `rounds of ${model}`); await on.close()
  }

  // a way that sees all pictures in each step has settings of its own, and counts steps
  const at = `${AT}?set=${only.id}&model=neural-network`, on = await open(at, { api: standIn().answer }), { page: p } = on; await ready(p); await part(p, 'model')
  const value = (name) => p.locator('.mlst-params .ml-param', { hasText: name }).first().locator('output').innerText(), way = (name) => p.locator('.mlst-ways').getByText(name, { exact: true }).click(), { ways } = (await import('../../../src/ml/models/neural-network/model.js')).default, label = (id) => ways.find((w) => w.id === id).label, usual = await value('Rounds')
  await way(label('descent')); const own = settingsOn(only.id, 'neural-network', 'descent'), now = await soon(() => value('Rounds'), (t) => t !== usual), line = await p.locator('.mlst-card').innerText()
  say(now !== usual && now.replace(',', '') === String(own.params.rounds) && /takes about \d+ s/.test(line) && +/about (\d+) s/.exec(line)[1] <= 15 && await p.locator('[data-train]:not([disabled])').count() === 1, `${at}: gradient descent begins with settings of its own, and learns in seconds`, `${now} rounds: ${line}`)
  await way(label('adam')); say(await soon(() => value('Rounds'), (t) => t === usual) === usual, `${at}: and the other way has its settings again`)
  await way(label('descent')); await p.waitForTimeout(300); await train(p); await result(p, 400000); /* 2,000 rounds in this process, on a machine that may be busy */ say(!await p.locator('.mlst-rounds').count(), `${at}: where each step sees every picture, no rounds are shown`); quiet(on, 'gradient descent'); await on.close()

  // two of them beside each other
  const ids = [...server.runs.keys()].slice(0, 3), both = await open(`${AT}?compare=${ids[0]},${ids[2]}`, { api: server.answer }), { page: q } = both; await q.locator('.mla-side').waitFor({ timeout: 30000 }); await through(q); const text = await q.locator('.mlst').innerText()
  say(/Convolutional network/.test(text) && /Neural network/.test(text) && !/\b(class|kind) \d\b/i.test(text), `${AT}: runs on ${only.title} stand beside each other, and no class is a number`, text.slice(0, 200)); await look(both, 'runs of the card'); await shot(both, 'studio-rounds-compare'); quiet(both, 'runs of the card'); await both.close()
}
/** A table that is small enough to be read whole but has too many rows: all of them can be learned from in pieces. */
async function cut() {
  const dir = mkdtempSync(join(tmpdir(), 'studio-')), file = join(dir, 'long.csv'), n = 1_120_000, most = LIMITS.places.browser.rows
  try {
    writeFileSync(file, `a,b,c,y\n${Array.from({ length: n }, (_, i) => `${i % 97},${(i * 7) % 31},${(i * 3) % 11},${(i % 97) + 2 * ((i * 7) % 31)}`).join('\n')}\n`)
    const on = await open(AT), { page: p } = on, all = n.toLocaleString('en-US'), first = most.toLocaleString('en-US'), offer = p.locator('[data-pieces]'), words = () => p.locator('#mlst-open').innerText()
    await give(p, file); await offer.waitFor({ timeout: 90000 }); await ready(p); await part(p, 'data')
    const before = await words(); say(before.includes(`Only the first ${first} rows are used`) && /The file has about 1,1[12]0,000 rows/.test(before), `${AT}: a table of ${all} rows says how many of them are used, and how many there are`, before.slice(0, 300)); await look(on, 'a table that was cut'); await shot(on, 'studio-cut')
    await p.locator('.mlst-th', { hasText: /^c/ }).first().click().catch(() => {}); await p.keyboard.press('Escape'); const asked = await sentence(p)
    await offer.click(); const after = await soon(words, (t) => /Use the first/.test(t)); say(after.includes(`The first ${first} of about 1,1`) && !/Only the first/.test(after) && await sentence(p) === asked, `${AT}: “Learn from all rows, in pieces” takes them all, and what was chosen stays`, `${await sentence(p)} | ${after.slice(0, 200)}`)
    await offer.click(); say((await soon(words, (t) => /Only the first/.test(t))).includes(`Only the first ${first} rows`), `${AT}: and there is a way back`); await offer.click(); await soon(words, (t) => /Use the first/.test(t))
    await ready(p); await train(p); await p.locator('.mlf-flow').waitFor({ timeout: 30000 }); await result(p); const head = await p.locator('.mlst-running > header').innerText(); say(head.includes(` on ${all} rows and `), `${AT}: the model learned from all ${all} rows`, head); await shot(on, 'studio-cut-learned')
    // a model that needs all rows at once can't
    const { slug, title } = MODELS.find((m) => m.title && !m.stream && m.task === 'regression'); await p.goto(`${BASE}${AT}?model=${slug}`, { waitUntil: 'load' }); await give(p, file); await p.locator('.mlst-notes').waitFor({ timeout: 90000 }); await says(p, new RegExp(`with ${title}`), `${AT}: ${slug} learns from a part of them`); await ready(p); await part(p, 'data')
    say(!await offer.count() && (await words()).includes(`Only the first ${first} rows are used`), `${AT}: with ${slug}, which needs all rows at once, pieces are not offered`); quiet(on, 'a table that was cut'); await on.close()
  } finally { rmSync(dir, { recursive: true, force: true }) }
}
/** A zip of these texts: [[name, text]]. */
function zipOf(files) {
  const parts = [], list = []; let at = 0
  for (const [name, text] of files) {
    const raw = Buffer.from(text), data = deflateRawSync(raw), title = Buffer.from(name), head = (sign, more) => { const b = Buffer.alloc(more); b.writeUInt32LE(sign, 0); const o = more === 46 ? 6 : 4; b.writeUInt16LE(20, o); b.writeUInt16LE(8, o + 4); b.writeUInt16LE(0x5c21, o + 8); b.writeUInt32LE(crc32(raw), o + 10); b.writeUInt32LE(data.length, o + 14); b.writeUInt32LE(raw.length, o + 18); b.writeUInt16LE(title.length, o + 22); return b }
    const own = head(0x02014b50, 46); own.writeUInt32LE(at, 42); list.push(own, title); parts.push(head(0x04034b50, 30), title, data); at += 30 + title.length + data.length
  }
  const end = Buffer.alloc(22), size = list.reduce((a, b) => a + b.length, 0); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(size, 12); end.writeUInt32LE(at, 16)
  return Buffer.concat([...parts, ...list, end])
}
/** Packed files: read as they are, one of several tables is chosen, and one that gets large when it is unpacked is learned from in pieces. */
async function packed() {
  const flats = `size;price;town\n${Array.from({ length: 300 }, (_, i) => `${30 + i % 90},5;${900 + (i * 13) % 700};${['Oslo', 'Rome', 'Lima'][i % 3]}`).join('\n')}\n`, trees = `height,age,kind\n${Array.from({ length: 400 }, (_, i) => `${5 + i % 20},${10 + i % 70},${i % 20 > 9 ? 'oak' : 'fir'}`).join('\n')}\n`
  for (const size of ['narrow', 'wide']) {
    const on = await open(AT, { size }), { page: p } = on, words = () => p.locator('#mlst-open').innerText(), which = p.locator('.mlst-which')
    say(/\.gz or \.zip/.test(await p.locator('.mlst-drop').innerText()) && /\.gz,\.zip/.test(await p.locator('.mlst-drop input[type=file]').getAttribute('accept')), `${AT}, ${size}: packed files are named and can be chosen`)
    await give(p, { name: 'flats.csv.gz', mimeType: 'application/gzip', buffer: gzipSync(flats) }); await ready(p); await part(p, 'data'); const one = await words()
    say(/300 rows/.test(one) && /size/.test(one) && !await which.count(), `${AT}, ${size}: a packed table is read as it is`, one.slice(0, 200))
    await p.getByRole('button', { name: 'Another table' }).click(); await give(p, { name: 'both.zip', mimeType: 'application/zip', buffer: zipOf([['flats.csv', flats], ['sub/trees.csv', trees]]) }); await ready(p); await part(p, 'data'); await which.waitFor()
    const first = await words(), other = /flats\.csv/.test(await which.innerText()) ? 'sub/trees.csv' : 'flats.csv', rows = other === 'flats.csv' ? 300 : 400
    await look(on, 'a zip with two tables'); await shot(on, 'studio-zip')
    await p.getByRole('button', { name: 'Read it differently' }).click(); const back = p.locator('.mlst-choices .ml-param').filter({ hasText: 'Between two cells stands' }); await back.waitFor()
    await which.locator('.ant-select').click(); await p.locator('.ant-select-item-option').filter({ hasText: other }).last().click(); const next = await soon(words, (t) => t.includes(`${rows} rows`))
    say(!first.includes(`${rows} rows`) && next.includes(`${rows} rows`) && (await which.innerText()).includes(other) && (await back.innerText()).includes(other === 'flats.csv' ? 'Semicolon' : 'Comma'), `${AT}, ${size}: the other table of the file is read, with the signs that stand in it`, next.slice(0, 200))
    await says(p, other === 'flats.csv' ? /(town|price)/ : /kind/, `${AT}, ${size}: and the question fits it`)
    await p.locator('.mlst-choices .ml-param').filter({ hasText: 'The first row holds' }).locator('.ant-select').click(); await p.locator('.ant-select-item-option').filter({ hasText: 'Data already' }).last().click()
    say((await soon(words, (t) => t.includes(`${rows + 1} rows`))).includes(`${rows + 1} rows`), `${AT}, ${size}: read differently, it is still this table`, (await words()).slice(0, 200)); await look(on, 'another table of the zip')
    if (size === 'wide') { const again = other === 'flats.csv' ? 'sub/trees.csv' : 'flats.csv', k = 700 - rows; await which.locator('.ant-select').click(); await p.locator('.ant-select-item-option').filter({ hasText: again }).last().click(); await soon(words, (t) => t.includes(`${k} rows`)); await ready(p); await train(p); await result(p); const learned = await p.locator('.mlst-running > header').innerText(); say(learned.includes(` on ${k} rows `), `${AT}: a model learns from it`, learned) }
    quiet(on, 'packed files'); await on.close()
  }

  // two tables of more than 50 MB in one file: the beginning is shown, all rows of the one that was chosen are learned from
  const n = 3_000_000, line = (i, more) => `${i % 97},${(i * 7) % 31},${(i * 3) % 11},0.${1000 + i % 9000},${(i % 97) + 2 * ((i * 7) % 31) + more}`, text = (count, more) => { const out = ['a,b,c,d,y']; for (let i = 0; i < count; i++) out.push(line(i, more)); return `${out.join('\n')}\n` }
  const dir = mkdtempSync(join(tmpdir(), 'studio-')), file = join(dir, 'large.zip'), all = n.toLocaleString('en-US')
  try {
    writeFileSync(file, zipOf([['large.csv', text(3_200_000, 0)], ['second.csv', text(n, 1)]]))
    const on = await open(AT), { page: p } = on, words = () => p.locator('#mlst-open').innerText(), which = p.locator('.mlst-which'); await give(p, file); await ready(p); await part(p, 'data')
    const seen = await words(); say(/The first [\d,]+ of (about )?[23],[\d,]+ rows/.test(seen) && !await p.locator('[data-pieces]').count(), `${AT}: of a file that gets large unpacked the beginning is shown`, seen.slice(0, 200)); await shot(on, 'studio-zip-large')
    await which.locator('.ant-select').click(); await p.locator('.ant-select-item-option').filter({ hasText: 'second.csv' }).last().click(); await soon(() => which.innerText(), (t) => t.includes('second.csv')); await soon(words, (t) => !/still reading/.test(t))
    await ready(p); await train(p); await p.locator('.mlf-flow').waitFor({ timeout: 60000 }); await result(p); const head = await p.locator('.mlst-running > header').innerText(); say(head.includes(` on ${all} rows and `), `${AT}: and the model learns from all ${all} rows of the table that was chosen`, head)
    quiet(on, 'a large packed file'); await on.close()
  } finally { rmSync(dir, { recursive: true, force: true }) }
}

/* ── Tables that are no text ── */
const LITTLE = 'UEFSMRUEFYADFYADTBVgFQASAAAAACJCAAA+QgAAWkIAAHZCAACJQgAAl0IAAKVCAACzQgAAwUIAAC5CAABKQgAAZkIAAIFCAACPQgAAnUIAAKtCAAC5QgAAx0IAADpCAABWQgAAckIAAIdCAACVQgAAo0IAALFCAAC/QgAAKkIAAEZCAABiQgAAfkIAAI1CAACbQgAAqUIAALdCAADFQgAANkIAAFJCAABuQgAAhUIAAJNCAAChQgAAr0IAAL1CAAAmQgAAQkIAAF5CAAB6QgAAi0IVBhVQFVBcFWAVABVgFRAVBBUAEhwAAABgAQYNQCAMRGEcSKIsTOM8UCRNVGVdWKZtXOd9YCiOZGmeaKqubOu+FQQVKBUoTBUKFQASAAABAAAAAgAAAAMAAAAEAAAABQAAABUGFSwVLFwVYBUAFWAVEBUEFQASHAAAAGABAw2IRkQjohHRiGhENCIaEY2IRkQVBBU0FTRMFQYVABIAAAUAAABOb3J0aAUAAABTb3V0aAQAAABFYXN0FQYVIBUgXBVgFQAVYBUQFQQVABIcAAAAYAECDSRJkiRJkiRJkiRJkhUEGUw1ABgGc2NoZW1hFQYAFQglAhgEc2l6ZQAVAiUCGAVyb29tcwAVDCUCGAR0b3duJQBMHAAAABZgGRwZPCYAHBUIGTUABhAZGARzaXplFQAWYBagBBagBCaoAyYIKSwVBBUAFQIAFQAVEBUCADwpBhkmAGAAAAAmABwVAhk1AAYQGRgFcm9vbXMVABZgFqABFqABJuwEJqgEKSwVBBUAFQIAFQAVEBUCADwpBhkmAGAAAAAmABwVDBk1AAYQGRgEdG93bhUAFmAWoAEWoAEmmAYmyAUpLBUEFQAVAgAVABUQFQIAPBbAAxkGGSYAYAAAABbgBhZgJggW4AYAKCBwYXJxdWV0LWNwcC1hcnJvdyB2ZXJzaW9uIDI3LjAuMBk8HAAAHAAAHAAAACwBAABQQVIx' // 48 rows of size, rooms and town as Parquet
const cellsOf = (rows) => rows.map((r, i) => `<row r="${i + 1}">${r.map((v, j) => (typeof v === 'number' ? `<c r="${'ABCD'[j]}${i + 1}"><v>${v}</v></c>` : `<c r="${'ABCD'[j]}${i + 1}" t="inlineStr"><is><t>${v}</t></is></c>`)).join('')}</row>`).join('')
const bookOf = (sheets) => zipOf([['[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>'],
  ['xl/workbook.xml', `<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map(([n], i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
  ['xl/_rels/workbook.xml.rels', `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}</Relationships>`],
  ...sheets.map(([, rows], i) => [`xl/worksheets/sheet${i + 1}.xml`, `<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${cellsOf(rows)}</sheetData></worksheet>`])])
const arrayOf = (n, d) => { const head = `{'descr': '<f8', 'fortran_order': False, 'shape': (${n}, ${d}), }`, pad = 64 - (11 + head.length) % 64, b = Buffer.alloc(10 + head.length + pad + 1 + n * d * 8, ' '); b.write('\x93NUMPY\x01\x00', 'latin1'); b.writeUInt16LE(head.length + pad + 1, 8); b.write(head, 10); b.write('\n', 10 + head.length + pad); for (let i = 0; i < n * d; i++) b.writeDoubleLE(((i * 31) % 97) / 10, 11 + head.length + pad + i * 8); return b }
async function kinds() {
  const homes = (n) => [['size', 'rooms', 'price'], ...Array.from({ length: n }, (_, i) => [40.5 + (i * 7) % 60, 1 + i % 5, 120000 + ((i * 7) % 60) * 3000 + (i % 5) * 900])]
  for (const [name, buffer, want, rows, other, signs] of [
    ['homes.xlsx', bookOf([['Homes', homes(70)], ['Older', homes(50)]]), /^Take homes and predict price from 2 columns/, 70, ['Older', 50], /^The first row holds\s*Names of the columns$/],
    ['flats.parquet', Buffer.from(LITTLE, 'base64'), /^Take flats and /, 48, null, null], ['grid.npy', arrayOf(60, 3), /^Take grid and predict column 3 from 2 columns/, 60, null, null],
    ['stock.json', Buffer.from(JSON.stringify({ now: homes(40).slice(1).map(([size, , price]) => ({ size: String(size).replace('.', ','), town: TOWNS[size % 3 | 0], price })) })), /^Take stock and predict price from one column/, 40, null, /^Decimal sign\s*Point, 1\.5$/],
  ]) {
    const on = await open(AT, { size: name.endsWith('npy') ? 'narrow' : 'wide' }), { page: p } = on, words = () => p.locator('#mlst-open').innerText(), which = p.locator('.mlst-which'), again = p.getByRole('button', { name: 'Read it differently' }); await give(p, { name, mimeType: 'application/octet-stream', buffer }); await ready(p); await part(p, 'data')
    say(want.test((await sentence(p)).replace(/\s+/g, ' ')) && (await words()).includes(`${rows} rows`), `${AT}: ${name} is read as it is`, `${await sentence(p)} ${(await words()).slice(0, 120)}`); await look(on, name)
    if (signs) { await again.click(); const c = p.locator('.mlst-choices'); await c.waitFor(); say(signs.test((await c.innerText()).trim()), `${AT}: for ${name} only what makes sense can be read differently`, await c.innerText()) } else say(!await again.count(), `${AT}: nothing about ${name} can be read differently`)
    if (name.endsWith('json')) { await p.locator('.mlst-choices .ant-select').click(); await p.locator('.ant-select-item-option').filter({ hasText: 'Comma' }).last().click(); await says(p, /predict price from 2 columns/, `${AT}: ${name} with the other sign`); say(await soon(() => p.locator('.mlst-th').allInnerTexts().then((t) => t.join(' ')), (t) => /size\s*Number/.test(t)).then((t) => /size\s*Number/.test(t)), `${AT}: and its numbers are numbers`, (await p.locator('.mlst-th').allInnerTexts()).join(' ')) }
    if (other) { await which.locator('.ant-select').click(); await p.locator('.ant-select-item-option').filter({ hasText: other[0] }).last().click(); say((await soon(words, (t) => t.includes(`${other[1]} rows`))).includes(`${other[1]} rows`), `${AT}: the other sheet of ${name}`, (await words()).slice(0, 160)) }
    await ready(p); await train(p); await result(p); quiet(on, name); await on.close()
  }
  // JSON above the limit for a file that is held as a whole: all its rows are learned from
  const n = 1_400_000, dir = mkdtempSync(join(tmpdir(), 'studio-')), file = join(dir, 'large.json'), all = n.toLocaleString('en-US')
  try {
    const out = []; for (let i = 0; i < n; i++) out.push(`{"size":${40 + i % 97}.5,"rooms":${1 + i % 5},"price":${3000 * (i % 97) + 900 * (i % 5)}}`); const text = out.join(','); writeFileSync(file, `[${text}]`)
    const on = await open(AT), { page: p } = on; await give(p, file); await ready(p); const seen = await p.locator('#mlst-open').innerText(); say(/The first [\d,]+ of about 1,[34]\d\d,\d+ rows/.test(seen), `${AT}: of large JSON the beginning is shown`, seen.slice(0, 160))
    await train(p); await result(p); const head = await p.locator('.mlst-running > header').innerText(); say(head.includes(` on ${all} rows and `), `${AT}: and all ${all} rows are learned from`, head); quiet(on, 'large JSON'); await on.close()
    // the same, cut off in the middle: it opens well, and the training comes to the place where it ends
    writeFileSync(file, `[${text.slice(0, -1000)}`); const torn = await open(AT, { size: 'phone' }), { page: q } = torn; await give(q, file); await ready(q); await train(q); const box = q.locator('.mlst-running .mlf-trouble'); await box.waitFor({ timeout: 90000 })
    say(!/model/i.test(await box.locator('h3').innerText()) && await box.getByRole('button').count() === 1, `${AT}: a file that ends in the middle is what is said to be wrong, and one button helps`, await box.innerText()); await look(torn, 'a broken file'); await shot(torn, 'studio-kinds-torn')
    const [chooser] = await Promise.all([q.waitForEvent('filechooser', { timeout: 10000 }), box.getByRole('button', { name: 'Choose another file' }).click()]); await chooser.setFiles(as(flats(90))); await says(q, /Take flats and predict price/, `${AT}: the other file takes its place`)
    await ready(q); say(!await q.locator('.mlst-running').count() && await q.evaluate(() => scrollY) < 10, `${AT}: and the page is back at its sentence`); await train(q); await result(q); quiet(torn, 'another file'); await torn.close()
  } finally { rmSync(dir, { recursive: true, force: true }) }
}
async function samples() {
  const server = standIn(), on = await open(AT, { api: server.answer }), { page: p } = on, all = () => p.getByRole('button', { name: /^All \d+ samples/ }).click(), cards = p.locator('.mlst-all .mlst-tasks .mlst-sample')
  await all(); await cards.first().waitFor(); const names = await cards.locator('b').allInnerTexts(), texts = await cards.allInnerTexts(), wrong = []
  say(names.length === sets.filter((s) => ['classification', 'pictures', 'regression', 'clustering', 'reduction', 'anomaly'].includes(s.task)).length, `${AT}: the list of samples has them all`, names.length)
  say(!texts.some((t) => t.includes('`')), `${AT}: no raw signs in their texts`, texts.find((t) => t.includes('`')))
  for (const [i, name] of names.entries()) {
    if (i) { await all(); await cards.first().waitFor() }
    await cards.nth(i).click(); await p.locator('.mlst-sentence, .mlf-trouble, .mlst-trouble').first().waitFor({ timeout: 60000 }); await ready(p).catch(() => {})
    const set = sets.find((s) => s.title === name), now = await sentence(p).catch(() => p.locator('.mlst').innerText()), seen = set.only ? '.mlst-kinds li' : '.mlst-th'
    if (!now.replace(/\s+/g, ' ').startsWith('Take ') || !await p.locator('[data-train]:not([disabled])').count() || !await p.locator(seen).count() || !p.url().includes(`set=${set.id}`)) wrong.push(`${name}: ${now.slice(0, 120)}`)
    await p.getByRole('button', { name: 'Another table' }).click(); await p.locator('.mlst-drop').waitFor()
  }
  say(!wrong.length, `${AT}: each of the ${names.length} samples opens and can be trained`, wrong.join(' | ')); quiet(on, 'all samples'); await on.close()

  const only = sets.find((s) => s.only), named = []
  for (const { slug } of MODELS.filter((m) => m.title)) if ((await import(`../../../src/ml/models/${slug}/page.js`)).default.large?.gpu === only.id) named.push(slug)
  say([...modelsOnCard(only.id)].sort().join() === named.sort().join(), `${AT}: ${only.title} offers the models whose own pages name it`, `${modelsOnCard(only.id)} and ${named}`)
  const odd = []
  for (const slug of named) {
    const { params, ways } = (await import(`../../../src/ml/models/${slug}/model.js`)).default, on = settingsOn(only.id, slug), all = { ...Object.fromEntries(params.map((p) => [p.id, p.def])), ...on?.params }, known = Object.entries(on?.params ?? {}).every(([id, v]) => { const p = params.find((x) => x.id === id); return p && (p.choices ? p.choices.some(([c]) => c === v) : v >= p.min && v <= p.max) })
    const s = secondsOn(only.id, slug, all, ways?.[0]?.id); if (!on || !known || !(s > on.seconds / 2 && s < on.seconds * 2 && s < 120)) odd.push(`${slug}: ${known ? `${Math.round(s)} s said, ${on?.seconds} s measured` : 'a setting the model does not take'}`)
  }
  say(!odd.length, `${AT}: each of them begins with settings it takes, learns for less than two minutes, and the time said is the one measured`, odd.join(' | '))
  const at = `${AT}?set=${only.id}`, far = await open(`${at}&model=neural-network`, { api: server.answer }), q = far.page; await ready(q)
  await says(q, /Take Fashion-MNIST and predict the kind of clothes from 784 columns with Neural network on the graphics card/, `${at}&model=: the address brings the set and the model`)
  say(await q.locator('.mlst-kinds li').count() === only.classes && /Zalando/.test(await q.locator('#mlst-open .ml-credit').innerText()), `${at}: its kinds by name, and who made it`)
  say(/free now/.test(await q.locator('.mlst-card').innerText()) && await q.locator('.mlst-sentence [data-part]').count() === 2, `${at}: how the card is doing; only the set and the model can be changed`)
  await part(q, 'model'); say(await q.locator('.mlst-model').count() === named.length && !await q.getByRole('button', { name: /^All \d+ models|Find good settings/ }).count(), `${at}: only the models that the card has for pictures`)
  const rounds = q.locator('.mlst-params .ml-param', { hasText: 'Rounds' }).first(), value = () => rounds.locator('output').innerText(), first = await value(), top = () => rounds.evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY)), stood = await top()
  say(first === String(settingsOn(only.id, 'neural-network').params.rounds) && /takes about \d+ s/.test(await q.locator('.mlst-card').innerText()) && !await q.getByRole('button', { name: 'Set back' }).count(), `${at}: it begins with the settings for the set and says how long it takes`, `${first} rounds, ${await q.locator('.mlst-card').innerText()}`)
  await rounds.locator('[role="slider"]').focus(); await q.keyboard.press('End'); await q.waitForTimeout(500); const long = await q.locator('.mlst-card').innerText(), stops = await q.locator('[data-train][disabled]').count(), changed = await value()
  say(changed !== first && stops === 1 && /would take about .+ Fewer rounds/.test(long) && /Neural network would take about .+, too long/.test(await q.locator('#mlst-open > footer').innerText()), `${at}: rounds at the far right would take too long, and it says so before Train`, `${changed} rounds: ${long}`); say(await top() === stood, `${at}: the sliders stay where they are when the sentence above them changes`, `${stood} and ${await top()}`)
  await q.locator('#mlst-open').getByRole('button', { name: 'Set back' }).first().click(); await q.waitForTimeout(300); say(await value() === first, `${at}: Set back leads to the settings for the set`, await value()); await ready(q)
  await q.locator('.mlst-model', { hasText: 'Autoencoder' }).click(); await says(q, /and make fewer columns out of 784 columns with Autoencoder/, `${at}: the question follows the model`); await q.locator('.mlst-model', { hasText: 'Neural network' }).click(); await ready(q)
  await train(q); await result(q); await q.waitForTimeout(800); const run = [...server.runs.values()].at(-1)
  say(run.where === 'gpu' && run.order.data.set === only.id && run.order.data.rows === only.rows && !run.order.data.x, `${at}: the order names the set and sends no row`, JSON.stringify(run.order.data).slice(0, 200))
  say(/Neural network on 70,000 rows and 784 columns, on the graphics card/.test(await q.locator('.mlst-running').innerText()), `${at}: what it learned from`)
  await through(q); say(/Ankle boot/.test(await q.locator('.mlst-analysis').innerText()), `${at}: the kinds have their names in the result`)
  const back = q.url(); quiet(far, only.title); await far.close()
  const again = await open(back.slice(back.indexOf(AT)), { api: server.answer }), r = again.page; await result(r); await says(r, /Take Fashion-MNIST and predict the kind of clothes from 784 columns with Neural network on the graphics card/, `${at}: the run is found again with its set`); quiet(again, 'found again'); await again.close()

  const queue = standIn({ line: true }), wait = await open(at, { api: queue.answer }), w = wait.page; await ready(w); await train(w); await w.locator('.mlf-waiting').waitFor({ timeout: 20000 })
  const offers = await w.locator('.mlf-waiting button').allInnerTexts(); say(offers.join() === 'Leave the line', `${at}: while it waits, no place is offered that does not have the pictures`, offers.join(' | ')); queue.go(); await result(w); quiet(wait, 'in the line'); await wait.close()

  const few = await open(at, { api: standIn({ left: 12 }).answer }), little = await soon(() => few.page.locator('.mlst-card').innerText(), (t) => /today/.test(t)); say(/you have 12 s left there for today/.test(little) && await few.page.locator('[data-train][disabled]').count() === 1, `${at}: who has less time left today than it takes hears it before Train`, little); await few.close()

  const off = await open(at, { api: standIn({ card: false }).answer, size: 'phone' }), o = off.page, line = await soon(() => o.locator('.mlst-card').innerText(), (t) => /off right now/.test(t))
  say(/off right now/.test(line) && await o.locator('[data-train][disabled]').count() === 1, `${at}: the card is off, and it says so`, line)
  await o.locator('.mlst-card').getByRole('button', { name: 'Handwritten digits' }).click(); await ready(o); await says(o, /Take Handwritten digits.+ in this browser/s, `${at}: the way to pictures that train here`); quiet(off, 'card off'); await off.close()
  const away = await open(at, { api: (route) => route.abort() }), lost = await soon(() => away.page.locator('.mlst-card').innerText(), (t) => /does not answer/.test(t)); say(/does not answer/.test(lost), `${at}: the server does not answer, and it says so`, lost); await away.close()
}
async function links() {
  const link = await open(`${AT}?model=k-means`), q = link.page
  say(/K-means is chosen/.test(await q.locator('.mlst-head').innerText()), `${AT}?model=: the page says which model is chosen`); await q.locator('.mlst-sample', { hasText: 'Three blobs' }).click(); await ready(q); say(/with K-means/.test(await sentence(q)), `${AT}?model=: and takes it`, await sentence(q)); await link.close()

  // the question follows the model that one comes with, and when that can't be, one sentence says so
  for (const [model, set, want, unfit] of [['k-means', 'penguins', /find groups by 4 columns with K-means/], ['linear-regression', 'penguins', /predict body mass \(g\) from .+ with Linear regression/], ['logistic-regression', 'concrete', /predict strength \(MPa\) from/, /Logistic regression is not used here\. It predicts a category, and .strength \(MPa\). is a number/]]) {
    const came = await open(`${AT}?model=${model}&set=${set}`), r = came.page; await ready(r); const now = (await sentence(r)).replace(/\s+/g, ' '), said = await r.locator('.mlst-unfit').allInnerTexts().then((t) => t.join(' '))
    say(want.test(now) && (unfit ?? /^$/).test(said), `${AT}?model=${model} with ${set}: what is asked suits the model, or it is said`, `${now} ${said}`); say(r.url().includes(`model=${model}`), `${AT}?model=${model}: stays in the address`, r.url())
    if (!unfit) { await train(r); await result(r) } quiet(came, model); await came.close()
  }
  const own = await open(AT), o = own.page; await o.locator('.mlst-sample', { hasText: 'Three blobs' }).click(); await ready(o); say(!await o.locator('#mlst-open .ml-credit').count(), `${AT}: a set that was made here names no makers`); await own.close()

  const keys = await open(AT), { page: p } = keys
  await p.getByRole('button', { name: 'Choose a file' }).focus(); await p.keyboard.press('Tab'); await p.keyboard.press('Enter'); await p.keyboard.type('a,b\n1,2\n2,4\n3,6\n4,8\n5,10\n6,12'); await p.keyboard.press('Tab'); await p.keyboard.press('Enter'); await ready(p)
  await says(p, /predict b from one column/, `${AT}: a table typed and read by keyboard alone`)
  await p.locator('[data-part="model"]').focus(); await p.keyboard.press('Enter'); await p.locator('#mlst-open').waitFor(); await p.getByRole('button', { name: 'Fold it away' }).focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(200)
  say(await p.evaluate(() => document.activeElement?.dataset.part) === 'model', `${AT}: folding a part gives the focus back`); await p.locator('[data-train]').focus(); await p.keyboard.press('Enter'); await result(p); quiet(keys, 'keyboard'); await keys.close()
}
async function sizes() {
  for (const size of process.env.SIZE?.split(',') ?? Object.keys(SIZES)) for (const theme of ['dark', 'light']) {
    const on = await open(AT, { size, theme, calm: theme === 'light' }), { page: p } = on
    await p.waitForTimeout(600); await look(on, 'empty'); await shot(on, `studio-${theme}-empty`)
    for (const name of ['All 30 samples', 'Make a large one', 'Saved work']) { await p.getByRole('button', { name: name.startsWith('All') ? /^All \d+ samples/ : name }).click(); await p.waitForTimeout(700); await look(on, name); await p.getByRole('button', { name: /^Close/ }).first().click() }
    await p.locator('.mlst-sample', { hasText: 'Palmer penguins' }).click(); await ready(p)
    for (const name of ['data', 'question', 'columns', 'model', 'where']) { await part(p, name); await look(on, name); await shot(on, `studio-${theme}-${name}`); await strip(on, name) }
    await p.locator('[data-train]').click(); await result(p); await through(p); await p.waitForTimeout(500); await look(on, 'result'); await shot(on, `studio-${theme}-result`); await strip(on, 'result')
    await on.close()
    const card = await open(`${AT}?set=fashion-mnist`, { size, theme, calm: theme === 'light', api: standIn().answer }); await ready(card.page)
    for (const name of ['data', 'model']) { await part(card.page, name); await look(card, `pictures on the card, ${name}`); await shot(card, `studio-${theme}-card-${name}`); await strip(card, `pictures on the card, ${name}`) }
    await card.close()
  }
}

export default async function studio() {
  for (const [name, test] of Object.entries({ waysIn, parts, after, silent, groups, places, itself, ended, beside, large, cut, packed, kinds, address, sent, rounds, samples, links, sizes })) if (!process.env.STUDIO || process.env.STUDIO.split(',').includes(name)) await test().catch(async (e) => { say(false, `${AT}: ${name} went to its end`, e.message.split('\n').slice(0, 3).join(' ').slice(0, 300)); await shot(last, `studio-${name}-stopped`).catch(() => {}) })
}
