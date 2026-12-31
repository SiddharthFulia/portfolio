// The floor of the arena, for the game and for the small model of it in the lobby.
import { CanvasTexture, SRGBColorSpace } from 'three'

const TAU = Math.PI * 2
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

// Rings of planks, each a little different, with a star of lighter wood in the middle.
export default function floorPicture(size, how) {
  const c = document.createElement('canvas'), g = c.getContext('2d', how), r = dice(41), R = size / 2
  c.width = c.height = size
  g.translate(R, R)
  g.fillStyle = '#2a1a1e'
  g.fillRect(-R, -R, size, size)
  const rings = 9
  for (let i = 0; i < rings; i++) {
    const inner = (R * i) / rings, outer = (R * (i + 1)) / rings, many = 10 + i * 8, turn = r() * TAU
    for (let k = 0; k < many; k++) {
      const a = turn + (k / many) * TAU, b = turn + ((k + 1) / many) * TAU, light = 15 + r() * 7 + (i % 3 === 2 ? 3 : 0)
      g.beginPath(); g.arc(0, 0, outer, a, b); g.arc(0, 0, inner, b, a, true); g.closePath()
      g.fillStyle = `hsl(${344 + r() * 16} ${26 + r() * 10}% ${light}%)`
      g.fill()
      g.save(); g.clip()
      g.lineWidth = size / 1400
      for (let n = 0; n < 7; n++) { // the grain runs along the ring
        g.strokeStyle = `rgba(${r() < 0.5 ? '10,4,8' : '255,190,160'},${0.03 + r() * 0.05})`
        g.beginPath(); g.arc(r() * 6 - 3, r() * 6 - 3, inner + (outer - inner) * r(), a, b); g.stroke()
      }
      g.restore()
      g.strokeStyle = 'rgba(8,3,6,0.5)'; g.lineWidth = size / 900; g.stroke()
    }
  }
  for (const [at, wide, color] of [[0.985, 0.008, '#c99a4a'], [0.665, 0.004, '#a97e3e'], [0.335, 0.004, '#a97e3e']]) {
    g.beginPath(); g.arc(0, 0, R * at, 0, TAU); g.lineWidth = size * wide; g.strokeStyle = color; g.stroke()
  }
  for (let layer = 0; layer < 2; layer++) for (let k = 0; k < 16; k++) {
    const a = (k / 16) * TAU + (layer ? 0 : TAU / 32), long = R * (layer ? (k % 2 ? 0.17 : 0.27) : 0.2), side = TAU / 32
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * long, Math.sin(a) * long); g.lineTo(Math.cos(a + s * side) * long * 0.42, Math.sin(a + s * side) * long * 0.42); g.closePath()
      g.fillStyle = s > 0 ? (layer ? '#8f6538' : '#513230') : (layer ? '#64422a' : '#40272a'); g.fill()
    }
  }
  const shade = g.createRadialGradient(0, 0, R * 0.2, 0, 0, R)
  shade.addColorStop(0, 'rgba(255,196,150,0.10)'); shade.addColorStop(0.75, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(6,2,10,0.45)')
  g.fillStyle = shade; g.fillRect(-R, -R, size, size)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  return t
}
