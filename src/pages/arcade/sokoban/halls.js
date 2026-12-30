// The four halls of Sokoban, five levels each: a timber store, a tea store, a
// cold store and a quay at dusk. One tile is 100 units. A wall tile shows its top
// and, where the floor begins below it, its front, all inside its own tile: no
// wall ever hides a crate.
//
//   HALLS[i]                              { name, hue, mark, crate, … }
//   paintHall(g, view, level, hall)       everything that never moves
import { glow, seeded } from '../../../components/arcade/canvasArt.js'

export const HALLS = [
  { name: 'Timber store', hue: '#e0a45c', mark: '#ffe08a', edge: 'rgba(40,20,6,0.75)', crate: 'pine', dust: '#e9cfa0', night: '#160d06' },
  { name: 'Tea store', hue: '#5dbd92', mark: '#ffd98a', edge: 'rgba(4,24,18,0.75)', crate: 'tea', dust: '#d9cfae', night: '#07140f' },
  { name: 'Cold store', hue: '#7cc4ea', mark: '#c9202e', edge: 'rgba(255,255,255,0.9)', crate: 'fish', dust: '#ffffff', night: '#08131e' },
  { name: 'Quay at dusk', hue: '#e8896a', mark: '#ffe3ae', edge: 'rgba(24,12,26,0.8)', crate: 'ship', dust: '#cbb9c2', night: '#160a1a' },
]
export const T = 100
const slab = (g, x, y, w, h, r = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7) }
const pick = (any, list) => list[Math.floor(any() * list.length)]
const fade = (g, x0, y0, x1, y1, ...stops) => { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => l.addColorStop(i / (stops.length - 1), c)); return l }
const specks = (g, any, w, h, many, colors, size = 1.6) => { for (let i = 0; i < many; i++) { g.fillStyle = pick(any, colors); g.fillRect(any() * w, any() * h, 0.6 + any() * size, 0.6 + any() * size) } }

