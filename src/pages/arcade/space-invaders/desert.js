// Where it takes place: an outpost in the desert. The first wave comes at
// dusk, and whoever holds out sees the night and the next morning.
//
//   HOURS                        the colours of each hour
//   clouds(view, hour)           long clouds, painted bit by bit (noise.js)
//   paintDesert(g, view, hour, clouds)
import { glow, seeded } from '../../../components/arcade/canvasArt'
import { makeNoise, paintSlowly, smooth } from '../../../components/arcade/noise'

export const GROUND = 562 // the line on which everything stands

// `sun`: where it stands (share of the width) and how high over the ground.
// `lit` is the light on edges, `far` to `near` the land, `sand` the ground.
export const HOURS = [
  { hue: '#ff9a4d', sky: ['#1a1030', '#4a1c4a', '#a83a45', '#f0803f', '#ffd07a'], sun: [0.72, 26, 46, '#fff0b8', '#ff9a4d'], cloud: [[92, 36, 84], [255, 142, 84]], far: '#9c4450', mid: '#5c2540', near: '#2c1230', lit: '#ffb46a', sand: ['#d9804a', '#8a4032', '#3c1a26'], stars: 0.3 },
  { hue: '#e0709a', sky: ['#0e0c2c', '#2b1a55', '#66306e', '#b84f74', '#f0926e'], sun: [0.72, -30, 46, '#ffd2a0', '#ff6f7c'], cloud: [[52, 34, 92], [226, 104, 128]], far: '#6c3a68', mid: '#3a2048', near: '#1a1030', lit: '#ff9a8c', sand: ['#9a5560', '#552c48', '#231430'], stars: 0.7 },
  { hue: '#8fb0ff', sky: ['#050818', '#0b1433', '#142450', '#22386c', '#3c5488'], sun: [0.24, 300, 30, '#f4f6ff', '#9ab4ff'], cloud: [[16, 26, 58], [92, 116, 176]], far: '#24345e', mid: '#141f42', near: '#0a1026', lit: '#a9c0f5', sand: ['#4a5a88', '#26315a', '#0e1430'], stars: 1, moon: true },
  { hue: '#ffc27a', sky: ['#22305e', '#4f5688', '#a8789a', '#f0a88c', '#ffe2a6'], sun: [0.2, 40, 40, '#fffbe0', '#ffc27a'], cloud: [[104, 96, 146], [255, 200, 160]], far: '#a8708c', mid: '#6a4568', near: '#342440', lit: '#ffdca4', sand: ['#eab077', '#a06a58', '#4a3044'], stars: 0.12 },
]
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

export const clouds = (view, hour) => {
  const { cloud } = HOURS[hour], n = makeNoise(19 + hour * 5), w = 340, high = GROUND - view.top, h = Math.max(80, Math.round((w * high) / view.w))
  return paintSlowly(w, h, (px, py) => {
    const x = (view.left + (px / w) * view.w) / 210, y = py / h, bend = n.fine(x * 0.8, y * 3, 2)
    const v = n.fine(x + bend * 0.6, y * 9 + bend * 1.4, 5), low = smooth(0.1, 0.95, y), thick = smooth(0.5 - low * 0.05, 0.8, v)
    // Lit from below: the underside of a cloud has the colour of the sun.
    const under = smooth(-0.05, 0.12, n.fine(x + bend * 0.6, (y - 0.02) * 9 + bend * 1.4, 4) - v + 0.05)
    return [...mix(cloud[0], cloud[1], Math.min(1, low * 0.75 + under * 0.45)), thick * 190]
  })
}

