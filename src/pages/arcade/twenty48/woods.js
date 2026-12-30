// The tiles of 2048: every number is a wood of its own, pale ones first, then
// the coloured ones, at the end ebony with brass and mother-of-pearl let in.
//
//   grain(g, w, h, wood, seed)                       a board of that wood, lying from left to right
//   drawTile(ctx, stamp, value, x, y, size, kind)    a tile with its number
//   woodOf(value)                                    { name, ink, … }
import { seeded } from '../../../components/arcade/canvasArt'

// tone: light, middle, dark. `lines` how many years, `sway` how far they wander,
// `arch` cut through the middle of the trunk, `pores` short dark strokes,
// `rays` short light ones, `streak` wide bands of another colour, `knots`.
export const WOODS = {
  2:    { name: 'Birch',         tone: ['#f7eacd', '#ecd9b0', '#c9ab74'], ink: '#4b2f16', lines: 15, sway: 2.2, pores: 10 },
  4:    { name: 'Beech',         tone: ['#e6b98f', '#d79f72', '#a86f45'], ink: '#3a1c0c', lines: 10, sway: 1, pores: 90 },
  8:    { name: 'Oak',           tone: ['#dba648', '#c48a2e', '#84560f'], ink: '#2c1703', lines: 20, sway: 2, arch: true, rays: 26 },
  16:   { name: 'Cherry',        tone: ['#c8693c', '#ad4f27', '#742c10'], ink: '#fff3dc', lines: 13, sway: 4, arch: true },
  32:   { name: 'Padauk',        tone: ['#b8321f', '#981f12', '#590c08'], ink: '#fff0dc', lines: 24, sway: 1.4, pores: 60, streak: '#d8512c' },
  64:   { name: 'Rosewood',      tone: ['#7e2742', '#5f152e', '#2f0817'], ink: '#ffeadf', lines: 18, sway: 5, arch: true, streak: '#2b0713' },
  128:  { name: 'Purpleheart',   tone: ['#7f43a4', '#632b87', '#361050'], ink: '#fbefff', lines: 26, sway: 0.9, pores: 34 },
  256:  { name: 'Blue pine',     tone: ['#4b82ad', '#2f618b', '#143653'], ink: '#f2f9ff', lines: 12, sway: 3, knots: 1, streak: '#8fb3c4' },
  512:  { name: 'Lignum vitae',  tone: ['#7c8f34', '#5d7022', '#313f0c'], ink: '#fbffe2', lines: 22, sway: 7, streak: '#a4a94a' },
  1024: { name: 'Walnut',        tone: ['#6a4730', '#4b2f1e', '#26150b'], ink: 'brass', lines: 17, sway: 5, arch: true, inlay: 1 },
  2048: { name: 'Ebony',         tone: ['#322a27', '#1d1816', '#0a0807'], ink: 'brass', lines: 14, sway: 1.4, inlay: 2 },
  4096: { name: 'Ebony and pearl', tone: ['#2b3034', '#181c20', '#080a0c'], ink: 'pearl', lines: 14, sway: 1.4, inlay: 2 },
  8192: { name: 'Snakewood',     tone: ['#a4431d', '#72260f', '#250a04'], ink: 'pearl', lines: 8, sway: 2, inlay: 2, snake: true },
}
export const woodOf = (value) => WOODS[value] ?? WOODS[8192]
const METAL = { brass: ['#fff0b8', '#efc05c', '#b37a22'], pearl: ['#ffffff', '#cfe9ea', '#e9c9e2'] }

