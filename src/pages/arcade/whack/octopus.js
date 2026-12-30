// Who lives below the deck. Drawn around the middle of a hatch in units of
// 1/120 of its room: 52 wide to each side, the head ends at about -86. The light
// comes from the upper left, the sea throws a little back from the right.
//
//   octopus(g, { coat, up, squash, look: [x, y], blink, mood, wave, t })
//     up      0 below the deck, 1 out of the hatch, a little more on the way up
//     mood    calm, sly (about to duck), hurt, glad
//     wave    0 to 1: one arm in the air

export const COATS = [
  { lit: '#ffc3a4', skin: '#f26a49', deep: '#9c2b2c', spot: '#c23c30', pale: '#ffdcc4', wears: 'nothing' },
  { lit: '#dcbcff', skin: '#9b62dc', deep: '#4a2a86', spot: '#6f3db2', pale: '#ecdcff', wears: 'patch' },
  { lit: '#a9f2e0', skin: '#27ab98', deep: '#0d5a58', spot: '#157f76', pale: '#d6fbef', wears: 'scarf' },
  { lit: '#a9d2ff', skin: '#3d7fe0', deep: '#1c3a8c', spot: '#2a5cba', pale: '#d8eaff', wears: 'cap' },
]
export const GOLD = { lit: '#fffbd6', skin: '#f8bf32', deep: '#9a5b08', spot: '#d48b0c', pale: '#fff3bf', wears: 'hat' }

const INK = '#2a1420'
const oval = (g, x, y, rx, ry, turn = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, 7) }
const curve = (p, q, r, s, t) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * p[k] + 3 * u * u * t * q[k] + 3 * u * t * t * r[k] + t * t * t * s[k]) }

// Gradients in the units of the figure can be used again at every place.
const paints = new Map()
function paint(g, coat) {
  let own = paints.get(g)
  if (!own) paints.set(g, own = new Map())
  let p = own.get(coat)
  if (!p) {
    const body = g.createRadialGradient(-14, -62, 4, -2, -40, 74), arm = g.createLinearGradient(0, -14, 0, 26), edge = g.createLinearGradient(8, 0, 38, 0)
    body.addColorStop(0, coat.lit); body.addColorStop(0.36, coat.skin); body.addColorStop(1, coat.deep)
    arm.addColorStop(0, coat.skin); arm.addColorStop(0.35, coat.lit); arm.addColorStop(0.6, coat.skin); arm.addColorStop(1, coat.deep)
    edge.addColorStop(0, 'rgba(150,235,255,0)'); edge.addColorStop(1, 'rgba(150,235,255,0.55)')
    own.set(coat, p = { body, arm, edge })
  }
  return p
}
export const forgetPaints = (g) => paints.delete(g)

const bodyPath = (g) => {
  g.beginPath()
  g.moveTo(-31, 18)
  g.bezierCurveTo(-35, 0, -29, -13, -31, -26)
  g.bezierCurveTo(-39, -41, -37, -67, -20, -78)
  g.bezierCurveTo(-8, -86, 11, -86, 22, -77)
  g.bezierCurveTo(37, -65, 38, -41, 31, -26)
  g.bezierCurveTo(29, -13, 35, 0, 31, 18)
  g.closePath()
}

// An arm along a curve, thick at the body and thin at the tip, `far` of it out.
function arm(g, coat, p, q, r, s, wide, far, cups) {
  if (far <= 0.05) return
  const n = 13, left = [], right = [], mid = []
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * far, [x, y] = curve(p, q, r, s, t), [x2, y2] = curve(p, q, r, s, Math.min(1, t + 0.02)), [x1, y1] = curve(p, q, r, s, Math.max(0, t - 0.02))
    const l = Math.hypot(x2 - x1, y2 - y1) || 1, w = wide * (1 - 0.72 * (i / n)) / 2, nx = -(y2 - y1) / l, ny = (x2 - x1) / l
    left.push([x + nx * w, y + ny * w]); right.push([x - nx * w, y - ny * w]); mid.push([x, y, nx, ny, w])
  }
  const [ex, ey, , , ew] = mid[n]
  g.beginPath()
  left.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.arc(ex, ey, ew, Math.atan2(left[n][1] - ey, left[n][0] - ex), Math.atan2(right[n][1] - ey, right[n][0] - ex), true)
  right.reverse().forEach(([x, y]) => g.lineTo(x, y))
  g.closePath()
  g.fillStyle = paint(g, coat).arm
  g.fill()
  g.strokeStyle = coat.deep
  g.lineWidth = 1.3
  g.stroke()
  if (!cups) return
  for (let i = 3; i < n; i += 2) {
    const [x, y, nx, ny, w] = mid[i], side = w * 0.42 * cups
    g.fillStyle = coat.pale
    oval(g, x + nx * side, y + ny * side, w * 0.42, w * 0.36, Math.atan2(ny, nx)); g.fill()
    g.fillStyle = coat.spot
    oval(g, x + nx * side, y + ny * side, w * 0.17, w * 0.15); g.fill()
  }
}

