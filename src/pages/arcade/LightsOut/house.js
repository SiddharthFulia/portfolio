// The street of Lights Out at night: a house whose windows are the lights. Four
// by four is a brick house with a gable, five by five has a mansard roof, six by
// six is a block with a cornice.
//
//   places(w, h, n)          where everything stands, in CSS pixels of the stage
//   paintSky(g, plan)        the night over the town
//   paintStars(g, plan)      what one sees of it once the lights are out
//   paintTown(g, plan)       the houses behind, the street, the gate pier
//   paintHouse(g, plan)      the house with every window dark
//   paintWindow(g, i, c)     window i of a cell of c pixels, with its light on
//   paintMoon, paintCat      two small pictures of their own
import { glow, seeded } from '../../../components/arcade/canvasArt'
import { paintDark, paintRoom } from './rooms'

const clamp = (v, least, most) => Math.max(least, Math.min(most, v))
const mix = (g, x0, y0, x1, y1, ...stops) => { const t = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([at, c]) => t.addColorStop(at, c)); return t }
const at = (g, x, y, w, h, c, r = 0) => { g.fillStyle = c; g.beginPath(); if (r) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill() }

const STYLES = {
  4: { wall: '#7a4338', dark: '#4b2529', trim: '#e2d2ad', low: '#9c8a6b', high: 0.235 },
  5: { wall: '#3f7371', trim: '#efe3c6', low: '#a3977c', high: 0.2 },
  6: { wall: '#56678c', trim: '#eadfc8', low: '#9d9584', high: 0.125 },
}

// The opening of a window inside its cell.
export const pane = (c) => ({ x: c * 0.19, y: c * 0.105, w: c * 0.62, h: c * 0.735 })

export function places(w, h, n) {
  const wide = w > h * 1.1, style = STYLES[n], foot = wide ? 0.05 : 0.022
  const pw = wide ? clamp(w * 0.26, 196, 330) : w, ph = wide ? h : clamp(h * 0.225, 130, 156), street = wide ? clamp(h * 0.04, 6, 30) : 0
  const ground = wide ? h - street : h - ph, room = wide ? w - pw - clamp(w * 0.03, 8, 40) : w
  // Over the roof there is sky for the cat, unless the windows need the room.
  const fits = (sky) => Math.floor(Math.min((ground - clamp(h * 0.02, 4, 18)) / (1 + style.high + sky + foot), (room - (wide ? 24 : 20)) / 1.07)), s = Math.max(fits(0.08), Math.min(44 * n, fits(0)))
  const side = s * 0.035, x = (room - s) / 2, y = ground - s * (1 + foot), top = y - s * 0.012
  const u = s / 600, roof = s * style.high - s * 0.012, size = clamp(s * 0.085, 24, 52)
  const cat = { x: x + s * { 4: 0.5, 5: 0.66, 6: 0.72 }[n], y: top - { 4: roof * 0.97 + 5 * u, 5: roof * 0.97, 6: 30 * u }[n] + 1, s: size }, r = clamp(Math.min(w * 0.085, h * 0.057), 22, 46)
  return {
    w, h, n, wide, style, s, c: s / n, ground, top,
    grid: { x, y }, wall: { x: x - side, w: s + side * 2, h: ground - top }, roof,
    panel: wide ? { x: w - pw - clamp(w * 0.012, 4, 14), y: 0, w: pw, h: ground } : { x: 0, y: ground, w, h: ph },
    cat,
    moon: { x: cat.x - r * 0.45, y: cat.y - r * 0.3, r }, // it rises behind the cat
  }
}

export function paintSky(g, { w, h, ground }) {
  g.fillStyle = mix(g, 0, 0, 0, ground, [0, '#0b1433'], [0.45, '#1a2c5c'], [0.8, '#3a4c84'], [1, '#6a6a94']); g.fillRect(0, 0, w, h)
  const next = seeded(23)
  for (let i = 0; i < 16; i++) { const x = next() * w, y = ground * (0.1 + next() * 0.65), l = w * (0.08 + next() * 0.14); for (let j = 0; j < 6; j++) { g.fillStyle = 'rgba(110,130,190,0.07)'; g.beginPath(); g.ellipse(x + (next() - 0.5) * l * 1.6, y + (next() - 0.5) * 6, l * (0.4 + next() * 0.5), l * (0.045 + next() * 0.05), 0, 0, 7); g.fill() } }
}

