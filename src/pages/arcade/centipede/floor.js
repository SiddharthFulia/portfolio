// Where it takes place: the floor of a wood on a summer day, seen from straight
// above. Two fallen birches close the field left and right, the sandy path at
// the bottom is yours.
//
//   paintFloor(g, view)       everything that stands still
//   drawLight(ctx, view, t)   sun spots and pollen, on top of the game
//   leaf(g, long, color)      one leaf around 0,0, its tip to the right
import { glow, seeded } from '../../../components/arcade/canvasArt'
import { makeNoise, painted, smooth } from '../../../components/arcade/noise'
import { COLS, ROWS, ZONE } from './rules.js'

export const CELL = 16, W = COLS * CELL, H = ROWS * CELL
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const wind = makeNoise(5), edge = (x) => ZONE * CELL + 5 + (wind.fine(x / 42, 8, 3) - 0.5) * 26 // where the path begins

export const leaf = (g, long, color, vein = 'rgba(255,240,190,0.35)') => {
  const h = long * 0.27
  g.fillStyle = color; g.beginPath(); g.moveTo(-long / 2, 0); g.bezierCurveTo(-long * 0.2, -h * 1.3, long * 0.2, -h, long / 2, 0); g.bezierCurveTo(long * 0.2, h, -long * 0.2, h * 1.3, -long / 2, 0); g.fill()
  g.fillStyle = 'rgba(0,0,0,0.13)'; g.beginPath(); g.moveTo(-long / 2, 0); g.bezierCurveTo(-long * 0.2, h * 1.3, long * 0.2, h, long / 2, 0); g.fill()
  g.strokeStyle = vein; g.lineWidth = Math.max(0.6, long * 0.028); g.beginPath(); g.moveTo(-long * 0.62, 0); g.lineTo(long * 0.44, 0)
  for (let i = -2; i < 3; i++) for (const s of [-1, 1]) { g.moveTo(i * long * 0.14, 0); g.lineTo(i * long * 0.14 + long * 0.11, s * h * 0.62) }
  g.stroke()
}
const laid = (g, x, y, a, draw, deep) => { // with its shadow on the ground; shadows are measured in canvas pixels
  const k = (g.canvas.width / g.canvas.dataset.wide) * deep
  g.save(); g.translate(x, y); g.rotate(a); g.shadowColor = 'rgba(6,12,2,0.55)'; g.shadowOffsetX = k; g.shadowOffsetY = k * 1.4; g.shadowBlur = k; draw(); g.restore()
}
const fern = (g, long, color, dark) => {
  g.strokeStyle = dark; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(long * 0.5, -long * 0.08, long, 0); g.stroke()
  for (let i = 1; i < 19; i++) {
    const t = i / 19, x = long * t, y = -long * 0.16 * t * (1 - t) * 1.0, size = long * 0.27 * Math.sin(Math.PI * (0.16 + t * 0.84)) + 2
    for (const s of [-1, 1]) { g.save(); g.translate(x, y); g.rotate(s * (1.15 - t * 0.35)); g.fillStyle = s < 0 ? color : dark; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(size * 0.45, -size * 0.17, size, 0); g.quadraticCurveTo(size * 0.45, size * 0.17, 0, 0); g.fill(); g.restore() }
  }
}

