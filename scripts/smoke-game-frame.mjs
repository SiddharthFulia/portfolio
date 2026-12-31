// The frame every game stands in (GameShell.jsx, GamePanel.jsx), in all games
// and at six sizes: the goal is in sight before the first move, nothing is cut
// off or wider than the screen, no word runs over the edge of its button, Pause shows one card and "Go on" takes it away,
// and the game waits while its rules are open. On a phone held sideways every
// level can be pressed, for somebody with a best score too, and with the
// settings of Custom open. Those are in the window however far the page is
// scrolled, and a game waits behind them.
//
//   BASE_URL=http://localhost:4173 node scripts/smoke-game-frame.mjs [slug …]
//   SIZE=844x390 …   at this size only
import fs from 'node:fs'
import { chromium } from 'playwright'

const BASE = process.env.BASE_URL || 'http://localhost:4173'
const SIZES = [[1440, 900], [1366, 650], [1100, 700], [390, 844], [360, 640], [844, 390]].filter((size) => !process.env.SIZE || size.join('x') === process.env.SIZE)
const SIDEWAYS = [[740, 360], [667, 375], [844, 390]] // the last one is the size the other checks go on with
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

// Every button of the levels: high enough for a finger, whole in its panel and
// in the window without scrolling the page, and nothing lies over it. The numbers
// above are not cut for it.
const levels = () => {
  const out = [], panel = document.querySelector('.game-numbers')?.getBoundingClientRect(), at = `at ${innerWidth}x${innerHeight}`
  for (const b of document.querySelectorAll('.game-modes [role="radio"]')) {
    const r = b.getBoundingClientRect(), name = `the level ${b.textContent.trim()}`, hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    if (r.height < 43.5) out.push(`${name} is ${Math.round(r.height)}px high ${at}`)
    if (r.top < panel.top - 1 || r.bottom > panel.bottom + 1 || r.left < panel.left - 1 || r.right > panel.right + 1) out.push(`${name} lies outside its panel ${at}`)
    if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) out.push(`${name} lies outside the window ${at}`)
    else if (!b.contains(hit)) out.push(`${name} lies under ${hit?.className || hit?.tagName || 'nothing'} ${at}`)
  }
  const numbers = document.querySelector('.game-numbers > :first-child:not(.game-modes)'), cut = numbers ? numbers.scrollHeight - numbers.clientHeight - 2 : 0
  if (cut > 1) out.push(`the numbers are cut by ${cut}px ${at}`)
  return out
}
const settings = () => {
  const r = document.querySelector('.game-modes [id$="-panel"]')?.getBoundingClientRect(), at = `at ${innerWidth}x${innerHeight}${scrollY ? `, scrolled by ${Math.round(scrollY)}px` : ''}`
  if (!r) return []
  if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) return [`the settings of Custom lie outside the window ${at}`]
  return r.top < document.querySelector('.game-bar').getBoundingClientRect().bottom - 1 ? [`the settings of Custom lie under the title bar ${at}`] : []
}
const round = () => {
  const button = (name) => !!document.querySelector(`.game-shell button[aria-label^="${name}"]`)
  return { runs: button('Pause'), waits: button('Resume'), open: !!document.querySelector('.game-modes [id$="-panel"]'), cards: document.querySelectorAll('.game-overlay').length, says: document.querySelector('.gp')?.innerText }
}