/* ── Timber store ──────────────────────────────────── */
// A log lying away from us, seen from above.
function logTop(g, any, x, y, w, h) {
  g.fillStyle = pick(any, ['#7a5434', '#6c4a2e', '#805a39']); g.fillRect(x, y, w, h)
  g.fillStyle = fade(g, x, 0, x + w, 0, 'rgba(20,8,2,0.55)', 'rgba(255,226,180,0.34)', 'rgba(255,226,180,0.05)', 'rgba(20,8,2,0.62)'); g.fillRect(x, y, w, h)
  for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(30,14,5,${0.2 + any() * 0.3})`; g.fillRect(x + 3 + any() * (w - 6), y + any() * h, 1.1, 8 + any() * 26) }
}
function logEnd(g, any, x, y, r) {
  g.fillStyle = '#3c2413'; disc(g, x, y, r); g.fill(); g.fillStyle = pick(any, ['#e8bd82', '#ddaf72', '#efc992']); disc(g, x, y, r * 0.86); g.fill()
  g.strokeStyle = 'rgba(142,86,36,0.7)'; g.lineWidth = 0.9; const ox = (any() - 0.5) * r * 0.25, oy = (any() - 0.5) * r * 0.25
  for (let k = 0.72; k > 0.1; k -= 0.17) { g.beginPath(); g.ellipse(x + ox * (1 - k), y + oy * (1 - k), r * k, r * k * (0.92 + any() * 0.08), any(), 0, 7); g.stroke() }
  g.lineWidth = 1.1; const a = any() * 6; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7); g.stroke()
  g.fillStyle = fade(g, x - r, y - r, x + r, y + r, 'rgba(255,244,214,0.34)', 'rgba(255,244,214,0)', 'rgba(40,16,2,0.4)'); disc(g, x, y, r * 0.88); g.fill()
}
const boards = (tones, line) => (g, any, x0, y0, w, h) => {
  for (let y = 0, i = 0; y < h; y += 50, i++) {
    let x = -any() * 200
    while (x < w) {
      const far = 170 + any() * 170, x1 = Math.max(0, x), far1 = Math.min(w, x + far) - x1
      if (far1 > 0) {
        g.fillStyle = pick(any, tones); g.fillRect(x0 + x1, y0 + y, far1, 50)
        for (let k = 0; k < 6; k++) { g.strokeStyle = `rgba(${line},${0.08 + any() * 0.14})`; g.lineWidth = 0.7 + any(); const ly = y0 + y + 4 + any() * 42, b = (any() - 0.5) * 7; g.beginPath(); g.moveTo(x0 + x1, ly); g.bezierCurveTo(x0 + x1 + far1 * 0.3, ly + b, x0 + x1 + far1 * 0.6, ly - b, x0 + x1 + far1, ly); g.stroke() }
        g.fillStyle = `rgba(${line},0.6)`; g.fillRect(x0 + x1 + far1 - 1.6, y0 + y, 1.6, 50)
        for (const [nx, ny] of [[6, 10], [6, 40], [far1 - 8, 10], [far1 - 8, 40]]) if (far1 > 30) { g.fillStyle = `rgba(${line},0.7)`; disc(g, x0 + x1 + nx, y0 + y + ny, 1.5); g.fill() }
      }
      x += far
    }
    g.fillStyle = `rgba(${line},0.62)`; g.fillRect(x0, y0 + y + 48.4, w, 1.6); g.fillStyle = 'rgba(255,244,222,0.1)'; g.fillRect(x0, y0 + y, w, 1.2)
  }
}
const timber = {
  floor: boards(['#85705c', '#7b6652', '#8d7863', '#806b57'], '34,20,10'),
  cap(g, any, h) { for (let i = 0; i < 3; i++) logTop(g, any, i * 33.4, 0, 33.6, h) },
  front(g, any, y, h) { g.fillStyle = '#24130a'; g.fillRect(0, y, T, h); for (const [x, dy, r] of [[17, h - 15, 16], [50, h - 15.5, 16.5], [83, h - 15, 16], [0.5, 11, 13], [33.5, 11.5, 14], [67, 11, 14], [99.5, 11, 13]]) logEnd(g, any, x, y + dy, r) },
  // Boards stacked crosswise, and logs with a chain.
  prop(g, any, w, h) {
    if (any() < 0.45) { for (let x = 8; x < w - 26; x += 27) { logTop(g, any, x, 6, 27.4, h - 46); logEnd(g, any, x + 13.7, h - 34, 13.6) } for (let x = 21; x < w - 40; x += 27) { logTop(g, any, x, 0, 27.4, h - 62); logEnd(g, any, x + 13.7, h - 56, 13.6) } return }
    for (let k = 4; k >= 0; k--) { const y = 14 + k * 9; g.fillStyle = '#4a321c'; g.fillRect(6, y + 2, w - 12, h - 62); g.fillStyle = pick(any, ['#c99a5e', '#d6a96d', '#bf8f55']); g.fillRect(6, y, w - 12, h - 62); g.fillStyle = 'rgba(60,32,10,0.5)'; g.fillRect(6, y + h - 63, w - 12, 1.6) }
    for (let y = 14; y < h - 50; y += 21) { g.fillStyle = pick(any, ['#dcb077', '#cf9f64', '#e4bb84']); g.fillRect(6, y, w - 12, 20); for (let k = 0; k < 3; k++) { g.fillStyle = 'rgba(120,72,28,0.28)'; g.fillRect(6 + any() * w * 0.5, y + 3 + any() * 14, w * 0.3 + any() * w * 0.2, 0.9) } g.fillStyle = 'rgba(60,32,10,0.55)'; g.fillRect(6, y + 19, w - 12, 1.2) }
  },
}

/* ── Tea store ─────────────────────────────────────── */
function tin(g, any, x, y, w, h) {
  const c = pick(any, ['#b8322c', '#d79a2e', '#2f7f86', '#7f2f55', '#3e8a4d', '#d8c9a2', '#3c4f8d'])
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x + 1.6, y + 1, w, h); g.fillStyle = c; slab(g, x, y, w, h, 2); g.fill()
  g.fillStyle = fade(g, x, 0, x + w, 0, 'rgba(0,0,0,0.42)', 'rgba(255,255,255,0.45)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.36)'); slab(g, x, y, w, h, 2); g.fill()
  g.fillStyle = '#e9d9a6'; g.fillRect(x + w * 0.2, y + h * 0.42, w * 0.6, h * 0.34); g.fillStyle = c; disc(g, x + w / 2, y + h * 0.59, h * 0.09); g.fill(); g.fillStyle = 'rgba(255,240,190,0.8)'; g.fillRect(x, y + h * 0.2, w, 1.2)
}
function shelf(g, any, x, y, w, h) {
  g.fillStyle = '#1c0d08'; g.fillRect(x, y, w, h)
  const rows = h > 60 ? 2 : 1, hh = h / rows
  for (let r = 0; r < rows; r++) { for (let k = x + 4; k < x + w - 12;) { const tw = 11 + any() * 8, th = hh * (0.52 + any() * 0.22); if (any() < 0.92 && k + tw < x + w - 3) tin(g, any, k, y + r * hh + hh - 6 - th, tw, th); k += tw + 2.4 } g.fillStyle = '#8a4a30'; g.fillRect(x, y + r * hh + hh - 6, w, 6); g.fillStyle = 'rgba(255,214,170,0.45)'; g.fillRect(x, y + r * hh + hh - 6, w, 1.4) }
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x, y, w, 5)
}
const tea = {
  floor(g, any, x0, y0, w, h) {
    for (let y = 0; y < h; y += 50) for (let x = 0; x < w; x += 50) {
      g.fillStyle = (x + y) % 100 ? pick(any, ['#3c6456', '#39604f', '#416b5c']) : pick(any, ['#527f6e', '#4d7968', '#578575']); g.fillRect(x0 + x, y0 + y, 50, 50)
      g.fillStyle = 'rgba(224,255,240,0.13)'; g.fillRect(x0 + x, y0 + y, 50, 1.3); g.fillRect(x0 + x, y0 + y, 1.3, 50); g.fillStyle = 'rgba(2,20,14,0.4)'; g.fillRect(x0 + x, y0 + y + 48.6, 50, 1.4); g.fillRect(x0 + x + 48.6, y0 + y, 1.4, 50)
      if (any() < 0.5) { g.strokeStyle = 'rgba(214,250,232,0.09)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0 + x + any() * 50, y0 + y + 2); g.quadraticCurveTo(x0 + x + any() * 50, y0 + y + 25, x0 + x + any() * 50, y0 + y + 48); g.stroke() }
    }
    for (let y = 0; y <= h; y += 100) for (let x = 0; x <= w; x += 100) { g.save(); g.translate(x0 + x, y0 + y); g.rotate(Math.PI / 4); g.fillStyle = '#d9c896'; g.fillRect(-6.5, -6.5, 13, 13); g.strokeStyle = 'rgba(2,20,14,0.6)'; g.lineWidth = 1.4; g.strokeRect(-6.5, -6.5, 13, 13); g.restore() }
  },
  cap(g, any, h) {
    g.fillStyle = '#6d3823'; g.fillRect(0, 0, T, h); for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(28,8,2,${0.12 + any() * 0.2})`; g.fillRect(0, any() * h, T, 0.8 + any() * 1.6) }
    g.fillStyle = 'rgba(255,206,160,0.13)'; g.fillRect(0, 0, T, h)
    if (any() < 0.3 && h > 80) { g.fillStyle = 'rgba(0,0,0,0.4)'; disc(g, 54, 57, 27); g.fill(); g.fillStyle = '#c89a55'; disc(g, 50, 50, 27); g.fill(); g.strokeStyle = 'rgba(92,54,18,0.75)'; g.lineWidth = 2; for (const r of [27, 22, 17]) { disc(g, 50, 50, r); g.stroke() } g.fillStyle = '#4a5a24'; disc(g, 50, 50, 17); g.fill(); specks(g, () => 0.32 + any() * 0.36, T, T, 60, ['#7a8a3c', '#2d3a12', '#93a04c'], 4) }
  },
  front(g, any, y, h) { shelf(g, any, 0, y, T, h) },
  prop(g, any, w, h) {
    if (any() < 0.6) { g.fillStyle = '#6d3823'; g.fillRect(4, 4, w - 8, h * 0.3); g.fillStyle = 'rgba(255,206,160,0.16)'; g.fillRect(4, 4, w - 8, 2); shelf(g, any, 4, h * 0.3, w - 8, h * 0.62); return }
    for (const [x, y, r] of [[w * 0.27, h * 0.36, 36], [w * 0.68, h * 0.42, 40]]) { g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(x + 6, y + r * 0.9, r, r * 0.6, 0, 0, 7); g.fill(); g.fillStyle = '#c9b48a'; g.beginPath(); g.moveTo(x - r, y); g.bezierCurveTo(x - r * 1.15, y + r * 1.3, x + r * 1.15, y + r * 1.3, x + r, y); g.fill(); g.fillStyle = fade(g, x - r, 0, x + r, 0, 'rgba(60,30,6,0.5)', 'rgba(255,246,220,0.25)', 'rgba(60,30,6,0.5)'); g.fill(); g.fillStyle = '#ddcaa2'; g.beginPath(); g.ellipse(x, y, r, r * 0.46, 0, 0, 7); g.fill(); g.fillStyle = '#3f4c1d'; g.beginPath(); g.ellipse(x, y, r * 0.82, r * 0.35, 0, 0, 7); g.fill(); g.save(); g.clip(); g.translate(x - r, y - r * 0.4); specks(g, any, r * 2, r * 0.8, 90, ['#8c9a4a', '#26310e', '#a7b161'], 4); g.restore() }
  },
}

