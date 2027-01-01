// The design shelf. What a tool writes is put into an empty page of its own and compared
// with what the tool shows; numbers are compared with published ones, or with Chrome's.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { delta2000, readColor, contrast, difference, seenBy, toOklch, apca } from '../../src/tools/kits/design/color.js'
import { linearOf, spring, bezierAt } from '../../src/tools/kits/design/easing.js'
import { boundsOf, parsePath, smooth, split, toCurves, writePath } from '../../src/tools/kits/design/path.js'
import { PHONES } from '../../src/tools/kits/design/measures.js'
import { fluidCss } from '../../src/tools/kits/design/typesizes.js'

// ── Helpers ──────────────────────────────────────────────────
const code = async (page, tab) => { if (tab) await page.getByRole('tab', { name: tab, exact: true }).click(); return page.locator('.ds-code pre code').textContent() }
const field = (page, name) => page.locator('.tl-page').getByLabel(name, { exact: true })
const press = (page, name) => page.locator('.tl-page').getByRole('button', { name, exact: true }).click()
const preset = (page, name) => page.locator('.ds-presets').getByRole('button', { name, exact: true }).click()
const option = (page, name) => page.locator('.tl-choice').getByRole('radio', { name, exact: true }).click()
const says = async (page, pattern) => { await page.waitForTimeout(150); assert.match((await page.locator('.tl-page .tl-note[data-kind=error]').allInnerTexts()).join(' '), pattern) }
/** An empty page with this CSS and HTML in it. */
const empty = async (page, css, html, size = { width: 1366, height: 850 }) => { const p = await page.context().newPage(); await p.setViewportSize(size); await p.setContent(`<!doctype html><style>*{box-sizing:border-box}html{background:#fff}body{margin:0}</style><style>${css}</style>${html}`); return p }
const styles = (loc, props) => loc.evaluate((e, props) => { const s = getComputedStyle(e); return Object.fromEntries(props.map((p) => [p, s.getPropertyValue(p)])) }, props)
/** A picture of a page. Chrome now and then refuses one while other pages open beside it: then once more, in front. */
const shoot = async (p) => { for (let left = 4; ; left--) { try { return await p.screenshot() } catch (e) { if (!left || !/capture screenshot/.test(e.message)) throw e; await p.bringToFront?.(); await new Promise((f) => setTimeout(f, 250)) } } }
/** The CSS of the tool, in an empty page, makes the same style as the tool shows. */
async function same(page, css, sel, props, { html = `<div class="${sel.slice(1)}">Words</div>`, out = '[data-out]' } = {}) {
  const p = await empty(page, css, html)
  assert.deepEqual(await styles(p.locator(sel).first(), props), await styles(page.locator(out).first(), props))
  await p.close()
}
/** The stage as a picture without what only helps: handles, hints, dots behind it. Then the code of a tab in an empty page, at the same place. */
async function pasted(page, help, css, html, { most = 1.2, hide = '', back = '', out = '[data-out]' } = {}) {
  const calm = await page.addStyleTag({ content: `.ds-view, .ds-view * { transition: none !important } .ds-view { background: #fff !important; border-color: transparent !important; border-radius: 0 !important; box-shadow: none !important } .ds-view .ds-handle, .ds-hint, .ds-shown ${hide && `, ${hide}`} { visibility: hidden !important }` })
  const view = page.locator('.ds-view'), v = await view.boundingBox(), o = await page.locator(out).first().boundingBox(), size = { width: Math.round(v.width) - 4, height: Math.round(v.height) - 4 }
  await view.evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - 90, behavior: 'instant' })); await page.mouse.move(1, 1); await page.waitForTimeout(120)
  const now = await view.boundingBox(), a = await page.screenshot({ clip: { x: now.x + 2, y: now.y + 2, ...size } })
  const p = await empty(page, `body { ${back} } .put { position: absolute; left: ${o.x - v.x - 2}px; top: ${o.y - v.y - 2}px } ${css}`, `<div class="put" style="--w: ${o.width}px; --h: ${o.height}px">${html}</div>`, size), b = await shoot(p)
  await p.close(); await calm.evaluate((e) => e.remove())
  const far = await apart(help, a, b); assert.ok(far < most, `the code looks like the stage: ${far.toFixed(2)} apart`)
}
/** How far two pictures are apart on average, 0 to 255. */
async function apart(help, a, b) {
  const [x, y] = [await help.image(a), await help.image(b)]
  assert.deepEqual([x.width, x.height], [y.width, y.height])
  let sum = 0, n = 0
  for (let i = 2; i < x.height - 2; i += 5) for (let k = 2; k < x.width - 2; k += 5) { const p = x.at(k, i), q = y.at(k, i); sum += Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]); n += 3 }
  return sum / n
}
/** The colour Chrome makes of any CSS colour, 0 to 255. */
const chrome = (page, css) => page.evaluate((css) => { const x = new OffscreenCanvas(1, 1).getContext('2d'); if (!CSS.supports('color', css)) return null; x.fillStyle = css; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3) }, css)
const close = (a, b, by, what = '') => assert.ok(a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= by), `${what} ${a} is not ${b}`)
const bytes = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const key = async (loc, name, times = 1) => { await loc.focus(); for (let i = 0; i < times; i++) await loc.press(name) }
const pull = async (page, loc, dx, dy) => { await loc.scrollIntoViewIfNeeded(); const b = await loc.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx / 2, y + dy / 2); await page.mouse.move(x + dx, y + dy); await page.mouse.up() }
const rows = (page) => page.locator('.ds-rows li').evaluateAll((l) => Object.fromEntries(l.map((e) => [e.querySelector('span').innerText, e.querySelector('button span').innerText])))
const save = (page, help, kind) => help.save(page.getByRole('button', { name: `Download as ${kind}`, exact: true }))

const font = (name) => ({ name, mimeType: 'font/ttf', buffer: readFileSync(new URL(`../../node_modules/katex/dist/fonts/${name}`, import.meta.url)) })

// Paths with every kind of step, and the ways people shorten them
const WAYS = ['M10 10L90 10L90 90Z', 'm10,10 20,0 0,30-20,0z', 'M10 80C40 10 65 10 95 80S150 150 180 80', 'M10 80Q52.5 10 95 80T180 80T260 60', 'M10 10h40v30H20V5z', 'M6 10A6 4 10 1 0 14 10', 'M80 80A45 45 0 0 1 125 125L125 80Z', 'M10 50a5 5 0 0140 0a5 5 0 0040 0', 'M.5.5-1.5e1.25', 'M20 20c10-20 30-20 40 0s30 20 40 0M50 60l10 10 10-10z m5 5h10', 'M10 10L20 20ZL40 10', 'M10 10A0 5 0 0 1 50 50A2 2 0 0 1 50 50L60 10']
/** Length, frame and 21 places on a path, as Chrome sees it. */
const measured = (page, d) => page.evaluate((d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.append(p); document.body.append(s); const l = p.getTotalLength(), b = p.getBBox(), out = { l, box: [b.x, b.y, b.width, b.height], at: Array.from({ length: 21 }, (_, i) => { const q = p.getPointAtLength((l * i) / 20); return [q.x, q.y] }).flat() }; s.remove(); return out }, d)

// The 34 test pairs of Sharma, Wu and Dalal (2005) for CIEDE2000
const PAIRS = `50 2.6772 -79.7751 50 0 -82.7485 2.0425|50 3.1571 -77.2803 50 0 -82.7485 2.8615|50 2.8361 -74.02 50 0 -82.7485 3.4412|50 -1.3802 -84.2814 50 0 -82.7485 1|50 -1.1848 -84.8006 50 0 -82.7485 1|50 -0.9009 -85.5211 50 0 -82.7485 1|50 0 0 50 -1 2 2.3669|50 -1 2 50 0 0 2.3669|50 2.49 -0.001 50 -2.49 0.0009 7.1792|50 2.49 -0.001 50 -2.49 0.001 7.1792|50 2.49 -0.001 50 -2.49 0.0011 7.2195|50 2.49 -0.001 50 -2.49 0.0012 7.2195|50 -0.001 2.49 50 0.0009 -2.49 4.8045|50 -0.001 2.49 50 0.001 -2.49 4.8045|50 -0.001 2.49 50 0.0011 -2.49 4.7461|50 2.5 0 50 0 -2.5 4.3065|50 2.5 0 73 25 -18 27.1492|50 2.5 0 61 -5 29 22.8977|50 2.5 0 56 -27 -3 31.903|50 2.5 0 58 24 15 19.4535|50 2.5 0 50 3.1736 0.5854 1|50 2.5 0 50 3.2972 0 1|50 2.5 0 50 1.8634 0.5757 1|50 2.5 0 50 3.2592 0.335 1|60.2574 -34.0099 36.2677 60.4626 -34.1751 39.4387 1.2644|63.0109 -31.0961 -5.8663 62.8187 -29.7946 -4.0864 1.263|61.2901 3.7196 -5.3901 61.4292 2.248 -4.962 1.8731|35.0831 -44.1164 3.7933 35.0232 -40.0716 1.5901 1.8645|22.7233 20.0904 -46.694 23.0331 14.973 -42.5619 2.0373|36.4612 47.858 18.3852 36.2715 50.5065 21.2231 1.4146|90.8027 -2.0831 1.441 91.1528 -1.6435 0.0447 1.4441|90.9257 -0.5406 -0.9208 88.6381 -0.8985 -0.7239 1.5381|6.7747 -0.2908 -2.4247 5.8714 -0.0985 -2.2286 0.6377|2.0776 0.0795 -1.135 0.9033 -0.0636 -0.5514 0.9082`