export function paintStars(g, { w, ground }) {
  const next = seeded(77), area = w * ground
  g.fillStyle = mix(g, 0, 0, 0, ground, [0, 'rgba(4,8,30,0.72)'], [0.7, 'rgba(8,14,44,0.34)'], [1, 'rgba(8,14,44,0)']); g.fillRect(0, 0, w, ground)
  for (let i = 0; i < 46; i++) { const t = next(); glow(g, w * t, ground * (0.62 - t * 0.56) + (next() - 0.5) * ground * 0.2, 30 + next() * 70, '#8fa6ff', 0.09) } // the Milky Way
  for (let i = 0, n = clamp(area / 1500, 90, 460); i < n; i++) {
    const t = next(), band = next() < 0.42, x = w * t, y = band ? ground * (0.62 - t * 0.56) + (next() - 0.5) * ground * 0.24 : next() * ground * 0.92, big = next()
    g.globalAlpha = 0.4 + next() * 0.6; g.fillStyle = ['#ffffff', '#dbe4ff', '#ffe9c6'][Math.floor(next() * 3)]
    if (big > 0.955) { glow(g, x, y, 9, '#cfdcff', 0.8); g.fillRect(x - 5, y - 0.4, 10, 0.8); g.fillRect(x - 0.4, y - 5, 0.8, 10) }
    g.beginPath(); g.arc(x, y, big > 0.955 ? 1.7 : big > 0.7 ? 1.1 : 0.7, 0, 7); g.fill()
  }
  g.globalAlpha = 1
}

export function paintMoon(g, r) {
  const m = r * 2.6; glow(g, m, m, m, '#cfdcff', 0.55); glow(g, m, m, r * 1.7, '#fff6da', 0.7)
  const face = g.createRadialGradient(m - r * 0.35, m - r * 0.35, r * 0.1, m, m, r); face.addColorStop(0, '#fffdf2'); face.addColorStop(0.7, '#f6ecca'); face.addColorStop(1, '#d9cba0')
  g.beginPath(); g.arc(m, m, r, 0, 7); g.fillStyle = face; g.fill(); g.save(); g.clip()
  for (const [x, y, s] of [[-0.3, -0.25, 0.3], [0.2, -0.42, 0.2], [0.34, 0.1, 0.25], [-0.12, 0.38, 0.22], [-0.52, 0.2, 0.14], [0.1, 0.02, 0.11]]) { g.fillStyle = 'rgba(176,164,124,0.42)'; g.beginPath(); g.ellipse(m + x * r, m + y * r, s * r, s * r * 0.86, 0, 0, 7); g.fill() }
  g.restore()
}

// The houses behind. Their windows are a list, so that a sheet of its own can
// light them and let them go out too.
export function town({ w, h, ground, wide }) {
  const next = seeded(58), houses = [], windows = [], u = wide ? h / 776 : 0.62
  for (const [tone, tall, lit] of [['#263768', 0.5, 0.05], ['#182650', 0.36, 0.2]]) for (let x = -30 * u; x < w + 20;) {
    const bw = (84 + next() * 70) * u, bh = ground * tall * (0.72 + next() * 0.55), y = ground - bh, roof = next() > 0.35 ? bw * (0.26 + next() * 0.3) : 0
    houses.push({ x, y, w: bw, roof, tone, stack: next() > 0.4 ? next() * 0.5 + 0.18 : 0 })
    for (let wy = y + 12 * u; wy < ground - 20 * u; wy += 26 * u) for (let wx = x + 11 * u; wx < x + bw - 16 * u; wx += 20 * u) windows.push({ x: wx, y: wy, w: 8 * u, h: 12 * u, on: next() < lit, c: next() > 0.5 ? '#ffc868' : '#ffae58' })
    x += bw * (0.94 + next() * 0.14)
  }
  return { houses, windows, u }
}