/* ── Cold store ────────────────────────────────────── */
const cold = {
  floor(g, any, x0, y0, w, h) {
    for (let y = 0; y < h; y += 100) for (let x = 0; x < w; x += 100) {
      g.fillStyle = pick(any, ['#8fb0c1', '#94b5c6', '#8aabbd', '#99bacb']); g.fillRect(x0 + x, y0 + y, 100, 100)
      g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x0 + x, y0 + y, 100, 1.6); g.fillRect(x0 + x, y0 + y, 1.6, 100); g.fillStyle = 'rgba(16,48,72,0.42)'; g.fillRect(x0 + x, y0 + y + 98, 100, 2); g.fillRect(x0 + x + 98, y0 + y, 2, 100)
    }
    // Frost in feathers and a few smears of ice.
    for (let i = 0; i < (w * h) / 26000; i++) { const x = x0 + any() * w, y = y0 + any() * h, r = 26 + any() * 50; glow(g, x, y, r, '#ffffff', 0.3); g.strokeStyle = 'rgba(255,255,255,0.42)'; for (let k = 0; k < 7; k++) { const a = any() * 6.3, far = r * (0.3 + any() * 0.5); g.lineWidth = 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far); g.stroke(); for (let b = 0.35; b < 1; b += 0.2) for (const s of [-0.7, 0.7]) { g.beginPath(); g.moveTo(x + Math.cos(a) * far * b, y + Math.sin(a) * far * b); g.lineTo(x + Math.cos(a) * far * b + Math.cos(a + s) * far * 0.2, y + Math.sin(a) * far * b + Math.sin(a + s) * far * 0.2); g.stroke() } } }
  },
  cap(g, any, h) {
    g.fillStyle = '#e6f1f7'; g.fillRect(0, 0, T, h); g.fillStyle = 'rgba(116,164,192,0.35)'; g.fillRect(49, 0, 2, h)
    for (let i = 0; i < 5; i++) glow(g, any() * T, any() * h, 18 + any() * 24, any() < 0.5 ? '#ffffff' : '#a8cbe0', 0.5)
    specks(g, any, T, h, 26, ['#ffffff', 'rgba(130,176,204,0.6)'], 2.4)
  },
  front(g, any, y, h) {
    g.fillStyle = fade(g, 0, y, 0, y + h, '#a9c7d8', '#7da2b8'); g.fillRect(0, y, T, h); g.fillStyle = 'rgba(20,60,88,0.4)'; g.fillRect(49, y, 2, h); g.fillRect(99, y, 1, h); g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(51, y, 1.2, h)
    g.fillStyle = '#2b6f9e'; g.fillRect(0, y + h * 0.56, T, 6); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, y + h * 0.56, T, 1.4)
    g.fillStyle = 'rgba(12,40,62,0.45)'; g.fillRect(0, y + h - 5, T, 5)
    // Snow on the edge, icicles under it.
    g.fillStyle = '#f7fcff'; g.beginPath(); g.moveTo(0, y - 3); for (let x = 0; x <= T; x += 10) g.lineTo(x, y + 3 + any() * 4); g.lineTo(T, y - 3); g.fill()
    for (let x = 5 + any() * 8; x < T; x += 8 + any() * 13) { const far = 7 + any() * 17; g.fillStyle = fade(g, 0, y, 0, y + far + 5, '#ffffff', 'rgba(196,232,250,0.75)'); g.beginPath(); g.moveTo(x - 2.6, y + 3); g.lineTo(x + 2.6, y + 3); g.lineTo(x + 0.3, y + 4 + far); g.fill() }
  },
  prop(g, any, w, h) {
    if (any() < 0.6) {
      // Boxes under a sheet of frost on a pallet.
      g.fillStyle = '#6f5a45'; g.fillRect(6, h - 26, w - 12, 12); g.fillStyle = '#4b3a2b'; for (let x = 12; x < w - 20; x += 40) g.fillRect(x, h - 14, 18, 7)
      for (let r = 0; r < 2; r++) for (let x = 10; x < w - 40; x += 52) { const y = h - 60 - r * 36, c = pick(any, ['#4d8fbf', '#3f7fae', '#d7e4ec', '#5a9ccb']); g.fillStyle = c; slab(g, x, y, 49, 34, 3); g.fill(); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x, y, 49, 3); g.fillStyle = 'rgba(6,30,50,0.35)'; g.fillRect(x, y + 28, 49, 6); g.fillRect(x + 16, y + 12, 17, 4) }
      g.fillStyle = '#eef7fb'; slab(g, 8, h - 128, w - 18, 34, 8); g.fill(); g.fillStyle = 'rgba(120,170,200,0.4)'; g.fillRect(12, h - 98, w - 26, 4); return
    }
    // A cooler with two fans.
    g.fillStyle = '#c7dae5'; slab(g, 6, 14, w - 12, h - 30, 8); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(12, 17, w - 24, 3); g.fillStyle = '#7ea1b6'; slab(g, 14, 40, w - 28, h - 66, 6); g.fill()
    for (const k of [0.3, 0.7]) { const x = w * k, y = h * 0.54, r = Math.min(w * 0.17, h * 0.24); g.fillStyle = '#142c3e'; disc(g, x, y, r); g.fill(); g.fillStyle = '#5d8299'; for (let a = 0; a < 5; a++) { g.save(); g.translate(x, y); g.rotate(a * 1.257); g.beginPath(); g.ellipse(r * 0.5, 0, r * 0.42, r * 0.17, 0.5, 0, 7); g.fill(); g.restore() } g.strokeStyle = 'rgba(220,240,250,0.65)'; g.lineWidth = 1.3; for (const q of [1, 0.72, 0.44]) { disc(g, x, y, r * q); g.stroke() } }
  },
}

