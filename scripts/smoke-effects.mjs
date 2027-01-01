// Do the signature effects work? For each one: it is on show and moving
// after landing with no input, it reacts to its trigger, its links lead
// somewhere, and reduced motion gets the calm version. Page errors fail the run.
// Every host except localhost is blocked, so nothing is ever sent.
// "headlines" covers every page: no letter of a headline may be on another text,
// button or field, from the first look until the footer.
// Before that, check-workbench.mjs: does the site list everything it has?
//
//   npm run build && npx vite preview        (port 4173)
//   node scripts/smoke-effects.mjs           all of them
//   node scripts/smoke-effects.mjs home lab  only these pages or effects
//   BASE_URL=http://localhost:3190 node scripts/smoke-effects.mjs

import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { watchHeadlines } from './headline-watch.mjs'
import kinds from './kinds-check.mjs'
import { sitemapPaths } from './site-map.mjs'

const BASE = (process.env.BASE_URL || `http://localhost:${process.env.PREVIEW_PORT || 4173}`).replace(/\/$/, '')
const ORIGIN = new URL(BASE).origin // the only server these tests may ask: other ports can hold other work
const ONLY = process.argv.slice(2)
const LANES = 3 // pages open at a time
const WAIT = 12_000

const IGNORED = [
  /Failed to load resource/i, /net::ERR_/i, /React Router Future Flag/i,
  /Download the React DevTools/i, /\[antd:/i, /ResizeObserver loop/i,
  /^Failed to fetch$/, // the 3D decoder on /contact comes from a blocked host
  /^Event$/, // so does the code editor of the algorithm pages
]
const ignorable = (msg) => !msg || IGNORED.some((re) => re.test(msg))

// Runs in the page from the first frame. Counts the different pictures the
// effect itself has shown on screen: canvases by their pixels, the rest by
// their inline transform or clip. The animated page backdrop is not counted.
const recorder = (sel) => {
  // Keep each WebGL picture until the next one, or it is wiped before we look.
  const real = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (type, opts) {
    return real.call(this, type, /^webgl/.test(type) ? { ...opts, preserveDrawingBuffer: true } : opts)
  }
  const pad = document.createElement('canvas')
  pad.width = pad.height = 48
  const g = pad.getContext('2d', { willReadFrequently: true })
  const seen = new Set()
  window.__fx = { frames: 0, last: '' }
  const look = () => {
    const parts = []
    for (const el of document.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect()
      if (r.width < 40 || Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) < 60) continue
      if (el.tagName !== 'CANVAS') { parts.push(el.style.transform + el.style.clipPath); continue }
      g.clearRect(0, 0, 48, 48)
      try { g.drawImage(el, 0, 0, 48, 48) } catch { continue }
      const d = g.getImageData(0, 0, 48, 48).data
      let ink = 0, hash = 0
      for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 24) ink++; hash = (hash * 31 + d[i] + d[i + 1] * 3 + d[i + 3]) | 0 }
      if (ink > 6) parts.push(hash)
    }
    const now = parts.join('|')
    if (now.replace(/\|/g, '')) { window.__fx.last = now; seen.add(now); window.__fx.frames = seen.size }
    requestAnimationFrame(look)
  }
  requestAnimationFrame(look)
}

const launch = () => chromium.launch({ channel: 'chrome', headless: true })
const browser = await launch()
let failures = 0, passes = 0

async function visit(path, { watch = 'canvas', calm = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: calm ? 'reduce' : 'no-preference' })
  await ctx.route((url) => url.origin !== ORIGIN, (route) => route.abort())
  await ctx.addInitScript(recorder, watch)
  await ctx.addInitScript(() => { // where the pill of a switch is: from the left end of its first half to the right end of its second
    window.pillOf = (rail) => { const [l, r] = [...rail.querySelectorAll('.rail-marker .lens-body')].map((h) => h.getBoundingClientRect()); return { left: l.left, right: r.right } }
  })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => { const msg = e?.message || String(e); if (!ignorable(msg)) errors.push(msg) })
  await page.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 30_000 })
  await page.locator('h1').first().waitFor({ timeout: 20_000 })
  return { ctx, page, errors }
}

// Waits for something to become true, in the page or here.
const until = (page, fn, arg) => page.waitForFunction(fn, arg, { timeout: WAIT }).then(() => true, () => false)
const moving = (page) => until(page, () => window.__fx.frames >= 6)
const text = (loc) => loc.evaluate((el) => el.textContent.trim().replace(/\s+/g, ' '))
const show = (loc) => loc.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
// Clicks a link for real and checks that a page with a heading opens there.
async function follows(page, link) {
  await show(link)
  const to = await link.evaluate((a) => new URL(a.href).pathname)
  await link.click({ timeout: WAIT })
  return until(page, (p) => location.pathname === p && !!document.querySelector('h1, h2'), to)
}

// How many pictures of the photo trail are to be seen now.
const fallen = (page) => page.evaluate(() => [...document.querySelectorAll('.trail-sheet > img')].filter((i) => +getComputedStyle(i).opacity > 0.4).length)
const photoTrail = (path, name, chosen) => ({ name: 'photo-trail', path,
  async live(page, ok) {
    ok('a trail draws itself on landing', await until(page, () => [...document.querySelectorAll('.trail-sheet > img')].filter((i) => +getComputedStyle(i).opacity > 0.4).length >= 4))
    await page.waitForTimeout(3500)
    ok('and is gone again', await fallen(page) === 0)
    const head = await page.locator('h1').boundingBox()
    let most = 0
    for (let i = 0; i <= 60; i++) {
      await page.mouse.move(1300 - i * 16, head.y + head.height * (0.5 + 0.4 * Math.sin(i / 9)))
      if (i % 5 === 0) most = Math.max(most, await fallen(page))
    }
    ok('the pointer drops pictures, ten at most', most >= 4 && most <= 10, `${most} at a time`)
    ok('behind the words, and never under a click', await page.evaluate(() => {
      const r = document.querySelector('.trail-words h1').getBoundingClientRect(), hit = document.elementsFromPoint(r.left + 60, r.top + r.height / 2)
      return !!hit[0].closest('h1') && !hit.some((el) => el.closest('.trail-sheet'))
    }))
    await page.getByRole('button', { name }).or(page.getByRole('tab', { name })).first().click()
    ok(`the page still answers: ${name}`, await until(page, chosen))
  },
  async calm(page, ok) {
    ok('a few pictures lie still', await until(page, () => [...document.querySelectorAll('.trail-sheet > img')].filter((i) => i.naturalWidth && +getComputedStyle(i).opacity === 1).length === 3))
    const head = await page.locator('h1').boundingBox()
    for (let i = 0; i < 20; i++) await page.mouse.move(300 + i * 40, head.y + 20)
    ok('and stay so under the pointer', await fallen(page) === 3 && await page.evaluate(() => document.querySelector('.trail-sheet').getAnimations({ subtree: true }).length) === 0)
  } })

/* ── The floating way into "Missing a tool?" on /tools ──
   In every size it has to keep clear of what somebody may want to press. */
async function wishPill(page, ok) {
  for (const [width, height] of [[1440, 900], [1366, 650], [768, 1024], [390, 844], [360, 640], [844, 390]]) {
    const size = `${width}x${height}`, touch = width < 800 || height < 500
    const ctx = await page.context().browser().newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch })
    await ctx.route((url) => url.origin !== ORIGIN, (route) => route.abort())
    const p = await ctx.newPage()
    // An emulated phone has no keyboard: keyboard(n) says that one covers the lowest n px.
    await p.addInitScript(() => { const eye = Object.assign(new EventTarget(), { offsetTop: 0, scale: 1 }); let keys = 0; Object.defineProperty(eye, 'height', { get: () => innerHeight - keys }); Object.defineProperty(window, 'visualViewport', { value: eye }); window.keyboard = (n) => { keys = n; eye.dispatchEvent(new Event('resize')) } })
    await p.goto(`${BASE}/tools`)
    await p.locator('.tl-examples').waitFor()
    await p.waitForTimeout(600)
    const at = (y) => p.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y)
    const look = () => p.evaluate(() => {
      const el = document.querySelector('.wp'), on = 'on' in el.dataset
      if (!on) return { on }
      const box = (b) => b.getBoundingClientRect(), hits = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5
      const small = 'small' in el.dataset, whole = box(el), h = whole.height
      const mine = small ? { left: whole.right - h, right: whole.right, top: whole.top, bottom: whole.bottom } : whole // the small one is the right end
      const under = [...document.querySelectorAll('button[aria-label="Back to top"], .tl-star, .rail-dock, body footer, .wi-way, .tl-foot')].filter((b) => b.offsetWidth && hits(mine, box(b)) && getComputedStyle(b).display !== 'none')
      return { on, small, h, inside: mine.left >= 0 && mine.right <= innerWidth && mine.bottom <= innerHeight && mine.top >= 0, under: under.map((b) => b.className || b.tagName) }
    })
    const settle = () => p.waitForTimeout(60)
    const top = await look()
    await at(500); await settle(); await at(1600)
    await p.waitForTimeout(250)
    const down = await look()
    await p.waitForTimeout(1300)
    const rest = await look()
    await at(1500); await p.waitForTimeout(150)
    const up = await look()
    ok(`${size}: not at the top, a mark on the way down, open at rest and on the way up`, !top.on && down.on && down.small && rest.on && !rest.small && up.on && !up.small && rest.h >= 44, JSON.stringify([top, down, rest, up]))
    const wrong = new Set()
    const end = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight)
    for (let i = 0; i <= 24; i++) {
      await at(500 + ((end - 500) * i) / 24)
      await p.waitForTimeout(i % 6 ? 90 : 1000)
      const now = await look()
      if (now.on && (!now.inside || now.under.length)) wrong.add(`${now.inside ? '' : 'outside '}${now.under.join()}`)
    }
    await at(end * 2)
    ok(`${size}: it lies on no button, not on the rail, and leaves at the foot of the page`, !wrong.size && await until(p, () => !('on' in document.querySelector('.wp').dataset)), [...wrong].join('; '))
    await at(1600)
    await until(p, () => 'on' in document.querySelector('.wp').dataset && !('small' in document.querySelector('.wp').dataset))
    const button = p.locator('.wp-ask'), room = await p.locator('.wp').boundingBox()
    const press = (x, y) => (touch ? p.touchscreen.tap(x, y) : p.mouse.click(x, y))
    await p.waitForTimeout(500)
    await press(room.x + 70, room.y + room.height / 2)
    await p.locator('.ws-send').waitFor()
    await p.waitForTimeout(700)
    ok(`${size}: it opens the window, which fits, with the button to send in reach`, await p.evaluate(() => {
      const r = document.querySelector('.wish-panel').getBoundingClientRect(), side = document.querySelector('.ws-send').closest('.ws-side'), scrolls = [side, side.parentElement].find((el) => el.scrollHeight > el.clientHeight + 1 && getComputedStyle(el).overflowY === 'auto')
      if (scrolls) scrolls.scrollTop = 9999
      const s = document.querySelector('.ws-send').getBoundingClientRect(), x = document.querySelector('.wish-close').getBoundingClientRect()
      return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight + 1 && s.bottom <= innerHeight && s.top > r.top && x.width >= 44 && !document.querySelector('.wp[data-on]') && document.querySelector('.wish-panel').scrollWidth <= document.querySelector('.wish-panel').clientWidth
    }))
    if (width < 400) {
      const free = []
      for (const field of ['.ws-text', '.ws input[type=email]']) {
        await p.locator(field).tap()
        await p.evaluate(() => window.keyboard(Math.round(innerHeight * 0.42)))
        await p.waitForTimeout(400)
        free.push(await p.evaluate((sel) => { const line = window.visualViewport.height, f = document.querySelector(sel).getBoundingClientRect(), foot = document.querySelector('.ws-foot').getBoundingClientRect(), head = document.querySelector('.wish-head').getBoundingClientRect(); return document.activeElement.matches(sel) && f.top >= head.bottom - 1 && f.bottom <= foot.top + 1 && document.querySelector('.ws-send').getBoundingClientRect().bottom <= line }, field))
        await p.evaluate(() => { document.activeElement.blur(); window.keyboard(0) })
      }
      ok(`${size}: with the keyboard up, the field and the button to send are both free`, free.every(Boolean), free.join())
    }
    if (width === 390) {
      const pull = await ctx.newCDPSession(p), touchAt = (type, y) => pull.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 150, y }] })
      await touchAt('touchStart', 60)
      for (let y = 80; y <= 120; y += 10) { await touchAt('touchMove', y); await p.waitForTimeout(60) }
      await touchAt('touchEnd')
      await p.waitForTimeout(500)
      const stayed = await p.locator('dialog.wish[open]').count() === 1
      await touchAt('touchStart', 60)
      for (let y = 80; y <= 420; y += 34) { await touchAt('touchMove', y); await p.waitForTimeout(16) }
      await touchAt('touchEnd')
      ok(`${size}: a short pull lets it stand, a long one closes the sheet`, stayed && await until(p, () => !document.querySelector('dialog.wish') && location.pathname === '/tools' && !location.hash))
    } else {
      await p.keyboard.press('Escape')
      await until(p, () => !document.querySelector('dialog.wish'))
    }
    ok(`${size}: afterwards the focus is on it again`, await until(p, () => document.activeElement.matches('.wp-ask')))
    await until(p, () => 'on' in document.querySelector('.wp').dataset && !('small' in document.querySelector('.wp').dataset))
    await p.waitForTimeout(500)
    await press(room.x + room.width - 20, room.y + room.height / 2)
    const away = await until(p, () => !('on' in document.querySelector('.wp').dataset))
    await p.reload()
    await p.locator('.tl-examples').waitFor()
    await at(500); await settle(); await at(1600)
    await p.waitForTimeout(1200)
    ok(`${size}: put away, it stays away in this tab`, away && !(await look()).on && await button.isHidden())
    await ctx.close()
  }
}

