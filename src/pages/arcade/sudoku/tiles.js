// The tiles of the wall, painted once per size and then copied.
//
//   const tiles = makeTiles()
//   tiles.clay(ctx, x, y, C, turn)                  an empty bed of mortar
//   tiles.tile(ctx, x, y, C, digit, kind)           kind: given, own, wrong
//   tiles.notes(ctx, x, y, C, mask)                 chalk on the mortar, tiles.chalk(…, n) one large digit
//   tiles.flower(ctx, x, y, C)                      where four tiles of a finished box meet
import { seeded, stamps } from '../../../components/arcade/canvasArt'
import { chalkDigit, paintDigit } from './strokes.js'

const COBALT = '#1b3c92', LEAF = '#0d6243', RUST = '#a3271a'

const round = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) }

// White glaze: a little uneven, light from the upper left, worn at the edges.
export function glaze(g, C, seed, warm) {
  const any = seeded(seed + 3), m = C * 0.022, s = C - m * 2, r = C * 0.05
  g.fillStyle = 'rgba(24, 14, 10, 0.55)'; round(g, m + C * 0.012, m + C * 0.03, s, s, r); g.fill()
  const base = g.createLinearGradient(0, 0, C, C)
  base.addColorStop(0, warm ? '#fffdf4' : '#fdfdf9'); base.addColorStop(0.55, warm ? '#f6f1e2' : '#eff1ee'); base.addColorStop(1, warm ? '#e9e0ca' : '#dde2e4')
  g.fillStyle = base; round(g, m, m, s, s, r); g.fill()
  g.save(); g.clip()
  for (let i = 0; i < 6; i++) {
    const x = any() * C, y = any() * C, far = C * (0.18 + any() * 0.3), spot = g.createRadialGradient(x, y, 0, x, y, far)
    spot.addColorStop(0, any() < 0.5 ? 'rgba(120, 146, 190, 0.1)' : 'rgba(255, 255, 255, 0.5)'); spot.addColorStop(1, 'rgba(255, 255, 255, 0)')
    g.fillStyle = spot; g.fillRect(0, 0, C, C)
  }
  g.strokeStyle = 'rgba(70, 60, 50, 0.1)'; g.lineWidth = Math.max(0.5, C * 0.006)
  for (let i = 0; i < 4; i++) { let x = any() * C, y = any() * C, a = any() * 7; g.beginPath(); g.moveTo(x, y); for (let n = 0; n < 5; n++) { a += (any() - 0.5) * 1.3; x += Math.cos(a) * C * 0.11; y += Math.sin(a) * C * 0.11; g.lineTo(x, y) } g.stroke() }
  g.restore()
}
function shine(g, C) {
  const m = C * 0.022, s = C - m * 2, r = C * 0.05
  g.lineWidth = C * 0.028
  g.strokeStyle = 'rgba(255, 255, 255, 0.95)'; g.beginPath(); g.moveTo(m + C * 0.02, m + s - r); g.lineTo(m + C * 0.02, m + C * 0.02 + r * 0.4); g.lineTo(m + s - r, m + C * 0.02); g.stroke()
  g.strokeStyle = 'rgba(60, 66, 92, 0.24)'; g.beginPath(); g.moveTo(m + s - C * 0.014, m + r); g.lineTo(m + s - C * 0.014, m + s - C * 0.014); g.lineTo(m + r, m + s - C * 0.014); g.stroke()
  const gloss = g.createLinearGradient(0, 0, C * 0.7, C * 0.8)
  gloss.addColorStop(0, 'rgba(255, 255, 255, 0.5)'); gloss.addColorStop(0.3, 'rgba(255, 255, 255, 0.12)'); gloss.addColorStop(0.34, 'rgba(255, 255, 255, 0)')
  g.fillStyle = gloss; round(g, m, m, s, s, r); g.fill()
}
// A quarter of a flower in every corner: four tiles make a whole one.
function corners(g, C) {
  const m = C * 0.022
  for (let q = 0; q < 4; q++) {
    g.save(); g.translate(C / 2, C / 2); g.rotate((q * Math.PI) / 2); g.translate(-C / 2 + m, -C / 2 + m)
    g.strokeStyle = COBALT; g.lineWidth = C * 0.022; g.globalAlpha = 0.85
    g.beginPath(); g.arc(0, 0, C * 0.215, 0.12, Math.PI / 2 - 0.12); g.stroke()
    g.fillStyle = COBALT
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(C * 0.13, C * 0.02, C * 0.155, C * 0.155); g.quadraticCurveTo(C * 0.02, C * 0.13, 0, 0); g.fill()
    g.beginPath(); g.arc(C * 0.215, C * 0.215, C * 0.02, 0, 7); g.fill()
    g.restore()
  }
}
function crack(g, C, seed) {
  const any = seeded(seed + 40), way = (x, y, a, n) => { g.moveTo(x, y); for (let i = 0; i < n; i++) { a += (any() - 0.5) * 1.1; x += Math.cos(a) * C * 0.13; y += Math.sin(a) * C * 0.13; g.lineTo(x, y); if (i === 2 && n > 5) { way(x, y, a + 0.9, 3); g.moveTo(x, y) } } }
  g.save(); round(g, C * 0.022, C * 0.022, C * 0.956, C * 0.956, C * 0.05); g.clip()
  g.lineJoin = 'bevel'
  for (const [colour, wide, off] of [['rgba(255, 255, 255, 0.9)', 0.05, 0.014], ['#5b2a1c', 0.026, 0]]) {
    const again = seeded(seed + 40); let x = C * (0.02 + off), y = C * (0.78 + off), a = -0.7
    g.strokeStyle = colour; g.lineWidth = C * wide; g.beginPath(); g.moveTo(x, y)
    for (let i = 0; i < 11; i++) { a = -0.72 + (again() - 0.5) * 1.5; x += Math.cos(a) * C * 0.14; y += Math.sin(a) * C * 0.14; g.lineTo(x, y); if (i === 2 || i === 4) { const b = a + (i === 2 ? 1.5 : -1.4); g.lineTo(x + Math.cos(b) * C * 0.13, y + Math.sin(b) * C * 0.13); g.lineTo(x + Math.cos(b + 0.5) * C * 0.22, y + Math.sin(b + 0.5) * C * 0.22); g.moveTo(x, y) } }
    g.stroke()
  }
  g.restore()
}

