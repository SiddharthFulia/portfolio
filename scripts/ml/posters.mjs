// The pictures of the models for the menu, the search and link previews: the drawing of
// the card (scripts/ml/pictures.mjs) on the ground of the site, in both themes.
//
//   node scripts/ml/posters.mjs              those that are missing
//   node scripts/ml/posters.mjs k-means …    these again      --all   every one
//   node scripts/ml/posters.mjs --pages=http://localhost:4173      /ml, and /ml/studio with a sample, as they look there
//
// public/media/ml-<slug>.{dark,light}.webp is 1600 × 1000, the same with -400 is 400 × 250
// and at most 8 KB, because a search loads many of them. Needs playwright; the browser writes
// the files itself.
import { chromium } from 'playwright'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { FAMILIES } from '../../src/ml/families.js'
import { MODELS } from '../../src/ml/list.js'

const OUT = 'public/media', LIST = `${OUT}/manifest.json`, THEMES = ['dark', 'light']
const asked = process.argv.slice(2).filter((a) => !a.startsWith('--')), all = process.argv.includes('--all')
const files = (slug) => THEMES.flatMap((t) => [`${OUT}/ml-${slug}.${t}.webp`, `${OUT}/ml-${slug}.${t}-400.webp`])
const site = process.argv.find((a) => a.startsWith('--pages='))?.slice(8)
const todo = site ? [] : MODELS.filter((m) => (asked.length ? asked.includes(m.slug) : all || !files(m.slug).every((f) => existsSync(f))))
if (!todo.length && !site) { console.log(`All ${MODELS.length} models have their pictures.`); process.exit() }

const look = ['src/styles/tokens.css', 'src/ml/stage/tones.css'].map((f) => readFileSync(f, 'utf8')).join('\n')
const page = (tone) => `<!doctype html><style>${look}
  body { margin: 0; width: 1600px; height: 1000px; display: grid; place-items: center; background: radial-gradient(60% 70% at 50% 46%, color-mix(in srgb, var(--ml-${tone}) 13%, transparent), transparent), rgb(var(--bg-c)); }
  svg { width: 1280px; height: 800px; overflow: visible; }</style><svg viewBox="0 0 160 100" stroke-linecap="round" stroke-linejoin="round"></svg>`
/** A picture as WebP in another size, drawn and written by the browser. */
const webp = async (tab, png, width, height, quality) => Buffer.from((await tab.evaluate(async ([png, w, h, q]) => {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d')
  g.imageSmoothingQuality = 'high'
  g.drawImage(await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob()), 0, 0, w, h)
  return c.toDataURL('image/webp', q)
}, [png.toString('base64'), width, height, quality])).split(',')[1], 'base64')

const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' })) // the one that is installed, when Playwright has none of its own
const tab = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
/** The picture in both sizes, the small one light enough for a list of many. */
const save = async (file, png) => {
  writeFileSync(`${file}.webp`, await webp(tab, png, 1600, 1000, 0.82))
  for (const quality of [0.8, 0.65, 0.5, 0.35]) {
    const small = await webp(tab, png, 400, 250, quality)
    if (small.length > 8192 && quality > 0.35) continue
    writeFileSync(`${file}-400.webp`, small); break
  }
}
const note = (slug, title) => {
  const both = (end) => Object.fromEntries(THEMES.map((t) => [t, `/media/${slug}.${t}${end}.webp`])), list = JSON.parse(readFileSync(LIST, 'utf8'))
  list[slug] = { title, poster: both(''), thumb: both('-400') }
  writeFileSync(LIST, JSON.stringify(list, null, 2))
  console.log(slug)
}
const drawings = {}
try {
  for (const [slug, path, title] of site ? [['ml', '/ml', 'Machine Learning'], ['ml-studio', '/ml/studio', 'ML Studio']] : []) {
    for (const theme of THEMES) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.25, colorScheme: theme }), own = await context.newPage()
      await own.addInitScript((t) => localStorage.setItem('sid-theme', t), theme)
      await own.goto(site + path, { waitUntil: 'load', timeout: 90000 })
      await own.waitForSelector('.ml h1')
      await own.addStyleTag({ content: '.kn-box { display: none }' }) // the cards that look out of the Workbench come and go
      if (slug === 'ml-studio') { await own.locator('.mlst-sample', { hasText: 'Palmer penguins' }).click(); await own.waitForSelector('[data-train]') } // with a table it says what it is for
      await own.waitForTimeout(slug === 'ml' ? 9000 : 2500) // the field on /ml has learned by then
      await save(`${OUT}/${slug}.${theme}`, await own.screenshot())
      await context.close()
    }
    note(slug, title)
  }
  for (const m of todo) {
    const { [m.slug]: svg } = drawings[m.family] ??= (await import(pathToFileURL(`src/ml/ui/hub/drawings/${m.family}.js`))).default
    if (!svg) { console.warn(`${m.slug} has no drawing yet: node scripts/ml/pictures.mjs ${m.slug}`); process.exitCode = 1; continue }
    await tab.setContent(page(FAMILIES.find((f) => f.id === m.family).tone))
    await tab.$eval('svg', (el, svg) => { el.innerHTML = svg }, svg)
    for (const theme of THEMES) {
      await tab.$eval('html', (el, t) => { el.dataset.theme = t }, theme)
      await save(`${OUT}/ml-${m.slug}.${theme}`, await tab.screenshot())
    }
    note(`ml-${m.slug}`, m.title)
  }
} finally { await browser.close() }