export function paintTownLights(g, plan) {
  const { panel: p, ground, wide } = plan
  for (const o of town(plan).windows) if (o.on && !(wide && (o.x + o.w > p.x - 14 || o.y > ground - 0.1 * plan.h))) { glow(g, o.x + o.w / 2, o.y + o.h / 2, o.h * 1.7, o.c, 0.34); at(g, o.x, o.y, o.w, o.h, o.c) }
}

export function paintTown(g, plan) {
  const { w, h, ground, wide, panel } = plan, { houses, windows, u } = town(plan)
  for (const o of houses) {
    g.fillStyle = mix(g, 0, o.y - o.roof, 0, ground, [0, o.tone], [1, '#121c3e'])
    if (o.stack) g.fillRect(o.x + o.w * o.stack, o.y - o.roof - 16 * u, 12 * u, o.roof + 20 * u)
    g.beginPath(); g.moveTo(o.x, ground); g.lineTo(o.x, o.y); g.lineTo(o.x + o.w / 2, o.y - o.roof); g.lineTo(o.x + o.w, o.y); g.lineTo(o.x + o.w, ground); g.fill()
    g.strokeStyle = 'rgba(150,175,240,0.2)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(o.x + o.w / 2, o.y - o.roof); g.lineTo(o.x + o.w, o.y); g.stroke()
  }
  for (const o of windows) at(g, o.x, o.y, o.w, o.h, 'rgba(8,14,36,0.6)')
  if (!wide) { paintPlinth(g, plan); return }
  // The street, still wet, and the gate pier with its lantern.
  g.fillStyle = mix(g, 0, ground, 0, h, [0, '#53597a'], [0.16, '#2c3354'], [1, '#141a35']); g.fillRect(0, ground, w, h - ground)
  g.fillStyle = 'rgba(220,230,255,0.28)'; g.fillRect(0, ground, w, 1.4)
  for (const [x, r, seed] of [[plan.grid.x * 0.3, 40, 3], [plan.wall.x + plan.wall.w + (panel.x - plan.wall.x - plan.wall.w) * 0.5, 27, 8]]) bush(g, x, ground, r * u, seed)
  paintPier(g, plan, u)
}

function bush(g, x, y, r, seed) {
  const next = seeded(seed)
  for (const [n, c, up] of [[60, '#0d1c2b', 0.7], [70, '#173a3c', 0.86], [44, '#2c5c50', 1]]) for (let i = 0; i < n; i++) { const a = Math.PI + next() * Math.PI, d = Math.sqrt(next()) * r * up; g.fillStyle = c; g.beginPath(); g.ellipse(x + Math.cos(a) * d * 1.15, y + Math.sin(a) * d * 1.35, r * 0.12, r * 0.08, next() * 3, 0, 7); g.fill() }
}

const blocks = (g, x, y, w, h, bw, bh, seed, tones, gap) => { const next = seeded(seed); for (let j = 0, by = y; by < y + h; by += bh, j++) for (let bx = x - (j % 2) * bw / 2; bx < x + w; bx += bw) { const l = Math.max(x, bx), r = Math.min(x + w, bx + bw); if (r - l < 1) continue; const deep = Math.min(bh - gap, y + h - by); g.fillStyle = tones[Math.floor(next() * tones.length)]; g.fillRect(l, by, r - l - gap, deep); g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(l, by, r - l - gap, Math.max(0.7, gap * 0.7)) } }
const STONE = ['#6d7288', '#777b90', '#666b82', '#7f8397', '#70748b']

