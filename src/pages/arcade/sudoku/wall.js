// The courtyard: a lime-washed wall in the sun, the panel of tiles in it, the
// shelves with the tiles to choose from, and a lemon branch over the corner.
//
//   const plan = layOut(wide, high, touch)      where everything is, in CSS pixels
//   paintWall(g, plan)                          all that never moves, under the tiles
//   paintMural(g, plan.mural)                   the picture for a finished wall
import { seeded } from '../../../components/arcade/canvasArt'
import { glaze } from './tiles.js'

const COBALT = '#1b3c92', SUN = '#f0b32c'
const clamp = (v, low, high) => Math.max(low, Math.min(high, v))

// The board is 9 cells, two joints between the boxes and a border all around.
const EDGE = 0.4, JOINT = 0.09, ACROSS = 9 + JOINT * 2 + EDGE * 2

export function layOut(w, h, touch = false) {
  const wide = w > h * 1.12, low = !wide && h < 500, small = Math.min(w, h) < 420, gap = clamp(Math.min(w, h) * 0.026, 7, 20)
  const fit = (size) => Math.max(4, Math.floor((size / ACROSS) * 4) / 4) // for a moment the stage can have no room at all
  let C, x, y, col
  if (wide) {
    const side = clamp(w * 0.27, 200, 316)
    C = fit(Math.min(h - gap * 2, w - side - gap * 3))
    const full = C * ACROSS, free = w - full - side, between = clamp(free / 3, gap, 54)
    x = Math.round((free - between) / 2); y = Math.round((h - full) / 2)
    col = { x: x + full + between, w: side, y, h: full }
  } else {
    const under = low ? 144 : small ? 206 : clamp(h * 0.33, 224, 340)
    C = fit(Math.min(w - gap, h - under - gap * 1.6))
    x = Math.round((w - C * ACROSS) / 2); y = Math.round(low ? 4 : gap * 0.8)
    const top = y + C * ACROSS + (low ? 6 : gap), across = Math.min(w - gap * 1.4, 520)
    col = { x: (w - across) / 2, w: across, y: top, h: h - top - (low ? 5 : gap * 0.8) }
  }

  // The plate, the shelves with 1 to 9, and the buttons, from top to bottom. A
  // low phone has the buttons on the shelves, seven in a row.
  const [across, rows] = wide ? [3, 3] : low ? [7, 2] : [5, 2], tools = low ? 0 : wide ? 2 : 1
  const g = low ? 4 : clamp(col.w * 0.03, 6, 12), plate = clamp(col.h * (wide ? 0.13 : 0.17), small ? (low ? 30 : wide ? 40 : 34) : 40, 92), tool = tools && clamp(col.h * (wide ? 0.075 : 0.2), touch || !wide ? 44 : 38, 54)
  const block = tools * tool + Math.max(0, tools - 1) * g, free = col.h - plate - block - g * 2, ledge = low || (wide && small) ? 1.11 : 1.2
  const size = Math.max(4, Math.min((col.w - g * (across - 1)) / across, free / rows / ledge, 86)), step = size * ledge
  // What is left over goes to the lemons, above the plate.
  const used = plate + block + rows * step, lemons = wide ? Math.max(0, Math.min(h * 0.25, col.h - used - g * 6)) : 0
  const top = col.y + lemons, spare = Math.min(40, Math.max(low ? 6 : g, (col.h - lemons - used) / (wide || low ? 2 : 2.4)))
  const between = Math.min((col.w - size * across) / (across - 1), size * (wide ? 0.32 : 0.7)), padW = size * across + between * (across - 1)
  const pad = { x: col.x + (col.w - padW) / 2, y: top + plate + spare, w: padW, size, step, rows }
  const slot = (i) => ({ x: Math.round(pad.x + (i % across) * (size + between)), y: Math.round(pad.y + Math.floor(i / across) * step), w: size, h: size })
  const digits = low ? [0, 1, 2, 3, 4, 7, 8, 9, 10] : [0, 1, 2, 3, 4, 5, 6, 7, 8]
  let toolsAt
  if (low) toolsAt = { Notes: slot(5), Undo: slot(6), Erase: slot(11), Hint: slot(12), Redo: slot(13) }
  else {
    const names = wide ? ['Notes', 'Erase', 'Hint', 'Undo', 'Redo', 'New'] : ['Notes', 'Undo', 'Redo', 'Hint', 'New'], n = wide ? 3 : 5, one = (col.w - g * (n - 1)) / n
    const y0 = Math.min(col.y + col.h - block, pad.y + rows * step + spare)
    toolsAt = Object.fromEntries(names.map((name, i) => [name, { x: col.x + (i % n) * (one + g), y: y0 + Math.floor(i / n) * (tool + g), w: one, h: tool }]))
    if (!wide) toolsAt.Erase = slot(9)
  }
  // After the last tile a picture of tiles takes the place of the shelves, with the result under it.
  const T = col.w / 3, tall = wide ? Math.min(4, Math.floor((col.h - 236) / T)) : 0
  const mural = tall > 1 ? { x: col.x, y: col.y, w: col.w, h: T * tall, T, tall } : null, under = mural ? mural.h + 14 : 0
  const edge = C * EDGE, joint = C * JOINT
  return {
    mural, end: { ...col, y: col.y + under, h: col.h - under },
    w, h, wide, small, C, edge, joint, x, y, full: C * ACROSS, col, pad, lemons, toolsAt,
    tilesAt: digits.map((i) => ({ ...slot(i), size })),
    plate: { x: col.x, y: top, w: col.w, h: plate },
    // Left upper corner of a cell.
    at: (i) => { const c = i % 9, r = (i / 9) | 0; return [x + edge + c * C + ((c / 3) | 0) * joint, y + edge + r * C + ((r / 3) | 0) * joint] },
  }
}

