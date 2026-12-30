// What lies in the garden, seen from above with the light from the top left:
// slabs of slate on moss, raked gravel under them, flags, and the mines.
//
//   const art = makeStones(c)      c canvas pixels for the side of a cell
//   art.gravel(mask)               open ground; the rake went round every slab
//                                  beside it (one bit of `mask` for each of the
//                                  eight neighbours, row by row)
//   art.slab(kind, 'lit' | 'down') one of KINDS slabs, under the pointer, pressed
//   art.number(n), flag, ask, wrong, pit, hit, scorch, bloom(kind)
//
// Each is a canvas painted once, in a square of 100 units.
import { seeded } from '../../../components/arcade/canvasArt'

export const KINDS = 14
export const BED = '#1c2612' // the moss between two slabs
export const INKS = [, '#1d4a99', '#17592a', '#a51a16', '#46278a', '#74380a', '#0a5660', '#1d1e1c', '#7c1350']
const LIT = '#d5d4c9', SAND = '#c8c7ba', GROOVE = '#adac9d' // the gravel
const AROUND = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]
const TONES = [[172, 8, 35], [160, 7, 38], [190, 9, 36], [120, 6, 36], [60, 6, 38], [205, 9, 34], [150, 8, 40]] // hue, saturation, lightness

const speckle = (g, next, n, colours, size, w = 100, h = 100) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colours[Math.floor(next() * colours.length)]
    const s = size * (0.5 + next())
    g.fillRect(next() * w, next() * h, s, s)
  }
}

// The outline of a slab: straight enough to lie in a row, but hewn by hand.
function outline(next) {
  const at = 3.4, far = 100 - at, by = () => (next() - 0.5) * 2.6, cut = () => 7 + next() * 7, p = new Path2D()
  const corners = [[at, at, 0, 1, 1, 0], [far, at, -1, 0, 0, 1], [far, far, 0, -1, -1, 0], [at, far, 1, 0, 0, -1]]
  corners.forEach(([x, y, ax, ay, bx, by2], i) => {
    const a = cut(), b = cut(), sx = x + ax * a, sy = y + ay * a, ex = x + bx * b, ey = y + by2 * b
    if (i) p.quadraticCurveTo((sx + corners[i - 1][0]) / 2 + by(), (sy + corners[i - 1][1]) / 2 + by(), sx, sy); else p.moveTo(sx, sy)
    p.quadraticCurveTo(x + (ax + bx) * 1.6, y + (ay + by2) * 1.6, ex, ey)
  })
  p.closePath()
  return p
}

function paintSlab(g, kind) {
  const next = seeded(kind * 911 + 37), shape = outline(next), [h, s, l] = TONES[kind % TONES.length], shade = l + (next() - 0.5) * 5
  g.fillStyle = 'rgba(8, 12, 4, 0.55)'; g.save(); g.translate(2.4, 3.2); g.fill(shape); g.restore()
  g.save(); g.clip(shape)
  const base = g.createLinearGradient(0, 0, 100, 100)
  base.addColorStop(0, `hsl(${h} ${s}% ${shade + 8}%)`); base.addColorStop(0.55, `hsl(${h} ${s}% ${shade}%)`); base.addColorStop(1, `hsl(${h} ${s + 2}% ${shade - 7}%)`)
  g.fillStyle = base; g.fillRect(0, 0, 100, 100)
  // Layers of the slate: flat patches a shade up or down.
  for (let i = 0; i < 7; i++) {
    const x = next() * 100, y = next() * 100, r = 16 + next() * 30, turn = next() * 3
    g.fillStyle = next() > 0.5 ? 'rgba(255, 255, 255, 0.045)' : 'rgba(0, 0, 0, 0.07)'
    g.beginPath()
    for (let a = 0; a < 7; a++) { const q = turn + (a / 7) * Math.PI * 2, d = r * (0.7 + next() * 0.5); g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d * 0.7) }
    g.fill()
  }
  speckle(g, next, 90, ['rgba(255,255,255,0.10)', 'rgba(0,0,0,0.16)', 'rgba(220,232,214,0.09)'], 1.7)
  if (kind % 3 === 1) { // a crack
    let x = next() > 0.5 ? 4 : 30 + next() * 40, y = x === 4 ? 25 + next() * 50 : 3
    const dx = x === 4 ? 9 : (next() - 0.5) * 9, dy = x === 4 ? (next() - 0.5) * 9 : 9, line = new Path2D()
    line.moveTo(x, y)
    for (let i = 0; i < 4 + kind % 3; i++) line.lineTo(x += dx + (next() - 0.5) * 7, y += dy + (next() - 0.5) * 7)
    g.lineWidth = 1.5; g.strokeStyle = 'rgba(0,0,0,0.4)'; g.stroke(line)
    g.translate(1.1, 1.3); g.lineWidth = 0.9; g.strokeStyle = 'rgba(255,255,255,0.16)'; g.stroke(line); g.translate(-1.1, -1.3)
  }
  // Moss creeps in from a corner, lichen sits in flat rings.
  if (kind % 2 === 0) {
    const cx = next() > 0.5 ? 100 : 0, cy = kind % 4 ? 100 : 0
    for (let i = 0; i < 46; i++) { const a = next() * 7, d = next() ** 1.4 * 32; g.fillStyle = ['#4c6428', '#3b5220', '#5f7a34'][i % 3]; g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.4 + next() * 2.6, 0, 7); g.fill() }
  }
  if (kind % 4 === 1) for (let i = 0; i < 3; i++) { const x = 15 + next() * 70, y = 15 + next() * 70, r = 3 + next() * 5; g.fillStyle = 'rgba(186, 198, 160, 0.2)'; g.beginPath(); g.ellipse(x, y, r, r * 0.8, next() * 3, 0, 7); g.fill(); g.strokeStyle = 'rgba(206, 216, 180, 0.24)'; g.lineWidth = 1; g.stroke() }
  // The edges: light on top and left, dark on the other two.
  g.lineJoin = 'round'
  g.save(); g.translate(2, 2.2); g.lineWidth = 4.4; g.strokeStyle = 'rgba(236, 244, 232, 0.2)'; g.stroke(shape); g.restore()
  g.save(); g.translate(-2.2, -2.6); g.lineWidth = 5.4; g.strokeStyle = 'rgba(4, 8, 6, 0.34)'; g.stroke(shape); g.restore()
  g.restore()
  g.lineWidth = 0.8; g.strokeStyle = 'rgba(0, 0, 0, 0.35)'; g.stroke(shape)
}

