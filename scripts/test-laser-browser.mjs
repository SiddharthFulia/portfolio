// The laser of /hand in Chrome, without a real hand: its buttons, its camera
// states, its sound, play with mouse, keys and fingers.
//
//   npm run build && node scripts/test-laser-browser.mjs [dist]
//
// Serves the build itself, by the rules of vercel.json, and lets nothing else
// through. The camera is a drawn picture; the hand model is never loaded.
import { readFileSync } from 'node:fs'
import { extname, resolve } from 'node:path'
import { chromium } from 'playwright'
import { host } from './host.mjs'

const HOME = 'https://laser.test', answer = host(resolve(process.argv[2] ?? 'dist'))
const TYPES = { html: 'text/html', js: 'application/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', wasm: 'application/wasm', woff2: 'font/woff2' }
let bad = 0
const ok = (what, good, more = '') => { if (!good) bad++; console.log(good ? 'ok  ' : 'BAD ', what, more !== '' ? ` (${more})` : '') }

const browser = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=user-gesture-required'] })
const sent = [], errors = []

async function open({ size = [1366, 850], touch = false, still = false, model = 'none', path = '/hand?mode=laser', ready = true } = {}) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: touch, isMobile: touch, acceptDownloads: true, reducedMotion: still ? 'reduce' : 'no-preference' })
  await context.route(() => true, async (route) => {
    const r = route.request(), url = new URL(r.url())
    if (r.method() !== 'GET' || r.postData()) sent.push(`${r.method()} ${r.url()}`)
    if (url.origin !== HOME) { if (model === 'waits' && /mediapipe|tasks-vision/.test(r.url())) return; return route.abort() }
    const { status, file } = answer(url.pathname + url.search)
    return route.fulfill({ status, contentType: TYPES[extname(file).slice(1)] ?? 'application/octet-stream', body: readFileSync(file) })
  })
  await context.addInitScript(() => {
    window.__cam = { asked: 0, tracks: [], fail: null }
    window.__sounds = 0
    const Own = window.AudioContext
    window.AudioContext = class extends Own { constructor(...a) { super(...a); window.__sounds++ } }
    navigator.mediaDevices.getUserMedia = async () => {
      __cam.asked++
      if (__cam.fail) throw new DOMException('no', __cam.fail)
      const c = Object.assign(document.createElement('canvas'), { width: 640, height: 480 }), g = c.getContext('2d')
      setInterval(() => { g.fillStyle = `hsl(${(performance.now() / 20) % 360} 40% 50%)`; g.fillRect(0, 0, 640, 480) }, 40)
      const s = c.captureStream(25); __cam.tracks.push(...s.getTracks()); return s
    }
  })
  const page = await context.newPage()
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(HOME + path)
  if (ready) await page.waitForSelector('.laser-light')
  if (ready) await page.waitForFunction(() => document.querySelector('.laser-box').engine?.scene?.beams.length > 0)
  const button = (name) => page.locator('.laser').getByRole('button', { name })
  return { page, context, button, engine: (what) => page.evaluate(`(() => { const it = document.querySelector('.laser-box').engine; return ${what} })()`), live: () => page.evaluate(() => __cam.tracks.filter((t) => t.readyState === 'live').length), words: () => page.locator('.laser').innerText() }
}

// ── before the camera ──
{
  const { page, context, words, engine } = await open()
  ok('light plays on the painted hands', (await engine('it.mode()')) === 'painting')
  ok('the camera is not asked for before a press', (await page.evaluate(() => __cam.asked)) === 0)
  ok('one sentence says what the camera is for', /only used to find your fingertips.*never leaves this device/s.test(await words()))
  ok('no sound before a press', (await page.evaluate(() => __sounds)) === 0)
  await context.close()
}
ok('the old address leads to the laser', answer('/laserhands.html').location === '/hand?mode=laser')

