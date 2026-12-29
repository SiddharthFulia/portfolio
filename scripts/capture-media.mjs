// Media capture pipeline (pass 2).
//
//   node scripts/capture-media.mjs                 build → preview → capture all
//   SKIP_BUILD=1 node scripts/capture-media.mjs    reuse existing dist/
//   FILTER=chess node scripts/capture-media.mjs    only targets whose slug matches
//   POSTERS_ONLY=1 node scripts/capture-media.mjs  skip the video loops
//   GAMES=1 node scripts/capture-media.mjs         also the posters of the
//                                                  55 Codex games
//   GAME_LOOPS=1 node scripts/capture-media.mjs    games with loops (slow)
//
// Games are left out unless asked for: their pictures in public/media were
// taken in the middle of real play, and this script only starts a game and taps
// the arrow keys. Add FILTER=codex-<slug> to do one new game.
//
// What it produces (public/media/):
//   {slug}.dark.webp   1600×1000 poster, dark theme (full settle + game kick)
//   {slug}.light.webp  1600×1000 poster, light theme (quick pass: load,
//                      short settle, screenshot — no game kick, no loop)
//   {slug}.webm        ~5s muted loop, dark only (≤1.5MB target; re-encoded
//                      at higher CRF if the first pass overshoots)
//   manifest.json      { slug: { title, poster: {dark, light}, video } }
//
// Targets
//   - every route in src/data/routes.js, saved under its `media` slug when it
//     has one (so a moved page keeps its files), otherwise a slug of its path
//   - every science/explore sub-module (posters only)
//   - every Codex game in src/components/arcade/gameRegistry.js at
//     /codex/<slug> → codex-<slug>, with GAMES=1 or GAME_LOOPS=1. The dark
//     poster is nudged into motion first (Start/Play click, Enter). Never
//     Space: it is the pause key in most games.
//   - passionfruit: a still of https://getpassionfruit.com, one theme. If the
//     site is unreachable the script writes a branded SVG cover instead and
//     points the manifest at it.
//
// Needs ffmpeg on PATH (poster png→webp conversion + loop encoding) and
// the playwright devDependency (chromium).

import { chromium } from 'playwright'
import { spawn, execFileSync } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
import { statSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync, copyFileSync } from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROUTES } from '../src/data/routes.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const OUT = path.join(ROOT, 'public', 'media')
const TMP = path.join(os.tmpdir(), 'sid-capture')
const PORT = Number(process.env.PREVIEW_PORT || 4173)
const BASE = `http://localhost:${PORT}`
const SKIP_BUILD = process.env.SKIP_BUILD === '1'
const POSTERS_ONLY = process.env.POSTERS_ONLY === '1'
const GAME_LOOPS = process.env.GAME_LOOPS === '1'
const GAMES = GAME_LOOPS || process.env.GAMES === '1'
const FILTER = process.env.FILTER || ''
const LOOP_SECONDS = 5
const MAX_VIDEO_BYTES = 1.5 * 1024 * 1024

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
// routes.js — ids mirror the MODULES tables in Science.jsx / Explore.jsx.
// Posters only: a still is enough for a detail tile, and 20 extra loops
// would double the runtime.
const SUB_MODULES = [
  ...['apod', 'epic', 'imagery', 'media', 'weather', 'earth', 'asteroids', 'fireballs', 'satellites', 'tech', 'mars']
    .map((id) => ({ path: `/science/${id}`, title: `Science · ${id}` })),
  ...['pokedex', 'rickmorty', 'launches', 'mtg', 'memes', 'food', 'dogs', 'countries', 'quotes']
    .map((id) => ({ path: `/explore/${id}`, title: `Explore · ${id}` })),
].map((t) => ({ ...t, postersOnly: true }))

// Off-site surfaces that still get a poster tile (no loop — we don't
// record third-party sites, just grab a still).
const EXTERNAL = [
  { slug: 'passionfruit', url: 'https://getpassionfruit.com', title: 'Passionfruit', postersOnly: true },
]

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
  for (const e of EXTERNAL) {
    if (seen.has(e.slug)) continue
    seen.add(e.slug)
    targets.push({ ...e, kind: 'route', external: true })
  }
  return FILTER ? targets.filter((t) => t.slug.includes(FILTER)) : targets
}

// ── ffmpeg helpers ────────────────────────────────────────────────────
function ffmpeg(args) {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' })
}

function pngToWebp(png, webp) {
  ffmpeg(['-i', png, '-c:v', 'libwebp', '-quality', '82', webp])
}

function encodeLoop(input, output) {
  // VP9 pass at a quality CRF, then step quality down until under budget.
  for (const crf of [36, 42, 48]) {
    ffmpeg(['-i', input, '-t', String(LOOP_SECONDS), '-an',
      '-vf', 'scale=1280:-2:flags=lanczos',
      '-c:v', 'libvpx-vp9', '-crf', String(crf), '-b:v', '0',
      '-cpu-used', '4', '-row-mt', '1', output])
    if (statSync(output).size <= MAX_VIDEO_BYTES) return
  }
  console.warn(`  ! ${path.basename(output)} still over 1.5MB after CRF 48`)
}

