// Media capture pipeline (pass 2).
//
//   node scripts/capture-media.mjs                 build → preview → capture all
//   SKIP_BUILD=1 node scripts/capture-media.mjs    reuse existing dist/
//   FILTER=chess node scripts/capture-media.mjs    only targets whose slug matches
//   POSTERS_ONLY=1 node scripts/capture-media.mjs  skip the video loops
//   GAMES=1 node scripts/capture-media.mjs         also the posters of the
//                                                  55 Codex games
//   GAME_LOOPS=1 node scripts/capture-media.mjs    games with loops (slow)
//   TOPICS=1 node scripts/capture-media.mjs        the 30 topics of /algorithms
//   BASE=http://localhost:3190 node scripts/...    a server that already runs
//   FFMPEG=<path> node scripts/...                 when it is not on PATH
//   OUT=<folder> node scripts/...                  somewhere else, to try it out
//   KEEP=1 node scripts/...                        leaves the frames of a game
//   HOW=1 GAMES=1 node scripts/...                 the films in "How to play" of the
//                                                  games with a line `how`, into
//                                                  public/media/how
//
// Games are left out unless asked for. How each is played to a good moment is
// in media-games.mjs: its picture and its clip are made in one go, the stage
// alone. One game: GAMES=1 FILTER==codex-<slug>. A game without a line there is
// only started, and gets a few taps on the arrow keys. Topics too: the
// picture is their drawing alone, in a state chosen in media-shots.mjs. One new
// topic: TOPICS=1 FILTER=algorithms-<slug>. Pages that open empty get something
// to show from media-shots.mjs as well.
//
// What it produces (public/media/):
//   {slug}.dark.webp   1600×1000 poster, dark theme (full settle + game kick)
//   {slug}.light.webp  1600×1000 poster, light theme (games: a quick pass,
//                      without the kick; no loop)
//   {slug}.{theme}-400.webp   the same picture 400×250, for the small previews
//                      (topics only: the others are cropped closer there)
//   A game that is played gives one picture for both themes and always a clip:
//   the inside of a game is dark in both.
//   {slug}.webm        ~5s muted loop, dark only (≤ 600 KB target; re-encoded
//                      at higher CRF if the first pass overshoots)
//   manifest.json      { slug: { title, poster: {dark, light}, thumb, video } }
//
// Targets
//   - every route in src/data/routes.js, saved under its `media` slug when it
//     has one (so a moved page keeps its files), otherwise a slug of its path
//   - every science/explore sub-module (posters only)
//   - every Codex game in src/components/arcade/gameRegistry.js at
//     /codex/<slug> → codex-<slug>, with GAMES=1 or GAME_LOOPS=1. The dark
//     poster is nudged into motion first (Start/Play click, Enter). Never
//     Space: it is the pause key in most games.
//
// Needs ffmpeg on PATH (poster png→webp conversion + loop encoding) and
// the playwright devDependency (chromium).

import { chromium } from 'playwright'
import { spawn, execFileSync } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
import { copyFileSync, statSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, existsSync } from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { TOPICS as TOPIC_LIST } from '../src/components/algorithms/topics.js'
import { cardFrame } from '../src/components/arcade/cardFrames.js'
import { ROUTES } from '../src/data/routes.js'
import { GAME_SHOTS, openGame } from './media-games.mjs'
import { PAGE_SHOTS, TOPIC_SHOTS, frameDrawing, hands, mock } from './media-shots.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const OUT = process.env.OUT || path.join(ROOT, 'public', 'media')
const TMP = path.join(os.tmpdir(), process.env.KEEP ? 'sid-capture' : `sid-capture-${process.pid}`) // one per run: two may film at once
const PORT = Number(process.env.PREVIEW_PORT || 4173)
const BASE = process.env.BASE || `http://localhost:${PORT}`
const FFMPEG = process.env.FFMPEG || 'ffmpeg'
const SKIP_BUILD = process.env.SKIP_BUILD === '1'
const POSTERS_ONLY = process.env.POSTERS_ONLY === '1'
const GAME_LOOPS = process.env.GAME_LOOPS === '1'
const GAMES = GAME_LOOPS || process.env.GAMES === '1'
const TOPICS = process.env.TOPICS === '1'
const FILTER = process.env.FILTER || ''
const LOOP_SECONDS = 5
const MAX_VIDEO_BYTES = 600_000 // loaded on hover, often over a phone connection