/* ── Quay at dusk ──────────────────────────────────── */
const quay = {
  floor(g, any, x0, y0, w, h) {
    g.fillStyle = '#3e3442'; g.fillRect(x0, y0, w, h)
    for (let y = 0, i = 0; y < h; y += 25, i++) for (let x = i % 2 ? -16 : 0; x < w; x += 33.33) {
      const a = Math.max(0, x), b = Math.min(w, x + 33.33) - a; if (b < 5) continue
      g.fillStyle = pick(any, ['#77697a', '#6e6072', '#817284', '#7a6a75', '#685b6d']); slab(g, x0 + a + 1.3, y0 + y + 1.3, b - 2.6, 22.4, 5); g.fill()
      g.fillStyle = 'rgba(255,206,170,0.2)'; slab(g, x0 + a + 2.6, y0 + y + 2.2, b - 6, 4, 2); g.fill(); g.fillStyle = 'rgba(22,10,28,0.24)'; slab(g, x0 + a + 2.6, y0 + y + 18, b - 5, 5, 2); g.fill()
    }
  },
  cap(g, any, h) {
    for (let y = 0, i = 0; y < h; y += 50, i++) for (const [x, w] of i % 2 ? [[0, 50], [50, 50]] : [[0, 100]]) { const hh = Math.min(50, h - y); g.fillStyle = pick(any, ['#a08c94', '#97838d', '#aa969b']); g.fillRect(x, y, w, hh); g.fillStyle = 'rgba(255,214,180,0.3)'; g.fillRect(x, y, w, 2); g.fillRect(x, y, 2, hh); g.fillStyle = 'rgba(34,16,40,0.5)'; g.fillRect(x, y + hh - 1.8, w, 1.8); g.fillRect(x + w - 1.8, y, 1.8, hh) }
    specks(g, any, T, h, 44, ['rgba(30,14,34,0.3)', 'rgba(255,232,214,0.3)'], 2)
    if (any() < 0.16 && h > 80) { g.fillStyle = 'rgba(20,8,24,0.5)'; g.beginPath(); g.ellipse(57, 62, 24, 17, 0, 0, 7); g.fill(); g.fillStyle = '#2b2430'; slab(g, 37, 30, 26, 34, 9); g.fill(); g.fillStyle = '#4a3f50'; g.beginPath(); g.ellipse(50, 32, 20, 12, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,190,140,0.5)'; g.beginPath(); g.ellipse(45, 29, 10, 4.6, -0.2, 0, 7); g.fill(); g.strokeStyle = '#d8b683'; g.lineWidth = 5; g.beginPath(); g.ellipse(50, 54, 17, 7, 0, 0.2, 3); g.stroke(); g.beginPath(); g.ellipse(50, 48, 17, 7, 0, 0.2, 3); g.stroke() }
  },
  front(g, any, y, h) {
    for (let r = 0; r < 2; r++) for (const [x, w] of r ? [[0, 34], [34, 66]] : [[0, 62], [62, 38]]) { g.fillStyle = pick(any, ['#5f4f60', '#584859', '#675667']); g.fillRect(x, y + (r * h) / 2, w, h / 2); g.fillStyle = 'rgba(255,190,150,0.2)'; g.fillRect(x, y + (r * h) / 2, w, 1.6); g.fillStyle = 'rgba(16,6,22,0.62)'; g.fillRect(x, y + ((r + 1) * h) / 2 - 1.8, w, 1.8); g.fillRect(x + w - 1.8, y + (r * h) / 2, 1.8, h / 2) }
    g.fillStyle = 'rgba(12,4,18,0.35)'; g.fillRect(0, y, T, 5)
    if (any() < 0.34) { g.strokeStyle = 'rgba(12,4,18,0.6)'; g.lineWidth = 5; disc(g, 51.5, y + h * 0.6, 9.5); g.stroke(); g.strokeStyle = '#a9808a'; g.lineWidth = 3.2; disc(g, 50, y + h * 0.56, 9.5); g.stroke(); g.fillStyle = '#c79a92'; disc(g, 50, y + h * 0.34, 3.6); g.fill() }
  },
}
// The harbour around the quay: water that takes the colours of the sky, boats, buoys.
function water(g, { left, top, right, bottom, w, h }, any) {
  g.fillStyle = fade(g, left, top, right, bottom, '#f0935f', '#b0566a', '#54386e', '#2a2450'); g.fillRect(left, top, w, h)
  for (let i = 0; i < (w * h) / 1500; i++) { const x = left + any() * w, y = top + any() * h, near = 1 - (x - left + y - top) / (w + h), far = 12 + any() * 44; g.strokeStyle = any() < 0.45 + near * 0.3 ? `rgba(255,${200 + Math.round(any() * 40)},160,${0.1 + near * 0.32})` : 'rgba(22,14,54,0.3)'; g.lineWidth = 1.2 + any() * 1.8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + far * 0.25, y - 3.4, x + far / 2, y); g.quadraticCurveTo(x + far * 0.75, y + 3.4, x + far, y); g.stroke() }
}
function boat(g, any, w, h) {
  // Seen from above, bow up.
  const x = w / 2, half = Math.min(w * 0.33, 52), c = pick(any, ['#c8453a', '#2c7f8d', '#e8dfcf', '#d99a35'])
  const hull = (k) => { g.beginPath(); g.moveTo(x, h * 0.04 + (1 - k) * 22); g.bezierCurveTo(x + half * 1.25 * k, h * 0.24, x + half * k, h * 0.7, x + half * 0.8 * k, h * 0.95 - (1 - k) * 14); g.lineTo(x - half * 0.8 * k, h * 0.95 - (1 - k) * 14); g.bezierCurveTo(x - half * k, h * 0.7, x - half * 1.25 * k, h * 0.24, x, h * 0.04 + (1 - k) * 22); g.closePath() }
  g.save(); g.translate(9, 12); g.fillStyle = 'rgba(18,8,38,0.45)'; hull(1); g.fill(); g.restore()
  g.fillStyle = c; hull(1); g.fill(); g.strokeStyle = 'rgba(255,226,196,0.65)'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#8a5c3a'; hull(0.8); g.fill()
  g.save(); g.clip(); for (let y = 0; y < h; y += 11) { g.fillStyle = 'rgba(40,16,8,0.4)'; g.fillRect(0, y, w, 1.6) } g.fillStyle = fade(g, x - half, 0, x + half, 0, 'rgba(20,6,10,0.05)', 'rgba(20,6,10,0.42)'); g.fillRect(0, 0, w, h); g.restore()
  g.fillStyle = 'rgba(18,8,30,0.4)'; slab(g, x - half * 0.44, h * 0.42 + 8, half, h * 0.24, 6); g.fill(); g.fillStyle = '#f2e6d4'; slab(g, x - half * 0.5, h * 0.4, half, h * 0.24, 6); g.fill(); g.fillStyle = '#33405f'; slab(g, x - half * 0.4, h * 0.41, half * 0.8, h * 0.05, 3); g.fill(); g.fillStyle = 'rgba(255,190,140,0.55)'; g.fillRect(x - half * 0.42, h * 0.48, 4, h * 0.13)
  for (const y of [0.75, 0.84]) { g.fillStyle = '#c99b66'; g.fillRect(x - half * 0.7, h * y, half * 1.4, 7) }
}
const buoy = (g, x, y, c) => { g.strokeStyle = 'rgba(255,214,176,0.35)'; g.lineWidth = 1.6; for (const r of [22, 32]) { g.beginPath(); g.ellipse(x, y + 4, r, r * 0.6, 0, 0, 7); g.stroke() } g.fillStyle = 'rgba(18,8,38,0.4)'; disc(g, x + 5, y + 7, 14); g.fill(); g.fillStyle = c; disc(g, x, y, 14); g.fill(); g.fillStyle = '#f6eee2'; g.fillRect(x - 14, y - 3, 28, 6); g.fillStyle = 'rgba(255,240,220,0.7)'; disc(g, x - 5, y - 6, 3.6); g.fill() }