const slabsAt = (mask, by = 0, dx = 0, dy = 0) => { const p = new Path2D(); AROUND.forEach(([x, y], i) => { if (mask & (1 << i)) p.rect(x * 100 + by + dx, y * 100 + by + dy, 100 - by * 2, 100 - by * 2) }); return p }

function paintGravel(g, mask) {
  const next = seeded(mask * 31 + 5)
  g.fillStyle = SAND; g.fillRect(0, 0, 100, 100)
  for (let y = 8.33; y < 100; y += 16.667) { g.fillStyle = GROOVE; g.fillRect(0, y - 2, 100, 3); g.fillStyle = LIT; g.fillRect(0, y + 1, 100, 2.6) }
  if (mask) {
    const near = slabsAt(mask)
    g.lineJoin = 'round'
    for (let d = 58; d > 0; d -= 14) for (const [far, tone] of [[d + 2.6, LIT], [d, GROOVE], [d - 3, SAND]]) { g.lineWidth = far * 2; g.strokeStyle = tone; g.stroke(near) }
  }
  speckle(g, next, 260, ['rgba(255,255,255,0.32)', 'rgba(70,66,50,0.16)', 'rgba(255,250,235,0.26)', 'rgba(40,44,36,0.12)'], 1.7)
  if (mask) for (const [by, tone] of [[13, 'rgba(26, 32, 22, 0.16)'], [8, 'rgba(22, 28, 18, 0.24)'], [3.5, 'rgba(16, 20, 12, 0.4)']]) { g.fillStyle = tone; g.fill(slabsAt(mask, 4, by * 0.8, by)) }
}

function paintNumber(g, n) {
  g.font = '800 66px Poppins, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'
  const y = 73.5
  g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = 'rgba(212, 211, 200, 0.62)'; g.strokeText(n, 50, y)
  g.fillStyle = 'rgba(255, 255, 250, 0.85)'; g.fillText(n, 51.6, y + 2)
  g.fillStyle = INKS[n]; g.fillText(n, 50, y)
}

