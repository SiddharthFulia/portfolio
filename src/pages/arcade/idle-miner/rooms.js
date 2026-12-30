// The twelve rooms of the mine and what goes on in them. A room is at least 110 wide
// and 70 high in its own units, its floor at y = 0, its middle at x = 0.
//
//   paintRoom(g, id, R)            what stands still: rock, light, props      R = { hw, H }
//   liveRoom(g, id, R, t, n, tool) what moves: people and machines, for n bought
//   tool = { man(metal, coat, swing, x, y, k, flip), pusher(step, coat, x, y, k, flip), pic(name, box, paint) }
import { glow, seeded } from '../../../components/arcade/canvasArt'

const { PI, sin, cos, floor, min, max } = Math
const LOOK = { // wall in the light, wall in the dark, floor, colour of the ore, its light
  wooden: ['#8f6450', '#38242f', '#6d4a40', '#b98652', '#e6bb84'], stone: ['#827a86', '#322c3c', '#5f5866', '#b5b2bf', '#e9e7f0'], iron: ['#93604c', '#3a222c', '#6a4238', '#d0704a', '#ffb083'],
  gold: ['#8a6844', '#382731', '#6b4c38', '#f6b92f', '#fff0a6'], diamond: ['#5f6f92', '#262640', '#4b5270', '#63dfee', '#eaffff'], 'shaft-1': ['#8a6250', '#36242f', '#69493f', '#f6b92f', '#fff0a6'],
  'shaft-2': ['#7f5c5c', '#302130', '#5f4447', '#f6b92f', '#fff0a6'], 'shaft-3': ['#76626e', '#2c2233', '#574a57', '#e5a13a', '#ffe0a0'], drill: ['#6d6480', '#28213a', '#50485f', '#c98cff', '#f0dcff'],
  quarry: ['#a07860', '#40293a', '#7a5a4c', '#e5a13a', '#ffe0a0'], refinery: ['#8c4f3e', '#341c2a', '#5b3a3a', '#ff9a3c', '#ffe9a0'], core: ['#7c3340', '#260f22', '#4b2632', '#ff6a3c', '#ffd98a'],
}
export const oreOf = (id) => LOOK[id][3]
const frac = (v) => v - floor(v)
const ease = (u) => { const k = max(0, min(1, u)); return k * k * (3 - 2 * k) }
// One stroke of work: raise slowly, strike fast, rest in the rock. → [swing, seconds since the hit / rest]
export const beat = (t, off = 0, every = 1.5) => { const p = frac(t / every + off); return p < 0.6 ? [1 - ease(p / 0.6), 1] : p < 0.72 ? [((p - 0.6) / 0.12) ** 2, 1] : [1, (p - 0.72) / 0.28] }
const poly = (g, pts, color) => { g.fillStyle = color; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill() }
const bar = (g, x0, y0, x1, y1, w, color, cap = 'butt') => { g.strokeStyle = color; g.lineWidth = w; g.lineCap = cap; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke() }
const disc = (g, x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
const box = (g, x, y, w, h, r, color) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }
const down = (g, y0, y1, ...stops) => { const l = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => l.addColorStop(i / (stops.length - 1), c)); return l }
const across = (g, x0, x1, ...stops) => { const l = g.createLinearGradient(x0, 0, x1, 0); stops.forEach((c, i) => l.addColorStop(i / (stops.length - 1), c)); return l }

