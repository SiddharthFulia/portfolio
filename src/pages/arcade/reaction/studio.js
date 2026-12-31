// The studio for fast photos: a round lamp behind, a black table that mirrors
// it, two lamps at the sides and a needle on an arm.
import { pick } from '../../../components/arcade/scenery'
import { LAMP, TABLE, half, lamp } from './water'

export const LIGHTS = { idle: [196, 204, 220], wait: [128, 14, 22], go: [214, 255, 232] }
const fade = (g, x0, y0, x1, y1, ...stops) => { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([at, c]) => l.addColorStop(at, c)); return l }

// Where things stand. `u` is the height of the balloon in pixels.
export function layStudio(w, h) {
  const tall = w < h * 1.05, u = tall ? Math.min(w * 0.4, h * 0.265) : Math.min(h * 0.365, w * 0.27), x = w / 2, y = u * (tall ? 1.12 : 1.06) + (tall ? h * 0.01 : 0)
  return { w, h, tall, u, x, y, table: y + TABLE * u }
}

// The room under one light, w x h points at k pixels each.
export function paintStudio(lay, k, light, front) {
  const { w, h, u, x, y, table } = lay, c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = Math.round(w * k)
  c.height = Math.round(h * k)
  g.scale(k, k)
  const [r, b, l] = light, tone = (a) => `rgba(${r},${b},${l},${a})`
  g.fillStyle = '#07080b'; g.fillRect(0, 0, w, h)
  const wall = g.createRadialGradient(x, y + LAMP.y * u, u, x, y + LAMP.y * u, u * 3.4)
  wall.addColorStop(0, tone(0.24)); wall.addColorStop(0.4, tone(0.08)); wall.addColorStop(1, tone(0))
  g.fillStyle = wall; g.fillRect(0, 0, w, table)
  // Folds of a black curtain catch some of it.
  for (let i = 0; i < 26; i++) { const fx = (i + pick(i) * 0.7) / 26 * w, fw = w / 26; g.fillStyle = fade(g, fx, 0, fx + fw, 0, [0, 'rgba(0,0,0,0.42)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.3)']); g.fillRect(fx, 0, fw, table) }

  // The lamps at the sides: long boxes of cloth on their stands.
  const side = Math.min(u * 0.5, w * 0.12)
  for (const s of [-1, 1]) {
    const cx = x + s * Math.min(w / 2 - side * 0.32, u * 2.02), high = u * 1.5
    g.save(); g.translate(cx, y + u * 0.05); g.rotate(s * 0.1); g.transform(1, -s * 0.12, 0, 1, 0, 0)
    g.fillStyle = '#0b0c10'; g.fillRect(-side * 0.6, -high * 0.54, side * 1.2, high * 1.08)
    g.strokeStyle = 'rgba(160,170,190,0.25)'; g.lineWidth = 1; g.strokeRect(-side * 0.6, -high * 0.54, side * 1.2, high * 1.08)
    const v = 0.18 + front * 0.82, cloth = g.createRadialGradient(0, 0, 0, 0, 0, high * 0.62)
    cloth.addColorStop(0, `rgb(${[250, 250, 255].map((q, i) => q * v * (front < 0.4 ? [1, 0.35, 0.35][i] : 1)).join(',')})`); cloth.addColorStop(1, `rgb(${[176, 184, 206].map((q, i) => q * v * (front < 0.4 ? [0.8, 0.25, 0.28][i] : 1)).join(',')})`)
    g.fillStyle = cloth; g.fillRect(-side * 0.48, -high * 0.5, side * 0.96, high)
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-side * 0.48, -0.8, side * 0.96, 1.6); g.fillRect(-0.8, -high * 0.5, 1.6, high)
    g.restore()
    g.strokeStyle = '#17191f'; g.lineWidth = u * 0.03; g.beginPath(); g.moveTo(cx, y + u * 0.85); g.lineTo(cx, table + u * 0.1); g.stroke()
  }

  // The round lamp, point by point, with a ring of metal around it.
  const R = LAMP.r * u, cy = y + LAMP.y * u, N = Math.min(420, Math.round(R * 2 * k)), disc = document.createElement('canvas'), q = disc.getContext('2d'), img = q.createImageData(N, N), out = [0, 0, 0]
  disc.width = N; disc.height = N
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { lamp(light, ((i + 0.5) / N - 0.5) * 2 * LAMP.r * 0.999, ((j + 0.5) / N - 0.5) * 2 * LAMP.r * 0.999 + LAMP.y, out); const p = (j * N + i) * 4; img.data[p] = out[0]; img.data[p + 1] = out[1]; img.data[p + 2] = out[2]; img.data[p + 3] = 255 }
  q.putImageData(img, 0, 0)
  g.save(); g.beginPath(); g.rect(0, 0, w, table); g.clip()
  g.fillStyle = '#101218'; g.beginPath(); g.arc(x, cy, R * 1.035, 0, 7); g.fill()
  g.strokeStyle = tone(0.55); g.lineWidth = Math.max(1, u * 0.008); g.beginPath(); g.arc(x, cy, R * 1.033, 0, 7); g.stroke()
  g.save(); g.beginPath(); g.arc(x, cy, R, 0, 7); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(disc, x - R, cy - R, R * 2, R * 2); g.restore()
  g.restore()

  // The table: black glass.
  g.save(); g.beginPath(); g.rect(0, table, w, h - table); g.clip()
  g.fillStyle = '#050609'; g.fillRect(0, table, w, h)
  g.globalAlpha = 0.42; g.translate(0, table * 2); g.scale(1, -1); g.drawImage(c, 0, 0, c.width, Math.round(table * k), 0, 0, w, table)
  g.restore()
  g.fillStyle = fade(g, 0, table, 0, h, [0, 'rgba(5,6,9,0.1)'], [0.35, 'rgba(5,6,9,0.55)'], [1, 'rgba(5,6,9,0.94)']); g.fillRect(0, table, w, h - table)
  g.fillStyle = tone(0.5); g.fillRect(0, table - 0.75, w, 1.5)
  return c
}

