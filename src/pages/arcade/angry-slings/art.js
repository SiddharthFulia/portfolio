// The look of Angry Slings: the country behind the towers (painted once per
// window size), timber, birds, pigs and the sling. All in the units of the game.
import { drawCloud, drawGlow, pick } from '../../../components/arcade/scenery'

const TAU = Math.PI * 2
const ball = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill() }

function ridge(g, view, base, high, stretch, shift, color) {
  g.fillStyle = color
  g.beginPath()
  g.moveTo(view.left, base + 4)
  for (let x = view.left; x <= view.right + 12; x += 12) {
    g.lineTo(x, base - high * (0.62 + 0.26 * Math.sin(x / stretch + shift) + 0.12 * Math.sin(x / stretch * 2.7 + shift * 3)))
  }
  g.lineTo(view.right + 12, base + 4)
  g.fill()
}

export function paintLand(g, view, ground) {
  const { left, right, top, bottom, w } = view
  const sky = g.createLinearGradient(0, top, 0, ground)
  sky.addColorStop(0, '#2f6fb7')
  sky.addColorStop(0.55, '#86c5e8')
  sky.addColorStop(1, '#ffe6bd')
  g.fillStyle = sky
  g.fillRect(left, top, w, ground - top)
  drawGlow(g, left + w * 0.8, ground - 190, 260, '255, 240, 200', 0.8)
  const room = ground - 210 - top
  for (let i = 0; i < 6; i++) {
    drawCloud(g, left + w * (i + 0.15 + pick(i) * 0.4) / 6, top + 30 + pick(i + 20) * Math.max(20, room), 46 + pick(i + 40) * 50, 'rgba(255,255,255,0.9)', 'rgba(176,207,232,0.8)')
  }
  ridge(g, view, ground, 170, 150, 0.6, '#a9c9d2')
  ridge(g, view, ground, 118, 105, 2.1, '#7fb08c')
  for (let x = Math.floor(left / 46) * 46; x < right + 40; x += 46) {
    // a row of trees, never two alike
    const n = x / 46, tall = 34 + pick(n) * 30, at = x + pick(n + 60) * 26
    g.fillStyle = '#5b4a35'
    g.fillRect(at - 2, ground - tall * 0.5, 4, tall * 0.5)
    g.fillStyle = '#4f8f56'
    ball(g, at, ground - tall * 0.8, tall * 0.36)
    g.fillStyle = '#66a663'
    ball(g, at - tall * 0.09, ground - tall * 0.88, tall * 0.24)
  }
  ridge(g, view, ground, 24, 60, 4, '#5d9f45')
  const soil = g.createLinearGradient(0, ground, 0, Math.max(bottom, ground + 60))
  soil.addColorStop(0, '#8a5a33')
  soil.addColorStop(1, '#4a2c18')
  g.fillStyle = soil
  g.fillRect(left, ground, w, bottom - ground)
  for (let i = 0; i < w * (bottom - ground) / 1500; i++) {
    g.fillStyle = i % 2 ? 'rgba(255,226,180,0.13)' : 'rgba(30,14,6,0.2)'
    g.beginPath()
    g.ellipse(left + pick(i) * w, ground + 18 + pick(i + 300) * (bottom - ground), 3 + pick(i + 90) * 6, 2 + pick(i + 95) * 3, 0, 0, TAU)
    g.fill()
  }
  g.fillStyle = '#6fbf3f'
  g.fillRect(left, ground - 3, w, 11)
  g.fillStyle = '#4f9a2e'
  for (let x = Math.floor(left / 7) * 7; x < right; x += 7) {
    const d = 4 + pick(x) * 6
    g.beginPath(); g.moveTo(x, ground + 7); g.lineTo(x + 7, ground + 7); g.lineTo(x + 3.5, ground + 7 + d); g.fill()
  }
  g.strokeStyle = '#8fd957'
  g.lineWidth = 1.4
  g.beginPath()
  for (let x = Math.floor(left / 13) * 13; x < right; x += 13) {
    const lean = (pick(x + 5) - 0.5) * 6
    g.moveTo(x, ground); g.lineTo(x + lean, ground - 4 - pick(x) * 5)
  }
  g.stroke()
}

