// The invaders, the cannon, the saucer and the bunkers. Invaders are built of
// blocks, and of these blocks they fall apart. What comes from above is cold
// (ice, mint, violet), what defends the ground is warm (brass, sand, gold).
import { glow } from '../../../components/arcade/canvasArt'
import { sprite } from '../../../components/arcade/sprite'

// Left halves; the right one is the mirror. L light, M middle, D dark, E eye.
const SQUID = ['.....L', '....LL', '..LLMM', '.LMMMM', 'LMEEMM', 'LMEEMM', 'MMMMMM', '.DMDDM']
const CRAB = ['.LLLLL', 'LLMMMM', 'LMEEMM', 'MMEEMM', 'MMMMMM']
const OCTO = ['...LLL', '.LLMMM', 'LMMMMM', 'LMEEMM', 'MMEEMM', 'MMMMMM', 'DDDMMD']
const POSES = {
  squid: [[...SQUID, 'D..D..', '.D..D.'], [...SQUID, '.D.D..', 'D...D.']],
  crab: [['L.....', '.L....', ...CRAB, 'D.MMMM', 'D.D...', '...DD.'], ['.L....', '.L....', ...CRAB, 'DDMMMM', '..D...', '.DD...']],
  octo: [[...OCTO, '..DD..', '.DD..D', 'DD....'], [...OCTO, '.DD.D.', '.D...D', '..DD..']],
}
export const COLOURS = {
  squid: { L: '#f2fdff', M: '#8fdcff', D: '#3a86d8', glow: '#7fd8ff' },
  crab: { L: '#eafff2', M: '#63e6a8', D: '#1c9468', glow: '#5fe3a1' },
  octo: { L: '#f4ecff', M: '#bfa2ff', D: '#6d4fd6', glow: '#b79bff' },
}
export const ACROSS = 12, DOWN = 10
const full = (rows) => rows.map((r) => r + [...r].reverse().join(''))
// The blocks of a figure as [column, row, letter], for the picture and for the pieces.
export const BLOCKS = Object.fromEntries(Object.entries(POSES).map(([kind, poses]) => [kind, poses.map((rows) => full(rows).flatMap((row, y) => [...row].flatMap((ch, x) => (ch === '.' ? [] : [[x, y, ch]]))))]))

const figure = (kind, pose, cell, high, angry) => (g) => {
  const c = COLOURS[kind], blocks = BLOCKS[kind][pose]
  g.scale(1, high)
  g.translate((-ACROSS * cell) / 2, (-DOWN * cell) / 2)
  g.fillStyle = 'rgba(14,6,30,0.9)'
  for (const [x, y] of blocks) g.fillRect(x * cell - 1.5, y * cell - 1.5, cell + 3, cell + 3)
  for (const [x, y, ch] of blocks) {
    const px = x * cell, py = y * cell
    if (ch === 'E') { g.fillStyle = '#1b0c3a'; g.fillRect(px - 0.2, py - 0.2, cell + 0.4, cell + 0.4); continue }
    g.fillStyle = c[ch]; g.fillRect(px, py, cell, cell)
    g.fillStyle = 'rgba(255,255,255,0.42)'; g.fillRect(px, py, cell, cell * 0.24); g.fillRect(px + cell * 0.76, py, cell * 0.24, cell)
    g.fillStyle = 'rgba(12,8,50,0.24)'; g.fillRect(px, py + cell * 0.76, cell, cell * 0.24); g.fillRect(px, py, cell * 0.2, cell)
  }
  // In each dark socket a light that looks down at the cannon.
  const eye = blocks.find((b) => b[2] === 'E'), look = angry ? '#ff4657' : '#ffffff', r = cell * 1.3
  for (const x of [eye[0] + 1, ACROSS - eye[0] - 1]) {
    glow(g, x * cell, (eye[1] + 1.2) * cell, cell * 2.4, look, 0.6)
    g.fillStyle = look; g.fillRect(x * cell - r / 2, (eye[1] + 1.3) * cell - r / 2, r, r)
  }
}

const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
const down = (g, y, h, ...colors) => { const l = g.createLinearGradient(0, y, 0, y + h); colors.forEach((c, i) => l.addColorStop(i / (colors.length - 1), c)); return l }
const INK = '#1a0a18'

