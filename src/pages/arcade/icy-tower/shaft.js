// The shaft: a tower of ice that grew over the vent of a volcano. Such towers
// are real. From the blue ice at its foot past crystals, frozen water and ice
// so old that it holds a mammoth, up to the rim, where the sun has a ring.
//
// Every wall is painted once per place and copied. The world of the rules is
// 400 wide; on a wide stage the shaft is drawn wider: X() says where a place is.
import { glow, seeded } from '../../../components/arcade/canvasArt'
import { wrap } from '../../../components/arcade/scenery'
import { EYE, FLOOR, GOAL, HALF, W, WALL } from './rules.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

// deep to bright: the ice of the back wall · face: the ice one kicks off ·
// ledge: what one stands on · beam: the light from above
export const PLACES = [
  { from: 0,   name: 'the blue ice',        deep: '#0a1a45', back: ['#11307a', '#2160b4', '#5aaee6'], side: ['#0d2560', '#1f5cae', '#69bdf0'], ledge: ['#a5dcfb', '#3f86d2'], beam: '#8fd4ff' },
  { from: 25,  name: 'the crystal hall',    deep: '#1a0f42', back: ['#341d78', '#6a3dbd', '#b98cf2'], side: ['#24125c', '#5a37ae', '#b48bf5'], ledge: ['#e2c9ff', '#8757d6'], beam: '#dcb8ff' },
  { from: 60,  name: 'the frozen waterfall', deep: '#042e38', back: ['#0a5560', '#1c918f', '#86e2cd'], side: ['#063f4c', '#148083', '#7fe3d2'], ledge: ['#c4fbe9', '#2f9c98'], beam: '#c5ffee' },
  { from: 110, name: 'the ice of old',      deep: '#2b1430', back: ['#5c2a4d', '#a9566a', '#f0aa91'], side: ['#42203f', '#93465f', '#eda493'], ledge: ['#ffdcc9', '#b5607a'], beam: '#ffd3ad' },
  { from: GOAL, name: 'the rim',             deep: '#3d8fcb', back: ['#4d9fd8', '#a4d6f0', '#fff4da'], side: ['#6d9fc9', '#b7d8ee', '#f6fcff'], ledge: ['#ffffff', '#8dbfe2'], beam: '#fff3cf' },
]
export const placeOf = (floor) => PLACES.findLastIndex((p) => Math.max(0, floor) >= p.from)

const sheet = (w, h, k, paint) => {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k))
  const g = c.getContext('2d')
  g.setTransform(c.width / w, 0, 0, c.height / h, 0, 0)
  g.canvas.dataset.k = k
  paint(g)
  return { c, w, h: c.height / k }
}
const poly = (g, color, ...p) => { g.fillStyle = color; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill() }
const line = (g, color, wide, ...p) => { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke() }

