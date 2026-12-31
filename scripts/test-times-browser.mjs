// Clears a level of some games in Chrome, once quickly and once more slowly, and
// looks at what becomes of the time: kept in the browser, said to the page, on the
// card at the end and in the choice of levels. A guest sends nothing to the server.
//
//   BASE_URL=http://localhost:4173 node scripts/test-times-browser.mjs [slug …]
//   SHOTS=some/folder …   also pictures of the card and of the levels, at three sizes
//                         or at those of SIZES="320x568 740x360"
//   KEYS=1 …              opens every game instead, and looks whether each key that
//                         turns up in the browser is progress or left out on purpose
//
// Sokoban, Line Rider, Lights Out and Rush Hour are really solved. In the games on a
// canvas the first move is real, and the end of the level is brought near by hand.
import fs from 'node:fs'
import { chromium } from 'playwright'
import { mergeSave, isSave } from '../src/lib/player/saves.js'
import { press } from '../src/pages/arcade/LightsOut/engine.js'
import { solve as way, solved as out, start, unpack } from '../src/pages/arcade/RushHour/engine.js'
import { LEVELS as PARKS } from '../src/pages/arcade/RushHour/levels.js'
import { LEVELS as SLOPES } from '../src/pages/arcade/line-rider/levels.js'
import { solve as draw } from '../src/pages/arcade/line-rider/ride.js'
import { parse } from '../src/pages/arcade/sokoban/engine.js'
import { LEVELS as ROOMS } from '../src/pages/arcade/sokoban/levels.js'
import findWay from '../src/pages/arcade/sokoban/solver.js'
import { LEFT_OUT } from './saves-left-out.mjs'

const BASE = process.env.BASE_URL || 'http://localhost:4173', SHOTS = process.env.SHOTS
const SIZES = (process.env.SIZES || (SHOTS ? '1366x768 390x844 844x390' : '1366x768')).split(' ').map((s) => s.split('x').map(Number))
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
const json = JSON.stringify

const dark = Array(16).fill(0), lit = press(4, press(4, dark, 0), 10)
const park = unpack(PARKS.Easy[0]), steps = way(park.cars, start(park)), marks = [start(park)]
for (const { car, to } of steps.slice(0, -1)) marks.push(marks.at(-1).map((p, i) => (i === car ? to : p)))
const { steps: walk } = findWay(parse(ROOMS[0][1]))
const ARROW = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }
const round = (fn) => (page) => page.evaluate(fn)
const throwOne = async (page) => { await page.keyboard.down('ArrowLeft'); await wait(300); await page.keyboard.up('ArrowLeft'); await page.keyboard.press('Enter') }

// at: under which name the time is kept · first: the first move · end: what clears
// the level · again: how one comes to the same level once more · before: time that
// has passed already · peek: what the state of a round looks like in the code, to
// get hold of it
const GAMES = {
  sokoban: {
    at: '|1', first: (page) => page.keyboard.press(ARROW[walk[0]]),
    end: async (page) => { for (const s of walk.slice(1)) { await page.keyboard.press(ARROW[s]); await wait(130) } },
    card: 1700, moves: true,
  },
  'line-rider': {
    at: '|1', store: { 'linerider-levels': json({ open: 2, stars: {}, last: 0, tracks: { 0: draw(SLOPES[0]) } }) },
    first: (page) => page.keyboard.press('Space'), end: () => wait(5000), card: 3000, same: true,
    again: (page) => page.locator('.game-overlay button').last().click(),
  },
  'lights-out': {
    at: 'Easy|', store: { 'codex.lights-out.difficulty': '"Easy"', 'codex.lights-out.game': json({ mode: 'Easy', puzzle: { n: 4, lights: lit, fewest: 2 }, past: [], marks: lit, next: [], seconds: 0, hints: 0, revealed: false, known: false }) },
    first: (page) => page.locator('.lo-cell').nth(0).click(), end: (page) => page.locator('.lo-cell').nth(10).click(), card: 1500, once: true, map: false,
  },
  'rush-hour': {
    at: 'Easy|1', store: { 'codex.rush-hour.difficulty': '"Easy"', 'codex.rush-hour.game': json({ mode: 'Easy', puzzle: { ...park, shade: 0 }, past: marks.slice(0, -1), marks: marks.at(-1), next: [], seconds: 40, hints: 0, revealed: false, known: false }) },
    first: () => {}, before: 41500, card: 2500, once: true, // 40 s, and its clock runs as soon as the page is open
    end: async (page) => { await page.locator('.rh [role="button"]').first().dispatchEvent('click'); for (let i = 0; i < 6; i++) { await page.keyboard.press('ArrowRight'); await wait(60) } },
  },
  breakout: {
    at: 'Medium|1', peek: /cfg:\w+,any:/,
    first: async (page) => { await wait(1500); await page.keyboard.press('Enter') },
    end: round(() => { const s = window.__round, one = s.bricks.find((b) => b.alive), ball = s.balls[0]; for (const b of s.bricks) b.alive = b === one; s.left = 1; one.hp = 1; Object.assign(ball, { x: one.x + one.w / 2, y: one.y + one.h + 24, vx: 0.1, vy: -5 }) }),
    card: 2300,
  },
  'rope-cutter': {
    // The fourth: there the bulb still hangs after the first cut.
    at: 'Medium|4', store: { 'codex.rope-cutter.levels': json({ open: 5, last: 3, got: {} }) }, peek: /i:\w+,cfg:\w+,bulb:/, first: throwOne,
    end: round(() => { const s = window.__round; for (const l of s.links) l.cut = true; Object.assign(s.bulb, { x: s.pot[0], y: s.pot[1] - 30, px: s.pot[0], py: s.pot[1] - 34 }) }),
    card: 1300,
  },
  'angry-slings': {
    at: 'Medium|1', peek: /i:\w+,cfg:\w+,stones:/, first: throwOne,
    end: round(() => { for (const j of window.__round.jars) j.whole = false }),
    card: 1300,
  },
  golf: {
    at: 'Medium|', peek: /cfg:\w+,any:\w+,total:/, first: async (page) => { await page.keyboard.down('ArrowUp'); await wait(200); await page.keyboard.up('ArrowUp'); await page.keyboard.press('Escape') },
    end: async (page) => { await page.evaluate(() => { const s = window.__round; s.i = 8; s.card = Array(8).fill(3); s.total = 24; s.strokes = 1; s.holed = false; Object.assign(s.ball, { x: s.cup[0], y: s.cup[1], vx: 0.2, vy: 0 }) }) },
    again: (page) => page.locator('.game-overlay-go').click(), card: 4000, map: false,
  },
  'mini-rts': {
    at: 'Medium|', peek: /map:\w+\(\),units:/, first: () => {}, before: 2000,
    end: round(() => { for (const b of window.__round.buildings) if (b.side === 'enemy') b.hp = 0 }),
    again: (page) => page.locator('.game-overlay-go').click(), card: 4000, map: false, told: 'scoreboard',
  },
}

