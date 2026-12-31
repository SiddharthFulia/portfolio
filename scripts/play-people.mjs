// The faces of our ten characters in one small picture, side by side: they look over the edge of
// the table on /codex (src/components/play/lobby/GameTable.jsx), without any 3D there.
//
//   node scripts/play-people.mjs         again when a character looks different
//
// Makes public/media/play-people.webp, in the order of WHO in shared/look.js.
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild' // comes with vite
import { chromium } from 'playwright'

const SIZE = 96, ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const draw = `
  import { ACESFilmicToneMapping, SRGBColorSpace, WebGLRenderer } from 'three'
  import makePortrait from './portrait'
  import { WHO } from '../shared/look.js'
  const paper = (width, height) => { const c = Object.assign(document.createElement('canvas'), { width, height }), pen = c.getContext('2d'); pen.imageSmoothingQuality = 'high'; return [c, pen] }
  window.faces = async (size) => {
    const r = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    r.outputColorSpace = SRGBColorSpace
    r.toneMapping = ACESFilmicToneMapping
    r.setSize(size * 4, size * 4, false)
    const [all, pen] = paper(size * WHO.length, size)
    for (const [i, who] of WHO.entries()) {
      const set = makePortrait({ who, bag: 'none' }, { crop: 'head', still: true, day: true, turn: -0.18 })
      await set.ready
      set.fit(1)
      set.camera.setViewOffset(100, 100, -5, -25, 110, 110) // from the chin up, with room for the widest hair and the highest hat
      r.render(set.scene, set.camera)
      const [half, fine] = paper(size * 2, size * 2) // in two steps, or the edges get rough
      fine.drawImage(r.domElement, 0, 0, size * 2, size * 2)
      pen.drawImage(half, i * size, 0, size, size)
    }
    return all.toDataURL('image/webp', 0.86)
  }`
const { outputFiles: [code] } = await build({
  stdin: { contents: draw, resolveDir: path.join(ROOT, 'src/components/play/characters'), loader: 'js' },
  bundle: true, write: false, format: 'iife', logLevel: 'error', define: { 'import.meta.url': '"http://localhost/"' }, // no worker there: the page sews by itself
})
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] }), page = await browser.newPage()
page.on('pageerror', (e) => console.error(e.message))
await page.addScriptTag({ content: code.text })
const picture = Buffer.from((await page.evaluate((size) => window.faces(size), SIZE)).split(',')[1], 'base64')
await browser.close()
writeFileSync(path.join(ROOT, 'public/media/play-people.webp'), picture)
console.log(`play-people.webp, ${Math.round(picture.length / 1024)} KB`)