/* ── What the old ice holds ────────────────────────── */
const FROZEN = {
  fern(g, s) {
    g.beginPath(); g.moveTo(0, s * 0.5); g.quadraticCurveTo(s * 0.12, 0, -s * 0.06, -s * 0.5); g.stroke()
    for (let i = 0; i < 9; i++) { const t = i / 9, y = s * (0.42 - t * 0.88), long = s * 0.3 * (1 - t * 0.8); for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * long * 0.55, y - long * 0.22, long * 0.55, s * 0.03, -d * 0.5, 0, 7); g.fill() } }
  },
  leaf(g, s) { g.beginPath(); g.moveTo(-s * 0.45, s * 0.1); g.quadraticCurveTo(-s * 0.1, -s * 0.42, s * 0.45, -s * 0.12); g.quadraticCurveTo(s * 0.1, s * 0.36, -s * 0.45, s * 0.1); g.fill(); g.beginPath(); g.moveTo(-s * 0.6, s * 0.18); g.lineTo(s * 0.3, -s * 0.06); g.stroke() },
  fish(g, s) {
    g.beginPath(); g.moveTo(-s * 0.5, 0); g.quadraticCurveTo(-s * 0.1, -s * 0.3, s * 0.26, 0); g.lineTo(s * 0.5, -s * 0.18); g.lineTo(s * 0.42, 0); g.lineTo(s * 0.5, s * 0.18); g.lineTo(s * 0.26, 0); g.quadraticCurveTo(-s * 0.1, s * 0.3, -s * 0.5, 0); g.fill()
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-s * 0.2 + i * s * 0.09, -s * 0.1 + i * s * 0.013); g.lineTo(-s * 0.24 + i * s * 0.09, s * 0.1 - i * s * 0.013); g.stroke() }
    g.beginPath(); g.arc(-s * 0.35, -s * 0.03, s * 0.03, 0, 7); g.stroke()
  },
  snail(g, s) {
    g.beginPath(); g.arc(0, 0, s * 0.42, 0, 7); g.fill()
    g.beginPath(); for (let a = 0; a < 17; a += 0.2) { const r = s * 0.42 * Math.exp(-a * 0.13); g.lineTo(Math.cos(a) * r, Math.sin(a) * r) } g.stroke()
    for (let a = 0; a < 6.2; a += 0.33) { g.beginPath(); g.moveTo(Math.cos(a) * s * 0.41, Math.sin(a) * s * 0.41); g.lineTo(Math.cos(a - 0.16) * s * 0.25, Math.sin(a - 0.16) * s * 0.25); g.stroke() }
  },
  mammoth(g, s) {
    g.beginPath(); g.moveTo(-s * 0.5, s * 0.36); g.lineTo(-s * 0.5, -s * 0.02); g.quadraticCurveTo(-s * 0.48, -s * 0.26, -s * 0.22, -s * 0.28); g.quadraticCurveTo(-s * 0.06, -s * 0.26, 0, -s * 0.34); g.quadraticCurveTo(s * 0.12, -s * 0.5, s * 0.26, -s * 0.36); g.quadraticCurveTo(s * 0.36, -s * 0.22, s * 0.36, s * 0.02)
    g.quadraticCurveTo(s * 0.37, s * 0.26, s * 0.46, s * 0.27); g.quadraticCurveTo(s * 0.35, s * 0.36, s * 0.28, s * 0.2); g.lineTo(s * 0.24, s * 0.02); g.lineTo(s * 0.17, s * 0.1); g.lineTo(s * 0.17, s * 0.36); g.lineTo(s * 0.03, s * 0.36); g.lineTo(s * 0.02, s * 0.16)
    for (let i = 0; i < 6; i++) g.lineTo(-s * (0.02 + i * 0.05), s * (i % 2 ? 0.13 : 0.2)); g.lineTo(-s * 0.35, s * 0.36); g.closePath(); g.fill()
    g.save(); g.lineWidth *= 2.4; g.beginPath(); g.moveTo(s * 0.27, s * 0.02); g.bezierCurveTo(s * 0.3, s * 0.3, s * 0.62, s * 0.24, s * 0.55, -s * 0.06); g.stroke(); g.restore()
    g.beginPath(); g.ellipse(s * 0.1, -s * 0.16, s * 0.07, s * 0.12, 0.3, 0, 7); g.stroke(); g.beginPath(); g.arc(s * 0.24, -s * 0.16, s * 0.018, 0, 7); g.stroke()
  },
}
function frozen(g, kind, x, y, s, turn, p) {
  g.save(); g.translate(x, y); g.rotate(turn)
  glow(g, 0, 0, s * 0.95, p.side[2], 0.5)
  g.fillStyle = p.deep; g.strokeStyle = p.side[2]; g.lineWidth = Math.max(0.9, s * 0.014); g.lineCap = g.lineJoin = 'round'
  g.globalAlpha = 0.62
  FROZEN[kind](g, s)
  g.restore()
}

