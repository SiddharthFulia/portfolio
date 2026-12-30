// Opens tools of /tools in Chrome and uses them.
//
//   BASE_URL=http://localhost:4173 node scripts/test-tools-browser.mjs                 all
//   BASE_URL=… node scripts/test-tools-browser.mjs pdf compress-image                  a shelf, or one tool
//   ONLY=cases …   only the cases        ONLY=pages …   only the look at every page
//   SHOTS=<folder> …   also saves a picture of every page, wide and on a phone
//
// Needs a build that is served (npm run build, npm run preview); never the live site.
//
// Every page: no error, a heading, nothing wider than the window, no text under 12 px,
// nothing to press under 44 px on a phone, every field with a name, and after a reload the
// work is there again (a secret tool must have forgotten it).
//
// Cases, in scripts/tool-cases/<shelf>.mjs next to the ones of test-tools.mjs:
//   { files: ["photo.jpg"], with: { quality: 50 }, check: async (out, help) => … }
//        out     [{ name, bytes, type, note }], what the download buttons give; out.text is all text of the result
//   { files: ["broken.pdf"], error: /not a PDF/ }
//   { do: async (page, help) => … }       a page of its own kind: use it, then return or throw
//   expect: /…/ names errors of the page that a case causes on purpose.
//   check and do return false or throw when something is wrong (assert is fine).
// help: file(name), image(bytes) -> { width, height, at(x, y) -> [r, g, b, a] },
//       pdf(bytes, password) -> pdf-lib document, words(bytes) -> text of each page, zip(bytes) -> { name: bytes },
//       sound(bytes) -> { seconds, channels, rate, loudest }, save(button) -> { name, bytes }
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { PDFDocument } from '@cantoo/pdf-lib'
import { unzipSync } from 'fflate'
import { chromium } from 'playwright'
import { TOOL_CATEGORIES } from '../src/tools/categories.js'
import { OWN_TOOLS } from '../src/tools/registry.js'
import { toolFiles, typeOf } from './tool-files.mjs'

const BASE = (process.env.BASE_URL ?? 'http://localhost:4173').replace(/\/$/, '')
if (/siddharthfulia\.com/.test(BASE)) throw new Error('Never against the live site')
const { ONLY, SHOTS } = process.env
const asked = process.argv.slice(2)
const tools = OWN_TOOLS.filter((t) => !asked.length || asked.includes(t.cat) || asked.includes(t.slug))
const cases = {}
for (const c of TOOL_CATEGORIES) { const f = new URL(`tool-cases/${c.id}.mjs`, import.meta.url); if (existsSync(f)) Object.assign(cases, (await import(f)).default) }

const problems = []
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] })
const context = async (phone) => {
  const c = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1366, height: 850 }, isMobile: phone, hasTouch: phone, colorScheme: phone ? 'light' : 'dark', acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'], reducedMotion: 'reduce' })
  await c.addInitScript((t) => { try { if (!localStorage.getItem('sid-theme')) localStorage.setItem('sid-theme', t) } catch { /* a sandboxed preview has no storage */ } }, phone ? 'light' : 'dark')
  // The server is not part of these tests; a tool that needs it gets no answer.
  await c.route((u) => /^(http|ws)/.test(u.protocol) && !['localhost', '127.0.0.1'].includes(u.hostname), (r) => r.abort())
  return c
}
const first = await (await context(false)).newPage()
await first.goto('about:blank')
const file = await toolFiles(first)