/* ── Headlines: on no page may one cover, touch or cross anything else ──
   Every page of the site, with two games, two topics and two tools for the many
   that share one frame. Each page is opened by a real click on a link next to the headline,
   in three windows, and once from its address with the pointer moving on it,
   a font that arrives late, and a scroll down to the footer. */
const WINDOWS = [[1366, 768], [1024, 768], [390, 844]]
async function headlines(ok) {
  const pages = sitemapPaths().filter((p) => !/^\/(codex|algorithms|tools)\//.test(p) || /\/(tetris|sudoku|graphs|dp-lcs|stopwatch|compress-image)$/.test(p))
  const faults = { arriving: [], moved: [], jumped: [], using: [], stiff: [], unseen: [] }
  const settled = async (page) => { await page.waitForFunction(() => window.__heads.ms > 3000, null, { timeout: 30_000 }); return page.evaluate(() => structuredClone(window.__heads)) }
  const worst = (hits) => Object.entries(hits).sort((a, b) => b[1].px - a[1].px).slice(0, 1).map(([what, { px, ms }]) => `${what}: ${px} px at ${ms} ms`)
  // Two windows share a browser: with all nine in one, Chrome lost tabs on every version of the site.
  const hosts = []
  const open = async ([width, height], n) => {
    const at = n >> 1, old = hosts[at] ||= launch()
    if (!(await old).isConnected() && hosts[at] === old) hosts[at] = launch()
    const ctx = await (await hosts[at]).newContext({ viewport: { width, height }, hasTouch: width < 800, isMobile: width < 800 })
    await ctx.route((url) => url.origin !== ORIGIN, (route) => route.abort())
    await ctx.addInitScript(watchHeadlines)
    return { ctx, page: await ctx.newPage() }
  }
  // One page after the other. On a busy machine one may not show up in time: it gets a second try,
  // in a new window when the old one is gone.
  const each = async (paths, size, n, visit, begin) => {
    const todo = [...paths], again = new Set()
    let win, ready = false
    for (const path of todo) {
      try {
        if (!ready) { win = await open(size, n); await begin?.(win.page); ready = true }
        await visit(path, win.page)
      } catch (err) {
        if (!ready || /crashed|closed/i.test(err.message)) { await win?.ctx.close().catch(() => {}); ready = false }
        if (again.has(path)) faults.unseen.push(`${path} ${size.join('x')}, ${err.message.split('\n')[0]}`)
        else { again.add(path); todo.push(path) }
      }
    }
    await win?.ctx.close().catch(() => {})
  }
  // Each page from the one before.
  const byLink = (size, paths, n) => {
    const at = size.join('x')
    return each(paths, size, n, async (path, page) => {
      await page.evaluate((p) => { document.getElementById('next').href = p }, path)
      await page.mouse.move(60, 165)
      await page.mouse.click(70, 172)
      await page.waitForFunction((p) => location.pathname === p, path, { timeout: WAIT })
      const { hits, drift, jump, frames, where } = await settled(page)
      if (frames < 15) throw new Error(`${frames} looks`)
      if (worst(hits).length) faults.arriving.push(`${path} ${at}, ${worst(hits)}`)
      if (drift > 3) faults.moved.push(`${path} ${at}, ${drift} px`)
      if (jump > 3) faults.jumped.push(`${path} ${at}, ${where}, ${jump} px`)
    }, async (page) => {
      await page.goto(`${BASE}/contact`)
      await page.locator('h1').first().waitFor()
      await page.evaluate(() => { const a = document.createElement('a'); a.id = 'next'; a.style.cssText = 'position:fixed;z-index:2147483647;left:40px;top:150px;width:80px;height:44px;opacity:0'; document.body.append(a) })
    })
  }
  const byAddress = (size, paths, n) => {
    const at = size.join('x')
    return each(paths, size, n, async (path, page) => {
      await page.goto(BASE + path, { waitUntil: 'commit' })
      const fonts = page.waitForFunction(() => window.__heads?.ms > 1200, null, { timeout: 30_000 })
        .then(() => page.evaluate(() => { for (const name of ['Work Sans', 'Instrument Serif']) { const face = new FontFace(name, 'local("Verdana")'); document.fonts.add(face); face.load().catch(() => {}) } }))
      fonts.catch(() => {}) // it is awaited below, and may fail before that
      for (let i = 0; i < 60; i++) { await page.mouse.move(size[0] * (0.3 + 0.25 * Math.sin(i / 6)), 200 + 70 * Math.cos(i / 9)); await page.waitForTimeout(50) }
      await fonts
      await settled(page)
      for (let i = 0; i < 25; i++) {
        await page.mouse.move(size[0] * (0.3 + 0.02 * (i % 9)), size[1] * 0.45)
        const more = await page.evaluate(() => { scrollBy({ top: innerHeight * 0.4, behavior: 'instant' }); return scrollY + innerHeight < document.documentElement.scrollHeight - 4 })
        await page.waitForTimeout(80)
        if (!more) break
      }
      const { hits, follows, turned } = await page.evaluate(() => window.__heads)
      if (follows && !turned) faults.stiff.push(`${path} ${at}`)
      if (worst(hits).length) faults.using.push(`${path} ${at}, ${worst(hits)}`)
    })
  }
  const half = Math.ceil(pages.length / 2)
  await Promise.all([
    ...WINDOWS.flatMap((size, n) => [byLink(size, pages.slice(0, half), n * 2), byLink(size, pages.slice(half), n * 2 + 1)]),
    ...WINDOWS.map((size, n) => byAddress(size, pages.filter((_, i) => i % 3 === n), WINDOWS.length * 2 + n)),
  ])
  await Promise.all(hosts.map(async (host) => (await host)?.close()))
  const say = (what, list) => ok(`${what} (${pages.length} pages)`, !list.length, list.length ? `${list.length}: ${list.slice(0, 6).join(' · ')}` : '')
  say('opened by a link, no letter is on a text, button or field in the first 3 s', faults.arriving)
  say('no word drops in: all stand in their place from the first look', faults.moved)
  say('and the headline itself stays where it is', faults.jumped)
  say('nor under a moving pointer, with a late font, or while scrolling to the footer', faults.using)
  say('while its letters did follow the pointer', faults.stiff)
  say('every headline was watched', faults.unseen)
}

/* ── One entry per effect: what to watch, the live checks, the calm check ── */
// Where one switches between tabs, languages, views or filters. Every such row is
// the shared CategoryRail (or a component built on it), in the header's glass.
const SWITCHES = ['/', '/projects', '/algorithms', '/algorithms/arrays', '/algorithms/dsu', '/algorithms/sorting', '/algorithms/graphs', '/lab', '/lab?exp=graph',
  '/chess', '/chess-classic', '/codex', '/osint', '/science', '/explore', '/explore/countries', '/ai/video', '/ai/image', '/ai/audio', '/ai/3d', '/ai/vision', '/ai/chat', '/qr', '/physics',
  '/pathfinding', '/atoms', '/chernobyl', '/yt-dl', '/tools', '/tools/unit-converter', '/tools/emoji-picker', '/tools/crop-image', '/tools/type-scale']
// Choices made of pictures, papers or colours keep their own shape.
const PICTURES = '.st-choices, .bz-looks, .bz-inks, .ds-ways, .tx-looks, [aria-label="Board colour"], [aria-label="Piece set"]'
// Runs in the page: rows of tabs or options in another look.
const strangers = (pictures) => {
  const shown = (el) => el.checkVisibility({ visibilityProperty: true }) && el.getBoundingClientRect().width > 0
  const name = (el) => `${el.getAttribute('aria-label') || el.className || el.tagName}: ${el.textContent.trim().slice(0, 40)}`
  const rows = [...document.querySelectorAll('[role="tablist"], [role="radiogroup"], .ant-segmented, .ant-tabs-nav, .ant-radio-group')].filter((el) => !el.matches(`.rail, ${pictures}`))
  // buttons in a row, words only, exactly one of them pressed: a switch somebody built by hand
  const own = [...new Set([...document.querySelectorAll('button[aria-pressed="true"]:not(.picked-glass, .ant-switch)')].map((b) => b.parentElement))].filter((row) => {
    const all = [...row.children].filter((b) => b.matches('button[aria-pressed]'))
    return all.length > 1 && all.length === row.children.length && all.filter((b) => b.getAttribute('aria-pressed') === 'true').length === 1 && all.every((b) => b.textContent.trim() && !b.querySelector('svg, img, canvas, i'))
  })
  // the same without aria-pressed: of three or more single words, one stands on another ground
  const bare = [...new Set([...document.querySelectorAll('button:not(.rail-option, .ant-btn-primary, .ant-btn-variant-solid)')].map((b) => b.parentElement))].filter((row) => {
    const all = [...row.children]
    if (all.length < 3 || !all.every((b) => b.matches('button:not(:disabled, [aria-pressed], [role], .ant-btn-primary, .ant-btn-variant-solid)') && /^.+$/.test(b.innerText.trim()))) return false
    const grounds = all.map((b) => getComputedStyle(b).background), kinds = new Set(grounds)
    return kinds.size === 2 && [...kinds].some((k) => grounds.filter((g) => g === k).length === 1)
  })
  return [...rows, ...own, ...bare].filter(shown).map(name)
}

const EFFECTS = [
  // The soft light behind a page is drawn only where the page doesn't hide it with a solid background.
  { name: 'backdrop', path: '/explore',
    async live(page, ok) {
      const light = page.locator('body > canvas[style*="z-index: -1"]')
      const go = (to) => page.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')) }, to)
      await page.waitForTimeout(8000) // it comes in a quiet moment, and the longest wait for one is 5 s
      ok('a solid page makes no canvas, and no gradients stand in for it', await light.count() === 0 && await page.locator('[data-blob]').count() === 0)
      await go('/player')
      ok('on the way to an open page it comes', await light.waitFor({ timeout: WAIT }).then(() => true, () => false))
      await light.evaluate((c) => { const gl = c.getContext('webgl'), draw = gl.drawArrays; window.__drawn = 0; gl.drawArrays = function (...a) { window.__drawn++; return draw.apply(this, a) } })
      ok('and is drawn there', await until(page, () => window.__drawn > 3))
      await go('/explore')
      await until(page, () => !!document.querySelector('.drum-ring'))
      await page.waitForTimeout(500)
      const before = await page.evaluate(() => window.__drawn)
      await page.mouse.wheel(0, 300)
      await page.waitForTimeout(1500)
      ok('back on the solid one it rests', await page.evaluate(() => window.__drawn) === before)
    },
    async calm(page, ok) {
      ok('gradients stand there, no canvas', await page.locator('[data-blob]').count() === 3 && await page.locator('body > canvas[style*="z-index: -1"]').count() === 0)
    } },
  { name: 'switches', path: '/algorithms/dsu',
    async live(page, ok) {
      const row = page.getByRole('tablist', { name: 'Language' }), at = () => row.evaluate((r) => { const m = window.pillOf(r), c = r.querySelector('[data-chosen]').getBoundingClientRect(); return { left: m.left, off: Math.max(Math.abs(m.left - c.left), Math.abs(m.right - c.right)), word: r.querySelector('[data-chosen]').textContent.trim() } })
      const rests = () => until(page, () => { const r = document.querySelector('.rail[aria-label="Language"]'), m = window.pillOf(r), c = r.querySelector('[data-chosen]').getBoundingClientRect(); return Math.abs(m.left - c.left) < 1 && Math.abs(m.right - c.right) < 1 })
      await show(row)
      ok('the languages wear the glass of the header', await until(page, () => {
        const slab = document.querySelector('header .slab-body'), bar = document.querySelector('.rail[aria-label="Language"] .rail-glass')
        return slab && bar && getComputedStyle(slab, '::after').boxShadow === getComputedStyle(bar).boxShadow
      }))
      const from = await at()
      // The browser plays the glide, so it is wound through by hand: counting the
      // frames of a busy PC says little about it.
      const way = await row.evaluate(async (r) => {
        const frame = () => new Promise(requestAnimationFrame), films = () => r.querySelector('.rail-marker').getAnimations({ subtree: true })
        ;[...r.querySelectorAll('[role="tab"]')].at(-1).click()
        for (let i = 0; i < 20 && !films().length; i++) await frame()
        const reels = films(), end = reels[0]?.effect.getTiming().duration ?? 0
        reels.forEach((f) => f.pause())
        const lefts = [...Array(11).keys()].map((i) => { reels.forEach((f) => { f.currentTime = end * i / 10 }); return Math.round(window.pillOf(r).left) })
        reels.forEach((f) => f.play())
        return end ? [...new Set(lefts)] : []
      })
      const there = await rests(), to = await at()
      ok('the marker travels to the chosen word', there && to.left > from.left + 100 && way.length >= 5, `places on its way to ${to.word}: ${way.join(' ')}`)
      await row.getByRole('tab').nth(1).hover()
      ok('the lens comes up under the pointer', await until(page, () => document.querySelector('.rail[aria-label="Language"] .rail-hover').hasAttribute('data-on')))
      await row.locator('[data-chosen]').focus()
      const key = async (k) => { await page.keyboard.press(k); await rests(); return row.evaluate((r) => [...r.querySelectorAll('.rail-option')].findIndex((o) => o.hasAttribute('data-chosen') && o === document.activeElement)) }
      const last = await row.getByRole('tab').count() - 1
      ok('Home, End and the arrows choose', await key('Home') === 0 && await key('End') === last && await key('ArrowLeft') === last - 1 && await key('ArrowRight') === last)
      ok('the focus is to be seen on the glass', await row.locator('[data-chosen]').evaluate((el) => parseFloat(getComputedStyle(el).outlineWidth) >= 2 && getComputedStyle(el).outlineStyle !== 'none'))
      const odd = []
      for (const path of SWITCHES) {
        await page.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 30_000 })
        await page.locator('h1').first().waitFor({ timeout: 20_000 })
        await page.waitForTimeout(900)
        for (const it of await page.evaluate(strangers, PICTURES)) odd.push(`${path} ${it}`)
      }
      ok(`one look for every switch on ${SWITCHES.length} pages`, !odd.length, odd.join(' ; '))
    },
    async calm(page, ok) {
      const row = page.getByRole('tablist', { name: 'Language' })
      await show(row)
      ok('the marker jumps', await row.evaluate(async (r) => {
        const last = [...r.querySelectorAll('.rail-option')].at(-1)
        last.click()
        while (!last.hasAttribute('data-chosen')) await new Promise(requestAnimationFrame)
        return Math.abs(window.pillOf(r).left - last.getBoundingClientRect().left) < 1
      }))
    } },
  // A page nobody touches leaves the device alone: no loop that runs for nothing.
  { name: 'rest', path: '/tools',
    async live(page, ok) {
      await page.evaluate(() => {
        const raf = window.requestAnimationFrame.bind(window)
        window.__asked = 0
        window.requestAnimationFrame = (f) => { if (f.name !== 'look') window.__asked++; return raf(f) } // look: the recorder above
      })
      const asked = async (ms) => { await page.evaluate(() => { window.__asked = 0 }); await page.waitForTimeout(ms); return page.evaluate(() => window.__asked) }
      // The entrance takes about three seconds, on a busy PC longer. A page that never rests runs into the end of the loop.
      await page.waitForTimeout(3000)
      for (let i = 0; i < 5 && await asked(1000) > 12; i++);
      const idle = await asked(2000)
      ok('at rest it asks for at most a dozen frames a second', idle <= 24, `${idle} in 2 s`)
      await page.mouse.move(700, 450)
      const from = await page.evaluate(() => scrollY)
      await page.mouse.wheel(0, 600)
      const seen = []
      for (let i = 0; i < 12; i++) { seen.push(await page.evaluate(() => Math.round(scrollY))); await page.waitForTimeout(60) }
      ok('the wheel still glides', new Set(seen).size >= 3 && seen.at(-1) > from + 300, seen.join(' '))
      await page.waitForTimeout(1500)
      const after = await asked(2000)
      ok('and it rests again afterwards', after <= 24, `${after} in 2 s`)
    },
    async calm(page, ok) {
      await page.mouse.move(700, 450)
      await page.mouse.wheel(0, 600)
      ok('the wheel scrolls without a glide', await until(page, () => scrollY > 300))
    } },
  { name: 'headlines', path: '/ai/audio', alone: true, // nine windows at a time
    live: (page, ok) => headlines(ok),
    async calm(page, ok) {
      const at = await page.locator('h1').first().boundingBox()
      await page.mouse.move(at.x + 80, at.y + 20, { steps: 5 })
      ok('the headline is a still one', await page.evaluate(() => { const h1 = document.querySelector('h1'); return !h1.querySelector('.ft') && !h1.getAnimations({ subtree: true }).length }))
    } },
  // Rows of kinds: a press never moves the page. KINDS=all takes seven windows, both themes and all kinds.
  { name: 'kinds', path: '/codex', alone: true,
    live: (page, ok) => kinds(ok, { launch, BASE, ORIGIN }),
    async calm(page, ok) {
      await page.getByRole('tab', { name: /^Arcade, / }).click()
      await until(page, () => document.querySelectorAll('#codex-games [data-stay]').length === 5)
      ok('the kind is there at once, nothing moves', await page.evaluate(async () => { await new Promise(requestAnimationFrame); return scrollY === 0 && !document.getElementById('codex-games').getAnimations({ subtree: true }).length }))
    } },
  { name: 'liquid-reveal', path: '/about', watch: '.absolute.inset-0 > canvas.h-full',
    async live(page, ok) {
      ok('opens by itself on landing', await moving(page))
      const btn = page.getByRole('button', { name: 'Blueprint' }).first()
      await btn.click()
      ok('Blueprint switches on', await btn.getAttribute('aria-pressed') === 'true')
    },
    async calm(page, ok) {
      await page.waitForTimeout(1500)
      ok('stays closed until asked', await page.evaluate(() => window.__fx.frames) === 0)
      const btn = page.getByRole('button', { name: 'Blueprint' }).first()
      await btn.click()
      ok('Blueprint still shows the drawing', await until(page, () => window.__fx.last !== ''))
    } },
  { name: 'momentum', path: '/lab', watch: '.lab-cluster__canvas canvas',
    async live(page, ok) {
      ok('shapes gather on landing', await moving(page))
      const hue = () => page.locator('.lab-cluster').evaluate((el) => el.style.getPropertyValue('--cluster-hue'))
      const before = await hue()
      await page.getByRole('button', { name: 'Kick the shapes' }).click()
      ok('a kick changes their colour', await until(page, (b) => document.querySelector('.lab-cluster').style.getPropertyValue('--cluster-hue') !== b, before))
      await page.getByRole('radio', { name: /^Motion, / }).click()
      ok('a category filters the demos', await until(page, () => location.search.includes('cat=motion')))
    },
    calm: async (page, ok) => ok('a still picture instead', await until(page, () => document.querySelector('.lab-cluster__still')?.naturalWidth > 0) && await page.locator('.lab-cluster canvas').count() === 0) },
  { name: 'disintegrate', path: '/science', watch: '.dis-canvas canvas',
    async live(page, ok) {
      ok('the Moon gathers on landing', await moving(page))
      const lit = (n) => until(page, (i) => document.querySelectorAll('.dis-note')[i]?.dataset.on === 'true', n)
      ok('it starts at the Moon', await lit(0))
      ok('and can be seen', await until(page, () => { // the shares of the picture that are not empty
        const c = document.querySelector('.dis-canvas canvas'), g = c.getContext('webgl2') ?? c.getContext('webgl')
        return new Promise((done) => requestAnimationFrame(() => { const w = c.width, h = c.height, px = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); let n = 0; for (let i = 3; i < px.length; i += 4) n += px[i] > 40; done(n > w * h * 0.03) }))
      }))
      await page.evaluate(() => { const b = document.querySelector('.dis-scene').getBoundingClientRect(); scrollTo({ top: scrollY + b.top + b.height / 2 - innerHeight * 0.2, behavior: 'instant' }) })
      ok('scrolling reaches the space station', await lit(2))
      ok('its links work', await follows(page, page.locator('.dis-note a, a.dis-note').first()))
    },
    calm: async (page, ok) => ok('a still Moon, no scroll run', await until(page, () => window.__fx.last !== '') && await page.locator('.dis-live').count() === 0) },
  { name: 'product-flip', path: '/codex', watch: '.pf-cart',
    async live(page, ok) {
      ok('the cartridge turns on landing', await moving(page))
      const next = page.locator('.pf-arrow').last(), name = page.locator('.pf-info h2')
      const promised = (await next.getAttribute('aria-label')).replace('Next game: ', '')
      await next.click()
      ok('Next flips to the game it names', await until(page, (n) => document.querySelector('.pf-info h2').textContent.trim() === n, promised), await text(name))
      ok('Play opens it', await follows(page, page.locator('.pf-play')))
    },
    async calm(page, ok) {
      const before = await text(page.locator('.pf-info h2'))
      await page.locator('.pf-arrow').last().click()
      ok('flat cartridge, Next still works', await until(page, (n) => document.querySelector('.pf-info h2').textContent.trim() !== n, before) && await page.locator('.pf-cart').count() === 0)
    } },
  { name: 'hyperspace', path: '/contact', watch: '.hyperspace-canvas',
    async live(page, ok) {
      ok('the tunnel is moving on landing', await moving(page))
      ok('the form is there and Send waits for it', await page.locator('button[type="submit"]').isDisabled())
    },
    calm: async (page, ok) => ok('the tunnel stands still', await until(page, () => window.__fx.frames > 0) && (await page.waitForTimeout(1200), await page.evaluate(() => window.__fx.frames)) <= 3) },
  { name: 'cylinder', path: '/explore', watch: '.drum-ring',
    async live(page, ok) {
      ok('the wheel rolls in on landing', await moving(page))
      const front = page.locator('.drum-card[aria-current]')
      const before = await front.getAttribute('href')
      await page.getByRole('button', { name: 'Next module' }).click()
      ok('Next brings another card to the front', await until(page, (h) => { const c = document.querySelector('.drum-card[aria-current]'); return c && c.getAttribute('href') !== h }, before))
      await page.waitForTimeout(1200) // let it come to rest
      ok('the front card opens its module', await follows(page, front))
    },
    calm: async (page, ok) => ok('a plain grid of nine', await page.locator('a[href^="/explore/"]:has(h3)').count() === 9 && await page.locator('.drum').count() === 0) },
  { name: 'agentic-build', path: '/algorithms', watch: 'canvas:has(+ div .font-mono)',
    async live(page, ok) { // it stands below the topics
      await show(page.locator('.tp-hub-swarm'))
      ok('the crew builds as soon as it is in sight', await moving(page))
      await page.getByRole('button', { name: 'Pause the building animation' }).click()
      await page.waitForTimeout(300)
      const held = await page.evaluate(() => window.__fx.frames)
      await page.waitForTimeout(700)
      ok('Pause holds it still', await page.evaluate(() => window.__fx.frames) === held)
      await page.getByRole('tab', { name: /^Lessons/ }).click()
      await page.getByRole('radio', { name: 'Geometry, 1 lesson' }).click()
      ok('the filter row of the lessons can be clicked', await until(page, () => !!document.querySelector('[role="radio"][aria-label="Geometry, 1 lesson"][aria-checked="true"]')))
      await page.getByRole('tab', { name: /^Topics/ }).click()
      ok('the shape links to its topic', await follows(page, page.locator('.font-mono a[href^="/algorithms/"]').first()))
    },
    async calm(page, ok) {
      await show(page.locator('.tp-hub-swarm'))
      ok('a finished shape, nothing to pause', await until(page, () => window.__fx.last !== '') && await page.getByRole('button', { name: /building animation/ }).count() === 0)
    } },
  { name: 'flythrough', path: '/projects', watch: '[data-fly="tile"]',
    async live(page, ok) {
      ok('the tiles fly in on landing', await moving(page))
      const btn = page.locator('.fly-btn')
      await btn.click()
      ok('the button takes off', await until(page, () => document.querySelector('.fly-btn')?.dataset.on === 'true' && !!document.querySelector('[data-fly="tile"][style*="matrix3d"]')))
      await page.waitForTimeout(1500)
      await page.keyboard.press('Escape')
      ok('Esc puts every tile back', await until(page, () => ![...document.querySelectorAll('[data-fly="tile"]')].some((t) => t.style.transform.includes('matrix3d'))))
      ok('a project link works', await follows(page, page.locator('[data-fly="tile"] a[href^="/"]').first()))
    },
    calm: async (page, ok) => ok('the flat page, no fly button', await page.locator('[data-fly="tile"]').count() > 3 && await page.locator('.fly-btn').count() === 0) },
  { name: 'landing', path: '/', watch: '.landing-scene > div canvas',
    async live(page, ok) {
      ok('the liquid moves on landing', await moving(page))
      await page.evaluate(() => { window.__sameVisit = true })
      for (const [label, path] of [['Contact Me', '/contact'], ['View Projects', '/projects']]) {
        ok(`${label} opens ${path}`, await follows(page, page.locator('.landing-scene ~ div a', { hasText: label })) && page.url().endsWith(path))
        await page.goBack()
        await page.locator('.landing-scene').waitFor()
        // While one page turns into the other, a press reaches neither. The browser driver would then scroll the page until the words are gone.
        await until(page, () => [...document.querySelectorAll('.landing-scene ~ div a')].every((a) => { const r = a.getBoundingClientRect(); return a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) }))
      }
      ok('without a full reload', await page.evaluate(() => window.__sameVisit === true))
      const below = () => until(page, () => Math.abs(document.getElementById('below').getBoundingClientRect().top) < 120)
      const toTop = async () => {
        await until(page, () => !document.documentElement.classList.contains('lenis-scrolling')) // a glide would carry on
        await page.waitForTimeout(250)
        await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
        await until(page, () => scrollY === 0)
      }
      await toTop()
      await page.locator('.film-sign').click()
      ok('the scroll sign goes to the page', await below())
      // From here on the wheel does everything: no clicks, no scripted scrolling.
      await toTop()
      await page.mouse.move(720, 300)
      const film = () => page.locator('.landing-scene > canvas').evaluate((c) => {
        const pad = document.createElement('canvas'); pad.width = pad.height = 24
        const g = pad.getContext('2d'); g.drawImage(c, 0, 0, 24, 24)
        return [...g.getImageData(0, 0, 24, 24).data]
      })
      // Average difference per channel. One picture further is already 8 or more.
      const apart = (a, b) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length
      const first = await film()
      await page.mouse.wheel(0, 100)
      ok('the page scrolls from the first notch', await until(page, () => scrollY > 60) && await page.locator('.film-sign').evaluate((el) => +getComputedStyle(el).opacity < 0.5))
      await page.mouse.wheel(0, 100)
      await until(page, () => scrollY > 190)
      ok('and the film plays while its stage stands still', apart(await film(), first) > 5 && await page.evaluate(() => Math.abs(document.querySelector('.film-stage').getBoundingClientRect().top) < 1))
      const seen = () => page.evaluate(() => { const r = document.querySelector('#below h2').getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight })
      let notches = 2
      while (notches < 30 && !await seen()) { await page.mouse.wheel(0, 100); notches++; await page.waitForTimeout(90) }
      ok('the wheel alone arrives at the content, within a screen and a half', await seen() && await page.evaluate(() => scrollY <= innerHeight * 1.5), `${notches} notches of 100`)
      ok('the film has settled in its frame above it', await page.evaluate(() => {
        const [dock, content] = ['.film-dock', '#below'].map((q) => document.querySelector(q).getBoundingClientRect())
        return /round/.test(document.querySelector('.film-stage').style.clipPath) && dock.width < innerWidth - 40 && dock.bottom < content.top && content.top - dock.bottom < 60
      }))
      ok('its last picture fills that frame to the edges', await until(page, async () => {
        const canvas = document.querySelector('.landing-scene > canvas'), dock = document.querySelector('.film-dock'), film = new Image()
        film.src = '/hero-frames/frame_0117.webp'
        await film.decode()
        const small = (source, x, y, w, h) => {
          const pad = document.createElement('canvas'); pad.width = pad.height = 24
          const g = pad.getContext('2d'); g.drawImage(source, x, y, w, h, 0, 0, 24, 24)
          return g.getImageData(0, 0, 24, 24).data
        }
        const k = canvas.width / canvas.offsetWidth, { offsetLeft: l, offsetTop: t, offsetWidth: w, offsetHeight: h } = dock
        const s = Math.max(w / film.naturalWidth, h / film.naturalHeight)
        const is = small(canvas, l * k, t * k, w * k, h * k)
        const should = small(film, (film.naturalWidth - w / s) / 2, (film.naturalHeight - h / s) / 2, w / s, h / s)
        const rows = Array.from({ length: 24 }, (_, y) => { let sum = 0; for (let i = y * 96; i < y * 96 + 96; i++) sum += Math.abs(is[i] - should[i]); return sum / 96 })
        return Math.max(...rows) < 16
      }))
      for (let i = 0; i < notches + 3; i++) { await page.mouse.wheel(0, -100); await page.waitForTimeout(60) }
      ok('scrolling back up rewinds it to the start', await until(page, () => scrollY === 0) && apart(await film(), first) < 2)
      await page.getByRole('button', { name: 'Workbench' }).first().click()
      await page.mouse.move(30, 600)
      for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 150); await page.waitForTimeout(60) }
      await page.waitForTimeout(400)
      ok('an open menu holds the film still', await page.evaluate(() => scrollY) === 0)
      await page.keyboard.press('Escape')
      await page.waitForTimeout(500)
      for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 200); await page.waitForTimeout(40) }
      await page.waitForTimeout(1200)
      const spot = () => page.evaluate(() => [...document.querySelectorAll('#below h2')].map((h) => h.getBoundingClientRect().top).find((t) => t > -300))
      const left = await spot()
      await page.evaluate(() => document.querySelector('a[href="/about"]').click())
      await until(page, () => location.pathname === '/about' && !!document.querySelector('h1'))
      await page.goBack()
      await page.locator('.landing-scene').waitFor()
      // The page is put back once its sections have their heights, which takes longer on a busy machine.
      // Slow frames can also lower the tier on the way. The photo spiral is then a still, two screens
      // shorter, and the place is gone for good: the note says so.
      const near = async () => Math.abs(await spot() - left) < 40 && await page.evaluate(() => scrollY) > 1500
      for (let i = 0; i < 30 && !(await near()); i++) await page.waitForTimeout(100)
      ok('Back returns to the same place', await near(), `${Math.round(Math.abs(await spot() - left))} px away, tier ${await page.evaluate(() => document.documentElement.dataset.tier)}`)
      // Again, and turn the wheel the moment the page is back.
      await page.evaluate(() => document.querySelector('a[href="/contact"]').click())
      await until(page, () => location.pathname === '/contact' && !!document.querySelector('h1'))
      await page.waitForTimeout(600)
      await page.goBack()
      await until(page, () => !!document.querySelector('.landing-scene') && scrollY > 1500)
      const y = await page.evaluate(() => scrollY)
      for (let i = 0; i < 5; i++) { await page.mouse.wheel(0, 60); await page.waitForTimeout(30) }
      await page.waitForTimeout(600)
      ok('and the wheel goes on from there at once', await page.evaluate(() => scrollY) > y)
      await page.goto('about:blank')
      await page.goto(`${BASE}/#workbench`)
      ok('a link to a section lands on it', await until(page, () => { const t = document.getElementById('workbench')?.getBoundingClientRect().top; return t > 0 && t < 200 }))
      // The sections above have not been on screen yet: their heights must not make the page jump.
      await page.mouse.move(720, 450)
      await page.evaluate(() => {
        const el = document.getElementById('workbench'), top = () => el.getBoundingClientRect().top
        let last = top()
        window.__back = 0
        const watch = () => { window.__back = Math.min(window.__back, top() - last); last = top(); requestAnimationFrame(watch) }
        watch()
      })
      for (let i = 0; i < 30; i++) { await page.mouse.wheel(0, -100); await page.waitForTimeout(50) }
      ok('scrolling up from there never jumps', await until(page, () => document.getElementById('workbench').getBoundingClientRect().top > 2500) && await page.evaluate(() => window.__back > -4), `${await page.evaluate(() => Math.round(window.__back))} px against the wheel`)
    },
    async calm(page, ok) {
      ok('a still picture, no canvas', await until(page, () => !!document.querySelector('.landing-still')) && await page.locator('.landing-scene canvas').count() === 0)
      ok('the page follows right after it', await page.evaluate(() => Math.abs(document.getElementById('below').getBoundingClientRect().top + scrollY - innerHeight) < 2))
      await page.locator('.film-sign').click()
      ok('the scroll sign goes to the page', await until(page, () => Math.abs(document.getElementById('below').getBoundingClientRect().top) < 120))
    } },
  { name: 'clip-reveal', path: '/', watch: '.cr-chapter',
    async live(page, ok) {
      await page.locator('[data-chapters]').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
      ok('the first chapter opens as it arrives', await until(page, () => { const c = document.querySelector('.cr-chapter'); const r = c.getBoundingClientRect(); return /^inset\(0(px|%)?\b/.test(getComputedStyle(c).clipPath) && r.top < innerHeight / 2 && r.bottom > 200 }))
      await page.locator('.cr-stop').nth(2).click()
      ok('the rail opens the third chapter', await until(page, () => /^inset\(0(px|%)?\b/.test(getComputedStyle(document.querySelectorAll('.cr-chapter')[2]).clipPath) && document.querySelectorAll('.cr-stop')[2].hasAttribute('aria-current')))
    },
    calm: async (page, ok) => ok('all three jobs in plain view', await page.locator('[data-chapters="calm"]').count() === 1 && await page.evaluate(() => [...document.querySelectorAll('.cr-chapter')].filter((c) => getComputedStyle(c).clipPath === 'none').length === 3)) },
  { name: 'genie', path: '/', watch: 'canvas[data-genie]',
    async live(page, ok) {
      const slots = page.locator('[data-genie-slot]')
      // The pour follows the scroll, so arrive with the wheel like a visitor.
      await page.locator('section:has([data-genie-slot])').evaluate((el) => scrollBy({ top: el.getBoundingClientRect().top - innerHeight, behavior: 'instant' }))
      for (let i = 0; i < 14; i++) { await page.mouse.wheel(0, 70); await page.waitForTimeout(40) }
      ok('the cards pour out as the grid arrives', await moving(page))
      ok('every card on screen ends up readable', await until(page, () => { const on = [...document.querySelectorAll('[data-genie-slot]')].filter((s) => { const r = s.getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight }); return on.length > 0 && on.every((s) => +getComputedStyle(s).opacity === 1) }))
      ok('a card opens its page', await follows(page, slots.first().locator('a[href^="/"]').first()))
    },
    calm: async (page, ok) => ok('plain cards, no canvas', await page.locator('[data-genie-slot], canvas[data-genie]').count() === 0) },
  { name: 'photo-spiral', path: '/', watch: '.ps-canvas',
    async live(page, ok) {
      const to = (p) => page.locator('.ps-track').evaluate((el, p) => scrollBy({ top: el.getBoundingClientRect().top + p * (el.offsetHeight - innerHeight), behavior: 'instant' }), p)
      const size = page.viewportSize()
      await page.setViewportSize({ width: 2560, height: 1440 }) // the section starts closest to the first screen here
      await page.waitForTimeout(700)
      ok('nothing is loaded before the first scroll, also on a large screen', await page.evaluate(() => !document.querySelector('.ps-stage') && !performance.getEntriesByType('resource').some((r) => /\/(Spiral|dark|light)(-small)?-\w+\.(js|webp)/.test(r.name))))
      await page.setViewportSize(size)
      await to(0)
      ok('the mouth turns by itself', await moving(page))
      ok('pointing at a picture brings it forward with its name', await (async () => {
        await page.mouse.move(980, 330); await page.mouse.move(1000, 340, { steps: 3 })
        return until(page, () => document.querySelector('.ps-name[data-on]')?.textContent.trim().length > 1 && document.querySelector('.ps-link').hasAttribute('href'))
      })())
      const href = await page.locator('.ps-link').getAttribute('href'), y = await page.evaluate(() => scrollY)
      await page.waitForTimeout(500)
      await page.mouse.click(1000, 340)
      ok('a click opens its page', await until(page, (h) => location.pathname + location.search === h, href), href)
      await page.goBack()
      ok('Back returns to the same place', await until(page, (y) => Math.abs(scrollY - y) < 4 && !!document.querySelector('.ps-canvas'), y))
      const before = await page.evaluate(() => window.__fx.last)
      await to(0.5)
      ok('scrolling falls through it', await until(page, (b) => window.__fx.last !== b && +getComputedStyle(document.querySelector('.ps-words')).opacity === 0, before))
      await to(0.92)
      ok('the next section shows through the opening', await until(page, () => { const s = getComputedStyle(document.querySelector('.ps-end').nextElementSibling); return +s.opacity === 1 && /radial/.test(s.webkitMaskImage) }))
      await to(0.5)
      ok('and is gone again further up', await until(page, () => { const s = getComputedStyle(document.querySelector('.ps-end').nextElementSibling); return +s.opacity === 0 && s.pointerEvents === 'none' }))
      await page.locator('.ps-skip').click()
      ok('Skip goes to Selected work', await until(page, () => { const t = document.getElementById('selected-work').getBoundingClientRect().top; return t >= 0 && t < 200 }))
      await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }))
      ok('far away it is gone again', await until(page, () => !document.querySelector('.ps-canvas')))
    },
    async calm(page, ok) {
      await show(page.locator('.ps-track'))
      ok('a still picture, one screen high', await until(page, () => document.querySelector('.ps-still')?.naturalWidth > 0) && await page.evaluate(() => document.querySelector('.ps-track').offsetHeight === innerHeight && !document.querySelector('.ps-canvas')))
    } },
  { name: 'silk', path: '/ai', watch: '.silk-sheet canvas',
    async live(page, ok) {
      ok('the silk comes down and moves', await moving(page))
      ok('it takes the heading over', await until(page, () => document.querySelector('.silk h1').hasAttribute('data-printed')))
      ok('whose words can still be selected', await page.evaluate(() => { getSelection().selectAllChildren(document.querySelector('.silk h1')); const words = `${getSelection()}`.replace(/\s+/g, ' ').trim(); getSelection().removeAllRanges(); return words === 'Ask it, or make it.' }))
      await page.waitForTimeout(1500) // until the drop has calmed down
      const sheet = () => page.locator('.silk-sheet canvas').evaluate((c) => {
        const pad = document.createElement('canvas'); pad.width = 64; pad.height = 16
        const g = pad.getContext('2d'); g.drawImage(c, 0, 0, c.width, c.height * 0.5, 0, 0, 64, 16)
        return [...g.getImageData(0, 0, 64, 16).data]
      })
      const change = async (act) => { const a = await sheet(); await act(); const b = await sheet(); return a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length }
      // the quietest of four moments: the end of the drop still swings in the first ones
      let breeze = Infinity
      for (let i = 0; i < 4; i++) breeze = Math.min(breeze, await change(() => page.waitForTimeout(350)))
      const hand = await change(async () => { for (let i = 0; i <= 14; i++) { await page.mouse.move(420 + i * 30, 230); await page.waitForTimeout(12) } })
      ok('the pointer pulls it, far more than the breeze', hand > breeze * 1.8 && hand > 4, `${breeze.toFixed(1)} and ${hand.toFixed(1)}`)
      await page.getByRole('textbox', { name: 'Ask anything' }).fill('make a video')
      ok('the question box and its links work', await follows(page, page.locator('.ai-go', { hasText: 'Video' })))
    },
    calm: async (page, ok) => ok('a still picture of it under the plain heading', await until(page, () => /still-dark|still-light/.test(getComputedStyle(document.querySelector('.silk-sheet')).backgroundImage)) && await page.locator('.silk canvas, .silk [data-printed]').count() === 0) },
  photoTrail('/ai/image', 'Make one', () => location.search.includes('tab=t2i')),
  photoTrail('/gesture-memes', /High five/, () => /High five/.test(document.querySelector('[aria-pressed="true"]')?.textContent)),
  { name: 'machine', path: '/machine', watch: '.mc-canvas',
    async live(page, ok) {
      ok('the card is live after landing', await until(page, () => !!document.querySelector('.mc[data-ready]')) && await moving(page))
      const power = page.locator('.mc-hold__button'), isOn = (v) => until(page, (w) => document.querySelector('.mc-hold__button').dataset.on === w, String(v))
      const box = await power.boundingBox()
      await page.mouse.move(box.x + 30, box.y + 30)
      await page.mouse.down(); await page.waitForTimeout(350); await page.mouse.up()
      ok('letting go early leaves it off, and says why', await until(page, () => /Keep holding/.test(document.querySelector('.mc-hold__hint').textContent)) && await power.getAttribute('data-on') === 'false')
      await page.waitForTimeout(600)
      await page.mouse.down()
      ok('holding switches it on', await isOn(true))
      await page.mouse.up()
      await power.focus()
      await page.keyboard.down(' ')
      ok('so does holding Space, to switch it off', await isOn(false))
      await page.keyboard.up(' ')
      const scroll = (name, at) => page.evaluate(([n, k]) => { const el = document.querySelector(`[data-scene="${n}"]`); scrollTo({ top: el.getBoundingClientRect().top + scrollY + k * (el.offsetHeight - innerHeight), behavior: 'instant' }) }, [name, at])
      await scroll('apart', 0.5)
      ok('scrolling takes it apart and names all parts', await until(page, () => [...document.querySelectorAll('.mc-column li')].filter((li) => li.style.opacity === '1').length === 12))
      const drawing = page.locator('.mc-blueprint')
      await drawing.click()
      ok('the drawing can be switched on', await until(page, () => /metal/.test(document.querySelector('.mc-blueprint').textContent)))
      await page.locator('.mc-build').evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
      await page.waitForTimeout(500)
      const held = await page.evaluate(() => window.__fx.frames)
      await page.waitForTimeout(700)
      ok('it rests when it is out of sight', await page.evaluate(() => window.__fx.frames) === held)
      await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
      ok('nothing of it is behind the footer', await until(page, () => getComputedStyle(document.querySelector('.mc-canvas')).visibility === 'hidden'))
      ok('a tool below it opens', await follows(page, page.locator('.mc-tools a').first()))
    },
    async calm(page, ok) {
      const picture = () => page.locator('.mc-hero-still img').evaluate((el) => el.currentSrc)
      ok('a still picture instead', await until(page, () => document.querySelector('.mc-hero-still img')?.naturalWidth > 0) && await page.locator('.mc canvas.mc-canvas').count() === 0)
      const before = await picture()
      await page.locator('.mc-hold__button').click()
      ok('the button lights the picture', await until(page, (b) => document.querySelector('.mc-hero-still img').currentSrc !== b, before))
      ok('all parts are listed', await page.locator('.mc-column li:visible').count() === 12)
      await page.locator('.mc-blueprint').click()
      ok('the drawing is a picture too', await until(page, () => /blueprint/.test(document.querySelector('.mc-apart .mc-still').src)))
    } },
  { name: 'shatter', path: '/not-a-page',
    async live(page, ok) {
      const card = page.locator('.vt-page a[href="/lab"]').first()
      const glass = () => page.evaluate(() => { const l = document.querySelector('.shatter'); return l && { pieces: l.querySelectorAll('.shatter-piece').length, left: l.querySelectorAll('[id], [name], [href], video, audio').length, path: location.pathname } })
      let broken = null
      // A busy machine crossfades instead, as it should: then try once more.
      for (let i = 0; i < 4 && !broken; i++) {
        if (i) { await page.goto(`${BASE}/not-a-page`); await card.waitFor() }
        await page.waitForTimeout(2500)
        await show(card)
        await card.click({ delay: 80 })
        broken = await glass()
      }
      ok('a card breaks the page, the next one is behind it', broken?.pieces >= 14 && broken.path === '/lab', JSON.stringify(broken))
      ok('the pieces hold no ids, links or media', broken?.left === 0)
      await page.locator('header a[href="/about"]').first().click()
      ok('a second click during the fall counts', await until(page, () => location.pathname === '/about' && !!document.querySelector('h1')))
      ok('nothing of it stays', await until(page, () => !document.querySelector('.shatter') && !document.documentElement.classList.contains('vt-nav')))
      await page.goBack()
      ok('Back changes the page without breaking it', await until(page, () => location.pathname === '/lab') && !(await glass()))
    },
    calm: async (page, ok) => ok('the card just opens its page', await follows(page, page.locator('.vt-page a[href="/lab"]').first()) && await page.locator('.shatter').count() === 0) },
  { name: 'flashlight', path: '/not-a-page',
    async live(page, ok) {
      const dark = (on) => until(page, (yes) => !!document.querySelector('.lamp') === yes, on)
      const lit = (x, y) => until(page, ([a, b]) => { const r = document.querySelector('.lamp-beam canvas').getBoundingClientRect(); return Math.hypot(r.left + r.width / 2 - a, r.top + r.height / 2 - b) < 4 }, [x, y])
      const out = page.locator('.vt-page').getByRole('button', { name: 'Lights out' })
      ok('starts with the lights on', await page.locator('.lamp').count() === 0)
      await out.click()
      ok('Lights out makes it dark', await dark(true))
      await page.mouse.move(420, 300)
      ok('the light follows the pointer', await lit(420, 300))
      ok('links work in the dark, and it lasts', await follows(page, page.locator('header a[href="/about"]').first()) && await dark(true))
      await page.keyboard.press('Escape')
      ok('Escape turns the lights on', await dark(false))
      await page.keyboard.press('Control+k')
      await page.getByRole('dialog').getByRole('textbox').fill('lights out') // "flashlight" finds the demo of the Lab first
      await page.keyboard.press('Enter')
      ok('the command palette has the switch', await dark(true))
      await page.locator('header a[href="/contact"]').first().click()
      ok('a page with a form ends it and does not offer it', await dark(false) && await page.getByRole('button', { name: 'Lights out' }).count() === 0)
    },
    async calm(page, ok) {
      await page.locator('.vt-page').getByRole('button', { name: 'Lights out' }).click()
      await page.locator('.lamp').waitFor({ state: 'attached' })
      await page.mouse.move(420, 300)
      await page.waitForTimeout(100)
      const [x, y] = await page.locator('.lamp-beam canvas').evaluate((el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })
      ok('the light jumps to the pointer', Math.hypot(x - 420, y - 300) < 4)
      await page.getByRole('button', { name: 'Lights on' }).last().click()
      ok('Lights on ends it at once', await page.locator('.lamp').count() === 0)
    } },
  // Where a page starts: components/redesign/motion/usePlace.js
  { name: 'place', path: '/codex',
    async live(page, ok) {
      // The visit adds a row on top of /codex, so it is the card that has to stand where it stood.
      const card = page.locator('[data-stay]').nth(20), link = card.locator('a').first()
      const y = () => card.evaluate((el) => Math.round(el.getBoundingClientRect().top)), near = (a, b) => Math.abs(a - b) < 6
      await link.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await page.waitForTimeout(600)
      const left = await y(), deep = await page.evaluate(() => scrollY)
      await link.evaluate((el) => el.click())
      await page.waitForURL(/codex\/./)
      ok('a new page starts at the top', deep > 400 && await until(page, () => scrollY === 0))
      await page.reload()
      await page.waitForTimeout(800)
      await page.goBack()
      await page.waitForTimeout(1500)
      ok('Back returns to the card, also after a reload', near(await y(), left) && await page.getByText('Continue playing').count() === 1, `${await y() - left} px off`)
      await page.reload()
      await page.waitForTimeout(1500)
      ok('a reload stays there too', near(await y(), left), `${await y() - left} px off`)
      // Pressed before the browser has drawn the page where it now stands: no scroll event has come yet
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await page.waitForTimeout(600)
      const quick = await link.evaluate((el) => { el.scrollIntoView({ block: 'center', behavior: 'instant' }); const at = Math.round(el.closest('[data-stay]').getBoundingClientRect().top); el.click(); return at })
      await page.waitForURL(/codex\/./)
      await page.waitForTimeout(800)
      await page.goBack()
      await page.waitForTimeout(1500)
      ok('and Back also after a press in the same moment', near(await y(), quick), `${await y() - quick} px off`)
    },
    async calm(page, ok) { await this.live(page, ok) } },
  { name: 'one-heading', path: '/ai',
    async live(page, ok) {
      await page.waitForTimeout(1500)
      await page.locator('h1').first().hover()
      await page.waitForTimeout(500)
      ok('the silk has the heading for itself', await page.locator('h1 .ft, h1[data-ft]').count() === 0)
    },
    async calm(page, ok) { ok('the heading is there', /make/.test(await text(page.locator('h1').first()))) } },
  { name: 'liquid-glass', path: '/projects',
    async live(page, ok) {
      const fits = () => until(page, () => { const f = document.querySelector('#slab-bend'), bar = document.querySelector('.vt-navbar'); return !!f && f.width.baseVal.value === bar.offsetWidth + 64 && f.height.baseVal.value === bar.offsetHeight + 64 })
      ok('the header bends the page behind it', await fits() && await page.evaluate(() => /slab-bend/.test(getComputedStyle(document.querySelector('.slab')).backdropFilter)))
      const light = () => page.evaluate(() => document.querySelector('.slab-rim i').getBoundingClientRect().left)
      await page.mouse.move(400, 500)
      ok('the light on its rim follows the pointer', await until(page, () => document.querySelector('.slab-rim i').style.transform !== '') && await (async () => { await page.waitForTimeout(3000); const a = await light(); await page.mouse.move(1100, 520); await page.waitForTimeout(900); return await light() - a > 500 })())
      const before = await light()
      await page.mouse.wheel(0, 120)
      await page.waitForTimeout(900)
      ok('and slides on while the page scrolls', Math.abs(await light() - before) > 20)
      await page.setViewportSize({ width: 1100, height: 800 })
      ok('another window, another map', await fits())
      ok('its links work', await follows(page, page.locator('.vt-navbar a[href="/contact"]')))
    },
    calm: async (page, ok) => ok('the frosted bar, nothing bent', await page.evaluate(() => { const slab = document.querySelector('.slab'); return (!slab || getComputedStyle(slab).display === 'none') && /blur/.test(getComputedStyle(document.querySelector('.vt-navbar')).backdropFilter) })) },
  { name: 'follow-text', path: '/science',
    async live(page, ok) {
      const h1 = page.locator('h1').first(), plain = () => until(page, () => !document.querySelector('h1 .ft'))
      const yaw = () => page.evaluate(() => [...document.querySelectorAll('h1 .ft i')].map((l) => +(l.style.transform.match(/rotateY\((-?[\d.]+)/)?.[1] ?? 0)))
      ok('the letters look at a point that passes by', await until(page, () => [...document.querySelectorAll('h1 .ft i')].some((l) => Math.abs(+l.style.transform.match(/rotateY\((-?[\d.]+)/)?.[1]) > 8)))
      ok('and stand still again after it', await plain())
      const at = await h1.boundingBox(), words = await text(h1)
      await page.mouse.move(at.x + 150, at.y + at.height * 0.3, { steps: 6 })
      await page.waitForTimeout(450)
      const turned = await yaw()
      ok('they keep the type of the words they stand for', await page.evaluate(() => { const type = (el) => { const l = getComputedStyle(el); return [l.fontFamily, l.fontSize, l.fontWeight, l.fontStyle].join() }; const word = document.querySelector('h1 [data-word]'), letter = document.querySelector('h1 .ft i'); return letter.dataset.c === word.textContent[0] && type(letter) === type(word) }))
      ok('letters on both sides turn to the pointer', turned[0] > 5 && Math.min(...turned) < -5, turned.map(Math.round).join(' '))
      const now = await h1.boundingBox()
      ok('the heading keeps its place and its text', now.y === at.y && now.height === at.height && now.width === at.width && await text(h1) === words)
      ok('a resting pointer lets them turn back', await plain())
      ok('the text can be selected and copied in one piece', await h1.evaluate((el) => { const s = getSelection(); s.selectAllChildren(el); const got = s.toString().replace(/\s+/g, ' ').trim(); s.removeAllRanges(); return got === el.textContent.replace(/\s+/g, ' ').trim() && got.split(' ').length > 3 }))
    },
    async calm(page, ok) {
      const at = await page.locator('h1').first().boundingBox()
      await page.mouse.move(at.x + 80, at.y + 20, { steps: 5 })
      await page.waitForTimeout(1500)
      ok('the letters stay still', await page.locator('.ft').count() === 0)
    } },
  { name: 'sunset', path: '/chernobyl', watch: '.sunset-canvas',
    async live(page, ok) {
      ok('the river moves on landing', await moving(page))
      const theme = (t) => until(page, (t) => document.documentElement.dataset.theme === t, t)
      await page.evaluate(() => localStorage.setItem('sid-theme', 'light'))
      await page.reload()
      ok('it starts by day in the light theme', await theme('light') && await moving(page))
      const day = await page.evaluate(() => window.__fx.last)
      await page.locator('a[href="#rx-night"]').click()
      ok('the link to the night turns the page dark', await theme('dark') && await until(page, (d) => window.__fx.last !== d && Math.abs(document.getElementById('rx-night').getBoundingClientRect().top) < innerHeight / 2, day))
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
      ok('scrolling back brings the day back', await theme('light'))
      await page.locator('[aria-label^="AZ-5"]').click()
      ok('AZ-5 still changes the reactor', await until(page, () => /Meltdown|Shut down|Running/.test(document.getElementById('control-room').textContent)))
      await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
      await theme('dark')
      ok('a link out of the night', await follows(page, page.locator('footer a[href="/about"]').first()))
      ok('the next page has its own theme again', await theme('light'))
      // The theme buttons at night: a press changes what is on the screen, keeps it, and holds until the day.
      await page.goBack()
      const button = page.getByRole('button', { name: 'Toggle theme' }).first()
      const night = async () => {
        await page.locator('.sky-end').evaluate((el) => scrollTo({ top: scrollY + el.getBoundingClientRect().top - innerHeight / 2, behavior: 'instant' }))
        await page.waitForTimeout(300)
        await page.evaluate(() => scrollBy({ top: -120, behavior: 'instant' })) // the bar comes back
      }
      const now = async (t) => await theme(t) && await page.evaluate(() => localStorage.getItem('sid-theme')) === t
      await page.locator('.sky-end').waitFor()
      await night()
      await theme('dark')
      await button.click()
      ok('at night the theme button makes it light', await now('light'))
      ok('the words on the night sky stay light', await page.locator('.sky-end').evaluate((el) => /^rgb\(23\d, 23\d, 24\d\)$/.test(getComputedStyle(el).color)))
      await page.waitForTimeout(700) // the change of colours runs across the page
      await button.click()
      ok('and a second press makes it dark', await now('dark'))
      await page.waitForTimeout(700)
      await page.locator('footer button', { hasText: 'Light mode' }).click()
      ok('the button in the footer does the same', await now('light'))
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
      await page.waitForTimeout(300)
      await night()
      ok('after a day it gets dark by itself again', await theme('dark') && await page.evaluate(() => localStorage.getItem('sid-theme')) === 'light')
    },
    async calm(page, ok) {
      ok('still pictures instead', await until(page, () => [...document.querySelectorAll('.sunset-still')].some((i) => i.naturalWidth > 0)) && await page.locator('.sunset-canvas').count() === 0)
      const night = () => page.evaluate(() => +document.querySelectorAll('.sunset-still')[3].style.opacity)
      const before = await night()
      await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
      await page.waitForTimeout(400)
      ok('they still change from evening to night', before === 0 && await night() === 1)
    } },
  { name: 'book-flip', path: '/chess-classic', watch: '.bk-sheet[data-on] .bk-strip',
    async live(page, ok) {
      ok('the cover opens on landing', await until(page, () => !document.querySelector('.bk-lid')))
      const place = (t) => until(page, (t) => document.querySelector('.bk-place').textContent.startsWith(t) && !('turning' in document.querySelector('.book').dataset), t)
      const shown = (id) => until(page, (id) => { const r = document.getElementById(id).getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.top < innerHeight / 2 }, id)
      await page.keyboard.press('ArrowRight')
      ok('an arrow key turns a page', await moving(page) && await place('Pages 3 and 4') && await shown('alpha-beta'))
      await page.mouse.move(720, 450)
      await page.mouse.wheel(0, 120)
      ok('so does a bit of scrolling', await place('Pages 5 and 6'))
      await page.getByRole('button', { name: 'Previous page' }).click()
      ok('and the button turns it back', await place('Pages 3 and 4'))
      await page.evaluate(() => { location.hash = '#piece-square-tables' })
      ok('a link to a chapter opens it', await place('Pages 7 and 8') && await shown('piece-square-tables'))
      await page.locator('.bk-skip').click()
      ok('the link below leads to the board', await until(page, () => Math.abs(document.getElementById('engine').getBoundingClientRect().top) < 200))
      ok('the last page links to /chess', await follows(page, page.locator('.bk-shelf a[href="/chess"]')))
    },
    async calm(page, ok) {
      ok('open at once, no sheet in the air', await page.locator('.bk-lid, .bk-sheet').count() === 0)
      await page.keyboard.press('ArrowRight')
      ok('the pages simply change', await until(page, () => document.querySelector('.bk-place').textContent.startsWith('Pages 3 and 4')) && await page.locator('.bk-sheet').count() === 0)
    } },
  { name: 'pour', path: '/projects', watch: '.pour-box canvas',
    async live(page, ok) {
      ok('nothing is loaded far from the footer', await page.locator('.pour-box canvas').count() === 0)
      // Every page is short at the start. Its footer must not count as near then: what the water asks of the graphics card would hold up the page.
      const engines = () => page.evaluate(() => performance.getEntriesByType('resource').filter((e) => /\/engine-[\w-]+\.js$/.test(e.name)).length)
      const before = await engines()
      const to = (p) => page.locator('footer').evaluate((el, p) => { const r = el.getBoundingClientRect(); scrollBy({ top: r.top + r.height * p - innerHeight, behavior: 'instant' }) }, p)
      // How much of the window is under the surface: the first row of the canvas that is painted right across.
      const full = () => page.locator('.pour-box canvas').evaluate((c) => new Promise((done) => requestAnimationFrame(() => {
        const g = document.createElement('canvas').getContext('2d'); g.canvas.width = 8; g.canvas.height = 90
        g.drawImage(c, 0, 0, 8, 90)
        const d = g.getImageData(3, 0, 1, 90).data; let row = 0; while (row < 90 && d[row * 4 + 3] < 100) row++
        const r = c.getBoundingClientRect()
        done((innerHeight - r.top - (r.height * row) / 90) / innerHeight)
      })))
      await page.evaluate(() => { const r = document.querySelector('footer').getBoundingClientRect(); scrollBy({ top: r.top - innerHeight * 0.5, behavior: 'instant' }) })
      ok('the liquid moves as the footer arrives', await moving(page))
      ok('its drawing was fetched for the footer, not at the start of the page', await engines() > before, `${before} to ${await engines()}`)
      await page.waitForTimeout(1500)
      const low = await full()
      await to(1)
      await page.waitForTimeout(2500)
      const high = await full()
      ok('scrolling to the end fills it', high > 0.9 && high > low + 0.25, `${low.toFixed(2)} to ${high.toFixed(2)}`)
      await page.evaluate(() => { const r = document.querySelector('footer').getBoundingClientRect(); scrollBy({ top: r.top - innerHeight * 0.5, behavior: 'instant' }) })
      await page.waitForTimeout(2500)
      ok('scrolling back lets it sink', await full() < high - 0.25)
      await to(1)
      await page.waitForTimeout(1200)
      const words = page.locator('.pour-foot h2 .text-grad[data-word]').last()
      for (let i = 0; i < 4 && !(await words.evaluate((el) => el.closest('h2').dataset.ft === 'on')); i++) { // on a busy computer the page is still settling
        const at = await words.boundingBox()
        if (at) { await page.mouse.move(at.x - 60, at.y + 10); await page.mouse.move(at.x + 20, at.y + at.height / 2, { steps: 12 }) }
        await page.waitForTimeout(400)
      }
      const colours = () => page.evaluate(() => { const h = document.querySelector('.pour-foot h2:has([data-word])'), of = (el) => getComputedStyle(el).webkitTextFillColor; return { on: h.dataset.ft, ink: getComputedStyle(h).color, letters: [...new Set([...h.querySelectorAll('.ft-grad')].map(of))] } })
      ok('its last words are plain in the liquid, also while they turn', await until(page, () => { const h = document.querySelector('.pour-foot h2:has([data-word])'), l = [...h.querySelectorAll('.ft-grad')]; return h.dataset.ft === 'on' && l.length > 4 && l.every((el) => getComputedStyle(el).webkitTextFillColor === getComputedStyle(h).color) }), JSON.stringify(await colours()))
      ok('a link under the liquid works', await follows(page, page.locator('footer a[href="/about"]').first()))
    },
    async calm(page, ok) {
      await show(page.locator('footer'))
      ok('a still sea, no canvas', await until(page, () => !!document.querySelector('.pour-still')) && await page.locator('.pour canvas').count() === 0)
    } },
  { name: 'pond', path: '/osint', watch: '.pond-water',
    async live(page, ok) {
      ok('rings run on landing', await moving(page))
      ok('the headline bends with them and stays real text', await until(page, () => { const h = document.querySelector('h1'); return h.hasAttribute('data-under') && /Start\swith\sa\sclue/.test(h.innerText) }))
      const field = page.locator('.osint-field input')
      await field.click()
      // How far the green ranges where the pointer goes: rings are tinted rose and amber, still water is even.
      const swell = () => page.locator('.pond-water').evaluate((c) => new Promise((done) => requestAnimationFrame(() => {
        const g = document.createElement('canvas').getContext('2d'), k = c.width / innerWidth
        g.canvas.width = 100; g.canvas.height = 60; g.drawImage(c, 890 * k, 100 * k, 100 * k, 60 * k, 0, 0, 100, 60)
        const green = g.getImageData(0, 0, 100, 60).data.filter((_, i) => i % 4 === 1)
        done(Math.max(...green) - Math.min(...green))
      })))
      let still = await swell()
      for (let i = 0; i < 60 && still > 12; i++) { await page.waitForTimeout(150); still = await swell() }
      await page.mouse.move(900, 120)
      for (let i = 0; i <= 10; i++) { await page.mouse.move(900 + i * 8, 120 + i * 2); await page.waitForTimeout(16) } // at the speed of a hand
      let drawn = 0
      for (let i = 0; i < 8; i++) { drawn = Math.max(drawn, await swell()); await page.waitForTimeout(40) }
      ok('the pointer draws in it', drawn > still * 2, `${still} to ${drawn}`)
      await field.fill('')
      await field.type('example.com', { delay: 30 })
      ok('typing still finds the lookups', await field.inputValue() === 'example.com' && await until(page, () => /4 lookups can answer it/.test(document.querySelector('.osint').textContent)))
      await field.fill('')
      ok('a key opens its lookup', await follows(page, page.locator('a.osint-key, .osint-key a').first()))
    },
    calm: async (page, ok) => ok('rings in stone, no canvas', await until(page, () => !!document.querySelector('.pond-still')) && await page.locator('.pond canvas').count() === 0) },
  { name: 'workbench', path: '/lab',
    async live(page, ok) {
      const menu = page.locator('[data-nav-menu]'), field = menu.getByRole('textbox', { name: 'Search the Workbench' })
      const openMenu = async () => { await page.getByRole('button', { name: 'Workbench' }).first().click(); await field.waitFor() }
      const shows = (path) => until(page, (p) => { const to = new URL(p, location.href); return location.pathname === to.pathname && location.search.includes(to.search.slice(1)) && !!document.querySelector('h1') }, path)
      await openMenu()
      ok('the menu holds every tool of the footer', await page.evaluate(() => {
        const paths = (box) => new Set([...document.querySelectorAll(`${box} a[href^="/"]`)].map((a) => a.getAttribute('href')))
        const menu = paths('[data-nav-menu]'), header = ['/about', '/projects', '/ai', '/contact', '/resume.pdf']
        return [...paths('footer nav')].every((p) => menu.has(p) || header.includes(p))
      }))
      for (const [query, path] of [['captions', '/ai/video/edit'], ['image', '/ai/image'], ['tetris', '/codex/tetris'], ['crazyhouse', '/chess?variant=crazyhouse']]) {
        await field.fill(query)
        await page.locator('.wb-hits a').first().waitFor()
        await field.press('Enter')
        ok(`searching “${query}” and Enter opens ${path}`, await shows(path))
        await page.goBack()
        await page.locator('header').first().waitFor()
        await openMenu()
      }
    },
    async calm(page, ok) {
      await page.goto(`${BASE}/not-a-page`)
      await page.getByPlaceholder(/Search/).fill('sudoku')
      ok('the search on the 404 page finds a game', await follows(page, page.locator('a[href="/codex/sudoku"]').first()))
    } },
  { name: 'shelves', path: '/tools',
    async live(page, ok) {
      const tile = (key) => page.locator('.shelf-tiles').getByRole('tab', { name: new RegExp(`^${key}, `) })
      const slim = page.locator('.shelf-dock'), one = (name) => until(page, (n) => document.querySelector('.tl-kind')?.getAttribute('aria-label') === n && !!document.querySelector('.tl-shelf .tl-card'), name)
      const y = () => page.evaluate(() => Math.round(scrollY)), jump = (by) => page.evaluate((n) => scrollBy({ top: n, behavior: 'instant' }), by)
      // Tiles in sight, in full rows, each name with its number on one line, nothing to swipe
      const inSight = (box) => page.evaluate((q) => {
        const row = document.querySelector(`${q} .rail-strip, ${q} .rail-grid`), tiles = [...row.querySelectorAll('.rail-option')], rects = tiles.map((t) => t.getBoundingClientRect())
        const lines = Map.groupBy(rects, (r) => Math.round(r.top))
        return tiles.length === 12 && row.scrollWidth <= row.clientWidth && rects.every((r) => r.left >= 0 && r.right <= innerWidth && r.width >= 40 && r.height >= 44)
          && new Set([...lines.values()].map((l) => l.length)).size === 1 && tiles.every((t) => t.querySelector('.rail-line').offsetHeight < 24 && t.scrollWidth <= t.clientWidth + 1)
      }, box)
      for (const [w, h] of [[1440, 900], [1366, 650], [768, 1024], [390, 844], [360, 640], [844, 390]]) {
        await page.setViewportSize({ width: w, height: h })
        await page.waitForTimeout(250)
        ok(`all shelves stand there at ${w}x${h}`, await inSight('.shelf-tiles') && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      }
      await page.setViewportSize({ width: 1440, height: 900 })
      ok('"All" shows a little of each', await tile('All').getAttribute('aria-selected') === 'true' && await page.locator('.tl-front').count() === 11 && !(await page.locator('.tl-kind .tl-card').count()))

      const title = await page.title()
      await tile('Business').click()
      ok('a shelf shows its tools and no others', await one('Business') && await page.evaluate(() => document.querySelectorAll('.tl-shelf').length === 1 && document.querySelectorAll('.tl-shelf .tl-card').length === +document.querySelector('.shelf-tiles [aria-selected="true"] .rail-count .sr-only').textContent))
      await page.waitForTimeout(900)
      ok('the page stays where it was, the shelf begins on the same screen', await y() === 0 && await page.evaluate(() => document.querySelector('.tl-shelf h2').getBoundingClientRect().bottom < innerHeight))
      ok('the address names it, the title stays', await page.evaluate(() => location.hash) === '#business' && await page.title() === title)
      const pill = await page.evaluate(() => { const at = pillOf(document.querySelector('.shelf-tiles .rail')), to = document.querySelector('.shelf-tiles [aria-selected="true"]').getBoundingClientRect(); return Math.abs(at.left - to.left) + Math.abs(at.right - to.right) })
      ok('the glass stands on it', pill < 4, `${pill.toFixed(1)} px`)
      await tile('Text').click(); await one('Text'); await page.waitForTimeout(900)
      ok('another kind is one press away, and nothing moves for it', await y() === 0)

      await jump(1600)
      ok('further down the switch is a slim row, with all of them', await until(page, () => getComputedStyle(document.querySelector('.shelf-slim')).visibility === 'visible') && await inSight('.shelf-slim'))
      await slim.getByRole('tab', { name: /^PDF, / }).click()
      const start = () => page.evaluate(() => { const row = document.querySelector('.shelf-slim').getBoundingClientRect(), head = document.querySelector('.tl-shelf h2').getBoundingClientRect(); return { free: Math.round(head.top - row.bottom), at: Math.round(head.top), under: Math.round(row.top - document.querySelector('header nav').getBoundingClientRect().bottom) } })
      await one('PDF'); await page.waitForTimeout(700)
      const at = await start()
      ok('a press there brings the new shelf to its start, right under it', at.free > 0 && at.at < 230 && at.under >= 0, JSON.stringify(at))

      await jump(900)
      await page.waitForTimeout(300)
      const left = await y(), card = page.locator('.tl-shelf .tl-card > a').nth(24), to = await card.getAttribute('href')
      await card.evaluate((a) => a.click())
      await until(page, (p) => location.pathname === p && !document.querySelector('.tl-kind'), to)
      await page.goBack()
      ok('Back from a tool comes to the same shelf and the same place', await one('PDF') && await until(page, (n) => Math.abs(scrollY - n) < 3, left), `${left} px`)
      await page.reload()
      ok('so does a reload', await one('PDF') && await until(page, (n) => Math.abs(scrollY - n) < 3, left))

      await page.goto(`${BASE}/tools/math`)
      ok('a link to a shelf opens it at its start', await one('Calculators') && await until(page, () => location.hash === '#math' && scrollY > 200 && Math.abs(document.querySelector('.tl-shelf h2').getBoundingClientRect().top - 160) < 60))
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
      await tile('Calculators').focus()
      const now = () => page.evaluate(() => `${document.activeElement.getAttribute('aria-label')}|${document.activeElement.getAttribute('aria-selected')}`)
      const keys = []
      for (const k of ['ArrowRight', 'ArrowUp', 'Home', 'End']) { await page.keyboard.press(k); keys.push((await now()).replace(/, \d+ tools/, '')) }
      ok('arrows, Home and End walk through them', keys.join() === 'Business|true,Social|true,All|true,Business|true' && await one('Business'), keys.join())
      ok('and Tab goes on into the shelf', await page.keyboard.press('Tab').then(() => page.evaluate(() => !!document.activeElement.closest('.tl-kind'))))

      const field = page.locator('.tl-find input')
      await field.fill('heic')
      ok('the search looks on every shelf', await until(page, () => document.querySelector('.tl-kinds')?.hidden && document.querySelectorAll('.tl-card a[href="/tools/convert-image"]').length === 1 && location.search === '?find=heic'))
      await page.getByRole('button', { name: 'Clear' }).click()
      ok('without words the shelf is back', await one('Business') && await until(page, () => !document.querySelector('.tl-kinds').hidden && location.hash === '#business' && !location.search))
      await page.evaluate(() => { const files = new DataTransfer(); files.items.add(new File(['x'], 'photo.png', { type: 'image/png' })); for (const t of ['dragenter', 'drop']) window.dispatchEvent(new DragEvent(t, { dataTransfer: files, bubbles: true, cancelable: true })) })
      ok('a dropped file shows what can be done with it', await until(page, () => /What to do with photo\.png/.test(document.querySelector('.tl-page').textContent) && document.querySelector('.tl-kinds').hidden))
      await page.getByRole('button', { name: 'Never mind' }).click()

      for (const [w, h] of [[360, 640], [390, 844]]) {
        await page.setViewportSize({ width: w, height: h })
        await page.goto(`${BASE}/contact`)
        await page.goto(`${BASE}/tools`)
        await tile('Business').waitFor()
        const seen = await page.evaluate(() => Math.round(document.querySelector('.shelf-tiles').getBoundingClientRect().bottom))
        ok(`the whole switch is on the first screen at ${w}x${h}`, seen <= h && await y() === 0, `${seen} px`)
        await tile('Business').click(); await one('Business'); await page.waitForTimeout(900)
        ok('and a press shows the shelf right below it', await y() === 0 && await page.evaluate(() => document.querySelector('.tl-kind').getBoundingClientRect().top < innerHeight))
        await page.goto(`${BASE}/contact`)
        await page.goto(`${BASE}/tools#text`)
        await one('Text'); await page.waitForTimeout(1300)
        const linked = await page.evaluate(() => { const t = document.querySelector('.shelf-tiles').getBoundingClientRect(), k = document.querySelector('.tl-kind').getBoundingClientRect(); return { tiles: Math.round(t.top), shelf: Math.round(100 * (innerHeight - k.top) / innerHeight) } })
        ok('a link to a shelf brings switch and shelf into sight', linked.tiles >= 0 && linked.tiles < 130 && linked.shelf >= 40, JSON.stringify(linked))
      }
      await page.goto(`${BASE}/tools#image`)
      await page.reload()
      await one('Images')
      await jump(2500)
      const button = page.locator('.shelf-now')
      await until(page, () => getComputedStyle(document.querySelector('.shelf-slim')).visibility === 'visible')
      await button.click()
      ok('on a phone a press opens all of them', await button.getAttribute('aria-expanded') === 'true' && await inSight('.shelf-sheet'))
      await page.keyboard.press('Escape')
      ok('Esc closes them, the keyboard stays there', await until(page, () => !document.querySelector('.shelf-sheet') && document.activeElement.matches('.shelf-now')))
      await button.click()
      await page.locator('.shelf-sheet').getByRole('tab', { name: /^Design, / }).click()
      await one('Design'); await page.waitForTimeout(700)
      const phone = await start()
      ok('and the chosen one starts right below', await page.locator('.shelf-sheet').count() === 0 && phone.free > 0 && phone.at < 230, JSON.stringify(phone))
    },
    async calm(page, ok) {
      await page.locator('.shelf-tiles').getByRole('tab', { name: /^Text, / }).click()
      await until(page, () => document.querySelectorAll('.tl-shelf .tl-card').length > 60)
      const places = await page.evaluate(async () => { const all = []; for (let i = 0; i < 12; i++) { all.push(scrollY); await new Promise(requestAnimationFrame) } return all })
      ok('the shelf is there at once, the page stands still', places[0] === 0 && new Set(places).size === 1 && await page.evaluate(() => document.querySelector('.tl-kinds').getAnimations({ subtree: true }).length) === 0, `${places[0]} px`)
    } },
  // No mail ever leaves: this file answers for the mail service. A build without its
  // keys can't send at all; then the form has to say so. To check the sending as well,
  // build with VITE_APP_EMAILJS_SERVICE_ID, _TEMPLATE_ID and _PUBLIC_KEY set to anything.
  { name: 'wish', path: '/tools',
    async live(page, ok) {
      const mails = [], field = page.locator('.ws-text'), email = page.locator('.ws input[type=email]'), send = page.locator('.ws-send'), note = page.locator('.ws .tl-note')
      const first = page.locator('.tl-examples').getByRole('button', { name: 'Missing a tool?' })
      let answer = 400, wait = 0
      const mail = (p) => p.route('https://api.emailjs.com/**', async (route) => { mails.push(route.request().postDataJSON().template_params); await new Promise((r) => setTimeout(r, wait)); return route.fulfill({ status: answer, body: answer === 200 ? 'OK' : 'no', headers: { 'access-control-allow-origin': '*' } }) }).then(() => p)
      await mail(page)
      const gone = () => until(page, () => !document.querySelector('dialog.wish'))
      const shut = async () => await gone() && await page.evaluate(() => location.pathname === '/tools' && !location.hash && document.documentElement.style.overflow === '')
      const back = () => until(page, () => document.activeElement?.textContent === 'Missing a tool?' && !!document.activeElement.closest('.tl-examples'))
      const open = async (way = first) => { await way.click(); await field.waitFor(); await until(page, () => document.activeElement.matches('.ws-text')) }
      const loaded = () => page.evaluate(() => performance.getEntriesByType('resource').some((r) => /WishForm/.test(r.name)))

      // The way in, and the window
      const chip = await first.boundingBox(), search = await page.locator('.tl-find').boundingBox()
      ok('the way in is on the first screen, below the search and smaller', chip.y > search.y + search.height && chip.y + chip.height < 900 && chip.height >= 44 && chip.width < search.width / 2)
      ok('the form is not loaded with the page, and there is no section for it at the end', !await loaded() && await page.locator('.ws, #wish').count() === 0)
      await first.hover()
      ok('reaching for it loads the form', await until(page, () => performance.getEntriesByType('resource').some((r) => /WishForm/.test(r.name))))
      await page.evaluate(() => scrollTo(0, 60))
      await open()
      const opened = Date.now()
      ok('a press opens the window, the field has the focus, the address says so', await page.evaluate(() => document.querySelector('dialog.wish').matches(':modal') && location.hash === '#wish'))
      await page.mouse.move(60, 450)
      await page.mouse.wheel(0, 900)
      await page.waitForTimeout(500)
      ok('the page behind it stands still', await page.evaluate(() => scrollY) === 60)
      const inside = new Set()
      for (let i = 0; i < 30; i++) { await page.keyboard.press('Tab'); inside.add(await page.evaluate(() => document.activeElement === document.body ? 'none' : document.activeElement.closest('dialog.wish') ? 'in' : 'out')) }
      ok('the focus stays inside', inside.has('in') && !inside.has('out'), [...inside].join())
      const card = () => page.evaluate(() => ({ name: document.querySelector('.ws-name').innerText.trim(), icon: !!document.querySelector('.ws-icon g'), ink: +document.querySelector('.ws-plan').style.getPropertyValue('--ink'), shelf: document.querySelector('.ws-title span:last-child').textContent }))
      const empty = await card()
      ok('the plan starts empty', !empty.name && !empty.icon && empty.ink === 0 && empty.shelf === 'Any shelf')
      await field.pressSequentially('I need a tool that merges two PDFs and signs the last page', { delay: 15 })
      await page.locator('.ws').getByRole('radio', { name: 'PDF' }).click()
      ok('the card follows the words and the shelf', await until(page, () => document.querySelector('.ws-icon g') && document.querySelector('.ws-title span:last-child').textContent === 'PDF') && /^Merges two PDFs/.test((await card()).name) && (await card()).ink === 1, (await card()).name)
      ok('tools that may do it already are offered', await until(page, () => { const n = document.querySelectorAll('.ws-near[data-open] a').length; return n > 0 && n < 4 && !!document.querySelector('.ws-near a[href="/tools/merge-pdf"]') }))

      // Four ways out; the words stay and the focus goes back
      const kept = () => field.inputValue().then((v) => /signs the last page$/.test(v))
      for (const [how, leave] of [['Escape', () => page.keyboard.press('Escape')], ['Escape twice', () => page.keyboard.press('Escape').then(() => page.keyboard.press('Escape'))], ['Back', () => page.goBack()], ['the cross', () => page.getByRole('button', { name: 'Close' }).dblclick()], ['a press outside', () => page.mouse.click(12, 500)]]) {
        await leave()
        const left = await shut(), focus = await back()
        await open()
        ok(`${how} closes it, stays on the page and gives the focus back; what was written is there`, left && focus && await kept(), `${left} ${focus}`)
      }

      // What is not sent
      await email.fill('sam@example')
      await send.click()
      ok('an address that is not complete is named beside its field', await until(page, () => document.activeElement.matches('.ws input[type=email][aria-invalid]') && !!document.getElementById(document.activeElement.getAttribute('aria-describedby'))))
      await email.fill('sam@example.com')
      await page.waitForTimeout(Math.max(0, 3200 - (Date.now() - opened)) + 3200)
      await page.locator('.ws-trap input').evaluate((el) => { el.value = 'filled by a machine' })
      await send.click()
      ok('the hidden field stops it', await note.waitFor().then(() => true) && !mails.length)
      await page.locator('.ws-trap input').evaluate((el) => { el.value = '' })
      await send.click()
      const why = () => note.innerText({ timeout: 1000 }).catch(() => '')
      await until(page, () => /did not go through|cannot be sent/.test(document.querySelector('.ws .tl-note')?.textContent))
      const keys = !/cannot be sent/.test(await why())
      const link = decodeURIComponent(await note.locator('a').getAttribute('href'))
      ok('when it fails nothing is lost, and the same text goes by mail', await kept() && /^mailto:[^]*merges two PDFs[^]*Shelf: PDF[^]*Address: sam@example\.com[^]*Page: .*\/tools$/.test(link), await why())
      await page.reload()
      await field.waitFor()
      ok('after a reload the window is open again with all of it', await kept() && (await card()).shelf === 'PDF')

      // The search hands its words over
      await page.keyboard.press('Escape')
      ok('and still closes', await shut())
      await page.evaluate(() => sessionStorage.removeItem('sid-wish'))
      await page.locator('.tl-find input').fill('xylophone zeppelin')
      await open(page.getByRole('button', { name: 'Ask for this tool' }))
      ok('a search without a result hands its words over', await field.inputValue() === 'xylophone zeppelin')
      await page.keyboard.press('Escape')
      await shut()
      await page.locator('.tl-find input').fill('merge two pdfs')
      const line = page.getByRole('button', { name: 'Ask for the tool' })
      await line.waitFor()
      await open(line)
      ok('so does the line below the hits, in place of the older words', await field.inputValue() === 'merge two pdfs')
      await page.keyboard.press('Escape')
      await shut()
      ok('the search is still there afterwards', await page.locator('.tl-find input').inputValue() === 'merge two pdfs' && await until(page, () => location.search === '?find=merge+two+pdfs'))
      await page.getByRole('button', { name: 'Show all tools' }).click()

      // From a link, and from a tool
      await page.goto('about:blank')
      await page.goto(`${BASE}/tools#wish`)
      await field.waitFor()
      await page.waitForTimeout(900)
      ok('/tools#wish opens it, and it stays open', await page.locator('dialog.wish[open]').count() === 1)
      await page.keyboard.press('Escape')
      ok('there too it closes and /tools stays', await shut())
      await page.goto(`${BASE}/tools/merge-pdf`)
      await open(page.getByRole('button', { name: 'Missing a tool? Ask for it' }))
      ok('on the page of a tool it opens over that tool', await page.evaluate(() => location.pathname === '/tools/merge-pdf'))
      await page.keyboard.press('Escape')
      ok('and leaves you there', await gone() && await page.evaluate(() => location.pathname === '/tools/merge-pdf' && !location.hash))
      await wishPill(page, ok)
      if (!keys) return

      // Sending
      await page.goto('about:blank')
      await page.goto(`${BASE}/tools`)
      await page.evaluate(() => sessionStorage.setItem('sid-wish', JSON.stringify({ text: 'I need a tool that merges two PDFs and signs the last page', shelf: 'pdf', email: 'sam@example.com' })))
      await open()
      await page.waitForTimeout(3200)
      answer = 200
      wait = 2500
      mails.length = 0
      await email.press('Enter')
      await send.dblclick({ force: true })
      await page.keyboard.press('Escape')
      await shut()
      await first.click()
      ok('closed and opened again while it is on its way, it still says so', await until(page, () => document.querySelector('.ws-send')?.getAttribute('aria-busy') === 'true'))
      await send.click({ force: true })
      ok('the card is stamped, the letter is gone', await until(page, () => !!document.querySelector('.ws-done') && !!document.querySelector('.ws-stamp') && !document.querySelector('.ws-letter')))
      const [sent] = mails
      ok('sent once, with the fields the template needs', mails.length === 1 && Object.keys(sent).sort().join() === 'from_email,from_name,message,time,to_email,to_name' && sent.from_email === 'sam@example.com' && /What it should do:\n.*merges two PDFs.*\n\nShelf: PDF\n\nAddress: sam@example\.com\n\nPage: .*\/tools$/.test(sent.message), `${mails.length} mail`)
      ok('the draft is cleared, and the way to say thanks is there', await page.evaluate(() => sessionStorage.getItem('sid-wish') === null && !!document.querySelector('.ws-done a[href="https://ko-fi.com/siddharthfulia"]')))
      ok('and everything rests', await until(page, () => !document.querySelector('dialog.wish').getAnimations({ subtree: true }).length))
      await page.getByRole('button', { name: 'Ask for another tool' }).click()
      await field.fill('A tuner for my xylophone')
      wait = 1200
      await send.click()
      await page.keyboard.press('Escape')
      ok('closed for good while it is on its way: a notice says that it arrived', await shut() && await until(page, () => /on its way\. Thank you/.test(document.querySelector('[role=status]')?.parentElement.textContent + document.body.innerText)))
      ok('without an address mine stands in for it', mails.length === 2 && mails[1].from_email === mails[1].to_email && /Address: no address left/.test(mails[1].message))
    },
    async calm(page, ok) {
      await page.locator('.tl-examples').getByRole('button', { name: 'Missing a tool?' }).click()
      ok('the window is there at once', await page.evaluate(() => !!document.querySelector('.wish-panel') && !document.querySelector('.wish-panel').getAnimations().length))
      await page.locator('.ws-text').fill('Turn my handwriting into text')
      ok('the card is complete and still', await until(page, () => /^Turn my handwriting/.test(document.querySelector('.ws-name').innerText) && !!document.querySelector('.ws-icon g')) && await page.evaluate(() => document.querySelector('.ws').getAnimations({ subtree: true }).length) === 0)
      await page.keyboard.press('Escape')
      ok('and gone at once', await until(page, () => !document.querySelector('dialog.wish')))
      await page.waitForTimeout(1300)
      await page.mouse.move(700, 500)
      for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 300); await page.waitForTimeout(40) }
      const width = () => page.evaluate(() => { const b = document.querySelector('.wp[data-on] .wp-away'); return b && getComputedStyle(b).opacity === '1' })
      ok('the floating way in does not change its size', await until(page, () => !!document.querySelector('.wp[data-on]')) && await width())
    } },
  // Nobody goes to Ko-fi here: it does not want visits by machines, and visit() lets nothing out anyway.
  { name: 'support', path: '/tools/change-case',
    async live(page, ok) {
      const KOFI = 'https://ko-fi.com/siddharthfulia', line = page.locator('.kofi-line')
      await page.evaluate(() => document.addEventListener('click', (e) => { if (e.target.closest('a[href*="ko-fi"]')) e.preventDefault() }, true))
      const cup = page.locator('.vt-navbar .kofi-btn:visible')
      ok('the cup in the header leads to Ko-fi', await cup.count() === 1 && await cup.getAttribute('href') === KOFI && /^Support/.test(await cup.getAttribute('aria-label')))
      const save = page.getByRole('button', { name: 'Download' }).first(), write = async () => { await page.locator('.tl-after').waitFor({ state: 'attached' }); await page.locator('.tl-in textarea').first().fill('the quick brown fox'); await save.click({ trial: true }) } // the line has its room once the tool is at rest
      const result = async () => { await write(); await save.click() }
      const next = () => page.evaluate(() => [...document.querySelectorAll('h2')].find((h) => h.textContent === 'Goes well with it').getBoundingClientRect().top + scrollY)
      await write()
      await page.waitForTimeout(300)
      const before = await next()
      await save.click()
      ok('a line after a result, and nothing moves for it', await line.waitFor().then(() => true, () => false) && Math.abs(await next() - before) < 1 && await line.locator('a').getAttribute('href') === KOFI)
      await show(line)
      ok('it is shown once per visit', await until(page, () => sessionStorage.getItem('kofi-seen-tool') === '1'))
      await line.getByRole('button', { name: 'Close' }).click()
      ok('closed it is gone, its room stays', await line.waitFor({ state: 'hidden' }).then(() => true, () => false) && Math.abs(await next() - before) < 1)
      await page.evaluate(() => sessionStorage.clear())
      await page.reload()
      await result()
      await page.waitForTimeout(600)
      ok('and it does not come back on the next visit', await line.count() === 0)
      await page.evaluate(() => { localStorage.setItem('kofi-rest', Date.now() - 31 * 864e5); history.scrollRestoration = 'manual' })
      // Every start of the coffee is written down, with how much of it was seen: a page that is still loading may show the cup for a moment.
      await page.addInitScript(() => {
        const animate = Element.prototype.animate
        window.pours = []
        Element.prototype.animate = function (...how) {
          const run = animate.apply(this, how)
          if (this.matches('.cup-coffee')) {
            const pour = { inView: (({ top, bottom }) => top < innerHeight && bottom > 0)(this.ownerSVGElement.getBoundingClientRect()), end: '' }
            window.pours.push(pour)
            run.finished.then(() => { pour.end = 'full' }, () => { pour.end = 'stopped' })
          }
          return run
        }
      })
      await page.reload()
      await result()
      ok('a month later it may', await line.waitFor().then(() => true, () => false))
      await page.evaluate(() => scrollTo(0, 0))
      await until(page, () => !document.querySelector('.kofi') && document.querySelector('.kofi-room').offsetHeight > 200)
      const room = await page.locator('.kofi-room').evaluate((el) => el.offsetHeight)
      const slow = () => page.evaluate(() => document.documentElement.dataset.tier === 'low'), pours = () => page.evaluate(() => JSON.stringify(window.pours))
      const fills = async () => await slow() || await until(page, () => window.pours.at(-1)?.inView && window.pours.at(-1).end === 'full' && !document.querySelector('.cup[data-empty]'))
      ok('until one comes to it the glass is empty', await slow() || await until(page, () => !!document.querySelector('.cup[data-empty]')) && !(await pours()).includes('full'), await pours())
      await show(page.locator('.kofi-room'))
      await page.waitForTimeout(900)
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
      ok('who rushes past it finds it empty again', await slow() || await until(page, () => !!document.querySelector('.cup[data-empty]')) && !(await pours()).includes('full'), await pours())
      await show(page.locator('.kofi-room'))
      ok('one panel below the page, and the coffee runs in while one looks', await fills() && await page.locator('.kofi').count() === 1, await pours())
      ok('its room was there before', Math.abs(await page.locator('.kofi-room').evaluate((el) => el.offsetHeight) - room) < 1, `${room}px`)
      await page.evaluate(() => scrollTo(0, 0))
      ok('off screen the steam rests', await until(page, () => document.querySelector('.cup[data-still]') && [...document.querySelectorAll('.cup-steam path')].every((el) => el.getAnimations().every((a) => a.playState === 'paused'))))
      await page.goto(`${BASE}/coffee`)
      ok('/coffee leads to the large one, and the small one gives way', await until(page, () => location.pathname + location.hash === '/contact#coffee' && document.querySelectorAll('.kofi').length === 1 && document.querySelector('#coffee .kofi-code')))
      ok('there the coffee runs in as well', await fills(), await pours())
    },
    async calm(page, ok) {
      await page.locator('.tl-after').waitFor({ state: 'attached' })
      await page.locator('.tl-in textarea').first().fill('the quick brown fox')
      await page.getByRole('button', { name: 'Download' }).first().click()
      await page.locator('.kofi-line').waitFor()
      await show(page.locator('.kofi-room'))
      await page.locator('.kofi').waitFor()
      await page.waitForTimeout(300)
      // The light under the pointer fades in 0.01 ms here (tokens.css). That is one picture, but it can be this one.
      const runs = await page.evaluate(() => [...document.querySelectorAll('.kofi, .kofi-line, .kofi-btn')].flatMap((el) => el.getAnimations({ subtree: true }))
        .filter((a) => a.playState === 'running' && !(a instanceof CSSTransition && a.effect.getTiming().duration < 1)).map((a) => `${a.animationName ?? a.transitionProperty ?? 'script'} on ${a.effect.target.getAttribute('class')}`))
      ok('nothing runs in the panel, the line and the header', runs.length === 0, runs.join(', '))
      ok('the glass is full', await page.locator('.kofi .cup').count() === 1 && await page.locator('.cup[data-empty]').count() === 0)
    } },
  { name: 'the lodge', path: '/lodge', watch: '.lodge-canvas',
    async live(page, ok) {
      const stands = (name) => until(page, (n) => document.querySelector('.lodge-card__name')?.textContent === n, `The ${name}`)
      const address = () => page.evaluate(() => location.search)
      ok('it snows by itself', await moving(page))
      await page.getByRole('button', { name: 'Go inside' }).click()
      ok('Go inside walks into the lounge', await stands('lounge') && await address() === '?room=lounge')
      await page.keyboard.press('ArrowRight')
      ok('the right arrow walks on to the study', await stands('study'))
      await page.locator('.lodge-card__way', { hasText: 'Attic' }).click()
      ok('a button on the card walks to the attic', await stands('attic') && await address() === '?room=attic')
      await page.goBack()
      ok('Back walks back to the study', await stands('study'))
      // The labels drift with the picture, so a plain click: Playwright would wait for them to stop.
      const spot = page.locator('.lodge-spot[href="/projects"]')
      ok('and the room shows its labels again', await spot.waitFor({ timeout: 4000 }).then(() => true, () => false))
      const label = await spot.boundingBox()
      await page.mouse.click(label.x + 22, label.y + 22)
      ok('a label in the room opens its page', await until(page, () => location.pathname === '/projects' && !!document.querySelector('h1')))
      await page.goBack()
      ok('and Back stands in the study again', await stands('study') && await address() === '?room=study')
      await page.keyboard.press('Escape')
      ok('Esc leaves the house', await until(page, () => !location.search && !document.querySelector('.lodge-card') && scrollY < 4))
      for (let i = 0; i < 60 && !(await address()); i++) { await page.mouse.wheel(0, 200); await page.waitForTimeout(80) }
      ok('scrolling alone walks in as well', await stands('lounge'))
    },
    async calm(page, ok) {
      ok('no canvas', await page.locator('.lodge-stage canvas').count() === 0)
      await page.getByRole('button', { name: 'Go inside' }).click()
      ok('one picture for each room, the same card', await until(page, () => document.querySelector('.lodge-card__name')?.textContent === 'The lounge' && document.querySelector('.lodge-first img').naturalWidth > 0))
      ok('the text below holds every room and its links', await page.locator('.lodge-rooms a').count() === 16)
      ok('its links open their page', await follows(page, page.locator('.lodge-rooms a[href="/science"]')))
    } },
]

