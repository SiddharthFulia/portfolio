// What stands in the town. A tile is 20 units wide with its middle at 0, 0;
// a house stands on its front edge, FOOT, and goes back to the right.
//
//   drawHouse(g, kind, stage, which, night)   night: only the windows that are lit
//   drawLot(g, kind) drawYard(g, kind, wild) drawTree(g, i) drawTurbine(g) blades(g, turn)
//   HIGH[kind][stage - 2]  how tall, for its shadow     SMOKE[stage - 2][which]  mouths of chimneys
import { seeded } from '../../../components/arcade/canvasArt.js'
import { HOMES, SHOPS, WORKS } from './engine.js'

export const FOOT = 8
const DX = 0.36, DY = 0.5 // one unit back is that much to the right and up
const at = (x, y, z = 0) => [x + z * DX, FOOT - y - z * DY]

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const kept = new Map()
// Towards the sun (k > 0) or into the shade (k < 0).
export const tone = (hex, k) => {
  const key = hex + k
  if (!kept.has(key)) { const to = k > 0 ? [255, 248, 226] : [58, 42, 84], a = Math.abs(k); kept.set(key, `rgb(${rgb(hex).map((v, i) => Math.round(v + (to[i] - v) * a)).join(',')})`) }
  return kept.get(key)
}

const WALLS = ['#f8ead0', '#f5c9a2', '#eea995', '#cfe2c2', '#b9d8e4', '#f6db8f', '#e9d3e2']
const ROOFS = ['#d8653f', '#c24f38', '#e2834f', '#b9563f']

