// How much room the stage of each model needs on a phone and a tablet upright, where all of it stands
// below each other: measured in the browser and written to src/ml/ui/model/rooms.js. The page keeps this
// room from the start, so nothing is pushed down when the first step comes, however late.
//
//   BASE_URL=http://localhost:4173 node scripts/ml/rooms.mjs              every model, about ten minutes
//   BASE_URL=http://localhost:4173 node scripts/ml/rooms.mjs k-means …    only these, the others stay
//
// To be run again when a model gets other pictures, phases, sentences or formulas. Needs a build that is served.
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { MODELS } from '../../src/ml/list.js'

const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url)('playwright')
const OUT = 'src/ml/ui/model/rooms.js', BASE = process.env.BASE_URL ?? 'http://localhost:4173', TABS = Number(process.env.TABS ?? 4)
const SCREENS = [320, 344, 360, 375, 384, 390, 393, 402, 412, 414, 428, 430, 440, 480, 540, 600, 744, 768, 800, 820] // phones and tablets as they are sold
const asked = process.argv.slice(2), todo = MODELS.map((m) => m.slug).filter((s) => !asked.length || asked.includes(s))
const old = await import(`../../${OUT}`).catch(() => ({})), rooms = { ...old.ROOMS }, widths = []

const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }))
async function measure(slug) {
  const on = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }), page = await on.newPage()
  try {
    await page.goto(`${BASE}/ml/${slug}`, { timeout: 90000 })
    await page.waitForFunction(() => document.querySelector('.mls-count b') && !document.querySelector('.mls-track[data-live]') && document.querySelector('.mlm-parts'), null, { timeout: 400000 })
    await page.waitForTimeout(600); await page.keyboard.press('Home'); await page.waitForTimeout(400) // the pictures as the first step shows them, the words with the room of all steps
    const got = []
    for (const [i, width] of SCREENS.entries()) {
      await page.setViewportSize({ width, height: 844 }); await page.waitForTimeout(450)
      const [layout, inner, ...high] = await page.evaluate(() => { const s = document.querySelector('.mls'); return [s.dataset.layout, s.clientWidth, ...['main', 'words', 'deck'].map((n) => { const e = s.querySelector(`.mls-${n}`), was = e.style.minHeight; e.style.minHeight = '0'; const h = Math.round(e.getBoundingClientRect().height); e.style.minHeight = was; return h })] })
      if (layout !== 'tall') throw new Error(`at ${width} px it stands side by side`)
      widths[i] = inner; got.push(high)
    }
    return [0, 1, 2].map((k) => got.map((h) => h[k]))
  } finally { await on.close() }
}
const lost = [], line = [...todo]
await Promise.all(Array.from({ length: Math.min(TABS, line.length) }, async () => {
  for (let slug; (slug = line.shift());) try { rooms[slug] = await measure(slug); console.log(`${slug}: ${rooms[slug].map((r) => r[5]).join(' + ')} px on a phone of 390`) } catch (e) { lost.push(slug); console.log(`${slug}: ${String(e).split('\n')[0].slice(0, 140)}`) }
}))
await browser.close()
if (widths.length) writeFileSync(OUT, `// Written by scripts/ml/rooms.mjs: the heights of the picture, the words and what stands below them, by the width of the stage.
export const WIDTHS = ${JSON.stringify(widths)}
export const ROOMS = {
${MODELS.filter((m) => rooms[m.slug]).map((m) => `  '${m.slug}': ${JSON.stringify(rooms[m.slug])},`).join('\n')}
}

/** From a width to the three heights. Between two widths the lower one of both: rather a few pixels too little than a hole. */
export const roomOf = (slug) => {
  const all = ROOMS[slug]
  return all && ((width) => {
    const i = WIDTHS.findIndex((w) => w >= width - 1)
    return i < 0 || (i === 0 && width < WIDTHS[0] - 1) ? null : all.map((h) => (i && Math.abs(WIDTHS[i] - width) > 1 ? Math.min(h[i - 1], h[i]) : h[i]))
  })
}
`)
console.log(`${todo.length - lost.length} of ${todo.length} measured${lost.length ? `, not: ${lost.join(', ')}` : ''}`)
process.exitCode = lost.length ? 1 : 0