/* ── Run: each effect twice, live and calm, a few at a time; then those that need the machine to themselves ── */
if (!ONLY.length) {
  const { status, stderr } = spawnSync(process.execPath, [fileURLToPath(new URL('check-workbench.mjs', import.meta.url))], { encoding: 'utf8' })
  if (status === 0) passes++; else failures++
  console.log(status === 0 ? 'OK   lists: the menu, search, footer, sitemap and counts name everything there is' : `FAIL lists: node scripts/check-workbench.mjs${stderr}`)
}
const names = (e) => [e.name, e.path.slice(1) || 'home']
const unknown = ONLY.filter((n) => !EFFECTS.some((e) => names(e).includes(n)))
if (unknown.length) { console.log(`No effect or page called ${unknown.join(', ')}`); process.exit(1) }
const jobs = EFFECTS.filter((e) => !ONLY.length || names(e).some((n) => ONLY.includes(n)))
  .flatMap((e) => [{ e, calm: false }, { e, calm: true }])

async function run({ e, calm }) {
  const label = `${e.name}${calm ? ' (calm)' : ''}`
  const lines = []
  const ok = (what, pass, extra) => {
    if (pass) passes++; else failures++
    lines.push(`${pass ? 'OK  ' : 'FAIL'} ${label}: ${what}${extra ? `  [${extra}]` : ''}`)
  }
  let v
  try {
    v = await visit(e.path, { watch: e.watch, calm })
    await e[calm ? 'calm' : 'live'](v.page, ok)
    ok('no page errors', v.errors.length === 0, v.errors[0])
  } catch (err) { ok('ran to the end', false, err.message.split('\n')[0]) }
  await v?.ctx.close()
  console.log(lines.join('\n'))
}

const started = Date.now()
try {
  const shared = jobs.filter(({ e }) => !e.alone)
  await Promise.all(Array.from({ length: LANES }, async () => { while (shared.length) await run(shared.shift()) }))
  for (const job of jobs) if (job.e.alone) await run(job)
} finally { await browser.close() }

console.log(`\n${passes} passed, ${failures} failed in ${Math.round((Date.now() - started) / 1000)} s  (${BASE})`)
process.exit(failures ? 1 : 0)