function paintPier(g, { panel: p, h, ground, w }, u) {
  const top = h * 0.17, cap = Math.max(10, 24 * u)
  // A garden wall runs on to the edge of the picture.
  at(g, p.x, top + cap, p.w, ground - top - cap, '#33384f'); blocks(g, p.x, top + cap, p.w, ground - top - cap, 74 * u, 34 * u, 14, STONE, 2.4 * u)
  g.fillStyle = mix(g, p.x, 0, p.x + p.w, 0, [0, 'rgba(10,14,40,0.42)'], [0.4, 'rgba(10,14,40,0)'], [1, 'rgba(10,14,40,0.5)']); g.fillRect(p.x, top + cap, p.w, ground - top - cap)
  g.fillStyle = mix(g, 0, top, 0, ground, [0, 'rgba(255,190,96,0.34)'], [0.35, 'rgba(255,170,80,0.08)'], [1, 'rgba(8,12,36,0.45)']); g.fillRect(p.x, top + cap, p.w, ground - top - cap)
  g.fillStyle = mix(g, 0, top, 0, top + cap, [0, '#c5bda9'], [0.3, '#9c98a0'], [1, '#565a72']); g.beginPath(); g.roundRect(p.x - 9 * u, top, p.w + 18 * u, cap, 3 * u); g.fill()
  g.fillStyle = 'rgba(5,8,26,0.5)'; g.fillRect(p.x, top + cap, p.w, 7 * u)
  // The lantern.
  const x = p.x + p.w / 2, s = Math.max(17, 34 * u), y = top
  glow(g, x, y - s * 1.15, s * 5.6, '#ffbe62', 0.4); glow(g, x, y - s * 1.1, s * 2.6, '#ffe3a4', 0.8)
  const iron = '#171a28'
  at(g, x - s * 0.36, y - s * 0.3, s * 0.72, s * 0.3, iron, 2)
  g.fillStyle = mix(g, 0, y - s * 1.8, 0, y - s * 0.3, [0, '#fff3c6'], [1, '#ffbe5c']); g.beginPath(); g.moveTo(x - s * 0.34, y - s * 0.3); g.lineTo(x - s * 0.52, y - s * 1.7); g.lineTo(x + s * 0.52, y - s * 1.7); g.lineTo(x + s * 0.34, y - s * 0.3); g.fill()
  g.strokeStyle = iron; g.lineWidth = Math.max(1.4, s * 0.075); g.stroke(); g.beginPath(); g.moveTo(x, y - s * 0.3); g.lineTo(x, y - s * 1.7); g.stroke()
  g.fillStyle = iron; g.beginPath(); g.moveTo(x - s * 0.66, y - s * 1.68); g.quadraticCurveTo(x - s * 0.3, y - s * 2.1, x, y - s * 2.3); g.quadraticCurveTo(x + s * 0.3, y - s * 2.1, x + s * 0.66, y - s * 1.68); g.fill(); g.beginPath(); g.arc(x, y - s * 2.36, s * 0.1, 0, 7); g.fill()
}

// On a phone the house stands on a plinth of the same stone.
function paintPlinth(g, { panel: p }) {
  at(g, 0, p.y, p.w, p.h, '#33384f'); blocks(g, 0, p.y + 8, p.w, p.h, 66, 26, 14, STONE, 2)
  g.fillStyle = mix(g, 0, p.y, 0, p.y + p.h, [0, 'rgba(10,14,40,0.1)'], [1, 'rgba(8,12,36,0.6)']); g.fillRect(0, p.y, p.w, p.h)
  g.fillStyle = mix(g, 0, p.y, 0, p.y + 9, [0, '#b9b3a6'], [1, '#6c6f84']); g.fillRect(0, p.y, p.w, 9); g.fillStyle = 'rgba(5,8,26,0.45)'; g.fillRect(0, p.y + 9, p.w, 4)
}

