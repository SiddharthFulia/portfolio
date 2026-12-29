// What to capture for each card. Engine and options: capture-cards.mjs.
//
//   url, stage   page, and the element that fills the 16:9 picture
//   view         CSS size of the stage: small means the content looks big
//   css          extra rules, mostly to hide controls
//   sharp        draw 2D canvases at this multiple (see sharpCanvas)
//   prep(s)      get it going; s = { click, fill, move, press, wait, page }
//   clip         hover loop: secs, fade (seconds of crossfade), still (second
//                of the clip used as the picture), step(s, frame), crf

import { creatureSvg, hand, portal } from './card-drawings.mjs'

const TAU = Math.PI * 2
const mod = (id, rest) => [id, { url: `/${id}`, root: 'main', view: [720, 405], settle: 5000, ...rest }]
const photo = (id, url, crop) => [id, { photo: url, crop, quality: 62 }]
const drawing = (id, html) => [id, { html, root: 'body', stage: '> *', bare: true, view: [800, 450] }]
const nasa = (n, size) => `https://images-assets.nasa.gov/image/${n}/${n}~${size}.jpg`
const commons = (file) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=1920`
const OWL = nasa('KSC-00padig007', 'medium')
const MAP = 'svg[viewBox="0 0 800 400"]'
const fillMap = (s) => s.page.evaluate(() => document.querySelector('[data-shot]').setAttribute('preserveAspectRatio', 'xMidYMid slice'))
const QUOTES = [
  ['The happiness of your life depends upon the quality of your thoughts.', 'Marcus Aurelius'],
  ['Luck is what happens when preparation meets opportunity.', 'Seneca'],
  ['Well begun is half done.', 'Aristotle'],
  ['It does not matter how slowly you go as long as you do not stop.', 'Confucius'],
  ['Nature does not hurry, yet everything is accomplished.', 'Lao Tzu'],
  ['The only true wisdom is in knowing you know nothing.', 'Socrates'],
].map(([q, a]) => ({ q, a }))
const lab = (id, rest) => [`lab/${id}`, { url: `/lab?exp=${id}`, root: '[data-theme=dark].p-4', stage: '> *', view: [800, 450], ...rest }]

const ring = (i, n, r, q = r) => [0.5 + r * Math.cos(i / n * TAU), 0.5 + q * Math.sin(i / n * TAU)]
const eight = (i, n) => [0.5 + 0.34 * Math.sin(i / n * TAU), 0.5 + 0.3 * Math.sin(i / n * TAU * 2)]
const DT = 50 // one frame, ms
const COVER = '[data-shot] { object-fit: cover }'
const CANVAS_ONLY = '[data-shot] > :not(canvas) { display: none !important }'
// Types a program a few characters per frame, then runs it.
const typeAndRun = (text, done) => async (s, i) => {
  if (i <= done) await s.fill('textarea', text.slice(0, Math.ceil(text.length * i / done)))
  if (i === done + 2) { await s.click('Run'); await s.page.waitForTimeout(400) }
}

const SQL = `SELECT department, AVG(salary) AS avg_salary,
       COUNT(*) AS headcount
FROM employees
GROUP BY department
ORDER BY avg_salary DESC LIMIT 3`
const JS = `// Fibonacci, with a memo
const memo = {}
const fib = (n) =>
  n < 2 ? n : (memo[n] ??= fib(n - 1) + fib(n - 2))

