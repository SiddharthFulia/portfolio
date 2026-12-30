// Who and what moves on the farm, and the tools in one's hand.
//
//   drawTractor(g, roll, load)   looks to the right, stands on 0, 0; `load` paints into the trailer
//   drawHen(g, color, step, peck)   drawDuck(g, bob)   drawGull(g, flap)   drawCloud(g, n)
//   drawTool(g, id)              hoe, water, plant, harvest, clear: held at 0, 0
import { seeded } from '../../../components/arcade/canvasArt'
import { across, oval, shape, soft } from '../tower-defense/solid'

const line = (g, points, color, w) => { g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke() }
const wheel = (g, x, y, r, roll, rim) => {
  oval(g, x, y, r, r, '#2a2630'); oval(g, x - r * 0.08, y - r * 0.1, r * 0.86, r * 0.86, '#4a4552')
  g.strokeStyle = '#2a2630'; g.lineWidth = r * 0.12
  g.beginPath(); for (let i = 0; i < 9; i++) { const a = roll + (i / 9) * 6.283; g.moveTo(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72); g.lineTo(x + Math.cos(a + 0.2) * r, y + Math.sin(a + 0.2) * r) } g.stroke()
  oval(g, x, y, r * 0.56, r * 0.56, rim); oval(g, x - r * 0.1, y - r * 0.12, r * 0.4, r * 0.4, '#ffe6a4')
  g.fillStyle = rim; g.beginPath(); for (let i = 0; i < 5; i++) { const a = roll + i * 1.2566; g.moveTo(x, y); g.arc(x, y, r * 0.42, a, a + 0.5) } g.fill()
  oval(g, x, y, r * 0.13, r * 0.13, '#7a4a18')
}
export function drawTractor(g, roll, load) {
  soft(g, -22, 1, 66, 9, '30,26,20', 0.6)
  // The trailer, its far side, what lies in it, and its near side.
  shape(g, [[-78, -13], [-81, -27], [-27, -27], [-30, -13]], '#7a5130')
  load?.(g)
  shape(g, [[-80, -9], [-83, -22], [-25, -22], [-28, -9]], across(g, 0, -22, 0, -9, '#d8a363', '#a06c38'))
  line(g, [[-81.4, -15.6], [-26.6, -15.6]], 'rgba(90,52,22,0.55)', 0.9); for (const x of [-79, -54, -29]) line(g, [[x, -9.5], [x, -22.5]], '#6e4526', 1.8)
  line(g, [[-83, -22.4], [-25, -22.4]], '#f0c88c', 1.6); line(g, [[-29, -9.6], [-12, -8]], '#3c3640', 2)
  wheel(g, -66, -6.5, 6.5, roll * 1.6, '#e2a63a'); wheel(g, -43, -6.5, 6.5, roll * 1.6 + 1, '#e2a63a')
  // Seat and wheel, the bonnet, the pipe.
  line(g, [[-13, -21], [-14, -31]], '#3c3640', 3); shape(g, [[-15, -20], [-15, -23.5], [-5, -23.5], [-4, -20]], '#3c3640'); line(g, [[2, -20], [-1.6, -31]], '#3c3640', 1.3); line(g, [[-5, -31.4], [1.6, -30.4]], '#2a2630', 2)
  shape(g, [[-9, -9], [-9, -18], [4, -20], [7, -26], [31, -24.5], [32, -10], [18, -8]], across(g, 0, -26, 0, -8, '#f2674c', '#cf3b30', '#94242a'))
  shape(g, [[7, -26], [31, -24.5], [30.6, -21.6], [6, -22.6]], '#ff9a78'); shape(g, [[31, -24.5], [33.6, -23], [33.6, -11], [32, -10]], '#5e1a22')
  line(g, [[11, -17], [26, -16.4]], '#ffe9c4', 1.4); for (const x of [13, 17, 21, 25]) line(g, [[x, -14.6], [x, -11.6]], 'rgba(70,12,16,0.6)', 1)
  line(g, [[22, -25], [22, -37]], '#4a4552', 2.2); line(g, [[21.2, -25], [21.2, -36]], '#8b8694', 0.7); oval(g, 33, -20, 1.8, 2.2, '#fff3c4')
  wheel(g, 25, -6, 6, roll * 1.75, '#f0b440'); wheel(g, -8, -11, 11, roll, '#f0b440')
  g.strokeStyle = '#b02f2c'; g.lineWidth = 3; g.beginPath(); g.arc(-8, -11, 13, 3.5, 5.9); g.stroke(); g.strokeStyle = '#f2806a'; g.lineWidth = 1; g.beginPath(); g.arc(-8, -11, 14, 3.6, 5.6); g.stroke()
}