export function grain(g, w, h, wood, seed) {
  const any = seeded(seed), [light, mid, dark] = wood.tone, u = Math.min(w, h) / 90
  const base = g.createLinearGradient(0, 0, w * 0.3, h)
  base.addColorStop(0, light); base.addColorStop(0.55, mid); base.addColorStop(1, mid)
  g.fillStyle = base; g.fillRect(0, 0, w, h)
  const far = [any() * 9, any() * 9], middle = h * (0.3 + any() * 0.4), knots = Array.from({ length: wood.knots ?? 0 }, () => [w * (0.15 + any() * 0.7), h * (0.14 + any() * 0.2), (4 + any() * 3) * u])
  const wander = (x, y) => {
    let v = y + (Math.sin(x / (46 * u) + far[0] + y * 0.02) + Math.sin(x / (19 * u) + far[1]) * 0.35) * (wood.sway ?? 1) * u
    for (const [kx, ky, r] of knots) v += Math.exp(-(((x - kx) / (r * 2.6)) ** 2)) * (v < ky ? -1 : 1) * r * 1.5 * Math.exp(-Math.abs(v - ky) / (r * 2.4))
    return v
  }
  const line = (y) => { g.beginPath(); for (let x = -4; x <= w + 6 * u; x += 5 * u) { const v = wander(x, y); if (x <= -4) g.moveTo(x, v); else g.lineTo(x, v) } g.stroke() }
  if (wood.streak) for (let i = 0; i < 5; i++) { g.strokeStyle = wood.streak; g.globalAlpha = 0.12 + any() * 0.2; g.lineWidth = (3 + any() * 9) * u; line(any() * h) }
  const many = Math.round((wood.lines * h) / (90 * u))
  for (let i = 0; i < many; i++) {
    g.strokeStyle = any() < 0.72 ? dark : light; g.globalAlpha = 0.12 + any() * 0.34; g.lineWidth = (0.5 + any() * 1.5) * u
    line(((i + any()) / many) * h)
  }
  // Cut through the middle of the trunk the years close to long tongues.
  if (wood.arch) { const tip = w * (0.55 + any() * 0.35); g.strokeStyle = dark; for (let i = 1; i < 7; i++) { g.globalAlpha = 0.34 - i * 0.03; g.lineWidth = (0.8 + any()) * u; g.beginPath(); g.moveTo(-4, middle - i * 5.4 * u); g.quadraticCurveTo(tip + i * 9 * u, middle - i * 2.2 * u, tip + i * 9 * u, middle); g.quadraticCurveTo(tip + i * 9 * u, middle + i * 2.2 * u, -4, middle + i * 5.4 * u); g.stroke() } }
  if (wood.snake) { g.fillStyle = dark; for (let i = 0; i < (w * h) / (46 * u * u); i++) { const x = any() * w, y = any() * h; g.globalAlpha = 0.34 + any() * 0.4; g.beginPath(); g.ellipse(x, y, (2 + any() * 3) * u, (0.9 + any()) * u, any() * 0.5, 0, 7); g.fill() } }
  for (const [count, color, long, wide, a] of [[wood.pores, dark, 5, 0.7, 0.42], [wood.rays, light, 9, 1.1, 0.55]]) if (count) {
    g.fillStyle = color
    for (let i = 0; i < (count * w * h) / (8100 * u * u); i++) { g.globalAlpha = a * (0.4 + any() * 0.6); g.fillRect(any() * w, any() * h, (0.5 + any()) * long * u, wide * u) }
  }
  for (const [x, y, r] of knots) for (let k = 1; k > 0.15; k -= 0.28) { g.globalAlpha = 0.75; g.strokeStyle = dark; g.fillStyle = dark; g.lineWidth = u; g.beginPath(); g.ellipse(x, y, r * 1.3 * k, r * 0.8 * k, 0, 0, 7); if (k < 0.5) g.fill(); else g.stroke() }
  g.globalAlpha = 1
}

