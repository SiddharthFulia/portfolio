// The heart in the corner of a game's end card: no title lies under it, however many like
// the game. A round of Flappy ends by itself; into its card go the titles of all games and
// the boards of all sizes, and what is measured is the text, not its box.
//
//   BASE_URL=http://localhost:4173 node scripts/smoke-end-heart.mjs
import fs from 'node:fs'
import { chromium } from 'playwright'

const BASE = process.env.BASE_URL || 'http://localhost:4173'
const root = new URL('../src/', import.meta.url)
// Every sentence on a line that names a title, except the games' own names: they head the page, never the card.
const names = new Set([...fs.readFileSync(new URL('components/arcade/gameRegistry.js', root), 'utf8').matchAll(/title: (['"])(.+?)\1/g)].map((m) => m[2]))
const titles = new Set()
for (const f of fs.readdirSync(root, { recursive: true }).map(String).filter((x) => /arcade|Runner/.test(x) && /\.jsx?$/.test(x) && !/gameRegistry/.test(x)))
  for (const line of fs.readFileSync(new URL(f.replaceAll('\\', '/'), root), 'utf8').split('\n')) if (/\b(title|says|head)\b|CARDS/.test(line) && !/^\s*(\/\/|\*)/.test(line))
    for (const [, , said] of line.matchAll(/(['"`])((?:(?!\1).){3,30})\1/g)) { const word = said.replace(/\$\{[^}]*\}/g, '88').replaceAll('\\u00ad', ''); if (/^[A-Z8]/.test(word) && !/[{}<>=;/]/.test(word) && !names.has(word)) titles.add(word) }
const SIZES = [[360, 640], [390, 844], [844, 390], [1366, 768], [1920, 1080]]
const BOARDS = [[0, 0], [300, 420], [330, 560], [360, 660], [560, 370], [800, 300], [620, 520], [1000, 640]] // 0: as the page has it
const LIKES = [0, 48, 4354, 12_800, 999_949]

const browser = await chromium.launch({ channel: 'chrome' })
let bad = 0, looks = 0
for (const [width, height] of SIZES) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 900, isMobile: width < 900 })
  let likes = 0
  page.on('pageerror', (e) => { bad++; console.log('FAIL', e.message) })
  await page.route(/\/api\/games\//, (r) => r.fulfill({ json: { status: true, data: { games: { flappy: { likes, plays: 400, seconds: 9000 } }, mine: [] } }, headers: { 'access-control-allow-origin': '*' } }))
  for (likes of LIKES) {
    await page.goto(`${BASE}/codex/flappy`)
    await page.locator('.game-stage').waitFor(); await page.waitForTimeout(1500)
    for (let i = 0; i < 80 && !await page.locator('.game-overlay-in > .heart').count(); i++) { if (i % 20 === 0) await page.keyboard.press('Space'); await page.waitForTimeout(400) }
    await page.locator('.game-overlay-in > .heart').waitFor({ timeout: 5000 }); await page.waitForTimeout(500)
    const { wrong, shown, n } = await page.evaluate(({ titles, BOARDS }) => {
      const card = document.querySelector('.game-overlay-in'), over = card.parentElement, h2 = card.querySelector('h2'), said = card.querySelector('[role=status]'), wrong = []
      const heart = () => [...card.querySelectorAll('.heart-drawn, .heart b')].map((x) => x.getBoundingClientRect())
      let n = 0
      for (const [w, h] of BOARDS) {
        Object.assign(over.style, w ? { inset: 'auto', left: 0, top: 0, width: `${w}px`, height: `${h}px` } : { inset: '', width: '', height: '' })
        for (const t of titles) {
          h2.textContent = t; n++
          const text = document.createRange(); text.selectNodeContents(said)
          const hit = [...text.getClientRects()].some((a) => heart().some((b) => a.width && b.width && a.left < b.right + 1 && a.right > b.left - 1 && a.top < b.bottom && a.bottom > b.top))
          if (hit) wrong.push(`${w || 'own'}x${h || 'own'} "${t}"`)
        }
      }
      return { wrong, n, shown: card.querySelector('.heart b')?.textContent ?? '' }
    }, { titles: [...titles], BOARDS })
    looks += n; bad += wrong.length
    console.log(wrong.length ? 'FAIL' : 'ok  ', `${width}x${height}`, `${likes} likes, "${shown}"`, wrong.slice(0, 6).join(' | '), wrong.length > 6 ? `and ${wrong.length - 6} more` : '')
    if (process.env.SHOTS) { await page.evaluate(() => { const o = document.querySelector('.game-overlay'); o.removeAttribute('style'); o.querySelector('h2').textContent = 'Into the lanterns' }); await page.screenshot({ path: `${process.env.SHOTS}/end-${width}-${likes}.png` }) }
  }
  await page.close()
}
await browser.close()
console.log(`${titles.size} titles, ${looks} looks, ${bad} wrong`)
process.exit(bad ? 1 : 0)
