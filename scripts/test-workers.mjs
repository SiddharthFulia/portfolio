// Every worker of the site at work, in the built site: the page it belongs to is opened and
// used until an answer comes back. Worth a run after any change to `worker` in vite.config.js.
//
//   npx vite preview --port 4173 &  BASE_URL=http://localhost:4173 node scripts/test-workers.mjs [name …]
//   BROWSER=firefox     in another browser, when Playwright has it
//
// Needs the build in dist (or DIST=…), never the live site.
import { createRequire } from 'node:module'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

const { chromium, firefox } = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url)('playwright')
const BASE = process.env.BASE_URL ?? 'http://localhost:4173', DIST = process.env.DIST ?? 'dist', only = process.argv.slice(2)

/* ── What the build holds: worker file ← the file that starts it ──── */
const files = readdirSync(path.join(DIST, 'assets'), { recursive: true }).map(String).filter((f) => f.endsWith('.js')), built = new Map()
for (const f of files) for (const m of readFileSync(path.join(DIST, 'assets', f), 'utf8').matchAll(/new Worker\(new URL\("?([^")]+?\.js)"/g)) built.set(m[1].split('/').pop(), f.replace(/-[0-9a-f]{8}\.js$/, ''))

/* ── How each comes to work ───────────────────────────────────────── */
const pause = (p, ms) => p.waitForTimeout(ms)
const button = (p, name) => p.getByRole('button', { name }).first().click({ timeout: 8000 })
const at = (...places) => async (p) => { await pause(p, 3500); for (const [x, y] of places) { await p.mouse.click(x, y); await pause(p, 700) } }
const text = (words) => async (p) => { const t = p.locator('textarea:visible').first(); await t.fill(words, { timeout: 15000 }) }
const file = (name, mimeType, buffer) => async (p) => { await p.locator('input[type=file]').first().setInputFiles({ name, mimeType, buffer }) }
const picture = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAFUlEQVR4nGP8z4APMOGVHbHSAEEsAROxCnMTAAAAAElFTkSuQmCC', 'base64')
const pdf = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF')
/** Without its page (a room needs the server of the games): the same question the page would ask. */
const asked = (message) => async (p, url) => { await p.evaluate(([url, m]) => { new Worker(url, { type: 'module' }).postMessage(m) }, [`/assets/work/${url}`, message]) }

const WORK = [ // started by, the address, what one does there
  ['Checkers', '/codex/checkers', at([374, 470], [423, 422])],
  ['ChineseCheckers', '/codex/chinese-checkers', at([421, 514], [408, 491], [434, 491])],
  ['NineMensMorris', '/codex/nine-mens-morris', at([274, 226])],
  ['Reversi', '/codex/reversi', at([423, 325])],
  ['ConnectFour', '/codex/connect-four', (p) => button(p, 'It begins')],
  ['Sokoban', '/codex/sokoban', async (p) => { await pause(p, 2000); await button(p, /Hint/) }],
  ['Sudoku', '/codex/sudoku'], ['bodies', '/codex/temple-runner'], ['scene', '/runner'], ['Science', '/science'],
  ['index', '/runner', async (p) => { await pause(p, 3000); await button(p, 'Play with your hand') }, 'hands.worker', 4], // ready, then what it sees in the pictures of the camera
  ['jsonpath', '/tools/jsonpath-tester'], ['regex', '/tools/regex-tester'],
  ['pattern', '/tools/find-replace', async (p) => { await text('one 1 two 22 three')(p); for (const s of await p.getByRole('switch').all()) await s.click(); await p.locator('input[type=text]:visible').first().fill('\\d+') }],
  ['lib', '/tools/blur-image', file('a.png', 'image/png', picture)],
  ['lock', '/tools/protect-pdf', async (p) => { await file('a.pdf', 'application/pdf', pdf)(p); await p.locator('input[type=password]').first().fill('a long word'); await button(p, /^Protect/) }],
  ['browser', '/tools/json-schema-check', async (p) => { for (const t of await p.locator('textarea:visible').all()) { const v = await t.inputValue(); await t.fill(v ? `${v} ` : '{"type":"object"}') } }, 'worker'], ['browser', '/tools/rename-files', async (p) => { await file('holiday 1.txt', 'text/plain', Buffer.from('a'))(p); await pause(p, 1500); for (const s of await p.locator('[role=switch]:visible, [type=checkbox]:visible').all()) await s.click({ timeout: 1500 }).catch(() => {}); await p.locator('input:not([type=file]):not([type=checkbox]):visible').first().fill('[0-9]+') }, 'worker'],
  ['avatar', '/play', async (p) => { await button(p, 'Change clothes'); await pause(p, 3000); for (const t of (await p.locator('[role=dialog] [role=tab]:visible, [role=dialog] [role=radio]:visible').all()).slice(0, 8)) await t.click({ timeout: 1000 }).catch(() => {}) }, 'sewing.worker'],
  ['Table', '/play', asked({ id: 1, question: [[['table', 360, 280, 80, 0, 0, 2, false, ['#1d5c46', '#123c2e', '#2b7a5e']]]] }), 'bake.worker'],
  ['Ml', '/ml', null, 'learner'],
  ['index', '/ml/linear-regression', null, 'worker'],
  ['MlStudio', '/ml/studio', file('a.csv', 'text/csv', Buffer.from(`a,b\n${Array.from({ length: 60 }, (_, i) => `${i},${i * 2 + (i % 3)}`).join('\n')}`)), 'import.worker'],
  ['pieces-client', '/ml/studio', asked({ type: 'train', id: 1, slug: 'linear-regression', from: { made: { id: 'line-large', rows: 200000, seed: 1 } }, options: {} }), 'pieces-worker', 3], // rows that are made while it learns
]

const kind = process.env.BROWSER === 'firefox' ? firefox : chromium, camera = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']
const browser = kind === firefox ? await firefox.launch({ firefoxUserPrefs: { 'media.navigator.streams.fake': true, 'media.navigator.permission.disabled': true } }) : await chromium.launch({ args: camera }).catch(() => chromium.launch({ channel: 'chrome', args: camera }))
const context = await browser.newContext({ viewport: { width: 900, height: 700 } })
await context.addInitScript(() => {
  const Own = window.Worker, all = window.__workers = []
  const inWords = (d) => (d && typeof d === 'object' ? Object.entries(d).slice(0, 4).map(([k, v]) => `${k}: ${v && typeof v === 'object' ? (v.length !== undefined ? `${v.constructor.name} of ${v.length}` : `{ ${Object.keys(v).slice(0, 4).join(', ')} }`) : String(v).slice(0, 30)}`).join(', ') : String(d))
  window.Worker = class extends Own {
    constructor(url, options) {
      super(url, options)
      const one = this.one = { file: String(url).split('/').pop(), asked: 0, answers: 0, last: '', error: '' }; all.push(one)
      this.addEventListener('message', ({ data: d }) => { // word of how far it is does not count, and a failure is one
        if (d?.part !== undefined || d?.progress !== undefined || d?.type === 'progress') return
        if (d?.failed || d?.error) { one.error = String(d.failed ?? d.error?.message ?? d.error).slice(0, 120); return }
        one.answers++; one.last = inWords(d)
      })
      this.addEventListener('error', (e) => { one.error = e.message || 'it did not start' })
    }
    postMessage(...a) { this.one.asked++; return super.postMessage(...a) }
  }
})

const seen = new Map()
for (const [by, address, act, file, need = 1] of WORK) {
  if (only.length && !only.some((o) => `${by} ${address}`.includes(o))) continue
  const page = await context.newPage()
  let trouble = ''
  await page.goto(BASE + address, { waitUntil: 'load' }).catch((e) => { trouble = e.message.split('\n')[0] })
  await pause(page, 2500)
  const same = [...built].filter(([w, f]) => f.split(/[\\/]/).pop() === by && (!file || w.startsWith(file))).map(([w]) => w), own = same.length === 1 ? same[0] : null // two kits of tools share a name
  await act?.(page, own).catch((e) => { trouble = e.message.split('\n')[0].slice(0, 120) })
  for (let i = 0; i < 80; i++) { if ((await page.evaluate(() => window.__workers)).some((w) => (w.answers >= need || w.error) && (!own || w.file === own))) break; await pause(page, 500) }
  for (const w of await page.evaluate(() => window.__workers)) if (!seen.get(w.file)?.answers) seen.set(w.file, { ...w, address })
  console.log(`        ${address} ${trouble}`)
  await page.close()
}
await browser.close()

let wrong = 0
for (const [file, by] of [...built].sort((a, b) => a[1].localeCompare(b[1]))) {
  const w = seen.get(file), ok = w?.answers && !w.error
  if (!ok && !only.length) wrong++
  if (w || !only.length) console.log(`${ok ? 'works' : 'FAIL '}  ${by} → ${file.replace(/-[0-9a-f]{8}\.js$/, '')}  ${w ? `${w.address}, ${w.answers} answers, ${w.answers > 1 ? 'the last' : 'this one'}: ${w.last.replace(/\s+/g, ' ')}${w.error}` : 'was not started'}`)
}
console.log(only.length ? '' : `${built.size - wrong} of ${built.size} workers gave an answer.`)
process.exit(wrong ? 1 : 0)
