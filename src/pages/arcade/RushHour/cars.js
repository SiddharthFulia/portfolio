// The vehicles of Rush Hour, seen from straight above. One square of the car
// park is 100 units. Everything is drawn around the middle of the vehicle with
// its nose to the right; `turn` is how it then stands on the deck, and the lamp
// on the mast at the upper left lights each one from the same side of the picture.
//
//   drawCar(ctx, stamp, { kind, colour, long }, x, y, turn)    x, y: its middle
//   kindOf(i, long, name)                                      which build it is
//   LAMPS[kind]                                                where its lights sit
import { seeded } from '../../../components/arcade/canvasArt.js'

const LIGHT = [-0.47, -0.88]
const part = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
// k from -1 (black) to 1 (white).
export const tone = (hex, k, a = 1) => {
  const to = k < 0 ? 8 : 255, by = Math.abs(k)
  return `rgba(${[0, 1, 2].map((i) => Math.round(part(hex, i) + (to - part(hex, i)) * by)).join(',')},${a})`
}
const slab = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
const line = (g, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke() }
const both = (does) => { does(1); does(-1) }

export const SIZE = { 2: [178, 76], 3: [280, 82] } // length and width of the bodies
const SHORT = ['saloon', 'hatch', 'estate', 'coupe', 'pickup', 'saloon', 'softtop', 'estate'], LONG = ['box', 'camper', 'flatbed', 'tanker', 'bus']
export const kindOf = (i, long, name) => (!i ? 'red' : long === 3 ? LONG[i % 5] : name === 'yellow' ? 'taxi' : SHORT[(i * 3 + 1) % 8])

// Middle of the lamps, as [from the middle of the vehicle, from its long axis].
export const lampsOf = (long, kind) => { const [l, w] = SIZE[long]; return { front: [l / 2 - (long === 3 ? 4 : 9), w / 2 - (long === 3 ? 13 : 14)], rear: [-l / 2 + (kind === 'red' ? 3 : 4), w / 2 - 14] } }

