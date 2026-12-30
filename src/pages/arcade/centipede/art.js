// Everything alive on the floor of the wood, seen from above. A sprite of
// something that crawls looks to the right, the beetle looks up. What turns
// has no light or shadow of its own: the board adds both (art.shine).
import { glow } from '../../../components/arcade/canvasArt'
import { sprite } from '../../../components/arcade/sprite'

const INK = '#1a1008', GAITS = 6
const dot = (g, x, y, rx, ry = rx, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill() }
const line = (g, w, color, ...p) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke() }
const inked = (g, w, color, ...p) => { line(g, w + 2, INK, ...p); line(g, w, color, ...p) }

/* ── The centipede ───────────────────────────────── */
export const COATS = [
  { light: '#fff0a0', body: '#ffc02e', dark: '#c76a10', leg: '#ff6a2c', face: '#ff8b2a', juice: '#d9e64a' },
  { light: '#ffd9c0', body: '#ff8a5a', dark: '#b5381f', leg: '#ffd95a', face: '#ffb03a', juice: '#ffb45a' },
  { light: '#ffffff', body: '#f3e6c4', dark: '#9c8450', leg: '#ff7f7f', face: '#ffd98a', juice: '#e8f09a' },
  { light: '#ffe0f2', body: '#ff86c0', dark: '#a82a74', leg: '#ffe07a', face: '#ffb0d6', juice: '#ff9ad0' },
]
const legs = (g, phase, color, at) => { g.lineCap = 'round'; for (const s of [-1, 1]) at.forEach((x, j) => { const go = Math.sin((phase / GAITS) * Math.PI * 2 + j * 2.4 + (s > 0 ? Math.PI : 0)) * 3.4; inked(g, 1.9, color, x, s * 5, x + go * 0.5, s * 10, x + go - 2, s * 13.4) }) }
const shell = (g, c, rx, ry) => {
  g.fillStyle = INK; dot(g, 0, 0, rx + 1.3, ry + 1.3)
  const l = g.createRadialGradient(0, 0, 1, 0, 0, rx); l.addColorStop(0, c.light); l.addColorStop(0.45, c.body); l.addColorStop(1, c.dark); g.fillStyle = l; dot(g, 0, 0, rx, ry)
}
const part = (c, phase, tail) => (g) => {
  legs(g, phase, c.leg, tail ? [0] : [-3.4, 3.4])
  if (tail) { g.lineCap = 'round'; inked(g, 1.6, c.leg, -5, -2.6, -14, -5); inked(g, 1.6, c.leg, -5, 2.6, -14, 5) }
  shell(g, c, tail ? 8 : 9.6, tail ? 6.4 : 7.8)
  g.strokeStyle = c.dark; g.lineWidth = 1.5; g.beginPath(); g.ellipse(-2.4, 0, 5, 6.2, 0, 1.9, 4.4); g.stroke()
}
const head = (c, phase) => (g) => {
  legs(g, phase, c.leg, [-4]); g.lineCap = 'round'
  const sway = Math.sin((phase / GAITS) * Math.PI * 2) * 1.6
  for (const s of [-1, 1]) { g.strokeStyle = INK; g.lineWidth = 3.2; const feel = () => { g.beginPath(); g.moveTo(6, s * 4); g.quadraticCurveTo(15, s * 5, 19, s * 10 + sway); g.stroke() }; feel(); g.strokeStyle = c.leg; g.lineWidth = 1.5; feel(); inked(g, 2.6, '#7a1f16', 8, s * 5, 13.4, s * 4.4, 14, s * 1.4) }
  shell(g, { ...c, body: c.face }, 11, 9.4)
  for (const s of [-1, 1]) { g.fillStyle = INK; dot(g, 5, s * 4.6, 3.9); g.fillStyle = '#ffffff'; dot(g, 5, s * 4.6, 3); g.fillStyle = INK; dot(g, 6.2, s * 4.3, 1.6) }
}

