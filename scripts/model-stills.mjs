// Pictures of the models in the 3D library, so that a visit does not load the
// models themselves (16 MB for 13 of them).
//
//   npx vite --port 3190                                    a dev or preview server first
//   BASE=http://localhost:3190 node scripts/model-stills.mjs
//
// The library takes a still of every model it has no picture of and keeps it in
// the browser's cache (src/components/luxe/modelStills.js). This opens the
// library, waits for them and writes them to public/samples/3d/library, with the
// colour of the wall behind each in src/data/modelStills.json. Models made from
// an uploaded picture are left out. To take one again, delete its line there.

import { chromium } from 'playwright'
import fs from 'node:fs'

const BASE = process.env.BASE || 'http://localhost:3190'
const OUT = new URL('../public/samples/3d/library/', import.meta.url)
const LIST = new URL('../src/data/modelStills.json', import.meta.url)

const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-web-security'] })
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
let rows = []
page.on('response', async (r) => {
  if (!r.url().includes('/api/mesh/list') || !r.ok()) return
  const body = await r.json().catch(() => null)
  const found = Object.values(body?.data ?? body ?? {}).find(Array.isArray) || []
  rows = [...new Map([...rows, ...found].map((row) => [row.jobId, row])).values()]
})
await page.goto(`${BASE}/ai/3d?tab=library`)

const names = () => page.evaluate(async () => (await (await caches.open('model-stills')).keys()).length)
for (let had = -1, calm = 0; calm < 4;) {
  await page.mouse.wheel(0, 700)
  await page.waitForTimeout(2500)
  const now = await names()
  calm = now === had ? calm + 1 : 0
  had = now
}
const stills = await page.evaluate(async () => {
  const box = await caches.open('model-stills')
  return Promise.all((await box.keys()).map(async (key) => {
    const answer = await box.match(key)
    const bytes = new Uint8Array(await answer.arrayBuffer())
    return { id: decodeURIComponent(key.url.split('/').pop()), hue: answer.headers.get('x-hue'), data: btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')) }
  }))
})
await browser.close()

const hues = JSON.parse(fs.readFileSync(LIST, 'utf8'))
fs.mkdirSync(OUT, { recursive: true })
for (const { id, hue, data } of stills) {
  const row = rows.find((r) => r.jobId === id)
  if (!row || row.imageUrl) continue
  const file = Buffer.from(data, 'base64')
  fs.writeFileSync(new URL(`${id}.webp`, OUT), file)
  hues[id] = hue
  console.log(id, `${Math.round(file.length / 1024)} KB`, row.prompt)
}
fs.writeFileSync(LIST, `${JSON.stringify(hues, null, 2)}\n`)
