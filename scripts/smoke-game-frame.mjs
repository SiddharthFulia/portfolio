// The frame every game stands in (GameShell.jsx, GamePanel.jsx), in all games
// and at six sizes: the goal is in sight before the first move, nothing is cut
// off or wider than the screen, no word runs over the edge of its button, Pause shows one card and "Go on" takes it away,
// and the game waits while its rules are open.
//
//   BASE_URL=http://localhost:4173 node scripts/smoke-game-frame.mjs [slug …]
import fs from 'node:fs'
import { chromium } from 'playwright'

const BASE = process.env.BASE_URL || 'http://localhost:4173'
const SIZES = [[1440, 900], [1366, 650], [1100, 700], [390, 844], [360, 640], [844, 390]]
const all = [...fs.readFileSync(new URL('../src/components/arcade/gameRegistry.js', import.meta.url), 'utf8').matchAll(/slug: '([\w-]+)'/g)].map((m) => m[1])
const games = process.argv.length > 2 ? process.argv.slice(2) : all

const browser = await chromium.launch({ channel: 'chrome' })
const queue = games.flatMap((game) => SIZES.map((size) => [game, size]))
let bad = 0

const frame = () => {
  const seen = (e) => { const r = e?.getBoundingClientRect(); return !!r && r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(e).visibility !== 'hidden' }
  const out = [], $ = (s) => document.querySelector(s), stage = $('.game-stage').getBoundingClientRect()
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`the page is ${document.documentElement.scrollWidth} wide`)
  if (![...document.querySelectorAll('.gp-goal, .game-says, .lr-goal, .game-bar-goal')].some(seen)) out.push('no goal in sight')
  if (stage.width < innerWidth * 0.5 || Math.min(stage.bottom, innerHeight) - Math.max(stage.top, 0) < innerHeight * 0.45) out.push(`the board shows ${Math.round(stage.width)} x ${Math.round(Math.min(stage.bottom, innerHeight) - stage.top)}`)
  for (const e of document.querySelectorAll('.gp *, .game-says, .game-bar *')) if (seen(e) && !e.closest('svg') && e.clientWidth > 1 && e.scrollWidth > e.clientWidth + 2 && !e.matches('.gp-head p')) out.push(`cut: ${e.className} "${e.textContent.slice(0, 24)}"`)
  for (const b of document.querySelectorAll('.game-shell button')) if (seen(b)) {
    const box = b.getBoundingClientRect(), walk = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), range = document.createRange()
    for (let n; (n = walk.nextNode());) if (n.data.trim() && seen(n.parentElement) && n.parentElement.getBoundingClientRect().width > 1 && !n.parentElement.closest('svg, .sr-only')) {
      range.selectNodeContents(n)
      const r = range.getBoundingClientRect(), over = Math.max(box.left - r.left, r.right - box.right, box.top - r.top - 3, r.bottom - box.bottom - 3)
      if (over > 1) out.push(`"${n.data.trim().slice(0, 24)}" stands ${Math.round(over)}px over the edge of its button`)
    }
  }
  return out
}

await Promise.all([0, 1, 2].map(async () => {
  while (queue.length) {
    const [game, [width, height]] = queue.shift(), touch = Math.min(width, height) < 700 && width < 1000, out = []
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch })
    const page = await context.newPage()
    page.on('pageerror', (e) => { if (!/Failed to fetch/.test(e.message)) out.push(`error: ${e.message.slice(0, 120)}`) })
    try {
      await page.goto(`${BASE}/codex/${game}`)
      await page.waitForSelector('.game-stage', { timeout: 20000 })
      await page.waitForTimeout(700)
      out.push(...await page.evaluate(frame))
      const start = page.locator('.game-overlay-go')
      if (await start.count()) await start.first().click()
      const pause = page.locator('.game-shell button[aria-label^="Pause"]')
      // Action games begin with the first press on the board or a key.
      const board = await page.locator('.game-stage').boundingBox(), at = [board.x + board.width / 2, board.y + Math.min(board.height, height - board.y) * 0.7]
      for (const begin of [() => (touch ? page.touchscreen.tap(...at) : page.mouse.click(...at)), () => page.keyboard.press('Enter'), () => page.keyboard.press('Space'), () => page.keyboard.press('ArrowUp'), () => page.keyboard.press('Space', { delay: 700 })]) {
        if (!await pause.count() || await pause.first().isEnabled()) break
        await begin()
        for (let wait = 0; wait < 8 && !await pause.first().isEnabled(); wait++) await page.waitForTimeout(100) // a busy PC takes its time
      }
      if (await pause.count() && !await pause.first().isEnabled()) out.push('did not start, so its pause was not tried')
      if (await pause.count() && await pause.first().isEnabled()) {
        await pause.first().click()
        await page.waitForTimeout(450)
        const cards = await page.locator('.game-overlay').count()
        // Powder pours on being painted while it stands still: no card there.
        if (game === 'powder' && !cards) await pause.first().click().catch(() => {})
        else if (cards !== 1) out.push(`${cards} cards after Pause`)
        else {
          const box = await page.locator('.game-overlay-in').boundingBox(), stage = await page.locator('.game-stage').boundingBox()
          if (box.y < stage.y - 1 || box.y + box.height > stage.y + stage.height + 1) out.push('the pause card is taller than the board')
          await page.locator('.game-overlay-go').click()
          await page.waitForTimeout(450)
          if (await page.locator('.game-overlay').count()) out.push('"Go on" left the card')
          // Whoever reads the rules loses no life meanwhile.
          if (game !== 'powder' && await page.locator('.game-shell button[aria-label^="Pause"]').count()) {
            await page.locator('.game-shell button[aria-label="Show rules"]').first().click()
            await page.waitForTimeout(300)
            await page.keyboard.press('Escape')
            await page.waitForTimeout(450)
            const waits = await page.locator('.game-overlay').count()
            if (waits !== 1) out.push(`${waits} cards after the rules`)
            else await page.locator('.game-overlay-go').click()
          }
        }
      }
    } catch (e) { out.push(e.message.split('\n')[0].slice(0, 140)) }
    if (out.length) { bad++; console.log(`FAIL ${game} ${width}x${height}: ${[...new Set(out)].join(' | ')}`) }
    await context.close()
  }
}))
await browser.close()
console.log(`${games.length} games at ${SIZES.length} sizes, ${bad} with findings`)
process.exit(bad ? 1 : 0)