/* ── The wall ──────────────────────────────────────── */
function plaster(g, w, h) {
  const any = seeded(41), base = g.createLinearGradient(0, 0, w * 0.6, h)
  base.addColorStop(0, '#efba4c'); base.addColorStop(0.5, '#dfa138'); base.addColorStop(1, '#c0822a')
  g.fillStyle = base; g.fillRect(0, 0, w, h)
  const unit = Math.max(w, h)
  for (let i = 0; i < 70; i++) {
    const x = any() * w, y = any() * h, r = unit * (0.03 + any() * 0.13), spot = g.createRadialGradient(x, y, 0, x, y, r), a = 0.05 + any() * 0.09
    spot.addColorStop(0, any() < 0.55 ? `rgba(255, 226, 150, ${a * 1.5})` : `rgba(140, 78, 18, ${a})`); spot.addColorStop(1, 'rgba(200, 140, 40, 0)')
    g.fillStyle = spot; g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  // Strokes of the wide brush, and grains of sand.
  for (let i = 0; i < 260; i++) {
    const x = any() * w, y = any() * h, l = 20 + any() * 70, a = any() * 0.9 - 0.3
    g.strokeStyle = any() < 0.5 ? 'rgba(255, 238, 190, 0.1)' : 'rgba(120, 66, 10, 0.07)'; g.lineWidth = 1 + any() * 5
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5 + any() * 8, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke()
  }
  for (let i = 0; i < (w * h) / 380; i++) { g.fillStyle = any() < 0.5 ? 'rgba(255, 244, 210, 0.2)' : 'rgba(96, 50, 8, 0.17)'; const s = 0.6 + any() * 1.1; g.fillRect(any() * w, any() * h, s, s) }
  // Hair cracks.
  g.strokeStyle = 'rgba(92, 46, 8, 0.3)'; g.lineWidth = 0.8
  for (const [sx, sy, dir, n] of [[0, 0.62, 0.5, 9], [0.99, 0.72, 2.7, 8], [0.3, 1, -1.2, 6]]) { let x = sx * w, y = sy * h, a = dir; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < n; i++) { a = dir + (any() - 0.5) * 1.5; x += Math.cos(a) * 22; y += Math.sin(a) * 22; g.lineTo(x, y) } g.stroke() }
}