const LOOK = [timber, tea, cold, quay]

/* ── The sign for a crate, the same in every hall ──── */
// Under a crate that stands right the corners turn green and look out around it.
export function paintPlace(g, x, y, hall, home = false) {
  const { mark, edge } = HALLS[hall], c = home ? '#3ee07f' : mark, near = home ? 2.5 : 8, far = 100 - near
  g.save(); g.translate(x, y); g.lineJoin = 'round'; g.lineCap = 'round'
  const lines = () => { for (const [a, b, sx, sy] of [[near, near, 1, 1], [far, near, -1, 1], [far, far, -1, -1], [near, far, 1, -1]]) { g.beginPath(); g.moveTo(a + sx * 25, b); g.lineTo(a, b); g.lineTo(a, b + sy * 25); g.stroke() } if (!home) { g.beginPath(); g.arc(50, 50, 17, 0, 7); g.stroke() } }
  g.strokeStyle = home ? 'rgba(2,40,18,0.85)' : edge; g.lineWidth = 10; lines()
  g.strokeStyle = c; g.lineWidth = 5.6; lines()
  if (!home) { g.fillStyle = c; disc(g, 50, 50, 5.6); g.fill() }
  g.restore()
}

/* ── The whole picture ─────────────────────────────── */
export function insideOf(level) {
  const seen = new Set(), todo = level.player ? [level.player] : []
  while (todo.length) { const [x, y] = todo.pop(), k = `${x},${y}`; if (seen.has(k) || (level.grid[y]?.[x] ?? '#') === '#') continue; seen.add(k); todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]) }
  return seen
}

