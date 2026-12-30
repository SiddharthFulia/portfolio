// Who works in the mine: a figure with joints, seen from the side, looking right.
// 100 units tall, its feet at (0, 0).
//
//   drawMiner(g, { swing, metal, coat, lamp })   swing 0 (raised) … 1 (in the rock)
//   drawPusher(g, step, coat)                    walking, both hands before the body
//   drawPick(g, metal)                           the grip in (0, 0), the head to the right
//   TIP                                          how far the point of the pick is from the feet
const { PI } = Math
export const METALS = { wooden: ['#c08a52', '#7d4f2a', '#e3b682'], stone: ['#a5a3ad', '#5f5d6c', '#dcdbe3'], iron: ['#b8c6d4', '#5d7085', '#f2f8ff'], gold: ['#f8c33c', '#a86a10', '#fff1ae'], diamond: ['#7fe6ee', '#2a8fa8', '#eaffff'] }
export const COATS = [['#b5533a', '#7a2f28'], ['#3f7f86', '#22505c'], ['#c08a35', '#80551c'], ['#7a5a9c', '#4b3569']]
export const TIP = [71, -34]

const mix = (a, b, u) => a + (b - a) * u
const between = (a, b, u) => a.map((v, i) => mix(v, b[i], u))
// Where an elbow or a knee is, between two points with two bones.
const joint = ([x0, y0], [x1, y1], a, b, side) => {
  const dx = x1 - x0, dy = y1 - y0, d = Math.max(0.01, Math.min(a + b - 0.05, Math.hypot(dx, dy))), k = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - k * k)) * side, l = Math.hypot(dx, dy) || 1
  return [x0 + (dx / l) * k - (dy / l) * h, y0 + (dy / l) * k + (dx / l) * h]
}
const limb = (g, points, w0, w1, color, light) => {
  g.lineCap = g.lineJoin = 'round'
  for (let i = 1; i < points.length; i++) { g.strokeStyle = color; g.lineWidth = i === 1 ? w0 : w1; g.beginPath(); g.moveTo(...points[i - 1]); g.lineTo(...points[i]); g.stroke() }
  if (!light) return
  g.strokeStyle = light; g.lineWidth = 1.5; g.beginPath(); points.forEach(([x, y], i) => { const w = (i ? w1 : w0) * 0.3; if (i) g.lineTo(x + w, y - w * 0.5); else g.moveTo(x + w, y - w * 0.3) }); g.stroke()
}
const boot = (g, [x, y], turn, dark) => {
  g.save(); g.translate(x, y); g.rotate(turn)
  g.fillStyle = dark ? '#1b1420' : '#2a1f2b'; g.beginPath(); g.moveTo(-4.6, -9); g.lineTo(4, -9); g.quadraticCurveTo(4.6, -4.6, 9.6, -4); g.quadraticCurveTo(12, -3, 11.6, 0); g.lineTo(-5, 0); g.closePath(); g.fill()
  g.fillStyle = '#0f0b14'; g.fillRect(-5, -1.4, 16.6, 1.8)
  if (!dark) { g.strokeStyle = 'rgba(255,196,120,0.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(4, -9); g.quadraticCurveTo(4.8, -4.8, 9.8, -4); g.stroke() }
  g.restore()
}

export function drawPick(g, metal = 'wooden') {
  const [mid, dark, light] = METALS[metal]
  const wood = g.createLinearGradient(0, -2.4, 0, 2.4); wood.addColorStop(0, '#d39c60'); wood.addColorStop(1, '#6d4223')
  g.fillStyle = wood; g.beginPath(); g.moveTo(-14, -1.7); g.lineTo(38, -2.1); g.lineTo(38, 2.1); g.lineTo(-14, 2.3); g.quadraticCurveTo(-16.6, 0.4, -14, -1.7); g.fill()
  const steel = g.createLinearGradient(33, 0, 44, 0); steel.addColorStop(0, dark); steel.addColorStop(0.5, mid); steel.addColorStop(1, dark)
  g.fillStyle = steel; g.beginPath(); g.moveTo(37, -5); g.quadraticCurveTo(35.6, -17, 25, -27); g.quadraticCurveTo(41, -20, 44, -5); g.lineTo(44, 5); g.quadraticCurveTo(41, 20, 25, 27); g.quadraticCurveTo(35.6, 17, 37, 5); g.closePath(); g.fill()
  g.strokeStyle = light; g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath(); g.moveTo(26.6, -25.4); g.quadraticCurveTo(40.4, -18.6, 42.8, -5); g.moveTo(42.8, 5); g.quadraticCurveTo(41, 14, 35, 20); g.stroke()
  g.fillStyle = dark; g.fillRect(34.4, -4.6, 9.8, 9.2); g.fillStyle = light; g.globalAlpha *= 0.5; g.fillRect(34.4, -4.6, 9.8, 1.7); g.globalAlpha /= 0.5
}

const head = (g, [x, y], tilt, lamp) => {
  g.save(); g.translate(x, y); g.rotate(tilt)
  g.fillStyle = '#c98a66'; g.beginPath(); g.moveTo(-6, -4); g.lineTo(5.6, -4.6); g.quadraticCurveTo(7, -2.6, 7, -1.2); g.quadraticCurveTo(10.4, 1.2, 9.6, 2.6); g.quadraticCurveTo(8.4, 3.4, 7, 3); g.lineTo(6, 8); g.lineTo(-3, 9); g.lineTo(-6.4, 4); g.closePath(); g.fill() // face and nose
  g.fillStyle = '#e8b189'; g.beginPath(); g.moveTo(3, -4.6); g.quadraticCurveTo(7, -2.6, 7, -1.2); g.quadraticCurveTo(10.4, 1.2, 9.6, 2.6); g.quadraticCurveTo(8, 3.2, 6.6, 2.8); g.quadraticCurveTo(5, -1, 3, -4.6); g.fill()
  g.fillStyle = '#59341f'; g.beginPath(); g.moveTo(-6.6, 1); g.quadraticCurveTo(-3, 3.4, -1.4, 1.6); g.quadraticCurveTo(2, 4.6, 7.4, 3.6); g.quadraticCurveTo(9, 6, 7.6, 10.2); g.quadraticCurveTo(3, 15.6, -2.6, 12.2); g.quadraticCurveTo(-7.4, 8, -6.6, 1); g.fill() // beard
  g.strokeStyle = '#a86a3c'; g.lineWidth = 1.1; g.lineCap = 'round'; g.beginPath(); g.moveTo(7.8, 5.2); g.quadraticCurveTo(7.8, 9, 5, 11.4); g.stroke()
  g.fillStyle = '#d6a07e'; g.beginPath(); g.ellipse(-2.6, 0.4, 1.9, 2.7, 0.2, 0, 7); g.fill()
  g.fillStyle = '#1c1216'; g.beginPath(); g.ellipse(5.2, -0.6, 0.9, 1.3, 0, 0, 7); g.fill()
  const cap = g.createLinearGradient(-9, -14, 9, -4); cap.addColorStop(0, '#a35c10'); cap.addColorStop(0.55, '#e8a02a'); cap.addColorStop(1, '#ffd878')
  g.fillStyle = cap; g.beginPath(); g.moveTo(-9.4, -3); g.quadraticCurveTo(-9.4, -14, 0, -14.4); g.quadraticCurveTo(8.6, -13.6, 9, -4.4); g.quadraticCurveTo(0, -2, -9.4, -3); g.fill()
  g.fillStyle = '#8c4d0c'; g.beginPath(); g.moveTo(-10.6, -3.6); g.quadraticCurveTo(0, -1.4, 12.6, -4.6); g.quadraticCurveTo(12.8, -3, 11, -2.8); g.quadraticCurveTo(0, 0.4, -10.8, -1.8); g.closePath(); g.fill()
  g.strokeStyle = 'rgba(255,240,200,0.8)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-2, -12.9); g.quadraticCurveTo(5, -12, 7, -7); g.stroke()
  g.fillStyle = '#3a3140'; g.beginPath(); g.roundRect(7, -10.6, 4.6, 5.8, 1.4); g.fill()
  g.fillStyle = lamp ? '#fff8dc' : '#8d8a94'; g.beginPath(); g.ellipse(11.6, -7.7, 1.6, 2.7, 0, 0, 7); g.fill()
  g.restore()
}
const body = (g, hip, neck, [coat, shade]) => {
  const lean = Math.atan2(neck[0] - hip[0], hip[1] - neck[1]), long = Math.hypot(neck[0] - hip[0], neck[1] - hip[1])
  g.save(); g.translate(...hip); g.rotate(lean)
  const cloth = g.createLinearGradient(-10, 0, 11, 0); cloth.addColorStop(0, shade); cloth.addColorStop(0.62, coat); cloth.addColorStop(1, coat)
  g.fillStyle = cloth; g.beginPath(); g.moveTo(-8.6, 3); g.quadraticCurveTo(-11.6, -long * 0.6, -8, -long + 1); g.quadraticCurveTo(-1, -long - 4, 6.6, -long + 2); g.quadraticCurveTo(12, -long * 0.55, 9, 3); g.closePath(); g.fill()
  const bib = g.createLinearGradient(-9, 0, 10, 0); bib.addColorStop(0, '#22263f'); bib.addColorStop(1, '#46507c')
  g.fillStyle = bib; g.beginPath(); g.moveTo(-9.2, 5); g.lineTo(-9.4, -8); g.lineTo(-2, -10); g.lineTo(-0.4, -long * 0.72); g.lineTo(9.4, -long * 0.7); g.lineTo(9.6, 5); g.closePath(); g.fill()
  g.strokeStyle = '#353c63'; g.lineWidth = 3; g.beginPath(); g.moveTo(3, -long * 0.7); g.quadraticCurveTo(0, -long, -4.6, -long + 2); g.stroke(); g.fillStyle = '#f0c45a'; g.beginPath(); g.arc(3.4, -long * 0.67, 1.4, 0, 7); g.fill()
  g.fillStyle = '#4c2c1c'; g.fillRect(-9.4, -3.4, 19.4, 4.4); g.fillStyle = '#e2b34a'; g.fillRect(5, -3.6, 3.4, 4.8)
  g.strokeStyle = 'rgba(255,205,140,0.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(9.7, 2); g.quadraticCurveTo(12, -long * 0.55, 6.6, -long + 2); g.stroke()
  g.restore()
}

export function drawMiner(g, { swing = 0, metal = 'wooden', coat = COATS[0], lamp = true } = {}) {
  const u = swing, hip = between([-7, -47], [-3, -42], u), neck = between([-14, -77], [9, -72], u), shoulder = [neck[0] + 1.4, neck[1] + 5]
  const grip = between([-14, -95], [31, -45], u), turn = mix(-2.35, 0.36, u) // of the handle
  const along = (d) => [grip[0] + Math.cos(turn) * d, grip[1] + Math.sin(turn) * d]
  const back = [-23, 0], front = [15, 0], far = along(12), near = along(-9)
  limb(g, [hip, joint(hip, [back[0] - 1, -8], 21, 21, -1), [back[0] - 1, -8]], 10, 8, '#1d2036'); boot(g, back, 0, true)
  limb(g, [[shoulder[0] + 2, shoulder[1]], joint(shoulder, far, 18, 18, 1), far], 7.4, 6, coat[1])
  g.save(); g.translate(...grip); g.rotate(turn); drawPick(g, metal); g.restore()
  limb(g, [hip, joint(hip, [front[0] - 1, -8], 21, 21, -1), [front[0] - 1, -8]], 11, 8.6, '#363e66', 'rgba(255,205,140,0.35)'); boot(g, front, 0)
  body(g, hip, neck, coat)
  head(g, [neck[0] + mix(2, 5.4, u), neck[1] - 12], mix(-0.28, 0.2, u), lamp)
  const elbow = joint(shoulder, near, 17, 17, 1)
  limb(g, [shoulder, elbow, near], 8.4, 6.6, coat[0], 'rgba(255,214,160,0.5)')
  for (const p of [far, near]) { g.fillStyle = '#c98a66'; g.beginPath(); g.arc(...p, 3.8, 0, 7); g.fill(); g.fillStyle = 'rgba(255,220,180,0.6)'; g.beginPath(); g.arc(p[0] + 1, p[1] - 1.2, 1.8, 0, 7); g.fill() }
}

export function drawPusher(g, step, coat = COATS[1]) {
  const a = Math.sin(step), hip = [-6, -45 + Math.abs(a) * 1.6], neck = [10, -73 + Math.abs(a) * 1.6], hands = [31, -42]
  const foot = (s) => [-6 + s * 17, -Math.max(0, Math.cos(step) * s) * 7], leg = (s, color, dark) => { const f = foot(s), ankle = [f[0] - 1, f[1] - 8]; limb(g, [hip, joint(hip, ankle, 21, 21, -1), ankle], 10.4, 8.4, color, dark ? null : 'rgba(255,205,140,0.3)'); boot(g, f, 0, dark) }
  leg(-a, '#1d2036', true)
  const shoulder = [neck[0] + 1, neck[1] + 5]
  limb(g, [shoulder, joint(shoulder, hands, 18, 17, 1), hands], 7.4, 6, coat[1])
  leg(a, '#363e66'); body(g, hip, neck, coat); head(g, [neck[0] + 4, neck[1] - 11], 0.12, true)
  limb(g, [shoulder, joint(shoulder, [hands[0], hands[1] + 3], 18, 17, 1), [hands[0], hands[1] + 3]], 8.2, 6.4, coat[0], 'rgba(255,214,160,0.45)')
  g.fillStyle = '#c98a66'; g.beginPath(); g.arc(hands[0], hands[1] + 2, 3.8, 0, 7); g.fill()
}
