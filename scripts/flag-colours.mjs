// Every flag as six by six colours, for /explore/countries: what is shown while
// the flag itself is on its way, or when it does not come.
//
//   node scripts/flag-colours.mjs
//
// Source: flagcdn.com (public domain). Writes src/data/flagColours.json:
//   { in: "f93fff181:000000…" }    up to ten colours, then one digit a cell, row by row.
import fs from 'node:fs'
import { chromium } from 'playwright'

const N = 6
const OUT = new URL('../src/data/flagColours.json', import.meta.url)
const names = await (await fetch('https://flagcdn.com/en/codes.json')).json()
const codes = Object.keys(names).filter((c) => c.length === 2).sort()

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
const out = {}
for (let at = 0; at < codes.length; at += 8) {
  await Promise.all(codes.slice(at, at + 8).map(async (code) => {
    const file = Buffer.from(await (await fetch(`https://flagcdn.com/w80/${code}.png`)).arrayBuffer())
    out[code] = await page.evaluate(async ({ src, N }) => {
      const pic = new Image()
      pic.src = src
      await pic.decode()
      const { width: w, height: h } = pic
      const pen = new OffscreenCanvas(w, h).getContext('2d')
      pen.drawImage(pic, 0, 0)
      const { data } = pen.getImageData(0, 0, w, h)
      const hex = (r, g, b) => [r, g, b].map((v) => Math.round(v / 17).toString(16)).join('')
      // The colour most of a cell has: an average would turn a border into mud.
      const cells = Array.from({ length: N * N }, (_, i) => {
        const many = {}
        const [cx, cy] = [i % N, Math.floor(i / N)]
        for (let y = Math.floor((cy * h) / N); y < Math.floor(((cy + 1) * h) / N); y++) {
          for (let x = Math.floor((cx * w) / N); x < Math.floor(((cx + 1) * w) / N); x++) {
            const k = (y * w + x) * 4
            const c = data[k + 3] < 128 ? 'fff' : hex(data[k], data[k + 1], data[k + 2]) // Nepal is not a rectangle
            many[c] = (many[c] || 0) + 1
          }
        }
        return Object.keys(many).reduce((a, b) => (many[b] > many[a] ? b : a))
      })
      const often = (c) => cells.filter((x) => x === c).length
      const list = [...new Set(cells)].sort((a, b) => often(b) - often(a)).slice(0, 10)
      const far = (a, b) => [0, 1, 2].reduce((sum, i) => sum + Math.abs(parseInt(a[i], 16) - parseInt(b[i], 16)), 0)
      return `${list.join('')}:${cells.map((c) => list.reduce((best, x, i) => (far(c, x) < far(c, list[best]) ? i : best), 0)).join('')}`
    }, { src: `data:image/png;base64,${file.toString('base64')}`, N })
  }))
}
await browser.close()
const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)))
fs.writeFileSync(OUT, `${JSON.stringify(sorted, null, 0).replace(/","/g, '",\n"')}\n`)
console.log(`${codes.length} flags, ${fs.statSync(OUT).size} bytes`)