function eyes(g, { coat, look, blink, mood }) {
  const hurt = mood === 'hurt', glad = mood === 'glad'
  for (const side of [-1, 1]) {
    const x = side * 13, y = -31
    if (coat.wears === 'patch' && side > 0 && !hurt) {
      g.strokeStyle = '#1c1420'; g.lineWidth = 2.6
      g.beginPath(); g.moveTo(-34, -52); g.quadraticCurveTo(0, -50, 34, -30); g.stroke()
      g.fillStyle = '#241a2b'
      g.beginPath(); g.moveTo(3, -41); g.quadraticCurveTo(14, -45, 25, -38); g.quadraticCurveTo(25, -21, 14, -19); g.quadraticCurveTo(3, -22, 3, -41); g.fill()
      g.fillStyle = 'rgba(255,255,255,0.16)'
      oval(g, 11, -35, 5, 3, -0.3); g.fill()
      continue
    }
    if (hurt) {
      g.strokeStyle = INK; g.lineWidth = 3.4; g.lineCap = 'round'; g.lineJoin = 'round'
      g.beginPath(); g.moveTo(x - side * 7, y - 6.5); g.lineTo(x + side * 4.5, y); g.lineTo(x - side * 7, y + 6.5); g.stroke()
      continue
    }
    if (glad) {
      g.strokeStyle = INK; g.lineWidth = 3.2; g.lineCap = 'round'
      g.beginPath(); g.arc(x, y + 3, 7, Math.PI * 1.12, Math.PI * 1.88); g.stroke()
      continue
    }
    g.fillStyle = 'rgba(40,10,30,0.28)'
    oval(g, x, y + 1.5, 11.2, 12); g.fill()
    g.fillStyle = '#fffdf6'
    oval(g, x, y, 10, 11); g.fill()
    const px = x + look[0] * 3.6, py = y + look[1] * 3.6
    g.fillStyle = INK
    oval(g, px, py, 5.6, 6.6); g.fill()
    g.fillStyle = '#fff'
    oval(g, px - 2, py - 2.6, 2.1, 2.3); g.fill()
    oval(g, px + 2, py + 2.4, 1, 1); g.fill()
    // The lid: closes for a blink, hangs low when it is about to duck.
    const low = Math.max(blink, mood === 'sly' ? 0.42 : 0.1)
    g.save()
    oval(g, x, y, 10.6, 11.6); g.clip()
    g.fillStyle = coat.skin
    g.fillRect(x - 12, y - 13, 24, 1.6 + 23 * low)
    g.fillStyle = coat.deep
    g.fillRect(x - 12, y - 12.4 + 23 * low, 24, 1.5)
    g.restore()
  }
}

