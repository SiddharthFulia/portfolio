// The wood at night, in three places: a clearing, a pond, an old castle. All of
// it stands still and is painted once per place and size of the stage. The moon
// lights everything from the upper left.
import { glow, seeded, stars } from '../../../components/arcade/canvasArt'
import { GROUND_Y, W } from './rules.js'

const TAU = Math.PI * 2
export const PLACES = [
  { name: 'The clearing', from: 0, hue: '#f2c14e', sky: ['#03131b', '#0a3039', '#2b6a68', '#a9c8a4'], ridges: ['#2c6764', '#1a4a4c', '#0f3438', '#082227'], mist: '#9fd0bd', moon: [0.3, 76, 46], grass: ['#2f6b4a', '#123527'], soil: ['#17271f', '#070e0c'] },
  { name: 'The pond', from: 4, hue: '#ee9a7a', sky: ['#120a24', '#2f1c47', '#7c4766', '#f0a987'], ridges: ['#6a4264', '#472c4f', '#2d1d3b', '#1a1228'], mist: '#f2b9a0', moon: [0.62, 122, 34], grass: ['#5a5a4c', '#26222e'], soil: ['#231c2a', '#0c0912'] },
  { name: 'The old castle', from: 7, hue: '#8fd0f0', sky: ['#040a1c', '#0b2145', '#23547d', '#8fc3cf'], ridges: ['#2d5f85', '#1c4166', '#112b49', '#0a1a30'], mist: '#a8dbe6', moon: [0.26, 88, 60], grass: ['#50747e', '#1b3040'], soil: ['#1a2532', '#070c14'] },
]
export const placeOf = (level) => (level >= 7 ? 2 : level >= 4 ? 1 : 0)

const fade = (g, y0, y1, stops) => { const s = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([at, c]) => s.addColorStop(at, c)); return s }
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU) }

// A line of hills: three waves over each other.
const ridge = (x, seed, high) => Math.sin(x / 190 + seed) * high + Math.sin(x / 83 + seed * 2.3) * high * 0.45 + Math.sin(x / 37 + seed * 4.1) * high * 0.16
function hills(g, v, y, seed, high, fill) {
  g.fillStyle = fill; g.beginPath(); g.moveTo(v.left, v.bottom)
  for (let x = v.left; x <= v.right + 6; x += 6) g.lineTo(x, y + ridge(x, seed, high))
  g.lineTo(v.right, v.bottom); g.fill()
}
function pine(g, x, y, h, colour, next) {
  const w = h * (0.2 + next() * 0.07)
  g.fillStyle = colour
  g.fillRect(x - h * 0.012, y - h * 0.12, h * 0.024, h * 0.14)
  g.beginPath(); g.moveTo(x, y - h)
  const tiers = 7
  for (const side of [1, -1]) {
    if (side < 0) g.moveTo(x, y - h)
    for (let i = 1; i <= tiers; i++) {
      const at = y - h + (h * 0.94 * i) / tiers, out = (w * i) / tiers * (0.82 + next() * 0.36)
      g.quadraticCurveTo(x + side * out * 0.4, at - h * 0.05, x + side * out, at)
      g.lineTo(x + side * out * 0.42, at - h * 0.018)
    }
    g.lineTo(x, y - h * 0.06)
  }
  g.fill()
}
const wood = (g, v, y, seed, high, tall, gap, colour) => {
  const next = seeded(seed * 77 + 5)
  for (let x = v.left - 20; x < v.right + 20; x += gap * (0.55 + next() * 0.9)) pine(g, x, y + ridge(x, seed, high) + 6, tall * (0.62 + next() * 0.6), colour, next)
}
const mist = (g, v, y, high, colour, strength) => { g.globalAlpha = strength; g.fillStyle = fade(g, y - high, y + high * 0.6, [[0, `${colour}00`], [0.6, colour], [1, `${colour}00`]]); g.fillRect(v.left, y - high, v.w, high * 1.6); g.globalAlpha = 1 }