export function drawBlock(ctx, b) {
  const { w, h } = b, flat = w >= h, long = flat ? w : h, thick = flat ? h : w
  ctx.save()
  ctx.translate(b.x, b.y)
  ctx.rotate(b.rot + (flat ? 0 : Math.PI / 2))
  const wood = ctx.createLinearGradient(0, -thick / 2, 0, thick / 2)
  wood.addColorStop(0, '#e9b36a')
  wood.addColorStop(0.45, '#cc8a42')
  wood.addColorStop(1, '#8f5322')
  ctx.fillStyle = wood
  ctx.beginPath()
  ctx.roundRect(-long / 2, -thick / 2, long, thick, Math.min(3, thick / 5))
  ctx.fill()
  ctx.strokeStyle = 'rgba(92,46,14,0.42)'
  ctx.lineWidth = 0.9
  ctx.beginPath()
  for (let y = -thick / 2 + 4; y < thick / 2 - 2; y += 5) {
    ctx.moveTo(-long / 2 + 3, y)
    ctx.quadraticCurveTo(0, y + (y % 2 ? 2 : -2), long / 2 - 3, y)
  }
  ctx.stroke()
  ctx.strokeStyle = '#5f310f'
  ctx.lineWidth = 1.3
  ctx.beginPath()
  ctx.roundRect(-long / 2, -thick / 2, long, thick, Math.min(3, thick / 5))
  ctx.stroke()
  if (long > 34) {
    ctx.fillStyle = '#4a3a30'
    for (const side of [-1, 1]) ball(ctx, side * (long / 2 - 6), 0, 1.7)
  }
  ctx.restore()
}

export function drawPig(ctx, p) {
  const r = p.r
  ctx.save()
  ctx.translate(p.x, p.y + Math.sin(p.wobble) * 1.5)
  ctx.fillStyle = '#4f9e3a'
  for (const side of [-1, 1]) ball(ctx, side * r * 0.62, -r * 0.72, r * 0.3)
  ctx.fillStyle = '#2f6f24'
  for (const side of [-1, 1]) ball(ctx, side * r * 0.62, -r * 0.7, r * 0.15)
  const skin = ctx.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r)
  skin.addColorStop(0, '#c9f59a')
  skin.addColorStop(0.55, '#7ccf52')
  skin.addColorStop(1, '#3f8f31')
  ctx.fillStyle = skin
  ball(ctx, 0, 0, r)
  ctx.fillStyle = '#ffffff'
  for (const side of [-1, 1]) ball(ctx, side * r * 0.42, -r * 0.2, r * 0.24)
  ctx.fillStyle = '#1c1917'
  for (const side of [-1, 1]) ball(ctx, side * r * 0.42 - r * 0.07, -r * 0.18, r * 0.11)
  ctx.fillStyle = '#a5e874'
  ctx.beginPath(); ctx.ellipse(0, r * 0.2, r * 0.38, r * 0.27, 0, 0, TAU); ctx.fill()
  ctx.fillStyle = '#2c6322'
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(side * r * 0.14, r * 0.2, r * 0.07, r * 0.11, 0, 0, TAU); ctx.fill() }
  ctx.restore()
}

const COATS = {
  round: ['#ff8a75', '#e23d3d', '#8f1f2b'],
  triangle: ['#fff2a8', '#facc15', '#b7791f'],
  oval: ['#9af0b4', '#22a355', '#0f5a35'],
}

