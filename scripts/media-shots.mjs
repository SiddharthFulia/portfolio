// Pages that show little until somebody uses them, and what to do there before
// the picture is taken. Used by capture-media.mjs.
//
//   prep(s)   s = { page, press, fill, next, wait }
//             press(name, n)   the n-th button with that text or label
//             fill(label, value, n)   the n-th field under that label
//             write(text)   into the first large text field
//             next(n)   n times "Step forward"
//             freezeWhen(test)   the page stands still once test() is true: the
//                       same moment of a running animation in both themes
//
// A topic of /algorithms is framed: only its drawing is on the picture, centred.
//   stage     the drawing, when it is not the first thing in its panel;
//             'panel' for all of it
//   hide      parts to leave out
//   width     drawn at this width instead of the panel's, for rows of cells
//   zoom, at  closer than "everything in view", around this point (shares of it)

import { LEVELS } from '../src/pages/arcade/line-rider/levels.js'
import { solve } from '../src/pages/arcade/line-rider/ride.js'

/** By topic slug. A topic without a line gets its panel as it opens. */
export const TOPIC_SHOTS = {
  arrays: { prep: async (s) => { await s.press('Insert'); await s.next(3) } },
  'linked-lists': { prep: async (s) => { await s.press('Reverse'); await s.next(4) } },
  stacks: { prep: async (s) => { for (const v of [71, 8]) { await s.fill('Push, value', v); await s.press('Push'); await s.next(4) } } },
  queues: { stage: 'svg', prep: async (s) => { for (const v of [44, 55, 66]) { await s.fill('Enqueue, value', v); await s.press('Enqueue'); await s.next(4) } await s.press('Dequeue'); await s.next(4) } },
  'hash-tables': { width: 430, prep: async (s) => { for (const [k, v] of [['rust', 12], ['tony', 5], ['dennis', 8], ['barbara', 6]]) { await s.fill('Insert, key', k); await s.fill('Insert, value', v); await s.press('Insert'); await s.next(6) } } },
  graphs: { stage: 'svg' },
  trees: { stage: 'svg', prep: async (s) => { await s.press('Level-order'); await s.next(5) } },
  bst: { stage: 'svg', prep: async (s) => { await s.press('Search'); await s.next(2) } },
  'balanced-trees': { stage: ':scope > :first-child > :first-child svg', prep: (s) => s.next(7) },
  heaps: { stage: 'svg', prep: async (s) => { await s.press('Insert'); await s.next(2) } },
  tries: { stage: 'svg', zoom: 1.55, at: [0.5, 0.31] },
  'segment-trees': { stage: 'svg', prep: async (s) => { await s.press('Query'); await s.next(5) } },
  'fenwick-trees': { stage: 'svg', prep: async (s) => { await s.press('Prefix Sum'); await s.next(2) } },
  dsu: { stage: 'svg', prep: async (s) => { await s.press('Union'); await s.next(3) } },
  mst: { stage: 'svg', prep: (s) => s.next(8) },
  'divide-conquer': { stage: ':scope > :first-child > :first-child svg', prep: (s) => s.next(34) },
  sorting: { hide: ':scope > :nth-child(5)', prep: async (s) => { await s.fill('Numbers', 64); /* a new row starts a new race */ await s.freezeWhen(() => +/Bubble[^]*?(\d+) compared/.exec(document.querySelector('.topic-viz').textContent)?.[1] >= 150); await s.wait(2500) } },
  searching: { stage: 'panel', width: 480, prep: async (s) => { await s.fill('Numbers', 14); await s.next(2) } },
  sieve: { width: 330, prep: async (s) => { await s.fill('Numbers up to', 60); await s.next(40) } },
  kmp: { prep: async (s) => { await s.fill('Look in', 'ababcababab'); await s.next(9) } },
  'greedy-intervals': { stage: 'svg', prep: (s) => s.next(9) },
  'greedy-knapsack': { stage: 'svg', prep: (s) => s.next(5) },
  'dp-knapsack': { prep: (s) => s.next(44) },
  'dp-lcs': { prep: async (s) => { await s.fill('First word', 'AGCATG'); await s.fill('Second word', 'GACTAGC'); await s.next(38) } },
  'dp-lis': { stage: ':scope > :first-child > :last-child > :nth-child(2)', prep: (s) => s.next(8) },
  'convex-hull': { stage: 'svg', prep: (s) => s.next(44) },
  'graph-traversal': { stage: 'svg', prep: (s) => s.next(7) },
  'floyd-warshall': { prep: (s) => s.next(3) },
  'dijkstra-bellman': { stage: 'svg', prep: (s) => s.next(5) },
  'topological-sort': { stage: 'svg', prep: (s) => s.next(8) },
}

