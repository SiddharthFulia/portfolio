// Own drawings for cards whose module shows other people's artwork
// (Pokemon, Rick & Morty, Magic). Nothing here is traced from the originals.

import { CARD_ART } from '../src/components/explore/cardArt.js'

const page = (css, body, js = '') => `<!doctype html><style>*{box-sizing:border-box}body{margin:0;width:100vw;height:100vh;overflow:hidden;background:#0a0a0e}${css}</style>${body}<script>${js}</script>`

// A 16-pixel creature that stands in for the sprites in the Pokedex
const CREATURE = `
....oo....oo....
...obbo..obbo...
...obbbooobbbo..
..obbbbbbbbbbbo.
..obbwkbbbwkbbo.
..obbkkbbbkkbbo.
..obbbbbbbbbbbo.
..obppbbkbbppbo.
...obbbbbbbbbo..
.ooobbbbbbbbbooo
obbbbbbbbbbbbbbo
.oobbbyyyyybbbo.
...obbyyyyybbo..
...obbyyyyybbo..
...obbooooobbo..
....oo.....oo...`.trim().split('\n')
const INK = { o: '#17324a', b: '#38bdf8', w: '#ffffff', k: '#0b1b2b', p: '#fb7185', y: '#fde68a' }

export const creatureSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">${CREATURE.flatMap((row, y) => [...row].map((c, x) => (INK[c] ? `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${INK[c]}"/>` : ''))).join('')}</svg>`

// A green portal: a noisy spiral in an oval, with a glow and a few stars
export const portal = page('canvas{width:100vw;height:100vh;display:block}', '<canvas width="1600" height="900"></canvas>', `
  const c = document.querySelector('canvas'), x = c.getContext('2d'), W = 1600, H = 900
  const g = x.createRadialGradient(800, 450, 100, 800, 450, 900)
  g.addColorStop(0, '#14532d'); g.addColorStop(.55, '#0b1a2a'); g.addColorStop(1, '#070b14')
  x.fillStyle = g; x.fillRect(0, 0, W, H)
  let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < 160; i++) { x.fillStyle = 'rgba(210,255,225,' + (.2 + rnd() * .7) + ')'; x.beginPath(); x.arc(rnd() * W, rnd() * H, .8 + rnd() * 2, 0, 7); x.fill() }
  const img = x.getImageData(0, 0, W, H), d = img.data
  const stops = [[0, 240, 255, 190], [.3, 190, 242, 60], [.6, 60, 200, 70], [.85, 16, 130, 60], [1, 8, 80, 48]]
  const ramp = (t) => { let i = 1; while (i < stops.length - 1 && stops[i][0] < t) i++; const a = stops[i - 1], b = stops[i], k = (t - a[0]) / (b[0] - a[0]); return [1, 2, 3].map((n) => a[n] + (b[n] - a[n]) * k) }
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const dx = (px - 800) / 1.18, dy = py - 450, a = Math.atan2(dy, dx)
    const edge = 372 + 10 * Math.sin(a * 5 + 1) + 7 * Math.sin(a * 11) + 5 * Math.sin(a * 17 + 2)
    const r = Math.hypot(dx, dy) / edge, i = (py * W + px) * 4
    if (r > 1.32) continue
    if (r > 1) { const k = Math.pow(1 - (r - 1) / .32, 2.2) * .75; d[i] += (120 - d[i]) * k; d[i + 1] += (240 - d[i + 1]) * k; d[i + 2] += (90 - d[i + 2]) * k; continue }
    const tw = a * 2 - Math.log(r + .04) * 5.2
    const swirl = Math.sin(tw + Math.sin(a * 3 + r * 9) * .45) * .5 + Math.sin(tw * 2 + r * 14) * .22 + Math.sin(a * 7 - r * 26) * .1
    const t = Math.min(1, Math.max(0, r * .72 + .16 - swirl * .34 + (r > .965 ? -.5 : 0)))
    const [R, G, B] = ramp(t); d[i] = R; d[i + 1] = G; d[i + 2] = B
  }
  x.putImageData(img, 0, 0)`)

// A hand of five cards, one per colour
export const hand = page(`
  body{background:radial-gradient(70% 90% at 50% 70%,#33205c,#0d0a18 75%)}
  .c{position:absolute;left:50%;top:50%;width:25vw;height:35vw;margin:-15.5vw 0 0 -12.5vw;border-radius:1.2vw;background:#0c0a10;padding:.8vw;transform-origin:50% 190%;box-shadow:0 1.4vw 3vw #000a}
  .f{height:100%;border-radius:.7vw;padding:.8vw;display:flex;flex-direction:column;gap:.7vw}
  .t{display:flex;justify-content:space-between;align-items:center}.b{height:.95vw;border-radius:9vw}.o{width:2.2vw;height:2.2vw;border-radius:50%}
  svg{width:100%;border-radius:.35vw;display:block}.x{flex:1;border-radius:.35vw;background:#fff6;padding:.9vw;display:grid;gap:.6vw;align-content:start}`,
`<main>${Object.values(CARD_ART).map(({ bg, ink, art }, i) => `<div class="c" style="transform:translateX(${(i - 2) * 7.4}vw) rotate(${(i - 2) * 9}deg)"><div class="f" style="background:${bg}"><div class="t"><div class="b" style="width:58%;background:${ink}"></div><div class="o" style="background:${ink}"></div></div><svg viewBox="0 0 100 70">${art}</svg><div class="x">${[92, 78, 60].map((w) => `<div class="b" style="width:${w}%;height:.65vw;background:${ink};opacity:.55"></div>`).join('')}</div></div></div>`).join('')}</main>`)
