// The picture a chat app shows for a link to the home page: public/preview.jpg.
// It is the first screen of the home page without menu, buttons and scroll sign,
// so take it again when the words or the film change.
//
//   BASE=http://localhost:3190 node scripts/capture-preview.mjs     a server with the build runs
//   OUT=<file> ...                                                  write there instead
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const BASE = process.env.BASE || 'http://localhost:3190'
const OUT = process.env.OUT || fileURLToPath(new URL('../public/preview.jpg', import.meta.url))

const browser = await chromium.launch({ channel: 'chrome' })
// With reduced motion the film is one still picture, the same every time.
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'dark', reducedMotion: 'reduce' })
await page.goto(BASE, { waitUntil: 'load' })
await page.locator('.landing-still').waitFor()
await page.addStyleTag({ content: `
  header, .film-sign, .film-title a, .film ~ *, .film > .pointer-events-none, .landing-still, body > :not(#root) { display: none !important }
  .film-title .film-line { margin-bottom: 0 }
` })
await page.evaluate(() => document.fonts.ready)
await page.waitForTimeout(1500)
await page.screenshot({ path: OUT, type: 'jpeg', quality: 84 })
await browser.close()