function mouth(g, { coat, mood }) {
  g.strokeStyle = INK; g.lineWidth = 2.4; g.lineCap = 'round'
  if (mood === 'hurt') {
    g.fillStyle = '#5b1a2c'
    oval(g, 0, -11, 5.5, 6.5); g.fill(); g.stroke()
  } else if (mood === 'glad') {
    g.fillStyle = '#5b1a2c'
    g.beginPath(); g.moveTo(-9, -17); g.quadraticCurveTo(0, -14, 9, -17); g.quadraticCurveTo(6, -5, 0, -5); g.quadraticCurveTo(-6, -5, -9, -17); g.fill(); g.stroke()
    g.fillStyle = '#ff8d8d'
    oval(g, 0, -8.4, 4.4, 2.6); g.fill()
  } else if (mood === 'sly') {
    g.beginPath(); g.moveTo(-8, -13); g.quadraticCurveTo(1, -7, 9, -16); g.stroke()
    g.fillStyle = '#ff7f8c'
    g.beginPath(); g.moveTo(0, -11); g.quadraticCurveTo(1, -2.5, 5, -4); g.quadraticCurveTo(9, -6, 6.4, -13); g.closePath(); g.fill()
    g.strokeStyle = '#b8404f'; g.lineWidth = 1; g.stroke()
  } else {
    g.beginPath(); g.moveTo(-6, -14.5); g.quadraticCurveTo(0, -9.5, 6, -14.5); g.stroke()
  }
  if (mood !== 'hurt') {
    g.fillStyle = coat.pale; g.globalAlpha *= 0.35
    oval(g, -24, -18, 5, 3.2); g.fill()
    oval(g, 24, -18, 5, 3.2); g.fill()
    g.globalAlpha /= 0.35
  }
}

const WEAR = {
  nothing(g, coat) { // a starfish that never lets go
    g.save(); g.translate(17, -66); g.rotate(0.4)
    g.fillStyle = '#ffd166'; g.strokeStyle = '#b87414'; g.lineWidth = 1.3; g.lineJoin = 'round'
    g.beginPath()
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 4 : 9.5, a = (i * Math.PI) / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r) }
    g.closePath(); g.fill(); g.stroke()
    g.fillStyle = '#e7a02a'
    for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5 - Math.PI / 2; oval(g, Math.cos(a) * 4.4, Math.sin(a) * 4.4, 0.9, 0.9); g.fill() }
    g.restore()
    g.fillStyle = coat.spot
  },
  patch() {},
  scarf(g) {
    g.fillStyle = '#e23b45'
    g.beginPath(); g.moveTo(-36, -52); g.bezierCurveTo(-36, -70, -24, -82, 0, -84); g.bezierCurveTo(24, -82, 36, -70, 36, -52); g.quadraticCurveTo(0, -66, -36, -52); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.9)'
    for (const [x, y] of [[-22, -66], [-7, -72], [9, -72], [23, -65], [1, -79], [-14, -77], [15, -78]]) { oval(g, x, y, 1.9, 1.9); g.fill() }
    g.strokeStyle = '#9e1f2c'; g.lineWidth = 2
    g.beginPath(); g.moveTo(-36, -52); g.quadraticCurveTo(0, -66, 36, -52); g.stroke()
    g.fillStyle = '#c92d38'
    g.beginPath(); g.moveTo(34, -55); g.quadraticCurveTo(50, -60, 51, -47); g.quadraticCurveTo(43, -49, 35, -51); g.fill()
    g.beginPath(); g.moveTo(34, -53); g.quadraticCurveTo(47, -45, 42, -36); g.quadraticCurveTo(37, -44, 33, -50); g.fill()
  },
  cap(g) {
    g.save(); g.translate(-5, -78); g.rotate(-0.16)
    g.fillStyle = '#f7f4ec'; g.strokeStyle = '#9fb0c4'; g.lineWidth = 1.4
    g.beginPath(); g.moveTo(-19, 4); g.bezierCurveTo(-26, -9, -12, -15, 0, -14); g.bezierCurveTo(13, -15, 26, -9, 19, 4); g.closePath(); g.fill(); g.stroke()
    g.fillStyle = '#1d3a72'
    g.beginPath(); g.moveTo(-19, 1); g.quadraticCurveTo(0, 7, 19, 1); g.lineTo(18, 7); g.quadraticCurveTo(0, 13, -18, 7); g.closePath(); g.fill()
    g.fillStyle = '#ffce54'
    oval(g, 0, 7, 3, 3); g.fill()
    g.restore()
  },
  hat(g) {
    g.save(); g.translate(0, -74); g.rotate(-0.08)
    g.fillStyle = '#23284a'
    g.beginPath(); g.moveTo(-24, 0); g.bezierCurveTo(-24, -16, -14, -21, 0, -20); g.bezierCurveTo(14, -21, 24, -16, 24, 0); g.closePath(); g.fill()
    const felt = g.createLinearGradient(-30, -14, 26, 12)
    felt.addColorStop(0, '#4a5390'); felt.addColorStop(0.5, '#2b3160'); felt.addColorStop(1, '#171a38')
    g.fillStyle = felt; g.strokeStyle = '#ffd75e'; g.lineWidth = 2.6; g.lineJoin = 'round'
    g.beginPath(); g.moveTo(-41, 3); g.bezierCurveTo(-30, -8, -20, -19, 0, -14); g.bezierCurveTo(20, -19, 30, -8, 41, 3); g.bezierCurveTo(22, 4, 14, 10, 0, 10); g.bezierCurveTo(-14, 10, -22, 4, -41, 3); g.closePath(); g.fill(); g.stroke()
    g.fillStyle = '#fff4c4'
    oval(g, 0, -2, 5.6, 5.6); g.fill()
    g.strokeStyle = '#c98a12'; g.lineWidth = 1.3; g.stroke()
    g.fillStyle = '#c98a12'
    g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 1.6 : 3.8, a = (i * Math.PI) / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * r, -2 + Math.sin(a) * r) } g.fill()
    g.restore()
  },
}