/* ── Tools: walls, roofs, windows ──────────────────────── */
const kit = (g, night) => {
  const any = seeded(night ? 77 : 7)
  const face = (points, fill) => {
    if (night) return
    g.fillStyle = fill
    g.beginPath(); points.forEach((p, i) => { const [x, y] = at(...p); if (i) g.lineTo(x, y); else g.moveTo(x, y) }); g.closePath(); g.fill()
  }
  const line = (points, color, w = 0.5) => {
    if (night) return
    g.strokeStyle = color; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'butt'
    g.beginPath(); points.forEach((p, i) => { const [x, y] = at(...p); if (i) g.lineTo(x, y); else g.moveTo(x, y) }); g.stroke()
  }
  const down = (y0, y1, a, b) => { const l = g.createLinearGradient(0, at(0, y1)[1], 0, at(0, y0)[1]); l.addColorStop(0, a); l.addColorStop(1, b); return l }
  // A block: front in the light, side in the shade, and its flat top.
  const box = (x, w, z, d, y, h, color, top = tone(color, 0.28)) => {
    face([[x + w, y, z], [x + w, y + h, z], [x + w, y + h, z + d], [x + w, y, z + d]], tone(color, -0.42))
    face([[x, y, z], [x, y + h, z], [x + w, y + h, z], [x + w, y, z]], down(y, y + h, tone(color, 0.16), tone(color, -0.08)))
    face([[x, y + h, z], [x + w, y + h, z], [x + w, y + h, z + d], [x, y + h, z + d]], top)
  }
  const pane = (x, y, w, h, { z = 0, glass = '#4d7893', lit = 0.62, light = '#ffd987', frame = true } = {}) => {
    const [px, py] = at(x, y, z)
    if (night) {
      if (any() > lit) return
      g.fillStyle = light; g.fillRect(px - 0.1, py - h - 0.1, w + 0.2, h + 0.2)
      return
    }
    if (frame) { g.fillStyle = 'rgba(255,252,240,0.9)'; g.fillRect(px - 0.35, py - h - 0.35, w + 0.7, h + 0.8) }
    g.fillStyle = glass; g.fillRect(px, py - h, w, h)
    g.fillStyle = 'rgba(214,240,250,0.75)'; g.fillRect(px, py - h, w * 0.42, h * 0.5)
  }
  const panes = (x, y, cols, rows, dx, dy, w, h, more) => { for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) pane(x + c * dx, y + r * dy, w, h, more) }
  // Windows in the wall that looks to the right.
  const sidePanes = (x, z, y, cols, rows, dz, dy, d, h, lit = 0.5) => {
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const z0 = z + c * dz, y0 = y + r * dy, quad = [[x, y0, z0], [x, y0 + h, z0], [x, y0 + h, z0 + d], [x, y0, z0 + d]]
      if (!night) face(quad, 'rgba(38,52,86,0.75)')
      else if (any() < lit) { g.fillStyle = '#e9ac5a'; g.beginPath(); quad.forEach((p, i) => { const [a, b] = at(...p); if (i) g.lineTo(a, b); else g.moveTo(a, b) }); g.fill() }
    }
  }
  // Ridge from left to right: one sees the front slope and the right gable.
  const saddle = (x, w, z, d, y, h, roof, wall, out = 0.9) => {
    face([[x + w, y, z], [x + w, y + h, z + d / 2], [x + w, y, z + d]], tone(wall, -0.42))
    const a = [x - out, y - out * 0.6, z - out], b = [x + w + out * 0.7, y - out * 0.6, z - out], c = [x + w + out * 0.7, y + h, z + d / 2], e = [x - out, y + h, z + d / 2]
    if (night) return
    const [, y0] = at(...a), [, y1] = at(...e), l = g.createLinearGradient(at(...a)[0], y0, at(...c)[0], y1)
    l.addColorStop(0, tone(roof, -0.06)); l.addColorStop(0.45, tone(roof, 0.2)); l.addColorStop(1, tone(roof, 0.05))
    face([a, b, c, e], l)
    for (let i = 1; i < 4; i++) { const u = i / 4, m = (p, q) => p.map((v, n) => v + (q[n] - v) * u); line([m(a, e), m(b, c)], tone(roof, -0.24), 0.34) }
    line([e, c], tone(roof, 0.45), 0.7)
    line([a, b], tone(roof, -0.45), 0.6)
  }
  // Ridge from front to back: the front gable and both slopes.
  const gable = (x, w, z, d, y, h, roof, wall, out = 0.9) => {
    const m = x + w / 2, f = z - out * 0.8, b = z + d
    face([[x - out, y - out * 0.7, f], [m, y + h + 0.3, f], [m, y + h + 0.3, b], [x - out, y - out * 0.7, b]], tone(roof, 0.26))
    face([[x + w + out, y - out * 0.7, f], [m, y + h + 0.3, f], [m, y + h + 0.3, b], [x + w + out, y - out * 0.7, b]], tone(roof, -0.24))
    face([[x, y, z], [m, y + h, z], [x + w, y, z]], tone(wall, 0.18))
    line([[x - out, y - out * 0.7, f], [m, y + h + 0.3, f], [x + w + out, y - out * 0.7, f]], tone(roof, -0.1), 1.1)
    line([[m, y + h + 0.3, f], [m, y + h + 0.3, b]], tone(roof, 0.45), 0.6)
  }
  const hip = (x, w, z, d, y, h, roof, out = 0.8) => {
    const a = [x - out, y - 0.4, z - out], b = [x + w + out, y - 0.4, z - out], c = [x + w + out, y - 0.4, z + d], r = Math.min(w, d) / 2, p = [x + r, y + h, z + d / 2], q = [x + w - r, y + h, z + d / 2]
    face([b, c, q], tone(roof, -0.3)); face([a, b, q, p], tone(roof, 0.16)); line([a, b], tone(roof, -0.45), 0.6); line([p, q], tone(roof, 0.45), 0.7)
  }
  const door = (x, w, h, color, z = 0) => { if (night) { const [px, py] = at(x, h, z); g.fillStyle = '#ffcf7a'; g.fillRect(px + w * 0.2, py - 0.9, w * 0.6, 0.8); return } const [px, py] = at(x, 0, z); g.fillStyle = tone(color, 0.35); g.fillRect(px - 0.4, py - h - 0.4, w + 0.8, h + 0.4); g.fillStyle = color; g.fillRect(px, py - h, w, h) }
  // A striped cloth over a shop window.
  const awning = (x, w, y, color, z = 0, out = 2.4) => {
    if (night) return
    const n = Math.round(w / 1.7)
    for (let i = 0; i < n; i++) { const x0 = x + (i * w) / n, x1 = x + ((i + 1) * w) / n; face([[x0, y + 2.2, z], [x1, y + 2.2, z], [x1 + 0.1, y, z - out], [x0 - 0.1, y, z - out]], i % 2 ? '#fff6e4' : color) }
    line([[x, y, z - out], [x + w, y, z - out]], 'rgba(60,30,40,0.4)', 0.5)
  }
  const drum = (cx, z, r, y, h, color, lid = tone(color, 0.3)) => {
    if (night) return
    const [x, y0] = at(cx, y, z), top = y0 - h, l = g.createLinearGradient(x - r, 0, x + r, 0)
    l.addColorStop(0, tone(color, 0.1)); l.addColorStop(0.3, tone(color, 0.32)); l.addColorStop(1, tone(color, -0.45))
    g.fillStyle = l; g.beginPath(); g.moveTo(x - r, top); g.lineTo(x - r, y0); g.ellipse(x, y0, r, r * 0.42, 0, Math.PI, 0, true); g.lineTo(x + r, top); g.fill()
    g.fillStyle = lid; g.beginPath(); g.ellipse(x, top, r, r * 0.42, 0, 0, 7); g.fill()
  }
  const chimney = (cx, z, r, y, h, color = '#b9573f') => {
    if (night) { const [x, y0] = at(cx, y + h, z); g.fillStyle = '#ff5b45'; g.beginPath(); g.arc(x, y0, 0.7, 0, 7); g.fill(); return }
    const [x, y0] = at(cx, y, z), top = y0 - h, l = g.createLinearGradient(x - r, 0, x + r, 0)
    l.addColorStop(0, tone(color, 0.1)); l.addColorStop(0.35, tone(color, 0.3)); l.addColorStop(1, tone(color, -0.45))
    g.fillStyle = l; g.beginPath(); g.moveTo(x - r * 0.72, top); g.lineTo(x - r, y0); g.lineTo(x + r, y0); g.lineTo(x + r * 0.72, top); g.fill()
    for (const u of [0.1, 0.24]) { g.fillStyle = '#fbf0e0'; g.fillRect(x - r * 0.8, top + h * u, r * 1.6, h * 0.06) }
    g.fillStyle = '#4a3038'; g.beginPath(); g.ellipse(x, top, r * 0.72, r * 0.3, 0, 0, 7); g.fill()
  }
  const bush = (x, z, r, color = '#5f9c45') => { if (night) return; const [px, py] = at(x, 0, z); ball(g, px, py - r * 0.75, r, color) }
  const sign = (x, y, w, h, color, z = 0) => { const [px, py] = at(x, y, z); g.fillStyle = night ? tone(color, 0.4) : color; g.fillRect(px, py - h, w, h); if (night) return; g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(px + w * 0.15, py - h * 0.62, w * 0.7, h * 0.24) }
  return { g, night, any, face, line, box, pane, panes, sidePanes, saddle, gable, hip, door, awning, drum, chimney, bush, sign }
}
const ball = (g, x, y, r, color) => {
  const l = g.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r * 1.15)
  l.addColorStop(0, tone(color, 0.5)); l.addColorStop(0.5, color); l.addColorStop(1, tone(color, -0.45))
  g.fillStyle = l; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill()
}