/* ── The body of a car ─────────────────────────────── */
function outline(g, l, w, nose = 15, tail = 11, grow = 0) {
  const x = l / 2 + grow, y = w / 2 + grow
  g.beginPath()
  g.moveTo(-x + tail, -y + 1.5)
  g.bezierCurveTo(-x * 0.62, -y - 0.6, -x * 0.5, -y, -x * 0.3, -y + 0.8)
  g.bezierCurveTo(x * 0.2, -y + 0.8, x * 0.4, -y - 0.8, x * 0.66, -y + 0.6)
  g.bezierCurveTo(x - nose * 0.7, -y + 2.5, x - 3, -y + nose * 0.8, x - 1, -y + nose * 1.5)
  g.quadraticCurveTo(x + 1.6, 0, x - 1, y - nose * 1.5)
  g.bezierCurveTo(x - 3, y - nose * 0.8, x - nose * 0.7, y - 2.5, x * 0.66, y - 0.6)
  g.bezierCurveTo(x * 0.4, y + 0.8, x * 0.2, y - 0.8, -x * 0.3, y - 0.8)
  g.bezierCurveTo(-x * 0.5, y, -x * 0.62, y + 0.6, -x + tail, y - 1.5)
  g.bezierCurveTo(-x + 3, y - 2.5, -x, y - tail, -x, y - tail * 1.6)
  g.quadraticCurveTo(-x - 1.2, 0, -x, -y + tail * 1.6)
  g.bezierCurveTo(-x, -y + tail, -x + 3, -y + 2.5, -x + tail, -y + 1.5)
  g.closePath()
}
// The shade on the wet ground, away from the lamp, and the dark under the sills.
function ground(g, path, lx, ly) {
  for (const [d, a, grow] of [[13, 0.13, 3], [9, 0.18, 2], [5, 0.26, 1.5], [1.5, 0.4, 2.5]]) { g.save(); g.translate(-lx * d, -ly * d); g.fillStyle = `rgba(1,3,9,${a})`; path(grow); g.fill(); g.restore() }
}
function wheels(g, l, w, at) {
  g.fillStyle = '#07080b'
  for (const x of at) both((s) => { slab(g, x - 15, s > 0 ? w / 2 - 7 : -w / 2 - 2, 30, 9, 3.5); g.fill() })
}
// Lacquer: round towards the sides, light from the lamp, sky in the middle.
function lacquer(g, colour, l, w, lx, ly) {
  g.fillStyle = colour; g.fillRect(-l / 2 - 4, -w / 2 - 4, l + 8, w + 8)
  const across = g.createLinearGradient(0, -w / 2, 0, w / 2)
  for (const [at, c] of [[0, 'rgba(3,5,14,0.52)'], [0.1, 'rgba(3,5,14,0.16)'], [0.26, 'rgba(255,255,255,0.1)'], [0.5, 'rgba(255,255,255,0.03)'], [0.74, 'rgba(255,255,255,0.1)'], [0.9, 'rgba(3,5,14,0.16)'], [1, 'rgba(3,5,14,0.52)']]) across.addColorStop(at, c)
  g.fillStyle = across; g.fillRect(-l / 2 - 4, -w / 2 - 4, l + 8, w + 8)
  const r = l * 0.3 + w * 0.42, lamp = g.createLinearGradient(lx * r, ly * r, -lx * r, -ly * r)
  for (const [at, c] of [[0, 'rgba(255,244,218,0.4)'], [0.36, 'rgba(255,244,218,0.07)'], [0.62, 'rgba(4,8,24,0.08)'], [1, 'rgba(4,8,24,0.46)']]) lamp.addColorStop(at, c)
  g.fillStyle = lamp; g.fillRect(-l / 2 - 4, -w / 2 - 4, l + 8, w + 8)
}
// The night sky and one lamp in a pane.
function glass(g, path, lx, ly, l = 60, w = 60) {
  const sky = g.createLinearGradient(lx * l * 0.5, ly * w * 0.5, -lx * l * 0.5, -ly * w * 0.5)
  sky.addColorStop(0, '#5d7794'); sky.addColorStop(0.3, '#26364a'); sky.addColorStop(1, '#0a0f18')
  g.fillStyle = sky; path(); g.fill()
}
function drops(g, l, w, seed, many = 46) {
  const any = seeded(seed * 97 + 13)
  for (let i = 0; i < many; i++) {
    const x = (any() - 0.5) * l * 0.93, y = (any() - 0.5) * w * 0.84, r = 0.4 + any() ** 3 * 1.2
    g.fillStyle = 'rgba(2,4,12,0.2)'; g.beginPath(); g.arc(x + 0.4, y + 0.5, r, 0, 7); g.fill()
    g.fillStyle = `rgba(240,247,255,${0.3 + any() * 0.5})`; g.beginPath(); g.arc(x - 0.1, y - 0.15, r * 0.72, 0, 7); g.fill()
  }
}
function lampGlass(g, l, w, front, on) {
  both((s) => {
    const x = l / 2, y = s * (w / 2 - 14)
    g.fillStyle = on ? '#fffbe8' : '#c9d4de'; g.beginPath()
    if (front) { g.moveTo(x - 3.4, y - s * 6.5); g.quadraticCurveTo(x - 4.4, y + s * 5, x - 17, y + s * 9.6); g.quadraticCurveTo(x - 17, y + s * 3, x - 8.6, y - s * 5) } else { g.moveTo(-x + 2, y - s * 9); g.quadraticCurveTo(-x + 1.6, y + s * 7, -x + 14, y + s * 10.6); g.quadraticCurveTo(-x + 12, y + s * 4, -x + 6.4, y - s * 8.6); g.fillStyle = '#a3131f' }
    g.closePath(); g.fill()
    g.strokeStyle = 'rgba(4,6,12,0.55)'; g.lineWidth = 0.9; g.stroke()
    if (front) { g.fillStyle = 'rgba(30,40,54,0.5)'; g.beginPath(); g.arc(x - 9, y + s * 1.6, 2.5, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - 9.6, y + s * 1.2, 1.1, 0, 7); g.fill() } else { g.fillStyle = 'rgba(255,150,140,0.75)'; g.fillRect(-x + 3.4, y - s * 2 - 2, 1.4, 5) }
  })
}

