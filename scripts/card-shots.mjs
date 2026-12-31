// What to capture for each card. Engine and options: capture-cards.mjs.
//
//   url, stage   page, and the element that fills the 16:9 picture
//   view         CSS size of the stage: small means the content looks big
//   css          extra rules, mostly to hide controls
//   sharp        draw 2D canvases at this multiple (see sharpCanvas)
//   prep(s)      get it going; s = { click, fill, slide, move, press, wait, page }
//   clip         hover loop: secs, fade (seconds of crossfade), still (second
//                of the clip used as the picture), step(s, frame), crf

import { creatureSvg, hand, portal } from './card-drawings.mjs'

const TAU = Math.PI * 2
const BASE = process.env.BASE || 'http://localhost:3190'
const mod = (id, rest) => [id, { url: `/${id}`, root: 'main', view: [720, 405], settle: 5000, ...rest }]
const photo = (id, url, crop) => [id, { photo: url, crop, quality: 62 }]
const drawing = (id, html) => [id, { html, root: 'body', stage: '> *', bare: true, view: [800, 450] }]
const nasa = (n, size) => `https://images-assets.nasa.gov/image/${n}/${n}~${size}.jpg`
const commons = (file) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=1920`
const OWL = nasa('KSC-00padig007', 'medium')
// The flat Earth of the science pages (WorldMap.jsx), filling the frame from side to side
const map = (left) => ({ stage: 'div:has(> svg[viewBox="0 0 360 142"])', css: `[data-shot] { aspect-ratio: auto !important; width: 142.7vw !important; left: ${-42.7 * left}vw !important }` })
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
// A drag that takes the photo spiral on by its eleven pictures in 80 frames. It is only turned then, so the drag
// turns it the rest of the way round, and the last frame meets the first. 14 pictures in a turn, stage 960 x 540
const lean = Math.atan(1.25 / 14)
const spiral = (i) => {
  const a = i / 80 * TAU * (1 - 11 / 14 * Math.cos(lean) ** 2)
  const far = 1 / (1 / 180 - i / 80 * 11 * TAU * Math.sin(lean) * Math.cos(lean) / (14 * 0.9 * 528))
  return [0.5 + far * Math.cos(a) / 960, 0.5 + far * Math.sin(a) / 540]
}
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
  lab('aurora', { stage: '.lab-sky', prep: async (s) => { await s.seek(217000); await s.wait(200) }, clip: { secs: 5, fade: 1 } }),
  lab('morphing', { view: [640, 360], stage: '.lab-blob', css: '[data-shot] > span { display: none }', prep: (s) => s.wait(1500), clip: { secs: 4, fade: 0.6, step: (s, i) => s.move(...ring(i, 80, 0.25)) } }),
  lab('marquee', { view: [560, 315], prep: (s) => s.wait(1000), clip: { secs: 4, fade: 0.4 } }),
  lab('textanim', { view: [560, 315], stage: '.lab-words', css: '[data-shot] > div { flex-wrap: nowrap }', prep: async (s) => { await s.click('Rainbow'); await s.wait(1500) }, clip: { secs: 3, fade: 0.4 } }),
  lab('neon', { view: [640, 360], stage: '.lab-neon', css: '[data-shot] > p { zoom: 1.5 } [data-shot] > i { display: none }', prep: (s) => s.wait(4200), clip: { secs: 3, fade: 0.3 } }),
  lab('wave', { view: [640, 360], sharp: 2, stage: 'canvas', css: COVER, prep: async (s) => { await s.click('Sunset'); await s.wait(1000) }, clip: { secs: 3, fade: 0.4 } }),

  // Effects
  lab('warp', { view: [256, 144], sharp: 6, css: CANVAS_ONLY, prep: async (s) => { await s.click('Engage'); await s.wait(2500) }, clip: { secs: 3, fade: 0.3, still: 'busiest' } }),
  lab('neural', { view: [880, 495], sharp: 2, css: CANVAS_ONLY, prep: async (s) => { await s.wait(2500); await s.move(0.62, 0.5); await s.wait(700) }, clip: { secs: 4, fade: 0.4, step: (s, i) => s.move(...ring(i, 80, 0.12)) } }),
  lab('particles', { view: [640, 360], sharp: 2, stage: 'canvas', css: COVER, prep: async (s) => { await s.click('Trail'); for (let i = 0; i < 70; i++) { await s.move(...eight(i, 70)); await s.wait(DT) } }, clip: { secs: 3.5, fade: 0.4, step: (s, i) => s.move(...eight(i, 70)) } }),
  lab('glitch', { view: [480, 270], quality: 80, sharp: 2, stage: 'canvas', css: COVER, prep: async (s) => { await s.slide('Damage', 100); await s.slide('Size', 96); await s.wait(500) }, clip: { secs: 4, still: 'busiest' } }),
  lab('matrix', { view: [560, 315], sharp: 2, css: CANVAS_ONLY, quality: 58, prep: (s) => s.wait(5000), clip: { secs: 3, fade: 0.3, crf: 50 } }),
  // Seahorse valley, one zoom step every 0.8 s
  lab('fractal', { stage: 'canvas', css: COVER, clip: { secs: 5, still: 4, step: async (s, i) => { if (i % 16 === 12 && i < 80) await s.press(...(i === 12 ? [0.5018, 0.5527] : [0.5, 0.5])) } } }),
  lab('holographic', { view: [960, 540], css: '[data-shot] { padding: 0 !important }', prep: async (s) => { await s.move(0.61, 0.3); await s.wait(600) }, clip: { secs: 3, step: (s, i) => s.move(...ring(i, 60, 0.12, 0.3)) } }),
  lab('liquid-glass', { view: [720, 405], bare: true, cursor: true, stage: '.lab-glass', css: '[data-shot] p { display: none } [data-shot] { border-radius: 0 !important }', prep: async (s) => { await s.move(0.5, 0.4); await s.page.mouse.down(); await s.wait(300) }, clip: { secs: 5, step: (s, i) => s.move(...ring(i, 100, 0.18, 0.12)) } }),
  lab('scroll-reveal', { view: [640, 360], stage: '.lab-reveal', css: '[data-shot] { border-radius: 0 !important; scrollbar-width: none }', prep: (s) => s.wait(1500), clip: { secs: 6, fade: 0.4, still: 2.2, step: (s, i) => s.page.evaluate((far) => { const box = document.querySelector('.lab-reveal'); box.scrollTop = far * (box.scrollHeight - box.clientHeight) }, Math.min(1, i / 90)) } }),
  lab('flashlight', { view: [640, 360], bare: true, stage: '.lab-dark', css: '[data-shot] > button { display: none }', prep: async (s) => { await s.move(...eight(-6, 80)); await s.wait(700) }, clip: { secs: 4, fade: 0.4, step: (s, i) => s.move(...eight(i - 6, 80)) } }),
  lab('silk', { view: [960, 540], stage: 'canvas', css: COVER, prep: async (s) => { await s.wait(1000); for (let i = 0; i < 70; i++) { await s.move(...eight(i + 22, 70)); await s.wait(DT) } }, clip: { secs: 4, fade: 0.5, step: (s, i) => s.move(...eight(i + 22, 70)) } }),
  // The pieces fall in a layer of their own. Three cards, so the loop ends where it begins
  lab('shatter', { view: [960, 540], stage: '.lab-screen', cursor: true, init: (page) => page.addInitScript(() => localStorage.setItem('sid-hints', '{"lab-shatter":1}')), css: 'body > [inert] { z-index: 2147483500 !important } body > [inert], body > [inert] * { visibility: visible !important }', prep: async (s) => { await s.move(0.56, 0.36); await s.wait(300) }, clip: { secs: 4, still: 0.45, step: async (s, i) => { const n = [4, 30, 56].indexOf(i); if (n >= 0) await s.press(...[[0.56, 0.36], [0.44, 0.6], [0.53, 0.5]][n]) } } }),
  lab('photo-spiral', { view: [960, 540], stage: '.lab-screen', css: '[data-shot] > :not(:first-child) { display: none }', prep: async (s) => { await s.wait(1000); await s.move(...spiral(0)); await s.page.mouse.down() }, clip: { secs: 4, still: 0, step: (s, i) => s.move(...spiral(i)) } }),

  // Interactions
  lab('thinking-orbs', { view: [400, 225], stage: 'section[aria-label="Nine orb states"]', css: '[data-shot] { display: grid !important; grid-template-columns: repeat(3, auto) !important; place-content: space-evenly; gap: 14px 34px !important; font-size: 0 } [data-shot] > :nth-child(n+7), [data-shot] :not(canvas, :has(canvas)) { display: none !important } [data-shot] * { font-size: 0 !important } [data-shot] :has(canvas) { display: contents !important } [data-shot] canvas { zoom: 1.25 }', prep: async (s) => { await s.click('64 px'); await s.wait(1500) }, clip: { secs: 4, fade: 0.4 } }),
  lab('magnetic', { view: [560, 315], cursor: true, prep: async (s) => { await s.move(0.7, 0.66); await s.wait(800) }, clip: { secs: 3, step: (s, i) => s.move(...ring(i + 5, 60, 0.22, 0.24)) } }),
  lab('cube', { view: [768, 432], css: '[data-shot] > :first-child { scale: 0.78; margin: 0 !important } [data-shot] > :last-child { display: none }', prep: (s) => s.wait(2000), clip: { secs: 5, fade: 0.5 } }),
  lab('gradient', {
    stage: '.lab-shot',
    prep: async (s) => {
      await s.click('Conic'); await s.click('Add colour'); await s.click('Add colour'); await s.wait(100)
      for (const [i, c] of ['#6366f1', '#ec4899', '#f59e0b', '#22d3ee', '#6366f1'].entries()) await s.fill('input[type=color]', c, i)
      await s.wait(600)
    },
    clip: { secs: 4, step: (s, i) => s.slide('Starts at', Math.round(i / 80 * 360)) },
  }),
  // Three pairs of coloured shadows that circle the box
  lab('shadow', {
    view: [560, 315], stage: '.lab-shot',
    prep: async (s) => {
      for (let i = 0; i < 5; i++) { await s.click('Add'); await s.wait(DT) }
      await s.fill('input[type=color]', '#e8ebf7', 0); await s.fill('input[type=color]', '#ffffff', 1)
      await s.slide('Corners', 32)
      for (const [n, c] of ['#ec4899', '#22d3ee', '#8b5cf6', '#ec4899', '#22d3ee', '#8b5cf6'].entries()) {
        await s.click(`No. ${n + 1}`); await s.fill('input[type=color]', c, 2); await s.slide('Blur', n < 3 ? 50 : 20); await s.slide('Spread', 6)
      }
      await s.wait(400)
    },
    clip: {
      secs: 4,
      step: async (s, i) => {
        for (let n = 0; n < 6; n++) {
          const a = (i / 80 + (n % 3) / 3 + 0.6) * TAU
          await s.click(`No. ${n + 1}`)
          await s.slide('Sideways', Math.round(22 * Math.cos(a)))
          await s.slide('Down', Math.round(22 * Math.sin(a)))
        }
      },
    },
  }),

  // Simulations
  lab('solar', { seed: 5, view: [640, 360], stage: 'div:has(> canvas)', css: CANVAS_ONLY, prep: async (s) => { await s.click('Zoom in'); await s.click('Zoom in'); await s.wait(2000) }, clip: { secs: 5, fade: 0.5 } }),
  lab('gameoflife', { stage: 'canvas', css: `${COVER} [data-shot] { transform: scale(1.5) }`, prep: async (s) => { await s.slide('Speed', 100); await s.wait(700) }, clip: { secs: 4, fade: 0.3 } }),
  lab('gravity', { seed: 5, view: [480, 270], sharp: 2, stage: 'canvas', prep: async (s) => { for (const [x, y] of [[0.25, 0.65], [0.62, 0.3], [0.75, 0.4], [0.5, 0.75]]) await s.press(x, y); await s.wait(1800) }, clip: { secs: 5, fade: 0.4 } }),

  // Algorithms
  lab('sorting', { view: [640, 360], stage: '.lab-shot', css: '[data-shot] { padding: 24px 10px 0 !important; box-sizing: border-box }', prep: async (s) => { await s.click('Stop'); await s.wait(300); await s.click('Insertion'); await s.slide('Speed', 100); await s.wait(100); await s.click('Sort') }, clip: { secs: 5, still: 3, step: (s) => s.faster(90) } }),
  lab('pathfinding', {
    view: [640, 360], stage: '.cursor-crosshair',
    css: ':has([data-shot]) { background: #0a0a0e !important } [data-shot] { height: auto !important; top: 50% !important; bottom: auto !important; left: -4vw !important; width: 108vw !important; transform: translateY(-50%) }',
    prep: async (s) => {
      await s.click('Clear'); await s.wait(100)
      for (const [x, y1, y2] of [[0.24, 0.2, 0.72], [0.4, 0.38, 0.92], [0.56, 0.1, 0.64], [0.72, 0.36, 0.9]]) {
        await s.move(x, y1); await s.page.mouse.down()
        for (let y = y1; y < y2; y += 0.03) await s.move(x, y)
        await s.page.mouse.up()
      }
      await s.wait(100); await s.click('Find a way')
    },
    clip: { secs: 6, still: 5.9, step: (s) => s.faster(60) },
  }),
  lab('bst', {
    view: [640, 360], stage: 'svg[role=img]',
    prep: async (s) => { await s.fitSvg(34); await s.fill('input', 25); await s.wait(DT) },
    clip: { secs: 4, still: 2, step: async (s, i) => { if (i === 4) await s.click('Find') } },
  }),
  lab('graph', { view: [640, 360], stage: 'svg[role=img]', prep: async (s) => { await s.click('Start over'); await s.wait(100); await s.fitSvg(12) }, clip: { secs: 6, still: 3, step: async (s, i) => { if (i === 4) await s.click('Breadth first') } } }),
  lab('rbtree', {
    view: [640, 360], stage: 'svg[role=img]',
    prep: async (s) => { for (const v of [65, 80, 5, 35, 15]) { await s.fill('input', v); await s.wait(DT); await s.click('Insert'); await s.wait(2500) } await s.fitSvg(26) },
    clip: { secs: 5, still: 4.8, step: async (s, i) => { if (i === 4 || i === 44) { await s.fill('input', i === 4 ? 56 : 90); await s.wait(DT); await s.click('Insert') } } },
  }),
  lab('heap', { view: [640, 360], stage: 'svg[role=img]', prep: (s) => s.fitSvg(34), clip: { secs: 4, still: 0, step: async (s, i) => { if (i === 8) await s.click('Take the top') } } }),
  lab('dp', {
    view: [448, 252], stage: 'div:has(> table)',
    css: '[data-shot] { display: grid !important; place-items: center; padding: 6px 12px !important } [data-shot] table { min-width: 0 !important; max-width: 400px; border-spacing: 2px !important } [data-shot] :is(td, th) { height: 34px !important }',
    before: async (s) => { await s.click('Shared letters'); await s.page.waitForTimeout(200); await s.fill('input', 'SOLVE', 0); await s.fill('input', 'RESOLVED', 1); await s.page.waitForTimeout(200); await s.click('Compare') },
    prep: (s) => s.wait(100),
    clip: { secs: 6, still: 5.8 },
  }),

  // Games & data
  lab('tictactoe', { view: [480, 270], stage: '.lab-board', css: '[data-shot] { grid-template-columns: repeat(3, 76px) !important; place-content: center; gap: 8px !important }', clip: { secs: 5, still: 4.6, step: async (s, i) => { if (i % 22 === 6) await s.page.evaluate((n) => document.querySelectorAll('[data-shot] button')[n]?.click(), [0, 1, 8][(i - 6) / 22] ?? 0) } } }),
  lab('sql', { view: [640, 360], css: '[data-shot] { padding: 12px; box-sizing: border-box; background: #14141b !important } [data-shot] > :last-child, [data-shot] textarea + div, [data-shot] .mt-5 > :first-child:not(:only-child) { display: none !important } [data-shot] .mt-5 { margin-top: 12px !important }', clip: { secs: 5, still: 4.8, step: typeAndRun(SQL, 50) } }),
  lab('code', { view: [640, 360], css: '[data-shot] { padding: 14px; box-sizing: border-box; background: #14141b !important } [data-shot] > :first-child, [data-shot] p { display: none !important } [data-shot] > .grid { gap: 10px !important } [data-shot] textarea { height: 214px !important } [data-shot] .p-5 { min-height: 0 !important; padding: 10px 16px !important }', prep: (s) => s.click('Clear'), clip: { secs: 5, still: 4.8, step: typeAndRun(JS, 60) } }),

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
  mod('science/earth', { ...map(0), settle: 9000 }),
  mod('science/fireballs', { ...map(0.8), realTime: true, settle: 16000 }),
  photo('science/asteroids', nasa('PIA00069', 'orig'), [0.1, 0.19, 0.78]),
  // The whole Earth and no ISS: the card draws the pin at the live position, in
  // the same 800x450 frame (Science.jsx).
  drawing('science/satellites', `<div style="background:#04060d url(${BASE}/media/earth/night-2048.webp) center / 100% auto no-repeat; box-shadow: inset 0 -90px 60px -20px #04060d, inset 0 60px 40px -20px #04060d"></div>`),

  // Explore: the module itself where the content is free, own drawings or free
  // photos where it is not.
  mod('explore/pokedex', {
    view: [1100, 619], stage: 'section[aria-label="One Pokemon"]',
    // Our own creature with the numbers of the seventh one, and without a name
    init: async (page) => {
      await page.route('**/sprites/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: creatureSvg, headers: { 'access-control-allow-origin': '*' } }))
      await page.route(/pokemon.*[?&]id=\d+/, (r) => r.continue({ url: r.request().url().replace(/([?&]id=)\d+/, '$17') }))
    },
    css: '[data-shot] > .grid { height: 100% } [data-shot] :is(button, h2, p, span.absolute.select-none) { display: none !important } [data-shot] ul { margin: 0 !important } [data-shot] img { image-rendering: pixelated }',
    prep: (s) => s.wait(2500),
  }),
  drawing('explore/rickmorty', portal),
  drawing('explore/mtg', hand),
  photo('explore/launches', nasa('KSC-20250115-PH-FMX02_0001', 'large'), [0, 0.12, 1]),
  photo('explore/food', commons('Good Food Display - NCI Visuals Online.jpg'), [0, 0.08, 1]),
  photo('explore/dogs', commons('Ottawa dog (Unsplash).jpg'), [0, 0.1, 1]),
  mod('explore/memes', {
    view: [800, 450], stage: 'section[aria-label="Your meme"] canvas', css: '[data-shot] { object-fit: cover; max-height: none !important }',
    init: async (page) => {
      const owl = Buffer.from(await (await fetch(OWL)).arrayBuffer()).toString('base64')
      const body = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675"><image width="1200" height="675" preserveAspectRatio="xMidYMin slice" href="data:image/jpeg;base64,${owl}"/></svg>`
      await page.route('**/i.imgflip.com/**', (r) => r.fulfill({ body, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' } }))
    },
    before: async (s) => { const lines = 'section[aria-label="Your meme"] input'; await s.fill(lines, 'So you tested it', 0); await s.fill(lines, 'On your machine?', 1); await s.page.waitForTimeout(500) },
  }),
  mod('explore/countries', {
    view: [800, 450], stage: '[role=dialog] .flag-sea', root: 'body',
    before: async (s) => { await s.fill('main input[type=search], main form input', 'India', 0); await s.page.waitForTimeout(1500); await s.page.locator('main .glass-card[type=button]').first().click(); await s.page.waitForTimeout(2500) },
  }),
  mod('explore/quotes', {
    view: [800, 450], stage: 'section[aria-label="One quote"]', css: '[data-shot] > div { min-height: 100% !important } [data-shot] figure + div { display: none !important }',
    init: (page) => page.route('**/api/proxy/quotes**', (r) => r.fulfill({ json: QUOTES, headers: { 'access-control-allow-origin': '*' } })),
  }),
])