export function paintHall(g, view, level, hall) {
  const { left, top, right, bottom, w, h } = view, { cols, rows, grid } = level, look = LOOK[hall], { night } = HALLS[hall], any = seeded(97 + hall * 31 + cols * 7 + rows), W = cols * T, H = rows * T
  const wall = (x, y) => grid[y]?.[x] === '#', inside = insideOf(level)

  // What lies around: more of the hall, or the harbour.
  if (hall === 3) {
    water(g, view, any)
    for (const [x0, x1] of [[left, -40], [W + 40, right]]) for (let y = top + 20; y < bottom - 150; y += 330) if (x1 - x0 > 150) { const bw = Math.min(170, x1 - x0 - 10); g.save(); g.translate(x0 + (x1 - x0 - bw) * (0.2 + any() * 0.6), y + any() * 90); boat(g, any, bw, 250); g.restore() }
    for (let i = 0; i < 5; i++) { const x = left + any() * w, y = top + any() * h; if (x < -46 || x > W + 46 || y < -46 || y > H + 60) buoy(g, x, y, pick(any, ['#d8433a', '#e8a13a'])) }
  } else {
    g.save(); look.floor(g, any, Math.floor(left / T) * T, Math.floor(top / T) * T, w + 2 * T, h + 2 * T); g.restore()
    g.fillStyle = night; g.globalAlpha = 0.5; g.fillRect(left, top, w, h); g.globalAlpha = 1
    // Goods in rows, with a gangway between them and the walls.
    const pw = 210, ph = 160
    for (const [x0, x1, y0, y1] of [[left - 20, -58, top - 30, bottom], [W + 58, right + 20, top - 30, bottom], [0, W, top - 30, -52], [0, W, H + 66, bottom + 10]]) {
      const n = Math.max(0, Math.round((x1 - x0) / (pw + 26))), m = Math.max(0, Math.round((y1 - y0) / (ph + 34)))
      if (x1 - x0 < 90 || y1 - y0 < 70) continue
      for (let i = 0; i < Math.max(1, n); i++) for (let k = 0; k < Math.max(1, m); k++) {
        const cw = (x1 - x0) / Math.max(1, n), ch = (y1 - y0) / Math.max(1, m), bw = Math.min(pw, cw - 16), bh = Math.min(ph, Math.max(118, ch - 24))
        if (any() < 0.14) continue
        g.save(); g.translate(x0 + i * cw + (cw - bw) / 2, y0 + k * ch + (ch - bh) / 2)
        for (const [d, a] of [[16, 0.14], [9, 0.2], [4, 0.26]]) { g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(d * 0.8, bh * 0.2 + d, bw, bh * 0.8 - 6) }
        look.prop(g, any, bw, bh); g.restore()
      }
    }
    g.fillStyle = night; g.globalAlpha = 0.4; g.fillRect(left, top, w, h); g.globalAlpha = 1
  }

  // The shade of the walls on what lies around.
  for (const [d, a] of [[30, 0.12], [19, 0.18], [9, 0.26]]) { g.fillStyle = hall === 3 ? `rgba(18,6,40,${a})` : `rgba(0,0,0,${a})`; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (wall(x, y)) g.fillRect(x * T + d * 0.7, y * T + d, T, T) }

  // The floor, only where the worker can come.
  g.save(); g.beginPath(); for (const k of inside) { const [x, y] = k.split(',').map(Number); g.rect(x * T, y * T, T, T) } g.clip()
  look.floor(g, any, 0, 0, W, H)
  for (let i = 0; i < (W * H) / 60000; i++) glow(g, any() * W, any() * H, 70 + any() * 120, any() < 0.5 ? night : '#ffffff', hall === 2 ? 0.1 : 0.13)
  light(g, hall, W, H, any)
  // Shade of the walls on it: from above and from the left.
  for (const k of inside) {
    const [x, y] = k.split(',').map(Number)
    if (wall(x, y - 1)) { g.fillStyle = fade(g, 0, y * T, 0, y * T + 46, `rgba(0,0,0,${hall === 2 ? 0.34 : 0.5})`, 'rgba(0,0,0,0)'); g.fillRect(x * T, y * T, T, 46) }
    if (wall(x - 1, y)) { g.fillStyle = fade(g, x * T, 0, x * T + 26, 0, `rgba(0,0,0,${hall === 2 ? 0.26 : 0.4})`, 'rgba(0,0,0,0)'); g.fillRect(x * T, y * T, 26, T) }
    if (wall(x + 1, y)) { g.fillStyle = fade(g, x * T + T, 0, x * T + T - 12, 0, 'rgba(0,0,0,0.24)', 'rgba(0,0,0,0)'); g.fillRect(x * T + T - 12, y * T, 12, T) }
  }
  g.restore()
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (grid[y][x] === '.') paintPlace(g, x * T, y * T, hall)

  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (!wall(x, y)) continue
    const front = !wall(x, y + 1), up = front ? 54 : T
    g.save(); g.translate(x * T, y * T); g.beginPath(); g.rect(-0.4, -0.4, T + 0.8, T + 0.8); g.clip()
    look.cap(g, any, up)
    if (front) { look.front(g, any, 54, 46); g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(0, 54, T, 2.4) }
    const lit = 'rgba(255,246,226,0.55)', dark = 'rgba(0,0,0,0.42)'
    if (!wall(x, y - 1)) { g.fillStyle = lit; g.fillRect(0, 0, T, 2.6) }
    if (!wall(x - 1, y)) { g.fillStyle = lit; g.fillRect(0, 0, 2.6, up) }
    if (!wall(x + 1, y)) { g.fillStyle = dark; g.fillRect(T - 3, 0, 3, T) }
    if (front) { g.fillStyle = lit; g.fillRect(0, up - 1.6, T, 1.6) }
    g.restore()
  }
  shafts(g, hall, W, H)

  const dusk = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.hypot(w, h) * 0.56)
  dusk.addColorStop(0, 'rgba(0,0,0,0)'); dusk.addColorStop(1, hall === 3 ? 'rgba(24,8,44,0.5)' : 'rgba(0,0,0,0.62)'); g.fillStyle = dusk; g.fillRect(left, top, w, h)
}

