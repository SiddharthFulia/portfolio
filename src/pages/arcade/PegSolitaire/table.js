// The table of a pastry shop from above: mint terrazzo, a porcelain plate with a
// hollow for every sweet, and around it a box, raspberries and a napkin.
//
//   paintTable(g, { w, h, x, y, U, card })    in CSS pixels: the plate has its hole
//                                             0,0 at x, y and U from hole to hole
import { seeded } from '../../../components/arcade/canvasArt'
import { CENTRE, HOLES } from './engine.js'
import makeSweets from './sweets.js'

const GOLD = ['#fff0bd', '#e2b95a', '#a87722', '#f3d88f']
const soft = (g, colour, blur, dx, dy, draw) => { const k = g.getTransform().a; g.save(); g.shadowColor = colour; g.shadowBlur = blur * k; g.shadowOffsetX = dx * k; g.shadowOffsetY = dy * k; draw(); g.restore() }
const gold = (g, x, y, r) => { const c = g.createLinearGradient(x - r, y - r, x + r, y + r); GOLD.forEach((v, i) => c.addColorStop(i / 3, v)); return c }
export const spotOf = ({ x, y, U }, h) => [x + (HOLES[h][1] + 0.5) * U, y + (HOLES[h][0] + 0.5) * U]

function terrazzo(g, w, h) {
  const base = g.createLinearGradient(0, 0, w, h)
  base.addColorStop(0, '#c9e3d3'); base.addColorStop(0.5, '#b3d5c3'); base.addColorStop(1, '#93bba8')
  g.fillStyle = base; g.fillRect(0, 0, w, h)
  const any = seeded(77), chips = Math.round((w * h) / 620), tones = ['#f7f3ea', '#e9b3b8', '#7fae9c', '#f5dcc0', '#5f9583', '#d8efe2', '#d98f98', '#fffdf6']
  for (let i = 0; i < chips; i++) {
    const x = any() * w, y = any() * h, r = 1.2 + any() ** 3 * 8, n = 4 + Math.floor(any() * 3), turn = any() * 7
    g.fillStyle = tones[Math.floor(any() * tones.length)]; g.globalAlpha = 0.5 + any() * 0.4
    g.beginPath(); for (let k = 0; k < n; k++) { const a = turn + (k / n) * Math.PI * 2, d = r * (0.6 + any() * 0.6); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8) } g.closePath(); g.fill()
  }
  g.globalAlpha = 1
  // Polished: the light of a window lies on it.
  const shine = g.createLinearGradient(0, 0, w * 0.8, h); shine.addColorStop(0, 'rgba(255, 255, 255, 0.42)'); shine.addColorStop(0.35, 'rgba(255, 255, 255, 0.05)'); shine.addColorStop(1, 'rgba(20, 60, 50, 0.2)')
  g.fillStyle = shine; g.fillRect(0, 0, w, h)
}