function moonUp(g, x, y, r, tint) {
  glow(g, x, y, r * 6.4, tint, 0.34); glow(g, x, y, r * 2.4, '#fdf6d8', 0.5)
  const s = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r); s.addColorStop(0, '#fffdf0'); s.addColorStop(0.75, '#f3ecc9'); s.addColorStop(1, '#d6cfa6')
  g.fillStyle = s; disc(g, x, y, r); g.fill()
  g.save(); disc(g, x, y, r); g.clip()
  for (const [a, b, c, d] of [[-0.34, -0.2, 0.26, 0.2], [0.24, 0.16, 0.2, 0.17], [-0.1, 0.44, 0.17, 0.16], [0.4, -0.34, 0.12, 0.13], [-0.56, 0.24, 0.1, 0.14], [0.06, -0.52, 0.09, 0.12]]) { g.fillStyle = `rgba(150,146,112,${d + 0.1})`; disc(g, x + a * r, y + b * r, c * r); g.fill(); g.fillStyle = 'rgba(255,255,240,0.35)'; disc(g, x + a * r + 1.4, y + b * r + 1.6, c * r * 0.82); g.fill() }
  g.restore()
}

/* ── What is different in each place ─────────────────────────── */
function hut(g, x, y) {
  g.fillStyle = '#0c2a2d'; g.fillRect(x - 23, y - 25, 46, 27)
  g.beginPath(); g.moveTo(x - 31, y - 22); g.lineTo(x - 2, y - 47); g.lineTo(x + 31, y - 22); g.fill(); g.fillRect(x + 11, y - 48, 7, 18)
  g.fillStyle = 'rgba(190,226,208,0.5)'; g.beginPath(); g.moveTo(x - 31, y - 22); g.lineTo(x - 2, y - 47); g.lineTo(x - 2, y - 44.6); g.lineTo(x - 28, y - 21.6); g.fill()
  glow(g, x - 6, y - 12, 34, '#ffb14a', 0.55)
  g.fillStyle = '#ffd98a'; g.fillRect(x - 12, y - 17, 11, 10); g.fillStyle = '#0c2a2d'; g.fillRect(x - 7, y - 17, 1.2, 10); g.fillRect(x - 12, y - 12.4, 11, 1.2)
  for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(196,222,208,${0.2 - i * 0.032})`; disc(g, x + 15 + i * 5 + Math.sin(i) * 3, y - 55 - i * 12, 4 + i * 2.6); g.fill() }
}
function lake(g, v, moonX, next) {
  const y = 372
  g.fillStyle = fade(g, y, GROUND_Y, [[0, '#e79c83'], [0.35, '#8d5270'], [1, '#2a1b38']]); g.fillRect(v.left, y, v.w, GROUND_Y - y)
  g.lineCap = 'round'
  for (let i = 0; i < 150; i++) { const at = next() ** 1.4, py = y + 3 + at * 84, l = 8 + at * 46; g.strokeStyle = next() > 0.5 ? 'rgba(255,214,190,0.24)' : 'rgba(52,28,66,0.3)'; g.lineWidth = 0.8 + at * 1.4; const x = v.left + next() * v.w; g.beginPath(); g.moveTo(x, py); g.lineTo(x + l, py); g.stroke() }
  for (let i = 0; i < 22; i++) { const py = y + 3 + i * 3.7, wide = 16 + i * 2.4 + next() * 16; g.fillStyle = `rgba(255,244,214,${0.6 - i * 0.02})`; g.beginPath(); g.ellipse(moonX + (next() - 0.5) * 12, py, wide / 2, 1.1, 0, 0, TAU); g.fill() }
}
function reeds(g, x0, x1, next, colour, lit) {
  for (let x = x0; x < x1; x += 4 + next() * 7) {
    const h = 44 + next() * 74, lean = (next() - 0.4) * 24
    g.strokeStyle = next() > 0.3 ? colour : lit; g.lineWidth = 1.4 + next(); g.lineCap = 'round'
    g.beginPath(); g.moveTo(x, GROUND_Y + 6); g.quadraticCurveTo(x + lean * 0.2, GROUND_Y - h * 0.6, x + lean, GROUND_Y - h); g.stroke()
    if (next() > 0.5) { g.save(); g.translate(x + lean * 0.86, GROUND_Y - h * 0.94); g.rotate(lean / h); g.fillStyle = '#3a2330'; g.beginPath(); g.roundRect(-2.6, -10, 5.2, 19, 2.6); g.fill(); g.fillStyle = 'rgba(255,196,160,0.5)'; g.fillRect(-2, -8, 1.1, 15); g.restore() }
  }
}
function castle(g, x, y, k) {
  g.save(); g.translate(x, y); g.scale(k, k)
  const body = '#12304f', rim = 'rgba(176,222,238,0.6)'
  const tower = (a, w, h, top) => {
    g.fillStyle = body; g.beginPath(); g.moveTo(a, 20); g.lineTo(a, -h)
    top.forEach(([dx, dy]) => g.lineTo(a + dx * w, -h - dy)); g.lineTo(a + w, 20); g.fill()
    g.fillStyle = rim; g.fillRect(a, -h, 1.3, h + 14)
    for (let i = 0; i < h / 9; i++) { g.fillStyle = `rgba(150,200,224,${0.08 + ((i * 7) % 5) * 0.02})`; g.fillRect(a + 3 + ((i * 13) % 7) * w * 0.1, -h + 6 + i * 9, w * 0.24, 2.2) }
  }
  tower(-92, 42, 96, [[0, 9], [0.2, 9], [0.2, 0], [0.4, 0], [0.4, 9], [0.62, 9], [0.62, 0], [0.8, -14], [1, -34]])
  tower(40, 34, 146, [[0, 8], [0.24, 8], [0.24, 0], [0.5, 0], [0.5, 8], [0.76, 8], [0.76, 0], [1, 0], [1, 8]])
  tower(-54, 98, 44, [[0.1, 6], [0.3, -4], [0.55, 7], [0.8, 1], [1, 4]])
  // the light of the sky in what is left of the windows
  g.fillStyle = '#5f9cb8'
  for (const [wx, wy, w, h] of [[-79, -66, 12, 24], [-34, -30, 15, 32], [-8, -30, 15, 32], [18, -30, 15, 32], [52, -112, 9, 20], [52, -72, 9, 20]]) { g.beginPath(); g.moveTo(wx, wy + h); g.lineTo(wx, wy + w / 2); g.arc(wx + w / 2, wy + w / 2, w / 2, Math.PI, 0); g.lineTo(wx + w, wy + h); g.fill() }
  g.restore()
}
function lights(g, v, next) { // northern lights
  g.globalCompositeOperation = 'lighter'
  for (let b = 0; b < 3; b++) {
    const y = v.top + v.h * 0.12 + b * 44, seed = next() * 9
    for (let x = v.left; x < v.right; x += 5) {
      const at = y + Math.sin(x / 130 + seed) * 34 + Math.sin(x / 47 + seed * 3) * 9, long = 96 + Math.sin(x / 61 + seed) * 46, a = 0.09 + 0.05 * Math.sin(x / 23 + b)
      g.fillStyle = fade(g, at - long, at + 16, [[0, 'rgba(70,120,210,0)'], [0.7, `rgba(70,214,176,${a})`], [1, 'rgba(120,255,200,0)']]); g.fillRect(x, at - long, 5.4, long + 16)
    }
  }
  g.globalCompositeOperation = 'source-over'
}

// The big tree at the edge of the picture: trunk, a branch, leaves in the sky.
function oldTree(g, v, side, colours, next) {
  const edge = side < 0 ? v.left : v.right, out = -side, tall = v.top - 20
  const x = (d) => edge + out * d
  g.fillStyle = colours[0]
  g.beginPath(); g.moveTo(x(-30), GROUND_Y + 8)
  g.bezierCurveTo(x(58), GROUND_Y + 2, x(26), GROUND_Y - 70, x(20), GROUND_Y - 190); g.bezierCurveTo(x(18), GROUND_Y - 300, x(28), tall + 90, x(24), tall); g.lineTo(x(-30), tall); g.fill()
  const lit = side < 0 ? 'rgba(170,214,196,0.13)' : 'rgba(190,228,210,0.34)'
  for (let i = 0; i < 34; i++) { const d = next() * 22 - 4, y = GROUND_Y - next() * (GROUND_Y - tall), l = 22 + next() * 58; g.strokeStyle = next() > 0.45 ? 'rgba(0,0,0,0.4)' : lit; g.lineWidth = 0.8 + next() * 1.2; g.beginPath(); g.moveTo(x(d), y); g.quadraticCurveTo(x(d + 2.5), y - l / 2, x(d), y - l); g.stroke() }
  const by = v.top + Math.max(46, v.h * 0.1)
  g.strokeStyle = colours[0]; g.lineCap = 'round'; g.lineWidth = 11
  g.beginPath(); g.moveTo(x(12), by + 66); g.quadraticCurveTo(x(70), by + 16, x(150), by - 4); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(x(86), by + 14); g.quadraticCurveTo(x(130), by + 26, x(182), by + 14); g.stroke()
  for (let i = 0; i < 190; i++) {
    const d = next() * 214 - 20, spread = 26 + (1 - d / 240) * 44, y = by - 16 + (next() - 0.62) * spread * 1.7 - (d < 40 ? 20 : 0), r = 4 + next() * 7
    g.fillStyle = i < 130 ? colours[0] : i < 172 ? colours[1] : colours[2]
    g.save(); g.translate(x(d) - (i >= 130 ? 2 : 0), y - (i >= 130 ? 3 : 0)); g.rotate(next() * TAU); g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(0, -r * 0.66, r, 0); g.quadraticCurveTo(0, r * 0.66, -r, 0); g.fill(); g.restore()
  }
}

function floor(g, v, place, next) {
  const [light, dark] = place.grass, [soil, deep] = place.soil
  g.fillStyle = fade(g, GROUND_Y, GROUND_Y + 190, [[0, soil], [1, deep]]); g.fillRect(v.left, GROUND_Y, v.w, v.bottom - GROUND_Y)
  // stones and roots under the grass
  for (let i = 0; i < (v.w * (v.bottom - GROUND_Y)) / 1500; i++) {
    const x = v.left + next() * v.w, y = GROUND_Y + 20 + next() * (v.bottom - GROUND_Y - 14), r = 2.4 + next() * 7
    g.fillStyle = 'rgba(0,0,0,0.42)'; g.beginPath(); g.ellipse(x + 1.4, y + 1.8, r, r * 0.68, 0, 0, TAU); g.fill()
    g.fillStyle = `${light}66`; g.beginPath(); g.ellipse(x, y, r, r * 0.66, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(220,240,226,0.16)'; g.beginPath(); g.ellipse(x - r * 0.24, y - r * 0.22, r * 0.55, r * 0.26, 0, 0, TAU); g.fill()
  }
  g.lineCap = 'round'
  for (let i = 0; i < v.w / 60; i++) { let x = v.left + next() * v.w, y = GROUND_Y + 6; const way = next() > 0.5 ? 1 : -1; g.strokeStyle = 'rgba(0,0,0,0.36)'; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += way * (5 + next() * 9); y += 6 + next() * 10; g.lineTo(x, y) } g.lineWidth = 1 + next() * 1.6; g.stroke() }
  g.fillStyle = fade(g, GROUND_Y - 1, GROUND_Y + 15, [[0, light], [0.35, dark], [1, `${dark}00`]]); g.fillRect(v.left, GROUND_Y - 1, v.w, 16)
  for (let x = v.left; x < v.right; x += 2.2 + next() * 2.4) { // blades hang over the edge and stand up a little
    const h = next() > 0.9 ? 9 + next() * 7 : 2.5 + next() * 3.6, lean = (next() - 0.4) * 5
    g.strokeStyle = next() > 0.62 ? light : dark; g.lineWidth = 0.9 + next() * 0.7
    g.beginPath(); g.moveTo(x, GROUND_Y + 2); g.quadraticCurveTo(x + lean * 0.2, GROUND_Y - h * 0.6, x + lean, GROUND_Y - h); g.stroke()
    if (next() > 0.55) { g.strokeStyle = dark; g.beginPath(); g.moveTo(x, GROUND_Y + 4); g.lineTo(x + lean * 0.4, GROUND_Y + 9 + next() * 8); g.stroke() }
  }
  g.fillStyle = 'rgba(226,246,226,0.22)'; g.fillRect(v.left, GROUND_Y - 0.9, v.w, 1)
}
function mushrooms(g, x, tint, next) {
  for (let i = 0; i < 3; i++) {
    const at = x + i * 9 - 8 + next() * 3, h = 6 + next() * 7, r = 4 + next() * 2.6
    glow(g, at, GROUND_Y - h, 24, tint, 0.35)
    g.fillStyle = '#cfd8c2'; g.beginPath(); g.roundRect(at - 1.2, GROUND_Y - h, 2.4, h + 2, 1); g.fill()
    g.fillStyle = tint; g.beginPath(); g.ellipse(at, GROUND_Y - h, r, r * 0.86, 0, Math.PI, 0); g.fill(); g.fillStyle = 'rgba(255,255,255,0.7)'; disc(g, at - r * 0.35, GROUND_Y - h - r * 0.36, 0.9); g.fill()
  }
}

export function paintPlace(g, v, i) {
  const p = PLACES[i], next = seeded(i * 71 + 13), [mx, my, mr] = p.moon, moon = [v.left + v.w * mx, Math.max(v.top + mr + 26, v.top + (my / 568) * v.h)]
  g.fillStyle = fade(g, v.top, 400, p.sky.map((c, k) => [[0, 0.42, 0.8, 1][k], c])); g.fillRect(v.left, v.top, v.w, v.h)
  g.save(); g.translate(v.left, v.top); stars(g, v.w, (400 - v.top) * 0.72, Math.round(v.w * (400 - v.top) / 2600), 5 + i); g.restore()
  if (i === 2) lights(g, v, next)
  moonUp(g, ...moon, mr, p.mist)
  for (let k = 0; k < 5; k++) { // thin clouds, lit from the moon
    const x = v.left + next() * v.w, y = moon[1] + (next() - 0.3) * 130, w = 130 + next() * 210
    for (let c = 0; c < 9; c++) glow(g, x + (c / 9 - 0.5) * w, y + Math.sin(c * 1.7) * 5, 24 + Math.sin((c / 8) * Math.PI) * 26, p.sky[3], 0.1)
  }
  hills(g, v, 306, 1.2 + i, 40, fade(g, 250, 400, [[0, p.ridges[0]], [1, p.mist]])); mist(g, v, 372, 70, p.mist, 0.4)
  if (i === 2) castle(g, v.left + v.w * 0.4, 344, 1.5)
  wood(g, v, 350, 2.4 + i, 17, 74, 21, p.ridges[1]); hills(g, v, 354, 2.4 + i, 17, p.ridges[1]); mist(g, v, 394, 58, p.mist, 0.3)
  if (i === 1) lake(g, v, moon[0], next)
  else {
    wood(g, v, 396, 4.4 + i, 9, 108, 40, p.ridges[2]); hills(g, v, 402, 4.4 + i, 9, fade(g, 392, GROUND_Y, [[0, p.ridges[2]], [1, p.ridges[3]]]))
    if (i === 0) { const x = v.left + v.w * 0.4; hut(g, x, 404 + ridge(x, 4.4, 9)) }
    mist(g, v, 436, 40, p.mist, 0.2)
  }
  floor(g, v, p, next)
  if (i === 1) { reeds(g, v.left, v.left + 34, next, '#1b1226', '#6d4a62'); reeds(g, Math.max(840, v.right - 60), v.right + 6, next, '#1b1226', '#6d4a62') }
  oldTree(g, v, -1, [p.ridges[3], p.ridges[2], p.ridges[1]], next)
  if (v.right > W - 20) oldTree(g, v, 1, [p.ridges[3], p.ridges[2], p.ridges[1]], next)
  mushrooms(g, v.left + 30, ['#ffcf6a', '#ff9f86', '#8fe3ff'][i], next); mushrooms(g, Math.min(v.right - 34, 850), ['#ffcf6a', '#ff9f86', '#8fe3ff'][i], next)
}