// Rock with ore in it, against one side of the room.
export const drawOre = (g, x, side, high, [, , , ore, light], seed = 3) => {
  const any = seeded(seed), w = 24, edge = Array.from({ length: 7 }, (_, i) => [x - side * (4 + (i === 0 ? 0 : 1) * (w - 8 - i * 1.6 + any() * 5)), -(i / 6) * high])
  poly(g, [[x + side * 12, 2], [edge[0][0] - side * 16, 2], ...edge, [x + side * 12, -high - 4]], '#5b434c')
  for (let i = 0; i < 6; i++) { const [a, b] = [edge[i], edge[i + 1]]; poly(g, [a, b, [x + side * 2, (a[1] + b[1]) / 2 - 3 + any() * 6]], i % 2 ? 'rgba(255,214,190,0.16)' : 'rgba(20,8,24,0.28)') }
  for (let i = 0; i < 9; i++) {
    const y = -5 - any() * (high - 10), e = edge[min(5, floor((-y / high) * 6))][0], px = e + side * (1 + any() * 13), r = 2.2 + any() * 3
    poly(g, [[px - r, y], [px - r * 0.2, y - r * 1.1], [px + r, y - r * 0.3], [px + r * 0.6, y + r * 0.8], [px - r * 0.5, y + r * 0.8]], ore); poly(g, [[px - r, y], [px - r * 0.2, y - r * 1.1], [px + r * 0.1, y]], light)
  }
}
export const drawCart = (g, ore, light, full = 1) => {
  if (full > 0) for (let i = 0; i < 9 * full; i++) { const x = -11 + (i % 5) * 5.4 + (i > 4 ? 2.4 : 0), y = -16 - (i > 4 ? 4 : 0); poly(g, [[x - 3.4, y + 2], [x - 1, y - 3], [x + 3, y - 1.6], [x + 3.4, y + 2.4]], ore); poly(g, [[x - 3.4, y + 2], [x - 1, y - 3], [x + 0.4, y + 1]], light) }
  g.fillStyle = down(g, -16, -4, '#7f8597', '#474b5e'); g.beginPath(); g.moveTo(-17, -16); g.lineTo(17, -16); g.lineTo(12.6, -4); g.lineTo(-12.6, -4); g.closePath(); g.fill()
  bar(g, -18, -16, 18, -16, 2.4, '#aab0c2', 'round'); bar(g, -5, -15, -4, -4, 1, 'rgba(20,16,32,0.5)'); bar(g, 5, -15, 4, -4, 1, 'rgba(20,16,32,0.5)')
  for (const x of [-7.6, 7.6]) { disc(g, x, -3, 3.8, '#1d1a28'); disc(g, x, -3, 1.6, '#8d91a4') }
}
const rails = (g, hw) => { for (let x = -hw + 4; x < hw; x += 9) box(g, x, -0.6, 5, 2.6, 0.6, '#4a3027'); bar(g, -hw, -0.6, hw, -0.6, 1.3, '#a7a5b3') }
const timber = (g, x, H, side) => { box(g, x - 2.6, -H + 6, 5.2, H - 6, 1, '#7a4f33'); box(g, x + (side > 0 ? -2.6 : 1), -H + 6, 1.7, H - 6, 0.6, 'rgba(255,206,150,0.35)') }
const lamp = (g, x, y) => { bar(g, x, y - 9, x, y - 3, 0.8, '#1b1420'); box(g, x - 2.6, y - 4, 5.2, 1.8, 0.8, '#3a2f3c'); box(g, x - 2, y - 2.4, 4, 5, 1.4, '#ffeab4'); box(g, x - 2.6, y + 2.4, 5.2, 1.4, 0.6, '#3a2f3c') }
const lampAt = (id, { hw, H }) => (id === 'core' || id === 'refinery' ? null : id === 'shaft-2' ? [-hw * 0.52, -H + 11] : id === 'drill' ? [-hw * 0.6, -H + 12] : [id === 'shaft-3' || id === 'quarry' ? -hw * 0.45 : 0, -H + 12])

export function paintRoom(g, id, R) {
  const { hw, H } = R, [lit, dark, ground, ore, light] = LOOK[id], any = seeded(id.length * 91 + id.charCodeAt(0) * 7 + id.charCodeAt(id.length - 1)), l = lampAt(id, R) ?? [0, -H * 0.4]
  const hole = (inset) => { g.beginPath(); g.moveTo(-hw + inset, 4); g.lineTo(-hw + inset * 0.9, -H + 13); g.quadraticCurveTo(-hw + inset, -H + inset * 0.8, -hw + 13 + inset, -H + inset * 0.8); for (let i = 1; i < 6; i++) g.lineTo(-hw + 13 + inset + ((hw - 13 - inset) * 2 * i) / 6, -H + inset * 0.8 + (i % 2 ? 0 : 1.8)); g.lineTo(hw - 13 - inset, -H + inset * 0.8); g.quadraticCurveTo(hw - inset, -H + inset * 0.8, hw - inset * 0.9, -H + 13); g.lineTo(hw - inset, 4); g.closePath() }
  g.save(); hole(0); g.clip()
  g.fillStyle = dark; g.fillRect(-hw, -H, hw * 2, H + 6)
  g.save(); hole(4.5); g.clip()
  const wall = g.createRadialGradient(l[0], l[1] + 8, 3, l[0], l[1] + 12, hw * 1.5); wall.addColorStop(0, lit); wall.addColorStop(0.45, lit); wall.addColorStop(1, dark); g.fillStyle = wall; g.fillRect(-hw, -H, hw * 2, H + 6)
  for (let i = 0; i < 26; i++) { const x = -hw + any() * hw * 2, y = -any() * H, r = 6 + any() * 12; poly(g, Array.from({ length: 5 }, (_, k) => [x + cos(k * 1.257 + i) * r * (0.7 + any() * 0.5), y + sin(k * 1.257 + i) * r * (0.6 + any() * 0.4)]), i % 2 ? 'rgba(255,222,196,0.07)' : 'rgba(16,6,24,0.13)') }
  g.restore()
  g.fillStyle = down(g, -7, 4, ground, dark); g.beginPath(); g.moveTo(-hw, 5); g.lineTo(-hw + 5, -6.5); g.lineTo(hw - 5, -6.5); g.lineTo(hw, 5); g.fill() // the floor
  for (let i = 0; i < 16; i++) { const x = -hw + any() * hw * 2; g.fillStyle = i % 2 ? 'rgba(255,224,196,0.16)' : 'rgba(16,6,24,0.3)'; g.beginPath(); g.ellipse(x, -5 + any() * 8, 1 + any() * 2.4, 0.6 + any(), 0, 0, 7); g.fill() }
  STILL[id]?.(g, R, LOOK[id], any)
  if (lampAt(id, R)) lamp(g, ...l)
  g.restore()
  g.strokeStyle = 'rgba(12,5,18,0.75)'; g.lineWidth = 3; hole(0); g.stroke(); g.strokeStyle = 'rgba(255,214,170,0.22)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-hw + 1, 4.6); g.lineTo(hw - 1, 4.6); g.stroke()
}