/* ── The back wall ─────────────────────────────────── */
const BACK = 760, SLOW = 0.4
// A strip repeats: what reaches over one end is painted at the other too.
const copies = (y, r, span) => [-span, 0, span].filter((dy) => y + dy + r > 0 && y + dy - r < span)
const spike = (g, x, y, w, h, [dark, mid, light]) => { // an icicle, lit from the left
  poly(g, dark, [x - w, y], [x + w, y], [x + w * 0.1, y + h])
  poly(g, mid, [x - w, y], [x + w * 0.3, y], [x + w * 0.1, y + h])
  g.globalAlpha *= 0.55; poly(g, light, [x - w * 0.7, y], [x - w * 0.35, y], [x + w * 0.06, y + h * 0.9]); g.globalAlpha /= 0.55
}
const crystal = (g, x, y, w, h, a, [dark, mid, light]) => {
  g.save(); g.translate(x, y); g.rotate(a)
  poly(g, dark, [0, 0], [w, 0], [w, -h], [w * 0.45, -h - w * 1.1], [0, -h])
  poly(g, mid, [-w, 0], [0, 0], [0, -h], [w * 0.45, -h - w * 1.1], [-w, -h * 0.94])
  poly(g, light, [-w * 0.34, 0], [w * 0.3, 0], [w * 0.3, -h * 0.96], [w * 0.45, -h - w * 1.1], [-w * 0.34, -h * 0.95])
  g.restore()
}
const BACKS = [
  // Blue ice: shallow bowls, as moving air melts them.
  (g, w, p, next) => {
    for (let i = 0; i < w * BACK / 1300; i++) {
      const x = next() * w, y = next() * BACK, r = 24 + next() ** 2 * 58, turn = (next() - 0.5) * 0.6, strong = 0.4 + next() * 0.5
      for (const dy of copies(y, r, BACK)) {
        g.save(); g.translate(x, y + dy); g.rotate(turn); g.scale(1, 0.62)
        const c = g.createLinearGradient(0, -r, 0, r)
        c.addColorStop(0, `${p.deep}00`); c.addColorStop(0.25, p.deep); c.addColorStop(0.66, p.back[0]); c.addColorStop(1, p.back[1])
        g.globalAlpha = strong; g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill()
        g.strokeStyle = p.back[2]; g.lineCap = 'round' // the crest under it catches the light
        for (const [a, wide, part] of [[0.5, 1.2, 0.3], [0.34, 2.4, 0.5], [0.2, 3.8, 0.4]]) { g.globalAlpha = strong * part; g.lineWidth = wide; g.beginPath(); g.arc(0, 0, r - wide / 2, Math.PI * (0.5 - a * 0.8), Math.PI * (0.5 + a * 0.8)); g.stroke() }
        g.restore()
      }
    }
  },
  // Crystals grown out of both corners.
  (g, w, p, next) => {
    for (let i = 0; i < 26; i++) { const x = next() * w, y = next() * BACK, r = 40 + next() * 70, a = next() * 6; g.globalAlpha = 0.35; for (const dy of copies(y, r, BACK)) { poly(g, i % 2 ? p.back[0] : p.back[1], [x, y + dy], [x + Math.cos(a) * r, y + dy + Math.sin(a) * r], [x + Math.cos(a + 1) * r, y + dy + Math.sin(a + 1) * r]) } }
    for (let i = 0; i < 20; i++) {
      const left = i % 2, y = i * BACK / 20 + next() * 20, out = next(), a = (left ? 1 : -1) * (0.7 + next() * 0.7)
      for (const dy of copies(y, 200, BACK)) { g.globalAlpha = 0.6 + out * 0.4; crystal(g, left ? -6 : w + 6, y + dy, 10 + out * 13, 64 + out * 104, a, ['#4a2a9c', '#8a5bd8', '#dcbcff']) }
    }
  },
  // A waterfall that stopped: long strands, and basins with icicles.
  (g, w, p, next) => {
    for (let x = -8; x < w + 8; x += 13) { const wide = 9 + next() * 11, c = g.createLinearGradient(x - wide, 0, x + wide, 0); c.addColorStop(0, p.deep); c.addColorStop(0.5, p.back[2]); c.addColorStop(1, p.back[0]); g.globalAlpha = 0.34 + next() * 0.4; g.fillStyle = c; g.fillRect(x - wide, 0, wide * 2, BACK) }
    for (let i = 0; i < 8; i++) {
      const y = i * BACK / 8 + next() * 30, left = next() * 0.5 * w, wide = 90 + next() * w * 0.4
      for (const dy of copies(y, 110, BACK)) { const seed = seeded(i + 3); g.globalAlpha = 0.62; for (let x = left; x < left + wide; x += 11) spike(g, x, y + dy, 6 + seed() * 3, 26 + seed() * 74, p.back); for (const [color, up, thin] of [[p.back[1], 0, 10], ['#53bcae', 2, 7], [p.back[2], 4.4, 3.6]]) { g.fillStyle = color; g.beginPath(); g.ellipse(left + wide / 2, y + dy - up, wide / 2 + 2 + thin, thin, 0, 0, 7); g.fill() } }
    }
  },
  // Year upon year of snow, pressed into bands, with what fell into it.
  (g, w, p, next) => {
    const wave = (x, i) => Math.sin(x / 70 + i * 1.7) * 7 + Math.sin(x / 27 + i) * 2.4
    for (let i = -1; i < 25; i++) { const y = i * BACK / 24, high = 14 + next() * 18; g.globalAlpha = 0.45; g.fillStyle = [p.back[0], p.back[1], p.deep, p.back[1]][(i + 4) % 4]; g.beginPath(); g.moveTo(-2, y + wave(0, i)); for (let x = 0; x <= w + 8; x += 8) g.lineTo(x, y + wave(x, i)); for (let x = w + 8; x >= -2; x -= 8) g.lineTo(x, y + high + wave(x, i + 0.4)); g.fill(); g.globalAlpha = 0.4; g.strokeStyle = p.back[2]; g.lineWidth = 1.3; g.beginPath(); for (let x = -2; x <= w + 8; x += 8) g.lineTo(x, y + wave(x, i)); g.stroke() }
    g.globalAlpha = 1
    const q = { ...p, side: p.back }
    ;['snail', 'mammoth', 'fern', 'fish', 'snail', 'leaf'].forEach((kind, i) => frozen(g, kind, w * (i % 2 ? 0.7 : 0.28), 60 + i * BACK / 6.2, kind === 'mammoth' ? 170 : 74, (next() - 0.5) * 0.5, q))
  },
  null, // the rim: open sky, painted as it stands
]
function paintSky(g, view, p, x0, w) {
  const c = g.createLinearGradient(0, view.top, 0, view.bottom)
  c.addColorStop(0, '#2f7fc4'); c.addColorStop(0.45, '#8ecbee'); c.addColorStop(0.8, '#ffe9c4'); c.addColorStop(1, '#ffc79a')
  g.fillStyle = c; g.fillRect(x0, view.top, w, view.h)
  // The sun over ice dust: a ring, and a second sun on either side of it.
  const x = x0 + w * 0.52, y = view.top + 215, r = Math.min(150, w * 0.36)
  glow(g, x, y, 230, '#fff6d8', 0.9)
  g.lineWidth = 9; g.globalAlpha = 0.5
  for (const [color, dr] of [['#ffd0b0', -5], ['#ffffff', 2], ['#cfe8ff', 9]]) { g.strokeStyle = color; g.beginPath(); g.arc(x, y, r + dr, 0, 7); g.stroke() }
  g.globalAlpha = 1
  for (const d of [-1, 1]) { glow(g, x + d * r, y, 44, '#fff0c0', 0.95); glow(g, x + d * (r - 9), y, 20, '#ffb58a', 0.9) }
  g.save(); g.translate(x, y); g.scale(1, 0.05); glow(g, 0, 0, w * 0.75, '#ffffff', 0.9); g.restore()
  g.fillStyle = '#fffdf2'; g.beginPath(); g.arc(x, y, 25, 0, 7); g.fill()
  const next = seeded(9)
  for (let i = 0; i < 7; i++) { g.save(); g.translate(x0 + next() * w, view.top + 320 + i * 34); g.scale(5, 1); glow(g, 0, 0, 12 + next() * 12, '#ffffff', 0.55); g.restore() }
}