/* ── Homes: plaster and red roofs ──────────────────────── */
const COTTAGES = [
  (k) => { k.box(-8, 13, 0, 9, 0, 6, WALLS[0]); k.sidePanes(5, 3, 2, 1, 1, 3, 3, 2.6, 2.2); k.chimney(2.4, 6, 1, 8, 4.4, '#c98a6a'); k.saddle(-8, 13, 0, 9, 6, 5, ROOFS[0], WALLS[0]); k.pane(-6.4, 1.9, 2.6, 2.5, { lit: 1 }); k.door(-2.4, 2.2, 4, '#3f7f7a'); k.pane(1, 1.9, 2.6, 2.5); k.bush(-8.4, -1.2, 1.5); k.bush(4.6, -1.4, 1.7) },
  (k) => { k.box(-1, 7, 2, 7, 0, 5, WALLS[5]); k.saddle(-1, 7, 2, 7, 5, 3.6, ROOFS[2], WALLS[5]); k.pane(3, 1.7, 2, 2, { z: 2 }); k.box(-8, 8.6, 0, 9.5, 0, 6.6, WALLS[1]); k.gable(-8, 8.6, 0, 9.5, 6.6, 5.4, ROOFS[1], WALLS[1]); k.panes(-6.6, 2, 2, 1, 3.7, 0, 2.2, 2.6, { lit: 0.8 }); k.pane(-4.5, 7.4, 1.6, 1.9, { lit: 1 }); k.door(1.6, 1.8, 3.6, '#7a4a34', 2); k.bush(6.4, 0, 1.7, '#7aa83f') },
  (k) => { for (const [x, wall, roof] of [[-8.4, WALLS[3], ROOFS[3]], [-1.4, WALLS[2], ROOFS[0]]]) { k.box(x, 6.6, 0, 9, 0, 7, wall); k.gable(x, 6.6, 0, 9, 7, 4.6, roof, wall, 0.6); k.pane(x + 0.9, 4.3, 1.7, 1.8); k.pane(x + 3.8, 4.3, 1.7, 1.8); k.door(x + 1, 1.8, 3.3, x < -5 ? '#b5453a' : '#35618a'); k.pane(x + 3.8, 1, 1.7, 2, { lit: 0.9 }) } k.sidePanes(5.2, 3, 2.6, 1, 1, 3, 3, 2.4, 2.4) },
]
const TOWNHOUSES = [
  (k) => { for (const [x, w, h, wall, roof] of [[-8.6, 6, 13.6, WALLS[4], ROOFS[1]], [-2.6, 4.6, 16.4, WALLS[5], ROOFS[3]], [2, 5, 12.4, WALLS[2], ROOFS[2]]]) { k.box(x, w, 0, 9, 0, h, wall); k.gable(x, w, 0, 9, h, 3.8, roof, wall, 0.45); const n = w > 5.4 ? 2 : 1, dx = w / 2.1; k.panes(x + (n > 1 ? 1 : w / 2 - 0.95), 4.6, n, Math.floor((h - 5) / 3.4) + 1, dx, 3.4, 1.8, 2.1); k.door(x + w / 2 - 0.9, 1.8, 3.2, tone(roof, -0.35)) } k.sidePanes(7, 2.4, 2.4, 2, 3, 3.2, 3.4, 1.8, 1.9) },
  (k) => { k.box(-8.4, 14.6, 0, 9.5, 0, 14, WALLS[1]); k.sidePanes(6.2, 2, 2.4, 2, 3, 3.6, 4, 2, 2.2); k.chimney(3.8, 6, 1, 16, 5, '#c98a6a'); k.saddle(-8.4, 14.6, 0, 9.5, 14, 5.6, ROOFS[0], WALLS[1]); for (const x of [-6, -0.6]) { k.box(x, 3, 1.2, 2.4, 14.6, 2, WALLS[0]); k.gable(x, 3, 1.2, 2.4, 16.6, 1.5, ROOFS[1], WALLS[0], 0.3); k.pane(x + 0.8, 14.9, 1.4, 1.6, { z: 1.2, lit: 0.9 }) } k.panes(-7, 5.4, 4, 2, 3.5, 4, 2, 2.5); k.line([[-8.4, 4.4, -0.2], [6.2, 4.4, -0.2]], '#fff4dc', 0.8); k.door(-1.8, 2.2, 3.6, '#35618a'); k.panes(-7, 1, 1, 1, 4, 4, 3, 2.4, { lit: 0.9 }); k.pane(2.2, 1, 3, 2.4, { lit: 0.9 }) },
  (k) => { k.box(-4.6, 11, 0, 9.5, 0, 12.6, WALLS[0]); k.sidePanes(6.4, 2, 2.2, 2, 3, 3.6, 3.8, 2, 2.1); k.hip(-4.6, 11, 0, 9.5, 12.6, 4.6, ROOFS[1]); k.panes(-1.4, 5, 3, 2, 2.7, 3.8, 1.7, 2.4); k.door(-1.2, 2, 3.6, '#7a4a34'); k.panes(1.8, 1, 2, 1, 2.6, 0, 1.8, 2.4, { lit: 0.9 }); k.drum(-5.6, 1.4, 3.1, 0, 15.4, WALLS[2]); if (!k.night) { const [x, y] = [-5.6 + 1.4 * DX, FOOT - 15.4 - 0.7]; const l = k.g.createLinearGradient(x - 4, 0, x + 4, 0); l.addColorStop(0, tone(ROOFS[0], 0.22)); l.addColorStop(1, tone(ROOFS[0], -0.4)); k.g.fillStyle = l; k.g.beginPath(); k.g.moveTo(x, y - 6.6); k.g.lineTo(x + 3.9, y + 0.4); k.g.quadraticCurveTo(x, y + 2.4, x - 3.9, y + 0.4); k.g.fill() } k.panes(-6, 5, 1, 3, 3, 3.6, 1.6, 2.2, { lit: 0.8 }) },
]
const FLATS = [
  (k) => { // six floors, with a garden on the roof
    k.box(-8.6, 14.8, 0, 9.6, 0, 27, WALLS[0], '#d9c7a4'); k.sidePanes(6.2, 1.6, 2.4, 3, 6, 2.7, 4.2, 1.5, 2.2); k.box(-8.6, 14.8, 0, 9.6, 0, 3.6, '#c9785a')
    for (let r = 0; r < 5; r++) { k.panes(-7.4, 5.4 + r * 4.2, 4, 1, 3.5, 0, 2.2, 2.6, { frame: false }); k.face([[-8.2, 4.7 + r * 4.2, -1], [-1.2, 4.7 + r * 4.2, -1], [-1.2, 5.7 + r * 4.2, -1], [-8.2, 5.7 + r * 4.2, -1]], r % 2 ? '#e8927a' : '#7fb0b8') }
    k.panes(-7, 0.6, 2, 1, 4, 0, 3, 2.3, { lit: 1 }); k.door(1.6, 2.4, 3, '#35618a')
    k.box(1.6, 3.4, 4.6, 3, 27, 2.6, '#e8dcc2'); if (!k.night) for (const [x, z, r] of [[-6.4, 3, 1.5], [-4, 6, 1.9], [-1.6, 3.4, 1.3]]) { const [px, py] = at(x, 27, z); ball(k.g, px, py - r * 0.7, r, '#6da84a') }
  },
  (k) => { // steps back twice
    k.box(-8.8, 15, 0, 9.8, 0, 15, WALLS[2], '#7fae58'); k.sidePanes(6.2, 1.6, 2, 3, 3, 2.7, 4.2, 1.5, 2.3); k.panes(-7.6, 2, 4, 3, 3.7, 4.2, 2.2, 2.6, { frame: false })
    k.box(-6.6, 10.6, 1.8, 7, 15, 9, WALLS[0], '#7fae58'); k.panes(-5.6, 16.4, 3, 2, 3.3, 4.2, 2, 2.6, { z: 1.8, frame: false }); k.sidePanes(4, 3, 16.4, 2, 2, 2.8, 4.2, 1.5, 2.3)
    k.box(-4.4, 6.4, 3.4, 4.6, 24, 6, WALLS[1], ROOFS[2]); k.panes(-3.4, 25.4, 2, 1, 2.8, 0, 1.9, 2.8, { z: 3.4, frame: false, lit: 0.9 })
    if (!k.night) for (const [x, y, z, r] of [[-7.6, 15, 1, 1.1], [5, 15, 1.2, 1.3], [-5.6, 24, 2.6, 0.9]]) { const [px, py] = at(x, y, z); ball(k.g, px, py - r * 0.6, r, '#4f8f3e') }
  },
  (k) => { for (const [x, w, z, h, wall, roof] of [[-0.6, 7.4, 1.6, 30, WALLS[4], ROOFS[1]], [-8.8, 7.6, 0, 24, WALLS[5], ROOFS[0]]]) { k.box(x, w, z, 7.6, 0, h, wall); k.sidePanes(x + w, z + 1.4, 2.6, 2, Math.floor(h / 4.1), 3, 4.1, 1.6, 2.2); k.panes(x + 1, 5, 2, Math.floor((h - 5) / 4.1), 3.1, 4.1, 2.2, 2.6, { z, frame: false }); k.hip(x, w, z, 7.6, h, 3.8, roof, 0.5); k.door(x + 2.6, 2.2, 3.4, tone(roof, -0.3), z) } },
]