// What a preview held back is told by the browser, and is what it is there for.
const watch = (page, tool, what, expected) => {
  page.on('pageerror', (e) => expected?.test(e.message) || problems.push(`${tool.slug} (${what}): page error ${e.message}`))
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|CORS|is sandboxed|Content Security Policy/.test(m.text()) && !expected?.test(m.text())) problems.push(`${tool.slug} (${what}): ${m.text().slice(0, 240)}`) })
}
const helpFor = (page) => ({
  file, page, assert,
  image: async (bytes, type = 'image/png') => {
    const r = await page.evaluate(async ([b64, type]) => {
      const b = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type }))
      const c = new OffscreenCanvas(b.width, b.height), x = c.getContext('2d'); x.drawImage(b, 0, 0)
      const d = x.getImageData(0, 0, b.width, b.height).data; let s = ''
      for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode(...d.subarray(i, i + 32768))
      return { width: b.width, height: b.height, d: btoa(s) }
    }, [Buffer.from(bytes).toString('base64'), type])
    const d = Buffer.from(r.d, 'base64')
    return { width: r.width, height: r.height, at: (x, y) => [...d.subarray((y * r.width + x) * 4, (y * r.width + x) * 4 + 4)] }
  },
  pdf: (bytes, password) => PDFDocument.load(bytes, { password }),
  words: async (bytes, password) => {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
    const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), password, verbosity: 0 }).promise
    return Promise.all(Array.from({ length: doc.numPages }, async (_, i) => (await (await doc.getPage(i + 1)).getTextContent()).items.map((t) => t.str).join(' ').trim()))
  },
  zip: (bytes) => unzipSync(new Uint8Array(bytes)),
  sound: (bytes) => page.evaluate(async (b64) => {
    const a = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer)
    let loudest = 0; for (let k = 0; k < a.numberOfChannels; k++) for (const v of a.getChannelData(k)) loudest = Math.max(loudest, Math.abs(v))
    return { seconds: a.duration, channels: a.numberOfChannels, rate: a.sampleRate, loudest }
  }, Buffer.from(bytes).toString('base64')),
  save: async (button) => {
    const [d] = await Promise.all([page.waitForEvent('download', { timeout: 20_000 }), button.click()])
    return { name: d.suggestedFilename(), bytes: readFileSync(await d.path()) }
  },
})

// ── A look at every page ─────────────────────────────────────────────
async function look(tool, page, phone) {
  await page.goto(`${BASE}/tools/${tool.slug}`)
  await page.locator('.tl-page h1').waitFor({ timeout: 20_000 })
  await page.waitForFunction(() => !document.querySelector('.tl-page [aria-label="Loading"]'), null, { timeout: 20_000 })
  await page.waitForTimeout(350)
  const found = await page.evaluate((phone) => {
    const out = []
    if (document.documentElement.scrollWidth > innerWidth) { const wide = [...document.querySelectorAll('.tl-page *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.tl-table')).at(-1); out.push(`wider than the window by ${document.documentElement.scrollWidth - innerWidth} px (${wide?.tagName} ${String(wide?.className).slice(0, 60)})`) }
    if (document.querySelector('.tl-page')?.innerText.includes('could not be loaded')) out.push('could not be loaded')
    const box = document.querySelector('.tl-page')
    for (const e of box.querySelectorAll('button, a, input, select, textarea, [role=switch], [role=slider]')) {
      const r = e.getBoundingClientRect(), s = getComputedStyle(e)
      if (!r.width || s.visibility === 'hidden' || s.opacity === '0') continue
      const name = e.getAttribute('aria-label') || e.labels?.[0]?.innerText || (e.getAttribute('aria-labelledby') && 'x') || e.innerText || e.title || e.placeholder
      if (!name?.trim()) out.push(`${e.tagName} ${e.type ?? ''} without a name (${String(e.className).slice(0, 50)})`)
      if (phone && !e.closest('p, .ant-slider, .tl-switch') && (r.height < 43.5 || r.width < 30)) out.push(`only ${Math.round(r.width)} x ${Math.round(r.height)} px on a phone: ${name?.trim().slice(0, 30)} (${String(e.className).slice(0, 50)})`)
    }
    const small = new Set()
    for (const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT); w.nextNode();) { const e = w.currentNode.parentElement; if (w.currentNode.data.trim() && e.getClientRects().length && !e.closest('svg, canvas, iframe, [data-preview]') && parseFloat(getComputedStyle(e).fontSize) < 12) small.add(`${getComputedStyle(e).fontSize} text: ${w.currentNode.data.trim().slice(0, 30)}`) }
    return [...new Set([...out, ...small])].slice(0, 6)
  }, phone)
  found.forEach((f) => problems.push(`${tool.slug} (${phone ? 'phone' : 'wide'}): ${f}`))
  if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: `${SHOTS}/${tool.slug}-${phone ? 'phone' : 'wide'}.png` }) }
}