/* ── Mushrooms: how much is left, 4 to 1 ─────────── */
const BITES = [[], [[8, -6, 5.6]], [[8, -6, 5.6], [-9, -3, 5.4]], [[8, -6, 6.6], [-9, -3, 6], [1, -10, 6.4]]]
const mushroom = (left, poison, kind) => (g) => {
  if (poison) glow(g, 0, -1, 14, '#c05aff', 0.75)
  g.fillStyle = 'rgba(8,12,2,0.42)'; dot(g, 3.4, 5.6, 9, 5.4)
  g.fillStyle = INK; g.beginPath(); g.roundRect(-4, 0, 8, 10.4, 3); g.fill(); g.fillStyle = poison ? '#e8d8ff' : '#fbeccb'; g.beginPath(); g.roundRect(-2.8, 0, 5.6, 9.2, 2.4); g.fill(); g.fillStyle = 'rgba(90,60,20,0.35)'; g.fillRect(-2.8, 3.4, 5.6, 2)
  if (kind) g.scale(-1, 1)
  const cap = (grow) => dot(g, 0, -1.6, 9.2 + grow, 7.4 + grow)
  g.save(); for (const [x, y, r] of BITES[4 - left]) { g.beginPath(); g.rect(-20, -20, 40, 40); g.arc(x, y, r - 1.4, 0, 7); g.clip('evenodd') } g.fillStyle = INK; cap(1.4); g.fillStyle = poison ? '#d8c4ee' : '#ffe3b4'; cap(0); g.restore()
  g.save(); for (const [x, y, r] of BITES[4 - left]) { g.beginPath(); g.rect(-20, -20, 40, 40); g.arc(x, y, r, 0, 7); g.clip('evenodd') }
  const l = g.createRadialGradient(-3, -5, 0.5, 0, -1, 10.5); (poison ? ['#efc4ff', '#a03cf0', '#43108a'] : ['#ff9a78', '#e0302c', '#8c1220']).forEach((c, i) => l.addColorStop(i / 2, c)); g.fillStyle = l; cap(0)
  g.fillStyle = poison ? '#d8ff62' : '#fff6e2'
  for (const [x, y, r] of [[[-4, -3.4, 1.9], [2.6, -5, 1.6], [3.4, 0.8, 1.9], [-1.4, 1.8, 1.4], [-6.6, 0.8, 1.1], [6.8, -2.4, 1.1]], [[-1, -4, 2], [4.4, -2.8, 1.5], [-5.4, -1, 1.7], [1.2, 1.6, 1.7], [6, 1.2, 1], [-3, 3, 1]]][kind]) dot(g, x, y, r, r * 0.82)
  g.restore()
}

/* ── The beetle that is you ──────────────────────── */
const beetle = (phase) => (g) => {
  g.lineCap = 'round'
  for (const s of [-1, 1]) [[-4, -8], [2, 0], [8, 9]].forEach(([y, to], j) => { const go = Math.sin(phase * Math.PI + j * 2 + (s > 0 ? 1.6 : 0)) * 1.6; inked(g, 2, '#7fc4ff', s * 6, y, s * 12, y + (to - y) * 0.4 + go, s * 14.4, to + go) })
  // The horn it shoots with.
  g.fillStyle = INK; g.beginPath(); g.moveTo(-4.6, -11); g.lineTo(-2.8, -23.4); g.lineTo(2.8, -23.4); g.lineTo(4.6, -11); g.fill()
  const horn = g.createLinearGradient(-3, 0, 3, 0); horn.addColorStop(0, '#fff6d0'); horn.addColorStop(0.5, '#ffd45a'); horn.addColorStop(1, '#a8641a'); g.fillStyle = horn; g.beginPath(); g.moveTo(-3.2, -11); g.lineTo(-1.7, -22); g.lineTo(1.7, -22); g.lineTo(3.2, -11); g.fill()
  g.fillStyle = INK; dot(g, 0, -9, 8.4, 6.4); dot(g, 0, 3, 10.6, 12)
  const l = g.createRadialGradient(-3, -3, 1, 0, 3, 13); l.addColorStop(0, '#d2f4ff'); l.addColorStop(0.3, '#46a8ff'); l.addColorStop(0.75, '#1656cc'); l.addColorStop(1, '#0a2a78'); g.fillStyle = l; dot(g, 0, 3, 9.4, 10.8)
  const c = g.createLinearGradient(0, -15, 0, -3); c.addColorStop(0, '#5fb4ff'); c.addColorStop(1, '#123f9c'); g.fillStyle = c; dot(g, 0, -9, 7.2, 5.2)
  g.strokeStyle = '#07205c'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -4); g.lineTo(0, 13.4); g.stroke()
  g.fillStyle = 'rgba(255,255,255,0.8)'; dot(g, -4.4, -1.6, 1.7, 3.6, 0.35); g.fillStyle = 'rgba(255,255,255,0.45)'; dot(g, 4.6, 0.4, 1, 2.4, -0.3)
  for (const s of [-1, 1]) { g.fillStyle = '#ffffff'; dot(g, s * 4.6, -11.6, 2); g.fillStyle = INK; dot(g, s * 4.6, -12.2, 1) }
}