await Promise.all([0, 1, 2].map(async () => {
  while (queue.length) {
    const [game, [width, height]] = queue.shift(), touch = Math.min(width, height) < 700 && width < 1000, out = []
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch }), sideways = touch && width > height
    if (sideways) await context.addInitScript((key) => { if (!localStorage.getItem(key)) localStorage.setItem(key, '12340') }, `codex.${game}.best`)
    const page = await context.newPage()
    page.on('pageerror', (e) => { if (!/Failed to fetch/.test(e.message)) out.push(`error: ${e.message.slice(0, 120)}`) })
    try {
      await page.goto(`${BASE}/codex/${game}`)
      await page.waitForSelector('.game-stage', { timeout: 20000 })
      await page.waitForTimeout(700)
      const tryLevels = async () => {
        for (const [w, h] of SIDEWAYS) {
          await page.setViewportSize({ width: w, height: h })
          for (const y of [9999, 0]) { await page.evaluate((to) => scrollTo(0, to), y); await page.waitForTimeout(100); out.push(...await page.evaluate(settings)) }
          out.push(...await page.evaluate(levels))
        }
      }
      out.push(...await page.evaluate(frame))
      if (sideways) await tryLevels()
      const pause = page.locator('.game-shell button[aria-label^="Pause"]')
      // Action games begin with the first press on the board or a key.
      const board = await page.locator('.game-stage').boundingBox(), at = [board.x + board.width / 2, board.y + Math.min(board.height, height - board.y) * 0.7]
      const play = async () => {
        const start = page.locator('.game-overlay-go')
        if (await start.count()) await start.first().click()
        for (const begin of [() => (touch ? page.touchscreen.tap(...at) : page.mouse.click(...at)), () => page.keyboard.press('Enter'), () => page.keyboard.press('Space'), () => page.keyboard.press('ArrowUp'), () => page.keyboard.press('Space', { delay: 700 })]) {
          if (!await pause.count() || await pause.first().isEnabled()) break
          await begin()
          for (let wait = 0; wait < 8 && !await pause.first().isEnabled(); wait++) await page.waitForTimeout(100) // a busy PC takes its time
        }
      }
      await play()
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
      const custom = page.locator('.game-modes [role="radio"]', { hasText: 'Custom' })
      if (sideways && await custom.count()) {
        await custom.first().evaluate((b) => b.click()) // reached or not, that is told above
        await page.waitForTimeout(300)
        const before = out.length
        await tryLevels()
        for (let i = before; i < out.length; i++) out[i] += ' with Custom'
        // In the middle of a round: it waits behind the settings, a press beside
        // them closes them and it goes on. One that was paused by hand stays so.
        const beside = () => page.touchscreen.tap(board.x + board.width - 24, board.y + board.height / 2), open = () => custom.first().evaluate((b) => b.click())
        await beside()
        await page.waitForTimeout(300)
        await play() // Rhythm Tap has its pause only while a song plays
        for (const byHand of await page.locator('.game-shell button:is([aria-label^="Pause"], [aria-label^="Resume"])').count() ? [false, true] : []) {
          let now
          for (let go = 0; go < 4; go++) { // some rounds are over before a robot is ready
            if ((await page.evaluate(round)).open) await beside()
            await play()
            // Life and Powder have no start card, they only stand still
            if ((await page.evaluate(round)).waits) await page.locator('.game-shell button[aria-label^="Resume"]').first().evaluate((b) => b.click())
            await page.waitForTimeout(100)
            if (byHand) await pause.first().evaluate((b) => b.click()).catch(() => {})
            await open()
            await page.waitForTimeout(350)
            now = await page.evaluate(round)
            if (now.open && (now.runs || now.waits)) break
          }
          if (!now.open || !(now.runs || now.waits)) { out.push('no round lasted long enough to open the settings in it'); break }
          if (now.runs) out.push('the game goes on behind the settings of Custom')
          if (now.cards) out.push('a card stands beside the settings of Custom')
          await page.waitForTimeout(900)
          if ((await page.evaluate(round)).says !== now.says) out.push('its numbers move while the settings of Custom are open')
          await beside()
          await page.waitForTimeout(300)
          now = await page.evaluate(round)
          if (now.open) out.push('a press on the board leaves the settings of Custom open')
          if (now.waits !== byHand) out.push(byHand ? 'paused by hand, it goes on after the settings of Custom' : 'it stands still after the settings of Custom')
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