// Tables of rock: steep sides, flat tops, a foot of rubble.
function mesas(g, view, seed, base, high, wide, color, lit, side) {
  const any = seeded(seed), edge = []
  g.fillStyle = color
  g.beginPath(); g.moveTo(view.left - 10, GROUND + 4)
  for (let x = view.left - any() * wide; x < view.right + 10;) {
    const w = wide * (0.35 + any() * 0.8), top = base - high * (0.35 + any() * 0.65), foot = w * 0.16
    const step = any() > 0.5 ? top + high * 0.16 : top
    g.lineTo(x, base); g.lineTo(x + foot, top + (base - top) * 0.42); g.lineTo(x + foot * 1.25, step); g.lineTo(x + w * 0.42, step); g.lineTo(x + w * 0.44, top)
    g.lineTo(x + w - foot * 1.2, top); g.lineTo(x + w - foot, top + (base - top) * 0.4); g.lineTo(x + w, base)
    edge.push([x, w, top, step, foot])
    x += w * (0.9 + any() * 0.7)
  }
  g.lineTo(view.right + 10, base); g.lineTo(view.right + 10, GROUND + 4); g.fill()
  g.strokeStyle = lit; g.lineWidth = 1.6; g.globalAlpha = 0.7
  for (const [x, w, top, step, foot] of edge) {
    g.beginPath(); g.moveTo(x + foot * 1.25, step); g.lineTo(x + w * 0.42, step); g.moveTo(x + w * 0.44, top); g.lineTo(x + w - foot * 1.2, top)
    if (side > 0) g.lineTo(x + w - foot, top + (base - top) * 0.4); else { g.moveTo(x + foot * 1.25, step); g.lineTo(x + foot, top + (base - top) * 0.42) }
    g.stroke()
  }
  g.globalAlpha = 0.16; g.fillStyle = '#000000'
  for (const [x, w, top, , foot] of edge) for (let k = 0; k < 3; k++) g.fillRect(x + foot * 1.6 + ((w - foot * 3) * (k + 0.4)) / 3, top + 5 + k * 3, 2 + k, (base - top) * (0.3 + k * 0.1))
  g.globalAlpha = 1
}

// The people who live here: a water tower, a dish, huts with light in them.
function outpost(g, view, { near, lit }, side) {
  const y = GROUND + 2, line = (w, ...p) => { g.lineWidth = w; g.beginPath(); for (let i = 0; i < p.length; i += 4) { g.moveTo(p[i], p[i + 1]); g.lineTo(p[i + 2], p[i + 3]) } g.stroke() }
  const edge = (draw) => { g.save(); g.fillStyle = lit; g.strokeStyle = lit; g.translate(side * 1.4, -1); draw(); g.restore(); g.fillStyle = near; g.strokeStyle = near; draw() }
  const hut = (x, w, h, windows) => {
    edge(() => { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h * 0.62); g.quadraticCurveTo(x + w / 2, y - h * 1.3, x + w, y - h * 0.62); g.lineTo(x + w, y); g.fill() })
    for (let i = 0; i < windows; i++) { const at = x + (w * (i + 0.7)) / (windows + 0.4); glow(g, at + 3, y - h * 0.42, 15, '#ffc25c', 0.6); g.fillStyle = '#ffe2a0'; g.fillRect(at, y - h * 0.5, 6, 7) }
  }
  const tower = (x, h) => {
    edge(() => { line(3, x - 12, y, x - 8, y - h, x + 12, y, x + 8, y - h); line(1.6, x - 11, y - h * 0.3, x + 9, y - h * 0.7, x + 11, y - h * 0.3, x - 9, y - h * 0.7); g.beginPath(); g.roundRect(x - 17, y - h - 27, 34, 28, 4); g.fill(); g.beginPath(); g.moveTo(x - 19, y - h - 26); g.lineTo(x, y - h - 39); g.lineTo(x + 19, y - h - 26); g.fill() })
  }
  const dish = (x, h) => edge(() => { line(4, x, y, x, y - h); g.save(); g.translate(x, y - h); g.rotate(-0.7); g.beginPath(); g.arc(0, -4, 21, 0.1, Math.PI - 0.1); g.fill(); g.lineWidth = 2; g.beginPath(); g.moveTo(0, 8); g.lineTo(0, -20); g.stroke(); g.restore() })
  const mast = (x, h) => { edge(() => line(2.2, x, y, x, y - h, x - 5, y - h * 0.8, x + 5, y - h * 0.8, x - 7, y - h * 0.62, x + 7, y - h * 0.62)) }
  const l = view.left, r = view.right, far = view.w > 940
  hut(l + 14, 58, 32, 2); tower(l + 104, 58); mast(l + 146, 92)
  hut(r - 92, 70, 36, 3); dish(r - 122, 40); mast(r - 160, 106)
  if (far) { hut(l + 172, 44, 24, 1); tower(r - 226, 46); hut(r - 296, 48, 26, 2) }
}
export const LAMPS = (view) => [[view.left + 146, GROUND - 92], [view.right - 160, GROUND - 106]] // on top of the masts

