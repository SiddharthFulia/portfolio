// Sheep from above. They graze beside the board while the fence is built, and
// once it is closed they come running and jump over it, one after the other.
import { speck } from '../../../components/arcade/sprite.js'
import { SUN } from './meadow.js'

const WOOL = Array.from({ length: 13 }, (_, k) => { const a = (k / 13) * Math.PI * 2; return [Math.cos(a) * 0.31, Math.sin(a) * 0.19, 0.105 + (k % 3) * 0.012] })
const CURLS = Array.from({ length: 16 }, (_, k) => [(speck(k, 1) - 0.5) * 0.5, (speck(k, 2) - 0.5) * 0.28, 0.05 + speck(k, 3) * 0.035])

// One sheep, `s` long, looking along `turn`. `up` is how high it is in the air,
// `step` where its legs are, `graze` how far down its head is, `nod` a turn of it.
export function sheep(g, x, y, s, turn, { up = 0, step = 0, graze = 0, nod = 0 } = {}) {
  const c = Math.cos(turn), n = Math.sin(turn), size = s * (1 + up * 0.32)
  const at = (u, v) => [x + (u * c - v * n) * size, y + (u * n + v * c) * size]
  const dot = (u, v, r) => { const [a, b] = at(u, v); g.moveTo(a + r * size, b); g.arc(a, b, r * size, 0, 7) }
  // Its shadow leaves it when it jumps.
  const far = s * (0.13 + up * 0.62), [sx, sy] = [SUN[0] * far, SUN[1] * far]
  g.save()
  g.translate(sx, sy)
  g.fillStyle = `rgba(10,30,12,${0.42 - up * 0.14})`
  g.beginPath()
  for (const [u, v, r] of WOOL) dot(u, v, r)
  dot(0, 0, 0.2); dot(-0.14, 0, 0.17); dot(0.14, 0, 0.17); dot(0.5, 0, 0.1)
  g.fill()
  g.restore()
  const swing = Math.sin(step) * 0.09
  g.fillStyle = '#2b2326'
  g.beginPath()
  for (const [u, v, way] of [[0.2, 0.2, 1], [0.2, -0.2, -1], [-0.2, 0.2, -1], [-0.2, -0.2, 1]]) if (step) dot(u + swing * way + up * (u > 0 ? 0.12 : -0.12), v * 1.12, 0.045)
  g.fill()
  // Head: under the wool, forward when it runs, low when it eats.
  const hu = 0.47 + graze * 0.03 + up * 0.04, hv = nod * 0.1, ears = at(hu - 0.045, hv)
  g.save()
  g.translate(ears[0], ears[1])
  g.rotate(turn + nod * 0.7)
  g.scale(size, size)
  g.fillStyle = '#3a2d31'
  g.beginPath(); g.ellipse(-0.01, 0.13, 0.04, 0.085, -0.45, 0, 7); g.ellipse(-0.01, -0.13, 0.04, 0.085, 0.45, 0, 7); g.fill()
  g.fillStyle = '#c98f8f'
  g.beginPath(); g.ellipse(-0.004, 0.135, 0.018, 0.054, -0.45, 0, 7); g.ellipse(-0.004, -0.135, 0.018, 0.054, 0.45, 0, 7); g.fill()
  g.fillStyle = '#322629'
  g.beginPath(); g.ellipse(0.06, 0, 0.14, 0.092, 0, 0, 7); g.fill()
  g.fillStyle = '#57464a'
  g.beginPath(); g.ellipse(0.05, -0.02, 0.095, 0.045, 0, 0, 7); g.fill()
  { g.fillStyle = '#fff'; g.beginPath(); g.arc(0.08, 0.056, 0.021, 0, 7); g.arc(0.08, -0.056, 0.021, 0, 7); g.fill(); g.fillStyle = '#120c0e'; g.beginPath(); g.arc(0.09, 0.056, 0.011, 0, 7); g.arc(0.09, -0.056, 0.011, 0, 7); g.fill() }
  g.restore()
  // Wool: a dark hem, the coat, then curls that catch the light.
  const wool = (tone, grow, dx, dy) => { g.save(); g.translate(dx * size, dy * size); g.fillStyle = tone; g.beginPath(); for (const [u, v, r] of WOOL) dot(u, v, r * grow); dot(0, 0, 0.22 * grow); dot(-0.15, 0, 0.19 * grow); dot(0.15, 0, 0.19 * grow); g.fill(); g.restore() }
  wool('#a89a90', 1.08, 0.012, 0.014)
  wool('#e4dbcd', 1, 0, 0)
  wool('#fbf6ea', 0.8, -0.022, -0.026)
  g.strokeStyle = 'rgba(150,132,116,0.55)'
  g.lineWidth = Math.max(0.7, size * 0.013)
  g.lineCap = 'round'
  g.beginPath()
  for (const [u, v, r] of CURLS) { const [a, b] = at(u, v); g.moveTo(a + r * size * Math.cos(0.2), b + r * size * Math.sin(0.2)); g.arc(a, b, r * size, 0.2, 2.6) }
  g.stroke()
  g.fillStyle = '#fbf6ea'
  g.beginPath(); dot(-0.42, Math.sin(step * 0.5) * 0.02, 0.055); g.fill()
  // A tuft between the ears.
  g.beginPath(); dot(hu - 0.07, hv, 0.066); dot(hu - 0.03, hv * 1.2, 0.045); g.fill()
}