export default {
  // ── Colours ────────────────────────────────────────────────
  'color-picker': [
    { do: async (page) => { // nothing lies over the colours: the film grain of the site is off here, and all notations are to be seen
      assert.equal(await page.evaluate(() => getComputedStyle(document.body, '::after').display), 'none'); assert.equal(Object.keys(await rows(page)).length, 11)
      await field(page, 'Any notation').fill('blurple'); await says(page, /not a colour I know/); assert.equal(Object.keys(await rows(page)).length, 0)
    } },
    // green in the CSS Color 4 text: oklch(51.975% 0.17686 142.495), lab(46.277% -47.552 48.586)
    { do: async (page) => {
      await field(page, 'Any notation').fill('green')
      const r = await rows(page), n = (s) => s.match(/-?[\d.]+/g).map(Number)
      assert.equal(r.HEX, '#008000'); assert.equal(r.RGB, 'rgb(0 128 0)')
      close(n(r.OKLCH), [51.975, 0.17686, 142.495], 0.12, 'oklch'); close(n(r.LAB), [46.277, -47.552, 48.586], 0.15, 'lab'); assert.equal(r.CMYK, '100% 0% 100% 50%')
    } },
    { do: async (page) => { // every notation it writes is the same colour to Chrome
      await field(page, 'Any notation').fill('#ff7a45')
      const r = await rows(page)
      for (const k of ['HEX', 'RGB', 'HSL', 'OKLCH', 'OKLAB', 'LAB', 'LCH', 'HWB', 'P3']) close(await chrome(page, r[k]), [255, 122, 69], 1, k)
    } },
    { do: async (page) => { // the point on the field and the strip for the opacity follow the keys
      await field(page, 'Any notation').fill('#336699')
      await key(page.getByRole('slider', { name: 'How solid' }), 'ArrowLeft', 3)
      assert.match((await rows(page)).HEX, /^#336699f7$/)
      await key(page.locator('.ds-plane .ds-handle'), 'ArrowUp', 5)
      assert.ok(toOklch(readColor((await rows(page)).HEX))[0] > toOklch(readColor('#336699'))[0] + 0.03, 'up is lighter')
    } },
    { do: async (page) => { await field(page, 'Any notation').fill('blurple'); await says(page, /not a colour I know/) } },
  ],
  'color-names': [
    { with: { color: '#663399' }, do: async (page) => assert.match(await page.locator('.ds-say').innerText(), /It has a name: rebeccapurple/) },
    { with: { color: '#fe0000' }, do: async (page) => { assert.match(await page.locator('.ds-say').innerText(), /nearest name is red, and you would hardly see the difference/); await field(page, 'Find a name').fill('sea green'); assert.deepEqual((await page.locator('.ds-under button').allInnerTexts()).map((t) => t.split(/\s/)[0]).sort(), ['darkseagreen', 'lightseagreen', 'mediumseagreen', 'seagreen']) } },
    { do: async (page) => { // every name on the wall is the colour Chrome gives that name
      const all = await page.locator('.ds-under button').allInnerTexts(); assert.equal(all.length, 148)
      for (const t of all) { const [name, hex] = t.split(/\s+/); close(await chrome(page, name), bytes(hex), 0, name) }
    } },
    { do: async (page) => { await field(page, 'Your colour').fill('#12'); await says(page, /not a colour I know/) } },
  ],
  'contrast-checker': [
    // known from WCAG: grey #767676 is the lightest that passes on white with 4.54, #777777 fails with 4.47
    { with: { text: '#767676', back: '#ffffff' }, do: async (page) => { assert.match(await page.locator('[data-ratio]').innerText(), /^4\.54/); assert.equal(await page.locator('.ds-pass').innerText().then((t) => /Small text, AA\b/.test(t)), true) } },
    { with: { text: '#777777', back: '#ffffff' }, do: async (page) => {
      assert.match(await page.locator('[data-ratio]').innerText(), /^4\.47/)
      const to = page.getByRole('button', { name: /^Text #/ }), hex = (await to.innerText()).trim().slice(-7)
      assert.ok(contrast(readColor(hex), readColor('#fff')) >= 4.5 && difference(readColor(hex), readColor('#777')) < 1, `${hex} is the next one that passes`)
      await to.click(); assert.match(await page.locator('[data-ratio]').innerText(), /^4\.5/)
    } },
    { with: { text: 'white', back: 'black' }, do: async (page) => assert.match(await page.locator('[data-ratio]').innerText(), /^21 : 1/) },
    { do: async () => { for (const [t, b, lc] of [['#888', '#fff', 63.056469930209424], ['#fff', '#888', -68.54146436644962], ['#000', '#aaa', 58.146262578561334], ['#aaa', '#000', -56.24113336839742], ['#123', '#def', 91.66830811481631], ['#def', '#123', -93.06770049484275]]) close([apca(readColor(t), readColor(b))], [lc], 0.01, `APCA ${t} on ${b}`) } },
    { do: async (page) => { await field(page, 'Text').fill('#zz'); await says(page, /Write both colours/) } },
  ],
  'color-pairs': [
    { do: async (page) => {
      await field(page, 'Your colours, one per line').fill('#000000\nwhite\n#777777')
      assert.deepEqual((await code(page, 'CSV')).split('\n').slice(1).sort(), ['#000000,#777777,4.68', '#000000,#ffffff,21', '#777777,#000000,4.68', '#ffffff,#000000,21'])
      assert.match(await page.locator('.ds-say').innerText(), /2 of 3 pairs/)
      await option(page, '3, large'); assert.match(await page.locator('.ds-say').innerText(), /3 of 3 pairs/)
    } },
    { do: async (page) => { await field(page, 'Your colours, one per line').fill('#000000\nnothing'); await says(page, /at least two colours/) } },
  ],
  'color-blindness': [
    { do: async (page, help) => { // red and green through the matrix that Machado, Oliveira and Fernandes printed for protanopia
      await page.locator('.tl-page input[type=file]').setInputFiles(help.file('photo.jpg'))
      await page.waitForFunction(() => document.querySelector('[data-eye=protan] canvas')?.width === 640); await page.waitForTimeout(200)
      const pic = await help.image((await help.save(page.getByRole('button', { name: 'Download the picture for no red' }))).bytes)
      const f = (v) => { const x = Math.min(1, Math.max(0, v)); return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)) }
      close(pic.at(100, 100).slice(0, 3), [f(0.152286), f(0.114503), f(-0.003882)], 5, 'red'); close(pic.at(500, 100).slice(0, 3), [f(1.052583), f(0.786281), f(-0.048116)], 5, 'green'); close(pic.at(500, 300).slice(0, 3), [255, 255, 255], 2, 'white')
      const grey = await help.image((await help.save(page.getByRole('button', { name: 'Download the picture for only light and dark' }))).bytes), g = grey.at(100, 100)
      assert.ok(Math.abs(g[0] - g[1]) < 2 && Math.abs(g[1] - g[2]) < 2, 'only grey is left')
    } },
    { do: async (page, help) => { // a file that is no picture is said, and the picture before stays
      await page.locator('.tl-page input[type=file]').setInputFiles(help.file('broken.jpg')); await page.getByText(/not a picture/).first().waitFor(); assert.equal(await page.locator('.ds-seen canvas').count(), 5)
    } },
    { do: async (page, help) => { // a large photo is shown small and saved in full
      const big = await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 2000; c.height = 1200; const x = c.getContext('2d'); x.fillStyle = '#00f'; x.fillRect(0, 0, 2000, 1200); return c.toDataURL('image/png').split(',')[1] })
      await page.locator('.tl-page input[type=file]').setInputFiles({ name: 'big.png', mimeType: 'image/png', buffer: Buffer.from(big, 'base64') }); await page.waitForFunction(() => document.querySelector('[data-eye=protan] canvas')?.width === 900)
      const pic = await help.image((await help.save(page.getByRole('button', { name: 'Download the picture for no red' }))).bytes); assert.deepEqual([pic.width, pic.height], [2000, 1200])
    } },
  ],
  'compare-colors': [
    { do: async () => { for (const p of PAIRS.split('|')) { const n = p.split(' ').map(Number); close([delta2000(n.slice(0, 3), n.slice(3, 6))], [n[6]], 0.0001, p) } } },
    { do: async (page) => { // two of the same pairs, typed in
      for (const [a, b, d] of [['lab(50 2.5 0)', 'lab(73 25 -18)', 27.1492], ['lab(60.2574 -34.0099 36.2677)', 'lab(60.4626 -34.1751 39.4387)', 1.2644]]) { await field(page, 'First').fill(a); await field(page, 'Second').fill(b); close([Number((await rows(page))['ΔE 2000'])], [d], 0.0002) }
    } },
    { with: { a: '#ff0000', b: '#ff0000' }, do: async (page) => assert.match(await page.locator('.ds-say').innerText(), /Nobody sees a difference/) },
    { do: async (page) => { await field(page, 'Second').fill('rgb(1,2'); await says(page, /Write both colours/) } },
  ],
  'mix-colors': [
    { with: { a: '#ff0000', b: '#0000ff', at: 50, space: 'srgb' }, do: async (page) => assert.equal(await code(page, 'Fixed value'), 'color: #800080;') },
    { do: async (page) => { // Chrome mixes the same in all six ways
      const [a, b] = ['#c2410c', '#0f766e']
      await field(page, 'First').fill(a); await field(page, 'Second').fill(b)
      for (const way of ['OKLab', 'OKLCH', 'RGB', 'Light', 'Lab', 'HSL']) {
        await page.getByRole('radio', { name: new RegExp(`^${way}\\b`) }).first().click()
        const css = (await code(page, 'CSS')).replace(/^color: |;$/g, ''), own = (await code(page, 'Fixed value')).match(/#\w+/)[0]
        assert.match(css, /^color-mix\(in /); close(bytes(own), await chrome(page, css), 2, css)
      }
    } },
    { do: async (page) => { await field(page, 'Steps between them'); assert.equal((await code(page, 'All steps')).split('\n').length, 7); await field(page, 'First').fill(''); await says(page, /Write both colours/) } },
  ],
  'color-palette': [
    { with: { colors: '#1c2541,#ef6f5e,#f4b544' }, do: async (page, help) => {
      assert.deepEqual((await code(page, 'List')).match(/#\w{6}/g), ['#1c2541', '#ef6f5e', '#f4b544'])
      const { bytes: b } = await save(page, help, 'PNG'), pic = await help.image(b)
      for (const [i, c] of ['#1c2541', '#ef6f5e', '#f4b544'].entries()) close(pic.at(Math.round(((i + 0.5) / 3) * pic.width), Math.round(pic.height * 0.2)).slice(0, 3), bytes(c), 1, c)
    } },
    { do: async (page) => { // what is kept stays, the rest is new; back again with undo
      const list = async () => (await code(page, 'List')).match(/#\w{6}/g), was = await list()
      await press(page, `Keep ${was[2]}`); await press(page, 'New colours')
      const now = await list(); assert.equal(now[2], was[2]); assert.ok(now.filter((c) => was.includes(c)).length === 1, 'the others are new')
      await press(page, 'Undo'); assert.deepEqual(await list(), was)
      await press(page, 'One more'); assert.equal((await list()).length, 6)
    } },
    { with: { colors: 'nonsense,red' }, do: async (page) => assert.ok((await code(page, 'CSS')).includes(':root'), 'a broken link still opens') },
  ],
  'color-shades': [
    { with: { color: '#3b82f6' }, do: async (page) => {
      const list = [...(await code(page, 'Tailwind 4')).matchAll(/--color-brand-(\d+): (#\w{6})/g)].map((m) => [Number(m[1]), m[2]])
      assert.deepEqual(list.map((l) => l[0]), [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950])
      assert.ok(list.some((l) => l[1] === '#3b82f6'), 'the colour itself is one of them')
      const light = list.map(([, c]) => toOklch(readColor(c))[0]); assert.ok(light.every((l, i) => !i || l < light[i - 1] - 0.02), `gets darker with every step: ${light.map((l) => l.toFixed(2))}`)
      assert.ok(contrast(readColor(list[0][1]), readColor(list[9][1])) > 7, 'the ends can be read on each other')
    } },
    { do: async (page) => { await field(page, 'Your colour').fill('brandblue'); await says(page, /not a colour I know/) } },
  ],
  'palette-from-words': [
    { with: { text: 'forest' }, do: async (page) => { const c = (await code(page, 'List')).match(/#\w{6}/g); assert.equal(c.length, 5); const greens = c.filter((x) => { const [, k, h] = toOklch(readColor(x)); return k > 0.03 && h > 95 && h < 170 }); assert.ok(greens.length >= 3, `a forest is green: ${c}`) } },
    { with: { text: 'sunset ocean' }, do: async (page) => { const h = (await code(page, 'List')).match(/#\w{6}/g).map((x) => toOklch(readColor(x))[2]); assert.ok(h.some((v) => v < 70 || v > 340) && h.some((v) => v > 190 && v < 270), `warm and blue: ${h}`) } },
    { do: async (page) => { await field(page, 'Your words').fill(''); await says(page, /Write a few words/) } },
  ],
  'dark-theme': [
    { do: async (page) => { // in a page of its own: light by day, dark by night, and both can be read
      const p = await empty(page, `${await code(page, 'CSS')} body { background: var(--background); color: var(--text) }`, 'Words'), look = async (scheme) => { await p.emulateMedia({ colorScheme: scheme }); const s = await styles(p.locator('body'), ['background-color', 'color']); return [s['background-color'], s.color].map(readColor) }
      const day = await look('light'), night = await look('dark')
      assert.ok(toOklch(day[0])[0] > 0.9 && toOklch(night[0])[0] < 0.3, 'light turns dark'); assert.ok(contrast(...day) >= 7 && contrast(...night) >= 7, 'and the words can be read')
      await p.close()
    } },
    { do: async (page) => { await field(page, 'Your light colours').fill('--ink: #111111;\n--paper: white;'); const css = await code(page, 'light-dark()'); assert.match(css, /--ink: light-dark\(#111111, #\w{6}\)/); assert.match(css, /--paper: light-dark\(#ffffff, #\w{6}\)/) } },
    { do: async (page) => { await field(page, 'Your light colours').fill('hello'); await says(page, /one colour per line/) } },
  ],
  'chart-colors': [
    { do: async (page) => { // the codes can be read on a phone too
      await page.setViewportSize({ width: 390, height: 844 }); const keys = page.locator('[data-out] button'); assert.equal(await keys.count(), 6); for (const k of await keys.all()) { assert.ok((await k.boundingBox()).height >= 44); assert.ok(await k.locator('span').evaluate((e) => parseFloat(getComputedStyle(e).fontSize) >= 12 && e.scrollWidth <= e.clientWidth + 1)) }
    } },
    { do: async (page) => { // no two of them look alike, for anybody
      const list = JSON.parse(await code(page, 'JSON')); assert.equal(list.length, 6)
      for (const eye of [null, 'protan', 'deutan', 'tritan']) for (const [i, a] of list.entries()) for (const b of list.slice(i + 1)) { const [x, y] = [a, b].map((c) => (eye ? seenBy(readColor(c), eye) : readColor(c))); assert.ok(difference(x, y) > 10, `${a} and ${b} look alike for ${eye}`) }
    } },
    { do: async (page) => { await option(page, 'Low to high'); const l = JSON.parse(await code(page, 'JSON')).map((c) => toOklch(readColor(c))[0]); assert.ok(l.every((v, i) => !i || v < l[i - 1] - 0.03), `each darker than the one before: ${l}`) } },
    { with: { many: 1e9 }, do: async (page) => assert.ok(JSON.parse(await code(page, 'JSON')).length <= 12, 'a wild number in the address does no harm') },
  ],
  // ── Gradients ──────────────────────────────────────────────
  'gradient-maker': [
    { do: async (page, help) => { // the SVG, also of one that repeats, turns or has see-through colours, is the CSS
      const both = async (what) => { const size = { width: 600, height: 400 }, p = await empty(page, `body { height: 400px; ${await code(page, 'CSS')} }`, '', size), a = await shoot(p); await p.setContent(`<style>html { background: #fff } body { margin: 0 } svg { display: block }</style>${await code(page, 'SVG')}`); const far = await apart(help, a, await shoot(p)); await p.close(); assert.ok(far < 2, `${what}: ${far}`) }
      await preset(page, 'Rings'); await both('rings'); await option(page, 'Straight'); await both('straight rings'); await option(page, 'Round')
      await page.locator('[aria-label^="Stop 1,"]').focus(); await field(page, 'Place').fill('2'); await both('rings that start later')
      await preset(page, 'Peach'); for (const way of ['RGB', 'OKLab']) { await option(page, way); await page.locator('[aria-label^="Stop 1,"]').focus(); await field(page, 'Colour').fill('#ff000000'); await both(`see-through, ${way}`) }
    } },
    { do: async (page, help) => { // the CSS looks the same in an empty page as on the stage, and so does the SVG
      const css = await code(page, 'CSS'), box = await page.locator('[data-out]').boundingBox(), size = { width: Math.round(box.width), height: Math.round(box.height) }
      const p = await empty(page, `body { height: 100vh; ${css} }`, '', size), a = await shoot(p)
      await p.setContent(`<style>body { margin: 0 } svg { display: block; width: 100vw; height: 100vh }</style>${await code(page, 'SVG')}`)
      await p.close()
      const { bytes: b } = await save(page, help, 'PNG'), pic = await help.image(b), shot = await help.image(a)
      assert.deepEqual([pic.width, pic.height], [1920, 1200])
      for (const [x, y] of [[0.02, 0.02], [0.98, 0.98]]) close(shot.at(Math.round(x * shot.width), Math.round(y * shot.height)).slice(0, 3), pic.at(Math.round(x * 1920), Math.round(y * 1200)).slice(0, 3), 5, 'corner')
    } },
    { do: async (page) => { // CSS Images: 90 degrees goes to the right, and half way from black to white in RGB is 50 %
      await option(page, 'RGB'); await page.getByRole('radio', { name: '90°', exact: true }).click(); await press(page, 'Remove')
      for (const [i, c] of [[1, '#000000'], [2, '#ffffff']]) { await page.locator(`.ds-side .ds-handle, .ds-strip .ds-handle`).filter({ hasNot: page.locator('b') }).and(page.locator(`[aria-label^="Stop ${i},"]`)).first().focus(); await field(page, 'Colour').fill(c); await field(page, 'Place').fill(i === 1 ? '0' : '100') }
      const css = await code(page, 'CSS'); assert.match(css, /background: linear-gradient\(90deg, #000000 0%, #ffffff 100%\);/)
    } },
    { do: async (page) => { await field(page, 'Colour').fill('#ff'); await says(page, /not finished/) } },
  ],
  'mesh-gradient': [
    { do: async (page, help) => {
      const box = await page.locator('[data-out]').boundingBox(), size = { width: Math.round(box.width), height: Math.round(box.height) }
      const p = await empty(page, `${await code(page, 'CSS')} .mesh { height: 100vh }`, '<div class="mesh"></div>', size), a = await help.image(await shoot(p))
      const { bytes: b } = await save(page, help, 'PNG'), pic = await help.image(b); assert.deepEqual([pic.width, pic.height], [2400, 1500])
      close(a.at(Math.round(a.width * 0.18), Math.round(a.height * 0.22)).slice(0, 3), bytes('#ff7eb3'), 3, 'the first colour is where it was put')
      for (const [x, y] of [[0.18, 0.22], [0.5, 0.5], [0.74, 0.78]]) close(a.at(Math.round(x * a.width), Math.round(y * a.height)).slice(0, 3), pic.at(Math.round(x * 2400), Math.round(y * 1500)).slice(0, 3), 9, 'CSS and picture')
      await p.close()
    } },
    { do: async (page) => { const h = page.getByRole('button', { name: /^Colour 1, #/ }); await pull(page, h, 120, 60); assert.doesNotMatch(await code(page, 'CSS'), /circle at 18% 22%/); await press(page, 'Undo'); assert.match(await code(page, 'CSS'), /circle at 18% 22%/) } },
    { do: async (page) => { await field(page, 'Colour 1').fill('nope'); assert.doesNotMatch(await code(page, 'CSS'), /nope|NaN|undefined/) } },
  ],
  'gradient-text': [
    { do: async (page) => { // a flowing one starts again without a seam only from left to right
      await page.getByLabel('Let it flow').click(); assert.match(await code(page, 'CSS'), /linear-gradient\(90deg/); assert.equal(await page.getByRole('slider', { name: 'Angle' }).count(), 0)
    } },
    { do: async (page) => { // the letters stay cut out when only the colours change
      for (const name of ['Sea', 'Gold', 'Ink']) { await preset(page, name); assert.equal(await page.locator('[data-out]').evaluate((e) => getComputedStyle(e).backgroundClip), 'text', name) }
      assert.match(await code(page, 'Tailwind'), /^\[background-image:linear-gradient\([^ ]+\)\] bg-clip-text text-transparent$/)
    } },
    { do: async (page) => same(page, await code(page, 'CSS'), '.title', ['background-image', 'background-clip', 'color', '-webkit-text-fill-color'], {}) },
    { do: async (page) => { await page.getByLabel('Let it flow').click(); const css = await code(page, 'CSS'); assert.match(css, /@keyframes/); assert.match(css, /prefers-reduced-motion/); const p = await empty(page, css, '<h1 class="title">Words</h1>'); await p.emulateMedia({ reducedMotion: 'no-preference' }); assert.equal(await p.locator('.title').evaluate((e) => e.getAnimations().length), 1); await p.close() } },
    { do: async (page) => { await field(page, 'Words').fill(''); assert.match(await page.locator('[data-out]').innerText(), /\w/); await field(page, 'Words').fill('<b>x</b>'); assert.equal(await page.locator('[data-out]').innerText(), '<b>x</b>') } },
  ],

  // ── Shadows ────────────────────────────────────────────────
  'box-shadow': [
    { do: async (page) => same(page, await code(page, 'CSS'), '.box', ['box-shadow']) },
    { do: async (page) => { // pulled by hand, then set by keys
      const h = page.getByRole('button', { name: /^Offset of layer 2/ }); await pull(page, h, 40, -10)
      await same(page, await code(page, 'CSS'), '.box', ['box-shadow']); assert.doesNotMatch(await code(page), /0 24px 48px -12px/)
      await press(page, 'Remove shadow 2'); assert.match(await code(page, 'CSS'), /box-shadow:\s+0 2px 6px rgb\(0 0 0 \/ 0\.12\);/); await press(page, 'Hide shadow 1'); assert.match(await code(page, 'CSS'), /box-shadow: none/)
    } },
    { do: async (page) => { await field(page, 'Colour').fill('hotpin'); assert.doesNotMatch(await code(page, 'CSS'), /hotpin|NaN/); await same(page, await code(page, 'CSS'), '.box', ['box-shadow']) } },
  ],
  'smooth-shadow': [
    { do: async (page) => { // as many layers as asked for, each softer and farther; the light from above throws it down
      await same(page, await code(page, 'CSS'), '.box', ['box-shadow'])
      const l = [...(await code(page)).matchAll(/(-?[\d.]+)(?:px)? (-?[\d.]+)px ([\d.]+)px rgb/g)].map((m) => m.slice(1).map(Number)); assert.equal(l.length, 6)
      assert.ok(l.every((v, i) => v[1] > 0 && (!i || (v[1] > l[i - 1][1] && v[2] > l[i - 1][2]))), JSON.stringify(l))
    } },
    { do: async (page) => { await pull(page, page.getByRole('button', { name: /^Light, / }), 160, 200); const l = [...(await code(page, 'CSS')).matchAll(/(-?[\d.]+)(?:px)? (-?[\d.]+)px ([\d.]+)px rgb/g)].at(-1).slice(1).map(Number); assert.ok(l[0] < 0, `light from the right, shadow to the left: ${l}`) } },
    { do: async (page) => { await field(page, 'Shadow').fill('#12'); assert.doesNotMatch(await code(page, 'CSS'), /NaN|undefined/) } },
  ],
  'text-shadow': [
    { do: async (page) => same(page, await code(page, 'CSS'), '.title', ['text-shadow', 'color']) },
    { do: async (page) => { await page.locator('.ds-presets').getByRole('button', { name: 'Letterpress' }).click(); await same(page, await code(page, 'CSS'), '.title', ['text-shadow', 'color']) } },
    { do: async (page) => { await field(page, 'Words').first().fill('<i>1 & 2</i>'); assert.equal(await page.locator('[data-out]').innerText(), '<i>1 & 2</i>') } },
  ],
  neumorphic: [
    { do: async (page) => same(page, await code(page, 'CSS'), '.soft', ['box-shadow', 'background-color', 'border-radius', 'width', 'height']) },
    { do: async (page) => { // the light from the other corner turns both shadows round
      const first = async () => (await code(page, 'CSS')).match(/box-shadow: (-?\d+)px (-?\d+)px/).slice(1).map(Number); assert.deepEqual((await first()).map(Math.sign), [1, 1])
      await press(page, 'Light from the bottom right'); assert.deepEqual((await first()).map(Math.sign), [-1, -1])
    } },
    { do: async (page) => { await field(page, 'Colour').fill(''); assert.doesNotMatch(await code(page, 'CSS'), /NaN|undefined/) } },
  ],
  // ── Shapes ─────────────────────────────────────────────────
  'border-radius': [
    { do: async (page, help) => { // the whole shape, as it stands on the stage
      for (const name of ['Pebble', 'Leaf', 'Pill']) { await preset(page, name); await pasted(page, help, await code(page, 'Whole shape'), '<div class="shape"></div>') }
    } },
    { do: async (page) => { // corners by number, all the same, and never NaN
      await preset(page, 'Leaf'); await field(page, 'Top left').fill('12'); assert.equal(await code(page, 'CSS'), 'border-radius: 12px 160px 0;'); await page.getByLabel('All corners the same').click(); assert.equal(await code(page, 'CSS'), 'border-radius: 12px;')
      await field(page, 'Every corner').fill('x'); assert.doesNotMatch(await code(page, 'CSS'), /NaN/)
    } },
    { do: async (page) => { assert.equal(await code(page, 'CSS'), 'border-radius: 38% 62% / 58% 32% 68% 42%;'); await same(page, await code(page, 'Whole shape'), '.shape', ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius']) } },
    { do: async (page) => { await key(page.getByRole('button', { name: /^Top edge/ }), 'ArrowRight', 2); assert.equal(await code(page, 'CSS'), 'border-radius: 40% 60% 38% 62% / 58% 32% 68% 42%;'); for (const kind of ['Corners', 'All eight']) { await option(page, kind); await same(page, await code(page, 'Whole shape'), '.shape', ['border-top-left-radius', 'border-bottom-right-radius', 'border-bottom-left-radius']) } } },
    { do: async (page) => { await field(page, 'Colour').fill('green-ish'); assert.match(await code(page, 'Whole shape'), /background: #\w{6};/) } },
  ],
  'clip-path': [
    { do: async (page, help) => { // a frame with round corners: the CSS, the SVG and the picture are one
      await preset(page, 'Frame'); const size = { width: 400, height: 400 }, red = '<style>body { background: #fff } .x { width: 400px; height: 400px; background: #d00 }</style>', p = await empty(page, `.x { ${await code(page, 'CSS')} }`, `${red}<div class="x"></div>`, size), a = await shoot(p)
      const svg = (await code(page, 'SVG')).replace(/<img[\s\S]*$/, ''); await p.setContent(`<style>body { margin: 0 }</style>${red}${svg}<div class="x" style="clip-path: url(#cut)"></div>`); assert.ok(await apart(help, a, await shoot(p)) < 0.6); await p.close()
      const pic = await help.image((await save(page, help, 'PNG')).bytes), n = pic.width, shot = await help.image(a); for (const [x, y] of [[0.09, 0.11], [0.1, 0.13], [0.5, 0.11], [0.91, 0.89], [0.12, 0.2]]) assert.equal(pic.at(Math.round(x * n), Math.round(y * n))[3] > 128, shot.at(Math.round(x * 400), Math.round(y * 400))[1] < 128, `${x} ${y}`)
    } },
    { do: async (page) => { // a regular hexagon has its corners at 0, 25, 75 and 100 % and at 6.7 and 93.3 %
      assert.equal(await code(page, 'CSS'), 'clip-path: polygon(50% 0%, 93.3% 25%, 93.3% 75%, 50% 100%, 6.7% 75%, 6.7% 25%);'); await same(page, `.x { ${await code(page)} }`, '.x', ['clip-path'])
    } },
    { do: async (page, help) => { // your picture, cut into a diamond: see-through in the corners, the picture in the middle
      await page.locator('.tl-page input[type=file]').setInputFiles(help.file('photo.jpg')); await preset(page, 'Diamond')
      const { name, bytes: b } = await save(page, help, 'PNG'), pic = await help.image(b)
      assert.equal(name, 'photo-cut.png'); assert.deepEqual([pic.width, pic.height], [400, 400], 'the middle of it as a square')
      assert.equal(pic.at(20, 20)[3], 0); assert.equal(pic.at(380, 380)[3], 0); close(pic.at(180, 100), [254, 0, 0, 255], 4, 'red stays'); close(pic.at(220, 300), [255, 255, 255, 255], 4, 'white stays')
    } },
    { do: async (page) => { const n = async () => (await code(page, 'CSS')).split(',').length; await key(page.getByRole('button', { name: 'New point after point 1', exact: true }), 'Enter'); assert.equal(await n(), 7); await key(page.getByRole('button', { name: /^Point 2,/ }), 'Delete'); assert.equal(await n(), 6) } },
    { do: async (page, help) => { await page.locator('.tl-page input[type=file]').setInputFiles(help.file('broken.jpg')); await page.waitForTimeout(400); assert.match(await page.locator('body').innerText(), /not a picture/) } },
  ],
  'css-triangle': [
    { do: async (page, help) => { // borders, clip-path and SVG give the same triangle
      const shot = async (css, html) => { const p = await empty(page, css, html, { width: 300, height: 240 }), s = await shoot(p); await p.close(); return s }
      for (const to of ['up', 'right', 'down-left']) {
        await page.goto(page.url().split('?')[0] + `?to=${to}&w=200&h=160`); await page.locator('.ds-code').waitFor()
        const a = await shot(await code(page, 'Borders'), '<div class="triangle"></div>'), b = await shot(await code(page, 'clip-path'), '<div class="triangle"></div>'), c = await shot('svg { display: block }', await code(page, 'SVG'))
        assert.ok(await apart(help, a, b) < 0.8, `borders and clip-path, ${to}`); assert.ok(await apart(help, b, c) < 0.8, `clip-path and SVG, ${to}`)
        const mid = await help.image(b); close(mid.at(...{ up: [100, 120], right: [60, 80], 'down-left': [40, 130] }[to]).slice(0, 3), bytes('#f6b23c'), 1, to)
      }
    } },
    { with: { to: 'sideways' }, do: async (page) => assert.doesNotMatch(await code(page, 'Borders'), /NaN|undefined/) },
  ],
  'speech-bubble': [
    { do: async (page) => { // a flat bubble with large corners: the tail keeps to its middle and does not hang below it
      await field(page, 'Words').first().fill('Yes'); await option(page, 'Right'); for (const [name, n] of [['Corners', 40], ['Size of the tail', 30]]) await key(page.getByRole('slider', { name }), 'ArrowRight', n)
      const p = await empty(page, `${await code(page, 'CSS')} body { padding: 80px }`, await code(page, 'HTML')), r = await p.locator('.bubble').evaluate((e) => { const s = getComputedStyle(e, '::after'); return { tall: e.clientHeight, top: parseFloat(s.top) } }); await p.close(); close([r.top], [r.tall / 2], 1)
    } },
    { do: async (page, help) => { // the same bubble in an empty page
      const box = await page.locator('[data-out]').boundingBox(), html = await code(page, 'HTML'), css = await code(page, 'CSS')
      const p = await empty(page, `${css} body { padding: 60px; font-family: system-ui } .bubble { width: ${Math.round(box.width)}px }`, html)
      const parts = (loc) => loc.evaluate((e) => ['::before', '::after'].map((x) => { const s = getComputedStyle(e, x); return [s.content, s.clipPath, s.width, s.height, s.backgroundColor].join() }))
      assert.deepEqual(await parts(p.locator('.bubble')), await parts(page.locator('[data-out]'))); assert.match(await p.locator('.bubble').innerText(), /harbour at seven/)
      const pic = await help.image(await shoot(p)); assert.ok(pic.at(60 + 30, 60 + 30)[0] > 200); await p.close()
    } },
    { do: async (page) => { await option(page, 'Left'); const p = await empty(page, `${await code(page, 'CSS')} body { padding: 80px }`, await code(page, 'HTML')); await p.close(); await field(page, 'Words').first().fill('<img src=x onerror=alert(1)>'); assert.match(await code(page, 'HTML'), /&lt;img/); assert.equal(await page.locator('.ds-view img[src=x]').count(), 0) } },
  ],
  // ── Effects ────────────────────────────────────────────────
  glass: [
    { do: async (page) => { const css = await code(page, 'CSS'); await same(page, css, '.glass', ['backdrop-filter', 'background-color', 'border-top-width', 'border-top-color', 'border-top-left-radius', 'box-shadow']); await same(page, await code(page, 'With a fallback'), '.glass', ['backdrop-filter', 'background-color']) } },
    { do: async (page, help) => { await page.locator('.tl-page input[type=file]').setInputFiles(help.file('broken.png')); await page.waitForTimeout(400); assert.match(await page.locator('body').innerText(), /not a picture/) } },
  ],
  'css-filters': [
    { do: async (page, help) => { // a blur is as strong in a large picture as on the stage
      await page.locator('.tl-page input[type=file]').setInputFiles(help.file('photo.jpg')); await preset(page, 'Ink'); await field(page, 'Filter').selectOption('blur'); await page.getByRole('slider', { name: 'Blur' }).waitFor(); await key(page.getByRole('slider', { name: 'Blur' }), 'ArrowRight', 16)
      assert.match(await code(page, 'CSS'), /blur\(20px\)/); const pic = await help.image((await save(page, help, 'PNG')).bytes); assert.equal(pic.width, 640)
    } },
    { do: async (page) => { assert.equal(await code(page, 'CSS'), 'filter: contrast(112%) saturate(135%) hue-rotate(-12deg) brightness(104%);'); await same(page, `.x { ${await code(page)} }`, '.x', ['filter'], { out: 'img[data-out]' }) } },
    { do: async (page, help) => { // invert turns red into cyan and white into black; the picture and the CSS agree
      await page.locator('.tl-page input[type=file]').setInputFiles(help.file('photo.jpg')); await preset(page, 'Negative')
      const { name, bytes: b } = await save(page, help, 'PNG'), pic = await help.image(b); assert.equal(name, 'photo-filtered.png'); assert.equal(pic.width, 640)
      const p = await empty(page, `img { display: block; ${await code(page, 'CSS')} }`, `<img src="data:image/jpeg;base64,${help.file('photo.jpg').buffer.toString('base64')}">`, { width: 640, height: 400 }); await p.waitForTimeout(200)
      const shot = await help.image(await shoot(p)); await p.close()
      for (const [x, y] of [[100, 100], [500, 100], [100, 300], [500, 300]]) close(pic.at(x, y).slice(0, 3), shot.at(x, y).slice(0, 3), 4, 'CSS and picture')
    } },
    { do: async (page, help) => { await page.locator('.tl-page input[type=file]').setInputFiles(help.file('broken.png')); await page.waitForTimeout(400); assert.match(await page.locator('body').innerText(), /not a picture/) } },
  ],
  'css-patterns': [
    { do: async (page, help) => { // the ones that need no SVG: gradients only, and the same picture
      for (const kind of ['dots', 'offset', 'stripes', 'lines', 'grid', 'checks']) {
        await page.goto(page.url().split('?')[0] + `?kind=${kind}&size=30&line=5`); await page.locator('.ds-code').waitFor(); const shot = async (tab) => { const p = await empty(page, `${await code(page, tab)} .pattern { height: 100vh }`, '<div class="pattern"></div>', { width: 407, height: 311 }), s = await shoot(p); await p.close(); return s }
        const far = await apart(help, await shot('CSS'), await shot('Gradients only')); assert.ok(far < 3.5, `${kind}: ${far}`)
      }
    } },
    { do: async (page, help) => { // each pattern: the tile fits itself without a seam, and the CSS looks like the stage
      const names = await page.locator('.ds-presets button').evaluateAll((l) => l.map((b) => b.title)); assert.ok(names.length >= 10)
      for (const n of names) {
        await preset(page, n); await page.waitForTimeout(80)
        const css = await code(page, 'CSS'), [w, h] = css.match(/width='([\d.]+)' height='([\d.]+)'/).slice(1).map(Number)
        const p = await empty(page, `${css} .pattern { width: 400px; height: 400px }`, '<div class="pattern"></div>', { width: 400, height: 400 }), pic = await help.image(await shoot(p)); await p.close()
        let off = 0, most = 0
        if (Number.isInteger(w) && Number.isInteger(h)) for (let y = 3; y + h < 400; y += 7) for (let x = 3; x + w < 400; x += 7) { const a = pic.at(x, y), b = pic.at(x + w, y), c = pic.at(x, y + h); most++; if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[0] - c[0]) > 24) off++ }
        assert.ok(off <= most * 0.01, `${n} does not repeat: ${off} of ${most}`)
        const inks = new Set(); for (let i = 0; i < 400; i += 3) inks.add(pic.at(i, (i * 7) % 400).slice(0, 3).join()); assert.ok(inks.size > 1, `${n} is empty`)
      }
    } },
    { do: async (page) => { await field(page, 'Paper').fill('papr'); await says(page, /not finished/) } },
  ],
  'noise-texture': [
    { do: async (page, help) => { // grain: many different pixels, and no line where the tiles meet
      const p = await empty(page, `${await code(page, 'CSS')} .grain { width: 600px; height: 300px }`, '<div class="grain"></div>', { width: 600, height: 300 }), pic = await help.image(await shoot(p)); await p.close()
      const step = (x) => { let s = 0; for (let y = 0; y < 300; y++) s += Math.abs(pic.at(x, y)[1] - pic.at(x - 1, y)[1]); return s / 300 }, usual = [100, 140, 180, 220, 300, 340].map(step), mean = usual.reduce((a, b) => a + b) / 6
      assert.ok(mean > 1, 'there is grain'); assert.ok(step(256) < mean * 1.8, `a seam at the edge of the tile: ${step(256)} beside ${mean}`)
      const { bytes: b } = await save(page, help, 'PNG tile'), t = await help.image(b); assert.deepEqual([t.width, t.height], [512, 512])
    } },
    { do: async (page) => { await field(page, 'From').fill('#0'); await says(page, /not finished/) } },
  ],
  // ── Pieces of a page ───────────────────────────────────────
  'css-loaders': [
    { do: async (page) => { // the widest one stays inside the stage of a phone
      await page.setViewportSize({ width: 390, height: 844 }); await preset(page, 'Empty card'); const v = await page.locator('.ds-view').boundingBox(), l = await page.locator('[data-out] .ds-loader').boundingBox(); assert.ok(l.x >= v.x && l.x + l.width <= v.x + v.width, `${l.x} ${l.width} in ${v.x} ${v.width}`)
    } },
    { do: async (page) => { // in use: a press takes the size it is shown in
      await page.getByRole('button', { name: 'In a button: take 20 px' }).click(); assert.match(await code(page, 'CSS'), /width: 20px;/); assert.equal(await page.locator('.ds-inuse button').count(), 3)
    } },
    { do: async (page) => { // every one of them moves in an empty page, and stands still for people who asked for that
      const names = page.locator('.ds-presets button'), n = await names.count(); assert.equal(n, 12)
      for (let i = 0; i < n; i++) {
        await names.nth(i).click(); const css = await code(page, 'CSS'), p = await empty(page, css, await code(page, 'HTML')); await p.emulateMedia({ reducedMotion: 'no-preference' })
        const r = await p.evaluate(() => { const e = document.querySelector('.loader'), b = e.getBoundingClientRect(); return { w: b.width, h: b.height, runs: document.getAnimations().length, named: !!(e.getAttribute('role') && e.getAttribute('aria-label')) } })
        assert.ok(r.runs > 0 && r.w > 0 && r.h > 0 && r.named, `loader ${i + 1}: ${JSON.stringify(r)}`); assert.match(css, /prefers-reduced-motion/); await p.close()
      }
    } },
    { do: async (page) => { await field(page, 'Colour').fill('blu'); assert.doesNotMatch(await code(page, 'CSS'), /blu\b|NaN|undefined/) } },
  ],
  'css-button': [
    { do: async (page) => { // the live one has the size it will have on a page
      await page.addStyleTag({ content: '[data-out] button { font-family: Arial !important }' }); const p = await empty(page, `body { font-family: Arial } ${await code(page, 'CSS')}`, await code(page, 'HTML')), a = await p.locator('.btn').boundingBox(), b = await page.locator('[data-out] button').boundingBox(); await p.close(); close([a.height], [b.height], 1); close([a.width], [b.width], 2)
    } },
    { do: async (page) => { // at rest as on the stage; another look under the mouse, from the keyboard and pressed
      const p = await empty(page, `body { padding: 40px } ${await code(page, 'CSS')} .btn { transition: none !important }`, await code(page, 'HTML')), b = p.locator('.btn'), look = () => b.evaluate((e) => { const s = getComputedStyle(e); return [s.background, s.transform, s.translate, s.scale, s.boxShadow, s.filter, s.outline, s.outlineOffset].join('|') })
      const rest = await look(); await b.hover(); const over = await look(); await p.mouse.down(); const down = await look(); await p.mouse.up(); await p.mouse.move(0, 0); await b.blur(); await p.bringToFront(); await p.keyboard.press('Tab'); await b.focus(); const focus = await look()
      assert.equal(new Set([rest, over, down, focus]).size, 4, 'four states that look different'); assert.ok((await b.boundingBox()).height >= 44)
      const s = await styles(b, ['color', 'background-color']); assert.ok(contrast(readColor(s.color), readColor(s['background-color'])) >= 3 || s['background-color'] === 'rgba(0, 0, 0, 0)'); await p.close()
    } },
    { do: async (page) => { await field(page, 'Words').first().fill('</style><script>'); assert.match(await code(page, 'HTML'), /&lt;\/style>&lt;script>/); await field(page, 'Words').first().fill(''); assert.match(await code(page, 'HTML'), />Button</) } },
  ],
  'scrollbar-style': [
    { do: async (page) => { // where the device hides its bars a drawn one stands in, moves along, and says so
      const bar = page.locator('.ds-scrollbox [data-drawn] > i').first(), hidden = await page.locator('.ds-scroll').first().evaluate((e) => e.offsetWidth - e.clientWidth < 4)
      if (!hidden) { assert.equal(await bar.count(), 0); return }
      const y = async () => (await bar.boundingBox()).y, was = await y(); await page.locator('.ds-scroll').first().evaluate((e) => e.scrollTo(0, 120)); await page.waitForTimeout(200); assert.ok(await y() > was + 20); assert.match(await page.locator('.ds-scrolls').innerText(), /these are drawn/)
    } },
    { do: async (page) => { // the box of the tool itself has a bar: the site hides all others
      const box = page.locator('.ds-scroll').first(), look = () => box.evaluate((e) => [getComputedStyle(e).scrollbarWidth, getComputedStyle(e, '::-webkit-scrollbar').display, getComputedStyle(e, '::-webkit-scrollbar').width])
      assert.deepEqual(await look(), ['auto', 'block', '14px']); await preset(page, 'Blocky'); await page.waitForTimeout(200); assert.deepEqual(await look(), ['auto', 'block', '20px'])
    } },
    { do: async (page) => { // the bar takes its width from the box
      const css = await code(page, 'CSS'), p = await empty(page, `${css} .scroll { width: 300px; height: 200px; overflow: auto }`, '<div class="scroll"><div style="height:900px"></div></div>')
      assert.deepEqual(await p.locator('.scroll').evaluate((e) => [getComputedStyle(e, '::-webkit-scrollbar').width, getComputedStyle(e, '::-webkit-scrollbar-thumb').backgroundColor !== 'rgba(0, 0, 0, 0)']), ['14px', true]); await p.close()
      assert.match(css, /scrollbar-color/); assert.match(await code(page, 'Whole page'), /^html/)
    } },
    { do: async (page) => { await field(page, 'Colour').fill('?'); assert.doesNotMatch(await code(page, 'CSS'), /\?|NaN|undefined/) } },
  ],
  // ── Motion ─────────────────────────────────────────────────
  'cubic-bezier': [
    { do: async (page) => { // Chrome moves an element along the same curve
      for (const c of [[0.25, 0.1, 0.25, 1], [0.34, 1.56, 0.64, 1], [0.68, -0.6, 0.32, 1.6], [0.9, 0, 0.1, 1]]) {
        const there = await page.evaluate((c) => { const e = document.body.appendChild(document.createElement('i')), a = e.animate([{ marginLeft: '0px' }, { marginLeft: '1000px' }], { duration: 1000, easing: `cubic-bezier(${c})`, fill: 'both' }); a.pause(); const out = [0.1, 0.25, 0.5, 0.8].map((t) => { a.currentTime = t * 1000; return parseFloat(getComputedStyle(e).marginLeft) / 1000 }); e.remove(); return out }, c)
        close([0.1, 0.25, 0.5, 0.8].map(bezierAt(c)), there, 0.0015, `${c}`)
      }
    } },
    { do: async (page) => { await page.locator('.ds-presets').getByRole('button', { name: 'Ease', exact: true }).click(); assert.equal(await code(page, 'Only the curve'), 'cubic-bezier(0.25, 0.1, 0.25, 1)'); await key(page.getByRole('button', { name: /^First point/ }), 'ArrowRight', 5); assert.ok(await page.evaluate((v) => CSS.supports('transition', v), (await code(page, 'CSS')).replace(/^transition: |;$/g, ''))); assert.doesNotMatch(await code(page, 'Only the curve'), /\(0\.25, 0\.1, 0\.25/) } },
    { do: async (page) => { await field(page, 'x1').fill('7'); const x = Number((await code(page, 'Only the curve')).match(/\(([-\d.]+)/)[1]); assert.ok(x >= 0 && x <= 1, 'time cannot run backwards'); await field(page, 'y1').fill('abc'); assert.doesNotMatch(await code(page), /NaN|abc/) } },
  ],
  'spring-easing': [
    { do: async () => { // the formula beside a spring that is worked out step by step
      for (const [stiffness, damping, mass] of [[180, 12, 1], [100, 10, 1], [170, 26, 1], [400, 60, 2]]) {
        const s = spring({ stiffness, damping, mass }); let x = 0, v = 0; const dt = 1e-5, seen = []
        for (let i = 1; i <= 60000; i++) { v += ((stiffness * (1 - x) - damping * v) / mass) * dt; x += v * dt; if (i % 15000 === 0) seen.push(x) }
        close([0.15, 0.3, 0.45, 0.6].map(s.at), seen, 0.002, `${stiffness}/${damping}/${mass}`)
      }
      assert.ok(Math.abs(spring({ stiffness: 100, damping: 10, mass: 1 }).over - 0.16303) < 0.0001, 'half damped: 16.3 % too far, as the textbook says')
    } },
    { do: async (page) => { // Chrome takes the linear() and moves like the spring
      const easing = (await code(page, 'CSS')).match(/linear\(.*\)/)[0], s = spring({ stiffness: 180, damping: 12, mass: 1 }); assert.equal(easing, linearOf(s))
      const at = [0.1, 0.2, 0.35, 0.6, 0.9], there = await page.evaluate(([easing, at]) => { const e = document.body.appendChild(document.createElement('i')), a = e.animate([{ marginLeft: '0px' }, { marginLeft: '1000px' }], { duration: 1000, easing, fill: 'both' }); a.pause(); return at.map((t) => { a.currentTime = t * 1000; return parseFloat(getComputedStyle(e).marginLeft) / 1000 }) }, [easing, at])
      close(there, at.map((t) => s.at((t * s.ms) / 1000)), 0.006)
    } },
    { with: { damping: 0, stiffness: 1e9 }, do: async (page) => { const css = await code(page, 'CSS'); assert.doesNotMatch(css, /NaN|Infinity/); assert.ok(await page.evaluate((v) => CSS.supports('transition', v), css.replace(/^transition: |;$/g, '')) && Number(css.match(/(\d+)ms/)[1]) <= 30000) } },
  ],
  'keyframes-maker': [
    { do: async (page) => { // half way between two steps the box is where Chrome says, in the tool and in an empty page
      for (const name of await page.locator('.ds-presets button').evaluateAll((l) => l.map((b) => b.title))) {
        await preset(page, name)
        const p = await empty(page, `${await code(page, 'CSS')} .box { width: 120px; height: 120px }`, '<div class="box"></div>'); await p.emulateMedia({ reducedMotion: 'no-preference' })
        const r = await p.evaluate(() => { const [a] = document.getAnimations(); if (!a) return null; a.pause(); const e = document.querySelector('.box'), out = []; for (const t of [0.13, 0.5, 0.77]) { a.currentTime = a.effect.getTiming().duration * t; const s = getComputedStyle(e); out.push([s.translate, s.rotate, s.scale, s.opacity].join('|')) } return out })
        assert.ok(r && new Set(r).size > 1, `${name} moves: ${r}`); await p.close()
      }
    } },
    { do: async (page) => { await page.locator('.tl-page').getByLabel('Step at 38%', { exact: true }).click(); await press(page, 'Remove'); assert.doesNotMatch(await code(page, 'CSS'), /38%/); await field(page, 'Colour').fill('??'); assert.doesNotMatch(await code(page), /NaN|undefined|\?\?/) } },
  ],
  'transform-3d': [
    { do: async (page) => same(page, await code(page, 'CSS'), '.card', ['transform'], { html: '<div class="card" style="width:260px;height:340px"></div>' }).catch(async () => { // the matrix only depends on the size through the origin
      const m = (await styles(page.locator('[data-out]'), ['transform'])).transform, p = await empty(page, await code(page, 'CSS'), '<div class="card"></div>'); assert.equal((await styles(p.locator('.card'), ['transform'])).transform, m); await p.close() }) },
    { do: async (page) => { await preset(page, 'Isometric'); assert.match(await code(page, 'CSS'), /rotateX\((54\.7|55|-35\.3|35\.3)\d*deg\)|rotateX\(-?\d+(\.\d+)?deg\)/); await key(page.locator('.ds-view [role=slider], .ds-view button').first(), 'ArrowRight', 3); assert.doesNotMatch(await code(page), /NaN|undefined/) } },
    { with: { x: 'spin' }, do: async (page) => assert.match(await code(page, 'CSS'), /perspective\(900px\) rotateX\(14deg\)/) },
  ],
  // ── Layout ─────────────────────────────────────────────────
  'flexbox-playground': [
    { do: async (page, help) => { // the whole page: boxes in the sizes and colours of the stage; and the classes for Tailwind know the boxes with a will of their own
      await preset(page, 'Side and page'); const html = await code(page, 'Whole page'), p = await page.context().newPage(); await p.setViewportSize({ width: 800, height: 500 }); await p.setContent(html)
      const r = await p.evaluate(() => [...document.querySelectorAll('.row > *')].map((e) => { const b = e.getBoundingClientRect(); return [Math.round(b.width), getComputedStyle(e).backgroundColor] })); await p.close(); assert.deepEqual(r.map((x) => x[0]), [120, 800 - 16 - 24 - 12 - 120]); assert.equal(r[0][1], 'rgb(255, 138, 92)')
      assert.match(await code(page, 'Tailwind'), /<div class="flex gap-\[12px\]">\s+<div class="flex-\[0_0_120px\]">1<\/div>\s+<div class="flex-\[1_1_0\]">2/)
    } },
    { do: async (page) => { // every ready-made one stands in an empty page as it does on the stage
      for (const name of await page.locator('.ds-presets button').evaluateAll((l) => l.map((b) => b.title))) {
        await preset(page, name); await page.waitForTimeout(600)
        const stage = await page.locator('[data-out]').evaluate((e) => { const b = e.getBoundingClientRect(), s = getComputedStyle(e), l = b.left + parseFloat(s.borderLeftWidth) + parseFloat(s.paddingLeft), t = b.top + parseFloat(s.borderTopWidth) + parseFloat(s.paddingTop); return { w: e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), h: e.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom), at: [...e.children].map((c) => { const r = c.getBoundingClientRect(); return [r.left - l, r.top - t, r.width, r.height] }), own: [...e.children].map((c) => [c.style.width, c.style.minHeight]) } })
        const p = await empty(page, `${await code(page, 'CSS')} .row { width: ${stage.w}px; height: ${stage.h}px }`, await code(page, 'HTML'))
        const there = await p.evaluate((own) => { const e = document.querySelector('.row'); [...e.children].forEach((c, i) => { c.textContent = ''; c.style.width = own[i][0]; c.style.minHeight = own[i][1] }); return [...e.children].map((c) => { const r = c.getBoundingClientRect(); return [r.left, r.top, r.width, r.height] }) }, stage.own); await p.close()
        there.forEach((r, i) => close(r, stage.at[i], 1.5, `${name}, box ${i + 1}`))
      }
    } },
    { do: async (page) => { const n = () => page.locator('.ds-flexitem').count(), was = await n(); await press(page, 'Add'); assert.equal(await n(), was + 1); for (let i = 0; i < was; i++) await page.getByRole('button', { name: /^Remove box/ }).click(); assert.equal(await n(), 1); assert.ok(await page.getByRole('button', { name: /^Remove box/ }).isDisabled(), 'the last box stays') } },
  ],
  'css-grid-maker': [
    { do: async (page) => { // a row set to auto can be seen and pressed on the stage, with an area in it and without
      await preset(page, 'Magazine'); const strip = page.getByRole('button', { name: /^Area strip/ }); assert.ok((await strip.boundingBox()).height >= 40); await strip.click(); await page.getByRole('button', { name: 'Remove', exact: true }).click(); assert.ok((await page.getByRole('button', { name: 'New area in column 1, row 3' }).boundingBox()).height >= 40)
    } },
    { do: async (page) => { // a narrow stage draws fixed widths smaller, and says so
      assert.equal(await page.getByText('fixed widths are drawn at').count(), 0); await page.setViewportSize({ width: 390, height: 844 }); await page.getByText('fixed widths are drawn at').waitFor()
    } },
    { do: async (page) => { await field(page, 'Name').fill('<b>Grid'); assert.match(await code(page, 'HTML'), /class="b-grid">&lt;b>Grid</); await field(page, 'Name').fill('Grid'); assert.match(await code(page, 'With names'), /\.grid-1 \{ grid-area: grid-1; \}/) } },
    { do: async (page) => { // with names and with lines: the same places in an empty page
      for (const name of ['Page', 'Bento', 'Dashboard', 'Magazine']) {
        await preset(page, name); const at = async (tab) => { const p = await empty(page, `${await code(page, tab)} .grid { width: 900px; height: 600px }`, await code(page, 'HTML')), r = await p.evaluate(() => [...document.querySelector('.grid').children].map((c) => { const b = c.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map(Math.round) })); await p.close(); return r }
        const a = await at('With names'); assert.deepEqual(a, await at('With lines'), name); if (name === 'Page') assert.deepEqual(a, [[0, 0, 900, 64], [0, 76, 200, 456], [212, 76, 516, 456], [740, 76, 160, 456], [0, 544, 900, 56]])
      }
    } },
    { do: async (page) => { // draw one over two empty cells
      await preset(page, 'Empty'); await page.locator('.ds-view').evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await page.waitForTimeout(700); const a = await page.locator('[data-cell="0,0"]').boundingBox(), b = await page.locator('[data-cell="1,1"]').boundingBox()
      await page.mouse.move(a.x + 20, a.y + 20); await page.mouse.down(); await page.mouse.move(b.x + 30, b.y + 30, { steps: 4 }); await page.mouse.up(); assert.match(await code(page, 'With names'), /"box-1 box-1 \.\s*"\s+"box-1 box-1 \.\s*"/)
    } },
    { do: async (page) => { await field(page, 'Column 1').fill('wide'); await says(page, /A column or row says “wide”/); await field(page, 'Column 1').fill('200px'); await field(page, 'Name').fill('nav'); await says(page, /Two areas are called “nav”/) } },
  ],
  'aspect-ratio': [
    { do: async (page) => { for (const [size, a, b] of [['1920 x 1080', 16, 9], ['1366x768', 683, 384], ['3440 by 1440', 43, 18], ['1080 × 1350', 4, 5], ['2.39 1', 239, 100]]) { await field(page, 'Which ratio is this size?').fill(size); assert.match(await code(page, 'CSS'), new RegExp(`aspect-ratio: ${a} / ${b};`), size) } } },
    { do: async (page) => { await field(page, 'Width').fill('1280'); assert.equal(await field(page, 'Height').inputValue(), '720'); await field(page, 'Height').fill('540'); assert.equal(await field(page, 'Width').inputValue(), '960'); assert.match(await code(page, 'Older browsers'), /padding-top: 56\.25%/) } },
    { do: async (page) => { await field(page, 'Ratio').fill('0'); await says(page, /Write both numbers of the ratio/) } },
  ],
  'responsive-preview': [
    { do: async (page) => { // the page in the frame has the width that was asked for
      const wide = () => page.frameLocator('.ds-frame-box iframe').first().locator('html').evaluate(() => [innerWidth, getComputedStyle(document.querySelector('nav')).display])
      await page.getByRole('radio', { name: /^Phone\s*393/ }).click(); await page.waitForTimeout(200); assert.deepEqual(await wide(), [393, 'none']); await page.getByRole('radio', { name: /^Tablet/ }).click(); await page.waitForTimeout(200); assert.deepEqual(await wide(), [820, 'flex'])
      await option(page, 'All at once'); assert.equal(await page.locator('.ds-frame-box iframe').count(), 5)
    } },
    { expect: /^A loop without an end/, do: async (page) => { // a page cannot reach out, nor the site around it: Chrome says so in its log, which is right here
      page.removeAllListeners('console')
      await field(page, 'HTML of your page').fill('<h1 id=x>Mine</h1><img src="https://example.com/a.png"><script>try { top.document.title = "taken"; document.getElementById("x").textContent = "out" } catch { document.getElementById("x").textContent = "locked" }</script>'); await page.waitForTimeout(700)
      const h1 = page.frameLocator('.ds-frame-box iframe').first().locator('h1'); assert.equal(await h1.innerText(), 'Mine', 'scripts are off'); await page.getByLabel('Let its scripts run').click(); await page.waitForTimeout(500); assert.equal(await h1.innerText(), 'locked'); assert.doesNotMatch(await page.title(), /taken/)
      assert.doesNotMatch(await page.locator('.ds-frame-box iframe').first().getAttribute('sandbox'), /same-origin/)
      // a loop without an end is ended and no other starts after it; data stays as it is
      await field(page, 'HTML of your page').fill('<h1 id=x>Mine</h1><script>for (;;) ;</script><script>let n = 0; while (n < 9) n += 1; document.getElementById("x").textContent = "after"</script><script type="application/json">{"for (;;)": 1}</script>'); await page.waitForTimeout(2500)
      assert.equal(await h1.innerText(), 'Mine', 'no loop runs after that'); assert.match(await page.locator('.ds-frame-box iframe').first().getAttribute('srcdoc'), /json">{"for \(;;\)": 1}/)
      await field(page, 'HTML of your page').fill('<h1 id=x>Mine</h1><script>let n = 0; while (n < 1e6) n += 1; document.getElementById("x").textContent = n</script>'); await page.waitForTimeout(1200); assert.equal(await h1.innerText(), '1000000')
    } },
  ],

  // ── Type ───────────────────────────────────────────────────
  'fluid-type': [
    // by hand: 16 px at 320 to 24 px at 1280 grows 8 px in 960, that is 0.8333vw, and starts at 13.333 px = 0.8333rem
    { with: { min: 16, max: 24, from: 320, to: 1280 }, do: async (page) => assert.equal(await code(page, 'CSS'), 'font-size: clamp(1rem, 0.8333rem + 0.8333vw, 1.5rem);') },
    { do: async (page) => { // in pages of these widths Chrome gives the sizes that were asked for
      const css = await code(page, 'CSS'); for (const [w, px] of [[320, 34], [360, 34], [820, 55], [1280, 76], [1700, 76]]) { const p = await empty(page, `p { ${css} }`, '<p>x</p>', { width: w, height: 400 }); close([parseFloat((await styles(p.locator('p'), ['font-size']))['font-size'])], [px], 0.02, `at ${w}`); await p.close() }
      assert.equal(fluidCss({ min: 40, max: 20, from: 400, to: 1200 }), 'clamp(1.25rem, 3.125rem - 2.5vw, 2.5rem)'); assert.equal(fluidCss({ min: 18, max: 18, from: 400, to: 1200 }), '1.125rem')
    } },
    { do: async (page) => { await field(page, 'Up to a page of').fill('1500'); await says(page, /first page width has to be smaller/); await field(page, 'Smallest').fill('big'); await says(page, /numbers above 0/) } },
  ],
  'type-scale': [
    { do: async (page) => { // on a phone the sizes stay in sight as far as the last slider, and make room below
      await page.setViewportSize({ width: 390, height: 844 }); const top = async (q) => (await page.locator(q).first().boundingBox()).y, to = (q, y) => page.locator(q).last().evaluate((e, y) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - y, behavior: 'instant' }), y)
      await to('.ds-side .ant-slider', 600); await page.waitForTimeout(80); assert.ok(await top('.ds-view') >= 60, 'in sight'); await to('.ds-code', 200); await page.waitForTimeout(80); assert.ok(await top('.ds-view') < -100, 'gone')
    } },
    { with: { base: 16, ratio: '1.5', up: 3, down: 1 }, do: async (page) => assert.deepEqual((await code(page, 'List')).split('\n').map((l) => Number(l.split('\t')[1])), [54, 36, 24, 16, 10.67]) },
    { do: async (page) => { assert.equal(await page.locator('[data-out="5"]').evaluate((e) => parseFloat(getComputedStyle(e).fontSize).toFixed(1)), (17 * 1.25 ** 5).toFixed(1)); await page.getByLabel('Whole pixels').click(); assert.ok((await code(page, 'List')).split('\n').every((l) => Number.isInteger(Number(l.split('\t')[1])))) } },
    { with: { up: 5000, ratio: 'tiny' }, do: async (page) => { const l = (await code(page, 'List')).split('\n'); assert.ok(l.length < 20 && !l.join().includes('NaN')) } },
  ],
  'readable-text': [
    { do: async (page) => { // the letters in a line, counted by Chrome in an empty page
      await page.waitForTimeout(1200); const said = Number((await page.locator('.ds-side').innerText()).match(/(\d+)\s*letters in a line/)[1]), css = await code(page, 'CSS'), text = await field(page, 'Your text').inputValue()
      const p = await empty(page, css, `<div class="text">${text.split(/\n+/).map((t) => `<p>${t}</p>`).join('')}</div>`), n = await p.evaluate(() => { const e = document.querySelector('.text p'), t = e.firstChild, r = document.createRange(), tops = []; for (let i = 0; i < t.length; i++) { r.setStart(t, i); r.setEnd(t, i + 1); tops.push(Math.round(r.getClientRects()[0]?.top ?? 0)) } const lines = new Map(); tops.forEach((y) => lines.set(y, (lines.get(y) ?? 0) + 1)); const full = [...lines.values()].slice(0, -1); return full.reduce((a, b) => a + b) / full.length }); await p.close()
      assert.ok(Math.abs(n - said) <= 5, `${said} letters said, ${n} counted`)
    } },
    { do: async (page) => { await field(page, 'Your text').fill(''); assert.doesNotMatch(await page.locator('.tl-page').innerText(), /NaN|undefined|Infinity/) } },
  ],
  'font-viewer': [
    { do: async (page) => { // what the file says, beside what Chrome measures with it
      await page.locator('.tl-page input[type=file]').setInputFiles(font('KaTeX_SansSerif-Bold.ttf')); await page.waitForFunction(() => document.querySelector('.ds-rows')?.innerText.includes('SansSerif-Bold')); const r = await rows(page)
      assert.match(r.Family, /KaTeX_SansSerif/); assert.match(r.Style, /Bold, weight 700/)
      const h = await page.evaluate(() => { const x = new OffscreenCanvas(10, 10).getContext('2d'); x.font = `1000px ${getComputedStyle(document.querySelector('[data-out]')).fontFamily}`; return ['x', 'H'].map((c) => x.measureText(c).actualBoundingBoxAscent / 10) }); close([parseFloat(r['Small x']), parseFloat(r.Capitals)], h, 3, 'heights')
      assert.match(await code(page, 'CSS'), /format\("truetype"\);\s+font-weight: 700;/)
    } },
    { do: async (page) => { // the same font in three wrappings
      const n = []; for (const e of ['ttf', 'woff']) { await page.locator('.tl-page input[type=file]').setInputFiles(font(`KaTeX_Main-Italic.${e}`)); await page.waitForFunction((e) => document.querySelector('.ds-rows')?.innerText.includes(`Italic.${e},`), e); n.push([(await rows(page)).Glyphs, await page.locator('.ds-fontinfo').getByRole('heading', { name: /characters$/ }).innerText()].join()) } assert.equal(n[0], n[1])
      await page.locator('.tl-page input[type=file]').setInputFiles(font('KaTeX_Main-Italic.woff2')); await page.getByText('packed so tightly').waitFor()
    } },
    { do: async (page, help) => { await page.locator('.tl-page input[type=file]').setInputFiles(help.file('broken.ttf')); await says(page, /not a font this tool can read/); const f = font('KaTeX_Main-Bold.ttf'); await page.locator('.tl-page input[type=file]').setInputFiles({ ...f, buffer: f.buffer.subarray(0, 900) }); await says(page, /damaged/) } },
  ],
  // ── Drawings ───────────────────────────────────────────────
  'svg-path-editor': [
    { do: async (page) => { // whatever is done to the writing, Chrome draws the same line
      for (const d of WAYS) {
        const was = await measured(page, d), list = parsePath(d), alike = async (now, by, what) => { const m = await measured(page, now); close([m.l], [was.l], by * 3, `${what} of ${d}, length`); close(m.box, was.box, by, `${what} of ${d}, frame`); close(m.at, was.at, by * 3, `${what} of ${d}, places`) }
        await alike(writePath(list, { digits: 4 }), 0.01, 'plain'); await alike(writePath(list, { digits: 3, short: true }), 0.03, 'short'); await alike(writePath(toCurves(list), { digits: 5 }), 0.05, 'curves'); close(boundsOf(list), was.box, 0.02, `frame of ${d}`)
        for (let i = 1; i < list.length; i++) if (list[i].c !== 'A' && list[i].c !== 'M') await alike(writePath(split(list, i), { digits: 5 }), 0.05, `point in step ${i + 1}`)
      }
      const long = writePath(parsePath(WAYS[2]), { digits: 1 }), short = writePath(parsePath(WAYS[2]), { digits: 1, short: true }); assert.ok(short.length < long.length)
    } },
    { do: async (page) => { // a whole SVG goes in, a point is moved, and the drawing follows
      await field(page, 'Path, or a whole SVG to take it from').fill('<svg viewBox="0 0 24 24"><path fill="red" d="M4 4h16v16H4z"/></svg>')
      assert.equal(await page.locator('.ds-point').count(), 4); await page.waitForTimeout(1200); assert.match(await code(page, 'Plain path'), /^M4 4 ?H20 ?V20 ?H4 ?Z$/)
      const svg = await code(page, 'SVG'); assert.match(svg, /viewBox="4 4 16 16"/); await pull(page, page.getByRole('button', { name: 'Point 1, start' }), -30, -30); assert.notEqual(await code(page, 'SVG'), svg); await press(page, 'Undo'); assert.equal(await code(page, 'SVG'), svg)
    } },
    { do: async (page, help) => { const { name, bytes: b } = await save(page, help, 'PNG'), pic = await help.image(b); assert.equal(name, 'drawing.png'); assert.equal(Math.max(pic.width, pic.height), 1600); close(pic.at(Math.round(pic.width / 2), Math.round(pic.height / 2)), [244, 63, 94, 255], 1, 'the heart is red'); assert.equal(pic.at(3, pic.height - 4)[3], 0) } },
    { do: async (page) => { const f = field(page, 'Path, or a whole SVG to take it from'); await f.fill('L10 10'); await says(page, /A path starts with M/); await f.fill('M10 10 L20'); await says(page, /not complete/); await f.fill('<svg><circle r="4"/></svg>'); await says(page, /no path in this SVG/); await f.fill('M10 10 L20 20'); assert.equal(await page.locator('.tl-note[data-kind=error]').count(), 0) } },
  ],
  'svg-waves': [
    { do: async (page, help) => { // the SVG, the CSS and the picture show the waves of the stage
      const svg = await code(page, 'SVG'), front = svg.match(/fill="(#\w+)"\/>\s*<\/svg>/)[1]; assert.equal(front, '#1e3a8a'); assert.equal(svg.match(/<path/g).length, 4)
      const p = await empty(page, `${await code(page, 'CSS')} .section { width: 1440px; height: 500px }`, '<div class="section"></div>', { width: 1440, height: 500 }), a = await help.image(await shoot(p)); await p.setContent(`<style>body { margin: 0; background: #fdf3e0 } svg { position: absolute; bottom: 0; left: 0; width: 1440px; height: 320px }</style>${svg}`); const b = await help.image(await shoot(p)); await p.close()
      for (let x = 20; x < 1440; x += 97) for (let y = 40; y < 500; y += 53) close(a.at(x, y).slice(0, 3), b.at(x, y).slice(0, 3), 8, `${x}, ${y}`); close(a.at(700, 498).slice(0, 3), bytes(front), 1, 'the front wave'); close(a.at(5, 5).slice(0, 3), bytes('#fdf3e0'), 1, 'the sky')
      const pic = await help.image((await save(page, help, 'PNG')).bytes); assert.deepEqual([pic.width, pic.height], [2880, 1800])
    } },
    { do: async (page) => { const h = page.getByRole('button', { name: 'Point 3 of the front wave', exact: true }), was = await code(page, 'SVG'); await key(h, 'ArrowUp', 6); const now = await code(page, 'SVG'); assert.equal(now.split('\n').slice(0, 4).join(), was.split('\n').slice(0, 4).join(), 'the others stay'); assert.notEqual(now, was); await option(page, 'Steps'); assert.ok([...(await code(page, 'SVG')).matchAll(/ d="([^"]+)"/g)].every((m) => /^[mhvz\d\s.-]+$/i.test(m[1])), 'steps have no curves') } },
    { do: async (page) => { await field(page, 'In front').fill('deep'); assert.doesNotMatch(await code(page, 'SVG'), /deep|NaN|undefined/) } },
  ],
  'svg-blobs': [
    { do: async (page) => { // the soft line goes through every point and stays closed
      const pts = [[100, 10], [180, 60], [170, 150], [90, 190], [20, 120]], d = writePath(smooth(pts, { round: true }), { digits: 3 }), far = await page.evaluate(([d, pts]) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); const l = p.getTotalLength(), a = p.getPointAtLength(0), z = p.getPointAtLength(l); return [Math.hypot(a.x - z.x, a.y - z.y), ...pts.map(([x, y]) => { let m = 1e9; for (let i = 0; i <= 2000; i++) { const q = p.getPointAtLength((l * i) / 2000); m = Math.min(m, Math.hypot(q.x - x, q.y - y)) } return m })] }, [d, pts]); assert.ok(far.every((v) => v < 0.4), `${far}`)
    } },
    { do: async (page, help) => { const pic = await help.image((await save(page, help, 'PNG')).bytes); assert.deepEqual([pic.width, pic.height], [1600, 1600]); assert.equal(pic.at(10, 10)[3], 0); assert.equal(pic.at(800, 800)[3], 255); const n = async () => page.locator('.ds-view .ds-handle').count(); assert.equal(await n(), 6); await key(page.getByRole('button', { name: 'Point 2', exact: true }), 'Delete'); assert.equal(await n(), 5); assert.ok(await page.evaluate((v) => CSS.supports('clip-path', v), (await code(page, 'Cut a picture')).match(/clip-path: (.*);/)[1])) } },
    { do: async (page) => { await field(page, 'From').fill('x'); assert.doesNotMatch(await code(page, 'SVG'), /"x"|NaN|undefined/) } },
  ],
  'icon-finder': [
    { do: async (page) => { // the wall is one stop for the Tab key, the arrow keys go through it
      const here = () => page.evaluate(() => document.activeElement.title || document.activeElement.getAttribute('aria-label')); await page.getByRole('button', { name: /Show more of 1,/ }).waitFor()
      await page.getByLabel('Find an icon').focus(); await page.keyboard.press('Tab'); assert.equal(await here(), 'sailboat'); await page.keyboard.press('ArrowRight'); assert.equal(await here(), 'heart'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowUp'); assert.equal(await here(), 'heart')
      await page.keyboard.press('Enter'); await page.locator('.ds-iconbig').getByText('heart', { exact: true }).waitFor(); await page.keyboard.press('Tab'); assert.match(await page.evaluate(() => document.activeElement.textContent), /Show more/)
    } },
    { do: async (page) => { // the first icons are there before the others have come, and nothing moves when they do. The file with all of them is known by an icon the site uses nowhere else, its size says nothing: files of the site itself are as large
      let go, held = 0; const wait = new Promise((r) => { go = r }); await page.route(/assets\/.*\.js/, async (r) => { const js = await r.fetch().then((a) => a.text(), () => ''); if (js.includes('"axis-3d"')) { held++; await wait } await r.continue() })
      await page.reload({ waitUntil: 'domcontentloaded' }); await page.locator('.ds-iconwall button').first().waitFor(); await page.getByRole('button', { name: 'The others are coming' }).waitFor(); const place = () => page.evaluate(() => ['.ds-iconwall', '.ds-code', '.ds-tools'].map((q) => Math.round(document.querySelector(q).getBoundingClientRect().top + scrollY))), was = await place()
      assert.ok(await page.locator('.ds-iconwall button').count() >= 48); assert.match(await code(page, 'SVG'), /<path/); assert.equal(held, 1, 'the file with all icons is still on its way'); go(); await page.getByRole('button', { name: /Show more of 1,/ }).waitFor(); assert.deepEqual(await place(), was)
    } },
    { do: async (page, help) => { // found by what it means
      await page.getByRole('button', { name: /Show more of 1,/ }).waitFor()
      const find = page.getByLabel('Find an icon'), first = async (t) => { await find.fill(t); await page.waitForTimeout(250); return page.locator('.ds-iconwall button').evaluateAll((l) => l.slice(0, 8).map((e) => e.title)) }
      assert.ok((await first('delete')).some((n) => n.startsWith('trash'))); assert.ok((await first('money')).some((n) => /banknote|coins|wallet/.test(n))); assert.equal((await first('heart'))[0], 'heart'); assert.ok((await first('arrow left'))[0] === 'arrow-left')
      await page.locator('.ds-iconwall').getByRole('button', { name: 'arrow-left', exact: true }).click(); await page.getByLabel('Takes the colour of the text').click(); await field(page, 'Colour').fill('#0055ff')
      const pic = await help.image((await save(page, help, 'PNG')).bytes); assert.deepEqual([pic.width, pic.height], [512, 512]); close(pic.at(256, 256), [0, 85, 255, 255], 2, 'the line in the middle'); assert.equal(pic.at(20, 20)[3], 0)
      const css = await code(page, 'CSS'), p = await empty(page, `${css} .icon { width: 200px !important; height: 200px !important }`, '<i class="icon"></i>', { width: 200, height: 200 }), shot = await help.image(await shoot(p)); await p.close(); close(shot.at(100, 100).slice(0, 3), [0, 85, 255], 2, 'as a mask'); close(shot.at(5, 5).slice(0, 3), [255, 255, 255], 0)
    } },
    { do: async (page) => { await page.getByLabel('Find an icon').fill('qqxz'); await page.getByText('No icon is called that').waitFor() } },
  ],
  'svg-to-css': [
    { do: async (page) => { // the drawing is to be seen at once, on a light and on a dark page
      const pic = page.locator('.ds-asicon'); await pic.waitFor(); assert.ok((await pic.boundingBox()).height > 100); assert.equal(await pic.locator('figure').count(), 2); assert.ok((await pic.locator('i').last().boundingBox()).width > 60)
      await option(page, 'In one colour'); await field(page, 'Colour').fill('blurple'); await page.waitForTimeout(200); assert.match(await page.locator('.tl-note').first().innerText(), /not a colour I know/)
    } },
    { in: '<svg viewBox="0 0 10 20"><path d="M0 0h10v20z" fill="#f00"/></svg>', want: (r) => r.text.includes('width: 10px;\n  height: 20px;') && r.text.includes("%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 20'%3E%3Cpath d='M0 0h10v20z' fill='%23f00'/%3E%3C/svg%3E") },
    { in: '<?xml version="1.0"?><!-- made by hand --><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor"><g/></svg>', with: { as: 'mask', color: 'teal' }, want: (r) => /background: teal;/.test(r.text) && /mask: url\("data:image\/svg\+xml,/.test(r.text) && !/by hand|currentColor/.test(r.text) },
    { in: '<svg width="5" height="5"><text>100% &amp; "so"</text></svg>', with: { as: 'url' }, want: /100%25 (%26|&)amp; 'so'/ },
    { in: '<circle r="4"/>', error: /no complete SVG/ }, { in: 'hello', error: /Paste the code of an SVG/ },
    { do: async (page, help) => { // an empty page shows the colours of the drawing
      await field(page, 'Your SVG').fill(help.file('drawing.svg').buffer.toString()); await page.waitForTimeout(400); const css = await page.locator('.tl-answer textarea').first().inputValue(), p = await empty(page, css, '<div class="icon"></div>', { width: 400, height: 300 }), pic = await help.image(await shoot(p)); await p.close(); close(pic.at(4, 4).slice(0, 3), [32, 64, 128], 1, 'the ground of the drawing')
    } },
  ],
  // ── Sizes of real things ───────────────────────────────────
  'golden-ratio': [
    { do: async (page) => { const r = await rows(page); assert.deepEqual([r['Long part'], r['Short part'], r['And again']], ['618.034', '381.966', '236.068']); await option(page, 'Short part'); await field(page, 'How long it is').fill('100'); assert.equal((await rows(page))['Long part'], '161.803') } },
    { do: async (page) => { // the spiral is one line: each quarter begins where the one before ended, and turns smoothly
      const off = await page.locator('svg[data-out] path').evaluateAll((l) => l.slice(1).map((p, i) => { const q = l[i], n = q.getTotalLength(), near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), ends = [q.getPointAtLength(0), q.getPointAtLength(n)], own = [p.getPointAtLength(0), p.getPointAtLength(p.getTotalLength())]; return Math.min(...ends.flatMap((a) => own.map((b) => near(a, b)))) })); assert.ok(off.length === 9 && off.every((v) => v < 0.002), `${off}`)
    } },
    { do: async (page) => { await field(page, 'How long it is').fill('-3'); await says(page, /number above 0/) } },
  ],
  'paper-sizes': [
    // ISO 216: A4 is 210 x 297 mm, 595 x 842 points, 2480 x 3508 px at 300 dpi; each size is half of the one before
    { do: async (page) => { const r = await rows(page); assert.deepEqual([r.mm, r.Inches, r.Points, r['At 300 dpi'], r.Ratio], ['210 × 297', '8.27 × 11.69', '595 × 842', '2480 × 3508 px', '1 : 1.414']); await page.getByRole('button', { name: /^A3,/ }).click({ position: { x: 12, y: 12 } }); await page.getByLabel('Lying').click(); assert.equal((await rows(page)).mm, '420 × 297'); assert.match(await code(page, 'Print CSS'), /size: A3 landscape;/) } },
    { with: { group: 'us', at: 2 }, do: async (page) => { const r = await rows(page); assert.deepEqual([r.Inches, r.Points, r['At 300 dpi']], ['8.5 × 11', '612 × 792', '2550 × 3300 px']) } },
    { with: { group: 'papyrus', at: 77 }, do: async (page) => assert.equal((await rows(page)).cm.includes('NaN'), false) },
  ],
  'screen-ppi': [
    { do: async (page) => { // a wrong number is said, also for the second screen, and nothing is claimed about sharpness then
      await field(page, 'Diagonal').first().fill('15,6'); assert.match((await rows(page)).Density, /^188.28/); await field(page, 'Diagonal').first().fill('0'); await says(page, /as numbers above 0/); assert.equal(await page.getByText('20/20 sight').count(), 0)
      await field(page, 'Diagonal').first().fill('27'); await field(page, 'Diagonal').last().fill(''); await says(page, /The second screen needs three numbers/)
    } },
    // the makers say: 27 inches with 2560 x 1440 has 108.79 ppi, a MacBook Pro 14 254, an iPhone 15 460
    { do: async (page) => { assert.equal((await rows(page)).Density, '108.79 ppi'); await preset(page, 'MacBook 14'); assert.equal(Math.round(parseFloat((await rows(page)).Density)), 254); await preset(page, 'Phone'); assert.equal(Math.round(parseFloat((await rows(page)).Density)), 460) } },
    { do: async (page) => { await field(page, 'Diagonal').first().fill('0'); await says(page, /numbers above 0/) } },
  ],
  'phone-safe-areas': [
    // the published insets: iPhone 15 upright 59 and 34, lying 59 at the sides and 21 below
    { do: async (page) => { const r = await rows(page); assert.deepEqual([r.Screen, r.Top, r.Bottom, r['Free part']], ['393 × 852 pt', '59 pt', '34 pt', '393 × 759 pt']); await page.getByLabel('Lying').click(); const l = await rows(page); assert.deepEqual([l.Screen, l.Top, l.Bottom, l.Sides], ['852 × 393 pt', '0 pt', '21 pt', '59 pt']); assert.equal((await code(page, 'All as CSV')).split('\n').length, PHONES.length + 1, 'every phone and a head'); assert.match(await code(page, 'HTML'), /viewport-fit=cover/) } },
    { with: { at: '99' }, do: async (page) => assert.doesNotMatch(await page.locator('.tl-page').innerText(), /NaN|undefined/) },
  ],
  'design-tokens': [
    { in: '{"size":{"$type":"dimension","a":{"$value":{"value":8,"unit":"px"}},"b":{"$value":"{size.a}"}}}', want: (r) => r.stats.find((x) => x[0] === 'Links')[1] === '1' },
    { do: async (page) => { // to look at, and only the settings that count for what was pasted
      const look = page.locator('.ds-tokens'); await look.waitFor(); assert.deepEqual(await look.locator('section').evaluateAll((l) => l.map((e) => e.dataset.kind)), ['color', 'size', 'font', 'shadow', 'curve']); assert.match(await look.innerText(), /color-button\s+is color-accent/)
      await field(page, 'Tokens as JSON, or CSS with variables').fill(':root { --ink: #111; --link: var(--ink); --gap: 1.5rem }'); await page.waitForTimeout(300); assert.equal(await field(page, 'JSON becomes').count(), 0); assert.ok(await page.getByText('One flat list').count()); assert.equal(await look.locator('[data-kind=color] li').count(), 2)
    } },
    { in: '{"color":{"$type":"color","ink":{"$value":"#111111"},"link":{"$value":"{color.ink}"}},"space":{"small":{"$type":"dimension","$value":{"value":8,"unit":"px"}}}}', want: ':root {\n  --color-ink: #111111;\n  --color-link: var(--color-ink);\n  --space-small: 8px;\n}' },
    { in: '{"color":{"ink":{"value":"#111"},"link":{"value":"{color.ink.value}"}},"ease":[0.4,0,0.2,1]}', with: { to: 'scss', prefix: 'ds', keep: false }, want: '$ds-color-ink: #111;\n$ds-color-link: #111;\n$ds-ease: cubic-bezier(0.4, 0, 0.2, 1);' },
    { in: '{"color":{"ink":{"$value":"#111","$description":"Text"},"link":{"$value":"{color.ink}"}}}', with: { to: 'less' }, want: '@color-ink: #111; // Text\n@color-link: @color-ink;' },
    { in: '{"color":{"ink":{"$value":"#111"},"link":{"$value":"{color.ink}"}}}', with: { to: 'json' }, want: (r) => { const j = JSON.parse(r.text); return j['color-ink'] === '#111' && j['color-link'] === '#111' } },
    // the shadow and the font of the format the W3C group wrote down
    { in: '{"lift":{"$type":"shadow","$value":{"color":"#00000080","offsetX":{"value":0.5,"unit":"rem"},"offsetY":{"value":0.5,"unit":"rem"},"blur":{"value":1.5,"unit":"rem"},"spread":{"value":0,"unit":"rem"}}},"title":{"$type":"typography","$value":{"fontFamily":["Work Sans","sans-serif"],"fontSize":{"value":42,"unit":"px"},"fontWeight":700,"lineHeight":1.2}}}', want: ':root {\n  --lift: 0.5rem 0.5rem 1.5rem 0rem #00000080;\n  --title: 700 42px/1.2 "Work Sans", sans-serif;\n}' },
    { in: ':root { --color-ink: #111; /* the ink */ --color-link: var(--color-ink) }', want: (r) => { const j = JSON.parse(r.text); return j.color.ink.$value === '#111' && j.color.ink.$type === 'color' && j.color.link.$value === '{color.ink}' } },
    { in: '{"a":{"$value":"{b}"},"b":{"$value":"{a}"}}', error: /points to itself in a circle/ }, { in: '{"a":{"$value":"{gone}"}}', error: /no such token/ },
    { in: '{"a": 1,\n"b": }', error: /mistake/ }, { in: 'hello', error: /neither JSON nor CSS/ },
  ],
}