function roofs(g, { n, s, top, roof, wall, style }) {
  const { x, w } = wall, mid = x + w / 2, y = top, u = s / 600, next = seeded(5)
  const slates = (path, tone) => { g.save(); g.fillStyle = tone; g.fill(path); g.clip(path); for (let j = 0, ty = y - roof; ty < y; ty += 11 * u + 1, j++) for (let tx = x - 40; tx < x + w + 40; tx += 19 * u) { g.fillStyle = next() > 0.5 ? `rgba(190,205,255,${next() * 0.12})` : `rgba(4,6,24,${next() * 0.22})`; g.fillRect(tx + (j % 2) * 9.5 * u, ty, 17.6 * u, 10 * u) } g.restore() }
  const stack = (cx, base, high) => { const cw = 46 * u; at(g, cx - cw / 2, base - high, cw, high, '#5b3334'); blocks(g, cx - cw / 2, base - high, cw, high, 16 * u, 8 * u, 4, ['#6a3c39', '#5d3434', '#744540'], 1); at(g, cx - cw * 0.6, base - high - 7 * u, cw * 1.2, 9 * u, '#a59a8c', 1); for (const d of [-0.24, 0.24]) at(g, cx + d * cw - 6 * u, base - high - 24 * u, 12 * u, 18 * u, '#a5583e', 2) }
  if (n === 4) { // a stepped gable
    stack(x + w * 0.86, y, roof * 0.86)
    const p = new Path2D(), steps = 5; p.moveTo(x, y + 2)
    for (let i = 0; i < steps; i++) { const sx = x + (w * 0.42 * i) / steps, sy = y - (roof * (i + 0.72)) / (steps + 0.1); p.lineTo(sx, sy); p.lineTo(x + (w * 0.42 * (i + 1)) / steps, sy) }
    p.lineTo(x + w * 0.42, y - roof * 0.97); p.lineTo(x + w * 0.58, y - roof * 0.97)
    for (let i = steps - 1; i >= 0; i--) { const sy = y - (roof * (i + 0.72)) / (steps + 0.1); p.lineTo(x + w - (w * 0.42 * (i + 1)) / steps, sy); p.lineTo(x + w - (w * 0.42 * i) / steps, sy) }
    p.lineTo(x + w, y + 2); p.closePath()
    g.save(); g.fillStyle = style.dark; g.fill(p); g.clip(p); bricks(g, x, y - roof, w, roof + 2, style, u); g.restore()
    g.fillStyle = style.trim
    for (let i = 0; i < steps; i++) { const sy = y - (roof * (i + 0.72)) / (steps + 0.1), a = (w * 0.42 * i) / steps, l = (w * 0.42) / steps; at(g, x + a - 3 * u, sy - 5 * u, l + 6 * u, 8 * u, style.trim, 1); at(g, x + w - a - l - 3 * u, sy - 5 * u, l + 6 * u, 8 * u, style.trim, 1) }
    at(g, mid - w * 0.09, y - roof * 0.97 - 6 * u, w * 0.18, 9 * u, style.trim, 1)
    g.beginPath(); g.arc(mid, y - roof * 0.44, 27 * u, 0, 7); g.fillStyle = style.trim; g.fill(); g.beginPath(); g.arc(mid, y - roof * 0.44, 20 * u, 0, 7); g.fillStyle = mix(g, mid - 20 * u, 0, mid + 20 * u, 0, [0, '#2a4262'], [1, '#0e1a2c']); g.fill(); g.strokeStyle = style.trim; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(mid - 20 * u, y - roof * 0.44); g.lineTo(mid + 20 * u, y - roof * 0.44); g.moveTo(mid, y - roof * 0.44 - 20 * u); g.lineTo(mid, y - roof * 0.44 + 20 * u); g.stroke()
  } else if (n === 5) { // a mansard with dormers
    stack(x + w * 0.16, y - roof * 0.9, roof * 0.24); stack(x + w * 0.9, y - roof * 0.84, roof * 0.3)
    const p = new Path2D(); p.moveTo(x - 6 * u, y); p.quadraticCurveTo(x + w * 0.035, y - roof * 0.4, x + w * 0.06, y - roof * 0.93); p.lineTo(x + w * 0.94, y - roof * 0.93); p.quadraticCurveTo(x + w * 0.965, y - roof * 0.4, x + w + 6 * u, y); p.closePath()
    slates(p, mix(g, 0, y - roof, 0, y, [0, '#62709a'], [1, '#343f62'])); at(g, x + w * 0.05, y - roof * 0.97, w * 0.9, 8 * u, '#8b97b8', 2)
    for (const k of [0.24, 0.5, 0.76]) { const dx = x + w * k, dw = 54 * u, dh = roof * 0.56, dy = y - roof * 0.7; g.fillStyle = style.trim; g.beginPath(); g.moveTo(dx - dw / 2, dy + dh); g.lineTo(dx - dw / 2, dy); g.quadraticCurveTo(dx, dy - 24 * u, dx + dw / 2, dy); g.lineTo(dx + dw / 2, dy + dh); g.fill(); g.fillStyle = mix(g, dx - dw / 2, dy, dx + dw / 2, dy + dh, [0, '#2f496b'], [1, '#0e1a2c']); g.beginPath(); g.moveTo(dx - dw * 0.34, dy + dh * 0.9); g.lineTo(dx - dw * 0.34, dy + 5 * u); g.quadraticCurveTo(dx, dy - 11 * u, dx + dw * 0.34, dy + 5 * u); g.lineTo(dx + dw * 0.34, dy + dh * 0.9); g.fill(); at(g, dx - 1.5 * u, dy - 4 * u, 3 * u, dh * 0.9, style.trim) }
  } else { // a cornice, a water tank and an aerial
    const tx = x + w * 0.2, ty = y - 26 * u
    g.strokeStyle = '#7584ad'; g.lineWidth = 3 * u; g.beginPath(); for (const d of [-20, 0, 20]) { g.moveTo(tx + d * u, ty); g.lineTo(tx + d * 0.8 * u, ty - 12 * u) } g.stroke()
    at(g, tx - 25 * u, ty - 40 * u, 50 * u, 30 * u, '#6b4a38', 2); for (let k = 0; k < 7; k++) at(g, tx - 25 * u + k * 7.4 * u, ty - 40 * u, 1.2, 30 * u, 'rgba(0,0,0,0.3)'); g.fillStyle = '#39435f'; g.beginPath(); g.moveTo(tx - 29 * u, ty - 39 * u); g.lineTo(tx, ty - 53 * u); g.lineTo(tx + 29 * u, ty - 39 * u); g.fill()
    const ax = x + w * 0.52; g.strokeStyle = '#9aa6c8'; g.lineWidth = 1.7 * u; g.beginPath(); g.moveTo(ax, ty); g.lineTo(ax, ty - 46 * u); for (const [d, l] of [[44, 16], [36, 12], [28, 9]]) { g.moveTo(ax - l * u, ty - d * u); g.lineTo(ax + l * u, ty - d * u) } g.stroke()
    stack(x + w * 0.9, y - 22 * u, 20 * u)
    at(g, x - 2 * u, y - 30 * u, w + 4 * u, 12 * u, style.trim, 2); at(g, x - 10 * u, y - 19 * u, w + 20 * u, 11 * u, '#cfc2a4', 2); at(g, x, y - 8 * u, w, 10 * u, style.low)
    for (let k = 0; k <= 30; k++) at(g, x + 3 * u + (k * (w - 14 * u)) / 30, y - 8 * u, 8 * u, 8 * u, style.trim, 1)
  }
  if (n !== 6) { at(g, x - 7 * u, y - 5 * u, w + 14 * u, 12 * u, style.trim, 2); at(g, x - 2 * u, y + 7 * u, w + 4 * u, 4 * u, 'rgba(0,0,0,0.3)') }
}