function clay(g, C, turn) {
  const any = seeded(turn * 17 + 5), m = C * 0.022, s = C - m * 2
  const base = g.createLinearGradient(0, 0, 0, C)
  base.addColorStop(0, '#6a3524'); base.addColorStop(0.2, '#85462f'); base.addColorStop(1, '#8f4d34')
  g.fillStyle = base; round(g, m, m, s, s, C * 0.05); g.fill()
  g.save(); g.clip()
  // Combed mortar.
  g.translate(C / 2, C / 2); g.rotate(turn % 2 ? 0.16 : -0.12)
  for (let i = -6; i <= 6; i++) {
    const y = i * C * 0.105, wave = (any() - 0.5) * C * 0.05
    for (const [colour, off, wide] of [['rgba(40, 14, 8, 0.34)', 0, 0.04], ['rgba(232, 150, 108, 0.2)', 0.036, 0.022]]) {
      g.strokeStyle = colour; g.lineWidth = C * wide
      g.beginPath(); g.moveTo(-C, y + off * C); g.bezierCurveTo(-C * 0.3, y + off * C + wave, C * 0.3, y + off * C - wave, C, y + off * C); g.stroke()
    }
  }
  for (let i = 0; i < 26; i++) { g.fillStyle = any() < 0.5 ? 'rgba(255, 210, 180, 0.13)' : 'rgba(30, 10, 5, 0.2)'; g.fillRect((any() - 0.5) * C * 1.2, (any() - 0.5) * C * 1.2, C * 0.02, C * 0.02) }
  g.restore()
  // It lies deeper than the tiles.
  g.save(); round(g, m, m, s, s, C * 0.05); g.clip()
  const deep = g.createLinearGradient(0, 0, 0, C * 0.2); deep.addColorStop(0, 'rgba(20, 6, 4, 0.65)'); deep.addColorStop(1, 'rgba(20, 6, 4, 0)'); g.fillStyle = deep; g.fillRect(0, 0, C, C * 0.2)
  const side = g.createLinearGradient(0, 0, C * 0.14, 0); side.addColorStop(0, 'rgba(20, 6, 4, 0.5)'); side.addColorStop(1, 'rgba(20, 6, 4, 0)'); g.fillStyle = side; g.fillRect(0, 0, C * 0.14, C)
  g.restore()
}

function flower(g, C) {
  // In the middle of a square of C x C, over the corners of four tiles.
  const r = C * 0.27
  g.translate(C / 2, C / 2)
  for (let i = 0; i < 8; i++) {
    g.save(); g.rotate((i * Math.PI) / 4)
    g.fillStyle = i % 2 ? '#e9a21b' : COBALT
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * 0.36, -r * 0.5, 0, i % 2 ? -r * 0.8 : -r); g.quadraticCurveTo(-r * 0.36, -r * 0.5, 0, 0); g.fill()
    g.strokeStyle = 'rgba(255, 255, 255, 0.75)'; g.lineWidth = C * 0.012; g.stroke()
    g.restore()
  }
  g.fillStyle = '#ffd766'; g.beginPath(); g.arc(0, 0, r * 0.2, 0, 7); g.fill()
  g.strokeStyle = COBALT; g.lineWidth = C * 0.016; g.stroke()
}

export default function makeTiles() {
  const stamp = stamps()
  return {
    clay: (ctx, x, y, C, turn) => stamp(ctx, `clay-${C}-${turn % 6}`, x, y, C, C, (g) => clay(g, C, turn % 6)),
    tile: (ctx, x, y, C, n, kind) => stamp(ctx, `${kind}-${C}-${n}`, x, y, C, C, (g) => {
      glaze(g, C, n * 7 + (kind === 'given' ? 0 : 60), kind !== 'given')
      if (kind === 'given') corners(g, C)
      if (n) paintDigit(g, n, C * 0.5, C * 0.505, C * 0.6, kind === 'given' ? COBALT : kind === 'own' ? LEAF : RUST, kind === 'given' ? '#7f9fe8' : kind === 'own' ? '#7fc9a4' : '#f0a08e')
      if (kind === 'wrong') crack(g, C, n)
      shine(g, C)
    }),
    notes: (ctx, x, y, C, mask) => {
      const s = C * 0.3
      for (let n = 1; n <= 9; n++) if (mask & (1 << (n - 1))) stamp(ctx, `note-${C}-${n}`, x + C * 0.05 + ((n - 1) % 3) * s, y + C * 0.05 + Math.floor((n - 1) / 3) * s, s, s, (g) => chalkDigit(g, n, s / 2, s / 2, s * 0.72, '#fff6ea'))
    },
    chalk: (ctx, x, y, C, n) => stamp(ctx, `chalk-${C}-${n}`, x, y, C, C, (g) => chalkDigit(g, n, C / 2, C / 2, C * 0.46, '#fff6ea')),
    flower: (ctx, x, y, C) => stamp(ctx, `flower-${C}`, x - C / 2, y - C / 2, C, C, (g) => flower(g, C)),
  }
}