/* ── Shops: cloth, glass and signs ─────────────────────── */
const STORES = [
  (k) => { k.box(-8.4, 14, 0, 9, 0, 8.4, '#f3e6cf', '#cbb894'); k.sidePanes(5.6, 2.4, 2, 1, 1, 3, 3, 4, 3); k.pane(-7.2, 0.8, 5.4, 3.6, { lit: 1, glass: '#5fa3b5' }); k.pane(1, 0.8, 3.6, 3.6, { lit: 1, glass: '#5fa3b5' }); k.door(-1.2, 1.8, 3.8, '#a8433a'); k.awning(-8, 13.2, 4.6, '#e0524a'); k.sign(-5.2, 7, 7.6, 1.8, '#c8413c', -0.1) },
  (k) => { k.box(-8.2, 12.8, 1.6, 8, 0, 7, '#cfe6df', '#e9f3ea'); k.panes(-7.4, 0.8, 4, 1, 3, 0, 2.4, 5, { z: 1.6, glass: '#6cb3bd', lit: 1 }); k.box(-8.8, 14, 0.8, 9, 7, 1.2, '#2f8f8a', '#48aaa2'); if (!k.night) for (const [x, c] of [[-5.6, '#ffc94d'], [0.4, '#f2766b'], [5.4, '#ffc94d']]) { const [px, py] = at(x, 0, -2.2); k.g.fillStyle = '#6a5648'; k.g.fillRect(px - 0.2, py - 3, 0.5, 3); k.g.fillStyle = c; k.g.beginPath(); k.g.ellipse(px, py - 3, 2.3, 1.3, 0, Math.PI, 0); k.g.fill(); k.g.fillStyle = tone(c, -0.3); k.g.fillRect(px - 2.3, py - 3.1, 4.6, 0.5) } },
  (k) => { for (const [x, z, c] of [[-1.6, 4.4, '#3f8fb5'], [-8.6, 3.6, '#e2a03a'], [-3.6, 0, '#d8534a']]) { k.box(x + 0.6, 7, z, 4, 0, 2.2, '#b98a5a', '#8fbf5a'); if (!k.night) for (let i = 0; i < 4; i++) { const [px, py] = at(x + 1.6 + i * 1.6, 2.4, z + 1.4); ball(k.g, px, py - 0.4, 0.8, ['#e4573d', '#f3b53a', '#7ab648', '#d6463c'][i]) } k.pane(x + 1, 2.3, 6, 1.2, { z, frame: false, glass: 'rgba(0,0,0,0)', lit: 1 }); k.awning(x, 8.2, 5, c, z + 2.6, 3.6) } },
]
const ARCADES = [
  (k) => { k.box(-8.8, 14.8, 0, 9.6, 0, 15, '#f6dcb8', '#d8bd94'); k.sidePanes(6, 2, 6, 2, 2, 3.6, 4.4, 2.2, 3); for (let r = 0; r < 2; r++) k.panes(-7.6, 6.6 + r * 4.4, 3, 1, 4.4, 0, 3.4, 3.2, { glass: '#4f94ab', lit: 0.8 }); k.panes(-7.8, 0.6, 3, 1, 4.6, 0, 3.8, 3.8, { lit: 1, glass: '#5fa3b5' }); k.awning(-8.4, 14, 4.4, '#2f9a8c'); k.box(-5, 8, 3, 0.8, 15, 3.4, '#c8413c'); k.sign(-4.6, 15.6, 7.2, 2.4, '#e0524a', 2.9) },
  (k) => { // a cinema
    k.box(-8.6, 14.2, 0, 9.6, 0, 13, '#7a4a6e', '#9b688c'); k.sidePanes(5.6, 2, 5, 2, 1, 3.6, 4, 2, 4); k.face([[-7.6, 6, -0.1], [-7.6, 12, -0.1], [4.6, 12, -0.1], [4.6, 6, -0.1]], '#f4e3c6'); if (!k.night) { const [x, y] = at(-5.6, 6.6); k.g.fillStyle = '#e0524a'; k.g.beginPath(); k.g.arc(x + 1.8, y - 2.4, 1.9, 0, 7); k.g.fill(); k.g.fillStyle = '#35618a'; k.g.fillRect(x + 4.6, y - 3.8, 4.8, 1.1); k.g.fillRect(x + 4.6, y - 2, 3.4, 1.1) }
    k.box(-9.2, 15.2, -1.8, 2, 4, 1.8, '#e8b13f'); if (k.night) { const [x, y] = at(-9, 4.4, -1.8); for (let i = 0; i < 8; i++) { k.g.fillStyle = i % 2 ? '#fff2b8' : '#ffc34d'; k.g.beginPath(); k.g.arc(x + 1 + i * 1.95, y - 0.5, 0.62, 0, 7); k.g.fill() } } k.panes(-7.4, 0.5, 3, 1, 4.4, 0, 3.4, 3, { lit: 1, glass: '#c98b4a' }); k.box(-9.4, 2, -0.6, 1.4, 6.4, 12, '#e0524a'); if (k.night) { const [x, y] = at(-9, 7, -0.6); k.g.fillStyle = '#ff7a86'; k.g.fillRect(x, y - 10.8, 1.2, 10.6) } },
  (k) => { k.box(-8.6, 14.4, 0, 9.6, 0, 16, '#5fa6b8', '#cfe5e4'); k.face([[-8.6, 0, 0], [-8.6, 16, 0], [-2, 16, 0], [-6, 0, 0]], 'rgba(255,255,255,0.28)'); for (let r = 1; r < 5; r++) k.line([[-8.6, r * 3.4, 0], [5.8, r * 3.4, 0], [5.8, r * 3.4, 9.6]], 'rgba(240,252,250,0.7)', 0.5); for (let c = 1; c < 5; c++) k.line([[-8.6 + c * 2.88, 0, 0], [-8.6 + c * 2.88, 16, 0]], 'rgba(240,252,250,0.5)', 0.4); if (k.night) k.panes(-8.2, 0.5, 5, 5, 2.88, 3.4, 2.2, 2.5, { lit: 0.6, light: '#ffe0a0' }); k.box(-8.9, 15, -0.3, 10.2, 16, 1.1, '#f3efe2'); k.awning(-3.4, 5, 3.8, '#f0a63c') },
]
const glassTower = (k, x, w, z, d, h, glass, floor = 2.7) => {
  k.box(x, w, z, d, 0, h, glass, tone(glass, 0.5))
  k.face([[x, h * 0.2, z], [x, h * 0.86, z], [x + w, h, z], [x + w, h * 0.55, z]], 'rgba(255,255,255,0.22)')
  k.face([[x, h * 0.05, z], [x, h * 0.13, z], [x + w, h * 0.44, z], [x + w, h * 0.36, z]], 'rgba(255,255,255,0.2)')
  for (let y = floor; y < h; y += floor) k.line([[x, y, z], [x + w, y, z], [x + w, y, z + d]], 'rgba(232,248,250,0.42)', 0.36)
  if (k.night) for (let y = 0.5; y < h - 2; y += floor) for (let i = 0; i < Math.floor(w / 2); i++) k.pane(x + 0.4 + i * 2, y, 1.6, floor - 0.8, { z, lit: 0.45, light: i % 3 ? '#ffe2a4' : '#cfeaff' })
}
const TOWERS = [
  (k) => { k.box(-8.8, 15, 0, 9.8, 0, 5, '#efe4cf'); k.panes(-7.8, 0.6, 4, 1, 3.6, 0, 2.8, 3.4, { lit: 1, glass: '#5fa3b5' }); glassTower(k, -6.8, 11, 1.4, 7.4, 34, '#4b9cb4'); k.box(-5, 7, 3, 4, 34, 2.4, '#e4f0ee'); k.line([[1, 36, 5], [1, 43, 5]], '#e9f3f2', 0.8); if (k.night) { const [x, y] = at(1, 43, 5); k.g.fillStyle = '#ff5b45'; k.g.beginPath(); k.g.arc(x, y, 0.9, 0, 7); k.g.fill() } },
  (k) => { // the hotel
    k.box(-8.4, 14, 0, 9.4, 0, 27, '#f7e3c8', '#e9d2ae'); k.sidePanes(5.6, 1.6, 6, 3, 5, 2.6, 4, 1.5, 2.2); k.panes(-7.2, 6.4, 4, 5, 3.3, 4, 1.9, 2.6, { lit: 0.7 }); k.panes(-7.4, 0.6, 3, 1, 4.4, 0, 3.4, 3.6, { lit: 1, glass: '#5fa3b5' }); k.awning(-3.6, 5, 4.6, '#c8413c'); k.box(-8.8, 14.8, -0.4, 10, 27, 1.2, '#d08a5a', '#f2e2c8'); k.face([[-6.6, 28.3, 2.4], [2, 28.3, 2.4], [2, 28.3, 7], [-6.6, 28.3, 7]], '#4cc0cf'); k.box(5.2, 1.8, -1.4, 1.2, 9, 17, '#2f6f9c'); if (k.night) { const [x, y] = at(5.6, 9.6, -1.4); k.g.fillStyle = '#8fe0ff'; k.g.fillRect(x, y - 15.6, 1, 15.4) } },
  (k) => { glassTower(k, -1.6, 8, 2.4, 7, 38, '#6d86b8'); k.box(-1.8, 8.4, 2.2, 7.4, 38, 1.2, '#eef0f2'); glassTower(k, -8.8, 8, 0, 8, 25, '#4fae9f'); k.box(-9, 8.4, -0.2, 8.4, 25, 1, '#eef0f2', '#7fae58'); k.box(-9, 15.6, -0.4, 1, 0, 4, '#e8dcc6'); k.panes(-8, 0.5, 4, 1, 3.8, 0, 2.9, 2.8, { z: -0.4, lit: 1, glass: '#5fa3b5' }) },
]