// A birch that has come down, from top to bottom of the stage.
const birch = (g, x, w, top, bottom, seed) => {
  const o = seeded(seed), h = bottom - top
  g.fillStyle = 'rgba(6,14,4,0.5)'; g.fillRect(x - w / 2 + 6, top, w + 3, h)
  const l = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0)
  for (const [at, c] of [[0, '#a89a83'], [0.16, '#e9dfcc'], [0.4, '#fdf7ea'], [0.72, '#cfc0a8'], [1, '#77684f']]) l.addColorStop(at, c)
  g.fillStyle = l; g.beginPath(); g.moveTo(x - w / 2, top); for (let y = top; y <= bottom; y += 14) g.lineTo(x - w / 2 + (o() - 0.5) * 2, y); for (let y = bottom; y >= top; y -= 14) g.lineTo(x + w / 2 + (o() - 0.5) * 2, y); g.fill()
  for (let i = 0; i < h / 7; i++) { const y = top + o() * h, at = x + (o() - 0.5) * w * 0.86, long = 2 + o() ** 2 * w * 0.5; g.fillStyle = `rgba(48,36,28,${0.35 + o() * 0.5})`; g.beginPath(); g.ellipse(at, y, long / 2, 0.6 + o() * 1.2, 0, 0, 7); g.fill() }
  for (let i = 0; i < h / 120; i++) { const y = top + (i + o()) * 120, at = x + (o() - 0.5) * w * 0.4; g.fillStyle = '#2c211a'; g.beginPath(); g.ellipse(at, y, 7, 4.6, 0, 0, 7); g.fill(); g.fillStyle = '#6b5644'; g.beginPath(); g.ellipse(at - 0.6, y - 0.6, 4, 2.4, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(48,36,28,0.6)'; g.lineWidth = 1.2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(at + s * 6, y); g.quadraticCurveTo(at + s * 11, y - 1, at + s * 15, y + 5); g.stroke() } }
  for (let i = 0; i < h / 42; i++) { const y = top + o() * h, on = o() < 0.5 ? -1 : 1; for (let j = 0; j < 9; j++) { g.fillStyle = ['#4c7a2c', '#6a9a38', '#355c22'][j % 3]; g.beginPath(); g.arc(x + on * (w / 2 - 2 - o() * 6), y + (o() - 0.5) * 26, 2 + o() * 3, 0, 7); g.fill() } }
}

export function paintFloor(g, view) {
  g.canvas.dataset.wide = view.w
  const a = makeNoise(17), b = makeNoise(41), o = seeded(12), wide = Math.round(Math.min(560, view.w * 0.8)), high = Math.round((wide * view.h) / view.w)
  g.drawImage(painted(wide, high, (px, py) => {
    const x = view.left + (px / wide) * view.w, y = view.top + (py / high) * view.h
    const moss = smooth(0.34, 0.66, a.fine(x / 74, y / 74, 5)), tuft = b.fine(x / 5, y / 5, 3), damp = a.fine(x / 190 + 9, y / 190, 3)
    let c = mix([64, 44, 28], [104, 74, 44], tuft)
    c = mix(c, mix([36, 66, 24], [104, 142, 48], tuft * 1.1 - 0.05), moss * 0.94)
    const path = smooth(-7, 7, y - edge(x) + (tuft - 0.5) * 12), sand = mix([150, 116, 74], [206, 170, 116], b.fine(x / 26, y / 11, 4) * 0.7 + tuft * 0.3)
    c = mix(c, sand, path)
    const sun = 0.56 + 0.62 * smooth(0.42, 0.7, b.fine(x / 96 + y / 150 + 3, y / 96, 3)) * (0.7 + damp * 0.6)
    return [c[0] * sun * 1.04, c[1] * sun, c[2] * sun * 0.9, 255]
  }), view.left, view.top, view.w, view.h)
  g.lineCap = 'round'

  for (let i = 0; i < 1500; i++) { // moss and grass
    const x = view.left + o() * view.w, y = view.top + o() * view.h
    if (y > edge(x) - 2 || a.fine(x / 74, y / 74, 5) < 0.47) continue
    g.strokeStyle = ['rgba(150,190,72,0.5)', 'rgba(26,52,18,0.55)', 'rgba(92,136,46,0.6)'][i % 3]; g.lineWidth = 0.9; const s = 2 + o() * 4, dir = o() * 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(dir) * s, y + Math.sin(dir) * s); g.stroke()
  }
  const LEAVES = ['#7a4f24', '#8a6a2c', '#5e4a22', '#93552a', '#6f7430']
  for (let i = 0; i < 150; i++) {
    const x = view.left + o() * view.w, y = view.top + o() * view.h, field = x > -8 && x < W + 8, long = field ? 9 + o() * 8 : 15 + o() * 14, dir = o() * 7
    if (field && (y > edge(x) - 8 || i % 3 === 0)) continue
    g.globalAlpha = field ? 0.6 : 0.95; laid(g, x, y, dir, () => leaf(g, long, LEAVES[i % LEAVES.length]), 1.2)
  }
  g.globalAlpha = 1
  for (let i = 0; i < 26; i++) { const x = view.left + o() * view.w, y = view.top + o() * view.h, r = 1.6 + o() * 3.4; g.fillStyle = 'rgba(10,12,4,0.45)'; g.beginPath(); g.ellipse(x + 1.6, y + 2.2, r * 1.2, r, 0, 0, 7); g.fill(); g.fillStyle = ['#8d8a80', '#a59a86', '#6f7069'][i % 3]; g.beginPath(); g.ellipse(x, y, r * 1.2, r, o() * 3, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(x - r * 0.35, y - r * 0.35, r * 0.5, r * 0.3, 0, 0, 7); g.fill() }
  for (let i = 0; i < 9; i++) { const x = o() * W, y = view.top + o() * (ZONE * CELL - view.top - 20), dir = o() * 7, long = 20 + o() * 34; g.globalAlpha = 0.7; laid(g, x, y, dir, () => { g.strokeStyle = '#4a3220'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-long / 2, 0); g.quadraticCurveTo(0, 4, long / 2, 0); g.moveTo(0, 2); g.lineTo(7, 8); g.stroke(); g.strokeStyle = '#8a6844'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-long / 2, -0.7); g.quadraticCurveTo(0, 3, long / 2, -0.7); g.stroke() }, 1.2); g.globalAlpha = 1 }
  // Grass hangs over the edge of the path.
  for (let x = view.left; x < view.right; x += 1.7) { const y = edge(x), s = 5 + o() * 9, lean = (o() - 0.5) * 6; g.strokeStyle = ['#48702a', '#6d9a3a', '#34551f', '#8ab44a'][Math.floor(o() * 4)]; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y - 6 + o() * 3); g.quadraticCurveTo(x + lean * 0.3, y, x + lean, y - 5 + s); g.stroke() }
  for (let i = 0; i < 16; i++) { const x = view.left + ((i + o()) / 16) * view.w, y = edge(x) - 7 - o() * 7; for (let j = 0; j < 6; j++) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x + Math.cos(j * 1.05) * 2.4, y + Math.sin(j * 1.05) * 2.4, 1.7, 1.1, j * 1.05, 0, 7); g.fill() } g.fillStyle = '#ffc93c'; g.beginPath(); g.arc(x, y, 1.4, 0, 7); g.fill() }

  // Beyond the field.
  if (view.left < -16) {
    const w = Math.min(38, -view.left - 4)
    for (const [side, x] of [[-1, -5 - w / 2], [1, W + 5 + w / 2]]) {
      const out = side < 0 ? view.left : view.right, room = Math.abs(out - x) - w / 2
      birch(g, x, w, view.top - 4, view.bottom + 4, side < 0 ? 3 : 8)
      if (room < 12) continue
      const shade = g.createLinearGradient(x + (side * w) / 2, 0, out, 0); shade.addColorStop(0, 'rgba(8,18,6,0.25)'); shade.addColorStop(1, 'rgba(6,14,6,0.72)'); g.fillStyle = shade; g.fillRect(Math.min(x + (side * w) / 2, out), view.top, room, view.h)
      for (let i = 0; i < 15; i++) {
        const y = view.top + ((i + o() * 0.6) / 14) * view.h, long = Math.min(room * 1.15, 90 + o() * 70), dir = (side < 0 ? 0 : Math.PI) + (o() - 0.5) * 1.5, c = [['#5f9a3c', '#2f5f26'], ['#4c8638', '#264f22'], ['#79ab44', '#3c6c2a']][i % 3]
        laid(g, out + side * 14, y, dir, () => fern(g, long, c[0], c[1]), 3)
      }
    }
  }
  const v = g.createLinearGradient(0, view.top, 0, view.top + 120); v.addColorStop(0, 'rgba(6,16,6,0.5)'); v.addColorStop(1, 'rgba(6,16,6,0)'); g.fillStyle = v; g.fillRect(view.left, view.top, view.w, 120)
}