const digging = (g, R, look, any) => {
  timber(g, -R.hw * 0.28, R.H, 1); timber(g, R.hw * 0.28, R.H, -1); box(g, -R.hw * 0.34, -R.H + 4, R.hw * 0.68, 5, 1, '#8a5c3c')
  drawOre(g, R.hw, 1, R.H, look, 5 + floor(any() * 50)); drawOre(g, -R.hw, -1, R.H, look, 60 + floor(any() * 50))
  g.save(); g.translate(0, -2.5); g.scale(0.86, 0.86); drawCart(g, look[3], look[4]); g.restore()
}
const STILL = {
  wooden(g, R, look, any) { digging(g, R, look, any); g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const x = -R.hw * 0.8 + any() * R.hw * 1.6; g.strokeStyle = '#5f4030'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, -R.H); g.quadraticCurveTo(x + 4 - any() * 8, -R.H + 8, x - 3 + any() * 6, -R.H + 9 + any() * 9); g.stroke() } },
  stone: digging, iron: digging, gold: digging,
  diamond(g, R, look, any) { digging(g, R, look, any); for (const [x, s] of [[-R.hw * 0.42, 1], [R.hw * 0.44, 0.8], [-R.hw * 0.56, 0.6]]) for (const [dx, h, w] of [[-3, 11, 3], [2, 16, 3.4], [6, 9, 2.6]]) { poly(g, [[x + (dx - w) * s, -5], [x + (dx - w) * s, (-h + 3) * s - 5], [x + dx * s, -h * s - 5], [x + dx * s, -5]], '#a9f4fa'); poly(g, [[x + dx * s, -5], [x + dx * s, -h * s - 5], [x + (dx + w) * s, (-h + 3) * s - 5], [x + (dx + w) * s, -5]], '#3fb3cc') } },
  'shaft-1'(g, R) { for (const x of [-0.82, -0.3, 0.3, 0.82]) timber(g, x * R.hw, R.H, x < 0 ? 1 : -1); box(g, -R.hw + 3, -R.H + 4, R.hw * 2 - 6, 5, 1, '#8a5c3c'); rails(g, R.hw); box(g, R.hw * 0.5, -15, 9, 11, 2, '#7d4f2f'); bar(g, R.hw * 0.5, -12, R.hw * 0.5 + 9, -12, 1.2, '#3c3040'); bar(g, R.hw * 0.5, -7, R.hw * 0.5 + 9, -7, 1.2, '#3c3040') },
  'shaft-2'(g, R, look) {
    const y = -R.H * 0.5; drawOre(g, R.hw, 1, R.H, look, 21); drawOre(g, -R.hw, -1, R.H * 0.55, look, 44); rails(g, R.hw)
    for (const x of [-0.62, 0, 0.6]) box(g, x * R.hw - 1.6, y, 3.2, -y - 4, 0.6, '#6d4630'); box(g, -R.hw * 0.72, y, R.hw * 1.5, 3.4, 0.8, '#9a6a45'); bar(g, -R.hw * 0.72, y + 0.6, R.hw * 0.78, y + 0.6, 0.8, 'rgba(255,220,170,0.5)')
    const x = -R.hw * 0.34; for (const d of [-3.4, 3.4]) bar(g, x + d, y - 6, x + d, -5, 1.4, '#c08a58'); for (let k = y - 3; k < -6; k += 4.4) bar(g, x - 3.4, k, x + 3.4, k, 1.1, '#c08a58')
  },
  'shaft-3'(g, R, look) { drawOre(g, R.hw + 3, 1, R.H, look, 31); drawOre(g, R.hw + 3, 1, R.H * 0.6, look, 77); for (const x of [-0.8, -0.1]) { box(g, x * R.hw - 2, -R.H + 5, 4, R.H - 8, 0.6, '#5d6478'); box(g, x * R.hw - 2, -R.H + 5, 1.3, R.H - 8, 0.4, 'rgba(230,238,255,0.4)') } box(g, -R.hw + 3, -R.H + 4, R.hw * 1.2, 4, 0.6, '#717a90') },
  drill(g, R, look) { const any = seeded(8); g.fillStyle = '#160d20'; g.beginPath(); g.ellipse(4, -1, 21, 4.4, 0, 0, 7); g.fill(); for (const [x, y] of [[-R.hw + 7, -26], [R.hw - 9, -20], [R.hw - 7, -46], [-R.hw + 9, -50]]) for (let i = 0; i < 4; i++) { const a = -1.57 + (i - 1.5) * 0.5, h = 7 + any() * 6; poly(g, [[x + cos(a + 1.57) * 2, y + sin(a + 1.57) * 2], [x + cos(a) * h, y + sin(a) * h], [x - cos(a + 1.57) * 2, y - sin(a + 1.57) * 2]], i % 2 ? look[3] : look[4]) } },
  quarry(g, R, look) { for (let i = 0; i < 4; i++) { const x = R.hw * (0.1 + i * 0.24), y = -8 - i * 13; poly(g, [[x, 3], [x + 4, y], [R.hw + 4, y], [R.hw + 4, 3]], ['#6f4c42', '#7f5849', '#916651', '#a5775b'][i]); bar(g, x + 4, y, R.hw + 4, y, 1.4, 'rgba(255,228,190,0.5)'); for (let k = 0; k < 4; k++) { const px = x + 9 + k * 11, py = y + 6; if (px < R.hw - 2) { disc(g, px, py, 1.9, look[3]); disc(g, px - 0.5, py - 0.6, 0.8, look[4]) } } } },
  refinery(g, R) {
    const x = -R.hw * 0.62; box(g, x - 16, -47, 32, 44, 5, across(g, x - 16, x + 16, '#6d3f3c', '#a8604c', '#58303a')); for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) bar(g, x - 15 + c * 8 + (r % 2) * 4, -44 + r * 7, x - 9 + c * 8 + (r % 2) * 4, -44 + r * 7, 0.8, 'rgba(30,10,20,0.4)')
    box(g, x - 18, -50, 36, 5, 1.6, '#50475a'); box(g, x - 7, -R.H, 14, R.H - 49, 1, across(g, x - 7, x + 7, '#443c50', '#7b7288', '#3a3346')); g.fillStyle = '#ffb64a'; g.beginPath(); g.moveTo(x - 9, -9); g.lineTo(x - 9, -20); g.arc(x, -20, 9, PI, 0); g.lineTo(x + 9, -9); g.fill(); g.fillStyle = '#fff0b0'; g.beginPath(); g.moveTo(x - 5, -9); g.quadraticCurveTo(x - 6, -18, x, -25); g.quadraticCurveTo(x + 7, -17, x + 5, -9); g.fill()
    bar(g, -R.hw * 0.2, -R.H + 8, R.hw, -R.H + 8, 3, '#50475a'); box(g, -R.hw * 0.16, -10, R.hw * 1.2, 4, 2, '#3c3548'); for (let k = -R.hw * 0.1; k < R.hw; k += 13) box(g, k, -7, 3, 7, 0.6, '#50475a')
  },
  core(g, R) { const any = seeded(4); for (const s of [-1, 1]) { box(g, s * R.hw * 0.72 - 7, -24, 14, 21, 2, '#4a3a52'); box(g, s * R.hw * 0.72 - 5, -21, 10, 7, 1, '#ffb27a'); for (let i = 0; i < 3; i++) disc(g, s * R.hw * 0.72 - 3.6 + i * 3.6, -10, 1.2, ['#7dffc8', '#ffe07a', '#ff7a6a'][i]) } for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(255,120,60,0.55)'; g.lineWidth = 1.2; g.beginPath(); let x = -R.hw + any() * R.hw * 2, y = -R.H; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += -6 + any() * 12; y += 6 + any() * 5; g.lineTo(x, y) } g.stroke() } poly(g, [[-20, -4], [-13, -11], [13, -11], [20, -4]], '#50405a'); poly(g, [[-20, -R.H + 5], [-13, -R.H + 12], [13, -R.H + 12], [20, -R.H + 5]], '#50405a') },
}