function plate(g, at) {
  const { U } = at, cx = at.x + 3.5 * U, cy = at.y + 3.5 * U, R = U * 3.72
  const disc = (r) => { g.beginPath(); g.arc(cx, cy, r, 0, 7) }
  soft(g, 'rgba(24, 62, 50, 0.6)', U * 0.5, U * 0.1, U * 0.2, () => { g.fillStyle = '#fff'; disc(R); g.fill() })
  const rim = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R)
  rim.addColorStop(0, '#fffdfb'); rim.addColorStop(0.45, '#f7dfe1'); rim.addColorStop(1, '#dcaab2')
  g.fillStyle = rim; disc(R); g.fill()
  g.strokeStyle = gold(g, cx, cy, R); g.lineWidth = U * 0.07; disc(R - U * 0.035); g.stroke()
  const well = g.createRadialGradient(cx - R * 0.3, cy - R * 0.4, R * 0.1, cx, cy, R)
  well.addColorStop(0, '#ffffff'); well.addColorStop(0.6, '#faf5f0'); well.addColorStop(1, '#e8dcd6')
  // The edge of the rim throws a little shade into the well.
  g.fillStyle = 'rgba(150, 90, 96, 0.35)'; disc(R * 0.948); g.fill()
  g.fillStyle = well; g.beginPath(); g.arc(cx + U * 0.012, cy + U * 0.025, R * 0.94, 0, 7); g.fill()
  g.strokeStyle = gold(g, cx, cy, R); g.lineWidth = U * 0.022; disc(R * 0.952); g.stroke()
  // Sprigs of roses in the four corners that the cross leaves free.
  for (let q = 0; q < 4; q++) {
    g.save(); g.translate(cx, cy); g.rotate((q * Math.PI) / 2 + Math.PI / 4); g.translate(0, -R * 0.76)
    g.strokeStyle = '#8fb59a'; g.lineWidth = U * 0.03; g.lineCap = 'round'
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * U * 0.42, -U * 0.08, s * U * 0.78, U * 0.2); g.stroke()
      for (let i = 1; i < 5; i++) { const a = i * 0.19, px = s * U * a, py = -U * 0.05 + a * a * U * 0.36; g.fillStyle = i % 2 ? '#a5c9a8' : '#86b191'; g.beginPath(); g.ellipse(px, py - U * 0.07, U * 0.085, U * 0.038, s * (i % 2 ? -0.9 : 0.4), 0, 7); g.fill(); g.beginPath(); g.ellipse(px, py + U * 0.075, U * 0.075, U * 0.034, s * 0.9, 0, 7); g.fill() }
      g.fillStyle = '#e58fa0'; g.beginPath(); g.arc(s * U * 0.8, U * 0.21, U * 0.05, 0, 7); g.fill()
    }
    for (const [r, c] of [[0.17, '#e58fa0'], [0.125, '#f2b3bd'], [0.075, '#d8687f']]) { g.fillStyle = c; for (let i = 0; i < 6; i++) { const a = i * 1.047 + r * 9; g.beginPath(); g.arc(Math.cos(a) * U * r * 0.55, Math.sin(a) * U * r * 0.55, U * r * 0.62, 0, 7); g.fill() } }
    g.restore()
  }
  for (let h = 0; h < HOLES.length; h++) {
    const [x, y] = spotOf(at, h), r = U * 0.4
    const deep = g.createRadialGradient(x, y + r * 0.35, r * 0.1, x, y, r)
    deep.addColorStop(0, '#fbf6f1'); deep.addColorStop(0.6, '#efe4dd'); deep.addColorStop(1, '#cdb8b2')
    g.fillStyle = deep; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill()
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.strokeStyle = 'rgba(120, 72, 74, 0.5)'; g.lineWidth = U * 0.05; g.beginPath(); g.arc(x + U * 0.012, y + U * 0.03, r * 1.02, Math.PI * 0.95, Math.PI * 2.05); g.stroke(); g.restore()
    g.strokeStyle = 'rgba(255, 255, 255, 0.95)'; g.lineWidth = U * 0.022; g.beginPath(); g.arc(x, y, r + U * 0.008, 0.2, Math.PI - 0.2); g.stroke()
    if (h !== CENTRE) continue
    // The centre has a doily of gold.
    g.strokeStyle = gold(g, x, y, r); g.lineWidth = U * 0.055; g.beginPath(); g.arc(x, y, U * 0.435, 0, 7); g.stroke()
    g.lineWidth = U * 0.02; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(a) * U * 0.27, y + Math.sin(a) * U * 0.27, U * 0.055, 0, 7); g.stroke() }
    g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * U * 0.2, y + Math.sin(a) * U * 0.2) } g.stroke()
  }
  const gloss = g.createLinearGradient(cx - R, cy - R, cx + R * 0.2, cy + R * 0.4); gloss.addColorStop(0, 'rgba(255, 255, 255, 0.5)'); gloss.addColorStop(0.32, 'rgba(255, 255, 255, 0)')
  g.fillStyle = gloss; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.arc(cx, cy, R * 0.95, 0, 7, true); g.fill()
}

