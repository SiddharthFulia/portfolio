// What is printed, painted and drawn: cloth, paper kites, chalk on the floor, and the town
// in the distance. All with PLAIN, or a lost graphics process would empty them.
import { CanvasTexture, SRGBColorSpace } from 'three'
import { PLAIN } from '../../stage/studio.js'
import { dice } from './mason'

const TAU = Math.PI * 2
const drawn = (w, h, draw) => {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d', PLAIN), w, h)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}
/** Where print n lies in a picture of `across` by `down`: [u, v, width, height], a little inside its edges. */
export const cell = (n, across, down) => { const e = 0.012; return [(n % across + e) / across, 1 - (Math.floor(n / across) + 1 - e) / down, (1 - 2 * e) / across, (1 - 2 * e) / down] }

// ── cloth: 4 by 2 ──
export const clothPicture = () => drawn(1024, 512, (g) => {
  const S = 256, ground = ['#f2e4c8', '#24398f', '#c81e68', '#f39a1d', '#1f9c97', '#f6ead2', '#d8412f', '#6d2a86']
  const each = (n, draw) => { g.save(); g.translate((n % 4) * S, Math.floor(n / 4) * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); g.fillStyle = ground[n]; g.fillRect(0, 0, S, S); draw(); g.restore() }
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
  const hem = (c, w = 14) => { g.fillStyle = c; g.fillRect(0, S - 26 - w, S, w); g.fillRect(0, S - 8, S, 8) }
  each(0, () => { // small flowers printed with a block
    for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) { const X = x * 40 + (y % 2) * 20 + 4, Y = y * 36 + 14; for (let k = 0; k < 5; k++) dot(X + Math.cos(k * TAU / 5) * 7, Y + Math.sin(k * TAU / 5) * 7, 4.6, '#c33a3a'); dot(X, Y, 4, '#f0a93b'); g.fillStyle = '#3f7a4a'; g.fillRect(X - 1, Y + 11, 2.5, 9) }
    hem('#c33a3a')
  })
  each(1, () => { // tied and dyed
    for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) { const X = x * 21 + (y % 2) * 10, Y = y * 20 + 4; g.strokeStyle = '#f4ecd8'; g.lineWidth = 3; g.beginPath(); g.arc(X, Y, (x + y) % 3 ? 3.4 : 5.4, 0, TAU); g.stroke() }
    hem('#f0b43c', 18)
  })
  each(2, () => { // a gold edge
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { const X = x * 46 + (y % 2) * 23, Y = y * 34 + 16; g.fillStyle = '#ffcb5e'; g.beginPath(); g.moveTo(X, Y - 10); g.quadraticCurveTo(X + 11, Y, X, Y + 9); g.quadraticCurveTo(X - 11, Y, X, Y - 10); g.fill() }
    g.fillStyle = '#ffcb5e'; g.fillRect(0, S - 50, S, 42); g.fillStyle = '#8d1450'
    for (let x = 0; x < 9; x++) { g.beginPath(); g.moveTo(x * 30, S - 14); g.lineTo(x * 30 + 15, S - 44); g.lineTo(x * 30 + 30, S - 14); g.fill() }
  })
  each(3, () => { for (let y = 0; y < S; y += 7) { g.fillStyle = y % 2 ? '#ffffff14' : '#00000010'; g.fillRect(0, y, S, 3) } hem('#c02222', 22); g.fillStyle = '#ffe2a0'; g.fillRect(0, S - 58, S, 5) })
  each(4, () => { for (let k = 0; k < 9; k++) { g.fillStyle = '#f7efd8b0'; g.fillRect(k * 32, 0, 9, S); g.fillRect(0, k * 32, S, 9); g.fillStyle = '#0c5f68a0'; g.fillRect(k * 32 + 16, 0, 5, S); g.fillRect(0, k * 32 + 16, S, 5) } })
  each(5, () => { for (let k = 0; k < 4; k++) { g.fillStyle = '#d23a2c'; g.fillRect(k * 64, 0, 32, S); g.fillStyle = '#a3241c'; g.fillRect(k * 64 + 32, 0, 3, S) } })
  each(6, () => { for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { g.save(); g.translate(x * 56 + (y % 2) * 28, y * 48 + 18); for (let k = 0; k < 8; k++) { g.rotate(TAU / 8); g.fillStyle = k % 2 ? '#ffd98c' : '#fff3da'; g.beginPath(); g.ellipse(0, -11, 4, 9, 0, 0, TAU); g.fill() } g.restore() } hem('#ffd98c') })
  each(7, () => { for (let y = 0; y < S; y += 24) { g.strokeStyle = y % 48 ? '#f0b0d8' : '#f7c348'; g.lineWidth = 7; g.beginPath(); for (let x = -10; x <= S + 10; x += 16) g.lineTo(x, y + ((x / 16) & 1 ? 9 : 0)); g.stroke() } })
  // The weave, over all of it.
  for (let i = 0; i < 1024; i += 4) { g.fillStyle = i % 8 ? '#ffffff0c' : '#0000000e'; g.fillRect(i, 0, 1.5, 512); if (i < 512) g.fillRect(0, i, 1024, 1.5) }
})