/* The cannon: 60 wide, 44 high, standing on 0,20. The barrel is a part of its own. */
const barrel = (g) => {
  g.fillStyle = INK; box(g, -5.5, -14, 11, 30, 3); g.fill(); box(g, -7.5, -17, 15, 10, 3); g.fill()
  const l = g.createLinearGradient(-5, 0, 5, 0); l.addColorStop(0, '#8a4a1c'); l.addColorStop(0.55, '#f0ae4c'); l.addColorStop(0.8, '#fff0c0'); l.addColorStop(1, '#d08a34')
  g.fillStyle = l; box(g, -4, -12, 8, 28, 2); g.fill(); box(g, -6, -15.5, 12, 7, 2); g.fill()
  g.fillStyle = 'rgba(60,20,10,0.5)'; g.fillRect(-4, -4, 8, 1.6); g.fillRect(-4, 0, 8, 1.6)
}
const hull = (g) => {
  g.fillStyle = INK; box(g, -28, 4.4, 56, 16, 8); g.fill()
  g.fillStyle = '#4a2a34'; box(g, -26, 6.4, 52, 12, 6); g.fill()
  g.fillStyle = INK; g.beginPath(); g.moveTo(-26, 8); g.lineTo(-20, -3.5); g.lineTo(20, -3.5); g.lineTo(26, 8); g.fill()
  g.fillStyle = down(g, -2, 10, '#ffd694', '#e8923e', '#a0501e'); g.beginPath(); g.moveTo(-23.6, 6.6); g.lineTo(-18.6, -2); g.lineTo(18.6, -2); g.lineTo(23.6, 6.6); g.fill()
  g.fillStyle = '#ffe9bf'; g.beginPath(); g.moveTo(8, -2); g.lineTo(18.6, -2); g.lineTo(23.6, 6.6); g.lineTo(20.6, 6.6); g.fill()
  g.fillStyle = INK; g.beginPath(); g.arc(0, -3, 13.4, Math.PI, 0); g.fill()
  const l = g.createRadialGradient(5, -11, 1, 1, -4, 14); l.addColorStop(0, '#fff6d8'); l.addColorStop(0.35, '#f6ae52'); l.addColorStop(1, '#9c4a1c')
  g.fillStyle = l; g.beginPath(); g.arc(0, -3, 11.6, Math.PI, 0); g.fill()
  g.fillStyle = INK; box(g, -7, -8, 14, 4.4, 2); g.fill()
  g.fillStyle = '#7ff0ff'; box(g, -5.6, -7, 11.2, 2.2, 1); g.fill()
}
const wheel = (g) => {
  g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 5.4, 0, 7); g.fill()
  g.fillStyle = '#c98a54'; g.beginPath(); g.arc(0, 0, 3.8, 0, 7); g.fill()
  g.fillStyle = '#5c2f2a'; for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; g.beginPath(); g.arc(Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0.9, 0, 7); g.fill() }
}

/* The saucer: 76 wide, 36 high. Its lamps are drawn while it flies. */
const saucer = (g) => {
  g.fillStyle = INK; g.beginPath(); g.arc(0, -3, 16, Math.PI, 0); g.fill()
  const glass = g.createRadialGradient(5, -12, 1, 0, -5, 16); glass.addColorStop(0, '#ffffff'); glass.addColorStop(0.35, '#9ff4ff'); glass.addColorStop(1, '#2a7fb8')
  g.fillStyle = glass; g.beginPath(); g.arc(0, -3, 14.2, Math.PI, 0); g.fill()
  g.fillStyle = 'rgba(20,20,70,0.7)'; g.beginPath(); g.ellipse(0, -6, 4.4, 5.4, 0, 0, 7); g.fill()
  g.fillStyle = '#c8ff6a'; g.beginPath(); g.ellipse(-1.8, -7.6, 1.3, 1.8, 0, 0, 7); g.ellipse(1.8, -7.6, 1.3, 1.8, 0, 0, 7); g.fill()
  g.fillStyle = INK; g.beginPath(); g.ellipse(0, 1.6, 37, 10.6, 0, 0, 7); g.fill()
  const body = down(g, -8, 19, '#ffffff', '#c3c9f2', '#6c6fc4', '#2f2c78'); g.fillStyle = body; g.beginPath(); g.ellipse(0, 1.4, 35.2, 8.8, 0, 0, 7); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(10, -3.6, 14, 1.8, 0.05, 0, 7); g.fill()
  g.fillStyle = '#2a2668'; g.beginPath(); g.ellipse(0, 9, 13, 3.6, 0, 0, 7); g.fill()
}