/* ── Industry: brick, steel and chimneys ───────────────── */
const BRICK = '#c07350', STEEL = '#8fa7b3'
const teeth = (k, x, w, n, z, d, y, h, roof) => { const each = w / n; for (let i = 0; i < n; i++) { const a = x + i * each, b = a + each; k.face([[a, y, z], [a, y + h, z], [b, y, z]], tone(roof, 0.08)); k.face([[a, y + h, z], [a, y + h, z + d], [b, y, z + d], [b, y, z]], i % 2 ? tone(roof, -0.16) : tone(roof, -0.1)); k.line([[a, y + h, z], [a, y + h, z + d]], '#e9f6f7', 0.8) } }
const shutter = (k, x, w, h, z = 0) => { if (k.night) { k.pane(x, h + 0.3, w, 0.8, { z, lit: 1 }); return } k.face([[x, 0, z], [x, h, z], [x + w, h, z], [x + w, 0, z]], '#5b6672'); for (let y = 1; y < h; y += 1.1) k.line([[x, y, z], [x + w, y, z]], '#8b97a3', 0.35) }
const crates = (k, x, z) => { for (const [dx, dz, y] of [[0, 1.4, 0], [2, 0, 0], [0.6, 0.6, 2]]) k.box(x + dx, 1.9, z + dz, 1.8, y, 1.9, '#c99a5c') }
const SHEDS = [
  (k) => { k.box(-8.6, 14, 0, 9, 0, 6, BRICK); teeth(k, -8.6, 14, 3, 0, 9, 6, 3.6, STEEL); shutter(k, -7.4, 4.4, 4.2); k.panes(-1.8, 2.2, 3, 1, 2.3, 0, 1.6, 2, { lit: 0.8 }); crates(k, 2.4, -3) },
  (k) => { k.box(-8.4, 13.6, 0, 9.6, 0, 6.4, '#6d9aa8'); for (let i = 1; i < 9; i++) k.line([[-8.4 + i * 1.5, 0, 0], [-8.4 + i * 1.5, 6.4, 0]], 'rgba(40,60,90,0.22)', 0.4); k.saddle(-8.4, 13.6, 0, 9.6, 6.4, 4, '#dfe7ea', '#6d9aa8'); shutter(k, -5.6, 5, 4.6); k.pane(1.4, 2.6, 2.2, 1.7); crates(k, 1.6, -3.4) },
  (k) => { k.drum(3.4, 5, 3.4, 0, 14, '#e6e2d6'); k.drum(-3.6, 5.6, 3.4, 0, 16, '#e6e2d6'); k.box(-8.6, 6, 0, 5, 0, 5, BRICK); k.saddle(-8.6, 6, 0, 5, 5, 2.4, STEEL, BRICK, 0.5); k.pane(-7.4, 1.6, 1.8, 2, { lit: 0.9 }); k.door(-4.8, 1.6, 3.2, '#4f5a66'); k.line([[-3.6, 16, 5.6], [3.4, 14, 5]], '#8b97a3', 0.9) },
]
const MILLS = [
  (k) => { k.chimney(3.4, 7, 1.8, 0, 26); k.box(-8.8, 14.6, 0, 9.6, 0, 9.4, BRICK); teeth(k, -8.8, 14.6, 3, 0, 9.6, 9.4, 4, STEEL); k.panes(-7.6, 5, 5, 1, 2.8, 0, 1.8, 2.8, { lit: 0.85 }); shutter(k, -7.2, 4, 3.8); k.panes(-1.8, 1, 3, 1, 2.6, 0, 1.8, 2.2, { lit: 0.8 }) },
  (k) => { k.drum(3.6, 7, 3.8, 0, 12, '#e9e3d2'); k.drum(-5.2, 7.4, 3.8, 0, 12, '#e9e3d2'); k.drum(-0.8, 2.6, 4, 0, 10, '#f0a85a'); k.line([[-5.2, 12.6, 7.4], [3.6, 12.6, 7]], '#7d8a96', 1); k.line([[-0.8, 10.4, 2.6], [-0.8, 12.6, 7]], '#7d8a96', 1); k.box(4, 3.4, 0, 3, 0, 4.4, BRICK); k.pane(4.8, 1.8, 1.6, 1.6, { lit: 1 }); k.chimney(7, 7, 1, 0, 20, '#d9d2c4') },
  (k) => { k.chimney(-6.4, 7, 1.6, 0, 24); k.box(-4, 9.6, 2, 7.6, 0, 11, '#d6a35c'); k.saddle(-4, 9.6, 2, 7.6, 11, 3.4, STEEL, '#d6a35c'); k.panes(-2.8, 6.4, 3, 1, 3, 0, 2, 2.6, { z: 2, lit: 0.8 }); k.box(-8.8, 8.4, 0, 5, 0, 6, BRICK); k.panes(-7.8, 2, 3, 1, 2.5, 0, 1.6, 2.4, { lit: 0.8 }); shutter(k, 0.8, 3.8, 4.4, 2); crates(k, 2, -2.6) },
]
const PLANTS = [
  (k) => { k.chimney(-1, 8, 2, 0, 34); k.chimney(4.6, 8, 2, 0, 30); k.box(-8.8, 15, 0, 9.8, 0, 14, BRICK); teeth(k, -8.8, 15, 4, 0, 9.8, 14, 4.2, STEEL); for (let r = 0; r < 2; r++) k.panes(-7.8, 4.8 + r * 4.4, 5, 1, 2.9, 0, 1.9, 3, { lit: 0.85 }); shutter(k, -7.4, 4.4, 3.8); shutter(k, -1, 4.4, 3.8); k.line([[-8.8, 13.4, -0.1], [6.2, 13.4, -0.1]], '#e8c3a0', 0.9) },
  (k) => { // the cooling tower
    if (!k.night) { const [x, y] = at(1.8, 0, 5), l = k.g.createLinearGradient(x - 7, 0, x + 7, 0); l.addColorStop(0, '#efe9dc'); l.addColorStop(0.3, '#fdf9ee'); l.addColorStop(1, '#8a88a0'); k.g.fillStyle = l; k.g.beginPath(); k.g.moveTo(x - 6.8, y); k.g.quadraticCurveTo(x - 3.6, y - 14, x - 5, y - 24); k.g.lineTo(x + 5, y - 24); k.g.quadraticCurveTo(x + 3.6, y - 14, x + 6.8, y); k.g.quadraticCurveTo(x, y + 4, x - 6.8, y); k.g.fill(); k.g.fillStyle = '#7f7d92'; k.g.beginPath(); k.g.ellipse(x, y - 24, 5, 1.7, 0, 0, 7); k.g.fill(); k.g.fillStyle = '#d8534a'; k.g.fillRect(x - 4.5, y - 21.4, 9, 1.2) }
    k.box(-8.8, 7, 0, 8, 0, 12, BRICK); k.panes(-7.8, 2, 2, 3, 3, 3.3, 2, 2, { lit: 0.8 }); k.box(-8.8, 7, 0, 8, 12, 1, '#d9d2c4'); k.box(-0.6, 7, -0.6, 2.6, 0, 4.2, STEEL); shutter(k, 0.6, 3.6, 3.2, -0.6)
  },
  (k) => { // a brewery with copper kettles
    k.chimney(5, 8, 1.7, 0, 32); k.box(-8.8, 15, 0, 9.8, 0, 16, '#d9a066', '#b98452'); k.sidePanes(6.2, 2, 3, 2, 3, 3.6, 4.4, 2, 2.8); k.face([[-7.8, 0.8, -0.1], [-7.8, 9.6, -0.1], [2, 9.6, -0.1], [2, 0.8, -0.1]], '#5b7f8c'); if (!k.night) for (const x of [-6.6, -2.4]) { const [px, py] = at(x + 1.9, 0.9); ball(k.g, px, py - 3, 2.4, '#e08a4a'); k.g.fillStyle = '#b8622e'; k.g.fillRect(px - 0.5, py - 8.2, 1, 3.6) } else k.panes(-7.6, 1, 4, 3, 2.5, 3, 2, 2.4, { lit: 0.95 }); k.panes(-7.6, 11, 4, 1, 3.4, 0, 2.2, 3, { lit: 0.7 }); k.door(3.2, 2.2, 4, '#5a3a2a'); k.hip(-8.8, 15, 0, 9.8, 16, 4, ROOFS[3], 0.5)
  },
]