// ── what can go wrong with a camera ──
for (const [name, title, more] of [['NotAllowedError', 'The camera is blocked', /Choose Allow/], ['NotFoundError', 'No camera found', /Connect a camera/], ['NotReadableError', 'The camera is busy', /Another app or tab/]]) {
  const { page, context, button, words, engine } = await open()
  await page.evaluate((n) => { __cam.fail = n }, name)
  await button('Start camera').click()
  await page.getByRole('alert').waitFor()
  const text = await words()
  ok(`${name}: ${title}`, text.includes(title) && more.test(text))
  await button('Play without it').click()
  ok('  and it goes on without one', (await engine('it.mode()')) === 'puppets' && !(await page.getByRole('alert').count()))
  await context.close()
}
{
  const { page, context, button, words, live } = await open()
  await button('Start camera').click()
  await page.getByRole('alert').waitFor({ timeout: 60000 })
  ok('no hand model: it says so, and the camera is off again', /hand model could not be loaded/.test(await words()) && (await live()) === 0)
  await button('To the painting').click()
  ok('  and back to the painting', !(await page.getByRole('alert').count()) && (await button('Start camera').count()) === 1)
  await context.close()
}

// ── the camera goes off ──
{
  const { page, context, button, words, live } = await open({ model: 'waits' })
  const start = async () => { await button('Start camera').click(); await page.waitForFunction(() => __cam.tracks.at(-1)?.readyState === 'live'); await page.getByText('Loading the hand model').waitFor() }
  await start()
  await button('Cancel').click()
  ok('Cancel while loading: the camera is off', (await live()) === 0)
  await start()
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) })
  await page.waitForTimeout(3000)
  const early = await live()
  await page.waitForTimeout(13000)
  ok('a hidden tab keeps the camera for a moment, not for long', early === 1 && (await live()) === 0, `${early} after 3 s, ${await live()} after 16 s`)
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')) })
  ok('  and says so', /switched off while the page was hidden/.test(await words()))
  await start()
  await page.getByRole('radio', { name: 'Skeleton' }).or(page.getByRole('tab', { name: 'Skeleton' })).first().click()
  await page.waitForFunction(() => !document.querySelector('.laser'))
  ok('another mode: the camera is off', (await live()) === 0)
  await context.close()
}
{
  const { page, context, button, live } = await open({ model: 'waits' })
  await button('Start camera').click()
  await page.waitForFunction(() => __cam.tracks.length)
  await page.getByRole('link', { name: 'About' }).first().click()
  await page.waitForFunction(() => !document.querySelector('.laser'))
  ok('another page: the camera is off', (await live()) === 0)
  await context.close()
}