export function drawBird(ctx, x, y, r, shape, angle = 0) {
  const [light, main, dark] = COATS[shape]
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  // tail and crest
  ctx.fillStyle = dark
  ctx.beginPath(); ctx.moveTo(-r * 0.7, -r * 0.1); ctx.lineTo(-r * 1.6, -r * 0.4); ctx.lineTo(-r * 1.4, 0); ctx.lineTo(-r * 1.6, r * 0.35); ctx.lineTo(-r * 0.7, r * 0.3); ctx.fill()
  ctx.beginPath(); ctx.moveTo(-r * 0.3, -r * 0.75); ctx.lineTo(-r * 0.65, -r * 1.35); ctx.lineTo(0, -r * 1.05); ctx.lineTo(r * 0.05, -r * 1.4); ctx.lineTo(r * 0.3, -r * 0.8); ctx.fill()
  const coat = ctx.createRadialGradient(-r * 0.25, -r * 0.45, r * 0.1, 0, 0, r * 1.15)
  coat.addColorStop(0, light)
  coat.addColorStop(0.5, main)
  coat.addColorStop(1, dark)
  ctx.fillStyle = coat
  ctx.beginPath()
  if (shape === 'triangle') {
    ctx.moveTo(r * 1.05, r * 0.1)
    ctx.quadraticCurveTo(r * 0.1, -r * 1.25, -r * 0.75, -r * 0.95)
    ctx.quadraticCurveTo(-r * 1.25, 0, -r * 0.8, r * 0.95)
    ctx.quadraticCurveTo(r * 0.2, r * 1.15, r * 1.05, r * 0.1)
  } else if (shape === 'oval') ctx.ellipse(0, 0, r * 1.12, r * 0.95, 0, 0, TAU)
  else ctx.arc(0, 0, r, 0, TAU)
  ctx.fill()
  ctx.save()
  ctx.clip()
  ctx.fillStyle = 'rgba(255,246,226,0.9)'
  ctx.beginPath(); ctx.ellipse(r * 0.2, r * 0.85, r * 0.75, r * 0.5, 0, 0, TAU); ctx.fill()
  ctx.restore()
  ctx.fillStyle = dark
  ctx.beginPath(); ctx.ellipse(-r * 0.4, r * 0.2, r * 0.42, r * 0.24, 0.35, 0, TAU); ctx.fill()
  ctx.fillStyle = '#ffffff'
  ball(ctx, r * 0.36, -r * 0.2, r * 0.28)
  ctx.fillStyle = '#1c1917'
  ball(ctx, r * 0.45, -r * 0.18, r * 0.13)
  ctx.strokeStyle = '#1c1917'
  ctx.lineWidth = Math.max(1.6, r * 0.17)
  ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(r * 0.02, -r * 0.62); ctx.lineTo(r * 0.66, -r * 0.42); ctx.stroke()
  ctx.fillStyle = '#ffa630'
  ctx.beginPath(); ctx.moveTo(r * 0.62, -r * 0.08); ctx.lineTo(r * 1.4, r * 0.14); ctx.lineTo(r * 0.6, r * 0.34); ctx.fill()
  ctx.fillStyle = '#d97706'
  ctx.beginPath(); ctx.moveTo(r * 0.6, r * 0.18); ctx.lineTo(r * 1.4, r * 0.14); ctx.lineTo(r * 0.6, r * 0.34); ctx.fill()
  ctx.restore()
}

// The fork stands behind the bird with one arm and in front with the other;
// `pouch` is where the band is held.
export function drawSling(ctx, x, y, ground, pouch, front) {
  const side = front ? -1 : 1
  if (front && pouch) band(ctx, x - 13, y - 8, pouch)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const [color, wide] of [['#4a260d', 11], [front ? '#a4672f' : '#7f4b1f', 8]]) {
    ctx.strokeStyle = color
    ctx.lineWidth = wide
    ctx.beginPath()
    if (front) { ctx.moveTo(x, ground + 6); ctx.lineTo(x, y + 30) } else ctx.moveTo(x, y + 30)
    ctx.quadraticCurveTo(x + side * 2, y + 14, x + side * 13, y - 10)
    ctx.stroke()
  }
  if (!front && pouch) band(ctx, x + 13, y - 8, pouch)
}

function band(ctx, x, y, [px, py]) {
  ctx.strokeStyle = '#3b1a12'
  ctx.lineWidth = 5
  ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(px, py); ctx.stroke()
  ctx.strokeStyle = '#7a3524'
  ctx.lineWidth = 2
  ctx.stroke()
}