const any = seeded(31), SPOTS = Array.from({ length: 7 }, () => ({ x: any(), y: any(), r: 50 + any() * 80, s: any() * 7 })), POLLEN = Array.from({ length: 24 }, () => ({ x: any(), y: any(), v: 0.1 + any() * 0.25, r: 0.7 + any() * 1.1, s: any() * 7 }))
export function drawLight(ctx, view, t) {
  const at = calm.matches ? 0 : t
  ctx.save(); ctx.globalCompositeOperation = 'lighter'
  for (const p of SPOTS) glow(ctx, view.left + p.x * view.w + Math.sin(at * 0.006 + p.s) * 22, view.top + p.y * view.h + Math.sin(at * 0.0045 + p.s * 2) * 12, p.r, '#ffdf86', 0.16 + 0.07 * Math.sin(at * 0.011 + p.s))
  if (!calm.matches) for (const p of POLLEN) { ctx.globalAlpha = 0.35 + 0.3 * Math.sin(t * 0.03 + p.s); ctx.fillStyle = '#fff3c0'; ctx.beginPath(); ctx.arc(view.left + ((p.x * view.w + t * p.v + Math.sin(t * 0.01 + p.s) * 12) % view.w), view.top + ((p.y * view.h + t * p.v * 0.3) % view.h), p.r, 0, 7); ctx.fill() }
  ctx.restore()
}