function bricks(g, x, y, w, h, style, u) { blocks(g, x, y, w, h, 25 * u, 10.5 * u, 9, ['#7d463a', '#6f3c34', '#884f40', '#743f36', '#663530'], 1.3 * u) }

function surround(g, c, style, n) {
  const { x, y, w, h } = pane(c), t = c * 0.045
  g.fillStyle = 'rgba(4,6,24,0.4)'; g.fillRect(x - t, y + t, w + 2.6 * t, h + t * 1.6)
  at(g, x - t, y - t, w + 2 * t, h + 2 * t, style.trim)
  if (n === 4) { g.fillStyle = style.trim; g.beginPath(); g.moveTo(x - t * 1.6, y - t); g.quadraticCurveTo(x + w / 2, y - t * 3, x + w + t * 1.6, y - t); g.fill(); at(g, x + w / 2 - t * 0.8, y - t * 2.15, t * 1.6, t * 1.7, style.low) }
  if (n === 5) { at(g, x - t * 1.7, y - t * 1.9, w + t * 3.4, t * 1.2, style.trim, 1); at(g, x - t * 1.2, y - t * 0.75, w + t * 2.4, 1, 'rgba(0,0,0,0.3)') }
  g.fillStyle = 'rgba(30,24,40,0.45)'; g.fillRect(x - t * 0.25, y - t * 0.25, w + t * 0.5, h + t * 0.5)
  at(g, x - t * 1.9, y + h + t * 0.6, w + t * 3.8, t * 1.35, style.trim, 1); at(g, x - t * 1.6, y + h + t * 1.95, w + t * 3.2, t * 0.6, 'rgba(0,0,0,0.34)')
}