function raspberry(g, x, y, r, turn) {
  soft(g, 'rgba(30, 60, 50, 0.5)', r * 0.5, r * 0.18, r * 0.35, () => { g.fillStyle = '#8f1636'; g.beginPath(); g.arc(x, y, r * 0.9, 0, 7); g.fill() })
  g.save(); g.translate(x, y); g.rotate(turn)
  for (const [ring, n, tone] of [[0.74, 11, '#a51d40'], [0.42, 7, '#c22f54'], [0.02, 1, '#d8466a']]) for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + ring, px = Math.cos(a) * r * ring, py = Math.sin(a) * r * ring, b = g.createRadialGradient(px - r * 0.07, py - r * 0.09, r * 0.02, px, py, r * 0.27)
    b.addColorStop(0, '#ff9db2'); b.addColorStop(0.4, tone); b.addColorStop(1, '#6d0f28'); g.fillStyle = b; g.beginPath(); g.arc(px, py, r * 0.25, 0, 7); g.fill()
  }
  g.restore()
}
function mint(g, x, y, long, turn) {
  g.save(); g.translate(x, y); g.rotate(turn)
  const way = () => { g.beginPath(); g.moveTo(0, 0); for (const s of [1, -1]) for (let i = s > 0 ? 0 : 5; s > 0 ? i <= 5 : i >= 0; i -= -s) { const a = i / 5; g.lineTo(long * a, s * -long * 0.3 * Math.sin(Math.PI * Math.min(1, a * 0.95 + 0.03)) * (i % 2 ? 1.08 : 0.94)) } g.closePath() }
  g.lineJoin = 'round'
  soft(g, 'rgba(20, 60, 46, 0.5)', long * 0.1, long * 0.05, long * 0.1, () => { g.fillStyle = '#3d8a52'; way(); g.fill() })
  const c = g.createLinearGradient(0, -long * 0.3, 0, long * 0.3); c.addColorStop(0, '#8fd08f'); c.addColorStop(0.5, '#4f9f61'); c.addColorStop(0.52, '#3a854f'); c.addColorStop(1, '#2c6b40')
  g.fillStyle = c; way(); g.fill()
  g.strokeStyle = 'rgba(220, 250, 210, 0.6)'; g.lineWidth = long * 0.02; g.beginPath(); g.moveTo(0, 0); g.lineTo(long * 0.92, 0); for (let i = 1; i < 5; i++) for (const s of [-1, 1]) { g.moveTo(long * i * 0.17, 0); g.lineTo(long * (i * 0.17 + 0.13), s * long * 0.17) } g.stroke()
  g.restore()
}
// A round gift box, open, with sweets in it; its lid with the ribbon beside it.
function box(g, x, y, r, sweets) {
  soft(g, 'rgba(24, 62, 50, 0.62)', r * 0.24, r * 0.06, r * 0.14, () => { g.fillStyle = '#c8536f'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() })
  const wall = g.createLinearGradient(x - r, y - r, x + r, y + r); wall.addColorStop(0, '#f6a5b5'); wall.addColorStop(0.5, '#db6a84'); wall.addColorStop(1, '#a63a56')
  g.fillStyle = wall; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill()
  g.strokeStyle = gold(g, x, y, r); g.lineWidth = r * 0.03; g.beginPath(); g.arc(x, y, r * 0.985, 0, 7); g.stroke()
  const inside = g.createRadialGradient(x, y + r * 0.2, r * 0.2, x, y, r * 0.88); inside.addColorStop(0, '#fff6ee'); inside.addColorStop(0.75, '#f3dcd2'); inside.addColorStop(1, '#b98a86')
  g.fillStyle = inside; g.beginPath(); g.arc(x, y, r * 0.88, 0, 7); g.fill()
  // Lace paper.
  g.strokeStyle = 'rgba(255, 255, 255, 0.95)'; g.lineWidth = r * 0.03; for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, r * 0.075, 0, 7); g.stroke() }
  const R = r * 0.27
  ;[[0, 0, 4], ...Array.from({ length: 6 }, (_, i) => [Math.cos(i * 1.047 + 0.3) * 0.55, Math.sin(i * 1.047 + 0.3) * 0.55, [0, 2, 1, 6, 5, 3][i]])].forEach(([a, b, f]) => { g.fillStyle = 'rgba(90, 40, 40, 0.3)'; g.beginPath(); g.arc(x + a * r + R * 0.12, y + b * r + R * 0.3, R, 0, 7); g.fill(); sweets.draw(g, x + a * r, y + b * r, R, f) })
}
function napkin(g, x, y, s, turn) {
  g.save(); g.translate(x, y); g.rotate(turn)
  const n = 12, half = s / 2, lace = s / n
  const way = () => { g.beginPath(); for (let side = 0; side < 4; side++) for (let i = 0; i < n; i++) { const a = -half + (i + 0.5) * lace, [px, py] = [[a, -half], [half, a], [-a, half], [-half, -a]][side]; g.moveTo(px + lace * 0.5, py); g.arc(px, py, lace * 0.5, 0, 7) } g.rect(-half, -half, s, s) }
  soft(g, 'rgba(24, 62, 50, 0.45)', s * 0.05, s * 0.015, s * 0.035, () => { g.fillStyle = '#fff'; way(); g.fill() })
  g.fillStyle = '#fffaf7'; way(); g.fill()
  g.fillStyle = 'rgba(214, 150, 160, 0.75)'; for (let side = 0; side < 4; side++) for (let i = 0; i < n; i++) { const a = -half + (i + 0.5) * lace, [px, py] = [[a, -half], [half, a], [-a, half], [-half, -a]][side]; g.beginPath(); g.arc(px, py, lace * 0.17, 0, 7); g.fill() }
  g.strokeStyle = 'rgba(222, 140, 154, 0.9)'; g.lineWidth = s * 0.012; g.strokeRect(-half * 0.86, -half * 0.86, s * 0.86, s * 0.86)
  const fold = g.createLinearGradient(-half, 0, half, s * 0.2); fold.addColorStop(0, 'rgba(180, 120, 130, 0.05)'); fold.addColorStop(0.49, 'rgba(150, 90, 100, 0.2)'); fold.addColorStop(0.51, 'rgba(255, 255, 255, 0.5)'); fold.addColorStop(1, 'rgba(180, 120, 130, 0.14)')
  g.fillStyle = fold; g.fillRect(-half, -half, s, s)
  g.restore()
}
function petal(g, x, y, r, turn) {
  g.save(); g.translate(x, y); g.rotate(turn)
  const way = () => { g.beginPath(); g.moveTo(-r, 0); g.bezierCurveTo(-r * 0.6, -r * 0.9, r * 0.7, -r * 0.95, r, -r * 0.1); g.quadraticCurveTo(r * 0.8, 0.05 * r, r * 0.95, r * 0.25); g.bezierCurveTo(r * 0.5, r * 0.9, -r * 0.6, r * 0.7, -r, 0) }
  soft(g, 'rgba(24, 62, 50, 0.4)', r * 0.3, r * 0.1, r * 0.22, () => { g.fillStyle = '#f2a9b6'; way(); g.fill() })
  const c = g.createLinearGradient(-r, 0, r, 0); c.addColorStop(0, '#fff0ee'); c.addColorStop(0.5, '#f7bcc6'); c.addColorStop(1, '#e58799'); g.fillStyle = c; way(); g.fill(); g.restore()
}