// One run of the border: cobalt waves on white with a yellow bud in each.
function band(g, long, deep, n) {
  const m = long / n
  g.fillStyle = '#f3f2ea'; g.fillRect(0, 0, long, deep)
  g.fillStyle = COBALT; g.fillRect(0, 0, long, deep * 0.13); g.fillRect(0, deep * 0.87, long, deep * 0.13)
  for (let i = 0; i < n; i++) {
    const x = i * m
    g.fillStyle = COBALT
    g.beginPath(); g.moveTo(x, deep * 0.87); g.quadraticCurveTo(x + m * 0.04, deep * 0.2, x + m * 0.5, deep * 0.24); g.quadraticCurveTo(x + m * 0.96, deep * 0.2, x + m, deep * 0.87)
    g.lineTo(x + m * 0.86, deep * 0.87); g.quadraticCurveTo(x + m * 0.84, deep * 0.4, x + m * 0.5, deep * 0.41); g.quadraticCurveTo(x + m * 0.16, deep * 0.4, x + m * 0.14, deep * 0.87); g.fill()
    g.fillStyle = SUN; g.beginPath(); g.moveTo(x + m * 0.5, deep * 0.5); g.quadraticCurveTo(x + m * 0.68, deep * 0.7, x + m * 0.5, deep * 0.86); g.quadraticCurveTo(x + m * 0.32, deep * 0.7, x + m * 0.5, deep * 0.5); g.fill()
    g.fillStyle = COBALT; g.beginPath(); g.arc(x, deep * 0.29, deep * 0.06, 0, 7); g.fill()
  }
}
function corner(g, s) {
  g.fillStyle = '#f3f2ea'; g.fillRect(0, 0, s, s)
  g.strokeStyle = COBALT; g.lineWidth = s * 0.13; g.strokeRect(s * 0.065, s * 0.065, s * 0.87, s * 0.87)
  g.translate(s / 2, s / 2)
  for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.fillStyle = COBALT; g.beginPath(); g.ellipse(0, -s * 0.18, s * 0.075, s * 0.16, 0, 0, 7); g.fill() }
  g.fillStyle = SUN; g.beginPath(); g.arc(0, 0, s * 0.09, 0, 7); g.fill()
}

const soft = (g, colour, blur, dx, dy, draw) => { const k = g.getTransform().a; g.save(); g.shadowColor = colour; g.shadowBlur = blur * k; g.shadowOffsetX = dx * k; g.shadowOffsetY = dy * k; draw(); g.restore() }

function panel(g, { x, y, full, edge, joint, C, at }) {
  soft(g, 'rgba(74, 34, 4, 0.62)', 22, 7, 10, () => { g.fillStyle = '#5c4a40'; g.beginPath(); g.roundRect(x - 3, y - 3, full + 6, full + 6, 4); g.fill() })
  // The joints.
  g.fillStyle = '#4c3f3a'; g.fillRect(x - 3, y - 3, full + 6, full + 6)
  g.fillStyle = 'rgba(255, 244, 214, 0.65)'; g.fillRect(x - 3, y - 3, full + 6, 1.4); g.fillRect(x - 3, y - 3, 1.4, full + 6)
  const long = full - edge * 2, n = 18
  for (let q = 0; q < 4; q++) {
    g.save(); g.translate(x + full / 2, y + full / 2); g.rotate((q * Math.PI) / 2); g.translate(-full / 2, -full / 2)
    g.save(); g.translate(edge + 0.5, 0); band(g, long - 1, edge, n)
    // Six border tiles on every side.
    g.fillStyle = 'rgba(52, 40, 36, 0.55)'; for (let i = 1; i < 6; i++) g.fillRect((long * i) / 6 - 0.5, 0, 1, edge)
    g.restore()
    g.save(); corner(g, edge); g.restore()
    g.restore()
  }
  const gloss = g.createLinearGradient(x, y, x + full, y + full)
  gloss.addColorStop(0, 'rgba(255, 255, 255, 0.34)'); gloss.addColorStop(0.4, 'rgba(255, 255, 255, 0)'); gloss.addColorStop(1, 'rgba(40, 24, 60, 0.2)')
  g.fillStyle = gloss; g.beginPath(); g.rect(x, y, full, full); g.rect(x + edge, y + edge, long, long); g.fill('evenodd')
  g.fillStyle = '#3a2c28'; g.fillRect(x + edge, y + edge, long, long)
  // A thin line of cobalt between the boxes.
  g.fillStyle = COBALT
  for (const n of [3, 6]) { const [gx, gy] = at(n * 10); g.fillRect(gx - joint * 0.86, y + edge, joint * 0.72, long); g.fillRect(x + edge, gy - joint * 0.86, long, joint * 0.72) }
}

