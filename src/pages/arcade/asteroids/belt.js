// Where it takes place: in the hard light of a near sun, among what is left of
// a moon. Still, and painted once; the small stones far away drift in board.js.
import { glow, seeded } from '../../../components/arcade/canvasArt'
import { makeNoise, painted, smooth } from '../../../components/arcade/noise'
import { relief, shine } from './stone.js'

let moon = null

export function paintBelt(g, view) {
  const { left, top, right, bottom, w, h } = view, any = seeded(77), far = Math.hypot(w, h), sx = Math.max(left, 0) + 44, sy = Math.max(top, 0) + 42
  g.fillStyle = '#050506'; g.fillRect(left, top, w, h)
  for (let i = 0; i < 260; i++) {
    g.globalAlpha = 0.12 + any() ** 3 * 0.7; g.fillStyle = i % 5 ? '#fff6e6' : '#c8d4ff'
    g.beginPath(); g.arc(left + any() * w, top + any() * h, 0.4 + any() ** 4 * 1.1, 0, 7); g.fill()
  }
  g.globalAlpha = 1
  // Dust in the light: rays that fan out from the sun, and a belt across them.
  const n = makeNoise(31), pw = 260, ph = Math.round((pw * h) / w)
  g.drawImage(painted(pw, ph, (px, py) => {
    const x = left + (px / pw) * w - sx, y = top + (py / ph) * h - sy, d = Math.hypot(x, y) / far, a = Math.atan2(y, x)
    const rays = 0.45 + 0.55 * smooth(0.3, 0.75, n.fine(a * 7, d * 1.6, 4)), off = (y / h - 0.86 + (x / w) * 0.62) * 3.4, belt = Math.exp(-off * off) * smooth(0.28, 0.78, n.fine(x / 130, y / 90, 5))
    const v = rays * Math.exp(-d * 3.6) * 0.62 + belt * (0.62 - d * 0.35)
    return [255, 214 - d * 40, 158 - d * 50, Math.max(0, v) * 128]
  }), left, top, w, h)

  // The moon that broke: a piece is missing, and this belt is that piece.
  const r = Math.min(w, h) * 0.36, mx = right - r * 0.62, my = bottom - r * 0.42
  moon ??= shine(relief(210, 8, { planes: 0, craters: 30, rough: 0.16, bite: true }), 0, { sun: [-0.86, -0.5, -0.04], bright: 0.29 })
  const size = (moon.width / 210) * r
  g.drawImage(moon, mx - size / 2, my - size / 2, size, size)

  // The sun itself: small, close and too bright to look at.
  glow(g, sx, sy, far * 0.5, '#ffb45e', 0.3); glow(g, sx, sy, 190, '#ffd99a', 0.75); glow(g, sx, sy, 80, '#fffdf4', 1)
  g.save(); g.translate(sx, sy); g.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 6; i++) {
    const long = i % 3 ? 150 : 330, l = g.createLinearGradient(0, 0, long, 0)
    l.addColorStop(0, 'rgba(255,240,210,0.7)'); l.addColorStop(1, 'rgba(255,190,110,0)')
    g.save(); g.rotate((i * Math.PI) / 3 + 0.26); g.fillStyle = l; g.beginPath(); g.moveTo(0, -3.4); g.lineTo(long, 0); g.lineTo(0, 3.4); g.fill(); g.restore()
  }
  g.restore()
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(sx, sy, 17, 0, 7); g.fill()
}