export function paintDesert(g, view, hour, made) {
  const h = HOURS[hour], { left, right, top, bottom, w } = view, any = seeded(41 + hour), [sx, sy, sr, core, halo] = h.sun, x0 = left + w * sx, y0 = h.moon ? top + (GROUND - top) * 0.2 : GROUND - sy, side = sx > 0.5 ? 1 : -1
  const sky = g.createLinearGradient(0, top, 0, GROUND)
  h.sky.forEach((c, i) => sky.addColorStop([0, 0.34, 0.62, 0.85, 1][i], c))
  g.fillStyle = sky; g.fillRect(left, top, w, bottom - top)
  for (let i = 0; i < 230; i++) {
    const x = left + any() * w, y = top + any() ** 1.5 * (GROUND - top) * 0.75, big = any()
    g.globalAlpha = (0.25 + any() * 0.6) * h.stars * (1 - (y - top) / (GROUND - top))
    g.fillStyle = i % 4 ? '#ffffff' : h.hue
    g.beginPath(); g.arc(x, y, big > 0.94 ? 1.5 : big > 0.6 ? 0.9 : 0.6, 0, 7); g.fill()
  }
  g.globalAlpha = 1
  glow(g, x0, y0, h.moon ? 210 : 420, halo, h.moon ? 0.4 : 0.62); glow(g, x0, y0, sr * 3, core, 0.6)
  g.fillStyle = core; g.beginPath(); g.arc(x0, y0, sr, 0, 7); g.fill()
  if (h.moon) { g.fillStyle = 'rgba(140,156,206,0.5)'; for (const [a, b, r] of [[-9, -7, 6], [8, 3, 7], [-5, 11, 4], [11, -12, 3]]) { g.beginPath(); g.arc(x0 + a, y0 + b, r, 0, 7); g.fill() } }
  g.drawImage(made, left, top, w, GROUND - top)
  mesas(g, view, 7, GROUND - 6, 128, 190, h.far, h.lit, side)
  // Haze between the tables of rock.
  const haze = g.createLinearGradient(0, GROUND - 130, 0, GROUND)
  haze.addColorStop(0, `${h.sky[3]}00`); haze.addColorStop(1, `${h.sky[3]}a8`)
  g.fillStyle = haze; g.fillRect(left, GROUND - 130, w, 130)
  mesas(g, view, 23, GROUND, 74, 240, h.mid, h.lit, side)
  outpost(g, view, h, side)

  const sand = g.createLinearGradient(0, GROUND, 0, Math.max(bottom, GROUND + 60))
  sand.addColorStop(0, h.sand[0]); sand.addColorStop(0.18, h.sand[1]); sand.addColorStop(1, h.sand[2])
  g.fillStyle = sand; g.fillRect(left, GROUND, w, bottom - GROUND)
  g.fillStyle = h.lit; g.fillRect(left, GROUND, w, 1.6)
  g.save(); g.beginPath(); g.rect(left, GROUND, w, bottom - GROUND); g.clip()
  g.save(); g.translate(x0, GROUND); g.scale(1, 0.3); glow(g, 0, 0, 380, core, 0.45); g.restore()
  // Ripples in the sand, closer together the further away.
  for (let k = 1; k < 16; k++) {
    const y = GROUND + 2 + k * k * 1.35
    if (y > bottom) break
    g.strokeStyle = k % 2 ? 'rgba(20,6,24,0.24)' : `${h.lit}38`; g.lineWidth = 0.8 + k * 0.16
    g.beginPath()
    for (let x = left; x <= right + 12; x += 12) g.lineTo(x, y + Math.sin(x * 0.021 + k * 1.9) * (0.7 + k * 0.42) + Math.sin(x * 0.057 + k) * k * 0.14)
    g.stroke()
  }
  for (let i = 0; i < 44; i++) { const y = GROUND + 6 + any() * (bottom - GROUND - 6), x = left + any() * w, r = 1 + (y - GROUND) * 0.04 + any() * 1.6; g.fillStyle = 'rgba(16,6,22,0.45)'; g.beginPath(); g.ellipse(x - side * r, y + r * 0.4, r * 2, r * 0.6, 0, 0, 7); g.fill(); g.fillStyle = h.sand[1]; g.beginPath(); g.ellipse(x, y, r, r * 0.75, 0, 0, 7); g.fill(); g.fillStyle = h.lit; g.globalAlpha = 0.6; g.beginPath(); g.ellipse(x + side * r * 0.3, y - r * 0.3, r * 0.5, r * 0.3, 0, 0, 7); g.fill(); g.globalAlpha = 1 }
  g.restore()
  const shade = g.createLinearGradient(0, bottom - 60, 0, bottom)
  shade.addColorStop(0, 'rgba(10,4,16,0)'); shade.addColorStop(1, 'rgba(10,4,16,0.5)')
  g.fillStyle = shade; g.fillRect(left, bottom - 60, w, 60)
}