// Some windows have a box of flowers in front of them.
function flowers(g, c, i) {
  if (i % 5 !== 2 && i % 7 !== 3) return
  const { x, y, w, h } = pane(c), t = c * 0.045, next = seeded(i + 3), by = y + h + t * 0.5
  for (let k = 0; k < 30; k++) { g.fillStyle = ['#2d5a48', '#3f7d5e', '#24483f'][k % 3]; g.beginPath(); g.ellipse(x + next() * w, by - next() * t * 1.7, t * 0.66, t * 0.42, next() * 3, 0, 7); g.fill() }
  for (let k = 0; k < 11; k++) { g.fillStyle = [['#e0586a', '#f59aa2'], ['#efe2f6', '#b893d6'], ['#f0b24a', '#f9dd96']][i % 3][k % 2]; g.beginPath(); g.arc(x + w * (0.06 + 0.088 * k), by - t * (0.6 + next() * 1.6), t * 0.5, 0, 7); g.fill() }
  at(g, x - t * 0.4, by, w + t * 0.8, t * 1.7, '#8a4a38', 1.5); at(g, x - t * 0.4, by, w + t * 0.8, t * 0.45, 'rgba(255,220,190,0.3)')
}

// The sashes, over glass or room.
function sashes(g, c, tone) {
  const { x, y, w, h } = pane(c), t = Math.max(1.2, c * 0.021)
  g.strokeStyle = tone; g.lineWidth = t * 1.5; g.strokeRect(x + t * 0.75, y + t * 0.75, w - t * 1.5, h - t * 1.5)
  g.fillStyle = tone; g.fillRect(x + w / 2 - t * 0.65, y, t * 1.3, h); g.fillRect(x, y + h * 0.31, w, t * 1.2)
}