/* ── Visitors ────────────────────────────────────── */
const flea = (phase) => (g) => {
  g.lineCap = 'round'; for (const s of [-1, 1]) { inked(g, 2, '#c9a4ff', s * 5, -2, s * 11, -8 - phase * 3, s * 9, -14 - phase * 2); inked(g, 1.5, '#c9a4ff', s * 4, 4, s * 9, 5 + phase * 2) }
  g.fillStyle = INK; dot(g, 0, 0, 7.6, 10); const l = g.createRadialGradient(-2, -3, 1, 0, 0, 10); l.addColorStop(0, '#ffffff'); l.addColorStop(0.5, '#dcc4ff'); l.addColorStop(1, '#8a5cd6'); g.fillStyle = l; dot(g, 0, 0, 6.4, 8.8)
  g.strokeStyle = '#8a5cd6'; g.lineWidth = 1.1; for (const y of [-4, 0]) { g.beginPath(); g.moveTo(-5.4, y); g.quadraticCurveTo(0, y + 2.6, 5.4, y); g.stroke() } for (const s of [-1, 1]) { g.fillStyle = '#ffffff'; dot(g, s * 2.8, 5, 2.1); g.fillStyle = INK; dot(g, s * 2.8, 5.8, 1.1) }
}
const scorpion = (phase) => (g) => {
  g.lineCap = 'round'; g.lineJoin = 'round'
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = -4 + i * 4.4, go = Math.sin((phase / 4) * Math.PI * 2 + i * 1.7 + (s > 0 ? 3 : 0)) * 2.4; inked(g, 1.8, '#8a5ad0', x, s * 4, x + go * 0.5 - 1, s * 9, x + go - 3, s * 12.6) }
  for (const s of [-1, 1]) { inked(g, 3, '#6a3ab4', 12, s * 4, 18, s * 9, 24, s * 7.4); g.fillStyle = INK; dot(g, 27, s * 6.6, 5.6, 4.4); g.fillStyle = '#a46af0'; dot(g, 27, s * 6.6, 4.4, 3.2); g.fillStyle = INK; g.beginPath(); g.moveTo(27, s * 6.6); g.lineTo(34, s * 5.2); g.lineTo(34, s * 8.4); g.fill() }
  const tail = [[-9, 0], [-15, -1], [-20.4, -3.4], [-23, -8], [-21, -12.6]]; tail.forEach(([x, y], i) => { g.fillStyle = INK; dot(g, x, y, 5.6 - i * 0.5) }); tail.forEach(([x, y], i) => { g.fillStyle = i % 2 ? '#7a45c8' : '#8f58dc'; dot(g, x, y, 4.4 - i * 0.5) })
  glow(g, -16, -15, 9, '#d8ff5a', 1); inked(g, 2, '#e8ff8a', -20, -14, -15, -15.6)
  g.fillStyle = INK; dot(g, 3, 0, 13.4, 7.8); const l = g.createLinearGradient(0, -7, 0, 7); l.addColorStop(0, '#d0a4ff'); l.addColorStop(0.5, '#7a3ed0'); l.addColorStop(1, '#3c1670'); g.fillStyle = l; dot(g, 3, 0, 12, 6.4)
  g.strokeStyle = '#3c1670'; g.lineWidth = 1.2; for (const x of [-4, 0, 4]) { g.beginPath(); g.moveTo(x, -5.6); g.quadraticCurveTo(x + 2, 0, x, 5.6); g.stroke() } for (const s of [-1, 1]) { g.fillStyle = '#d8ff5a'; dot(g, 11.4, s * 2.4, 1.5) }
}
export function drawSpider(ctx, art, x, y, t, still) {
  ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  for (const [w, color, off] of [[5.4, 'rgba(8,12,2,0.28)', 5], [4.2, INK, 0], [2, '#efe2cf', 0]]) {
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath()
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = -0.95 + i * 0.62, go = still ? 0 : Math.sin(t * 0.42 + i * 1.9 + (s > 0 ? 1.4 : 0)) * 0.2, kx = Math.cos(a + go) * 13 * s, ky = Math.sin(a + go) * 13; ctx.moveTo(s * 4 + off, ky * 0.3 + off); ctx.lineTo(kx + off, ky + off - 2); ctx.lineTo(kx * 1.75 + off, ky * 1.55 + off + 3) }
    ctx.stroke()
  }
  ctx.drawImage(art.spider.img, -art.spider.w / 2, -art.spider.h / 2, art.spider.w, art.spider.h); ctx.restore()
}
const spider = (g) => {
  g.fillStyle = INK; dot(g, 0, -4, 9.6, 9); dot(g, 0, 6, 6.6, 6)
  const l = g.createRadialGradient(-3, -7, 1, 0, -4, 10); l.addColorStop(0, '#ffffff'); l.addColorStop(0.5, '#e4d3bd'); l.addColorStop(1, '#8f7358'); g.fillStyle = l; dot(g, 0, -4, 8.4, 7.8); g.fillStyle = '#c9b196'; dot(g, 0, 6, 5.4, 4.8)
  g.fillStyle = '#e8364a'; g.beginPath(); g.moveTo(0, -10); g.lineTo(3.4, -4); g.lineTo(0, 1.4); g.lineTo(-3.4, -4); g.fill()
  for (const [x, y, r] of [[-2.2, 8, 1.7], [2.2, 8, 1.7], [-4.4, 6, 1], [4.4, 6, 1]]) { g.fillStyle = INK; dot(g, x, y, r + 0.5); g.fillStyle = '#ff5a5a'; dot(g, x, y, r * 0.7) }
}