function shelves(g, { pad, col, wide }) {
  const over = wide ? 12 : 4, x = Math.max(col.x - over, pad.x - over - 6), w = Math.min(col.w + over * 2, pad.w + over * 2 + 12), deep = pad.step - pad.size
  for (let r = 0; r < pad.rows; r++) {
    const y = pad.y + r * pad.step + pad.size, t = Math.max(6, deep * 0.62)
    soft(g, 'rgba(74, 34, 4, 0.6)', 9, 4, 7, () => { g.fillStyle = '#d8d0bf'; g.beginPath(); g.roundRect(x, y - 2, w, t, 2); g.fill() })
    const stone = g.createLinearGradient(0, y - 2, 0, y - 2 + t)
    stone.addColorStop(0, '#fffaf0'); stone.addColorStop(0.32, '#efe7d6'); stone.addColorStop(0.36, '#d5cab4'); stone.addColorStop(1, '#b5a68c')
    g.fillStyle = stone; g.beginPath(); g.roundRect(x, y - 2, w, t, 2); g.fill()
    const any = seeded(9 + r); g.strokeStyle = 'rgba(120, 98, 70, 0.3)'; g.lineWidth = 0.7
    for (let i = 0; i < 9; i++) { const a = x + any() * w; g.beginPath(); g.moveTo(a, y - 1); g.lineTo(a + any() * 24 - 12, y + t - 3); g.stroke() }
  }
}