export function drawHen(g, color, step, peck) {
  const [lit, mid, dark] = { white: ['#fffdf4', '#efe2cb', '#b7a48c'], brown: ['#e8a765', '#b9692f', '#71391d'], black: ['#7d7484', '#4a4252', '#2a2432'] }[color], s = Math.sin(step) * 2
  soft(g, 1.5, 0.4, 8, 2.4, '20,30,14', 0.5)
  line(g, [[-0.4, -4], [-0.6 + s, 0], [1 + s, 0]], '#d98f2a', 0.9); line(g, [[1.4, -4], [1.4 - s, 0], [3 - s, 0]], '#d98f2a', 0.9)
  shape(g, [[-4, -8], [-9, -13], [-7.4, -6]], dark); shape(g, [[-4, -7], [-10, -10.6], [-6, -5]], mid)
  const l = g.createRadialGradient(-1.6, -9.4, 0.4, 0, -7, 6.4); l.addColorStop(0, lit); l.addColorStop(0.55, mid); l.addColorStop(1, dark)
  oval(g, 0, -6.8, 5.8, 4.2, l, -0.12); oval(g, -1.6, -6.6, 3.4, 2.1, dark, -0.3); oval(g, -1.7, -7.1, 3.2, 1.9, mid, -0.3)
  g.save(); g.translate(3.6, -8.6); g.rotate(peck * 1.5)
  shape(g, [[-2, 1.6], [0.2, -5], [3.4, -4.4], [2, 2.4]], mid); oval(g, 2, -5.4, 2.2, 2, lit); shape(g, [[3.8, -5.8], [6.4, -4.9], [3.8, -4.3]], '#eba52c'); oval(g, 3, -3.2, 0.9, 1.3, '#d8322c')
  for (const [x, y] of [[0.6, -7.4], [1.9, -7.9], [3.1, -7.3]]) oval(g, x, y, 0.9, 1.1, '#d8322c')
  oval(g, 2.7, -5.7, 0.42, 0.46, '#1d1620'); g.restore()
}
export function drawDuck(g, bob) {
  g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 0.7; g.beginPath(); g.ellipse(0, 0.6, 9, 2.6, 0, 0, 7); g.stroke()
  g.translate(0, bob)
  const l = g.createRadialGradient(-2, -5, 0.4, 0, -3, 7); l.addColorStop(0, '#fffdf6'); l.addColorStop(0.6, '#eadfcd'); l.addColorStop(1, '#a89a88')
  shape(g, [[-5, -2], [-9.4, -6.4], [-3, -5]], '#eadfcd'); oval(g, 0, -2.6, 6.6, 3.4, l); oval(g, -1, -3.3, 3.8, 1.9, '#d2c2ab', -0.15); oval(g, -1, -3.8, 3.6, 1.7, '#fffaf0', -0.15)
  shape(g, [[2.6, -3], [3.6, -9], [6.4, -8], [6, -2.6]], '#2f7a58'); oval(g, 5, -9, 2.6, 2.3, '#3c9468'); shape(g, [[7, -9.6], [10.4, -8.4], [7, -7.6]], '#f0ac34'); oval(g, 5.8, -9.6, 0.45, 0.45, '#141018'); line(g, [[3.2, -5], [6.4, -4.6]], '#fffdf6', 0.8)
}
export function drawGull(g, flap) {
  const up = Math.sin(flap) * 4
  g.strokeStyle = '#fffdf6'; g.lineWidth = 1.7; g.lineCap = 'round'; g.lineJoin = 'round'
  g.beginPath(); g.moveTo(-7, -up); g.quadraticCurveTo(-3, -2 - up * 0.3, 0, 0); g.quadraticCurveTo(3, -2 - up * 0.3, 7, -up); g.stroke()
}
export function drawCloud(g, n) {
  const any = seeded(n * 71 + 9), puffs = Array.from({ length: 13 }, (_, i) => { const u = i / 12 - 0.5; return [u * 92, -Math.cos(u * 3) * (9 + any() * 9) + 6, 11 + (1 - Math.abs(u) * 1.6) * 11 + any() * 4] })
  for (const [dy, k, a, b] of [[5, 1, 'rgba(150,160,186,0.75)', 'rgba(150,160,186,0)'], [0, 1, 'rgba(236,238,246,0.95)', 'rgba(236,238,246,0)'], [-4, 0.8, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)']]) for (const [x, y, r] of puffs) { const l = g.createRadialGradient(x, y + dy, 0, x, y + dy, r * k); l.addColorStop(0, a); l.addColorStop(0.55, a.replace(/[\d.]+\)$/, '0.6)')); l.addColorStop(1, b); g.fillStyle = l; g.fillRect(x - r, y + dy - r, r * 2, r * 2) }
}

/* ── Tools ─────────────────────────────────────────────── */
const wood = (g, x0, y0, x1, y1, w = 3.2) => { line(g, [[x0, y0], [x1, y1]], '#6e4526', w); line(g, [[x0 - 0.4, y0 - 0.3], [x1 - 0.4, y1 - 0.3]], '#cf9a5c', w * 0.42) }
const TOOL = {
  hoe(g) { wood(g, 11, -34, -3, 0); line(g, [[-3, 0], [-4, 3]], '#4a4552', 3); shape(g, [[-4, 1], [-15, 5], [-13, 11], [-2, 5]], across(g, -15, 1, -2, 10, '#f2f5fa', '#9fa9ba', '#5e6678')) },
  water(g) {
    g.strokeStyle = '#2f6f78'; g.lineWidth = 2.6; g.beginPath(); g.arc(14, -14, 9, -1.9, 1.5); g.stroke()
    shape(g, [[-3, -6], [-18, -20], [-15.6, -22], [0, -12]], across(g, -18, -22, 0, -6, '#8fd0cf', '#3b8b92')); shape(g, [[-20, -18], [-14, -25], [-12.6, -23.6], [-18.6, -16.6]], '#bfe9e4')
    shape(g, [[-3, -22], [14, -22], [15.6, -2], [-4.6, -2]], across(g, -4, 0, 15, 0, '#a5dfdc', '#4fa3a8', '#2a6a74')); oval(g, 5.5, -2, 10.1, 2.4, '#2a6a74'); oval(g, 5.5, -22, 8.5, 2.6, '#256069'); oval(g, 5.5, -21.6, 7, 1.8, '#9fd8f2'); line(g, [[-4, -15], [15, -15]], 'rgba(255,255,255,0.35)', 1.2)
  },
  plant(g) {
    shape(g, [[-9, -2], [-11, -18], [-6, -23], [7, -23], [11, -18], [10, -2], [6, 1], [-6, 1]], across(g, -11, 0, 11, 0, '#f0d6a0', '#cda468', '#8d6636'))
    line(g, [[-8, -18.4], [0, -16.6], [8.6, -18.6]], '#a03e30', 2); shape(g, [[-6, -23], [-9, -27], [-2, -25], [2, -28], [4, -24.6], [9, -26.4], [7, -22]], '#e3c48a')
    g.fillStyle = '#4f8f3c'; g.beginPath(); g.ellipse(-3, -8.6, 4.4, 2.2, 0.5, 0, 7); g.ellipse(3.4, -9.6, 4.4, 2.2, -0.6, 0, 7); g.fill(); line(g, [[0.4, -3], [0.4, -9]], '#4f8f3c', 1.4)
  },
  harvest(g) {
    g.strokeStyle = '#8a5a2e'; g.lineWidth = 2.4; g.beginPath(); g.ellipse(0, -9, 12, 16, 0, Math.PI, 0); g.stroke(); g.strokeStyle = '#d9a764'; g.lineWidth = 0.9; g.beginPath(); g.ellipse(-0.5, -9.5, 12, 16, 0, Math.PI, 0); g.stroke()
    oval(g, 0, -9, 14.6, 4, '#6e4526'); shape(g, [[-14.6, -9], [14.6, -9], [11, 3], [-11, 3]], across(g, -14, 0, 14, 0, '#edc07c', '#c58d4a', '#85562a'))
    g.strokeStyle = 'rgba(84,48,18,0.5)'; g.lineWidth = 0.9; for (const y of [-6, -3, 0]) { g.beginPath(); g.moveTo(-14 + (y + 9) * 0.3, y); g.quadraticCurveTo(0, y + 2.4, 14 - (y + 9) * 0.3, y); g.stroke() } for (let x = -10; x <= 10; x += 5) line(g, [[x, -7.4], [x * 0.84, 2.6]], 'rgba(84,48,18,0.35)', 0.8)
  },
  clear(g) { wood(g, 9, -36, -1, -8); line(g, [[4.6, -38], [13.4, -34.4]], '#6e4526', 3.4); line(g, [[4.6, -38.6], [13.4, -35]], '#cf9a5c', 1.4); g.fillStyle = across(g, -9, 0, 6, 0, '#f2f5fa', '#a9b3c3', '#626b7d'); g.beginPath(); g.moveTo(-7, -11); g.lineTo(5.6, -7); g.quadraticCurveTo(4, 5, -6, 9); g.quadraticCurveTo(-11, 0, -7, -11); g.fill(); line(g, [[-1, -8], [-4.4, 3]], 'rgba(70,80,96,0.5)', 1) },
}
export const drawTool = (g, id) => TOOL[id](g)
