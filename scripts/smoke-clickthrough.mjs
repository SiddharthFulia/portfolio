// Site-wide click-through smoke test.
//
//   node scripts/smoke-clickthrough.mjs
//
// What it does
// ─────────────
//   1. Runs `vite build` (skippable via SKIP_BUILD=1 env)
//   2. Boots `vite preview` on port 4173 (or PREVIEW_PORT env)
//   3. Launches Chromium (Playwright), or the installed Chrome without it
//   4. Visits every route from src/App.jsx
//   5. On each route:
//         - waits for hydration
//         - captures console.error / pageerror
//         - clicks every visible <button>, every tab, opens
//           every dropdown, sets every Slider/Input/Radio/Switch
//         - flags any error boundary or "Something went wrong" text
//   6. Special-cases the crash-prone pages: /qr, /pathfinding, /physics,
//      /chernobyl, /atoms, /science, /osint, /settings?tab=agents
//   7. Kills the preview, exits 0 when every page passed, 1 when one failed
//      or was not tested
//
//   BASE=http://localhost:3190 node scripts/...    a server that already runs
//   ONLY=qr,ai/chat node scripts/...               only these pages
//
// A page where no click landed is NOT TESTED, never a pass. A page that hit
// the time limit after some clicks passes, and its line says so.
//
// Notes on why this shape
// ────────────────────────
//   - We deliberately DON'T fail the test on network errors from the BE
//     (the backend isn't up locally). We only fail on JS runtime errors,
//     React error boundaries, or "Something went wrong" text. What a page
//     covers up without its data stays unpressed and is counted as missed:
//     the map tools of /pathfinding for one.
//   - We cap per-page interaction time so a single hung page (Three.js
//     canvas that never idles) can't stall the entire suite.
//   - A click may lead to another page. The test then goes back: it used to
//     look for the rest of the controls over there until the time was up.
//     "Surprise me" in the footer leads to a page at random and is left out.
//     Errors name the page they came from.
//   - Console filters silence known-noisy warnings (dev tools recos, HMR).
//
// See CLAUDE.md for the route table this test targets.