// ── Target list. routes.js is plain data and imports as is; the game
//    registry pulls in JSX, so it is parsed as text instead. ───────────
function parseGames() {
  const src = readFileSync(path.join(ROOT, 'src', 'components', 'arcade', 'gameRegistry.js'), 'utf8')
  const out = []
  // titles are mostly single-quoted but a few use double quotes
  // (e.g. "Nine Men's Morris") — accept either.
  const re = /\{\s*slug:\s*'([^']+)',\s*title:\s*(?:'((?:[^'\\]|\\.)+)'|"((?:[^"\\]|\\.)+)")/g
  let m
  while ((m = re.exec(src))) out.push({ slug: m[1], title: (m[2] ?? m[3]).replace(/\\(['"])/g, '$1') })
  return out
}

const slugify = (p) =>
  p.replace(/^\//, '').replace(/[?=&/]+/g, '-').replace(/-+$/, '') || 'home'

// Detail pages that live behind URL params, so they never appear in
// routes.js — ids mirror the lists in src/data/modules.js.
// Posters only: a still is enough for a detail tile, and 20 extra loops
// would double the runtime.
const SUB_MODULES = [
  ...['apod', 'epic', 'imagery', 'media', 'weather', 'earth', 'asteroids', 'fireballs', 'satellites', 'tech', 'mars']
    .map((id) => ({ path: `/science/${id}`, title: `Science · ${id}` })),
  ...['pokedex', 'rickmorty', 'launches', 'mtg', 'memes', 'food', 'dogs', 'countries', 'quotes']
    .map((id) => ({ path: `/explore/${id}`, title: `Explore · ${id}` })),
].map((t) => ({ ...t, postersOnly: true }))

function buildTargets() {
  const seen = new Set()
  const targets = []
  for (const r of [...ROUTES, ...SUB_MODULES]) {
    const slug = r.media || slugify(r.path)
    if (seen.has(slug)) continue
    seen.add(slug)
    targets.push({ slug, url: r.path, title: r.title, kind: 'route' })
  }
  for (const g of GAMES ? parseGames() : []) {
    const slug = `codex-${g.slug}`
    if (seen.has(slug)) continue
    seen.add(slug)
    targets.push({ slug, url: `/codex/${g.slug}`, title: g.title, kind: 'game', postersOnly: !GAME_LOOPS })
  }
  // a game with a page of its own: its card is that of the route, only the film is made here
  for (const [slug, { path: url }] of GAMES && process.env.HOW === '1' ? Object.entries(GAME_SHOTS).filter(([, g]) => g.path) : []) targets.push({ slug: `codex-${slug}`, url, title: slug, kind: 'game', postersOnly: true })
  for (const t of TOPICS ? TOPIC_LIST : []) {
    targets.push({ slug: `algorithms-${t.slug}`, url: `/algorithms/${t.slug}`, title: t.title, kind: 'topic', postersOnly: true, shot: TOPIC_SHOTS[t.slug] ?? {} })
  }
  return FILTER ? targets.filter((t) => FILTER.split(',').some((f) => (f.startsWith('=') ? t.slug === f.slice(1) : t.slug.includes(f)))) : targets
}

// ── ffmpeg helpers ────────────────────────────────────────────────────
function ffmpeg(args) {
  execFileSync(FFMPEG, ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' })
}

function pngToWebp(png, webp) {
  ffmpeg(['-i', png, '-c:v', 'libwebp', '-quality', '82', webp])
}

// At most 8 KB: a search loads many of them (check-workbench.mjs looks).
function pngToThumb(png, webp) {
  for (const quality of [76, 66, 56, 46]) {
    ffmpeg(['-i', png, '-vf', 'scale=400:250:flags=lanczos', '-c:v', 'libwebp', '-preset', 'picture', '-compression_level', '6', '-quality', String(quality), webp])
    if (statSync(webp).size <= 8192) return
  }
}

function encodeLoop(input, output) {
  // VP9 pass at a quality CRF, then step quality and size down until under budget.
  for (const [crf, width] of [[36, 1280], [42, 1280], [48, 1280], [50, 960], [56, 800]]) {
    ffmpeg(['-f', 'concat', '-safe', '0', '-i', input, '-t', String(LOOP_SECONDS), '-an',
      '-vf', `fps=25,scale=${width}:-2:flags=lanczos`,
      '-c:v', 'libvpx-vp9', '-crf', String(crf), '-b:v', '0',
      '-cpu-used', '4', '-row-mt', '1', output])
    if (statSync(output).size <= MAX_VIDEO_BYTES) return
  }
  console.warn(`  ! ${path.basename(output)} still over 600 KB after CRF 56`)
}

// ── preview server ────────────────────────────────────────────────────
const portFree = (port) =>
  new Promise((res) => {
    const s = net.createServer().once('error', () => res(false)).once('listening', () => s.close(() => res(true)))
    s.listen(port, '127.0.0.1')
  })

async function startPreview() {
  if (process.env.BASE) return null
  if (!SKIP_BUILD) {
    console.log('· vite build')
    execFileSync('npm', ['run', 'build'], { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' })
  }
  if (!(await portFree(PORT))) throw new Error(`port ${PORT} busy`)
  const proc = spawn('npm', ['run', 'preview', '--', '--port', String(PORT), '--strictPort'], {
    cwd: ROOT, shell: process.platform === 'win32', stdio: 'pipe',
  })
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(BASE)
      if (res.ok) return proc
    } catch { /* not up yet */ }
    await sleep(500)
  }
  proc.kill()
  throw new Error('preview never came up')
}

// ── capture ───────────────────────────────────────────────────────────
const themeInit = (theme) => `
  try { localStorage.setItem('sid-theme', ${JSON.stringify(theme)}) } catch {}
`

// Pictures read from the live server, they never write to it.
const readOnly = (ctx) => ctx.route((url) => url.hostname !== 'localhost', (r) => (['GET', 'HEAD', 'OPTIONS'].includes(r.request().method()) ? r.fallback() : r.abort()))

async function settle(page, kind) {
  await page.waitForLoadState('domcontentloaded')
  await page.waitForLoadState('networkidle').catch(() => {})
  // let lazy chunks, fonts and entrance animations land
  await sleep(kind === 'game' ? 1500 : 2500)
}

// Nudge a game into motion: visible Start/Play button and Enter, then arrows so
// record frames aren't a frozen board. Space would pause most games.
async function resumeGame(page) {
  const btn = page.getByRole('button', { name: 'Resume game' })
  try { if (await btn.isVisible()) await btn.click({ timeout: 800 }) } catch { /* not paused */ }
}

async function kickGame(page) {
  const btn = page.locator('button', { hasText: /^(start|play|begin|new game)/i }).first()
  try { if (await btn.isVisible({ timeout: 800 })) await btn.click() } catch { /* no button */ }
  await page.keyboard.press('Enter').catch(() => {})
  await resumeGame(page)
}

async function wiggle(page, ms) {
  const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']
  const end = Date.now() + ms
  let i = 0
  while (Date.now() < end) {
    await page.keyboard.press(keys[i++ % keys.length]).catch(() => {})
    await resumeGame(page)
    await sleep(350)
  }
}

// A topic: use it as its line in media-shots.mjs says, then frame the drawing.
async function stageTopic(page, shot) {
  await page.locator('section[aria-label="Interactive visualiser"]').first().waitFor()
  await page.evaluate(() => document.fonts.ready)
  await sleep(1200)
  // Drawings start by themselves: back to the first step, so both themes match.
  const s = hands(page)
  await s.press('Reset').catch(() => {}) // the race has no such button
  await shot.prep?.(s)
  await sleep(600)
  const { w, h, k } = await page.evaluate(frameDrawing, { ...shot, prep: undefined })
  await sleep(500)
  return `${w}×${h} drawn at ${k}`
}

async function capturePosters(browser, target) {
  const posters = {}
  const thumbs = {}
  for (const theme of ['dark', 'light']) {
    const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' })
    await ctx.addInitScript(themeInit(theme))
    await readOnly(ctx)
    const page = await ctx.newPage()
    const shot = PAGE_SHOTS[target.slug]
    try {
      if (shot?.answers) await mock(page, shot.answers)
      await page.goto(BASE + target.url, { timeout: 30000 })
      if (target.kind === 'topic') {
        const size = await stageTopic(page, target.shot)
        if (theme === 'dark') console.log(`  ${size}`)
      } else if (theme === 'dark' || target.kind === 'route') {
        // full pass: wait out lazy chunks + entrance animations, nudge games
        await settle(page, target.kind)
        if (target.kind === 'game') await kickGame(page)
      } else {
        // light pass: layout is already warm from the dark pass — quick
        // screenshot after load, no game kick, no long settle
        await page.waitForLoadState('domcontentloaded')
        await page.waitForLoadState('networkidle').catch(() => {})
        await sleep(800)
      }
      if (shot?.prep) await shot.prep(hands(page))
      const png = path.join(TMP, `${target.slug}.${theme}.png`)
      await page.screenshot({ path: png, type: 'png' })
      const webp = path.join(OUT, `${target.slug}.${theme}.webp`)
      pngToWebp(png, webp)
      posters[theme] = `/media/${target.slug}.${theme}.webp`
      if (target.kind === 'topic') {
        thumbs[theme] = `/media/${target.slug}.${theme}-400.webp`
        pngToThumb(png, path.join(OUT, `${target.slug}.${theme}-400.webp`))
      }
    } finally {
      await ctx.close()
    }
  }
  return { poster: posters, ...(thumbs.dark ? { thumb: thumbs } : {}) }
}

// Films the page while `act` runs. The frames come from the browser itself, so
// Playwright's own ffmpeg is not needed, and the clip starts on a finished page.
async function film(page, dir, act) {
  mkdirSync(dir, { recursive: true })
  const cdp = await page.context().newCDPSession(page)
  const frames = []
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    const file = path.join(dir, `${frames.length}.jpg`)
    writeFileSync(file, Buffer.from(data, 'base64'))
    frames.push({ file, at: metadata.timestamp })
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
  })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1280, maxHeight: 800 })
  const start = Date.now() / 1000
  await act()
  await cdp.send('Page.stopScreencast')
  if (!frames.length) return null
  // A page that stands still sends no frames: the last one stays to the end.
  const end = Math.max(start + LOOP_SECONDS, frames.at(-1).at + 0.04)
  const line = ({ file }) => `file '${file.replaceAll('\\', '/')}'`
  const list = frames.map((f, i) => `${line(f)}\nduration ${Math.max(0.001, (frames[i + 1]?.at ?? end) - f.at).toFixed(4)}`)
  const listFile = path.join(dir, 'frames.txt')
  writeFileSync(listFile, [...list, line(frames.at(-1))].join('\n'))
  return listFile
}

async function captureLoop(browser, target) {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'no-preference',
  })
  await ctx.addInitScript(themeInit('dark'))
  await readOnly(ctx)
  const page = await ctx.newPage()
  const shot = PAGE_SHOTS[target.slug]
  const dir = path.join(TMP, target.slug)
  let filmed = null
  try {
    if (shot?.answers) await mock(page, shot.answers)
    await page.goto(BASE + target.url, { timeout: 30000 })
    await settle(page, target.kind)
    if (shot?.prep) await shot.prep(hands(page))
    if (target.kind === 'game') {
      await kickGame(page)
      filmed = await film(page, dir, () => wiggle(page, LOOP_SECONDS * 1000))
    } else {
      // gentle scroll so static pages show their reveal animations
      filmed = await film(page, dir, async () => {
        await sleep(1200)
        await page.mouse.move(640, 400)
        await page.mouse.wheel(0, shot?.scroll ?? 300)
        await sleep(LOOP_SECONDS * 1000 - 1200)
      })
    }
  } finally {
    await ctx.close()
  }
  if (!filmed) return null
  const out = path.join(OUT, `${target.slug}.webm`)
  encodeLoop(filmed, out)
  rmSync(dir, { recursive: true, force: true })
  return `/media/${target.slug}.webm`
}