export function makeArt(k) {
  const worms = {}, many = (n, w, h, draw) => Array.from({ length: n }, (_, i) => sprite(k, w, h, draw(i)))
  const caps = Object.fromEntries([1, 2, 3, 4].flatMap((n) => [[n, [0, 1].map((v) => sprite(k, 32, 30, mushroom(n, false, v)))], [-n, [0, 1].map((v) => sprite(k, 32, 30, mushroom(n, true, v)))]]))
  return {
    caps,
    worm: (wave) => { const n = (wave - 1) % COATS.length, c = COATS[n]; return worms[n] ??= { coat: c, part: many(GAITS, 34, 32, (i) => part(c, i, false)), tail: many(GAITS, 36, 32, (i) => part(c, i, true)), head: many(GAITS, 44, 34, (i) => head(c, i)) } },
    beetle: many(2, 34, 50, beetle), flea: many(2, 28, 38, flea), scorpion: many(4, 74, 40, scorpion), spider: sprite(k, 24, 30, spider),
    shine: sprite(k, 14, 10, (g) => { g.fillStyle = 'rgba(255,255,255,0.75)'; dot(g, 0, 0, 3.2, 1.8, -0.5) }),
    seed: sprite(k, 16, 44, (g) => { const l = g.createLinearGradient(0, -14, 0, 20); l.addColorStop(0, 'rgba(255,240,160,0.95)'); l.addColorStop(1, 'rgba(255,210,90,0)'); g.fillStyle = l; g.beginPath(); g.moveTo(-3, -12); g.lineTo(3, -12); g.lineTo(0.6, 20); g.lineTo(-0.6, 20); g.fill(); g.fillStyle = INK; dot(g, 0, -13, 3.9, 6.4); g.fillStyle = '#fff2b4'; dot(g, 0, -13, 2.8, 5.3); g.fillStyle = '#ffffff'; dot(g, -0.8, -14.6, 1, 2.2) }),
    spores: sprite(k, 60, 60, (g) => { glow(g, 0, 0, 28, '#f6e2b8', 0.8) }), venom: sprite(k, 60, 60, (g) => { glow(g, 0, 0, 28, '#c86aff', 0.8) }),
  }
}