// front and back: where the glass begins and ends; roof: the lid between them.
const CAR = {
  red:     { front: 45, back: -60, roof: [-38, 20], nose: 17, spoiler: true, stripes: true },
  saloon:  { front: 43, back: -58, roof: [-37, 20], sun: true },
  taxi:    { front: 43, back: -58, roof: [-37, 20], sign: true },
  hatch:   { front: 47, back: -75, roof: [-58, 23], nose: 18, tail: 14 },
  estate:  { front: 45, back: -80, roof: [-68, 21], rails: true },
  coupe:   { front: 36, back: -63, roof: [-32, 8], nose: 20, tail: 15, spoiler: true, vents: true },
  softtop: { front: 34, back: -46, roof: [-42, 16], nose: 18, soft: true },
  pickup:  { front: 45, back: -13, roof: [-6, 23], bed: true },
}
function car(g, { kind, colour }, lx, ly, seed) {
  const [l, w] = SIZE[2], c = CAR[kind], shape = (grow) => outline(g, l, w, c.nose, c.tail, grow)
  ground(g, shape, lx, ly)
  wheels(g, l, w, [54, -55])
  // Mirrors
  both((s) => { g.fillStyle = tone(colour, -0.35); g.beginPath(); g.ellipse(c.front - 9, s * (w / 2 + 3.4), 3.4, 5, s * -0.35, 0, 7); g.fill(); g.fillStyle = tone(colour, 0.2); g.beginPath(); g.ellipse(c.front - 8.4, s * (w / 2 + 3), 2, 3.6, s * -0.35, 0, 7); g.fill() })
  g.save(); shape(0); g.clip()
  lacquer(g, colour, l, w, lx, ly)

  // Bonnet: two creases that run to the lamps, and the gap around it.
  g.strokeStyle = 'rgba(2,4,12,0.42)'; g.lineWidth = 1.1
  g.beginPath(); g.moveTo(c.front + 1, -w / 2 + 8); g.quadraticCurveTo(l / 2 - 16, -w / 2 + 9, l / 2 - 8, -w / 2 + 21); g.quadraticCurveTo(l / 2 - 5.5, 0, l / 2 - 8, w / 2 - 21); g.quadraticCurveTo(l / 2 - 16, w / 2 - 9, c.front + 1, w / 2 - 8); g.stroke()
  both((s) => { g.strokeStyle = 'rgba(255,255,255,0.2)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(c.front + 4, s * 19); g.quadraticCurveTo(l / 2 - 26, s * 17, l / 2 - 10, s * 12); g.stroke(); g.strokeStyle = 'rgba(2,4,12,0.24)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(c.front + 4, s * 20.6); g.quadraticCurveTo(l / 2 - 26, s * 18.6, l / 2 - 10, s * 13.4); g.stroke() })
  g.fillStyle = '#0b0e14'; slab(g, l / 2 - 4.6, -15, 3.4, 30, 1.6); g.fill()
  if (c.vents) both((s) => { g.fillStyle = 'rgba(3,5,12,0.7)'; g.save(); g.translate(62, s * 11); g.rotate(s * -0.25); for (const x of [0, 5, 10]) g.fillRect(x - 6, -4.5, 2.2, 9); g.restore() })
  if (c.stripes) for (const y of [-7.6, 7.6]) { g.fillStyle = 'rgba(255,246,238,0.92)'; g.fillRect(-l / 2, y - 3.6, l, 7.2) }

  // Boot or bed
  if (c.bed) {
    g.fillStyle = '#0d1016'; slab(g, -l / 2 + 7, -w / 2 + 8, 66, w - 16, 4); g.fill()
    g.save(); g.clip()
    for (let y = -w / 2 + 11; y < w / 2 - 9; y += 6.4) { g.fillStyle = 'rgba(150,170,196,0.13)'; g.fillRect(-l / 2 + 7, y, 66, 2.6) }
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(lx < 0 ? -l / 2 + 7 : -l / 2 + 65, -w / 2, 8, w); g.fillRect(-l / 2, ly < 0 ? -w / 2 + 8 : w / 2 - 16, 80, 8)
    // What lies in it: a tool chest and a coil of rope.
    slab(g, -33, -24, 15, 48, 2.5); g.fillStyle = '#6d7883'; g.fill(); g.fillStyle = 'rgba(255,255,255,0.32)'; g.fillRect(-32, -23, 3, 46); g.fillStyle = '#20262e'; g.fillRect(-24, -13, 4, 6); g.fillRect(-24, 8, 4, 6)
    g.strokeStyle = '#d18a35'; for (const r of [12, 8.6, 5.2]) { g.lineWidth = 2.5; g.beginPath(); g.arc(-60, 9, r, 0, 7); g.stroke() }
    g.restore()
    g.strokeStyle = tone(colour, 0.42, 0.7); g.lineWidth = 1.4; slab(g, -l / 2 + 6, -w / 2 + 7, 68, w - 14, 5); g.stroke()
  } else if (c.back > -72) {
    g.strokeStyle = 'rgba(2,4,12,0.42)'; g.lineWidth = 1.1
    g.beginPath(); g.moveTo(c.back - 2, -w / 2 + 10); g.lineTo(-l / 2 + 9, -w / 2 + 13); g.quadraticCurveTo(-l / 2 + 6.5, 0, -l / 2 + 9, w / 2 - 13); g.lineTo(c.back - 2, w / 2 - 10); g.stroke()
  }

  // The cabin: one dark pane all round, pillars in the colour, the lid on top.
  const [r0, r1] = c.roof, side = w / 2 - 7.5
  const pane = () => { g.beginPath(); g.moveTo(c.back + 9, -side + 4); g.quadraticCurveTo((r0 + r1) / 2, -side - 2.6, c.front - 14, -side + 1.5); g.quadraticCurveTo(c.front + 6, 0, c.front - 14, side - 1.5); g.quadraticCurveTo((r0 + r1) / 2, side + 2.6, c.back + 9, side - 4); g.quadraticCurveTo(c.back - 5, 0, c.back + 9, -side + 4); g.closePath() }
  g.fillStyle = 'rgba(2,4,12,0.4)'; g.save(); g.translate(-lx * 1.6, -ly * 1.6); pane(); g.fill(); g.restore()
  glass(g, pane, lx, ly, l * 0.62, w)
  const top = side - 7.5
  g.save(); pane(); g.clip()
  g.strokeStyle = tone(colour, -0.12); g.lineWidth = 4.4
  both((s) => { line(g, r1 - 2, s * (top - 1), c.front - 9, s * (side + 1)); line(g, r0 + 2, s * (top - 1), c.back + 6, s * (side + 1)); g.lineWidth = 3; line(g, (r0 + r1) / 2 - 1, s * top, (r0 + r1) / 2 - 1, s * (side + 3)); g.lineWidth = 4.4 })
  g.restore()
  // A lamp that slides over the windscreen.
  g.save(); pane(); g.clip(); g.fillStyle = 'rgba(210,228,250,0.2)'; g.beginPath(); g.moveTo(r1 + 8, -side); g.lineTo(r1 + 17, -side); g.lineTo(r1 + 25, side); g.lineTo(r1 + 11, side); g.fill()
  g.strokeStyle = 'rgba(3,5,10,0.9)'; g.lineWidth = 1.5; line(g, c.front - 3, -4, r1 + 9, -19); line(g, c.front - 3, 14, r1 + 9, 0); g.restore()
  if (!c.bed) { g.strokeStyle = 'rgba(255,120,90,0.16)'; g.lineWidth = 0.7; for (let y = -16; y <= 16; y += 5.4) line(g, c.back + 5, y, r0 - 3, y) }

  const lid = () => slab(g, r0, -top, r1 - r0, top * 2, 9)
  g.save(); g.translate(-lx * 1.4, -ly * 1.4); g.fillStyle = 'rgba(2,4,12,0.45)'; lid(); g.fill(); g.restore()
  g.save(); lid(); g.clip()
  if (c.soft) {
    g.fillStyle = '#23262e'; g.fillRect(r0, -top, r1 - r0, top * 2)
    for (let x = r0 + 13; x < r1; x += 14) { g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(x, -top, 2, top * 2); g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x + 2, -top, 2.4, top * 2) }
  } else { g.fillStyle = tone(colour, 0.1); g.fillRect(r0, -top, r1 - r0, top * 2) }
  const shine = g.createLinearGradient((r0 + r1) / 2 + lx * 34, ly * top * 1.1, (r0 + r1) / 2 - lx * 34, -ly * top * 1.1)
  shine.addColorStop(0, `rgba(255,248,230,${c.soft ? 0.24 : 0.46})`); shine.addColorStop(0.42, 'rgba(255,248,230,0.04)'); shine.addColorStop(1, 'rgba(4,8,24,0.36)')
  g.fillStyle = shine; g.fillRect(r0, -top, r1 - r0, top * 2)
  if (c.stripes) for (const y of [-7.6, 7.6]) { g.fillStyle = 'rgba(255,246,238,0.92)'; g.fillRect(r0, y - 3.6, r1 - r0, 7.2) }
  g.restore()
  g.strokeStyle = tone(c.soft ? '#4a505c' : colour, 0.5, 0.55); g.lineWidth = 1; lid(); g.stroke()
  if (c.sun) { glass(g, () => slab(g, r1 - 30, -top + 6, 23, top * 2 - 12, 4), lx, ly, 26, 40); g.strokeStyle = 'rgba(2,4,12,0.6)'; g.lineWidth = 1; g.stroke() }
  if (c.rails) both((s) => { g.fillStyle = 'rgba(2,4,12,0.5)'; g.fillRect(r0 + 5, s * (top - 3.6) - 0.4, r1 - r0 - 10, 3.6); g.fillStyle = '#cfd8e2'; g.fillRect(r0 + 5, s * (top - 3.6) - 1.4, r1 - r0 - 10, 2) })
  if (c.sign) {
    for (let i = 0; i < 9; i++) for (const [row, y] of [[0, -w / 2 + 3.4], [1, -w / 2 + 6.4], [0, w / 2 - 9], [1, w / 2 - 6]]) if ((i + row) % 2) { g.fillStyle = '#14161c'; g.fillRect(-32 + i * 7, y, 7, 3) }
    g.fillStyle = 'rgba(2,4,12,0.5)'; slab(g, -14.5 - lx * 2, -17 - ly * 2, 13, 34, 3); g.fill()
    g.fillStyle = '#fff6d6'; slab(g, -14.5, -17, 13, 34, 3); g.fill(); g.save(); g.translate(-8, 0); g.rotate(-Math.PI / 2); g.fillStyle = '#14161c'; g.font = '800 10px Poppins, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TAXI', 0, 0.8); g.restore()
  }
  // Doors
  g.strokeStyle = 'rgba(2,4,12,0.44)'; g.lineWidth = 1
  both((s) => { for (const x of c.bed ? [c.front - 14, c.back + 2] : [c.front - 14, (r0 + r1) / 2 - 1, r0 + 1]) line(g, x, s * side, x - 1, s * w / 2); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect((r0 + r1) / 2 + 3, s * (w / 2 - 3.5) - 0.7, 6, 1.4) })
  if (c.spoiler) { g.fillStyle = 'rgba(2,4,12,0.45)'; slab(g, -l / 2 + 5.5, -w / 2 + 9, 8, w - 18, 3); g.fill(); g.fillStyle = tone(colour, -0.2); slab(g, -l / 2 + 3.5, -w / 2 + 9, 7.4, w - 18, 3); g.fill(); g.fillStyle = tone(colour, 0.45, 0.8); g.fillRect(-l / 2 + 4.5, -w / 2 + 12, 1.4, w - 24) }
  lampGlass(g, l, w, true, kind === 'red'); lampGlass(g, l, w, false)
  drops(g, l, w, seed)
  rim(g, () => shape(-0.6), lx, ly, l, w)
  g.restore()
}
// A thin bright edge on the side of the lamp, a dark one on the other.
function rim(g, path, lx, ly, l, w) {
  const e = g.createLinearGradient(lx * l * 0.4, ly * w * 0.55, -lx * l * 0.4, -ly * w * 0.55)
  e.addColorStop(0, 'rgba(255,250,236,0.85)'); e.addColorStop(0.42, 'rgba(255,250,236,0.12)'); e.addColorStop(1, 'rgba(1,3,10,0.6)')
  g.strokeStyle = e; g.lineWidth = 1.7; path(); g.stroke()
}

