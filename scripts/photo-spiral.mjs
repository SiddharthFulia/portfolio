// Pictures for the photo spiral on the home page (src/components/effects/photo-spiral).
//
//   node scripts/photo-spiral.mjs           everything
//   node scripts/photo-spiral.mjs atlas     only the atlases and the list
//   node scripts/photo-spiral.mjs stills    only the still pictures
//
// Run it again whenever public/media or public/cards has new pictures.
// Needs Chrome (through playwright); nothing else and no server.
//
// Every picture is a real page. Games and pages come from the posters in
// public/media, cropped to their liveliest part; /lab, /science and /explore
// use the drawings in public/cards, and so do the open source projects once
// public/cards/repos exists. A page without a route is left out.
//
// Writes, next to the effect, in pictures/:
//   list.json                      [title, path] in atlas order
//   summary.json                   the count for the headline, and the grid
//   {dark,light}.webp              the atlas, 320×200 a picture
//   {dark,light}-small.webp        the same for phones, 160×100 a picture
//   still-{dark,light}[-tall].webp the mouth, for calm and WebGL-less visits

import { chromium } from 'playwright'
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROUTES } from '../src/data/routes.js'
import { LAB_DEMOS } from '../src/data/labDemos.js'
import { EXPLORE_MODULES, SCIENCE_MODULES } from '../src/data/modules.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PUBLIC = path.join(ROOT, 'public')
const HERE = 'src/components/effects/photo-spiral'
const OUT = path.join(ROOT, HERE, 'pictures')
const ONLY = process.argv[2]

const LARGE = { w: 320, h: 200, suffix: '', budget: 590_000 }
const SMALL = { w: 160, h: 100, suffix: '-small', budget: 165_000 }
const STILLS = [
  { suffix: '', w: 1600, h: 1000, small: false, budget: 190_000 },
  { suffix: '-tall', w: 780, h: 1500, small: true, budget: 150_000 },
]
const BG = { dark: 'rgb(10 10 14)', light: 'rgb(247 245 242)' } // --bg in src/styles/tokens.css
// Not things built here, so they don't count towards the headline.
const PLAIN_PAGES = ['/about', '/projects', '/contact']
// A poster here is not one of our pages, or shows one that is gone.
const LEFT_OUT = ['passionfruit']