/* What flies. */
const shell = (g) => {
  g.scale(1.4, 1.3)
  const l = g.createLinearGradient(0, -18, 0, 28); l.addColorStop(0, 'rgba(255,236,170,0.95)'); l.addColorStop(0.35, 'rgba(255,164,64,0.7)'); l.addColorStop(1, 'rgba(255,90,40,0)')
  g.fillStyle = l; g.beginPath(); g.moveTo(-5.4, -10); g.quadraticCurveTo(0, -26, 5.4, -10); g.quadraticCurveTo(4, 10, 0, 28); g.quadraticCurveTo(-4, 10, -5.4, -10); g.fill()
  g.fillStyle = INK; g.beginPath(); g.moveTo(-4, 1); g.lineTo(-4, -9); g.quadraticCurveTo(0, -21, 4, -9); g.lineTo(4, 1); g.fill()
  g.fillStyle = '#fff6d8'; g.beginPath(); g.moveTo(-2.7, 0); g.lineTo(-2.7, -9); g.quadraticCurveTo(0, -18, 2.7, -9); g.lineTo(2.7, 0); g.fill()
}
const spark = (g) => { // a bolt that falls
  const path = () => { g.beginPath(); g.moveTo(-1, -17); g.lineTo(6, -7); g.lineTo(-2.4, -2); g.lineTo(5.4, 6); g.lineTo(0, 17); g.lineTo(-6, 5); g.lineTo(1.6, 0); g.lineTo(-6.4, -7); g.closePath() }
  glow(g, 0, 0, 22, '#4ff0ff', 0.7)
  g.lineJoin = 'round'; path(); g.strokeStyle = '#06283c'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#c8fbff'; g.fill()
}
const seeker = (g) => { // one that turns after the cannon
  glow(g, 0, 0, 26, '#c07bff', 0.85)
  g.fillStyle = '#22083e'; g.beginPath(); g.moveTo(0, -14); g.lineTo(10, 0); g.lineTo(0, 14); g.lineTo(-10, 0); g.fill()
  g.fillStyle = '#d9a8ff'; g.beginPath(); g.moveTo(0, -10.4); g.lineTo(7.4, 0); g.lineTo(0, 10.4); g.lineTo(-7.4, 0); g.fill()
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, 3.8, 0, 7); g.fill(); g.fillStyle = '#ff2f6d'; g.beginPath(); g.arc(0, 0, 2, 0, 7); g.fill()
}

// `cell`: a block of an invader, `high`: how much taller than wide it is.
export function makeArt(k, cell, high) {
  const art = { alien: {}, angry: {}, hull: sprite(k, 62, 46, hull), barrel: sprite(k, 18, 38, barrel), wheel: sprite(k, 14, 14, wheel), saucer: sprite(k, 80, 44, saucer), shell: sprite(k, 20, 80, shell), spark: sprite(k, 46, 46, spark), seeker: sprite(k, 54, 54, seeker) }
  const w = ACROSS * cell + 12, h = (DOWN * cell + 12) * high
  for (const kind in BLOCKS) {
    art.alien[kind] = [0, 1].map((pose) => sprite(k, w, h, figure(kind, pose, cell, high)))
    art.angry[kind] = [0, 1].map((pose) => sprite(k, w, h, figure(kind, pose, cell, high, true)))
  }
  return art
}

// A bunker of sandstone, from the hits its pieces still take. `cw`, `ch`: a
// piece in the picture; `side`: where the light comes from.
export function paintBunker(b, hp, k, cw, ch, { lit, sand }, side) {
  const rows = b.cells.length, cols = b.cells[0].length, c = b.art ??= document.createElement('canvas'), has = (r, i) => (b.cells[r]?.[i] ?? 0) > 0
  c.width = Math.ceil((cols * cw + 6) * k); c.height = Math.ceil((rows * ch + 6) * k)
  const g = c.getContext('2d')
  g.scale(k, k); g.translate(3, 3)
  const each = (f) => { for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) if (has(r, i)) f(r, i, i * cw, r * ch) }
  g.fillStyle = INK; each((r, i, x, y) => g.fillRect(x - 1.8, y - 1.8, cw + 3.6, ch + 3.6))
  each((r, i, x, y) => {
    const whole = b.cells[r][i] / hp, tone = ((r * 7 + i * 13 + (r % 2) * 3) % 5) / 5
    g.fillStyle = whole > 0.99 ? '#dba263' : whole > 0.5 ? '#b77a49' : '#8a5236'; g.fillRect(x, y, cw + 0.3, ch + 0.3)
    g.fillStyle = `rgba(255,232,180,${0.05 + tone * 0.2})`; g.fillRect(x, y, cw, ch)
    // Joints of the blocks: two pieces wide, every row moved by one.
    g.fillStyle = 'rgba(60,22,20,0.42)'; g.fillRect(x, y + ch - 1, cw, 1); if ((i + r) % 2) g.fillRect(x + cw - 1, y, 1, ch)
    if (whole <= 0.99) { g.strokeStyle = 'rgba(40,12,16,0.75)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + cw * 0.2, y); g.lineTo(x + cw * (0.5 + tone * 0.3), y + ch * 0.5); g.lineTo(x + cw * 0.3, y + ch); g.stroke() }
    if (!has(r - 1, i)) { g.fillStyle = lit; g.fillRect(x, y, cw + 0.3, 1.8) }
    if (!has(r, i + side)) { g.fillStyle = lit; g.globalAlpha = 0.75; g.fillRect(side > 0 ? x + cw - 1.5 : x, y, 1.5, ch); g.globalAlpha = 1 }
    if (!has(r, i - side)) { g.fillStyle = sand[2]; g.globalAlpha = 0.5; g.fillRect(side > 0 ? x : x + cw - 1.6, y, 1.6, ch); g.globalAlpha = 1 }
  })
  const low = down(g, 0, rows * ch, 'rgba(40,14,30,0)', 'rgba(40,14,30,0.42)')
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = low; g.fillRect(-3, -3, cols * cw + 6, rows * ch + 6)
}