// A cane of bamboo with a red cloth. `off` is the shadow, which stays on the slab.
function paintFlag(g, off = 0) {
  const cloth = new Path2D('M40 16C51 10 60 21 81 17C77 25 78 34 82 42C64 47 53 36 40 43Z')
  g.lineCap = 'round'
  if (off) {
    g.save(); g.translate(9, 11); g.fillStyle = g.strokeStyle = 'rgba(4, 8, 4, 0.36)'; g.lineWidth = 5; g.beginPath(); g.moveTo(32, 72); g.lineTo(38, 14); g.stroke(); g.fill(cloth); g.restore()
    return
  }
  g.fillStyle = 'rgba(0, 0, 0, 0.5)'; g.beginPath(); g.ellipse(36, 84, 8, 4, 0, 0, 7); g.fill()
  const cane = g.createLinearGradient(33, 0, 41, 0); cane.addColorStop(0, '#f1e3a6'); cane.addColorStop(0.5, '#d2b45c'); cane.addColorStop(1, '#7d6526')
  g.lineWidth = 6.4; g.strokeStyle = 'rgba(20, 18, 6, 0.6)'; g.beginPath(); g.moveTo(36, 84); g.lineTo(38.6, 11); g.stroke()
  g.lineWidth = 5; g.strokeStyle = cane; g.beginPath(); g.moveTo(36, 84); g.lineTo(38.6, 11); g.stroke()
  g.lineWidth = 1.3; g.strokeStyle = 'rgba(80, 58, 14, 0.75)'; for (const y of [66, 49]) { g.beginPath(); g.moveTo(33.6, y); g.lineTo(40.4, y); g.stroke() }
  const red = g.createLinearGradient(40, 0, 82, 10); red.addColorStop(0, '#c62a18'); red.addColorStop(0.32, '#f4543a'); red.addColorStop(0.62, '#e23e27'); red.addColorStop(1, '#ff6a4a')
  g.fillStyle = red; g.fill(cloth)
  g.lineWidth = 1.4; g.strokeStyle = '#ffd9cc'; g.stroke(cloth)
  g.fillStyle = 'rgba(255, 246, 236, 0.92)'; g.fill(new Path2D('M40 16L45.4 14.6L45.4 41.2L40 43Z'))
}

const chalk = (g, paint) => { g.lineCap = g.lineJoin = 'round'; for (const [w, a, by] of [[10, 'rgba(0,0,0,0.4)', 1.6], [7.4, '#f4f1e2', 0]]) { g.save(); g.translate(by, by); g.lineWidth = w; g.strokeStyle = a; paint(); g.restore() } }

function paintPit(g, burnt) {
  const next = seeded(burnt ? 77 : 78), soil = new Path2D()
  g.fillStyle = BED; g.fillRect(0, 0, 100, 100)
  speckle(g, next, 90, ['rgba(96, 124, 52, 0.4)', 'rgba(0, 0, 0, 0.3)'], 3)
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, d = 43 + next() * 5; soil.lineTo(50 + Math.cos(a) * d, 50 + Math.sin(a) * d) }
  soil.closePath()
  g.lineWidth = 3; g.strokeStyle = 'rgba(190, 200, 150, 0.4)'; g.save(); g.translate(1.6, 2); g.stroke(soil); g.restore()
  const dark = g.createRadialGradient(54, 56, 4, 50, 50, 50)
  for (const [at, tone] of burnt ? [[0, '#ffd27a'], [0.3, '#ff7a2c'], [0.62, '#a8290c'], [1, '#2b0f08']] : [[0, '#4d3c2b'], [0.7, '#33271b'], [1, '#1d150d']]) dark.addColorStop(at, tone)
  g.save(); g.clip(soil); g.fillStyle = dark; g.fillRect(0, 0, 100, 100)
  speckle(g, next, 110, burnt ? ['rgba(255,190,90,0.4)', 'rgba(20,6,2,0.4)'] : ['rgba(180,150,110,0.3)', 'rgba(0,0,0,0.3)'], 2.4)
  g.lineWidth = 9; g.strokeStyle = 'rgba(0, 0, 0, 0.42)'; g.save(); g.translate(2.5, 3); g.stroke(soil); g.restore()
  g.restore()
  // The mine: a ball of iron with eight horns.
  g.lineCap = 'round'
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.39, dx = Math.cos(a), dy = Math.sin(a)
    g.lineWidth = 8.6; g.strokeStyle = '#0c0d0e'; g.beginPath(); g.moveTo(50 + dx * 20, 50 + dy * 20); g.lineTo(50 + dx * 32, 50 + dy * 32); g.stroke()
    g.lineWidth = 5; g.strokeStyle = dx + dy < 0 ? '#a7aeb0' : '#63696b'; g.beginPath(); g.moveTo(50 + dx * 22, 50 + dy * 22); g.lineTo(50 + dx * 31.5, 50 + dy * 31.5); g.stroke()
  }
  const iron = g.createRadialGradient(41, 39, 2, 50, 50, 26)
  for (const [at, tone] of [[0, '#aab2b4'], [0.3, '#5c6466'], [0.75, '#272b2d'], [1, '#0e1011']]) iron.addColorStop(at, tone)
  g.fillStyle = iron; g.beginPath(); g.arc(50, 50, 24, 0, 7); g.fill()
  g.lineWidth = 1.6; g.strokeStyle = 'rgba(0,0,0,0.7)'; g.stroke()
  g.lineWidth = 2; g.strokeStyle = 'rgba(0, 0, 0, 0.45)'; g.beginPath(); g.ellipse(50, 50, 23, 8, -0.5, 0.2, Math.PI - 0.2); g.stroke()
  g.fillStyle = 'rgba(255, 255, 255, 0.75)'; g.beginPath(); g.ellipse(40.5, 38.5, 4.6, 3, -0.7, 0, 7); g.fill()
}