const read = (file) => readFileSync(path.join(ROOT, file), 'utf8')
const slugify = (p) => p.replace(/^\//, '').replace(/[?=&/]+/g, '-').replace(/-+$/, '')

// ── What there is ─────────────────────────────────────────────────────
// id → title from the tables inside the pages, which are JSX, so read as text.
function titles(file, key) {
  const re = new RegExp(`\\b(?:id|slug):\\s*'([^']+)'[^\\n]*?\\b${key}:\\s*(?:'((?:[^'\\\\]|\\\\.)+)'|"((?:[^"\\\\]|\\\\.)+)")`, 'g')
  return new Map([...read(file).matchAll(re)].map((m) => [m[1], (m[2] ?? m[3]).replace(/\\(['"])/g, '$1')]))
}

function collect() {
  const manifest = JSON.parse(readFileSync(path.join(PUBLIC, 'media', 'manifest.json'), 'utf8'))
  const poster = (slug) => {
    const p = !LEFT_OUT.includes(slug) && manifest[slug]?.poster
    if (!p?.dark || !existsSync(path.join(PUBLIC, p.dark))) return null
    return { dark: p.dark, light: p.light && existsSync(path.join(PUBLIC, p.light)) ? p.light : p.dark }
  }
  const card = (group, id) => {
    const file = `/cards/${group}/${id}-800.webp`
    return existsSync(path.join(PUBLIC, file)) ? { dark: file, light: file } : null
  }

  const pages = []
  const used = new Set()
  for (const r of ROUTES) {
    const slug = r.media || slugify(r.path), src = poster(slug)
    if (!src || used.has(slug)) continue
    used.add(slug)
    pages.push({ title: r.title, to: r.path, src, kind: 'page' })
  }
  const games = [...titles('src/components/arcade/gameRegistry.js', 'title')]
    .map(([id, title]) => ({ title, to: `/codex/${id}`, src: poster(`codex-${id}`), kind: 'game' }))
  const lab = LAB_DEMOS.map(({ id, title }) => ({ title, to: `/lab?exp=${id}`, src: card('lab', id), kind: 'card' }))
  const modules = [['science', SCIENCE_MODULES], ['explore', EXPLORE_MODULES]].flatMap(([group, list]) =>
    list.map(({ id, label: title }) => ({ title, to: `/${group}/${id}`, src: card(group, id) || poster(`${group}-${id}`), kind: 'card' })))
  const repoDir = path.join(PUBLIC, 'cards', 'repos')
  const repos = (existsSync(repoDir) ? readdirSync(repoDir) : []).filter((f) => f.endsWith('-800.webp')).map((f) => {
    const id = f.slice(0, -'-800.webp'.length)
    return { title: id, to: '/projects', src: card('repos', id), kind: 'card' }
  })

  // Mix the groups evenly, so that no part of the wall is all games.
  const groups = [pages, games, lab, modules, repos].map((g) => g.filter((p) => p.src))
  return groups.flatMap((g, k) => g.map((p, i) => ({ ...p, at: (i + 0.5) / g.length + k * 1e-4 })))
    .sort((a, b) => a.at - b.at)
}

// ── A page that can read the project's files ──────────────────────────
const TYPES = { '.webp': 'image/webp', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml' }

async function open(browser, viewport) {
  const page = await browser.newPage({ viewport })
  page.on('pageerror', (e) => { throw e })
  await page.route('http://spiral.test/**', (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><body style="margin:0">' })
    const file = [PUBLIC, ROOT].map((dir) => path.join(dir, decodeURIComponent(pathname))).find((f) => existsSync(f))
    if (!file) return route.fulfill({ status: 404, body: '' })
    return route.fulfill({ contentType: TYPES[path.extname(file)] || 'application/octet-stream', body: readFileSync(file) })
  })
  await page.goto('http://spiral.test/')
  return page
}

// ── Atlases ───────────────────────────────────────────────────────────
// Runs in the page: draws every picture into one canvas and encodes it.
async function drawAtlas({ pictures, theme, sizes, cols }) {
  const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i }

  // The liveliest 16:10 window of a poster: the most colour and contrast
  // against its own background, with a preference for larger windows.
  const GW = 160, GH = 100
  const probe = new OffscreenCanvas(GW, GH).getContext('2d', { willReadFrequently: true })
  const best = (img, kind) => {
    probe.drawImage(img, 0, 0, GW, GH)
    const px = probe.getImageData(0, 0, GW, GH).data
    const tally = new Map()
    for (let i = 0; i < px.length; i += 4) { const k = (px[i] >> 4 << 8) | (px[i + 1] >> 4 << 4) | px[i + 2] >> 4; tally.set(k, (tally.get(k) || 0) + 1) }
    const top = [...tally].sort((a, b) => b[1] - a[1])[0][0]
    const bg = [(top >> 8) * 17, (top >> 4 & 15) * 17, (top & 15) * 17]
    // Site navigation, the game's side panel and its foot are not the subject.
    const skip = kind === 'game' ? (x, y) => x < 0.26 || y < 0.07 || y > 0.94 : (x, y) => y < 0.085
    const sum = new Float64Array((GW + 1) * (GH + 1))
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const i = (y * GW + x) * 4, [r, g, b] = [px[i], px[i + 1], px[i + 2]]
      const diff = (Math.abs(r - bg[0]) + Math.abs(g - bg[1]) + Math.abs(b - bg[2])) / 765
      const chroma = (Math.max(r, g, b) - Math.min(r, g, b)) / 255
      const v = skip(x / GW, y / GH) ? -0.25 : Math.min(1, diff * 1.6 + chroma * 0.7)
      sum[(y + 1) * (GW + 1) + x + 1] = v + sum[y * (GW + 1) + x + 1] + sum[(y + 1) * (GW + 1) + x] - sum[y * (GW + 1) + x]
    }
    let win = { score: -1 }
    for (const s of kind === 'game' ? [0.72, 0.64, 0.56, 0.48, 0.42] : [0.66, 0.56, 0.48]) {
      const w = Math.round(GW * s), h = Math.round(GH * s)
      for (let y = 0; y <= GH - h; y += 2) for (let x = 0; x <= GW - w; x += 2) {
        const at = (X, Y) => sum[Y * (GW + 1) + X]
        const mean = (at(x + w, y + h) - at(x, y + h) - at(x + w, y) + at(x, y)) / (w * h)
        const score = mean * s ** 0.85
        if (score > win.score) win = { score, x: x / GW, y: y / GH, s }
      }
    }
    return win
  }

  const tiles = []
  for (const p of pictures) {
    const own = await load(p.src[theme])
    if (p.kind === 'card') { // 16:9 drawings: trim the sides
      const w = own.width, h = own.height, cw = Math.min(w, h * 1.6)
      tiles.push([own, (w - cw) / 2, 0, cw, h])
      continue
    }
    let img = own, win = best(own, p.kind)
    // A game looks the same in both themes: take the livelier of its two posters.
    if (p.kind === 'game') {
      const other = await load(p.src[theme === 'dark' ? 'light' : 'dark']), alt = best(other, p.kind)
      if (alt.score > win.score * 1.05 && alt.score < 0.75) { img = other; win = alt }
    }
    tiles.push([img, win.x * img.width, win.y * img.height, win.s * img.width, win.s * img.width / 1.6])
  }

  const out = []
  for (const { w, h, budget } of sizes) {
    const canvas = new OffscreenCanvas(cols * w, Math.ceil(tiles.length / cols) * h)
    const g = canvas.getContext('2d')
    g.imageSmoothingQuality = 'high'
    tiles.forEach(([img, x, y, cw, ch], i) => {
      g.save()
      g.beginPath(); g.rect((i % cols) * w, Math.floor(i / cols) * h, w, h); g.clip()
      g.drawImage(img, x, y, cw, ch, (i % cols) * w, Math.floor(i / cols) * h, w, h)
      g.restore()
    })
    let blob
    for (let q = 0.86; q > 0.3; q -= 0.04) {
      blob = await canvas.convertToBlob({ type: 'image/webp', quality: q })
      if (blob.size <= budget) break
    }
    const bytes = new Uint8Array(await blob.arrayBuffer())
    let text = ''
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
    out.push(btoa(text))
  }
  return out
}

// ── Stills ────────────────────────────────────────────────────────────
// Runs in the page: the same renderer as the live version, one frame.
async function drawStill({ dir, theme, w, h, small, budget, bg }) {
  const [shape, frame, gl, list, { cols }] = await Promise.all([
    import(`${dir}/shape.js`), import(`${dir}/frame.js`), import(`${dir}/gl.js`),
    fetch(`${dir}/pictures/list.json`).then((r) => r.json()), fetch(`${dir}/pictures/summary.json`).then((r) => r.json()),
  ])
  const plan = frame.PLANS[small ? 'small' : 'large'], wall = shape.lattice(frame.range(plan))
  Array.from(shape.assign(wall, list.length))
  // Drawn at twice the size, so the edges come out clean.
  const canvas = document.createElement('canvas'), renderer = await gl.createRenderer(canvas, wall, { ...plan, anisotropy: 16 })
  const image = await createImageBitmap(await (await fetch(`${dir}/pictures/${theme}.webp`)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
  await renderer.pictures(image, { count: list.length, cols })
  renderer.resize(w, h, 2)
  renderer.draw(frame.frameAt(0, { plan, width: w, height: h, theme, spin: 0.4 }))
  const out = new OffscreenCanvas(w, h), g = out.getContext('2d')
  g.fillStyle = bg; g.fillRect(0, 0, w, h)
  g.imageSmoothingQuality = 'high'
  g.drawImage(canvas, 0, 0, w, h)
  renderer.destroy()
  let blob
  for (let q = 0.86; q > 0.3; q -= 0.04) {
    blob = await out.convertToBlob({ type: 'image/webp', quality: q })
    if (blob.size <= budget) break
  }
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let text = ''
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
  return btoa(text)
}

async function stills(browser) {
  const page = await open(browser)
  for (const theme of ['dark', 'light']) for (const { suffix, ...size } of STILLS) {
    const data = await page.evaluate(drawStill, { dir: `/${HERE}`, theme, ...size, bg: BG[theme] })
    const file = path.join(OUT, `still-${theme}${suffix}.webp`)
    writeFileSync(file, Buffer.from(data, 'base64'))
    console.log(`  ${path.basename(file)}  ${kb(file)}`)
  }
  await page.close()
}

const kb = (file) => `${Math.round(statSync(file).size / 1024)} KB`

async function atlases(browser) {
  const pictures = collect()
  const cols = Math.min(12, Math.ceil(Math.sqrt(pictures.length))) // 4096 px is the limit on some phones
  const things = pictures.filter((p) => !PLAIN_PAGES.includes(p.to)).length
  writeFileSync(path.join(OUT, 'list.json'), `[\n${pictures.map((p) => `  ${JSON.stringify([p.title, p.to])}`).join(',\n')}\n]\n`)
  writeFileSync(path.join(OUT, 'summary.json'), `${JSON.stringify({ things, cols }, null, 2)}\n`)
  const kinds = Object.entries(Object.groupBy(pictures, (p) => p.kind)).map(([k, l]) => `${l.length} ${k}s`).join(', ')
  console.log(`${pictures.length} pictures (${kinds}), ${things} for the headline`)
  const page = await open(browser)
  for (const theme of ['dark', 'light']) {
    const files = await page.evaluate(drawAtlas, { pictures, theme, sizes: [LARGE, SMALL], cols })
    files.forEach((data, i) => {
      const file = path.join(OUT, `${theme}${[LARGE, SMALL][i].suffix}.webp`)
      writeFileSync(file, Buffer.from(data, 'base64'))
      console.log(`  ${path.basename(file)}  ${kb(file)}`)
    })
  }
  await page.close()
}

mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  if (ONLY !== 'stills') await atlases(browser)
  if (ONLY !== 'atlas') await stills(browser)
} finally { await browser.close() }