export function paintTable(g, at) {
  const { w, h, U, card } = at, sweets = makeSweets(), cx = at.x + 3.5 * U, cy = at.y + 3.5 * U, R = U * 3.72
  terrazzo(g, w, h)
  const wide = card.x > cx + R * 0.8
  if (wide) {
    const free = w - (cx + R), left = cx - R, mid = cx + R + free / 2
    napkin(g, mid, card.y + card.h / 2, Math.max(card.w, card.h) * 1.16, 0.14)
    if (card.y > 96) box(g, w - free * 0.2, Math.min(card.y * 0.42, free * 0.32), Math.min(free * 0.36, card.y * 0.62), sweets)
    const y = h - Math.max(18, (h - card.y - card.h) * 0.42), r = Math.min(24, U * 0.3)
    mint(g, w - free * 0.3, y, r * 3, -2.7); mint(g, w - free * 0.29, y + 3, r * 2.7, -0.5)
    raspberry(g, w - free * 0.3, y - r * 0.4, r, 0.4); raspberry(g, w - free * 0.3 + r * 1.7, y + r * 0.6, r * 0.92, 2); raspberry(g, w - free * 0.3 - r * 1.5, y + r * 0.8, r * 0.86, 4)
    if (left > 24) { petal(g, left * 0.5, h * 0.12, Math.min(22, left * 0.3), 0.7); petal(g, left * 0.62, h * 0.9, Math.min(24, left * 0.34), 2.4) }
    petal(g, cx + R * 0.93, h * 0.05 + 12, U * 0.22, 1.2); petal(g, cx - R * 0.95, h * 0.95 - 10, U * 0.24, 4)
  } else {
    const r = U * 0.36, low = card.y + card.h
    for (const [x, y, s, t] of [[0.05, 0.03, 1, 0.5], [0.95, 0.035, 0.9, 2]]) petal(g, w * x, (cy + R) * y + 14, r * 0.8 * s, t)
    raspberry(g, w - r * 1.2, cy + R - r * 0.9, r, 1); mint(g, w - r * 1.8, cy + R - r * 0.1, r * 2.4, 2.9)
    if (h - low > 40) petal(g, w * 0.1, h - 16, r, 3)
    raspberry(g, r * 1.1, cy + R - r * 0.7, r * 0.9, 3)
  }
  plate(g, at)
}