const TOWN = { [HOMES]: [COTTAGES, TOWNHOUSES, FLATS], [SHOPS]: [STORES, ARCADES, TOWERS], [WORKS]: [SHEDS, MILLS, PLANTS] }
export const HIGH = { [HOMES]: [9, 16, 27], [SHOPS]: [8, 15, 33], [WORKS]: [8, 13, 20] }
export const SMOKE = [[[], [], []], [[[3.4, 7, 26]], [[7, 7, 20]], [[-6.4, 7, 24]]], [[[-1, 8, 34], [4.6, 8, 30]], [[1.8, 5, 25]], [[5, 8, 32]]]].map((stage) => stage.map((list) => list.map(([x, z, y]) => at(x, y, z))))
export const drawHouse = (g, kind, stage, which, night) => TOWN[kind][stage - 2][which](kit(g, night))

/* ── The ground under them ─────────────────────────────── */
const SIGNS = { [HOMES]: '#4f9f56', [SHOPS]: '#3b86b8', [WORKS]: '#d99426' }
const mark = (g, kind, x, y, k) => { // a house, a bag, a factory
  g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = '#fff'; g.beginPath()
  if (kind === HOMES) { g.moveTo(0, -3); g.lineTo(3.2, -0.2); g.lineTo(2.2, -0.2); g.lineTo(2.2, 2.6); g.lineTo(-2.2, 2.6); g.lineTo(-2.2, -0.2); g.lineTo(-3.2, -0.2) }
  else if (kind === SHOPS) { g.moveTo(-2.4, -1); g.lineTo(2.4, -1); g.lineTo(2.9, 2.8); g.lineTo(-2.9, 2.8) }
  else { g.moveTo(-3, 2.6); g.lineTo(-3, -2.8); g.lineTo(-1.8, -2.8); g.lineTo(-1.6, 0.2); g.lineTo(0.8, -1.4); g.lineTo(0.8, 0.2); g.lineTo(3, -1.4); g.lineTo(3, 2.6) }
  g.fill()
  if (kind === SHOPS) { g.strokeStyle = '#fff'; g.lineWidth = 0.8; g.beginPath(); g.arc(0, -1, 1.4, Math.PI, 0); g.stroke() }
  g.restore()
}
export function drawYard(g, kind, n = 1) {
  const any = seeded(n * 31 + kind), base = { [HOMES]: '#a9cd74', [SHOPS]: '#ead9bd', [WORKS]: '#cfc6b8' }[kind]
  g.fillStyle = tone(base, -0.2); g.beginPath(); g.roundRect(-9.6, -9.4, 19.2, 19.2, 2.2); g.fill()
  g.fillStyle = base; g.beginPath(); g.roundRect(-9.6, -9.6, 19.2, 18.9, 2.2); g.fill()
  if (kind === HOMES) { for (let i = 0; i < 10; i++) { g.fillStyle = i % 3 ? 'rgba(74,122,48,0.35)' : 'rgba(255,250,200,0.5)'; g.fillRect(any() * 17 - 8.5, any() * 17 - 8.5, 0.9, 0.7) } g.fillStyle = '#ecdcba'; g.fillRect(-2.2, 6.5, 2, 3) } else {
    g.strokeStyle = tone(base, -0.14); g.lineWidth = 0.35; g.beginPath(); for (let i = -8; i <= 8; i += 3.2) { g.moveTo(i, -9.4); g.lineTo(i, 9.2); g.moveTo(-9.4, i); g.lineTo(9.4, i) } g.stroke()
  }
}
export function drawLot(g, kind) {
  g.fillStyle = '#b28a57'; g.beginPath(); g.roundRect(-9.3, -9.2, 18.6, 18.8, 2.4); g.fill()
  g.fillStyle = '#d8b27a'; g.beginPath(); g.roundRect(-9.3, -9.3, 18.6, 18.2, 2.4); g.fill()
  const any = seeded(kind * 17)
  for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? 'rgba(120,82,40,0.3)' : 'rgba(255,240,205,0.5)'; g.beginPath(); g.ellipse(any() * 16 - 8, any() * 16 - 8, 0.4 + any(), 0.3 + any() * 0.5, 0, 0, 7); g.fill() }
  g.strokeStyle = '#fff3d4'; g.lineWidth = 0.6; g.strokeRect(-7.4, -7.2, 14.8, 14)
  for (const [x, y] of [[-7.4, -7.2], [7.4, -7.2], [-7.4, 6.8], [7.4, 6.8]]) { g.fillStyle = '#8a5a34'; g.fillRect(x - 0.6, y - 2.4, 1.2, 3); g.fillStyle = '#e8573f'; g.fillRect(x - 0.6, y - 2.4, 1.2, 0.9) }
  g.fillStyle = '#6a4a30'; g.fillRect(-0.5, 0, 1, 5.6)
  g.fillStyle = tone(SIGNS[kind], -0.4); g.beginPath(); g.roundRect(-5, -5.6, 10, 8.4, 1.4); g.fill()
  g.fillStyle = SIGNS[kind]; g.beginPath(); g.roundRect(-5, -6.1, 10, 8.4, 1.4); g.fill()
  mark(g, kind, 0, -1.9, 1)
}
export function drawRubble(g) {
  const any = seeded(41)
  g.fillStyle = 'rgba(70,52,44,0.45)'; g.beginPath(); g.ellipse(0, 3, 9.4, 6.4, 0, 0, 7); g.fill()
  for (let i = 0; i < 26; i++) {
    const a = any() * 7, d = Math.sqrt(any()) * 7.6, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.62 + 2.4, r = 1 + any() * 1.8, c = ['#c98f74', '#d9cdbb', '#a9674c', '#8f8a92'][i % 4]
    g.save(); g.translate(x, y - (7.6 - d) * 0.5); g.rotate(any() * 3); g.fillStyle = tone(c, -0.35); g.fillRect(-r, -r * 0.6 + 0.6, r * 2, r * 1.2); g.fillStyle = tone(c, 0.12); g.fillRect(-r, -r * 0.6, r * 2, r * 1.1); g.restore()
  }
  g.strokeStyle = '#6a4a34'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(-5, 1); g.lineTo(-1, -5.4); g.moveTo(2, 0); g.lineTo(6, -3.6); g.stroke()
}