const browser = await chromium.launch({ channel: 'chrome' })
let bad = 0, checks = 0
const ok = (what, is, more = '') => { checks++; if (!is) { bad++; console.log(`FAIL ${what}`, more) } }

async function open(slug, { store = {}, peek } = {}, [width, height] = [1366, 768]) {
  const touch = width < 1000, ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch }), asked = []
  await ctx.addInitScript((kept) => {
    window.__said = []; window.__words = new Set()
    window.addEventListener('sid-result', (e) => window.__said.push(e.detail))
    const write = CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText = function (words, ...more) { window.__words.add(String(words)); return write.call(this, words, ...more) }
    // How many frames the board has drawn: on a busy PC it stands there before it draws.
    let frame = 0, last = -1
    window.__drawn = 0
    requestAnimationFrame(function next() { frame++; requestAnimationFrame(next) })
    for (const [kind, names] of [[CanvasRenderingContext2D, ['fillRect', 'fill', 'drawImage']], [WebGLRenderingContext, ['drawArrays', 'drawElements']], [WebGL2RenderingContext, ['drawArrays', 'drawElements']]]) for (const name of names) {
      const draw = kind.prototype[name]
      kind.prototype[name] = function (...given) { if (last !== frame && this.canvas.isConnected) { last = frame; window.__drawn++ } return draw.apply(this, given) }
    }
    if (!sessionStorage.getItem('begun')) for (const [k, v] of Object.entries(kept)) localStorage.setItem(k, v)
    sessionStorage.setItem('begun', '1')
  }, { 'sid-theme': 'dark', ...store })
  await ctx.route((url) => url.hostname !== 'localhost', (r) => { const { hostname, pathname } = new URL(r.request().url()); if (/^fonts\.(googleapis|gstatic)\.com$/.test(hostname)) r.continue(); else { asked.push(pathname); r.abort() } })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => { if (!/Failed to fetch/.test(e.message)) ok(`${slug}: no error`, false, e.message.slice(0, 160)) })
  if (peek) await page.route(/\/assets\/.*\.js$/, async (r) => {
    const res = await r.fetch(), code = await res.text()
    await r.fulfill({ response: res, body: code.replace(new RegExp(`\\{(?=${peek.source})`), ' window.__round={') })
  })
  await page.goto(`${BASE}/codex/${slug}`, { timeout: 60000 })
  await page.waitForSelector('.game-play > *', { state: 'attached', timeout: 60000 })
  if (await page.locator('.game-play canvas').count()) await page.waitForFunction(() => window.__drawn > 5, null, { timeout: 20000 }).catch(() => {}) // some draw only what changes
  await wait(1500)
  return { page, ctx, asked }
}
const kept = (page, slug) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), `codex.${slug}.times`)
const words = (page) => page.evaluate(() => { const drawn = [...window.__words].join(' | '); window.__words.clear(); return `${drawn} | ${document.querySelector('.game-overlay, .rh-box, .lo-sign')?.innerText.replace(/\s+/g, ' ') ?? ''}` })
const shoot = async (page, slug, what) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${slug}-${page.viewportSize().width}-${what}.png` }) }

const wanted = process.argv.slice(2)
if (process.env.KEYS) {
  // A key of either list. The names of what is left out: * is one part.
  const left = Object.keys(LEFT_OUT).map((k) => new RegExp(`^${k.replace(/[.]/g, '\\.').replaceAll('*', '[^.:]+')}$`))
  const all = [...fs.readFileSync(new URL('../src/components/arcade/gameRegistry.js', import.meta.url), 'utf8').matchAll(/slug: '([\w-]+)'/g)].map((m) => m[1])
  const seen = new Map(), games = wanted.length ? [...wanted] : all
  await Promise.all([0, 1].map(async () => {
    while (games.length) {
      const slug = games.shift(), { page, ctx } = await open(slug)
      await page.locator('.game-stage').click({ position: { x: 200, y: 160 }, force: true }).catch(() => {})
      for (const key of ['Enter', 'ArrowLeft', 'ArrowUp', 'Space', 'ArrowRight', '1', 'a', 'Enter']) { await page.keyboard.press(key); await wait(150) }
      await wait(1500)
      await page.goto(`${BASE}/robots.txt`) // what a game writes when one leaves
      for (const [k, v] of await page.evaluate(() => Object.entries(localStorage))) seen.set(k, [slug, v])
      await ctx.close()
    }
  }))
  for (const [k, [slug, v]] of seen) {
    const save = isSave(k), out = left.some((r) => r.test(k))
    ok(`${k} (${slug}) is on one list`, save !== out, save ? 'both' : 'neither')
    if (save) ok(`${k} stays as it is when merged with itself`, mergeSave(k, v, v) === v)
  }
  console.log(`${seen.size} keys turned up in the browser.`)
} else for (const [slug, game] of Object.entries(GAMES)) for (const size of SIZES) {
  if (wanted.length && !wanted.includes(slug)) continue
  const { page, ctx, asked } = await open(slug, game, size), name = SHOTS ? `${slug} at ${size.join('x')}` : slug, best = []
  try { for (const round of game.once ? [1] : [1, 2]) {
    const from = Date.now()
    await game.first(page)
    await wait(round === 1 ? 700 : 2200)
    if (round === 1) { // time rests meanwhile
      await page.locator('[aria-label="Show rules"]').click(); await wait(4000); await page.keyboard.press('Escape'); await wait(400)
      const on = page.locator('.game-overlay button', { hasText: 'Go on' })
      if (await on.count()) { await on.click(); await wait(200) }
    }
    await words(page)
    await game.end(page)
    const passed = Date.now() - from
    await wait(game.card)
    await shoot(page, slug, `card${round}`)
    const text = await words(page), said = await page.evaluate(() => window.__said.splice(0)), now = (await kept(page, slug))?.[game.at]
    best.push(now?.time)
    const line = said.find((s) => s.kind === 'time'), [difficulty, level] = game.at.split('|')
    ok(`${name}, round ${round}: a time is kept`, now?.time > 0, json(await kept(page, slug)))
    if (round === 1) ok(`${name}: it rests while the rules lie over it`, now?.time - (game.before ?? 0) < passed - 2500, `${now?.time} of ${passed}`)
    ok(`${name}, round ${round}: it is said once`, said.filter((s) => s.kind === 'time').length === 1, json(said))
    ok(`${name}, round ${round}: with game, difficulty and level`, line?.game === slug && line.difficulty === difficulty && line.level === level, json(line))
    ok(`${name}, round ${round}: in whole numbers`, said.every((s) => Number.isSafeInteger(s.value) && Number.isSafeInteger(s.seconds)), json(said))
    if (game.moves) ok(`${name}, round ${round}: the fewest moves too`, now?.moves > 0 && said.filter((s) => s.kind === 'moves').length === 1, json([now, said]))
    if (round === 1) ok(`${name}: the first time is the best`, /\byour best\b/.test(text) && !/over your best/.test(text), text)
    else if (game.same) ok(`${name}: the same way is as fast`, best[1] === best[0] && /as fast as your best/.test(text), text)
    else ok(`${name}: the slower one is not`, best[1] === best[0] && line?.value > best[0] && /\d s over your best/.test(text), `${text} ${best}`)
    if (round === 1 && game.map !== false) {
      if (slug !== 'line-rider' && slug !== 'sokoban') await wait(2500) // the next level opens by itself
      await page.keyboard.press('m')
      await wait(500)
      await shoot(page, slug, 'map')
      const stop = page.locator('.lm-stop').nth(level - 1), label = await stop.getAttribute('aria-label')
      ok(`${name}: the choice of levels shows it`, /best time \d+:\d\d/.test(label) && (await stop.locator('.lm-time').innerText()) === label.match(/best time (\S+)/)[1], label)
      if (!game.once) { await stop.click(); await wait(900) }
    } else if (round === 1 && !game.once) { await game.again(page); await wait(900) }
  }
  } catch (err) { ok(`${name}: it can be played`, false, err.message.slice(0, 300)) }
  ok(`${name}: nothing goes to the server`, !asked.some((p) => /player|score/.test(p)), json(asked))
  await ctx.close()
}
await browser.close()
console.log(`${checks} checks, ${bad} wrong.`)
process.exit(bad ? 1 : 0)