const first = [...Array(12).keys()].map(fib)
console.log('first 12', first)
console.log('fib(50) =', fib(50))`

export const SHOTS = Object.fromEntries([
  // Motion
  // 217 s in, the green band is at its brightest and the others are low
  lab('aurora', { prep: async (s) => { await s.seek(217000); await s.wait(200) }, clip: { secs: 5, fade: 1 } }),
  lab('morphing', { view: [640, 360], css: '[data-shot] > span { display: none }', prep: (s) => s.wait(1500), clip: { secs: 4, fade: 0.6, step: (s, i) => s.move(...ring(i, 80, 0.25)) } }),
  lab('marquee', { view: [560, 315], css: '[data-shot] h3 { display: none }', prep: (s) => s.wait(1000), clip: { secs: 4, fade: 0.4 } }),
  lab('textanim', { view: [560, 315], stage: '.min-h-\\[140px\\]', css: '[data-shot] > div { zoom: 2.5; flex-wrap: nowrap }', prep: async (s) => { await s.click('Rainbow'); await s.wait(1500) }, clip: { secs: 3, fade: 0.4 } }),
  lab('neon', { view: [640, 360], css: '[data-shot] { background-color: #1a1210 !important } [data-shot] > div { zoom: 1.7 } [data-shot] > div[style*="width: 6px"] { display: none }', prep: (s) => s.wait(4200), clip: { secs: 3, fade: 0.3 } }),
  lab('wave', { view: [640, 360], sharp: 2, stage: 'canvas', css: COVER, prep: async (s) => { await s.click('Sunset'); await s.wait(1000) }, clip: { secs: 3, fade: 0.4 } }),

  // Effects
  lab('warp', { view: [256, 144], sharp: 6, css: CANVAS_ONLY, prep: async (s) => { await s.click('🚀 Engage'); await s.wait(2500) }, clip: { secs: 3, fade: 0.3, still: 'busiest' } }),
  lab('neural', { view: [880, 495], sharp: 2, css: CANVAS_ONLY, prep: async (s) => { await s.wait(2500); await s.move(0.62, 0.5); await s.wait(700) }, clip: { secs: 4, fade: 0.4, step: (s, i) => s.move(...ring(i, 80, 0.12)) } }),
  lab('particles', { view: [640, 360], sharp: 2, stage: 'canvas', css: COVER, prep: async (s) => { await s.click('Trail'); for (let i = 0; i < 70; i++) { await s.move(...eight(i, 70)); await s.wait(DT) } }, clip: { secs: 3.5, fade: 0.4, step: (s, i) => s.move(...eight(i, 70)) } }),
  lab('glitch', { view: [480, 270], quality: 80, sharp: 2, stage: 'canvas', css: COVER, prep: async (s) => { await s.fill('input[type=range]', 100, 0); await s.fill('input[type=range]', 96, 1); await s.wait(500) }, clip: { secs: 4, still: 'busiest' } }),
  lab('matrix', { view: [560, 315], sharp: 2, css: CANVAS_ONLY, quality: 58, prep: (s) => s.wait(5000), clip: { secs: 3, fade: 0.3, crf: 50 } }),
  // Seahorse valley, one zoom step every 0.8 s
  lab('fractal', { stage: 'canvas', css: COVER, clip: { secs: 5, still: 4, step: async (s, i) => { if (i % 16 === 12 && i < 80) await s.press(...(i === 12 ? [0.5018, 0.5527] : [0.5, 0.5])) } } }),
  lab('holographic', { view: [832, 468], css: '[data-shot] { padding: 0 !important }', prep: async (s) => { await s.move(0.61, 0.3); await s.wait(600) }, clip: { secs: 3, step: (s, i) => s.move(...ring(i, 60, 0.12, 0.3)) } }),

  // Interactions
  lab('thinking-orbs', { view: [400, 225], stage: 'section[aria-label="Nine orb states"]', css: '[data-shot] { display: grid !important; grid-template-columns: repeat(3, auto) !important; place-content: space-evenly; gap: 14px 34px !important; font-size: 0 } [data-shot] > :nth-child(n+7), [data-shot] :not(canvas, :has(canvas)) { display: none !important } [data-shot] * { font-size: 0 !important } [data-shot] :has(canvas) { display: contents !important } [data-shot] canvas { zoom: 1.25 }', prep: async (s) => { await s.page.evaluate(() => [...document.querySelectorAll('.ant-segmented-item')].find((e) => e.textContent.includes('64 only')).click()); await s.wait(1500) }, clip: { secs: 4, fade: 0.4 } }),
  lab('magnetic', { view: [400, 225], cursor: true, prep: async (s) => { await s.move(0.7, 0.66); await s.wait(800) }, clip: { secs: 3, step: (s, i) => s.move(...ring(i + 5, 60, 0.22, 0.24)) } }),
  lab('cube', { view: [768, 432], css: '[data-shot] { padding-top: 34px !important; box-sizing: border-box } [data-shot] p { display: none }', prep: (s) => s.wait(2000), clip: { secs: 5, fade: 0.5 } }),
  lab('gradient', {
    stage: '.h-56',
    prep: async (s) => {
      await s.click('Conic'); await s.click('+ Add Color'); await s.click('+ Add Color'); await s.wait(100)
      for (const [i, c] of ['#6366f1', '#ec4899', '#f59e0b', '#22d3ee', '#6366f1'].entries()) await s.fill('input[type=color]', c, i)
      await s.wait(600)
    },
    clip: { secs: 4, step: (s, i) => s.fill('input[type=range]', Math.round(i / 80 * 360)) },
  }),
  // Three pairs of coloured shadows that circle the box
  lab('shadow', {
    view: [560, 315], stage: '.h-64', css: '[data-shot] { border: 0 !important } [data-shot] span { display: none }',
    prep: async (s) => {
      for (let i = 0; i < 5; i++) { await s.click('+ Add Layer'); await s.wait(DT) }
      for (const [i, c] of ['#e8ebf7', '#ffffff', '#ec4899', '#22d3ee', '#8b5cf6', '#ec4899', '#22d3ee', '#8b5cf6'].entries()) await s.fill('input[type=color]', c, i)
      await s.fill('input[type=range]', 32, 0)
      for (let n = 0; n < 6; n++) { await s.fill('input[type=range]', n < 3 ? 50 : 20, n * 4 + 4); await s.fill('input[type=range]', 6, n * 4 + 5) }
      await s.wait(400)
    },
    clip: {
      secs: 4,
      step: async (s, i) => {
        for (let n = 0; n < 6; n++) {
          const a = (i / 80 + (n % 3) / 3 + 0.6) * TAU
          await s.fill('input[type=range]', Math.round(22 * Math.cos(a)), n * 4 + 2)
          await s.fill('input[type=range]', Math.round(22 * Math.sin(a)), n * 4 + 3)
        }
      },
    },
  }),

  // Simulations
  lab('solar', { seed: 5, view: [640, 360], stage: 'div:has(> canvas)', css: CANVAS_ONLY, prep: async (s) => { await s.click('Zoom in'); await s.click('Zoom in'); await s.wait(2000) }, clip: { secs: 5, fade: 0.5 } }),
  lab('gameoflife', { stage: 'canvas', css: `${COVER} [data-shot] { transform: scale(1.5) }`, prep: async (s) => { await s.fill('input[type=range]', 100); await s.click('▶ Play'); await s.wait(700) }, clip: { secs: 4, fade: 0.3 } }),
  lab('gravity', { seed: 5, view: [480, 270], sharp: 2, stage: 'canvas', prep: async (s) => { for (const [x, y] of [[0.25, 0.65], [0.62, 0.3], [0.75, 0.4], [0.5, 0.75]]) await s.press(x, y); await s.wait(1800) }, clip: { secs: 5, fade: 0.4 } }),

  // Algorithms
  lab('sorting', { view: [640, 360], stage: '.items-end.gap-px', css: '[data-shot] { padding: 24px 0 0 !important; box-sizing: border-box; gap: 2px !important }', prep: async (s) => { await s.click('Insertion'); await s.fill('input[type=range]', 100); await s.wait(100); await s.click('▶ Sort') }, clip: { secs: 5, still: 3, step: (s) => s.faster(90) } }),
  lab('pathfinding', {
    view: [640, 360], stage: '.cursor-crosshair',
    css: ':has([data-shot]) { background: #111827 !important } [data-shot] { height: auto !important; top: 50% !important; bottom: auto !important; left: -4vw !important; width: 108vw !important; transform: translateY(-50%) }',
    prep: async (s) => {
      for (const [x, y1, y2] of [[0.24, 0.2, 0.72], [0.4, 0.38, 0.92], [0.56, 0.1, 0.64], [0.72, 0.36, 0.9]]) {
        await s.move(x, y1); await s.page.mouse.down()
        for (let y = y1; y < y2; y += 0.03) await s.move(x, y)
        await s.page.mouse.up()
      }
      await s.wait(100); await s.click('▶ Visualize')
    },
    clip: { secs: 6, still: 5.9, step: (s) => s.faster(60) },
  }),
  lab('bst', {
    view: [640, 360], stage: 'svg[viewBox^="0 0"]',
    prep: async (s) => { await s.fitSvg(34); await s.fill('input', 25); await s.wait(DT) },
    clip: { secs: 4, still: 2, step: async (s, i) => { if (i === 4) await s.click('Search') } },
  }),
  lab('graph', { view: [640, 360], stage: 'svg[viewBox^="0 0"]', prep: (s) => s.fitSvg(24), clip: { secs: 6, still: 3, step: async (s, i) => { if (i === 4) await s.click('BFS') } } }),
  lab('rbtree', {
    view: [640, 360], stage: 'svg[viewBox^="0 0"]',
    prep: async (s) => { for (const v of [50, 25, 75, 12, 37, 62, 87, 6, 18, 31, 43, 93]) { await s.fill('input', v); await s.wait(DT); await s.click('Insert'); await s.wait(2500) } await s.fitSvg(26) },
    clip: { secs: 5, still: 4.8, step: async (s, i) => { if (i === 4 || i === 44) { await s.fill('input', i === 4 ? 56 : 68); await s.wait(DT); await s.click('Insert') } } },
  }),
  lab('heap', { view: [640, 360], stage: 'svg[viewBox^="0 0"]', prep: (s) => s.fitSvg(34), clip: { secs: 4, still: 0, step: async (s, i) => { if (i === 8) await s.click('Extract') } } }),
  lab('dp', {
    view: [448, 252], stage: 'table',
    css: '[data-shot] { display: flex !important; flex-direction: column; align-items: center; justify-content: center }',
    before: async (s) => { await s.click('LCS'); await s.page.waitForTimeout(200); await s.fill('input', 'SOLVE', 0); await s.fill('input', 'RESOLVED', 1); await s.page.waitForTimeout(100); await s.click('Compute') },
    prep: (s) => s.wait(100),
    clip: { secs: 6, still: 5.8 },
  }),

  // Games & data
  lab('tictactoe', { view: [480, 270], stage: '.flex-shrink-0', css: '[data-shot] { flex-direction: row !important; justify-content: center; gap: 48px !important } [data-shot] > :first-child, [data-shot] > button { display: none } [data-shot] > :last-child { flex-direction: column; gap: 14px !important }', clip: { secs: 5, still: 4.6, step: async (s, i) => { if (i % 22 === 6) await s.page.evaluate((n) => document.querySelectorAll('[data-shot] .grid button')[n]?.click(), [0, 1, 8][(i - 6) / 22] ?? 0) } } }),
  lab('sql', { view: [576, 324], css: '[data-shot] > div > :first-child:not(:last-child), [data-shot] .flex-wrap, [data-shot] textarea ~ div:not(:has(table)), [data-shot] .mb-2 { display: none !important }', clip: { secs: 5, still: 4.8, step: typeAndRun(SQL, 50) } }),
  lab('code', { view: [640, 360], css: '[data-shot] > .flex-wrap { display: none !important } [data-shot] textarea { min-height: 0 !important }', clip: { secs: 5, still: 4.8, step: typeAndRun(JS, 60) } }),

  // Science: the module's own map or chart, or a NASA photo (public domain).
  // Credits: src/data/cardPictures.js
  photo('science/apod', nasa('PIA15817', 'large'), [0.04, 0.24, 0.92]),
  photo('science/weather', nasa('GSFC_20171208_Archive_e001662', 'orig'), [0, 0, 1]),
  photo('science/tech', nasa('PIA04238', 'medium'), [0, 0.2, 1]),
  photo('science/mars', nasa('PIA19808', 'large'), [0.12, 0.17, 0.88]),
  mod('science/epic', { view: [800, 450], stage: 'img[src*="epic"]', css: '[data-shot] { object-fit: contain; background: #000; padding: 10px; box-sizing: border-box }', settle: 9000 }),
  mod('science/imagery', {
    view: [800, 450], stage: 'img[alt^="Landsat"]', css: '[data-shot] { object-fit: cover; object-position: 50% 30% }',
    before: async (s) => { await s.click('Fetch'); await s.page.waitForSelector('img[alt^="Landsat"]', { timeout: 40000 }); await s.page.waitForTimeout(1500) },
  }),
  // The default search, "nebula", without results that others hold rights in
  mod('science/media', {
    view: [960, 540], stage: '.columns-2', settle: 9000,
    css: '[data-shot] { columns: 4 !important; height: 170vh !important; padding: 10px; box-sizing: border-box }',
    init: (page) => page.route('**/api/proxy/images**', async (r) => {
      const res = await r.fetch()
      const json = await res.json()
      const list = (json.data || json).collection
      list.items = list.items.filter((i) => !/\b(ESA|ESO|NOAO|2MASS)\b|European/.test(JSON.stringify(i.data)))
      console.log('science/media shows', list.items.slice(0, 16).map((i) => i.data[0].nasa_id).join(', '))
      return r.fulfill({ response: res, json })
    }),
  }),
  mod('science/earth', { stage: MAP, prep: fillMap }),
  mod('science/fireballs', { stage: MAP, prep: fillMap }),
  photo('science/asteroids', nasa('PIA00069', 'orig'), [0.1, 0.19, 0.78]),
  // The module draws the ground track as it polls, so feed it one lap at once
  mod('science/satellites', {
    stage: MAP,
    init: async (page) => {
      let n = 0
      await page.route('**/api/proxy/iss', (r) => {
        const a = (n++ * 1.5 / 92.7 - 0.42) * TAU
        const lat = Math.asin(Math.sin(51.64 * TAU / 360) * Math.sin(a)) * 360 / TAU
        const lon = (Math.atan2(Math.cos(51.64 * TAU / 360) * Math.sin(a), Math.cos(a)) - a * 92.7 / 1436) * 360 / TAU
        return r.fulfill({ json: { iss_position: { latitude: String(lat), longitude: String(((lon + 190) % 360 + 540) % 360 - 180) } }, headers: { 'access-control-allow-origin': '*' } })
      })
    },
    prep: async (s) => { for (let i = 0; i < 56; i++) { await s.page.clock.fastForward(5000); await s.page.waitForTimeout(60) } await fillMap(s) },
  }),

  // Explore: the module itself where the content is free, own drawings or free
  // photos where it is not.
  mod('explore/pokedex', {
    view: [560, 315], stage: '.ant-modal .text-center', root: 'body',
    init: (page) => page.route('**/sprites/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: creatureSvg })),
    before: async (s) => { await s.page.locator('main .grid img').nth(6).click(); await s.page.waitForSelector('.ant-modal .ant-progress', { timeout: 20000 }); await s.page.waitForTimeout(1200) },
    css: `[data-shot] { display: grid !important; grid-template-columns: 210px 1fr; column-gap: 30px; align-content: center; padding: 0 36px }
      [data-shot] > img { grid-row: 1 / 4; width: 190px !important; height: 190px !important; margin: 0 !important; image-rendering: pixelated }
      [data-shot] > div:first-of-type, [data-shot] > h2, [data-shot] > .gap-8, [data-shot] > .text-left:last-child, [data-shot] h4 { display: none !important }
      [data-shot] > .gap-1\\.5 { justify-content: flex-start !important; padding-left: 62px } [data-shot] .space-y-2 { margin: 0 !important }`,
  }),
  drawing('explore/rickmorty', portal),
  drawing('explore/mtg', hand),
  photo('explore/launches', nasa('KSC-20250115-PH-FMX02_0001', 'large'), [0, 0.12, 1]),
  photo('explore/food', commons('Good Food Display - NCI Visuals Online.jpg'), [0, 0.08, 1]),
  photo('explore/dogs', commons('Ottawa dog (Unsplash).jpg'), [0, 0.1, 1]),
  mod('explore/memes', {
    view: [800, 450], stage: '.ant-modal canvas', root: 'body', css: '[data-shot] { object-fit: cover }',
    init: async (page) => {
      const owl = Buffer.from(await (await fetch(OWL)).arrayBuffer()).toString('base64')
      const body = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675"><image width="1200" height="675" preserveAspectRatio="xMidYMin slice" href="data:image/jpeg;base64,${owl}"/></svg>`
      await page.route('**/i.imgflip.com/**', (r) => r.fulfill({ body, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' } }))
    },
    before: async (s) => { await s.page.locator('main .grid img').first().evaluate((e) => e.click()); await s.page.waitForTimeout(1500); await s.fill('.ant-modal input', 'So you tested it', 0); await s.fill('.ant-modal input', 'On your machine?', 1); await s.page.waitForTimeout(500) },
  }),
  mod('explore/countries', {
    view: [640, 360], stage: '.grid', css: '[data-shot] { grid-template-columns: repeat(3, 1fr) !important; align-content: center; padding: 0 16px; box-sizing: border-box } [data-shot] > :nth-child(n+10) { display: none }',
    before: async (s) => { await s.page.locator('main .ant-select').nth(1).click(); await s.page.getByText('Population', { exact: false }).last().click(); await s.page.waitForTimeout(2500) },
    prep: (s) => s.move(0.001, 0.5),
  }),
  mod('explore/quotes', {
    view: [800, 450], stage: '.columns-1', css: '[data-shot] { columns: 3 !important; padding: 18px; box-sizing: border-box }',
    init: (page) => page.route('**/api/proxy/quotes**', (r) => r.fulfill({ json: QUOTES, headers: { 'access-control-allow-origin': '*' } })),
  }),
])