/* ── Green things, and the wind turbine ────────────────── */
const crown = (g, x, y, r, color, any) => { for (let i = 0; i < 6; i++) { const a = i * 1.1 + any() * 0.6; ball(g, x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.36, r * 0.66, color) } ball(g, x - r * 0.2, y - r * 0.32, r * 0.62, tone2(color)) }
const tone2 = (hex) => `#${rgb(hex).map((v, i) => Math.round(v + ([255, 246, 170][i] - v) * 0.18).toString(16).padStart(2, '0')).join('')}`
const GREENS = ['#7dab42', '#5f9a47', '#94b548', '#4f8a4c']
export function drawTree(g, i) {
  const any = seeded(i * 97 + 5), kind = i % 8
  const lone = (x, y, r, color) => { g.fillStyle = 'rgba(52,66,36,0.32)'; g.beginPath(); g.ellipse(x + r * 0.7, y + 0.2, r * 1.15, r * 0.42, 0, 0, 7); g.fill(); g.fillStyle = '#7a5636'; g.fillRect(x - r * 0.14, y - r * 0.9, r * 0.28, r * 0.95); crown(g, x, y - r * 1.35, r, color, any) }
  const cypress = (x, y, h) => { g.fillStyle = 'rgba(52,66,36,0.32)'; g.beginPath(); g.ellipse(x + 2, y + 0.1, 3, 1, 0, 0, 7); g.fill(); const l = g.createLinearGradient(x - 2, 0, x + 2, 0); l.addColorStop(0, '#7aa24a'); l.addColorStop(0.5, '#4d7d3f'); l.addColorStop(1, '#2d5538'); g.fillStyle = l; g.beginPath(); g.moveTo(x, y - h); g.quadraticCurveTo(x + 2.6, y - h * 0.4, x + 1.4, y); g.lineTo(x - 1.4, y); g.quadraticCurveTo(x - 2.6, y - h * 0.4, x, y - h); g.fill() }
  if (kind < 3) lone(any() * 4 - 2, 4 + any() * 3, 4.2 + any() * 1.2, GREENS[i % 4])
  else if (kind < 5) { lone(-4, 1.5, 3.2, GREENS[(i + 1) % 4]); lone(3.6, 6, 3.8, GREENS[i % 4]) }
  else if (kind === 5) { cypress(-3.4, 3, 12); cypress(1, 6.4, 13.6); cypress(5, 2.6, 10.4) }
  else if (kind === 6) lone(0, 6, 4, '#f0a9b4') // in blossom
  else { for (const [x, y, r] of [[-5, 4, 1.8], [-2, 6.4, 2.1], [2.4, 4.8, 1.7]]) { g.fillStyle = 'rgba(52,66,36,0.3)'; g.beginPath(); g.ellipse(x + 1, y + 0.4, r * 1.2, r * 0.5, 0, 0, 7); g.fill(); ball(g, x, y - r * 0.7, r, GREENS[(i + r * 10) % 4 | 0]) } }
}