/* ── The lemon branch ──────────────────────────────── */
function leaf(g, x, y, long, turn, tone) {
  g.save(); g.translate(x, y); g.rotate(turn)
  const wide = long * 0.27, way = () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(long * 0.24, -wide, long * 0.7, -wide * 0.9, long, 0); g.bezierCurveTo(long * 0.7, wide * 0.9, long * 0.24, wide, 0, 0) }
  if (!tone) { way(); g.fill(); g.restore(); return }
  const green = g.createLinearGradient(0, -wide, 0, wide)
  green.addColorStop(0, tone[0]); green.addColorStop(0.49, tone[1]); green.addColorStop(0.51, tone[2]); green.addColorStop(1, tone[3])
  g.fillStyle = green; way(); g.fill()
  g.strokeStyle = 'rgba(214, 236, 150, 0.6)'; g.lineWidth = Math.max(0.7, long * 0.016); g.beginPath(); g.moveTo(0, 0); g.lineTo(long * 0.94, 0); g.stroke()
  g.lineWidth *= 0.55; g.globalAlpha = 0.5
  for (let i = 1; i < 6; i++) for (const s of [-1, 1]) { const at = long * (0.1 + i * 0.135); g.beginPath(); g.moveTo(at, 0); g.quadraticCurveTo(at + long * 0.08, s * wide * 0.4, at + long * 0.13, s * wide * 0.62 * Math.sin((i / 6.4) * Math.PI)); g.stroke() }
  g.restore()
}
function lemon(g, x, y, r, turn, flat) {
  g.save(); g.translate(x, y); g.rotate(turn)
  const way = () => { g.beginPath(); g.moveTo(-r * 1.32, 0); g.bezierCurveTo(-r * 1.1, -r * 0.3, -r * 0.8, -r * 0.92, 0, -r * 0.92); g.bezierCurveTo(r * 0.8, -r * 0.92, r * 1.05, -r * 0.34, r * 1.4, -r * 0.08); g.quadraticCurveTo(r * 1.52, 0, r * 1.4, r * 0.1); g.bezierCurveTo(r * 1.05, r * 0.34, r * 0.8, r * 0.92, 0, r * 0.92); g.bezierCurveTo(-r * 0.8, r * 0.92, -r * 1.1, r * 0.3, -r * 1.32, 0) }
  if (flat) { way(); g.fill(); g.restore(); return }
  g.rotate(-turn); const body = g.createRadialGradient(-r * 0.42, -r * 0.5, r * 0.08, 0, 0, r * 1.5); g.rotate(turn)
  body.addColorStop(0, '#fffbc4'); body.addColorStop(0.25, '#ffe63f'); body.addColorStop(0.68, '#f2be12'); body.addColorStop(1, '#a86a06')
  g.fillStyle = body; way(); g.fill(); g.clip()
  const any = seeded(Math.round(x + y) + 5)
  for (let i = 0; i < 90; i++) { const a = any() * 7, d = Math.sqrt(any()) * r * 1.2; g.fillStyle = any() < 0.6 ? 'rgba(150, 92, 0, 0.17)' : 'rgba(255, 255, 220, 0.4)'; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d * 0.8, r * 0.026, 0, 7); g.fill() }
  g.rotate(-turn); g.fillStyle = 'rgba(255, 255, 255, 0.6)'; g.beginPath(); g.ellipse(-r * 0.4, -r * 0.46, r * 0.26, r * 0.12, -0.7, 0, 7); g.fill()
  g.restore()
}
function blossom(g, x, y, r) {
  for (let i = 0; i < 5; i++) { g.save(); g.translate(x, y); g.rotate(i * 1.257 + 0.3); g.fillStyle = i % 2 ? '#ffffff' : '#f6eff4'; g.beginPath(); g.ellipse(r * 0.58, 0, r * 0.56, r * 0.27, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(150, 120, 150, 0.35)'; g.lineWidth = 0.6; g.stroke(); g.restore() }
  g.fillStyle = '#f0b32c'; g.beginPath(); g.arc(x, y, r * 0.2, 0, 7); g.fill()
}

const TONES = [['#8cc04a', '#5c9a30', '#3f7f26', '#2f661e'], ['#6fa83c', '#478427', '#326d22', '#25561b'], ['#a5cc58', '#78ac3a', '#569332', '#3d7626']]
// Everything on the branch, from the upper right corner inwards, in units of its size.
const LEAVES = [[-0.08, 0.05, 0.36, 2.5, 1], [-0.2, 0.07, 0.34, 1.75, 0], [-0.33, 0.12, 0.34, 2.9, 2], [-0.4, 0.13, 0.32, 1.9, 1], [-0.55, 0.13, 0.33, 2.75, 0], [-0.6, 0.14, 0.27, 3.6, 2], [-0.03, 0.2, 0.36, 1.95, 2], [-0.04, 0.38, 0.33, 2.35, 0], [-0.03, 0.44, 0.34, 1.6, 1], [-0.26, 0.04, 0.28, 3.4, 2], [-0.02, 0.62, 0.25, 1.2, 0]]
const FRUIT = [[-0.23, 0.35, 0.095, 1.35], [-0.47, 0.27, 0.085, 1.8], [-0.09, 0.62, 0.09, 1.2]]

function branch(g, w, size, flat) {
  const at = (x, y) => [w + x * size, y * size]
  const twig = (a, b, c, wide) => { g.lineWidth = wide * size; g.beginPath(); g.moveTo(...at(...a)); g.quadraticCurveTo(...at(...b), ...at(...c)); g.stroke() }
  g.lineCap = 'round'
  if (!flat) g.strokeStyle = '#6b4a26'
  else g.strokeStyle = g.fillStyle
  twig([0.05, -0.02], [-0.26, 0.02], [-0.6, 0.14], 0.024); twig([0.02, 0], [-0.02, 0.3], [-0.03, 0.64], 0.02)
  for (const [x, y, , ] of FRUIT) twig([x + 0.02, y - 0.24], [x + 0.03, y - 0.16], [x, y - 0.08], 0.011)
  for (const [x, y, long, turn, tone] of LEAVES) leaf(g, ...at(x, y), long * size, turn, flat ? null : TONES[tone])
  for (const [x, y, r, turn] of FRUIT) lemon(g, ...at(x, y), r * size, turn, flat)
  if (!flat) { blossom(g, ...at(-0.36, 0.17), size * 0.05); blossom(g, ...at(-0.14, 0.16), size * 0.055); blossom(g, ...at(-0.05, 0.42), size * 0.045) }
}
// The picture for a finished wall: a lemon bough in cobalt over three tiles by two to four.
export function paintMural(g, { w, h, T, tall }) {
  g.fillStyle = '#4c3f3a'; g.fillRect(0, 0, w, h)
  for (let r = 0; r < tall; r++) for (let c = 0; c < 3; c++) { g.save(); g.translate(c * T, r * T); glaze(g, T, r * 3 + c + 11, true); g.restore() }
  const m = T * 0.09, blue = [['#8ea9ec', '#5579d0', '#34559f', '#1b3c92'], ['#6f8fdc', '#3d62bd', '#27479f', '#16327c']], rows = tall + 2
  g.strokeStyle = COBALT
  for (const [off, wide] of [[0, T * 0.045], [T * 0.055, T * 0.014]]) { g.lineWidth = wide; g.strokeRect(m + off, m + off, w - (m + off) * 2, h - (m + off) * 2) }
  g.lineCap = 'round'; g.lineWidth = T * 0.05
  g.beginPath(); g.moveTo(w * 0.56, m); g.bezierCurveTo(w * 0.4, h * 0.3, w * 0.62, h * 0.6, w * 0.5, h * 0.84); g.stroke()
  const on = (t) => { const u = 1 - t; return [w * (u ** 3 * 0.56 + 3 * u * u * t * 0.4 + 3 * u * t * t * 0.62 + t ** 3 * 0.5), u ** 3 * m + 3 * u * u * t * h * 0.3 + 3 * u * t * t * h * 0.6 + t ** 3 * h * 0.84] }
  for (let i = 0; i < rows * 2; i++) { const side = i % 2 ? 1 : -1, [x, y] = on(0.08 + (i / (rows * 2)) * 0.9); leaf(g, x, y, T * (1.24 - (i % 3) * 0.16), side > 0 ? 0.5 - (i % 3) * 0.42 : Math.PI - 0.5 + (i % 3) * 0.42, blue[(i >> 1) % 2]) }
  for (const turn of [1.7, 0.75, 2.5]) leaf(g, ...on(1), T * 0.62, turn, blue[0])
  for (let i = 0; i < tall; i++) {
    const side = i % 2 ? 1 : -1, [x, y] = on(0.14 + (i / tall) * 0.8), r = T * 0.29, a = x + side * T * 0.74, b = y + T * 0.5
    g.strokeStyle = COBALT; g.lineWidth = T * 0.025; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(a, y - T * 0.05, a, b - r); g.stroke()
    lemon(g, a, b, r, Math.PI / 2 - side * 0.25)
    blossom(g, x - side * T * 0.4, y + T * 0.24, T * 0.17)
  }
  for (const [x, y] of [[m, m], [w - m, m], [m, h - m], [w - m, h - m]]) { g.fillStyle = SUN; g.beginPath(); g.arc(x, y, T * 0.06, 0, 7); g.fill(); g.strokeStyle = COBALT; g.lineWidth = T * 0.02; g.stroke() }
  // The joints cut through the painting, and every tile has its own light.
  for (let r = 0; r < tall; r++) for (let c = 0; c < 3; c++) {
    const x = c * T, y = r * T, light = g.createLinearGradient(x, y, x + T * 0.7, y + T * 0.8)
    light.addColorStop(0, 'rgba(255, 255, 255, 0.42)'); light.addColorStop(0.3, 'rgba(255, 255, 255, 0.1)'); light.addColorStop(0.34, 'rgba(255, 255, 255, 0)')
    g.fillStyle = light; g.fillRect(x, y, T, T)
    g.strokeStyle = 'rgba(62, 48, 44, 0.85)'; g.lineWidth = T * 0.024; g.strokeRect(x, y, T, T)
  }
}

// Never over a cell: on a phone it only reaches the border.
const branchSize = ({ w, wide, x, full, edge, lemons }) => (wide ? clamp((w - x - full) * 0.78, 90, lemons ? lemons * 1.7 : 130) : Math.min(170, (w - x - full + edge) / 0.86))

// Leaves of a tree that is out of the picture.
function shade(g, { w, h }) {
  const any = seeded(29), unit = Math.max(w, h)
  g.save(); g.fillStyle = '#000'
  for (const [x, y, n, turn] of [[1, 0.94, 13, 3.5], [0, 0.3, 9, 0.5], [0, 0.98, 8, -0.7]]) {
    for (let i = 0; i < n; i++) {
      const far = (i / n) * unit * 0.26, a = turn + (any() - 0.5) * 0.4
      soft(g, 'rgba(104, 52, 8, 0.24)', 3 + far * 0.012, -5000, 0, () => { g.translate(5000, 0); leaf(g, x * w + Math.cos(a) * far, y * h + Math.sin(a) * far, unit * 0.075, turn + (i % 2 ? 0.8 : -0.8) + (any() - 0.5) * 0.5) })
    }
  }
  g.restore()
}

export function paintWall(g, plan) {
  plaster(g, plan.w, plan.h)
  shade(g, plan)
  const size = branchSize(plan)
  // The branch throws its shade on the wall, softer the further it is away.
  g.save(); g.fillStyle = '#000'
  soft(g, 'rgba(96, 44, 6, 0.5)', size * 0.05, -size * 0.13 - 4000, size * 0.17, () => { g.translate(4000, 0); branch(g, plan.w, size, true) })
  g.restore()
  panel(g, plan)
  shelves(g, plan)
  branch(g, plan.w, size, false)
}