export function paintHouse(g, plan) {
  const { n, c, s, grid, wall, top, ground, style } = plan, u = s / 600, next = seeded(31)
  roofs(g, plan)
  at(g, wall.x, top, wall.w, wall.h, style.wall)
  if (n === 4) bricks(g, wall.x, top, wall.w, wall.h, style, u)
  else { for (let i = 0; i < 1500; i++) { g.fillStyle = next() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,20,0.07)'; g.fillRect(wall.x + next() * wall.w, top + next() * wall.h, 1.5 + next() * 9 * u, 1 + next() * 2.4 * u) } }
  if (n === 6) for (let y = top; y < ground; y += 15 * u) { g.fillStyle = 'rgba(8,12,36,0.16)'; g.fillRect(wall.x, y, wall.w, 1.2) }
  // Night lies on the wall, less where the street lamps reach.
  g.fillStyle = mix(g, wall.x, 0, wall.x + wall.w, 0, [0, 'rgba(10,16,50,0.42)'], [0.55, 'rgba(10,16,50,0.18)'], [1, 'rgba(10,16,50,0.34)']); g.fillRect(wall.x, top, wall.w, wall.h)
  for (const [x, dir] of [[wall.x, 1], [wall.x + wall.w, -1]]) for (let y = top + 4 * u, k = 0; y < ground - 6 * u; y += 22 * u, k++) at(g, dir > 0 ? x : x - (k % 2 ? 15 : 21) * u, y, (k % 2 ? 15 : 21) * u, 20 * u, style.trim, 1) // corner stones
  for (let r = 1; r < n; r++) { const y = grid.y + r * c - 1.5 * u; at(g, wall.x, y, wall.w, 3.4 * u, style.low); g.fillStyle = 'rgba(0,0,0,0.26)'; g.fillRect(wall.x, y + 3.4 * u, wall.w, 2 * u) }
  at(g, wall.x - 4 * u, ground - s * 0.018, wall.w + 8 * u, s * 0.018, style.low)
  const px = wall.x + wall.w - 30 * u; g.fillStyle = mix(g, px, 0, px + 8 * u, 0, [0, '#8fa0b8'], [0.5, '#5d6d88'], [1, '#2c3853']); g.fillRect(px, top + 8 * u, 7 * u, wall.h - 8 * u) // the drainpipe
  for (let i = 0; i < n * n; i++) {
    g.save(); g.translate(grid.x + (i % n) * c, grid.y + Math.floor(i / n) * c)
    surround(g, c, style, n)
    const p = pane(c); g.save(); g.translate(p.x, p.y); paintDark(g, i, p.w, p.h); g.restore()
    sashes(g, c, '#c4bfb2')
    flowers(g, c, i)
    g.restore()
  }
}

export function paintWindow(g, i, c) {
  const p = pane(c)
  g.save(); g.translate(p.x, p.y); paintRoom(g, i, p.w, p.h); g.restore()
  sashes(g, c, '#fff3d6')
  flowers(g, c, i)
}

// The cat on the roof: up as long as there is light, asleep when there is none.
export function paintCat(g, s, asleep) {
  g.save(); g.scale(s / 100, s / 100); g.fillStyle = '#0b0e1d'
  if (asleep) {
    g.beginPath(); g.moveTo(6, 100); g.bezierCurveTo(2, 70, 26, 56, 52, 57); g.bezierCurveTo(82, 58, 98, 78, 94, 100); g.fill()
    g.beginPath(); g.ellipse(26, 82, 20, 16, -0.1, 0, 7); g.fill(); for (const x of [13, 30]) { g.beginPath(); g.moveTo(x - 4, 74); g.lineTo(x + 1, 57); g.lineTo(x + 11, 70); g.fill() }
    g.strokeStyle = '#0b0e1d'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(88, 90); g.bezierCurveTo(74, 99, 50, 97, 36, 95); g.stroke()
    g.strokeStyle = 'rgba(190,206,255,0.75)'; g.lineWidth = 2.4; g.beginPath(); g.arc(18, 82, 4.4, 0.3, 2.8); g.moveTo(37.4, 82); g.arc(33, 82, 4.4, 0.3, 2.8); g.stroke()
    g.lineWidth = 3; g.strokeStyle = 'rgba(170,190,255,0.5)'; g.beginPath(); g.moveTo(30, 60); g.bezierCurveTo(56, 52, 84, 62, 92, 84); g.stroke()
  } else {
    g.beginPath(); g.moveTo(28, 100); g.bezierCurveTo(20, 78, 32, 62, 36, 48); g.bezierCurveTo(26, 40, 27, 24, 28, 10); g.lineTo(40, 20); g.lineTo(54, 20); g.lineTo(66, 10); g.bezierCurveTo(67, 24, 68, 40, 58, 48); g.bezierCurveTo(64, 62, 76, 80, 70, 100); g.fill()
    g.strokeStyle = '#0b0e1d'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(66, 95); g.bezierCurveTo(98, 98, 100, 70, 84, 62); g.stroke()
    g.fillStyle = '#ffd457'; for (const x of [39, 55]) { g.beginPath(); g.ellipse(x, 32, 4, 4.6, 0, 0, 7); g.fill() } g.fillStyle = '#0b0e1d'; for (const x of [39, 55]) { g.beginPath(); g.ellipse(x, 32, 1.4, 4, 0, 0, 7); g.fill() }
    g.lineWidth = 2.6; g.strokeStyle = 'rgba(170,190,255,0.5)'; g.beginPath(); g.moveTo(66, 12); g.bezierCurveTo(68, 34, 66, 42, 59, 48); g.bezierCurveTo(65, 62, 74, 78, 71, 96); g.stroke()
  }
  g.restore()
}