// Sample content for pages that list somebody's own videos: clips of /lab and
// shots of the home film, so nothing private can end up on a picture.
const LAB = (id) => ({ url: `/shots/cards/lab/${id}.webm`, poster: `/shots/cards/lab/${id}-800.webp`, posterUrl: `/shots/cards/lab/${id}-800.webp` })
const FILM = (n) => ({ url: `/shots/hero-frames/frame_${n}.webp`, poster: `/shots/hero-frames/frame_${n}.webp`, posterUrl: `/shots/hero-frames/frame_${n}.webp` })
// Clips the models of /ai/video made for its showreel.
const CLIP = (id) => ({ url: `/shots/media/showreel/${id}.webm`, poster: `/shots/media/showreel/${id}.webp` })
// The graphics card at my desk is switched on, as on most days.
const DESK = { '/api/ai-video/providers': { status: true, data: { workerOnline: false, workers: { worker: { online: false }, local: { online: true, lastSeenAt: new Date().toISOString(), workerId: 'local' } } } } }
const day = (n) => new Date(Date.UTC(2026, 11, n, 9)).toISOString()
const mb = (n) => Math.round(n * 1024 * 1024)

/** A page of /codex without the frame around the game. */
export const STAGE_ONLY = '.game-bar, .game-rail, .game-foot, .game-touch, .lr-dock, .tool-dock { display: none !important } .game-shell { height: 100vh } .game-body { display: block; padding: 0 } .game-stage { height: 100vh; border-radius: 0; box-shadow: none } #back-to-top, [data-app-dock] { display: none !important }'

/**
 * By slug of a page that opens empty.
 *   answers   replies of the backend, by the end of the request's path. Paths
 *             under /shots/ are files of public/.
 *   scroll    how far the clip scrolls, 300 px if not said
 */