const chips = (g, x, y, u, side, color) => { if (u >= 1) return; g.fillStyle = color; for (let i = 0; i < 6; i++) { const v = 8 + ((i * 37) % 13), a = -1.9 + ((i * 53) % 17) * 0.09, px = x - side * -cos(a) * v * u * 1.6, py = y + sin(a) * v * u * 2 + 26 * u * u; g.globalAlpha = 1 - u; g.fillRect(px, py, 1.5, 1.5) } g.globalAlpha = 1 }
const pickers = (metal) => (g, R, t, n, tool) => {
  const many = n >= 25 ? 3 : n >= 5 ? 2 : 1, k = many > 1 ? 0.45 : 0.52, at = R.hw - 15 - 71 * k, look = LOOK[metal]
  if (many > 2) { const [u] = beat(t, 0.8, 1.7); tool.man(metal, 3, u, -12, -4.5, 0.4, false) }
  const [u, hit] = beat(t, 0.1, 1.5); tool.man(metal, 0, u, at, 0, k, false); chips(g, at + 71 * k, -34 * k, hit, 1, look[4])
  if (many > 1) { const [v, hit2] = beat(t, 0.52, 1.62); tool.man(metal, 1, v, -at, 0, k, true); chips(g, -at - 71 * k, -34 * k, hit2, -1, look[4]) }
}
const cartPic = (tool, id) => tool.pic(`cart-${id}`, [-20, -26, 40, 28], (g) => drawCart(g, LOOK[id][3], LOOK[id][4]))
const LIVE = {
  wooden: pickers('wooden'), stone: pickers('stone'), iron: pickers('iron'), gold: pickers('gold'), diamond: pickers('diamond'),
  'shaft-1'(g, R, t, n, tool) {
    const go = R.hw - 26, p = frac(t / 9) * 2, there = p < 1, x = -go + ease(there ? p : 2 - p) * go * 2, moves = min(1, 4 * min(frac(p), 1 - frac(p))), s = there ? 1 : -1
    g.save(); g.translate(x + s * 9, 0); g.scale(0.9, 0.9); cartPic(tool, 'shaft-1'); g.restore()
    tool.pusher(moves > 0.12 ? x * 0.34 * s : 0, 0, x - s * 21, 1, 0.5, !there)
    if (n >= 5) tool.pusher(moves > 0.12 ? x * 0.34 * s + 1.5 : 0.8, 2, x - s * 29, 0, 0.48, !there)
  },
  'shaft-2'(g, R, t, n, tool) {
    const y = -R.H * 0.5, [u, hit] = beat(t, 0.3, 1.4), [v, hit2] = beat(t, 0.8, 1.55), at = R.hw - 44
    tool.man('iron', 2, u, at, y, 0.33, false); chips(g, at + 23, y - 11, hit, 1, '#fff0a6')
    if (n >= 5) tool.man('iron', 3, v, at - 27, y, 0.33, false)
    tool.man('iron', 0, v, -at + 6, 0, 0.33, true); chips(g, -at - 17, -11, hit2, -1, '#fff0a6')
    const go = R.hw * 0.5, p = frac(t / 8) * 2, there = p < 1, x = R.hw * 0.18 + (ease(there ? p : 2 - p) - 0.5) * go, s = there ? 1 : -1; g.save(); g.translate(x + s * 6, 0); g.scale(0.62, 0.62); cartPic(tool, 'shaft-2'); g.restore(); tool.pusher(x * 0.5 * s, 1, x - s * 14, 1, 0.33, !there)
    const bx = -R.hw * 0.02, by = y + 6 + (0.5 + 0.5 * sin(t * 0.8)) * (-y - 20); bar(g, bx, y, bx, by, 0.9, '#d8c8b0'); box(g, bx - 4, by, 8, 6.4, 1.6, '#6d7386'); disc(g, bx - 1.4, by, 2, '#f6b92f'); disc(g, bx + 1.8, by - 0.4, 1.8, '#fff0a6')
  },
  'shaft-3'(g, R, t, n, tool) {
    const shake = sin(t * 40) * 0.25, x = R.hw - 62, nod = sin(t * 0.9) * 0.16
    g.save(); g.translate(x, shake)
    tool.pic('rig', [-44, -44, 80, 46], (c) => {
      bar(c, -22, -18, -42, -28, 5, '#50586c', 'round'); bar(c, -22, -20, -41, -29.4, 1.4, '#c9d2e4')
      box(c, -25, -9.4, 46, 10, 5, '#231c2c'); for (let i = 0; i < 6; i++) disc(c, -20 + i * 7.2, -4.4, 3.2, '#5b6072'); bar(c, -21, -9, 17, -9, 1.4, '#82899c')
      box(c, -27, -24, 40, 15, 4, down(c, -24, -9, '#f5b43c', '#b8701c')); box(c, -27, -24, 40, 3, 2, '#ffd98a'); for (let i = 0; i < 4; i++) poly(c, [[-24 + i * 6, -11], [-21 + i * 6, -11], [-18 + i * 6, -15], [-21 + i * 6, -15]], '#38281e')
      box(c, -20, -38, 17, 15, 3, '#d28a28'); box(c, -17, -35.6, 11.6, 9, 1.6, '#ffe9b4'); box(c, -14, -33, 5, 7, 2, '#5a3a30'); disc(c, 11, -20, 2.4, '#fff6d0')
    })
    g.translate(9, -17); g.rotate(-0.24 + nod); bar(g, 0, 0, 25, 0, 7, '#50586c', 'round'); bar(g, 0, -1.6, 24, -1.6, 1.5, '#aeb8cc', 'round'); g.translate(28, 0); g.rotate(t * 5)
    tool.pic('drum', [-14, -14, 28, 28], (c) => { for (let i = 0; i < 9; i++) { c.save(); c.rotate(i * 0.698); poly(c, [[7, -2.6], [13, 0], [7, 2.6]], i % 2 ? '#dfe6f2' : '#aab4c8'); c.restore() } disc(c, 0, 0, 9, '#636b80'); disc(c, -1.4, -1.4, 5.6, '#8892aa'); disc(c, 0, 0, 2.4, '#2a2434') })
    g.restore()
    for (let i = 0; i < 5; i++) { const u = frac(t * 0.8 + i / 5); g.fillStyle = `rgba(232,206,180,${(1 - u) * 0.3})`; g.beginPath(); g.arc(x + 42 - u * 12 + i, -14 - u * 16 + sin(i * 3) * 8, 3 + u * 6, 0, 7); g.fill() }
    g.save(); g.translate(-R.hw + 14, 0); g.scale(0.8, 0.8); cartPic(tool, 'shaft-3'); g.restore()
    for (let i = 0; i < 3; i++) { const u = frac(t * 1.1 + i / 3); disc(g, x - 42 - u * 5 + (R.hw - 62 - x), -28 + u * u * 15, 1.5, '#e5a13a') }
  },
  drill(g, R, t, n, tool) {
    const dip = 5 + sin(t * 0.7) * 5, top = -R.H + 6
    for (const s of [-1, 1]) { bar(g, 4 + s * 17, -2, 4 + s * 8, top, 3, '#4b5266', 'round'); bar(g, 4 + s * 16.4, -2, 4 + s * 7.4, top, 0.9, '#a9b4cc') } for (let i = 1; i < 5; i++) { const y = -2 + (top + 2) * (i / 5), w = 17 - 9 * (i / 5); bar(g, 4 - w, y, 4 + w, y, 1.6, '#3f4558') }
    g.save(); g.translate(4, dip); g.beginPath(); g.rect(-9, -R.H * 0.62 - dip, 18, R.H * 0.62 + 1); g.clip()
    box(g, -3, -52, 6, 52, 1, '#8d96ac'); const turn = frac(t * 1.6); for (let i = -1; i < 8; i++) { const y = -52 + (i + turn) * 8, w = y > -10 ? 8 + y * 0.6 : 8; g.fillStyle = '#c3cbdd'; g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(0, y + 5.4, w, y + 3); g.lineTo(w, y + 5.6); g.quadraticCurveTo(0, y + 8, -w, y + 2.6); g.fill(); g.fillStyle = 'rgba(30,22,48,0.5)'; g.fillRect(-w, y + 2.4, w, 0.9) }
    g.restore()
    g.save(); g.translate(4, -R.H * 0.62 + dip * 0.7); tool.pic('motor', [-16, -16, 32, 18], (c) => { box(c, -14, -13, 28, 13, 3, down(c, -13, 0, '#9f7ad0', '#54387e')); box(c, -14, -13, 28, 2.6, 1.3, '#d8bcff'); for (let i = 0; i < 5; i++) box(c, -11 + i * 4.8, -8.4, 2.4, 5.4, 0.6, '#332250'); disc(c, 10.6, -6, 1.8, '#7dffc8') }); g.restore()
    for (let i = 0; i < 7; i++) { const u = frac(t * 1.7 + i * 0.37), s = i % 2 ? 1 : -1; g.globalAlpha = 1 - u; g.fillStyle = i % 3 ? '#e6c8ff' : '#ffe9a0'; g.fillRect(4 + s * (6 + u * (10 + i * 1.6)), -2 - sin(u * PI) * (7 + i * 1.8), 1.5, 1.5) } g.globalAlpha = 1
    const [u, hit] = beat(t, 0.4, 1.6); tool.man('iron', 1, u, -R.hw + 40, 0, 0.44, true); chips(g, -R.hw + 9, -15, hit, -1, '#f0dcff')
  },
  quarry(g, R, t, _, tool) {
    const nod = sin(t * 0.5) * 0.1, x = -R.hw * 0.42
    g.save(); g.translate(x, 0); tool.pic('digger', [-26, -50, 52, 52], (c) => { box(c, -17, -9, 36, 10, 5, '#231c2c'); for (let i = 0; i < 5; i++) disc(c, -12 + i * 6.6, -4, 3, '#5b6072'); box(c, -15, -13, 32, 4.6, 1.4, '#4b5266'); box(c, -17, -29, 26, 17, 3, down(c, -29, -12, '#e76f4a', '#97382f')); box(c, -17, -29, 26, 3, 1.5, '#ffb08c'); box(c, -4, -26.6, 10, 8.4, 1.4, '#ffe9b4'); bar(c, -10, -28, 3, -48, 2.4, '#4b5266', 'round'); bar(c, 6, -28, 3, -48, 1.8, '#4b5266', 'round') })
    bar(g, 3, -48, 3 + cos(-0.42 + nod) * 44, -20 + sin(-0.42 + nod) * 44, 0.9, '#c9d2e4'); bar(g, 3, -48, -22, -20, 0.9, '#c9d2e4'); box(g, -26, -24, 9, 9, 1.4, '#4b5266')
    g.translate(8, -20); g.rotate(-0.42 + nod); bar(g, 0, 0, 44, 0, 5.4, '#a84634'); bar(g, 0, -1.8, 44, -1.8, 1.2, '#ffb08c'); for (let i = 0; i < 6; i++) { const u = frac(t * 0.5 + i / 6); disc(g, 42 - u * 40, -4, 1.7, '#e5a13a') }
    g.translate(46, 0); g.rotate(t * 1.5); tool.pic('wheel', [-19, -19, 38, 38], (c) => { for (let i = 0; i < 8; i++) { c.save(); c.rotate((i * PI) / 4); poly(c, [[11, -4], [18, -4.6], [17, 3], [11.4, 3.4]], '#c9d2e4'); poly(c, [[15.4, -4.4], [18, -4.6], [17, 3], [15, 3]], '#7f8aa2'); bar(c, 0, 0, 12, 0, 1.6, '#97382f'); c.restore() } c.strokeStyle = '#e76f4a'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 11.6, 0, 7); c.stroke(); disc(c, 0, 0, 3.4, '#4b5266') }); g.restore()
  },
  refinery(g, R, t, n, tool) {
    const p = frac(t / 5), pour = p > 0.3 && p < 0.7, tilt = p < 0.2 ? 0 : p < 0.3 ? (p - 0.2) * 10 : p < 0.7 ? 1 : p < 0.8 ? 1 - (p - 0.7) * 10 : 0, x = R.hw * 0.1, move = p > 0.8 ? ease((p - 0.8) / 0.2) : 0
    for (let i = -1; i < 4; i++) { const bx = x + 15 + (i + move) * 20 - 20; if (bx > R.hw + 8 || bx < x - 14) continue; const hot = i >= 1 || (i === 0 && p > 0.5); box(g, bx - 7.6, -16, 15.2, 6.4, 1, '#5a5268'); if (hot) { box(g, bx - 6, -17.4, 12, 3.4, 1, i > 0 ? '#ffc93c' : '#fff0b0'); box(g, bx - 6, -17.4, 12, 1, 0.5, '#fff6c8') } }
    if (pour) { const s = 1 + sin(t * 30) * 0.12; g.fillStyle = '#ffdc70'; g.fillRect(x + 13.6, -38, 2.8 * s, 22); g.fillStyle = '#fffbe0'; g.fillRect(x + 14.4, -38, 1.1, 22); for (let i = 0; i < 6; i++) { const u = frac(t * 2.3 + i / 6), s2 = i % 2 ? 1 : -1; g.globalAlpha = 1 - u; g.fillRect(x + 15 + s2 * u * (6 + i), -17 - sin(u * PI) * (4 + i), 1.4, 1.4) } g.globalAlpha = 1 }
    bar(g, x + 2, -R.H + 8, x + 2, -52, 1.4, '#8a8398'); g.save(); g.translate(x + 2, -46); g.rotate(tilt * 0.62); tool.pic('ladle', [-15, -14, 34, 26], (c) => { c.strokeStyle = '#8a8398'; c.lineWidth = 1.8; c.beginPath(); c.arc(0, 0, 11.6, PI, 0); c.stroke(); poly(c, [[-12, -1], [15, -1], [9.6, 11], [-9, 11]], '#4b4258'); poly(c, [[-12, -1], [-8, -1], [-6, 11], [-9, 11]], '#776d8c'); box(c, -11, -2.4, 24, 3.2, 1.4, '#ffd45c'); box(c, -9, -2.2, 14, 1.2, 0.6, '#fff8d0') }); g.restore()
    const x0 = -R.hw * 0.62 + 34, poke = sin(t * 1.6) * 2; bar(g, x0 - 12 + poke, -17, x0 - 31 + poke, -13, 1.4, '#c9c2d6', 'round'); tool.pusher(0.5, 1, x0, 0, 0.42, true)
  },
  core(g, R, t, n, tool) {
    const cy = -R.H * 0.5 - 2, r = min(17, R.H * 0.24), beatUp = 1 + sin(t * 2.4) * 0.03
    g.globalCompositeOperation = 'lighter'; glow(g, 0, cy, r * 3.4, '#ff7a3c', 0.7 + sin(t * 2.4) * 0.1); g.globalCompositeOperation = 'source-over'
    const ring = (tilt, turn, color, half) => { g.save(); g.translate(0, cy); g.rotate(tilt); g.strokeStyle = color; g.lineWidth = 2.2; g.beginPath(); g.ellipse(0, 0, r * 1.62, r * 0.46, 0, half ? 0 : PI, half ? PI : PI * 2); g.stroke(); const a = frac(turn) * PI * 2; if ((a < PI) === half) disc(g, cos(a) * r * 1.62, sin(a) * r * 0.46, 2.6, '#fff2c4'); g.restore() }
    ring(0.5, t * 0.34, '#9d8bb4', false); ring(-0.55, t * 0.27 + 0.4, '#b89ab0', false)
    g.save(); g.translate(0, cy); g.scale(beatUp * (r / 17), beatUp * (r / 17)); tool.pic('heart', [-18, -18, 36, 36], (c) => { const l = c.createRadialGradient(-4, -5, 1, 0, 0, 17); l.addColorStop(0, '#fffbd8'); l.addColorStop(0.35, '#ffd25e'); l.addColorStop(0.72, '#ff7a34'); l.addColorStop(1, '#b52a2a'); disc(c, 0, 0, 17, l); const any = seeded(12); c.beginPath(); c.arc(0, 0, 17, 0, 7); c.clip(); for (let i = 0; i < 9; i++) { const a = any() * 7, d = 5 + any() * 11; poly(c, Array.from({ length: 6 }, (_, k) => [cos(a) * d + cos(k * 1.05) * (2 + any() * 4), sin(a) * d + sin(k * 1.05) * (2 + any() * 3)]), 'rgba(110,22,34,0.62)') } }); g.restore()
    ring(0.5, t * 0.34, '#d6c4ea', true); ring(-0.55, t * 0.27 + 0.4, '#f0cfe0', true)
    for (const s of [-1, 1]) { const y0 = s < 0 ? -R.H + 12 : -11, y1 = cy + s * r * 0.98; g.strokeStyle = 'rgba(255,226,150,0.9)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, y0); for (let i = 1; i < 5; i++) g.lineTo(sin(t * 23 + i * 4 + s) * 2.6, y0 + ((y1 - y0) * i) / 5); g.lineTo(0, y1); g.stroke() }
  },
}
export function liveRoom(g, id, R, t, n, tool) {
  const l = lampAt(id, R)
  LIVE[id](g, R, t, n, tool)
  g.globalCompositeOperation = 'lighter'
  if (l) glow(g, l[0], l[1], 34 + sin(t * 7 + l[0]) * 0.8, '#ffb45c', 0.52)
  if (id === 'refinery') { glow(g, -R.hw * 0.62, -16, 42, '#ff8a3c', 0.6 + sin(t * 9) * 0.05); glow(g, R.hw * 0.1 + 4, -46, 26, '#ffcf60', 0.5) }
  g.globalCompositeOperation = 'source-over'
}