/* ── Trucks, vans and buses ────────────────────────── */
function cab(g, colour, x0, w, lx, ly) {
  // x0 is its back; the nose is at 140.
  const x1 = 138, y = w / 2 - 1, path = () => { g.beginPath(); g.moveTo(x0, -y); g.lineTo(x1 - 14, -y); g.quadraticCurveTo(x1 - 1, -y + 1, x1, -y + 15); g.quadraticCurveTo(x1 + 2.5, 0, x1, y - 15); g.quadraticCurveTo(x1 - 1, y - 1, x1 - 14, y); g.lineTo(x0, y); g.closePath() }
  both((s) => { g.fillStyle = '#0a0d13'; slab(g, x1 - 17, s > 0 ? y + 1 : -y - 7, 6, 6, 2); g.fill() })
  g.save(); path(); g.clip()
  g.translate((x0 + x1) / 2, 0); lacquer(g, colour, x1 - x0, w, lx, ly); g.translate(-(x0 + x1) / 2, 0)
  const pane = () => { g.beginPath(); g.moveTo(x1 - 22, -y + 6); g.quadraticCurveTo(x1 - 10, -y + 8, x1 - 8, -y + 17); g.quadraticCurveTo(x1 - 5.5, 0, x1 - 8, y - 17); g.quadraticCurveTo(x1 - 10, y - 8, x1 - 22, y - 6); g.quadraticCurveTo(x1 - 17, 0, x1 - 22, -y + 6); g.closePath() }
  glass(g, pane, lx, ly, 40, w * 1.2)
  g.strokeStyle = 'rgba(3,5,10,0.9)'; g.lineWidth = 1.5; line(g, x1 - 8, -6, x1 - 17, -22); line(g, x1 - 8, 18, x1 - 17, 2)
  both((s) => { g.fillStyle = '#0c121b'; g.fillRect(x1 - 40, s > 0 ? y - 5.4 : -y + 1.4, 17, 4) })
  // Roof with a deflector
  g.fillStyle = 'rgba(255,255,255,0.13)'; slab(g, x0 + 5, -y + 10, x1 - x0 - 32, w - 22, 6); g.fill()
  g.strokeStyle = 'rgba(2,4,12,0.4)'; g.lineWidth = 1; g.stroke()
  for (const yy of [-22, -11, 0, 11, 22]) { g.fillStyle = 'rgba(2,4,12,0.5)'; g.fillRect(x1 - 30, yy - 2, 4, 4.6); g.fillStyle = '#ffcf7a'; g.fillRect(x1 - 30, yy - 2, 3.4, 3.4) }
  both((s) => { g.fillStyle = '#c9d4de'; slab(g, x1 - 7, s * (w / 2 - 14) - 5.5, 5.4, 11, 2); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(x1 - 5, s * (w / 2 - 14) - 3, 2, 5) })
  rim(g, path, lx, ly, 60, w)
  g.restore()
}
function rear(g, w) { both((s) => { g.fillStyle = '#a3131f'; slab(g, -139.4, s * (w / 2 - 14) - 7, 5.4, 14, 1.6); g.fill(); g.fillStyle = 'rgba(255,160,150,0.7)'; g.fillRect(-138.4, s * (w / 2 - 14) - 3, 1.3, 6) }) }
const hull = (g, x, y, w, h, r, grow = 0) => slab(g, x - grow, y - grow, w + grow * 2, h + grow * 2, r + grow)