export const PAGE_SHOTS = {
  contact: { scroll: 0 }, // the address below the form stays out of the clip
  machine: { answers: DESK, prep: async (s) => { await s.page.waitForSelector('.mc[data-ready]'); await s.press('Hold to power up'); await s.wait(4500) } },
  lodge: { scroll: 2600 }, // through the glass, into the lounge
  montage: {
    prep: async ({ page, wait }) => {
      const editor = page.frameLocator('iframe')
      await editor.getByText('Horizontal', { exact: true }).first().click()
      await editor.getByText('Skip Tour').click()
      const clips = ['fractal', 'particles', 'holographic']
      await editor.locator('input[type=file]').first().setInputFiles(clips.map((id) => `public/cards/lab/${id}.webm`))
      for (const id of clips) {
        await editor.locator(`[draggable=true]:has(img[alt="${id}.webm"])`).dblclick()
        await wait(700)
        const size = editor.getByText('Match Video', { exact: true })
        if (await size.count()) await size.click()
        await wait(500)
      }
      for (let i = 0; i < 2; i++) await editor.locator('[title^="Zoom in"], [aria-label^="Zoom in"]').last().click({ timeout: 4000 })
      await page.mouse.move(2, 2)
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
      await wait(1500)
    },
  },
  archive: {
    answers: {
      '/api/editor/renders': { data: [
        { id: 'a', projectTitle: 'Home film', format: 'mp4', height: 1080, durationSec: 24, bytes: mb(18.4), ...FILM('0075') },
        { id: 'b', projectTitle: 'Solar system, first cut', format: 'mp4', height: 1080, durationSec: 41, bytes: mb(26.1), ...LAB('solar') },
        { id: 'c', projectTitle: 'Matrix rain', format: 'webm', height: 720, durationSec: 12, bytes: mb(6.8), ...LAB('matrix') },
      ].map((r) => ({ ...r, status: 'done' })) },
      '/api/edit/list': { data: { items: [
        { id: 'd', title: 'Fractal zoom', aspectRatio: '16:9', durationSec: 20, bytes: mb(11.3), createdAt: day(18), ...LAB('fractal') },
        { id: 'e', title: 'Particles, slow', aspectRatio: '16:9', durationSec: 15, bytes: mb(9.7), createdAt: day(16), ...LAB('particles') },
        { id: 'f', title: 'Warp jump', aspectRatio: '16:9', durationSec: 8, bytes: mb(4.2), createdAt: day(11), ...LAB('warp') },
      ] } },
    },
  },
  'ai-video': { answers: { ...DESK, '/api/ai-video/today': { status: true, data: null } }, prep: async (s) => { await s.press('Use this prompt'); await s.wait(700) } },
  'ai-video-tab-cinema': { answers: DESK, prep: async (s) => { await s.write('A samurai walks through a misty bamboo forest at dawn and finds an abandoned shrine'); await s.wait(400) } },
  realism: { answers: DESK, prep: async (s) => { await s.write('A samurai waits in front of the shrine gate. The first light comes through the bamboo.'); await s.wait(400) } },
  lipsync: { answers: DESK },
  // The board alone, with a solution of level 8 in it and the rider on his way
  // round the loop. The clip begins at the ramp.
  'codex-line-rider': {
    prep: async ({ page, wait }) => {
      await page.evaluate((progress) => localStorage.setItem('linerider-levels', JSON.stringify(progress)), { open: 8, last: 7, stars: {}, tracks: { 7: solve(LEVELS[7]) } })
      await page.reload()
      await page.addStyleTag({ content: STAGE_ONLY })
      await page.waitForSelector('.lr-board canvas')
      await wait(1200)
      await page.keyboard.press('Space')
      if (page.viewportSize().width === 1600) await wait(2150)
    },
  },
  showreel: { answers: DESK },
  'realism-library': {
    answers: {
      '/api/realism/list': { data: { items: [
        ['samurai-turn', 'He turns around in the mist', 7.9], ['wolves', 'The pack at first light', 8.4], ['neon', 'Rain on the neon street', 9.1],
        ['surfer', 'Evening on the water', 8.8], ['forest', 'Bamboo after the rain', 7.2], ['samurai-walk', 'Towards the shrine', 8.1],
      ].map(([id, title, size], i) => ({ id, title, bytes: mb(size), createdAt: day(20 - i), ...CLIP(id) })) } },
    },
  },
}

/** Answers the page's requests from `answers`, before it is opened. */
export async function mock(page, answers) {
  const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
  await page.route((url) => url.pathname.startsWith('/shots/'), (r) => r.fulfill({ path: `public${new URL(r.request().url()).pathname.slice(6)}`, headers }))
  for (const [end, body] of Object.entries(answers)) {
    await page.route((url) => url.pathname.endsWith(end), (r) => (r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers }) : r.fulfill({ json: body, headers })))
  }
}

/** Helpers for `prep`. Clicks go to the element itself, so no pointer is on the picture. */
export function hands(page, scope = 'main, #root') {
  const press = (name, n = 0) => page.evaluate(([text, i, root]) => {
    const all = [...new Set([...document.querySelectorAll(root)].flatMap((r) => [...r.querySelectorAll('button, [role=tab]')]))]
    const hit = all.filter((b) => (b.getAttribute('aria-label') || b.textContent).trim() === text)[i]
    if (!hit) throw new Error(`no button "${text}"`)
    if (hit.disabled) return false
    hit.click()
    return true
  }, [name, n, scope])
  return {
    page,
    press,
    // Into the first large text field.
    write: (text) => page.evaluate((v) => {
      const field = document.querySelector('main textarea, #root textarea')
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set.call(field, v)
      field.dispatchEvent(new Event('input', { bubbles: true }))
    }, text),
    wait: (ms) => page.waitForTimeout(ms),
    freezeWhen: (test) => page.evaluate((text) => {
      const reached = new Function(`return (${text})()`)
      const draw = window.requestAnimationFrame.bind(window)
      let still = false
      window.requestAnimationFrame = (fn) => draw((t) => { if (!(still ||= reached())) fn(t) })
    }, test.toString()),
    next: async (n = 1) => { for (let i = 0; i < n; i++) { if (!(await press('Step forward'))) break; await page.waitForTimeout(40) } },
    fill: async (name, value) => {
      await page.evaluate(([text, v]) => {
        const field = [...document.querySelectorAll('input, textarea')].find((f) => f.getAttribute('aria-label') === text)
        if (!field) throw new Error(`no field "${text}"`)
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set.call(field, v)
        field.dispatchEvent(new Event('input', { bubbles: true }))
      }, [name, String(value)])
      await page.waitForTimeout(60)
    },
  }
}