// High windows: rows of panes that fall slanting on the floor.
function light(g, hall, W, H) {
  g.save(); g.globalCompositeOperation = hall === 2 ? 'soft-light' : 'lighter'
  const tint = ['255,206,128', '255,214,140', '255,255,255', '255,150,86'][hall], much = [0.1, 0.075, 0.34, 0.12][hall]
  if (hall === 3) for (let i = 0; i < 4; i++) { const y = H * (0.1 + i * 0.24); for (const e of [0, 5, 10, 15]) { g.fillStyle = `rgba(${tint},${much / 3})`; g.beginPath(); g.moveTo(0, y + e); g.lineTo(W, y + H * 0.2 + e); g.lineTo(W, y + H * 0.3 - e); g.lineTo(0, y + 54 - e); g.fill() } }
  else for (let i = 0; i < Math.ceil(W / 330); i++) for (let p = 0; p < 2; p++) for (let q = 0; q < 3; q++) for (const e of [0, 2.4, 4.8]) {
    const x = 90 + i * 330 + p * 62 + q * 26, y = 70 + q * 78
    g.fillStyle = `rgba(${tint},${much})`; g.beginPath(); g.moveTo(x + e, y + e); g.lineTo(x + 54 - e, y + e); g.lineTo(x + 54 + 24 - e, y + 72 - e); g.lineTo(x + 24 + e, y + 72 - e); g.fill()
  }
  g.restore()
}
function shafts(g, hall, W, H) {
  if (hall > 1) return
  g.save(); g.globalCompositeOperation = 'lighter'
  for (let i = 0; i < Math.ceil(W / 330); i++) for (const e of [0, 14, 28]) { const x = 90 + i * 330; g.fillStyle = fade(g, 0, -40, 0, 330, 'rgba(255,220,150,0.045)', 'rgba(255,220,150,0)'); g.beginPath(); g.moveTo(x - 70 + e, -40); g.lineTo(x + 40 - e, -40); g.lineTo(x + 190 - e, Math.min(H, 330)); g.lineTo(x + e, Math.min(H, 330)); g.fill() }
  g.restore()
}