/* ── The walls left and right ──────────────────────── */
const SIDE = 900
const HELD = [['fern', 'fish', 'leaf'], ['leaf', 'snail'], ['fish', 'snail', 'fish'], ['mammoth', 'snail', 'fern'], []]
function paintSide(g, w, n, left) { // its face is on the right, at x = w
  const p = PLACES[n], next = seeded(31 + n * 7 + left), open = n === 4
  const c = g.createLinearGradient(w - 260, 0, w, 0)
  c.addColorStop(0, p.side[0]); c.addColorStop(0.55, p.side[1]); c.addColorStop(0.93, p.side[2]); c.addColorStop(1, p.side[1])
  g.fillStyle = c; g.fillRect(0, 0, w, SIDE)
  // Broad facets: ice breaks along planes.
  for (let i = 0; i < Math.ceil(w / 5) + 12; i++) {
    const x = next() * (w + 40) - 20, y = next() * SIDE, r = 26 + next() * 74, a = next() * 6.28, b = a + 0.7 + next() * 0.9
    g.globalAlpha = 0.07 + next() * 0.12
    for (const dy of copies(y, r, SIDE)) { poly(g, i % 3 ? p.side[2] : p.deep, [x, y + dy], [x + Math.cos(a) * r, y + dy + Math.sin(a) * r], [x + Math.cos(b) * r * 0.8, y + dy + Math.sin(b) * r * 0.8]); if (i % 3 === 1) line(g, '#ffffff', 1, [x, y + dy], [x + Math.cos(a) * r, y + dy + Math.sin(a) * r]) }
  }
  // Air in the ice, in strings.
  g.fillStyle = '#ffffff'
  for (let i = 0; i < w / 6 + 10; i++) { const x = next() * w, y = next() * SIDE; g.globalAlpha = 0.2 + next() * 0.3; for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(x + Math.sin(j) * 2, y - j * (5 + next() * 4), 0.7 + next() * 1.5, 0, 7); g.fill() } }
  g.globalAlpha = 1
  if (w > 96) HELD[n].forEach((kind, i) => { const s = kind === 'mammoth' ? Math.min(190, w * 0.92) : Math.min(96, w * 0.56); if (kind !== 'mammoth' || left) frozen(g, kind, w * 0.45 + (i % 2 ? 0.1 : -0.05) * w, SIDE * (0.16 + i * 0.33) + left * 120, s, kind === 'mammoth' ? 0 : (next() - 0.5) * 0.9, p) })
  if (open) for (let i = 0; i < 9; i++) { // snow that the wind pressed into the ice
    const y = i * SIDE / 9 + next() * 60, x = next() * (w - 40), wide = 40 + next() * 90
    for (const dy of copies(y, 30, SIDE)) for (let j = 0; j < 5; j++) { g.save(); g.translate(x + (j - 2) * wide * 0.2, y + dy + next() * 14); g.scale(3, 1); glow(g, 0, 0, 7 + next() * 10, '#ffffff', 0.8); g.restore() }
  }
  // The face itself: bright, chipped, with a dark line to the shaft.
  const chips = []
  for (let y = 0; y < SIDE; y += 15) chips.push([next() * 3.4, y])
  chips.push([chips[0][0], SIDE])
  g.fillStyle = p.side[2]; g.beginPath(); g.moveTo(w - 13, 0); for (const [d, y] of chips) g.lineTo(w - 11 - d * 1.6, y); g.lineTo(w, SIDE); g.lineTo(w, 0); g.fill()
  const lit = g.createLinearGradient(w - 13, 0, w, 0)
  lit.addColorStop(0, 'rgba(255,255,255,0)'); lit.addColorStop(0.62, 'rgba(255,255,255,0.92)'); lit.addColorStop(1, 'rgba(255,255,255,0.55)')
  g.fillStyle = lit; g.fillRect(w - 13, 0, 13, SIDE)
  for (let i = 0; i < 22; i++) { const y = next() * SIDE; line(g, `${p.side[0]}66`, 1.1, [w - 1, y], [w - 6 - next() * 8, y + 5 - next() * 14], [w - 12 - next() * 14, y - 6 - next() * 14]) }
  g.fillStyle = p.deep; g.globalAlpha = 0.5; g.fillRect(w - 1.4, 0, 1.4, SIDE); g.globalAlpha = 1
}