/** Runs in the page: leaves the drawing alone on the picture, centred and as large as fits. */
export async function frameDrawing({ stage, hide, width, zoom = 1, at = [0.5, 0.5] }) {
  await document.fonts.load('12px "Geist Mono"')
  const panel = document.querySelector('section[aria-label="Interactive visualiser"] > *')
  const el = stage === 'panel' ? panel : stage ? panel.querySelector(stage) : panel.firstElementChild
  width ??= el.getBoundingClientRect().width
  for (let a = el.parentElement; a; a = a.parentElement) {
    for (const [k, v] of [['transform', 'none'], ['filter', 'none'], ['backdrop-filter', 'none'], ['contain', 'none'], ['will-change', 'auto'], ['perspective', 'none'], ['overflow', 'visible']]) a.style.setProperty(k, v, 'important')
  }
  el.setAttribute('data-shot', '')
  const rules = document.createElement('style')
  rules.textContent = `
    html, body { overflow: hidden !important; background: rgb(var(--surface-1-c)) !important }
    body *, body *::before, body *::after { visibility: hidden !important }
    [data-shot], [data-shot] *, [data-shot]::before, [data-shot] *::before, [data-shot] *::after { visibility: visible !important }
    [data-shot] { position: fixed !important; left: 0 !important; top: 0 !important; width: ${width}px !important; max-width: none !important; margin: 0 !important; transform-origin: 0 0 !important; transform: none !important; background: none !important; border-color: transparent !important; box-shadow: none !important; overflow: visible !important }`
  document.head.append(rules)
  if (hide) for (const e of el.querySelectorAll(hide)) e.style.setProperty('display', 'none', 'important')

  // What is painted: shapes and words of an SVG, boxes and words of HTML.
  const clear = (c) => c === 'none' || c === 'transparent' || /, 0\)$|\/ 0\)$/.test(c)
  const painted = (e) => {
    const c = getComputedStyle(e)
    if (c.opacity === '0' || c.display === 'none') return []
    if (e instanceof SVGElement) return /^(circle|rect|line|path|polygon|polyline|text|ellipse)$/.test(e.tagName) && !(clear(c.fill) && clear(c.stroke)) && !e.closest('defs') ? [e.getBoundingClientRect()] : []
    if (!clear(c.backgroundColor) || (parseFloat(c.borderTopWidth) > 0 && !clear(c.borderTopColor))) return [e.getBoundingClientRect()]
    return [...e.childNodes].filter((n) => n.nodeType === 3 && n.data.trim()).map((n) => {
      const words = document.createRange()
      words.selectNodeContents(n)
      return words.getBoundingClientRect()
    })
  }
  let [x1, y1, x2, y2] = [1e9, 1e9, -1e9, -1e9]
  for (const b of [...el.querySelectorAll('*')].flatMap(painted)) {
    if (!b.width && !b.height) continue
    x1 = Math.min(x1, b.left); y1 = Math.min(y1, b.top); x2 = Math.max(x2, b.right); y2 = Math.max(y2, b.bottom)
  }
  const [w, h] = [x2 - x1, y2 - y1]
  const k = Math.min((innerWidth * 0.88) / w, (innerHeight * 0.84) / h) * zoom
  el.style.setProperty('transform', `translate(${innerWidth / 2 - k * (x1 + w * at[0])}px, ${innerHeight / 2 - k * (y1 + h * at[1])}px) scale(${k})`, 'important')
  return { w: Math.round(w), h: Math.round(h), k: +k.toFixed(2) }
}