// String, clamp and the needle that waits. `gone` 0 to 1: how far it has jumped in.
export function drawRig(g, lay, dy, gone, whole, front) {
  const { u, x, y } = lay, top = y - u * 0.5 + dy, v = Math.round(70 + front * 110)
  g.strokeStyle = `rgb(${v},${v},${v + 8})`; g.lineWidth = Math.max(1, u * 0.009)
  if (whole) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, top + u * 0.02); g.stroke() }
  const nx = x + u * (0.62 - gone * 0.2), ny = y + u * 0.02, metal = fade(g, 0, ny - u * 0.03, 0, ny + u * 0.03, [0, `rgb(${v + 60},${v + 60},${v + 66})`], [0.5, `rgb(${v - 20},${v - 20},${v - 12})`], [1, '#15161b'])
  g.fillStyle = metal
  g.beginPath(); g.moveTo(nx - u * 0.17, ny); g.lineTo(nx, ny - u * 0.008); g.lineTo(nx, ny + u * 0.008); g.closePath(); g.fill()
  g.fillRect(nx, ny - u * 0.026, u * 0.2, u * 0.052)
  g.fillRect(nx + u * 0.18, ny - u * 0.014, u * 0.62 + gone * u * 0.2, u * 0.028)
  g.fillStyle = '#191b22'; g.fillRect(x + u * 1.38, ny - u * 0.07, u * 0.09, u * 0.14)
  g.fillStyle = fade(g, x + u * 1.4, 0, x + u * 1.45, 0, [0, `rgb(${v},${v},${v + 6})`], [1, '#15161b']); g.fillRect(x + u * 1.405, ny, u * 0.036, lay.table - ny)
}