/* ── The lava ──────────────────────────────────────── */
const POOL = 420
function paintPool(g, w) {
  const c = g.createLinearGradient(0, 0, 0, POOL)
  c.addColorStop(0, '#ffcf52'); c.addColorStop(0.24, '#ff7a1c'); c.addColorStop(1, '#7a1020')
  g.fillStyle = c; g.fillRect(0, 0, w, POOL)
  const next = seeded(5)
  for (let i = 0; i < 46; i++) { // plates of crust, darker the deeper they are
    const y = 34 + (i / 46) ** 0.8 * POOL, x = ((i * 0.618 + next() * 0.12) % 1) * w, r = 12 + next() * 22, n = 7
    g.beginPath(); for (let j = 0; j <= n; j++) { const a = j / n * 6.283, q = r * (0.72 + 0.4 * Math.abs(Math.sin(j * 2.4 + i))); g.lineTo(x + Math.cos(a) * q * 1.6, y + Math.sin(a) * q * 0.62) } g.closePath()
    g.globalAlpha = 0.5 + 0.3 * y / POOL; g.fillStyle = y > 200 ? '#5a0f22' : '#8d1f1f'; g.fill(); g.strokeStyle = '#ffc04a'; g.globalAlpha = 0.5; g.lineWidth = 1.6; g.stroke()
  }
  g.globalAlpha = 1
}