function paintBloom(g, kind) {
  const next = seeded(kind * 53 + 11)
  for (let i = 0; i < 3 + kind % 3; i++) {
    const side = Math.floor(next() * 4), t = 12 + next() * 76, [x, y] = [[t, 13], [87, t], [t, 87], [13, t]][side], r = 6 + next() * 4, turn = next() * 6
    g.fillStyle = 'rgba(8, 14, 4, 0.4)'; g.beginPath(); g.arc(x + 2, y + 2.6, r * 1.15, 0, 7); g.fill()
    for (let a = 0; a < 5; a++) { const q = turn + (a / 5) * Math.PI * 2; g.fillStyle = a % 2 ? '#fbe4ea' : '#fff4f4'; g.beginPath(); g.ellipse(x + Math.cos(q) * r * 0.62, y + Math.sin(q) * r * 0.62, r * 0.62, r * 0.48, q, 0, 7); g.fill() }
    g.fillStyle = '#e8a33c'; g.beginPath(); g.arc(x, y, r * 0.3, 0, 7); g.fill()
  }
}

export default function makeStones(c) {
  const made = new Map()
  const once = (key, paint, wide = 1) => {
    let own = made.get(key)
    if (!own) {
      own = document.createElement('canvas')
      own.width = own.height = Math.max(1, Math.round(c * wide))
      const g = own.getContext('2d')
      g.scale(own.width / (100 * wide), own.width / (100 * wide))
      paint(g)
      made.set(key, own)
    }
    return own
  }
  const slab = (kind, how) => once(`slab ${kind} ${how ?? ''}`, (g) => {
    if (!how) return paintSlab(g, kind)
    // Pressed, a slab sinks into its bed; under the pointer it is a shade lighter.
    const plain = slab(kind), by = how === 'down' ? 0.95 : 1
    g.translate(50, 50); g.scale(by, by); g.drawImage(plain, -50, -50, 100, 100)
    g.globalCompositeOperation = 'source-atop'
    g.fillStyle = how === 'down' ? 'rgba(6, 10, 6, 0.36)' : 'rgba(238, 246, 230, 0.13)'
    g.fillRect(-50, -50, 100, 100)
  })
  return {
    c,
    fresh: () => made.clear(), // the font has come
    slab,
    gravel: (mask) => once(`gravel ${mask}`, (g) => paintGravel(g, mask)),
    number: (n) => once(`number ${n}`, (g) => paintNumber(g, n)),
    flag: () => once('flag', (g) => paintFlag(g)),
    shade: () => once('shade', (g) => paintFlag(g, 1)),
    ask: () => once('ask', (g) => chalk(g, () => { g.beginPath(); g.arc(50, 36, 16, Math.PI * 0.94, Math.PI * 2.24); g.quadraticCurveTo(50, 52, 50, 62); g.stroke(); g.beginPath(); g.moveTo(50, 78); g.lineTo(50, 78.6); g.stroke() })),
    wrong: () => once('wrong', (g) => {
      g.save(); g.globalAlpha = 0.75; g.translate(30, 84); g.rotate(1.12); g.scale(0.8, 0.8); g.translate(-36, -84); paintFlag(g); g.restore()
      chalk(g, () => { g.beginPath(); g.moveTo(24, 24); g.lineTo(76, 76); g.moveTo(76, 24); g.lineTo(24, 76); g.stroke() })
    }),
    pit: () => once('pit', (g) => paintPit(g, false)),
    hit: () => once('hit', (g) => paintPit(g, true)),
    bloom: (kind) => once(`bloom ${kind}`, (g) => paintBloom(g, kind)),
    // Soot on the eight cells around the one that went up.
    scorch: () => once('scorch', (g) => {
      const next = seeded(9)
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2 + next() * 0.2, far = 78 + next() * 62, wide = 0.07 + next() * 0.08, soot = g.createRadialGradient(150, 150, 30, 150, 150, far)
        soot.addColorStop(0, 'rgba(18, 10, 6, 0.62)'); soot.addColorStop(1, 'rgba(18, 10, 6, 0)')
        g.fillStyle = soot; g.beginPath(); g.moveTo(150, 150); g.lineTo(150 + Math.cos(a - wide) * far, 150 + Math.sin(a - wide) * far); g.lineTo(150 + Math.cos(a + wide) * far, 150 + Math.sin(a + wide) * far); g.fill()
      }
    }, 3),
  }
}
