// The table under the paper: dark walnut in the light of a lamp at the top left,
// and on a wide stage a few coloured pencils that lie about. Painted once per
// size, in the pixels of the page.
import { seeded } from '../canvasArt'

const BOARD = 168 // how wide a plank is

function plank(g, y, w, tall, any) {
  const tone = 0.86 + any() * 0.28
  const mix = (r, b, l) => `rgb(${[r, b, l].map((v) => Math.round(v * tone)).join(',')})`
  g.save()
  g.beginPath(); g.rect(0, y, w, tall); g.clip()
  g.fillStyle = mix(66, 43, 29)
  g.fillRect(0, y, w, tall)
  // The grain runs along the plank and bends around a knot.
  const knot = [w * any(), y + tall * (0.25 + any() * 0.5), 14 + any() * 16], sway = any() * 9
  for (let k = 0; k < tall / 3.2; k++) {
    const at = y + k * 3.2 + any() * 3
    g.strokeStyle = any() < 0.6 ? `rgba(22,12,7,${0.1 + any() * 0.26})` : `rgba(178,120,78,${0.03 + any() * 0.09})`
    g.lineWidth = 0.6 + any() * 1.7
    g.beginPath()
    for (let x = -20; x <= w + 20; x += 24) {
      const near = Math.exp(-(((x - knot[0]) / 74) ** 2)), away = at < knot[1] ? -1 : 1
      const v = at + Math.sin(x / 190 + sway + k * 0.045) * 3.4 + near * away * knot[2] * Math.exp(-Math.abs(at - knot[1]) / 24)
      if (x < 0) g.moveTo(x, v); else g.lineTo(x, v)
    }
    g.stroke()
  }
  for (let r = 1; r > 0.1; r -= 0.24) {
    g.strokeStyle = `rgba(18,9,5,${0.5 - r * 0.24})`
    g.lineWidth = 1.6
    g.beginPath(); g.ellipse(knot[0], knot[1], knot[2] * 1.7 * r, knot[2] * 0.62 * r, 0, 0, 7); g.stroke()
  }
  g.restore()
  g.fillStyle = 'rgba(8,4,2,0.8)'
  g.fillRect(0, y + tall - 2, w, 2)
  g.fillStyle = 'rgba(214,158,110,0.13)'
  g.fillRect(0, y, w, 1)
}

function crayon(g, x, y, turn, long, light, dark) {
  g.save()
  g.translate(x, y)
  g.rotate(turn)
  g.shadowColor = 'rgba(0,0,0,0.62)'; g.shadowBlur = 9; g.shadowOffsetX = 5; g.shadowOffsetY = 8
  g.fillStyle = dark
  g.beginPath(); g.moveTo(0, 0); g.lineTo(23, -7); g.lineTo(long, -7); g.lineTo(long, 7); g.lineTo(23, 7); g.fill()
  g.shadowColor = 'transparent'
  g.fillStyle = '#e4bd8a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(26, -7); g.lineTo(26, 7); g.fill()
  g.fillStyle = '#b98a58'; g.beginPath(); g.moveTo(0, 0); g.lineTo(26, 2); g.lineTo(26, 7); g.fill()
  g.fillStyle = light; g.beginPath(); g.moveTo(0, 0); g.lineTo(9, -2.6); g.lineTo(9, 2.6); g.fill()
  g.fillStyle = light; g.fillRect(25, -7, long - 25, 9)
  g.fillStyle = dark; g.fillRect(25, 2, long - 25, 5)
  g.fillStyle = 'rgba(255,255,255,0.32)'; g.fillRect(25, -5, long - 25, 1.8)
  g.fillStyle = '#e7d9bd'; g.fillRect(long - 12, -7, 3, 14)
  g.restore()
}

export default function deskTop(g, w, h) {
  const any = seeded(41), rows = Math.ceil(h / BOARD) + 1
  for (let k = 0; k < rows; k++) plank(g, k * BOARD - 46, w, BOARD, any)

  if (w > 860 && h > 560) {
    const x = w - 300, y = h - 44
    crayon(g, x + 24, y - 32, -0.07, 330, '#ef5d62', '#b2323b')
    crayon(g, x + 2, y - 4, 0.035, 330, '#4fb7e0', '#23779f')
    crayon(g, x + 40, y + 24, -0.02, 330, '#6fc57c', '#38814a')
    crayon(g, x + 96, 30, 0.16, 330, '#f3b43f', '#b87615')
  }

  const lamp = g.createRadialGradient(w * 0.3, h * 0.1, 0, w * 0.34, h * 0.24, Math.hypot(w, h) * 0.72)
  lamp.addColorStop(0, 'rgba(255,205,140,0.34)')
  lamp.addColorStop(0.42, 'rgba(255,180,110,0.08)')
  lamp.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = lamp
  g.fillRect(0, 0, w, h)
  const dusk = g.createRadialGradient(w * 0.38, h * 0.3, Math.min(w, h) * 0.3, w * 0.42, h * 0.4, Math.hypot(w, h) * 0.72)
  dusk.addColorStop(0, 'rgba(6,3,4,0)')
  dusk.addColorStop(1, 'rgba(6,3,4,0.78)')
  g.fillStyle = dusk
  g.fillRect(0, 0, w, h)
}