// ── preview server ────────────────────────────────────────────────────
const portFree = (port) =>
  new Promise((res) => {
    const s = net.createServer().once('error', () => res(false)).once('listening', () => s.close(() => res(true)))
    s.listen(port, '127.0.0.1')
  })

async function startPreview() {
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

async function capturePosters(browser, target) {
  const posters = {}
  // External sites don't know our theme key — one still is enough, and both
  // manifest slots point at it so MediaPoster never 404s in light mode.
  const themes = target.external ? ['dark'] : ['dark', 'light']
  for (const theme of themes) {
    const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' })
    if (!target.external) await ctx.addInitScript(themeInit(theme))
    const page = await ctx.newPage()
    try {
      await page.goto(target.external ? target.url : BASE + target.url, { timeout: 30000 })
      if (theme === 'dark') {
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
      const png = path.join(TMP, `${target.slug}.${theme}.png`)
      await page.screenshot({ path: png, type: 'png' })
      const webp = path.join(OUT, `${target.slug}.${theme}.webp`)
      pngToWebp(png, webp)
      posters[theme] = `/media/${target.slug}.${theme}.webp`
    } finally {
      await ctx.close()
    }
  }
  if (target.external) posters.light = posters.dark
  return posters
}

// ── branded SVG fallback for external targets that fail to capture ────
function writeFallbackSvg(target) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" role="img" aria-label="${target.title}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#f59e0b"/>
      <stop offset=".5" stop-color="#f43f5e"/>
      <stop offset="1" stop-color="#d946ef"/>
    </linearGradient>
  </defs>
  <rect width="1600" height="1000" fill="#0a0a0e"/>
  <rect x="2" y="2" width="1596" height="996" fill="none" stroke="#2a2a33" stroke-width="4"/>
  <text x="110" y="560" font-family="Segoe UI, Inter, system-ui, sans-serif" font-size="150" font-weight="800" letter-spacing="-4" fill="url(#g)">${target.title}</text>
  <text x="114" y="650" font-family="Segoe UI, Inter, system-ui, sans-serif" font-size="44" fill="#9ca3af">${target.url.replace(/^https?:\/\//, '')}</text>
</svg>
`
  const file = path.join(OUT, `${target.slug}.svg`)
  writeFileSync(file, svg)
  const href = `/media/${target.slug}.svg`
  return { title: target.title, poster: { dark: href, light: href } }
}

async function captureLoop(browser, target) {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: TMP, size: { width: 1280, height: 800 } },
    reducedMotion: 'no-preference',
  })
  await ctx.addInitScript(themeInit('dark'))
  const page = await ctx.newPage()
  let videoPath = null
  try {
    await page.goto(BASE + target.url, { timeout: 30000 })
    await settle(page, target.kind)
    if (target.kind === 'game') {
      await kickGame(page)
      await wiggle(page, LOOP_SECONDS * 1000)
    } else {
      // gentle scroll so static pages show their reveal animations
      await page.mouse.wheel(0, 300)
      await sleep(LOOP_SECONDS * 1000)
    }
    videoPath = await page.video().path()
  } finally {
    await ctx.close() // flushes the recording to disk
  }
  if (!videoPath || !existsSync(videoPath)) return null
  const out = path.join(OUT, `${target.slug}.webm`)
  encodeLoop(videoPath, out)
  rmSync(videoPath, { force: true })
  return `/media/${target.slug}.webm`
}

// ── main ──────────────────────────────────────────────────────────────
async function main() {
  mkdirSync(OUT, { recursive: true })
  mkdirSync(TMP, { recursive: true })

  const targets = buildTargets()
  console.log(`· ${targets.length} targets`)

  const preview = await startPreview()
  const browser = await chromium.launch()
  const manifestPath = path.join(OUT, 'manifest.json')
  const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {}

  try {
    for (const target of targets) {
      console.log(`→ ${target.slug}`)
      try {
        const poster = await capturePosters(browser, target)
        const video = POSTERS_ONLY || target.postersOnly
          ? manifest[target.slug]?.video ?? null
          : await captureLoop(browser, target)
        manifest[target.slug] = { title: target.title, poster, ...(video ? { video } : {}) }
        writeFileSync(manifestPath, JSON.stringify(manifest, null, 2))
      } catch (err) {
        console.warn(`  ! ${target.slug} failed: ${err.message}`)
        // External sites can be offline or block headless browsers — keep
        // the tile alive with a branded SVG cover (never clobber a poster
        // from a previous successful run).
        if (target.external && !manifest[target.slug]?.poster) {
          manifest[target.slug] = writeFallbackSvg(target)
          writeFileSync(manifestPath, JSON.stringify(manifest, null, 2))
          console.warn(`  · wrote fallback ${target.slug}.svg`)
        }
      }
    }
  } finally {
    await browser.close()
    preview.kill()
    rmSync(TMP, { recursive: true, force: true })
  }
  console.log(`✓ wrote ${manifestPath}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