function truck(g, { kind, colour }, lx, ly, seed) {
  const [l, w] = SIZE[3], h = w / 2, any = seeded(seed * 31 + 5)
  ground(g, (grow) => hull(g, -l / 2, -h, l, w, 9, grow), lx, ly)
  wheels(g, l, w, [104, -66, -100])
  if (kind === 'camper' || kind === 'bus') {
    const path = () => { g.beginPath(); g.moveTo(-l / 2 + 8, -h); g.lineTo(l / 2 - 20, -h); g.quadraticCurveTo(l / 2 - 2, -h + 1, l / 2 - 1, -h + 18); g.quadraticCurveTo(l / 2 + 1, 0, l / 2 - 1, h - 18); g.quadraticCurveTo(l / 2 - 2, h - 1, l / 2 - 20, h); g.lineTo(-l / 2 + 8, h); g.quadraticCurveTo(-l / 2, h, -l / 2, h - 9); g.lineTo(-l / 2, -h + 9); g.quadraticCurveTo(-l / 2, -h, -l / 2 + 8, -h); g.closePath() }
    both((s) => { g.fillStyle = '#0a0d13'; slab(g, l / 2 - 19, s > 0 ? h : -h - 7, 6, 7, 2); g.fill() })
    g.save(); path(); g.clip(); lacquer(g, colour, l, w, lx, ly)
    const pane = () => { g.beginPath(); g.moveTo(l / 2 - 22, -h + 5); g.quadraticCurveTo(l / 2 - 8, -h + 8, l / 2 - 6, -h + 18); g.quadraticCurveTo(l / 2 - 4, 0, l / 2 - 6, h - 18); g.quadraticCurveTo(l / 2 - 8, h - 8, l / 2 - 22, h - 5); g.quadraticCurveTo(l / 2 - 15, 0, l / 2 - 22, -h + 5); g.closePath() }
    glass(g, pane, lx, ly, 40, w * 1.2)
    g.strokeStyle = 'rgba(3,5,10,0.9)'; g.lineWidth = 1.6; line(g, l / 2 - 7, -4, l / 2 - 16, -24); line(g, l / 2 - 7, 22, l / 2 - 16, 2)
    both((s) => { for (let x = -118; x < 96; x += 36) { g.fillStyle = '#0c121b'; g.fillRect(x, s > 0 ? h - 5 : -h + 1.4, 31, 3.6) } })
    // The roof, a little narrower, with a pale panel.
    g.fillStyle = 'rgba(255,255,255,0.15)'; slab(g, -l / 2 + 9, -h + 9, l - 38, w - 18, 7); g.fill()
    if (kind === 'camper') both((s) => { g.fillStyle = 'rgba(250,246,236,0.88)'; g.fillRect(-l / 2 + 12, s * (h - 15) - 1.6, l - 46, 3.2) })
    g.strokeStyle = 'rgba(2,4,12,0.34)'; g.lineWidth = 1.2; g.stroke()
    if (kind === 'camper') {
      // Solar panel, roof window, vent, rolled awning, a surfboard.
      raised(g, -108, -26, 62, 40, 2, '#16233f', lx, ly); g.strokeStyle = 'rgba(150,190,240,0.34)'; g.lineWidth = 0.8; for (let x = -98; x < -48; x += 10.4) line(g, x, -26, x, 14); for (const y of [-13, 0]) line(g, -108, y, -46, y); g.fillStyle = 'rgba(180,214,255,0.2)'; g.beginPath(); g.moveTo(-100, -26); g.lineTo(-84, -26); g.lineTo(-100, 14); g.lineTo(-108, 14); g.lineTo(-108, 0); g.fill()
      raised(g, -28, -22, 36, 34, 5, '#cfd9e4', lx, ly); glass(g, () => slab(g, -24, -18, 28, 26, 3), lx, ly, 30, 30)
      raised(g, 26, -14, 17, 17, 4, '#aeb9c6', lx, ly); g.strokeStyle = '#5c6673'; g.lineWidth = 1.2; for (const y of [-10, -6, -2]) line(g, 29, y, 40, y)
      g.fillStyle = 'rgba(2,4,12,0.4)'; g.beginPath(); g.ellipse(-20 - lx * 3, 24 - ly * 3, 62, 6.4, 0, 0, 7); g.fill(); g.fillStyle = '#f4ead2'; g.beginPath(); g.ellipse(-20, 24, 62, 6.2, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(190,70,40,0.85)'; g.fillRect(-76, 23.2, 112, 1.6)
    } else {
      for (const x of [-92, -10, 62]) { raised(g, x - 16, -17, 32, 34, 5, tone(colour, 0.3), lx, ly); g.strokeStyle = 'rgba(2,4,12,0.4)'; g.lineWidth = 1; slab(g, x - 11, -12, 22, 24, 3); g.stroke() }
      raised(g, -62, -22, 32, 44, 3, '#b9c3cf', lx, ly); g.fillStyle = 'rgba(12,16,24,0.7)'; for (let y = -17; y < 18; y += 5.5) g.fillRect(-58, y, 24, 2.4)
      g.fillStyle = 'rgba(255,255,255,0.5)'; both((s) => g.fillRect(-l / 2 + 12, s * (h - 13) - 0.8, l - 48, 1.6))
    }
    both((s) => { g.fillStyle = '#c9d4de'; slab(g, l / 2 - 7, s * (h - 13) - 5, 5, 10, 2); g.fill() })
    drops(g, l, w, seed, 70); rear(g, w); rim(g, path, lx, ly, l * 0.7, w)
    g.restore()
    return
  }

  // Frame between cab and load
  g.fillStyle = '#12161d'; g.fillRect(-132, -h + 12, 240, w - 24)
  g.fillStyle = '#3b444f'; g.fillRect(74, -14, 14, 28); g.fillStyle = '#c8d2dc'; both((s) => { g.beginPath(); g.arc(81, s * 24, 4, 0, 7); g.fill() })
  cab(g, kind === 'flatbed' ? colour : kind === 'tanker' ? colour : tone(colour, -0.18), 86, w, lx, ly)
  const x0 = -l / 2 + 1, long = 215
  if (kind === 'box') {
    const path = () => slab(g, x0, -h, long, w, 4)
    g.save(); path(); g.clip(); g.translate(x0 + long / 2, 0); lacquer(g, colour, long, w, lx, ly); g.translate(-x0 - long / 2, 0)
    for (let x = x0 + 18; x < x0 + long - 8; x += 21.6) { g.fillStyle = 'rgba(2,4,12,0.2)'; g.fillRect(x, -h, 1.4, w); g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(x + 1.4, -h, 1.2, w) }
    g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 1; slab(g, x0 + 4, -h + 4, long - 8, w - 8, 2); g.stroke(); g.strokeStyle = 'rgba(2,4,12,0.34)'; slab(g, x0 + 5.4, -h + 5.4, long - 10.8, w - 10.8, 2); g.stroke()
    raised(g, 40, -24, 27, 48, 3, '#d7dfe8', lx, ly); g.fillStyle = '#1a212b'; g.beginPath(); g.arc(53.5, -10, 8.6, 0, 7); g.arc(53.5, 11, 8.6, 0, 7); g.fill(); g.strokeStyle = 'rgba(200,214,230,0.5)'; g.lineWidth = 1.3; for (const y of [-10, 11]) for (let a = 0; a < 3; a++) line(g, 53.5 - Math.cos(a * 1.05) * 8, y - Math.sin(a * 1.05) * 8, 53.5 + Math.cos(a * 1.05) * 8, y + Math.sin(a * 1.05) * 8)
    raised(g, -86, -15, 30, 30, 3, tone(colour, 0.34), lx, ly)
    drops(g, l, w, seed, 60); rim(g, path, lx, ly, long * 0.8, w); g.restore()
  } else if (kind === 'tanker') {
    const path = () => slab(g, x0, -h + 1, long, w - 2, 26)
    g.save(); path(); g.clip()
    g.fillStyle = colour; g.fillRect(x0, -h, long, w)
    const round = g.createLinearGradient(0, -h, 0, h), up = ly < 0 ? (v) => v : (v) => 1 - v
    for (const [at, c] of [[0, 'rgba(4,8,20,0.5)'], [0.16, 'rgba(255,255,255,0.18)'], [0.27, 'rgba(255,255,255,0.82)'], [0.36, 'rgba(255,255,255,0.2)'], [0.6, 'rgba(4,8,20,0.14)'], [0.86, 'rgba(4,8,20,0.58)'], [1, 'rgba(4,8,20,0.74)']].map(([a, c]) => [Math.abs(lx) > 0.7 ? 0.5 + (a - 0.5) * 0.98 : a, c])) round.addColorStop(up(at), c)
    g.fillStyle = round; g.fillRect(x0, -h, long, w)
    for (const x of [x0 + 30, x0 + 84, x0 + 138, x0 + 186]) { g.fillStyle = 'rgba(2,4,12,0.4)'; g.fillRect(x, -h, 3, w); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 3, -h, 1.4, w) }
    // The walkway along the top with three lids.
    g.fillStyle = 'rgba(14,18,26,0.76)'; g.fillRect(x0 + 24, -7, long - 48, 14); g.strokeStyle = 'rgba(190,206,224,0.45)'; g.lineWidth = 1; for (let x = x0 + 28; x < x0 + long - 26; x += 6) line(g, x, -6, x, 6)
    for (const x of [x0 + 58, x0 + 112, x0 + 163]) { g.fillStyle = 'rgba(2,4,12,0.5)'; g.beginPath(); g.arc(x - lx * 2.4, -ly * 2.4, 13, 0, 7); g.fill(); g.fillStyle = '#c4ced9'; g.beginPath(); g.arc(x, 0, 12.4, 0, 7); g.fill(); g.strokeStyle = 'rgba(20,28,40,0.6)'; g.lineWidth = 1.4; g.beginPath(); g.arc(x, 0, 8.6, 0, 7); g.stroke(); g.fillStyle = '#5a6674'; g.fillRect(x - 7, -1.6, 14, 3.2) }
    drops(g, l, w, seed, 54); rim(g, path, lx, ly, long * 0.8, w); g.restore()
  } else {
    // A bed of planks, the load under a sheet in the colour of the truck.
    g.save(); slab(g, x0, -h, long, w, 4); g.clip(); g.fillStyle = '#6d5136'; g.fillRect(x0, -h, long, w)
    for (let y = -h, i = 0; y < h; y += 9, i++) { g.fillStyle = ['#7a5c3e', '#6a4e33', '#745840'][i % 3]; g.fillRect(x0, y, long, 8.2); g.fillStyle = 'rgba(20,10,4,0.3)'; for (let k = 0; k < 5; k++) g.fillRect(x0 + any() * long, y + 2 + any() * 4, 12 + any() * 30, 0.8) }
    g.fillStyle = 'rgba(2,4,12,0.4)'; slab(g, x0 + 9 - lx * 7, -h + 7 - ly * 7, 124, w - 14, 9); g.fill()
    g.save(); slab(g, x0 + 9, -h + 7, 124, w - 14, 9); g.clip(); g.translate(x0 + 71, 0); lacquer(g, colour, 124, w - 14, lx, ly)
    for (let i = 0; i < 13; i++) { const x = -58 + any() * 116, d = any() * 22 - 11; g.strokeStyle = i % 2 ? 'rgba(255,255,255,0.17)' : 'rgba(2,4,12,0.22)'; g.lineWidth = 2 + any() * 3; g.beginPath(); g.moveTo(x, -h); g.quadraticCurveTo(x + d, 0, x - d * 0.4, h); g.stroke() }
    for (const x of [-34, 4, 40]) { g.fillStyle = '#e9d9a8'; g.fillRect(x, -h, 3.6, w); g.fillStyle = 'rgba(2,4,12,0.4)'; g.fillRect(x + 3.6, -h, 1.8, w) }
    g.restore()
    for (const [y, k] of [[-21, 0], [-7, 1], [7, 2], [21, 0]]) { const x = x0 + 141; g.fillStyle = 'rgba(2,4,12,0.45)'; slab(g, x - lx * 3, y - 6 - ly * 3, 66, 12, 6); g.fill(); const pipe = g.createLinearGradient(0, y - 6, 0, y + 6); ['#4b5866', '#cfdbe6', '#7c8998', '#2f3945'].forEach((c, i) => pipe.addColorStop(ly < 0 ? i / 3 : 1 - i / 3, c)); g.fillStyle = pipe; slab(g, x, y - 5.6, 64 - k * 5, 11.2, 2); g.fill(); g.fillStyle = '#0a0e14'; g.beginPath(); g.ellipse(x + 63 - k * 5, y, 2, 4.4, 0, 0, 7); g.fill() }
    drops(g, l, w, seed, 34)
    g.strokeStyle = tone(colour, -0.1); g.lineWidth = 5; slab(g, x0 + 2, -h + 2, long - 4, w - 4, 4); g.stroke(); rim(g, () => slab(g, x0 + 0.6, -h + 0.6, long - 1.2, w - 1.2, 4), lx, ly, long * 0.8, w)
    g.restore()
  }
  rear(g, w)
}
function raised(g, x, y, w, h, r, fill, lx, ly) {
  g.fillStyle = 'rgba(2,4,12,0.42)'; slab(g, x - lx * 3.4, y - ly * 3.4, w, h, r); g.fill()
  g.fillStyle = fill; slab(g, x, y, w, h, r); g.fill()
  g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 0.9; g.stroke()
}

/* ── A picture of each, made once ──────────────────── */
export const PAD = 26 // for the shade around it
export function drawCar(ctx, stamp, spec, x, y, turn, seed = 1) {
  const across = Math.abs(Math.sin(turn)) < 0.5, w = across ? spec.long * 100 : 100, h = across ? 100 : spec.long * 100
  stamp(ctx, `${spec.kind} ${spec.colour} ${spec.long} ${turn.toFixed(2)} ${seed}`, x - w / 2 - PAD, y - h / 2 - PAD, w + PAD * 2, h + PAD * 2, (g) => {
    g.translate(w / 2 + PAD, h / 2 + PAD); g.rotate(turn)
    const c = Math.cos(turn), s = Math.sin(turn), lx = LIGHT[0] * c + LIGHT[1] * s, ly = -LIGHT[0] * s + LIGHT[1] * c
    ;(spec.long === 3 ? truck : car)(g, spec, lx, ly, seed)
  })
}