// A game with a line in media-games.mjs, filmed frame by frame on the page's own
// clock, so the clip is smooth however slow this machine is. It goes round: its
// last frames fade into the ones before its first.
const FPS = 30, FADE = 12, FRAMES = LOOP_SECONDS * FPS, MAX_CLIP_BYTES = 450_000

async function captureGame(browser, target) {
  const dir = path.join(TMP, target.slug), slug = target.slug.slice(6), { still = 0 } = GAME_SHOTS[slug]
  mkdirSync(dir, { recursive: true })
  const { page, second } = await openGame(browser, BASE, slug)
  try {
    for (let i = 0; i < FRAMES + FADE; i++) {
      await page.screenshot({ path: path.join(dir, `${String(i).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 95 })
      if (i === still + FADE) await page.screenshot({ path: path.join(dir, 'still.png') })
      await page.evaluate(() => window.camera.tick(2))
    }
  } finally {
    await page.context().close()
  }
  console.log(`  filmed from second ${second} on`)
  const poster = {}
  for (const theme of ['dark', 'light']) poster[theme] = `/media/${target.slug}.${theme}.webp`
  const picture = path.join(OUT, `${target.slug}.dark.webp`)
  // A card shows it at half its size or smaller: there the last of these still looks like the first.
  for (const [quality, sharp] of [[82, 1600], [60, 1600], [45, 1200], [35, 1000], [20, 1000]]) {
    ffmpeg(['-i', path.join(dir, 'still.png'), '-vf', `scale=${sharp}:-2:flags=lanczos,scale=1600:1000`, '-c:v', 'libwebp', '-preset', 'picture', '-compression_level', '6', '-quality', String(quality), picture])
    if (statSync(picture).size <= 36_000) break
  }
  copyFileSync(picture, path.join(OUT, `${target.slug}.light.webp`))
  // Twice as fine as the card is wide; a card that comes closer needs more.
  const fine = Math.min(1280, 80_000 / (cardFrame(slug)?.clip[2] ?? 100)), out = path.join(OUT, `${target.slug}.webm`)
  const cut = (name, from, to) => `[${name}]trim=start_frame=${from}:end_frame=${to},setpts=PTS-STARTPTS`
  const round = (width) => `[0:v]fps=${FPS},scale=${width}:-2:flags=lanczos:out_range=tv,split[x][y];${cut('x', FADE, FRAMES + FADE)}[body];${cut('y', 0, FADE)}[head];`
    + `[body][head]xfade=transition=fade:duration=${FADE / FPS}:offset=${LOOP_SECONDS - FADE / FPS}`
    + (still ? `,split[p][q];${cut('p', still, FRAMES)}[now];${cut('q', 0, still)}[then];[now][then]concat=n=2` : '')
    + ',format=yuv420p' // last: the fade would make 4:4:4 of it, which phones can't play
  for (const [crf, share] of [[36, 1], [41, 1], [46, 1], [51, 1], [54, 1], [57, 1], [56, 0.8], [60, 0.65]]) {
    const width = 2 * Math.round(fine * share / 2)
    ffmpeg(['-framerate', String(FPS), '-i', path.join(dir, '%03d.jpg'), '-filter_complex', round(width), '-color_range', 'tv', '-an', '-c:v', 'libvpx-vp9', '-crf', String(crf), '-b:v', '0', '-cpu-used', '3', '-row-mt', '1', '-threads', '8', out])
    if (statSync(out).size <= MAX_CLIP_BYTES) { console.log(`  ${width} px wide, quality ${crf}, ${Math.round(statSync(out).size / 1000)} KB, picture ${Math.round(statSync(picture).size / 1000)} KB`); break }
  }
  if (process.env.KEEP) console.log(`  frames in ${dir}`)
  else rmSync(dir, { recursive: true, force: true })
  return { poster, video: `/media/${target.slug}.webm` }
}

// "How to play": the first seconds of a round, and beside it when which key was
// down and where the hand was. Kept small: there is one for every game.
const HOW_FPS = 20, MAX_HOW_BYTES = 380_000

async function captureHow(browser, target) {
  const slug = target.slug.slice(6), dir = path.join(TMP, `how-${slug}`), out = path.join(OUT, 'how'), { how } = GAME_SHOTS[slug]
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  mkdirSync(out, { recursive: true })
  const { page } = await openGame(browser, BASE, slug, how), many = Math.round(how.seconds * HOW_FPS)
  let from, log
  try {
    from = await page.evaluate(() => window.camera.now)
    for (let i = 0; i < many; i++) {
      await page.screenshot({ path: path.join(dir, `${String(i).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 92 })
      await page.evaluate((n) => window.camera.tick(n), 60 / HOW_FPS)
    }
    log = await page.evaluate(() => window.camera.log)
  } finally {
    await page.context().close()
  }
  // A tap is over within one frame; so that one sees it, a key stays lit a moment longer.
  const at = (ms) => Math.max(0, Math.round((ms - from) / 10) / 100), keys = {}, down = [], hand = [], SEEN = 0.16
  const press = (list, t) => list.push([t, how.seconds]), let_go = (list, t) => { const last = list.at(-1); if (last && last[1] === how.seconds) last[1] = Math.max(t, +(last[0] + SEEN).toFixed(2)) }
  for (const [ms, what, ...more] of log) {
    const t = at(ms)
    if (what !== 'mouse') { if (more[0]) press((keys[what] ??= []), t); else if (keys[what]) let_go(keys[what], t); continue }
    const [does, x, y] = more
    if (does === 'down') press(down, t); else if (does === 'up') let_go(down, t)
    if (hand.length && t - hand.at(-1)[0] < 0.08 && does === 'move') continue
    hand.push([t, +x.toFixed(3), +y.toFixed(3)])
  }
  // What was pressed and let go before the film began (the way to its first picture) is not in it.
  const shown = (list) => list.filter(([a, b]) => b > (a ? 0.02 : SEEN) && a < how.seconds)
  const lines = how.lines.map(([t, words], i) => [t, words, ...(how.touch && how.touch[i] !== words ? [how.touch[i]] : [])])
  writeFileSync(path.join(out, `${slug}.json`), JSON.stringify({ seconds: how.seconds, lines, keys: Object.fromEntries(Object.entries(keys).map(([k, list]) => [k, shown(list)]).filter(([, list]) => list.length)), hand, down: shown(down) }))
  ffmpeg(['-i', path.join(dir, '000.jpg'), '-vf', 'scale=800:-2:flags=lanczos', '-c:v', 'libwebp', '-quality', '60', path.join(out, `${slug}.webp`)])
  const clip = path.join(out, `${slug}.webm`)
  for (const [crf, width] of [[38, 800], [43, 800], [48, 800], [52, 720], [56, 640], [60, 560]]) {
    ffmpeg(['-framerate', String(HOW_FPS), '-i', path.join(dir, '%03d.jpg'), '-vf', `scale=${width}:-2:flags=lanczos:out_range=tv,format=yuv420p`, '-color_range', 'tv', '-an', '-c:v', 'libvpx-vp9', '-crf', String(crf), '-b:v', '0', '-g', '60', '-cpu-used', '3', '-row-mt', '1', '-threads', '8', clip])
    if (statSync(clip).size <= MAX_HOW_BYTES) { console.log(`  ${how.seconds} s, ${width} px wide, quality ${crf}, ${Math.round(statSync(clip).size / 1000)} KB, keys: ${Object.keys(keys).join(' ') || 'none'}, hand: ${hand.length} places`); break }
  }
  if (process.env.KEEP) console.log(`  frames in ${dir}`)
  else rmSync(dir, { recursive: true, force: true })
  const films = readdirSync(out).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort()
  if (!process.env.OUT) writeFileSync(path.join(ROOT, 'src/components/arcade/how/films.js'), `// The games that have a film, written by scripts/capture-media.mjs with HOW=1.\nexport const FILMS = new Set([\n${films.map((f) => `  '${f}',\n`).join('')}])\n`)
}

// ── main ──────────────────────────────────────────────────────────────
async function main() {
  mkdirSync(OUT, { recursive: true })
  mkdirSync(TMP, { recursive: true })

  const targets = buildTargets()
  console.log(`· ${targets.length} targets`)

  const preview = await startPreview()
  // the live API answers a local preview only without the browser's origin check
  const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-web-security', '--disable-site-isolation-trials'] })
  const manifestPath = path.join(OUT, 'manifest.json')
  const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {}

  try {
    for (const target of targets) {
      console.log(`→ ${target.slug}`)
      try {
        if (process.env.HOW === '1') {
          if (GAME_SHOTS[target.slug.slice(6)]?.how) await captureHow(browser, target)
          else console.log('  no film written for it yet')
          continue
        }
        if (target.kind === 'game' && GAME_SHOTS[target.slug.slice(6)]?.ready) {
          manifest[target.slug] = { title: target.title, ...await captureGame(browser, target) }
          writeFileSync(manifestPath, JSON.stringify(manifest, null, 2))
          continue
        }
        const pictures = await capturePosters(browser, target)
        const video = POSTERS_ONLY || target.postersOnly
          ? manifest[target.slug]?.video ?? null
          : await captureLoop(browser, target)
        manifest[target.slug] = { title: target.title, ...pictures, ...(video ? { video } : {}) }
        writeFileSync(manifestPath, JSON.stringify(manifest, null, 2))
      } catch (err) {
        console.warn(`  ! ${target.slug} failed: ${err.message}`)
      }
    }
  } finally {
    await browser.close()
    preview?.kill()
    if (!process.env.KEEP) rmSync(TMP, { recursive: true, force: true })
  }
  console.log(`✓ wrote ${manifestPath}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