// A number is burnt into pale wood, let into dark wood, and cast in brass at the end.
function figure(g, text, x, y, size, ink) {
  g.font = `800 ${size}px Poppins, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'
  const m = g.measureText(text), at = y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, e = Math.max(0.5, size * 0.028), metal = METAL[ink], pale = metal || ink > '#c'
  g.fillStyle = pale ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.42)'; g.fillText(text, x + e * 0.4, at + e)
  g.fillStyle = pale ? 'rgba(0,0,0,0.38)' : 'rgba(0,0,0,0.3)'; g.fillText(text, x - e * 0.4, at - e * 0.8)
  if (metal) { const l = g.createLinearGradient(x - size, at - size, x + size * 0.7, at + size * 0.2); metal.forEach((c, i) => l.addColorStop([0.12, 0.5, 0.94][i], c)); g.fillStyle = l } else g.fillStyle = ink
  g.fillText(text, x, at)
}

// How much of a tile the number may take.
const share = (value) => (value < 100 ? 0.48 : value < 1000 ? 0.4 : value < 10000 ? 0.31 : value < 100000 ? 0.26 : 0.215)
export const ROOM = 0.14 // around a tile, for its shadow

const paintTile = (value, size, kind, number) => (g) => {
  const wood = woodOf(value), r = size * 0.11, side = size * 0.05, m = size * ROOM, face = size - side
  g.translate(m, m)
  for (const [d, a] of [[0.1, 0.1], [0.065, 0.14], [0.03, 0.2]]) { g.fillStyle = `rgba(6,14,10,${a})`; g.beginPath(); g.roundRect(size * d * 0.45 - size * 0.01, size * d, size * 1.01, size, r); g.fill() }
  // The edge towards us, then the face.
  g.fillStyle = wood.tone[2]; g.beginPath(); g.roundRect(0, side, size, face, r); g.fill()
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.roundRect(0, side, size, face, r); g.fill()
  g.save()
  g.beginPath(); g.roundRect(0, 0, size, face, r); g.clip()
  grain(g, size, face, wood, value * 7 + kind * 131 + 5)
  const lamp = g.createLinearGradient(0, 0, size * 0.8, face); lamp.addColorStop(0, 'rgba(255,246,222,0.26)'); lamp.addColorStop(0.5, 'rgba(255,246,222,0)'); lamp.addColorStop(1, 'rgba(0,0,0,0.16)')
  g.fillStyle = lamp; g.fillRect(0, 0, size, face)
  g.lineWidth = size * 0.028
  g.strokeStyle = 'rgba(255,250,232,0.5)'; g.beginPath(); g.moveTo(0, face); g.lineTo(0, r); g.arcTo(0, 0, r, 0, r); g.lineTo(size, 0); g.stroke()
  g.strokeStyle = 'rgba(0,0,0,0.26)'; g.beginPath(); g.moveTo(size, 0); g.lineTo(size, face - r); g.arcTo(size, face, size - r, face, r); g.lineTo(0, face); g.stroke()
  if (wood.inlay) {
    const [a, b, c] = METAL[wood.ink], l = g.createLinearGradient(0, 0, size, face), e = size * 0.085
    l.addColorStop(0, a); l.addColorStop(0.5, b); l.addColorStop(1, c)
    g.strokeStyle = l; g.lineWidth = Math.max(0.8, size * 0.014); g.beginPath(); g.roundRect(e, e, size - e * 2, face - e * 2, r * 0.45); g.stroke()
    if (wood.inlay > 1) for (const [x, y] of [[e, e], [size - e, e], [e, face - e], [size - e, face - e]]) { const d = size * 0.052; g.fillStyle = l; g.beginPath(); g.moveTo(x, y - d); g.lineTo(x + d, y); g.lineTo(x, y + d); g.lineTo(x - d, y); g.fill() }
  }
  g.restore()
  if (number) figure(g, String(value), size / 2, face / 2, size * share(value), wood.ink)
}

export const drawTile = (ctx, stamp, value, x, y, size, kind = 0, number = true) => {
  const m = size * ROOM
  stamp(ctx, `${value}-${kind}-${size.toFixed(1)}${number ? '' : '-'}`, x - m, y - m, size + m * 2, size + m * 2, paintTile(value, size, kind, number))
}