// ── played by hand ──
{
  const { page, context, button, engine } = await open()
  await button('Play with the mouse').click()
  const r = await page.locator('.laser-box').boundingBox()
  const to = async (x, y) => { await page.mouse.move(r.x + r.width * x, r.y + r.height * y, { steps: 8 }); await page.waitForTimeout(600); return engine("(() => { const t = it.scene.tips, x = t.map((p) => p.x); return { left: Math.min(...x), right: Math.max(...x), y: t.reduce((a, p) => a + p.y, 0) / t.length } })()") }
  const one = await to(0.2, 0.35), two = await to(0.35, 0.6)
  ok('the light follows the mouse', two.left - one.left > r.width * 0.1 && two.y - one.y > r.height * 0.15)
  ok('the other hand mirrors it about the middle of the stage', Math.abs((two.left + two.right) / 2 - r.width / 2) < 4, `${((two.left + two.right) / 2 - r.width / 2).toFixed(1)} px off`)
  await page.mouse.down(); await page.waitForTimeout(700)
  ok('holding the button charges', (await engine('Math.max(0, ...it.scene.charges.map((c) => c.level))')) > 0.2)
  await page.mouse.up(); await page.waitForTimeout(80)
  ok('letting go sends a ring', (await engine('it.scene.rings.length')) > 0)
  await page.locator('.laser-box').focus()
  const a = await engine('it.scene.tips[0].x')
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowLeft')
  await page.waitForTimeout(400)
  ok('the arrow keys lead it too', Math.abs((await engine('it.scene.tips[0].x')) - a) > 15)
  await page.keyboard.down(' '); await page.waitForTimeout(500)
  const charged = await engine('it.scene.charges.length'); await page.keyboard.up(' '); await page.waitForTimeout(80)
  ok('Space charges and lets go', charged > 0 && (await engine('it.scene.rings.length')) > 0)

  ok('a sound only after a press', (await page.evaluate(() => __sounds)) > 0 && (await engine('it.stats().hum')) > 0, `level ${(await engine('it.stats().hum')).toFixed(3)}`)
  await button('Mute').click(); await page.waitForTimeout(600)
  ok('Mute is silent', (await engine('it.stats().hum')) < 0.001)

  const [file] = await Promise.all([page.waitForEvent('download'), button('Take a picture').click()])
  const bytes = readFileSync(await file.path())
  ok('a picture for the visitor', /^light-between-hands-.*\.png$/.test(file.suggestedFilename()) && bytes.length > 60000 && bytes.subarray(1, 4).toString() === 'PNG', `${(bytes.length / 1024).toFixed(0)} KB`)

  for (const look of ['Ember', 'Silk', 'Storm']) { await page.locator('.laser').getByRole('radio', { name: look }).click(); await page.waitForTimeout(250) }
  await button('Full screen').click(); await page.waitForTimeout(500)
  ok('full screen is the stage itself', await page.evaluate(() => document.fullscreenElement?.classList.contains('laser')))
  await button('Leave full screen').click(); await page.waitForTimeout(300)
  ok('and it ends', await page.evaluate(() => !document.fullscreenElement))
  await button('To the painting').click()
  ok('back to the painting', (await engine('it.mode()')) === 'painting')

  await page.reload(); await page.waitForSelector('.laser-light')
  ok('after a reload: still muted, still the same light', (await button('Mute').getAttribute('aria-pressed')) === 'true' && await page.locator('.laser').getByRole('radio', { name: 'Storm' }).getAttribute('aria-checked') === 'true')
  await context.close()
}

// ── on a phone ──
for (const size of [[390, 844], [360, 640], [844, 390]]) {
  const { page, context, button, engine } = await open({ size, touch: true })
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  const small = () => page.evaluate(() => [...document.querySelectorAll('.laser button, .laser [role=radio]')].map((b) => [b.getAttribute('aria-label') || b.innerText, b.getBoundingClientRect()]).filter(([, r]) => r.width && (r.width < 43.5 || r.height < 43.5)).map(([n, r]) => `${n} ${r.width.toFixed(0)}x${r.height.toFixed(0)}`))
  const before = await small()
  await button('Play by touch').click()
  await page.locator('.laser-box').scrollIntoViewIfNeeded(); await page.waitForTimeout(400)
  const r = await page.locator('.laser-box').boundingBox(), cdp = await context.newCDPSession(page)
  const two = (dx) => [{ x: r.x + r.width * (0.3 + dx), y: r.y + r.height * 0.5, id: 1 }, { x: r.x + r.width * (0.7 - dx), y: r.y + r.height * 0.5, id: 2 }]
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: two(0) })
  for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: two(i * 0.012) }); await page.waitForTimeout(40) }
  await page.waitForTimeout(400)
  const beams = await engine('it.scene.beams.filter((b) => b.power > 0.3).length')
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  ok(`${size.join('x')}: two fingers lead two hands`, beams >= 5, `${beams} beams`)
  ok(`${size.join('x')}: nothing too small to press, nothing wider than the screen`, !before.length && !(await small()).length && wide <= 0, [...before, ...await small()].join(', ') || undefined)
  await context.close()
}

// ── without motion ──
{
  const { page, context, engine } = await open({ still: true })
  await page.waitForTimeout(2500)
  const a = await engine('it.stats().pictures'); await page.waitForTimeout(1200)
  ok('reduced motion: the painting stands still', (await engine('it.stats().pictures')) === a)
  await context.close()
}

ok('nothing was sent anywhere', !sent.length, sent.slice(0, 3).join(', '))
ok('no errors on the page', !errors.length, [...new Set(errors)].slice(0, 3).join(' | '))
await browser.close()
console.log(bad ? `${bad} BAD` : 'all right')
process.exit(bad ? 1 : 0)