// ── kites: 4 by 2, each a square that stands on its corner ──
export const kitePicture = () => drawn(1024, 512, (g) => {
  const S = 256, inks = [['#e5243f', '#ffd23f'], ['#1b6fd0', '#ffffff'], ['#f58a1f', '#6a1f7e'], ['#12a08c', '#ffe45c'], ['#ff4f9a', '#2c1f6e'], ['#8ccc3a', '#d4242f'], ['#ffd21f', '#1f56b8'], ['#ffffff', '#e5243f']]
  inks.forEach(([a, b], n) => {
    g.save(); g.translate((n % 4) * S, Math.floor(n / 4) * S); g.beginPath(); g.rect(0, 0, S, S); g.clip()
    g.fillStyle = a; g.fillRect(0, 0, S, S); g.fillStyle = b
    if (n % 4 === 0) { g.beginPath(); g.moveTo(0, S); g.lineTo(S, S); g.lineTo(S, 0); g.fill(); g.fillStyle = a; g.beginPath(); g.arc(S / 2, S / 2, 34, 0, TAU); g.fill() } else if (n % 4 === 1) { for (let k = 0; k < 4; k++) g.fillRect(k * 72 + 16, 0, 30, S) } else if (n % 4 === 2) { g.fillRect(0, 0, S / 2, S / 2); g.fillRect(S / 2, S / 2, S / 2, S / 2) } else { g.beginPath(); g.arc(S / 2, S / 2, 74, 0, TAU); g.fill(); g.fillStyle = a; g.beginPath(); g.arc(S / 2 + 26, S / 2 - 26, 62, 0, TAU); g.fill() }
    g.strokeStyle = '#7a5530'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, S); g.lineTo(S, 0); g.stroke(); g.beginPath(); g.moveTo(4, 4); g.quadraticCurveTo(S * 0.42, S * 0.58, S, S); g.stroke()
    g.strokeStyle = '#ffffff70'; g.lineWidth = 8; g.strokeRect(4, 4, S - 8, S - 8)
    g.restore()
  })
})