import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
import net from 'node:net'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const PORT = Number(process.env.PREVIEW_PORT || 4173)
const BASE = process.env.BASE || `http://localhost:${PORT}`
const ONLY = process.env.ONLY?.split(',').map((p) => '/' + p.replace(/^\//, ''))
const SKIP_BUILD = process.env.SKIP_BUILD === '1'
const HEADLESS  = process.env.HEADFUL !== '1'
const VERBOSE   = process.env.VERBOSE === '1'
// Per-route budget — enough for lazy chunk + hydration + a slate of clicks
// but not so long a Three.js render loop can eat the whole run.
const ROUTE_TIMEOUT_MS = Number(process.env.ROUTE_TIMEOUT_MS || 25_000)
// Cap clicks per page. Even a page with 200 buttons only needs a
// representative slice to catch a stale-import or undefined-lookup crash.
const MAX_CLICKS_PER_PAGE = Number(process.env.MAX_CLICKS || 40)

// ── Route list ─────────────────────────────────────────────────────
// Every top-level route from src/App.jsx + every /algorithms/:slug
// sub-route (30 total) since those are the highest crash-risk pages.
// Nested :module routes covered by one representative per parent.
const ALGORITHM_SLUGS = [
  'arrays', 'linked-lists', 'stacks', 'queues', 'hash-tables',
  'graphs', 'trees', 'bst', 'balanced-trees', 'heaps',
  'tries', 'segment-trees', 'fenwick-trees', 'dsu', 'mst',
  'divide-conquer', 'sorting', 'searching', 'sieve', 'kmp',
  'greedy-intervals', 'greedy-knapsack', 'dp-knapsack', 'dp-lcs', 'dp-lis',
  'convex-hull', 'graph-traversal', 'floyd-warshall', 'dijkstra-bellman', 'topological-sort',
]

const ROUTES = [
  { path: '/',              name: 'Home' },
  { path: '/about',         name: 'About' },
  { path: '/projects',      name: 'Projects' },
  { path: '/tools',         name: 'Tools' },
  { path: '/contact',       name: 'Contact' },
  { path: '/lab',           name: 'Lab' },
  { path: '/learn',         name: 'Learn' },
  { path: '/algorithms',    name: 'Algorithms' },
  // 30 algorithm sub-routes — special sweep clicks StepControls.
  ...ALGORITHM_SLUGS.map((slug) => ({
    path: `/algorithms/${slug}`,
    name: `Alg/${slug}`,
    special: 'algorithm',
  })),
  { path: '/creative',      name: 'Creative' },
  { path: '/chess',         name: 'Chess' },
  { path: '/chess-classic', name: 'ChessViz' },
  { path: '/codex',         name: 'Codex' },
  { path: '/science',       name: 'Science' },
  { path: '/science/apod',  name: 'Science/APOD' },
  { path: '/ai/vision',      name: 'Vision' },
  { path: '/ai/vision/sentinel', name: 'Sentinel' },
  { path: '/explore',       name: 'Explore' },
  { path: '/explore/pokedex', name: 'Explore/Pokedex' },
  { path: '/ai',             name: 'AIHub' },
  { path: '/ai/chat',        name: 'AgentChat' },
  { path: '/ai/video',       name: 'AIVideo' },
  { path: '/ai/image',       name: 'ImageEnhancer' },
  { path: '/ai/3d',          name: 'Dragon3D' },
  // Vault-gated — skipped after vault-modal detection.
  { path: '/deepfake',      name: 'Deepfake',       vaultGated: true },
  { path: '/settings',      name: 'Settings',       vaultGated: true },
  { path: '/settings?tab=agents', name: 'Settings/agents', vaultGated: true, skipClickSelector: 'textarea, input[type="text"]' },
  { path: '/runner',        name: 'Runner' },
  { path: '/simple-game',   name: 'SimpleGame' },
  { path: '/physics',       name: 'PhysicsLab',   special: 'physics' },
  { path: '/pathfinding',   name: 'Pathfinding',  special: 'pathfinding' },
  { path: '/chernobyl',     name: 'Chernobyl',    special: 'chernobyl' },
  { path: '/atoms',         name: 'Atoms',        special: 'atoms' },
  { path: '/lodge',         name: 'The Lodge' },
  { path: '/gesture-memes', name: 'GestureMemes' },
  { path: '/gesture-hammy', name: 'GestureHammy' },
  { path: '/osint',         name: 'Osint',        special: 'osint' },
  { path: '/qr',            name: 'QRCompiler',   special: 'qr' },
  { path: '/ai/summarize',   name: 'Summarizer' },
  { path: '/yt-dl',         name: 'YoutubeDl' },
  { path: '/hand',          name: 'HandTracking' },
  { path: '/ai/video/lipsync', name: 'LipSync' },
  { path: '/ai/audio',       name: 'AudioStudio' },
  { path: '/ai/3d/splat',    name: 'SplatViewer' },
  { path: '/ai/video/showreel', name: 'Showreel' },
  { path: '/ai/3d/room',     name: 'RoomDesign' },
  { path: '/ai/video/edit',  name: 'VideoEditor' },
  { path: '/ai/video/edit/advanced', name: 'VideoEditorAdvanced' },
  { path: '/ai/video/edit/library', name: 'VideoLibrary' },
  { path: '/ai/video/realism', name: 'Realism' },
  { path: '/ai/video/realism/library', name: 'RealismLibrary' },
]

// Console messages that are noisy but NOT crashes. If the test starts
// misfiring on a legit warning, add it here.
const IGNORED_ERROR_PATTERNS = [
  /Failed to load resource/i,                            // BE / assets absent locally
  /net::ERR_/i,                                          // Network failures
  /ERR_CONNECTION_REFUSED/i,
  /ERR_NAME_NOT_RESOLVED/i,
  /ERR_BLOCKED_BY_CLIENT/i,
  /Failed to fetch/i,                                    // BE unreachable
  /NetworkError when attempting to fetch/i,
  /The play\(\) request was interrupted/i,               // media autoplay
  /Uncaught \(in promise\) AbortError/i,                 // fetch aborts on nav
  /AbortError/i,
  /Download the React DevTools/i,
  /React Router Future Flag/i,
  /Warning: Each child in a list should have a unique/i, // known dev warnings
  /Warning: validateDOMNesting/i,
  /Warning: React does not recognize/i,
  /Warning: Encountered two children with the same key/i,
  /Warning: Received .* for a non-boolean attribute/i,
  /Warning: Cannot update a component/i,                 // race-y but not runtime crash
  /Warning: An update to .* inside a test was not wrapped/i,
  /Warning: A component is changing an uncontrolled/i,
  /\[antd:/i,                                            // antd dev warnings
  /findDOMNode is deprecated/i,
  /componentWillReceiveProps has been renamed/i,
  /ResizeObserver loop/i,
  /WebGL: /i,                                            // WebGL warns from Three.js
  /THREE\.WebGL/i,
  /Groq API/i,                                           // model warnings
  /gl-.*is missing/i,
  /createMediaElementSource/i,
  /getUserMedia/i,                                       // camera denied — expected
  /NotAllowedError/i,
  /NotFoundError/i,                                      // camera not present
  /MediaPipe/i,
  /tesseract/i,
  /vite:preloadError/i,                                  // Chunk preload — handled by lazyWithReload
  /Failed to fetch dynamically imported module/i,        // Same — chunk reload handles it
  /Clipboard['"]?: Write permission denied/i,            // navigator.clipboard blocked in headless
  /Failed to execute 'writeText' on 'Clipboard'/i,       // Same, different message
  /Document is not focused/i,                            // Clipboard writeText also throws this
  /permissions policy/i,                                 // iframe-blocked features
  // 3rd-party iframe (OpenReel etc.) load noise. We don't control the
  // upstream bundle's asset paths — a stale css/js hash there isn't
  // our runtime crash.
  /Refused to apply style from .* MIME type/i,
  /Refused to execute script from/i,
]

// ── Helpers ────────────────────────────────────────────────────────
// Try both IPv4 and IPv6: vite may bind to either on Windows.
const portOpen = async (port) => {
  for (const host of ['127.0.0.1', '::1']) {
    const open = await new Promise((res) => {
      const s = net.connect({ port, host })
      s.once('connect', () => { s.end(); res(true) })
      s.once('error', () => res(false))
    })
    if (open) return true
  }
  return false
}

async function waitForPort(port, timeoutMs = 30_000) {
  const t0 = Date.now()
  while (Date.now() - t0 < timeoutMs) {
    if (await portOpen(port)) return true
    await sleep(300)
  }
  return false
}

function isIgnorableError(msg) {
  if (!msg) return true
  return IGNORED_ERROR_PATTERNS.some((re) => re.test(msg))
}

// What happened on each page. Counted while it runs, so a page that is cut off
// still says how far it got.
const visits = new WeakMap()
const pathOf = (page) => { try { return new URL(page.url()).pathname } catch { return '' } }

// Never pressed: what deletes something, and what leads to a page at random.
const LEAVE_ALONE = /delete|remove|sign\s*out|log\s*out|reset\s*all|clear\s*all|purge|surprise me/i

async function safeClick(locator, timeout = 800) {
  const page = locator.page()
  const visit = visits.get(page)
  let isButton = false
  try {
    const { label, off, button } = await locator.evaluate((el) => {
      // Tried once is enough: the sweep passes over what a special routine did.
      el.dataset.smokeTried = ''
      // The header slides out of the window further down a page.
      if (el.getBoundingClientRect().bottom <= 0 && el.closest('header, nav')) window.scrollTo({ top: 0, behavior: 'instant' })
      return {
        label: el.innerText || el.getAttribute('aria-label') || '',
        off: !!el.closest('[disabled], [aria-disabled="true"]'),
        button: !!el.closest('button, [role="button"]'),
      }
    }, null, { timeout })
    if (off || LEAVE_ALONE.test(label)) return false
    isButton = button
    await locator.click({ timeout, trial: false, force: false, noWaitAfter: true })
    visit.landed++
  } catch { visit.missed++; return false }
  await sleep(60)
  // It may have opened a modal or a menu, which would cover the next control.
  if (isButton) await page.keyboard.press('Escape').catch(() => {})
  await comeBack(page, visit)
  return true
}

async function comeBack(page, visit) {
  if (pathOf(page) === visit.home) return
  await page.goto(BASE + visit.route.path, { waitUntil: 'domcontentloaded', timeout: 20_000 })
  await waitForHydration(page, 6000)
}

// Wait for React to hydrate — antd renders a root [class^="ant"] tree
// once the lazy chunk has resolved. Falls back to networkidle if the
// page has no antd on it (e.g. Home is pure Three.js).
async function waitForHydration(page, ms = 8000) {
  const t0 = Date.now()
  try {
    await page.waitForLoadState('domcontentloaded', { timeout: ms })
  } catch {}
  // Give the lazy chunk + Suspense fallback a chance to resolve
  await Promise.race([
    page.waitForFunction(
      () => document.body && document.body.innerText && document.body.innerText.length > 20,
      { timeout: ms - (Date.now() - t0) },
    ).catch(() => {}),
    sleep(ms),
  ])
  // A moment for interactive hydration (event handlers bind)
  await sleep(400)
}

// In this order: view switches are the ones that hit crashes.
const KINDS = [
  ['segment', '.rail-option'],
  ['switch', '.ant-switch'],
  ['radio', '.ant-radio-wrapper'],
  ['button', 'button, [role="button"]'],
  ['slider', '.ant-slider'],
]

// Finds the next control that can be used right now and was not tried yet, and
// marks it. Asked anew before each click, because a click changes the page.
// `done` holds names, for the time after a reload when the marks are gone.
function nextControl({ kinds, done, leave }) {
  const usable = (el) => {
    const r = el.getBoundingClientRect()
    if (r.width < 4 || r.height < 4) return false
    if (el.closest('[inert], [disabled], [aria-disabled="true"]')) return false
    if (getComputedStyle(el).pointerEvents === 'none') return false
    return el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) ?? true
  }
  const seen = {}
  for (const [kind, query] of kinds) {
    for (const el of document.querySelectorAll(query)) {
      const label = (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40)
      const name = `${kind} ${label}`
      seen[name] = (seen[name] || 0) + 1
      const key = `${name} ${seen[name]}`
      if (el.dataset.smoke || 'smokeTried' in el.dataset || done.includes(key) || new RegExp(leave, 'i').test(label) || !usable(el)) continue
      document.querySelector('[data-smoke="now"]')?.setAttribute('data-smoke', 'done')
      el.dataset.smoke = 'now'
      return { kind, key }
    }
  }
  return null
}

// Detect the global VaultModal — when a vault-gated route mounts it
// pops open (see VaultModal.jsx). We treat the presence of the modal
// as "skip clicks, log as skipped: vault-gated". The modal's own
// dismiss/close button is inside .ant-modal-close so we skip it too.
async function detectVaultGate(page) {
  return page.evaluate(() => {
    // Look for the LockOutlined icon inside an open ant-modal.
    const modal = document.querySelector('.ant-modal-root .ant-modal-content')
    if (!modal) return false
    const t = modal.textContent || ''
    // Vault modal shows a lock + "Vault" text on the button/labels.
    return /vault/i.test(t) || /\bunlock\b/i.test(t)
  })
}

// Detect any visible error boundary output.
async function detectErrorBoundary(page) {
  return page.evaluate(() => {
    const body = document.body?.innerText || ''
    const patterns = [
      /Something went wrong/i,
      /This page hit a runtime error/i,
      /Application error/i,
      /Uncaught error/i,
      /Failed to render/i,
    ]
    for (const p of patterns) if (p.test(body)) return body.slice(0, 240)
    return null
  })
}

// ── Special-case routines ──────────────────────────────────────────
async function specialQR(page) {
  // The QR page has three top tabs — 2D Editor / 3D Scenes / Tattoo Studio.
  // Iterate them; on 3D Scenes cycle themes × seasons × Iso/Top.
  const clickText = async (text) => {
    const el = page.locator(`.rail-option:has-text("${text}")`).first()
    if (await el.count()) { await safeClick(el); await sleep(150); return true }
    return false
  }
  // Go to 3D Scenes
  if (await clickText('3D Scenes')) {
    await sleep(600) // canvas mount
    const THEMES  = ['Tree Garden', 'Voxel City', 'Crystal Cave', 'Fractal Forest']
    // Season names differ per theme; try the common ones and swallow misses.
    const SEASONS = ['Day', 'Sunset', 'Night', 'Summer', 'Spring', 'Autumn', 'Winter', 'Dawn', 'Storm', 'Aurora']
    for (const t of THEMES) {
      await clickText(t); await sleep(200)
      for (const s of SEASONS) {
        await clickText(s); await sleep(80)
      }
      // Toggle Iso <-> Top
      await clickText('Isometric'); await sleep(120)
      await clickText('Top-down (scan)'); await sleep(120)
      await clickText('Isometric'); await sleep(80)
    }
  }
  // Tattoo Studio — might error if BE unreachable, we tolerate BE errors
  await clickText('Tattoo Studio'); await sleep(500)
  // Back to 2D
  await clickText('2D Editor'); await sleep(200)
}

async function specialPathfinding(page) {
  // Cycle cities × algorithms × click Play/Pause/Reset/Clear/Run All.
  // Selectors are heuristic — we search by visible text.
  // 1) Cycle every city if the switch for it is there
  const cities = await page.locator('.rail-option').allTextContents().catch(() => [])
  const uniqueCities = [...new Set(cities.map((c) => c.trim()).filter(Boolean))].slice(0, 12)
  for (const city of uniqueCities) {
    const opt = page.locator(`.rail-option:has-text("${city}")`).first()
    if (await opt.count()) { await safeClick(opt); await sleep(80) }
  }
  // 2) Every button (Play / Pause / Reset / Clear / Run All / algo buttons)
  const btns = page.locator('button:visible')
  const N = Math.min(await btns.count(), 30)
  for (let i = 0; i < N; i++) {
    await safeClick(btns.nth(i)); await sleep(80)
  }
}

async function specialPhysics(page) {
  // Cycle every preset in the top switch + press Random seed + Randomise IC.
  const segs = page.locator('.rail-option')
  const N = Math.min(await segs.count(), 20)
  for (let i = 0; i < N; i++) { await safeClick(segs.nth(i)); await sleep(80) }
  // Buttons — pick up Random seed / Randomise IC by text if present
  for (const text of ['Random seed', 'Randomise IC', 'Randomise', 'Reset', 'Play', 'Pause']) {
    const b = page.locator(`button:has-text("${text}")`).first()
    if (await b.count()) { await safeClick(b); await sleep(80) }
  }
}

async function specialChernobyl(page) {
  const segs = page.locator('.rail-option')
  const N = Math.min(await segs.count(), 20)
  for (let i = 0; i < N; i++) { await safeClick(segs.nth(i)); await sleep(80) }
  // AZ-5 button — search by text; it's typically danger-styled
  const az5 = page.locator('button:has-text("AZ-5")').first()
  if (await az5.count()) { await safeClick(az5); await sleep(200) }
}

async function specialAtoms(page) {
  // Periodic-table tiles — click the first 20 buttons on the page
  const btns = page.locator('button:visible')
  const N = Math.min(await btns.count(), 20)
  for (let i = 0; i < N; i++) { await safeClick(btns.nth(i)); await sleep(80) }
  // Switch → Bohr / quantum
  const segs = page.locator('.rail-option')
  const M = Math.min(await segs.count(), 10)
  for (let i = 0; i < M; i++) { await safeClick(segs.nth(i)); await sleep(80) }
  for (const text of ['α', 'β⁻', 'β⁺', 'γ', 'Alpha', 'Beta', 'Gamma']) {
    const b = page.locator(`button:has-text("${text}")`).first()
    if (await b.count()) { await safeClick(b); await sleep(80) }
  }
}

async function specialAlgorithm(page) {
  // Every /algorithms/:slug page mounts StepControls (Play/Pause/Step/Reset)
  // + typically one view-mode switch + parameter sliders.
  // This is the highest-risk lane (30 brand-new pages). Sweep exercises:
  //   1. Cycle every option of a switch (view modes, algo variants)
  //   2. Click Play → Pause → Step forward → Step back → Reset
  //   3. Move every Slider to 25% / 75% / midpoint via track click
  const segs = page.locator('.rail-option')
  const N = Math.min(await segs.count(), 12)
  for (let i = 0; i < N; i++) { await safeClick(segs.nth(i)); await sleep(80) }
  // Play → Pause → Step → Reset in that order.
  for (const label of ['Play', 'Pause', 'Reset']) {
    const b = page.locator(`button[aria-label="${label}"], button:has-text("${label}")`).first()
    if (await b.count()) { await safeClick(b); await sleep(120) }
  }
  // Step buttons — aria-label matches StepControls' pattern.
  for (const label of ['Step forward', 'Step back']) {
    const b = page.locator(`button[aria-label="${label}"]`).first()
    if (await b.count()) {
      await safeClick(b); await sleep(80)
      await safeClick(b); await sleep(80)
    }
  }
  // Slider quick nudge — click 25% then 75% of first slider's track.
  const slider = page.locator('.ant-slider').first()
  if (await slider.count()) {
    try {
      const box = await slider.boundingBox()
      if (box) {
        await page.mouse.click(box.x + box.width * 0.25, box.y + box.height * 0.5)
        await sleep(60)
        await page.mouse.click(box.x + box.width * 0.75, box.y + box.height * 0.5)
        await sleep(60)
      }
    } catch {}
  }
}

async function specialOsint(page) {
  // Just click the first ~15 tool cards. Each fires a fetch that will
  // fail locally (no BE) — that's ok, we're checking for JS crashes only.
  const cards = page.locator('button:visible, [role="button"]:visible')
  const N = Math.min(await cards.count(), 15)
  for (let i = 0; i < N; i++) { await safeClick(cards.nth(i)); await sleep(120) }
}

// Generic per-page interaction sweep.
async function sweepControls(page) {
  const visit = visits.get(page)
  const done = []
  while (done.length < MAX_CLICKS_PER_PAGE) {
    const next = await page.evaluate(nextControl, { kinds: KINDS, done, leave: LEAVE_ALONE.source })
    if (!next) return
    done.push(next.key)
    const loc = page.locator('[data-smoke="now"]')
    if (next.kind === 'slider') {
      // The middle of the track: a safe "set to 50%".
      const box = await loc.boundingBox({ timeout: 800 }).catch(() => null)
      if (!box) { visit.missed++; continue }
      await loc.click({ timeout: 800, position: { x: box.width / 2, y: box.height / 2 } }).then(() => visit.landed++, () => visit.missed++)
      await sleep(60)
      continue
    }
    await safeClick(loc)
  }
}

async function startPreview() {
  // Whatever answers there is not this build.
  if (await portOpen(PORT)) throw new Error(`port ${PORT} is taken, set PREVIEW_PORT to a free one`)
  if (!SKIP_BUILD) {
    console.log('› vite build …')
    await new Promise((res, rej) => {
      const proc = spawn('npx', ['vite', 'build'], { cwd: ROOT, shell: true, stdio: 'inherit' })
      proc.on('exit', (code) => code === 0 ? res() : rej(new Error(`vite build exited ${code}`)))
    })
  }
  console.log(`› vite preview :${PORT} …`)
  // Without a shell in between: on Windows kill() ended only that one, and the
  // server stayed and answered the next run with the old build.
  const preview = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--strictPort'], {
    cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'],
  })
  const previewLog = []
  preview.stdout?.on('data', (d) => { previewLog.push(d.toString()); if (VERBOSE) process.stdout.write(d) })
  preview.stderr?.on('data', (d) => { previewLog.push(d.toString()); if (VERBOSE) process.stderr.write(d) })
  preview.on('error', (e) => console.error('preview spawn error', e))
  preview.on('exit', (code, sig) => { if (code !== null && code !== 0) console.error(`preview exited early code=${code} sig=${sig}`) })
  process.on('exit', () => preview.kill())
  if (!(await waitForPort(PORT, 30_000))) {
    console.error('─── preview boot log ───')
    console.error(previewLog.join('') || '(no output)')
    throw new Error('preview never opened port ' + PORT)
  }
  await sleep(500)
  return preview
}

// Playwright's own Chromium, as long as it was downloaded. The installed Chrome
// is started with a profile of its own, so open windows are left alone.
async function launchBrowser() {
  const options = {
    headless: HEADLESS,
    args: ['--no-default-browser-check', '--no-first-run', '--disable-features=Translate'],
  }
  try {
    const browser = await chromium.launch(options)
    console.log('› chromium (bundled) …')
    return browser
  } catch (e) {
    if (!/executable doesn't exist/i.test(e.message)) throw e
    console.log('› chrome (installed, the bundled chromium is not here) …')
    return chromium.launch({ ...options, channel: 'chrome' })
  }
}

// ── Main ──────────────────────────────────────────────────────────
async function main() {
  // 1) Build and 2) boot the preview, unless a server was named
  const preview = process.env.BASE ? null : await startPreview()

  // 3) Playwright
  const browser = await launchBrowser()
  const context = await browser.newContext({
    // Grant clipboard-* so "Copy to clipboard" buttons don't throw a
    // permission-denied pageerror. Camera/mic left off so getUserMedia
    // rejects fast rather than hanging.
    permissions: ['clipboard-read', 'clipboard-write'],
    // Reasonable viewport
    viewport: { width: 1440, height: 900 },
    // Reduce animation noise
    reducedMotion: 'reduce',
  })
  // A build without VITE_BE_URL asks port 4001 of this computer, where other work may run.
  await context.route((url) => url.hostname === 'localhost' && url.origin !== BASE, (route) => route.abort())
  const results = []
  const where = (e) => (e.on ? ` on ${e.on}` : '')

  const routes = ONLY ? ONLY.map((path) => ROUTES.find((r) => r.path === path) ?? { path, name: path }) : ROUTES

  for (const route of routes) {
    const page = await context.newPage()
    const errors = []
    const visit = { route, home: '', landed: 0, missed: 0 }
    visits.set(page, visit)
    // An error on a page that a click led to is a real one, and says where.
    const on = () => (visit.home && pathOf(page) !== visit.home ? { on: pathOf(page) } : {})
    page.on('popup', (p) => p.close().catch(() => {}))
    page.on('crash', () => errors.push({ kind: 'crash', msg: 'the browser tab crashed', ...on() }))
    page.on('pageerror', (e) => {
      const msg = e?.message || String(e)
      if (isIgnorableError(msg)) return
      errors.push({ kind: 'pageerror', msg, ...on() })
    })
    page.on('console', (m) => {
      if (m.type() !== 'error') return
      const text = m.text()
      if (isIgnorableError(text)) return
      errors.push({ kind: 'console.error', msg: text, ...on() })
    })
    // Route API/network calls that need BE — let them fail silently.
    page.on('requestfailed', () => { /* ignored — categorised via console */ })

    let status = 'PASS'
    let cutOff = false
    let stage = 'navigation'
    const t0 = Date.now()
    try {
      const timeoutHandle = new Promise((_r, rej) =>
        setTimeout(() => rej(new Error('route timeout')), ROUTE_TIMEOUT_MS),
      )
      await Promise.race([
        (async () => {
          await page.goto(BASE + route.path, { waitUntil: 'domcontentloaded', timeout: 20_000 })
          await waitForHydration(page, 6000)
          visit.home = pathOf(page) // an old address may lead somewhere else
          stage = 'boundary-check'
          const boundary = await detectErrorBoundary(page)
          if (boundary) {
            errors.push({ kind: 'errorBoundary', msg: boundary })
          }
          // Vault-gated route → skip interactions. Log as SKIP.
          stage = 'vault-check'
          const gated = await detectVaultGate(page)
          if (gated) {
            route._skipped = 'vault-gated'
            return
          }
          // Do the special interactions FIRST for the crash-prone pages
          stage = 'special-interaction'
          if (route.special === 'qr')          await specialQR(page)
          if (route.special === 'pathfinding') await specialPathfinding(page)
          if (route.special === 'physics')     await specialPhysics(page)
          if (route.special === 'chernobyl')   await specialChernobyl(page)
          if (route.special === 'atoms')       await specialAtoms(page)
          if (route.special === 'osint')       await specialOsint(page)
          if (route.special === 'algorithm')   await specialAlgorithm(page)
          // Then a generic sweep of remaining visible controls
          stage = 'generic-sweep'
          await sweepControls(page)
          // Final boundary check — an interaction may have flipped state
          stage = 'final-boundary-check'
          const boundary2 = await detectErrorBoundary(page)
          if (boundary2 && !boundary) errors.push({ kind: 'errorBoundary(post-click)', msg: boundary2 })
        })(),
        timeoutHandle,
      ])
    } catch (e) {
      // Timeout or navigation failure — record it. Timeouts alone aren't
      // a crash, but if console errors already piled up they're the real
      // problem.
      if (/route timeout/.test(e?.message || '')) cutOff = true
      else errors.push({ kind: 'runtime', msg: `[${stage}] ${e?.message || e}`, ...on() })
    }
    const interactions = visit.landed
    const notes = []
    if (route._skipped) { status = 'SKIP'; notes.push(route._skipped) }
    else if (errors.length) { status = 'FAIL'; notes.push(`${errors.length} error(s)`) }
    else if (!interactions) { status = 'NOT TESTED'; notes.push(cutOff ? `no click within ${ROUTE_TIMEOUT_MS / 1000} s, last step: ${stage}` : 'nothing to press') }
    if (cutOff && interactions) notes.push(`stopped by the time limit during ${stage}`)
    if (visit.missed) notes.push(`${visit.missed} missed`)
    const ms = Date.now() - t0
    results.push({ route: route.path, name: route.name, status, ms, interactions, cutOff, errors, notes })
    const pad = (s, n) => (s + ' '.repeat(n)).slice(0, n)
    console.log(
      `  ${pad(status, 10)}  ${pad(route.path, 28)} ${pad(String(interactions) + ' clicks', 10)} ${pad(ms + 'ms', 8)}${notes.map((n) => `  · ${n}`).join('')}`,
    )
    // At once, not only in the report below: a run that is stopped never gets that far.
    if (errors.length) {
      for (const e of errors) console.log(`         → [${e.kind}]${where(e)} ${e.msg.slice(0, 200)}`)
    }
    await page.close().catch(() => {})
  }

  await browser.close()
  preview?.kill()

  // ── Report ──────────────────────────────────────────────────────
  const pass = results.filter((r) => r.status === 'PASS').length
  const fail = results.filter((r) => r.status === 'FAIL').length
  const skip = results.filter((r) => r.status === 'SKIP').length
  const untested = results.filter((r) => r.status === 'NOT TESTED')
  console.log('\n─── Smoke report ───')
  console.log(`  Routes visited: ${results.length}`)
  console.log(`  Pass: ${pass}    Fail: ${fail}    Not tested: ${untested.length}    Skip: ${skip}`)
  console.log(`  Clicks that landed: ${results.reduce((s, r) => s + r.interactions, 0)}    Stopped by the time limit: ${results.filter((r) => r.cutOff).length}`)
  if (untested.length) {
    console.log('\n─── Not tested ───')
    for (const r of untested) console.log(`  ${r.route}  (${r.name})  ${r.notes[0]}`)
  }
  if (fail) {
    console.log('\n─── Failures ───')
    for (const r of results.filter((x) => x.status === 'FAIL')) {
      console.log(`  ${r.route}  (${r.name})`)
      for (const e of r.errors.slice(0, 4)) {
        console.log(`     [${e.kind}]${where(e)} ${e.msg.slice(0, 240).replace(/\s+/g, ' ')}`)
      }
      if (r.errors.length > 4) console.log(`     (+${r.errors.length - 4} more)`)
      // Still a failure: from here nobody can tell whether the photos come for a visitor.
      if (r.errors.some((e) => /mars\.nasa\.gov/.test(e.msg))) console.log('     NASA answers 403 to every browser that calls itself "HeadlessChrome", as this one does. Look at the page in an ordinary Chrome: photos for both rovers mean it is fine.')
    }
  }
  process.exit(fail || untested.length ? 1 : 0)
}

main().catch((e) => {
  console.error('smoke run crashed:', e)
  process.exit(1)
})