// ── The cases ────────────────────────────────────────────────────────
const DONE = '.tl-result, .tl-result-line, .tl-answer, .tl-panel .tl-note[data-kind=error]'
async function use(tool, c, page) {
  const help = helpFor(page)
  await page.goto(`${BASE}/tools/${tool.slug}${c.with ? `?${new URLSearchParams(c.with)}` : ''}`)
  await page.locator('.tl-page h1').waitFor({ timeout: 20_000 }) // not a panel: a page of its own may have none
  await page.waitForFunction(() => !document.querySelector('.tl-page [aria-label="Loading"]'))
  if (c.do) { if (await c.do(page, help) === false) throw new Error('is not as it should be'); return }
  await page.locator('.tl-page input[type=file]').first().setInputFiles(c.files.map(file))
  const go = page.locator('.tl-page .tl-actions .ant-btn-primary').first()
  await page.waitForTimeout(150)
  if (await go.count() && !(await page.locator(DONE).count())) { if (await go.isDisabled()) throw new Error('its button stays off with these files'); await go.click() }
  await page.locator(DONE).first().waitFor({ timeout: c.wait ?? 30_000 })
  await page.waitForFunction(() => !document.querySelector('.tl-panel[aria-busy=true]'), null, { timeout: c.wait ?? 30_000 })
  const wrong = await page.locator('.tl-panel .tl-note[data-kind=error]').allInnerTexts()
  if (c.error) { if (!wrong.length) throw new Error('gave a result instead of an error'); if (/^That did not work/.test(wrong[0].replace(/^[^:]+: /, ''))) throw new Error(`says only “${wrong[0]}”`); if (c.error !== true && !c.error.test(wrong.join(' '))) throw new Error(`says “${wrong.join(' ')}”`); return }
  if (wrong.length) throw new Error(`says “${wrong.join(' ')}”`)
  const out = []
  for (const line of await page.locator('.tl-results .tl-result-line').all()) {
    const { name, bytes } = await help.save(line.getByRole('button', { name: 'Download' }))
    out.push({ name, bytes, type: typeOf(name), note: await line.locator('.tl-hint').innerText() })
  }
  out.text = [await page.locator('.tl-answer').allInnerTexts(), await page.locator('.tl-answer textarea').evaluateAll((l) => l.map((e) => e.value))].flat().join('\n')
  if (await c.check(out, help) === false) throw new Error('the result is wrong')
}

const jobs = []
if (ONLY !== 'cases') for (const t of tools) for (const phone of [false, true]) jobs.push([t, phone ? 'phone' : 'wide', (p) => look(t, p, phone), phone])
let used = 0
if (ONLY !== 'pages') for (const t of tools) {
  const mine = (cases[t.slug] ?? []).filter((c) => c.files || c.do)
  used += mine.length
  for (const [i, c] of mine.entries()) jobs.push([t, `case ${i + 1}, ${c.files?.map((f) => f.name ?? f).join(' + ') ?? 'use'}${c.with ? ` ${JSON.stringify(c.with)}` : ''}`, (p) => use(t, c, p), !!c.phone, c.expect])
}
const next = async () => {
  for (let job; (job = jobs.shift());) {
    const [tool, what, run, phone, expected] = job
    const c = await context(phone), page = await c.newPage()
    page.setDefaultTimeout(15_000)
    watch(page, tool, what, expected)
    try { await run(page) } catch (e) { problems.push(`${tool.slug} (${what}): ${e.message.split('\n')[0].slice(0, 300)}`) }
    await c.close()
  }
}
await Promise.all(Array.from({ length: Number(process.env.AT_ONCE ?? 4) }, next))
await browser.close()
console.log(`${tools.length} tools opened, ${used} cases used in the browser`)
if (problems.length) { console.error(`\n${problems.length} problem(s):\n  ${[...new Set(problems)].join('\n  ')}`); process.exit(1) }
console.log('All right.')