export function makeShaft(view, canvas) {
  let parts = {}, scale = 0, stage = '', stretch = 1, faceL = WALL, faceR = W - WALL
  const X = (x) => W / 2 + (x - W / 2) * stretch
  const fit = () => {
    if (stage === (stage = `${canvas.width}x${canvas.height}`)) return
    scale = canvas.width / view.w; parts = {}
    stretch = Math.max(1, Math.min(1.5, (view.w - 130) / W))
    faceL = X(WALL + HALF) - HALF; faceR = X(W - WALL - HALF) + HALF
  }
  const inner = () => faceR - faceL + 8
  const MAKE = {
    back: (n) => sheet(inner(), BACK, scale, (g) => { const p = PLACES[n]; if (!BACKS[n]) return; g.fillStyle = p.back[0]; g.fillRect(0, 0, inner(), BACK); BACKS[n](g, inner(), p, seeded(11 + n)) }),
    left: (n) => sheet(faceL - view.left + 12, SIDE, scale, (g) => paintSide(g, faceL - view.left + 12, n, 1)),
    right: (n) => sheet(view.right - faceR + 12, SIDE, scale, (g) => { const w = view.right - faceR + 12; g.translate(w, 0); g.scale(-1, 1); paintSide(g, w, n, 0) }),
    // Light from above, shade below, painted over the back wall as it stands.
    light: (n) => sheet(inner(), view.h, scale, (g) => {
      const w = inner(), p = PLACES[n], next = seeded(3 + n)
      g.translate(0, -view.top)
      if (n === 4) return paintSky(g, view, p, 0, w)
      const top = g.createLinearGradient(0, view.top, 0, view.bottom)
      top.addColorStop(0, `${p.beam}80`); top.addColorStop(0.34, `${p.beam}10`); top.addColorStop(0.62, `${p.deep}66`); top.addColorStop(1, `${p.deep}d9`)
      g.fillStyle = top; g.fillRect(0, view.top, w, view.h)
      for (let i = 0; i < 5; i++) {
        const x = w * (0.08 + i * 0.2 + next() * 0.1), wide = 14 + next() * 40, c = g.createLinearGradient(0, view.top, 0, view.top + 470)
        c.addColorStop(0, `${p.beam}18`); c.addColorStop(1, `${p.beam}00`)
        for (let j = 0; j < 7; j++) { const d = j * wide * 0.07, e = d * 2.4; poly(g, c, [x + d, view.top], [x + wide - d, view.top], [x + wide * 2.2 + 70 - e, view.top + 470], [x + 40 + e, view.top + 470]) }
      }
      for (const [x, to] of [[0, 46], [w, w - 46]]) { const c = g.createLinearGradient(x, 0, to, 0); c.addColorStop(0, `${p.deep}cc`); c.addColorStop(1, `${p.deep}00`); g.fillStyle = c; g.fillRect(Math.min(x, to), view.top, 46, view.h) }
    }),
    pool: () => sheet(inner() + 60, POOL, scale, (g) => paintPool(g, inner() + 60)),
  }
  const part = (kind, n) => (parts[kind + n] ??= MAKE[kind](n))
  // A strip that repeats, only between y0 and y1 of the screen.
  const strip = (ctx, s, x, shift, y0, y1) => {
    const from = y0 - wrap(y0 - shift, s.h) // on whole pixels, or a line shows where two copies meet
    for (let y = view.top + Math.floor((from - view.top) * scale) / scale; y < y1; y += s.h) {
      const a = Math.max(y, y0), b = Math.min(y + s.h, y1)
      if (b - a > 0.01) ctx.drawImage(s.c, 0, (a - y) / s.h * s.c.height, s.c.width, (b - a) / s.h * s.c.height, x, a, s.w, b - a)
    }
  }
  const back = (ctx, n, up) => {
    if (BACKS[n]) strip(ctx, part('back', n), faceL - 4, up * SLOW, view.top, view.bottom)
    ctx.drawImage(part('light', n).c, faceL - 4, view.top, inner(), view.h)
  }
  return {
    X, fit,
    get faces() { return [faceL, faceR] },
    // One sheet of the next place at a time, so that no frame is late when it comes.
    // Drawn once, small and under what follows: a browser paints a canvas only when it is used.
    prepare(ctx, n) {
      const kind = ['back', 'light', 'left', 'right', 'pool'].find((k) => !parts[k + (k === 'pool' ? 0 : n)])
      if (kind) ctx.drawImage(part(kind, kind === 'pool' ? 0 : n).c, view.left, view.top, 4, 4)
    },
    // n: the place one is in · next, turn: the one that comes, and how far it has come
    behind(ctx, n, next, turn, up) {
      fit()
      back(ctx, n, up)
      if (turn > 0) { ctx.globalAlpha = turn; back(ctx, next, up); ctx.globalAlpha = 1 }
    },
    walls(ctx, up) {
      const edge = (n) => EYE + up - PLACES[n].from * FLOOR // where a place begins, on the screen
      for (let n = 0; n < PLACES.length; n++) {
        const low = Math.min(view.bottom, n ? edge(n) : 1e9), high = Math.max(view.top, n + 1 < PLACES.length ? edge(n + 1) : -1e9)
        if (low <= high) continue
        strip(ctx, part('left', n), view.left - 12, up, high, low)
        strip(ctx, part('right', n), faceR, up, high, low)
        if (n && low < view.bottom + 30) for (const [x, w, d] of [[view.left - 12, faceL - view.left + 12, 1], [faceR, view.right - faceR + 12, -1]]) seam(ctx, x, low, w, d, PLACES[n])
      }
    },
    glow(ctx, heat) {
      const y = Math.min(heat, view.bottom + 150), c = ctx.createLinearGradient(0, y - 230, 0, y + 330)
      c.addColorStop(0, 'rgba(255,96,24,0)'); c.addColorStop(0.24, 'rgba(255,96,24,0.16)'); c.addColorStop(0.41, 'rgba(255,140,40,0.62)'); c.addColorStop(1, 'rgba(190,40,30,0.5)')
      ctx.fillStyle = c; ctx.fillRect(view.left - 12, y - 230, view.w + 24, 560)
    },
    lava(ctx, heat, now) {
      if (heat - 40 > view.bottom) return
      const t = calm.matches ? 0 : now, x0 = faceL - 5, x1 = faceR + 5, wave = (x) => Math.sin(x / 34 + t / 21) * 2.6 + Math.sin(x / 15 - t / 14) * 1.3
      ctx.save()
      ctx.beginPath(); ctx.moveTo(x0, view.bottom + 400)
      for (let x = x0; x < x1 + 8; x += 8) ctx.lineTo(Math.min(x, x1), heat + wave(x))
      ctx.lineTo(x1, view.bottom + 400); ctx.closePath()
      ctx.save(); ctx.clip()
      ctx.drawImage(part('pool', 0).c, x0 - 25 + Math.sin(t / 90) * 22, heat - 4, inner() + 60, POOL)
      if (heat + POOL < view.bottom + 20) { ctx.fillStyle = '#7a1020'; ctx.fillRect(x0, heat + POOL - 6, x1 - x0, view.bottom - heat - POOL + 30) }
      for (let i = 0; i < 6; i++) { // bubbles come up and burst
        const life = ((t / 70 + i * 0.37) % 1), x = x0 + 24 + ((i * 0.371 + Math.floor(t / 70 + i * 0.37) * 0.233) % 1) * (x1 - x0 - 48), r = 5 + (i % 3) * 4
        ctx.globalAlpha = life < 0.8 ? 1 : (1 - life) * 5; ctx.fillStyle = '#ffd95e'; ctx.beginPath(); ctx.arc(x, heat + 13 - life * 9, r * Math.min(1, life * 1.6) * (life < 0.8 ? 1 : 1.35), 0, 7); ctx.fill()
        ctx.fillStyle = '#ff9a2a'; ctx.beginPath(); ctx.arc(x + 1, heat + 15 - life * 9, r * 0.78 * Math.min(1, life * 1.6) * (life < 0.8 ? 1 : 0), 0, 7); ctx.fill()
      }
      ctx.restore()
      ctx.globalAlpha = 1; ctx.strokeStyle = '#fff6c2'; ctx.lineWidth = 3.4; ctx.lineJoin = 'round'
      ctx.beginPath(); for (let x = x0 + 4; x < x1; x += 8) ctx.lineTo(x, heat + wave(x) + 1); ctx.stroke()
      ctx.restore()
      if (calm.matches) return
      ctx.fillStyle = '#ffc45a'
      for (let i = 0; i < 16; i++) { const life = (now / (90 + i * 7) + i * 0.618) % 1, x = x0 + ((i * 0.618 + 0.1) % 1) * (x1 - x0) + Math.sin(now / 30 + i) * 9; ctx.globalAlpha = (1 - life) * 0.9; ctx.beginPath(); ctx.arc(x, heat - life * 210, 2.4 * (1 - life * 0.6), 0, 7); ctx.fill() }
      ctx.globalAlpha = 1
    },
  }
}
// Where one place ends and the next begins: a cornice of snow with icicles.
function seam(g, x, y, w, dir, p) {
  const next = seeded(Math.round(w) + 7)
  for (let i = 6; i < w - 4; i += 12) spike(g, x + i, y + 6, 5, 12 + next() * 26, [p.side[0], p.side[1], '#ffffff'])
  g.fillStyle = p.side[1]; g.beginPath(); g.roundRect(x - (dir < 0 ? 5 : 0), y - 5, w + 5, 15, 6); g.fill()
  g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(x - (dir < 0 ? 6 : 0), y - 13, w + 6, 15, 7); g.fill()
  g.fillStyle = 'rgba(120,170,220,0.45)'; g.fillRect(x, y - 1.6, w, 3)
}