export const HUB = [0, -21]
export function drawTurbine(g) {
  g.fillStyle = 'rgba(52,66,36,0.3)'; g.beginPath(); g.ellipse(2.4, 7.2, 6.4, 1.8, 0, 0, 7); g.fill()
  g.fillStyle = '#c9c2b2'; g.beginPath(); g.ellipse(0, 6.8, 4, 1.7, 0, 0, 7); g.fill(); g.fillStyle = '#e9e3d5'; g.beginPath(); g.ellipse(0, 6.2, 4, 1.7, 0, 0, 7); g.fill()
  const l = g.createLinearGradient(-1.6, 0, 1.6, 0); l.addColorStop(0, '#ffffff'); l.addColorStop(0.45, '#eef1f2'); l.addColorStop(1, '#9aa5b8')
  g.fillStyle = l; g.beginPath(); g.moveTo(-0.7, HUB[1]); g.lineTo(-1.5, 6.2); g.lineTo(1.5, 6.2); g.lineTo(0.7, HUB[1]); g.fill()
  g.fillStyle = '#e8573f'; g.fillRect(-1.32, 1, 2.64, 1.5)
  g.fillStyle = '#d5dbe2'; g.beginPath(); g.roundRect(-1.3, HUB[1] - 1.2, 3.4, 2.4, 1.1); g.fill()
}
export function drawBlades(g, turn) {
  for (let i = 0; i < 3; i++) {
    g.save(); g.translate(...HUB); g.rotate(turn + (i * Math.PI * 2) / 3)
    g.fillStyle = '#aab4c2'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(1.9, -3.6, 0.3, -11.6); g.lineTo(0, 0); g.fill()
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-0.5, 0); g.quadraticCurveTo(1.3, -3.6, 0.3, -11.6); g.quadraticCurveTo(-0.5, -5, -0.5, 0); g.fill()
    g.restore()
  }
  g.fillStyle = '#e8573f'; g.beginPath(); g.arc(...HUB, 1.05, 0, 7); g.fill()
}