// The rubber: at t = 0 it is whole, 40 ms later it has shot back to the knot.
export function drawSkin(g, lay, pic, t) {
  const { u, x, y } = lay, W = pic.width / pic.height * u * 1.06, far = (t / 40) * 1.25
  if (far < 1.2) {
    g.save(); g.beginPath(); g.rect(x - u, y - u, u * 2, u * 2)
    for (let i = 0; i <= 26; i++) { const a = -(i / 26) * Math.PI * 2, r = u * far * (0.86 + 0.28 * pick(i % 26)); g[i ? 'lineTo' : 'moveTo'](x + u * 0.4 + Math.cos(a) * r, y + u * 0.02 + Math.sin(a) * r) }
    g.clip('evenodd'); g.drawImage(pic, x - W / 2, y - u * 0.5, W, u * 1.06); g.restore()
  }
}
// What is left of it dangles from the string, shreds fly off.
export function drawRag(g, lay, tint, t) {
  const { u, x, y } = lay, s = t / 1000, top = y - u * 0.5 - u * 0.05 * Math.exp(-s * 5) * Math.sin(s * 30), [r, b, l] = tint, swing = Math.sin(s * 34) * Math.exp(-s * 3) * u * 0.06
  g.strokeStyle = 'rgb(150,152,160)'; g.lineWidth = Math.max(1, u * 0.009); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, top); g.stroke()
  if (t < 22) return
  g.fillStyle = fade(g, x - u * 0.05, 0, x + u * 0.06, 0, [0, `rgb(${r * 0.5},${b * 0.5},${l * 0.5})`], [0.4, `rgb(${r},${b},${l})`], [1, `rgb(${r * 0.4},${b * 0.4},${l * 0.4})`])
  g.beginPath(); g.moveTo(x - u * 0.018, top); g.bezierCurveTo(x - u * 0.06, top + u * 0.08, x - u * 0.05 + swing, top + u * 0.13, x - u * 0.03 + swing, top + u * 0.2)
  g.lineTo(x + swing, top + u * 0.15); g.lineTo(x + u * 0.03 + swing * 1.2, top + u * 0.24); g.bezierCurveTo(x + u * 0.05 + swing, top + u * 0.12, x + u * 0.05, top + u * 0.07, x + u * 0.018, top); g.closePath(); g.fill()
  for (let i = 0; i < 6; i++) {
    const vx = (pick(i + 3) - 0.62) * 5, vy = -1.6 + pick(i + 13) * 2, slow = (1 - Math.exp(-s * 4)) / 4, sx = x + u * (vx * slow * 1.4 - 0.05), sy = y + u * (-0.1 + vy * slow + 2.6 * s * s)
    if (sy > lay.table) continue
    g.save(); g.translate(sx, sy); g.rotate(i + s * (6 + i * 3)); g.scale(1, 0.4 + 0.6 * Math.abs(Math.cos(s * 19 + i)))
    g.beginPath(); g.moveTo(-u * 0.05, 0); g.quadraticCurveTo(0, -u * 0.05, u * 0.06, u * 0.01); g.quadraticCurveTo(0, u * 0.01, -u * 0.05, 0); g.fill(); g.restore()
  }
}

// A word painted on the balloon.
export function drawWord(g, lay, dy, word, size = 1) {
  const { u, x, y } = lay, wide = half(0.1) * 2 * u * 0.84
  g.save(); g.translate(x, y + dy + u * 0.09)
  g.font = '900 100px Poppins, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
  const k = Math.min(wide / g.measureText(word).width, u * 0.0026) * size
  g.scale(k, k); g.lineJoin = 'round'; g.strokeStyle = 'rgba(8,8,14,0.72)'; g.lineWidth = 16; g.strokeText(word, 0, 0); g.fillStyle = '#ffffff'; g.fillText(word, 0, 0)
  g.restore()
}
