// Card pictures for /lab, /science and /explore.
//
//   npx vite --port 3190                          a dev or preview server first
//   BASE=http://localhost:3190 node scripts/capture-cards.mjs            all
//   BASE=... node scripts/capture-cards.mjs lab/warp lab/cube            some
//   STILLS=1 ...                                  skip the hover clips
//   MASTERS=<dir> ...                             also keep full-size PNGs there
//   SEED=7 ...                                    another random start
//   OUT=<dir> ...                                 write there instead of public/cards
//
// A shot in card-shots.mjs is a photo to crop, a drawing, or a page. A page shot
// opens the real page, pins one element over the whole 16:9 viewport and drives
// it to its best moment. Time is faked, so a clip is smooth however slow the
// machine is.
//
// Writes public/cards/<page>/<id>-400.webp, <id>-800.webp and, when the shot has
// a clip, <id>.webm. Needs ffmpeg (FFMPEG=<path> or on PATH) and Chrome.

import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { SHOTS } from './card-shots.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = process.env.OUT || path.join(ROOT, 'public', 'cards')
const BASE = process.env.BASE || 'http://localhost:3190'
const FFMPEG = process.env.FFMPEG || 'ffmpeg'
const FPS = 20
const DT = 1000 / FPS

const ffmpeg = (args) => execFileSync(FFMPEG, ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' })
const kb = (f) => Math.round(statSync(f).size / 102.4) / 10

// 2D canvases that ignore devicePixelRatio come out soft. This draws them at
// k times the size while the demo still sees its own width and height.
const sharpCanvas = (k) => {
  const C = HTMLCanvasElement.prototype
  const X = CanvasRenderingContext2D.prototype
  const size = { width: Object.getOwnPropertyDescriptor(C, 'width'), height: Object.getOwnPropertyDescriptor(C, 'height') }
  const seen = new WeakMap()
  const getContext = C.getContext
  for (const side of ['width', 'height']) {
    Object.defineProperty(C, side, {
      get() { return size[side].get.call(this) / (seen.has(this) ? k : 1) },
      set(v) {
        const ctx = seen.get(this)
        size[side].set.call(this, v * (ctx ? k : 1))
        if (ctx) ctx.setTransform(k, 0, 0, k, 0, 0)
      },
    })
  }
  C.getContext = function (type, ...rest) {
    const ctx = getContext.call(this, type, ...rest)
    if (type === '2d' && ctx && !seen.has(this)) {
      const [w, h] = [this.width, this.height]
      seen.set(this, ctx)
      this.width = w
      this.height = h
    }
    return ctx
  }
  const blur = Object.getOwnPropertyDescriptor(X, 'shadowBlur')
  Object.defineProperty(X, 'shadowBlur', { get() { return blur.get.call(this) / k }, set(v) { blur.set.call(this, v * k) } })
  const { getImageData, putImageData } = X
  X.getImageData = function (x, y, w, h) { return getImageData.call(this, x * k, y * k, Math.max(1, w * k), Math.max(1, h * k)) }
  X.putImageData = function (d, x, y) { return putImageData.call(this, d, x * k, y * k) }
}

// The same "random" numbers on every run, so a good picture can be made again.
const seedRandom = (seed) => {
  let a = seed
  Math.random = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// CSS animations and transitions follow the fake clock too.
const stepAnimations = (dt) => {
  for (const a of document.getAnimations()) {
    if (a.timeline !== document.timeline) continue // scroll-driven
    if (a.playState !== 'running' && a.playState !== 'paused') continue
    if (a.playState === 'running') a.pause()
    const end = a.effect?.getComputedTiming().endTime ?? Infinity
    const t = (a.currentTime ?? 0) + dt
    if (t >= end) { try { a.finish() } catch { a.currentTime = t } } else a.currentTime = t
  }
}

// Headless Chrome paints no pointer; demos about the pointer need one.
const drawCursor = () => {
  const e = document.createElement('div')
  e.setAttribute('data-shot-cursor', '')
  e.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483600;pointer-events:none;transform:translate(-99px,-99px);filter:drop-shadow(0 2px 3px rgb(0 0 0/.6))'
  e.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M4 2l15 11-7 1-4 7z" fill="#fff" stroke="#111" stroke-width="1.2" stroke-linejoin="round"/></svg>'
  document.body.append(e)
  addEventListener('mousemove', (m) => { e.style.transform = `translate(${m.clientX - 4}px,${m.clientY - 2}px)` }, true)
}

const targets = (id, tmp) => {
  const name = path.join(OUT, id)
  mkdirSync(path.dirname(name), { recursive: true })
  return { name, master: path.join(process.env.MASTERS || tmp, id.replace('/', '-') + '.png') }
}

const writeStills = (id, shot, master, name) => {
  for (const width of [400, 800]) {
    ffmpeg(['-i', master, '-vf', `scale=${width}:${width * 9 / 16}:flags=lanczos`, '-c:v', 'libwebp', '-preset', 'picture', '-compression_level', '6', '-quality', String(shot.quality || 74), `${name}-${width}.webp`])
  }
  return `${id}  ${kb(`${name}-400.webp`)} + ${kb(`${name}-800.webp`)} KB`
}

// A photo is downloaded and cropped; crop = [x, y, width] in shares of the original.
async function photo(id, shot, tmp) {
  const { name, master } = targets(id, tmp)
  const file = path.join(tmp, id.replace('/', '-') + '.src')
  const res = await fetch(shot.photo, { headers: { 'User-Agent': 'Mozilla/5.0 (card pictures)' } })
  if (!res.ok) throw new Error(`photo ${res.status}`)
  writeFileSync(file, Buffer.from(await res.arrayBuffer()))
  const [x, y, w] = shot.crop
  ffmpeg(['-i', file, '-vf', `crop=iw*${w}:iw*${w}*9/16:iw*${x}:ih*${y},scale=1600:900:flags=lanczos`, '-frames:v', '1', master])
  console.log(writeStills(id, shot, master, name))
}

async function capture(browser, id, shot, tmp) {
  const [w, h] = shot.view
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: shot.dpr || 1600 / w,
    permissions: ['camera', 'microphone'],
  })
  await ctx.addInitScript(() => { try { localStorage.setItem('sid-theme', 'dark') } catch { /* private mode */ } })
  await ctx.addInitScript(seedRandom, Number(process.env.SEED) || shot.seed || 1)
  if (shot.sharp) await ctx.addInitScript(sharpCanvas, shot.sharp)
  const page = await ctx.newPage()
  if (!shot.realTime) await page.clock.install()

  const at = { x: w / 2, y: h / 2 }
  const s = {
    page,
    click: (text, n = 0) => page.evaluate(([t, i]) => {
      const all = [...document.querySelectorAll('[data-shot-root] button, [data-shot-root] [role=tab]')].filter((b) => (b.getAttribute('aria-label') || b.textContent).trim().replace(/\s+/g, ' ').startsWith(t))
      if (!all[i]) throw new Error(`no button "${t}"`)
      all[i].click()
    }, [text, n]),
    // Sets a React-controlled field by its place among the matches
    fill: (sel, value, n = 0) => page.evaluate(([q, v, i]) => {
      const e = document.querySelectorAll(`[data-shot-root] ${q}`)[i]
      const proto = { TEXTAREA: HTMLTextAreaElement, SELECT: HTMLSelectElement }[e.tagName] || HTMLInputElement
      Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(e, v)
      e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }))
    }, [sel, String(value), n]),
    // Moves one of the site's sliders, by its label, with the keys it listens to
    slide: (name, value) => page.evaluate(([label, v]) => {
      const e = document.querySelector(`[data-shot-root] [role=slider][aria-label="${label}"]`)
      if (!e) throw new Error(`no slider "${label}"`)
      const now = () => Number(e.getAttribute('aria-valuenow'))
      const key = (keyCode) => e.dispatchEvent(new KeyboardEvent('keydown', { keyCode, which: keyCode, bubbles: true }))
      const up = now() < v
      for (let i = 0; i < 2000 && (up ? now() < v : now() > v); i++) key(up ? 39 : 37)
    }, [name, value]),
    move: async (x, y) => { at.x = x; at.y = y; await page.mouse.move(x * w, y * h) },
    press: async (x, y) => { await page.mouse.click(x * w, y * h) },
    // Jumps CSS animations ahead without playing them
    seek: (ms) => page.evaluate(stepAnimations, ms),
    faster: async (ms) => page.clock.runFor(ms),
    // Zooms an SVG drawing onto its nodes
    fitSvg: (pad = 40) => page.evaluate((p) => {
      const svg = document.querySelector('[data-shot]')
      let [x1, y1, x2, y2] = [1e9, 1e9, -1e9, -1e9]
      const toDrawing = svg.getScreenCTM().inverse() // nodes are placed by transforms
      for (const c of svg.querySelectorAll('circle')) {
        const b = c.getBoundingClientRect()
        const [a, z] = [new DOMPoint(b.left, b.top), new DOMPoint(b.right, b.bottom)].map((q) => q.matrixTransform(toDrawing))
        x1 = Math.min(x1, a.x); y1 = Math.min(y1, a.y); x2 = Math.max(x2, z.x); y2 = Math.max(y2, z.y)
      }
      svg.setAttribute('viewBox', `${x1 - p} ${y1 - p} ${x2 - x1 + 2 * p} ${y2 - y1 + 2 * p}`)
    }, pad),
    wait: async (ms) => {
      if (shot.realTime) return page.waitForTimeout(ms)
      for (let t = 0; t < ms; t += DT) await tick()
    },
  }
  const tick = async () => {
    if (shot.realTime) return page.waitForTimeout(DT)
    await page.clock.runFor(DT)
    await page.evaluate(stepAnimations, DT)
  }

  try {
    await shot.init?.(page)
    if (shot.html) await page.setContent(shot.html)
    else await page.goto(BASE + shot.url, { waitUntil: 'domcontentloaded', timeout: 60000 })
    const root = shot.root || 'body'
    await page.locator(`${root} ${shot.before ? '> *' : shot.stage}`).first().waitFor({ state: 'attached', timeout: 60000 })
    await page.waitForTimeout(shot.settle ?? 1500)
    await page.evaluate(() => document.fonts.ready)
    await page.evaluate((r) => document.querySelector(r).setAttribute('data-shot-root', ''), root)
    await shot.before?.(s)
    shot = { ...shot, stage: `${root} ${shot.stage}` }
    await page.locator(shot.stage).first().waitFor({ state: 'attached', timeout: 10000 })
    await page.evaluate((stage) => document.querySelector(stage).setAttribute('data-shot', ''), shot.stage)
    await page.addStyleTag({ content: `
      html, body { overflow: hidden !important; cursor: none !important }
      [data-shot] { position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important; max-width: none !important; max-height: none !important; min-width: 0 !important; min-height: 0 !important; margin: 0 !important; border: 0 !important; border-radius: 0 !important; z-index: 2147483000 !important; ${shot.bare ? '' : 'background-color: #0a0a0e;'} }
      body *:not([data-shot], [data-shot] *, :has([data-shot]), [data-shot-cursor], [data-shot-cursor] *) { visibility: hidden !important }
      ${shot.css || ''}` })
    if (shot.cursor) await page.evaluate(drawCursor)
    await page.evaluate(() => window.dispatchEvent(new Event('resize')))
    await page.waitForTimeout(200)
    if (!shot.realTime) await page.clock.pauseAt(await page.evaluate(() => Date.now() + 50))
    await shot.prep?.(s)

    // The still is the first frame of a looping clip, or the shot's best frame.
    const { name, master } = targets(id, tmp)
    const frames = shot.clip && !process.env.STILLS ? Math.round(shot.clip.secs * FPS) : 0
    const fade = shot.clip?.fade ? Math.round(shot.clip.fade * FPS) : 0
    const busiest = shot.clip?.still === 'busiest'
    const stillAt = busiest ? -1 : shot.clip?.still !== undefined ? Math.round(shot.clip.still * FPS) : fade
    const dir = path.join(tmp, id.replace('/', '-'))
    if (frames) mkdirSync(dir, { recursive: true })
    else if (shot.clip) for (let i = 0; i <= stillAt; i++) { await shot.clip.step?.(s, i); await tick() }
    if (!frames) await page.screenshot({ path: master })
    let best = 0
    for (let i = 0; i < frames; i++) {
      await shot.clip.step?.(s, i)
      await tick()
      if (i === stillAt) await page.screenshot({ path: master })
      const jpg = await page.screenshot({ type: 'jpeg', quality: 94, scale: busiest ? 'device' : 'css' })
      writeFileSync(path.join(dir, `${String(i).padStart(4, '0')}.jpg`), jpg)
      if (busiest && jpg.length > best) { best = jpg.length; ffmpeg(['-f', 'mjpeg', '-i', path.join(dir, `${String(i).padStart(4, '0')}.jpg`), master]) }
    }

    let line = writeStills(id, shot, master, name)
    if (frames) {
      const scale = 'scale=480:270:flags=lanczos,format=yuv420p'
      // Crossfade the tail into the head so the loop has no jump.
      const graph = fade
        ? `[0]split[a][b];[a]trim=start_frame=${fade},setpts=PTS-STARTPTS[body];[b]trim=end_frame=${fade},setpts=PTS-STARTPTS[head];[body][head]xfade=duration=${fade / FPS}:offset=${(frames - 2 * fade) / FPS},${scale}`
        : `[0]${scale}`
      ffmpeg(['-framerate', String(FPS), '-i', path.join(dir, '%04d.jpg'), '-filter_complex', graph, '-an',
        '-c:v', 'libvpx-vp9', '-crf', String(shot.clip.crf || 42), '-b:v', '0', '-g', '200', '-row-mt', '1', '-cpu-used', '2', `${name}.webm`])
      line += `, clip ${kb(`${name}.webm`)} KB`
    }
    console.log(line)
  } finally {
    await ctx.close()
  }
}

const want = process.argv.slice(2)
const ids = Object.keys(SHOTS).filter((id) => !want.length || want.some((x) => id === x || id.startsWith(x + '/')))
const tmp = mkdtempSync(path.join(os.tmpdir(), 'cards-'))
if (process.env.MASTERS) mkdirSync(process.env.MASTERS, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] })
let failed = 0
for (const id of ids) {
  try { await (SHOTS[id].photo ? photo(id, SHOTS[id], tmp) : capture(browser, id, SHOTS[id], tmp)) } catch (e) { failed++; console.log(`${id}  FAILED ${e.message.split('\n')[0]}`) }
}
await browser.close()
rmSync(tmp, { recursive: true, force: true })
process.exit(failed ? 1 : 0)