/* ── What one stands on ────────────────────────────── */
export function paintLedge(w, k, n, floor, seed) {
  const p = PLACES[n], deep = floor ? 40 : 34
  return sheet(w + 16, deep + 26, k, (g) => {
    const next = seeded(seed)
    g.translate(8, 12)
    for (let x = 7; x < w - 5; x += 9 + next() * 9) { const q = 1 - Math.abs(x / w - 0.5) * 1.3; spike(g, x, 9, 2.8 + next() * 2, (floor ? 8 : 6) + (6 + next() * 20) * q, [p.ledge[1], p.ledge[0], '#ffffff']) }
    // a slab that grows out of the back wall
    const c = g.createLinearGradient(0, 0, 0, 16)
    c.addColorStop(0, p.ledge[0]); c.addColorStop(1, p.ledge[1])
    g.fillStyle = c; g.beginPath(); g.moveTo(0, 2); g.lineTo(w, 2); g.lineTo(w - 3, 10); g.lineTo(w * 0.86, 14); g.lineTo(w * 0.6, 17); g.lineTo(w * 0.34, 15.4); g.lineTo(w * 0.12, 13); g.lineTo(3, 10); g.closePath(); g.fill()
    for (let i = 0; i < w / 16; i++) { const x = 4 + next() * (w - 12); g.globalAlpha = 0.5; poly(g, i % 2 ? '#ffffff' : p.ledge[1], [x, 4], [x + 7 + next() * 8, 4], [x + 3 + next() * 5, 13]) }
    g.globalAlpha = 1
    // snow on top: its upper edge is where the hooves stand
    g.fillStyle = 'rgba(70,110,175,0.55)'; g.beginPath(); g.roundRect(-3, 0, w + 6, 6.4, 3.2); g.fill()
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-3.4, 3); g.quadraticCurveTo(-4, -2, 2, -2.4)
    for (let x = 2; x < w - 6; x += 13) g.quadraticCurveTo(x + 6.5, -4.2 - next() * 1.6, Math.min(w - 2, x + 13), -2.2)
    g.quadraticCurveTo(w + 4, -2, w + 3.4, 3); for (let x = w; x > 6; x -= 11) g.quadraticCurveTo(x - 5, 6.4 + next() * 2.6, x - 11, 3.4); g.closePath(); g.fill()
  })
}
export const LEDGE_AT = [8, 12] // where the left end of its surface is in that picture