// Arms over the front edge of the hatch: from, two handles, tip, width, cups.
const OVER = [
  [[-25, -2], [-34, -16], [-47, 0], [-41, 19], 13, 1],
  [[-9, 0], [-14, -11], [-22, 8], [-14, 25], 13, 1],
  [[10, 0], [15, -11], [22, 8], [16, 24], 13, -1],
  [[26, -2], [35, -15], [46, 2], [52, 14], 13, -1],
]

export default function octopus(g, pose) {
  const { coat, up, squash = 0, wave = 0, t = 0 } = pose
  if (up <= 0.02) return
  const p = paint(g, coat), breath = Math.sin(t / 260) * 0.012
  g.save()
  g.save()
  // Below the front edge of the hatch nothing of the body is seen.
  g.beginPath(); g.moveTo(-90, -190); g.lineTo(90, -190); g.lineTo(90, 0); g.lineTo(43, 0); g.ellipse(0, 0, 43, 12.5, 0, 0, Math.PI); g.lineTo(-90, 0); g.closePath(); g.clip()
  g.translate(0, (1 - up) * 104 + squash * 5)
  g.scale(1 + squash * 0.36 - breath, 1 - squash * 0.46 + breath)
  if (wave > 0.05) {
    const s = Math.sin(t / 90) * 7
    arm(g, coat, [27, 2], [46, -8], [36 + s * 0.4, -44], [55 + s, -62], 13, wave, 1)
  }
  bodyPath(g)
  g.fillStyle = p.body; g.fill()
  g.save(); g.clip()
  g.fillStyle = coat.spot; g.globalAlpha = 0.5
  for (const [x, y, r] of [[-25, -58, 5], [-15, -72, 3.4], [27, -52, 5.4], [18, -68, 3.6], [4, -76, 2.6], [-29, -44, 2.8], [30, -38, 2.8]]) { oval(g, x, y, r, r * 0.86); g.fill() }
  g.globalAlpha = 1
  g.fillStyle = p.edge; bodyPath(g); g.fill()
  g.fillStyle = coat.deep; g.globalAlpha = 0.5
  oval(g, 0, 16, 36, 15); g.fill()
  g.globalAlpha = 1
  g.restore()
  g.strokeStyle = coat.deep; g.lineWidth = 1.6
  bodyPath(g); g.stroke()
  // Wet skin.
  g.fillStyle = 'rgba(255,255,255,0.62)'
  oval(g, -16, -65, 8.5, 4.6, -0.75); g.fill()
  oval(g, -26, -50, 2.4, 4, 0.2); g.fill()
  if (coat.wears !== 'scarf') { eyes(g, pose); mouth(g, pose); WEAR[coat.wears](g, coat) } else { WEAR.scarf(g); eyes(g, pose); mouth(g, pose) }
  g.restore()
  const far = Math.max(0, Math.min(1, (up - 0.72) / 0.26)) * (1 - squash * 0.25)
  OVER.forEach(([a, b, c, d, w, cups], i) => {
    const s = Math.sin(t / 330 + i * 1.9) * 1.6
    arm(g, coat, a, b, [c[0] + s, c[1]], [d[0] + s * 1.6 + squash * d[0] * 0.2, d[1] - Math.abs(s) * 0.6], w, far, cups)
  })
  g.restore()
}
