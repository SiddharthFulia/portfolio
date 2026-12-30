// The macarons, painted once per size and then copied. A sweet keeps its flavour
// for the whole game: the row it starts in decides which one it is.
//
//   const sweets = makeSweets()
//   sweets.draw(ctx, x, y, R, flavour, bites)     centred; bites 0, 1 or 2
import { seeded, stamps } from '../../../components/arcade/canvasArt'

// Light, body, dark side, cream between the shells.
const FLAVOURS = [
  ['#ffc2d2', '#ea6189', '#a52a52', '#fff1ea'], // raspberry
  ['#fff3b0', '#f4ce43', '#b98c10', '#fffbe9'], // lemon
  ['#e4f0b8', '#adc968', '#6c8c34', '#fdf5e3'], // pistachio
  ['#c79f84', '#87563b', '#4a2919', '#efd9bd'], // chocolate
  ['#e4d5fa', '#b093e0', '#6d50a6', '#faf4ff'], // lavender
  ['#ffe3c0', '#ec9f62', '#a65b26', '#6b3a20'], // caramel
  ['#cfe2f8', '#7fabdc', '#416da3', '#fdf8ef'], // blueberry
]
export const CRUMBS = FLAVOURS.map(([light, body, dark]) => [light, body, body, dark])

function sweet(g, R, flavour, bites) {
  const [light, body, dark, cream] = FLAVOURS[flavour], any = seeded(flavour * 31 + 7), S = R * 1.35
  g.translate(S, S)
  // The lower shell, the cream, and the foot that rises in the oven.
  g.fillStyle = dark; g.beginPath(); g.arc(0, R * 0.13, R * 0.93, 0, 7); g.fill()
  g.fillStyle = cream; g.beginPath(); g.arc(0, R * 0.085, R * 0.92, 0, 7); g.fill()
  g.strokeStyle = 'rgba(60, 20, 20, 0.28)'; g.lineWidth = R * 0.02; g.beginPath(); g.arc(0, R * 0.105, R * 0.925, 0.25, Math.PI - 0.25); g.stroke()
  const foot = g.createLinearGradient(0, -R, 0, R); foot.addColorStop(0, body); foot.addColorStop(0.6, body); foot.addColorStop(1, dark)
  g.fillStyle = foot
  for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2, r = R * (0.05 + any() * 0.035); g.beginPath(); g.arc(Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88 + R * 0.02, r, 0, 7); g.fill() }
  g.strokeStyle = 'rgba(50, 10, 20, 0.2)'; g.lineWidth = R * 0.03; g.beginPath(); g.arc(0, 0, R * 0.885, 0, 7); g.stroke()
  // The upper shell: a smooth dome.
  const dome = g.createRadialGradient(-R * 0.34, -R * 0.4, R * 0.05, -R * 0.06, -R * 0.06, R * 1.02)
  dome.addColorStop(0, light); dome.addColorStop(0.5, body); dome.addColorStop(1, dark)
  g.fillStyle = dome; g.beginPath(); g.arc(0, -R * 0.02, R * 0.87, 0, 7); g.fill()
  g.save(); g.clip()
  for (let i = 0; i < 46; i++) { const a = any() * 7, d = Math.sqrt(any()) * R * 0.84; g.fillStyle = any() < 0.55 ? 'rgba(255, 255, 255, 0.26)' : 'rgba(60, 20, 20, 0.15)'; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, R * (0.012 + any() * 0.014), 0, 7); g.fill() }
  const rim = g.createRadialGradient(0, -R * 0.02, R * 0.62, 0, -R * 0.02, R * 0.88); rim.addColorStop(0, 'rgba(255, 255, 255, 0)'); rim.addColorStop(0.8, 'rgba(255, 255, 255, 0.05)'); rim.addColorStop(1, 'rgba(255, 255, 255, 0.34)')
  g.fillStyle = rim; g.fillRect(-R, -R, R * 2, R * 2)
  g.restore()
  g.save(); g.translate(-R * 0.3, -R * 0.44); g.rotate(-0.62)
  const shine = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.36); shine.addColorStop(0, 'rgba(255, 255, 255, 0.92)'); shine.addColorStop(1, 'rgba(255, 255, 255, 0)')
  g.scale(1, 0.46); g.fillStyle = shine; g.beginPath(); g.arc(0, 0, R * 0.36, 0, 7); g.fill(); g.restore()
  if (!bites) return
  const teeth = [[0.86, -0.5, 0.36], [1, -0.02, 0.38], [0.8, 0.5, 0.36], ...(bites > 1 ? [[0.3, -0.72, 0.4], [0.32, -0.12, 0.44], [0.24, 0.5, 0.42], [-0.12, 0.86, 0.3]] : [])]
  g.globalCompositeOperation = 'destination-out'
  for (const [x, y, r] of teeth) { g.beginPath(); g.arc(x * R, y * R, r * R, 0, 7); g.fill() }
  // Where it is bitten one sees the crumb and the cream.
  g.globalCompositeOperation = 'source-atop'
  for (const [colour, wide] of [[dark, 0.2], [light, 0.15], [cream, 0.06]]) { g.strokeStyle = colour; g.lineWidth = wide * R; for (const [x, y, r] of teeth) { g.beginPath(); g.arc(x * R, y * R, r * R, 0, 7); g.stroke() } }
  g.globalCompositeOperation = 'source-over'
}

export default function makeSweets() {
  const stamp = stamps()
  return { draw: (ctx, x, y, R, flavour, bites = 0) => { const S = R * 1.35; stamp(ctx, `sweet-${R.toFixed(2)}-${flavour}-${bites}`, x - S, y - S, S * 2, S * 2, (g) => sweet(g, R, flavour, bites)) } }
}