// ── chalk: 4 by 2 ──
export const CHALK = { start: 0, on: 2, hop: 3, end: 4, kite: 6, sun: 7 } // start and end are two wide
export const chalkPicture = () => drawn(1024, 512, (g) => {
  const S = 256, r = dice(41), ink = (c = '#f7f2e6') => { g.strokeStyle = g.fillStyle = c }
  const at = (n, draw) => { g.save(); g.translate((n % 4) * S, Math.floor(n / 4) * S); g.lineCap = g.lineJoin = 'round'; draw(); g.restore() }
  const word = (text) => { ink(); g.font = '900 150px "Trebuchet MS", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 11; g.strokeText(text, S, S / 2 + 8, S * 2 - 40) }
  at(CHALK.start, () => word('START'))
  at(CHALK.end, () => word('HOME'))
  at(CHALK.on, () => { ink('#ffe08a'); g.lineWidth = 24; for (const y of [84, 152, 220]) { g.beginPath(); g.moveTo(62, y); g.lineTo(128, y - 54); g.lineTo(194, y); g.stroke() } })
  at(CHALK.hop, () => { ink(); g.lineWidth = 7; const box = (x, y, n) => { g.strokeRect(x, y, 62, 56); g.font = '800 38px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x + 31, y + 30) }; box(97, 192, 1); box(66, 134, 2); box(130, 134, 3); box(97, 76, 4); box(66, 18, 5); box(130, 18, 6) })
  at(CHALK.kite, () => { g.lineWidth = 9; ink('#ff9db8'); g.beginPath(); g.moveTo(128, 22); g.lineTo(202, 96); g.lineTo(128, 176); g.lineTo(54, 96); g.closePath(); g.stroke(); ink(); g.beginPath(); g.moveTo(128, 22); g.lineTo(128, 176); g.moveTo(54, 96); g.quadraticCurveTo(128, 60, 202, 96); g.stroke(); ink('#9fdcf2'); g.beginPath(); g.moveTo(128, 178); g.bezierCurveTo(170, 206, 90, 216, 140, 246); g.stroke() })
  at(CHALK.sun, () => { ink('#ffd76a'); g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 46, 0, TAU); g.stroke(); for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; g.beginPath(); g.moveTo(128 + Math.cos(a) * 66, 128 + Math.sin(a) * 66); g.lineTo(128 + Math.cos(a) * 98, 128 + Math.sin(a) * 98); g.stroke() } })
  // Rubbed off in many small spots: chalk lies on the rough parts only.
  g.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.6})`; const d = 1 + r() * 3.4; g.fillRect(r() * 1024, r() * 512, d, d) }
})

// ── the town in the distance: a fort on its hill, domes, towers, roofs, in three depths of haze ──
export const skylinePicture = () => drawn(2048, 512, (g, W, H) => {
  const r = dice(7)
  const layer = (color, foot, draw) => { g.fillStyle = color; draw(); g.fillRect(0, H - foot, W, foot) }
  const dome = (x, y, w) => { g.beginPath(); g.moveTo(x - w / 2, y); g.bezierCurveTo(x - w * 0.72, y - w * 0.55, x - w * 0.18, y - w * 0.72, x, y - w * 1.02); g.bezierCurveTo(x + w * 0.18, y - w * 0.72, x + w * 0.72, y - w * 0.55, x + w / 2, y); g.fill(); g.fillRect(x - 1, y - w * 1.25, 2, w * 0.3) }
  const tower = (x, y, w, h) => { g.fillRect(x - w / 2, y - h, w, h); g.fillRect(x - w * 0.8, y - h * 0.62, w * 1.6, 4); g.fillRect(x - w * 0.8, y - h, w * 1.6, 4); dome(x, y - h, w * 1.25) }
  layer('#c9a7b4', 150, () => { // hills, and the fort on the highest
    g.beginPath(); g.moveTo(0, H)
    for (let x = 0; x <= W; x += 8) g.lineTo(x, H - 170 - 40 * Math.sin(x * 0.0042 + 1) - 22 * Math.sin(x * 0.011) - 120 * Math.exp(-(((x - 1050) / 260) ** 2)))
    g.lineTo(W, H); g.fill()
    const top = H - 318
    for (let i = 0; i < 9; i++) { const x = 868 + i * 46, y = top + Math.abs(i - 4) ** 2 * 3.4; g.fillRect(x, y, 48, 120); g.fillRect(x - 6, y - 14, 16, 130); for (let k = 0; k < 5; k++) g.fillRect(x + k * 10, y - 6, 6, 8); if (i % 2 === 0) dome(x + 2, y - 14, 18) }
    g.fillRect(1010, top - 34, 92, 60); for (const x of [1022, 1056, 1090]) dome(x, top - 34, 24)
  })
  layer('#b98a92', 118, () => {
    for (let x = -20; x < W; x += 26 + r() * 44) { const h = 20 + r() * 46, w = 34 + r() * 52, y = H - 118 - h; g.fillRect(x, y, w, h + 6); if (r() < 0.2) dome(x + w / 2, y, 16 + r() * 18); if (r() < 0.3) { g.fillRect(x + 8, y - 12, 14, 12); g.fillRect(x + 9, y - 16, 12, 3) } if (r() < 0.4) g.fillRect(x + w - 8, y - 16, 1.6, 16) }
    for (const x of [212, 640, 1420, 1846]) { dome(x, H - 176, 62); for (const o of [-52, 52]) tower(x + o, H - 150, 9, 92) }
    for (const x of [430, 1212, 1660]) { g.beginPath(); g.moveTo(x - 26, H - 140); g.bezierCurveTo(x - 24, H - 220, x - 8, H - 262, x, H - 280); g.bezierCurveTo(x + 8, H - 262, x + 24, H - 220, x + 26, H - 140); g.fill(); g.fillRect(x - 1, H - 306, 2, 30); g.fillRect(x, H - 306, 14, 8) }
  })
  layer('#a26f78', 62, () => {
    for (let x = -20; x < W; x += 34 + r() * 60) { const h = 14 + r() * 40, w = 44 + r() * 70, y = H - 62 - h; g.fillRect(x, y, w, h + 6); if (r() < 0.45) { g.fillRect(x + 8, y - 16, 18, 16); g.fillRect(x + 6, y - 19, 22, 4) } if (r() < 0.35) { g.fillRect(x + w - 14, y - 26, 1.8, 26); g.fillRect(x + w - 22, y - 24, 18, 1.6); g.fillRect(x + w - 19, y - 18, 12, 1.6) } }
    for (let i = 0; i < 15; i++) { const x = r() * W, y = H - 96 - r() * 40; g.fillRect(x - 1.6, y, 3.2, 90); for (let k = 0; k < 9; k++) { const a = Math.PI + (k / 8) * Math.PI; g.lineWidth = 3.4; g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 16, y + Math.sin(a) * 17 - 4, x + Math.cos(a) * 28, y + Math.sin(a) * 13 + 8); g.stroke() } }
  })
  // Haze comes up from below.
  g.globalCompositeOperation = 'source-atop'
  const f = g.createLinearGradient(0, H - 330, 0, H)
  f.addColorStop(0, '#f7c9a000'); f.addColorStop(0.55, '#f7c9a066'); f.addColorStop(1, '#f7c9a0ff')
  g.fillStyle = f; g.fillRect(0, 0, W, H)
})
