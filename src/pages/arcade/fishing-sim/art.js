// The look of Fishing: evening over the sea, the four waters under it, the boat
// and ten kinds of fish. In the units of the game.
import { drawCloud, drawGlow, pick } from '../../../components/arcade/scenery'

const TAU = Math.PI * 2
const ball = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill() }

export function paintSea(g, view, top, floor, zones) {
  const { left, right, w } = view, deep = Math.max(view.bottom, floor + 4)
  const sky = g.createLinearGradient(0, view.top, 0, top)
  sky.addColorStop(0, '#2c2f6b')
  sky.addColorStop(0.55, '#c8617a')
  sky.addColorStop(1, '#ffc27a')
  g.fillStyle = sky
  g.fillRect(left, view.top, w, top - view.top)
  const sun = left + w * 0.72
  drawGlow(g, sun, top - 16, 210, '255, 226, 160', 0.9)
  g.fillStyle = '#fff0c4'
  ball(g, sun, top - 14, 26)
  for (let i = 0; i < 5; i++) drawCloud(g, left + w * (i + 0.1 + pick(i) * 0.6) / 5, view.top + 16 + pick(i + 3) * Math.max(12, top - view.top - 80), 38 + pick(i + 8) * 40, 'rgba(255,214,190,0.75)', 'rgba(170,96,130,0.5)')
  g.fillStyle = '#7a4a78'
  g.beginPath(); g.moveTo(right + 4, top)
  for (let x = right + 4; x > right - w * 0.36; x -= 10) g.lineTo(x, top - 13 - 11 * Math.sin((right - x) / 42) - 5 * Math.sin((right - x) / 17))
  g.lineTo(right - w * 0.38, top); g.fill()

  const water = g.createLinearGradient(0, top, 0, floor)
  water.addColorStop(0, '#3fb4d8')
  water.addColorStop(0.3, '#1b7fbd')
  water.addColorStop(0.6, '#10509a')
  water.addColorStop(0.9, '#0a2560')
  water.addColorStop(1, '#050d2c')
  g.fillStyle = water
  g.fillRect(left, top, w, deep - top)
  // light from the surface
  for (let i = 0; i < 7; i++) {
    const x = left + w * (i + 0.5 * pick(i + 2)) / 6.5, wide = 14 + pick(i + 6) * 30
    const ray = g.createLinearGradient(0, top, 0, top + (floor - top) * 0.75)
    ray.addColorStop(0, 'rgba(190,240,255,0.2)')
    ray.addColorStop(1, 'rgba(190,240,255,0)')
    g.fillStyle = ray
    g.beginPath(); g.moveTo(x, top); g.lineTo(x + wide, top); g.lineTo(x + wide * 2.6 - 70, floor); g.lineTo(x - 90, floor); g.fill()
  }
  // rocks, corals and weed at the bottom
  g.fillStyle = '#0b1c3f'
  g.beginPath(); g.moveTo(left, deep)
  for (let x = left; x <= right + 14; x += 14) g.lineTo(x, floor - 8 - 9 * Math.sin(x / 47) - 6 * Math.sin(x / 19))
  g.lineTo(right + 14, deep); g.fill()
  for (let i = 0; i < w / 34; i++) {
    const x = left + i * 34 + pick(i) * 20, tall = 18 + pick(i + 40) * 40
    g.strokeStyle = ['#e0568a', '#1f9a8a', '#f0934a', '#2a7f5e'][i % 4]
    g.globalAlpha = 0.7
    g.lineCap = 'round'
    g.lineWidth = i % 2 ? 4 : 5
    g.beginPath()
    if (i % 2) for (let k = -1; k < 2; k++) { g.moveTo(x + k * 6, deep); g.quadraticCurveTo(x + k * 6 + 9, floor - tall * 0.5, x + k * 9 - 4, floor - tall * (1 - Math.abs(k) * 0.25)) }
    else for (let k = -2; k < 3; k++) { g.moveTo(x, floor + 4); g.quadraticCurveTo(x + k * 5, floor - tall * 0.3, x + k * 7, floor - tall * (0.62 - Math.abs(k) * 0.1)) }
    g.stroke()
  }
  g.globalAlpha = 1
  for (const z of zones) {
    if (z.open) continue
    g.fillStyle = 'rgba(2,6,24,0.5)'
    g.fillRect(left, z.y, w, (z.last ? deep : z.end) - z.y)
  }
  g.textAlign = 'right'
  const size = Math.max(12, 13 * view.dot)
  g.font = `600 ${size}px Poppins, sans-serif`
  for (const z of zones) {
    g.strokeStyle = 'rgba(214,238,255,0.24)'
    g.lineWidth = view.dot
    g.setLineDash([5, 7])
    if (z.y > top + 2) { g.beginPath(); g.moveTo(left, z.y); g.lineTo(right, z.y); g.stroke() }
    g.setLineDash([])
    g.fillStyle = z.open ? 'rgba(226,243,255,0.85)' : 'rgba(226,243,255,0.6)'
    g.fillText(z.open ? z.name : `${z.name}, from ${z.xp} XP`, right - 12 * view.dot, z.y + size * 1.45)
  }
}

export function drawSurface(ctx, view, top, time) {
  for (const [dy, high, speed, color] of [[0, 3.4, 1.1, 'rgba(255,226,190,0.55)'], [5, 3, -0.8, 'rgba(120,214,240,0.55)']]) {
    ctx.fillStyle = color
    ctx.beginPath(); ctx.moveTo(view.left, top + 7 + dy)
    for (let x = view.left; x <= view.right + 10; x += 10) ctx.lineTo(x, top + dy + high * Math.sin(x / 26 + time * speed))
    ctx.lineTo(view.right + 10, top + 7 + dy)
    ctx.fill()
  }
  ctx.fillStyle = 'rgba(220,246,255,0.35)'
  for (let i = 0; i < 26; i++) {
    const rise = (pick(i + 11) + time * (0.03 + pick(i) * 0.04)) % 1
    ball(ctx, view.left + pick(i + 50) * view.w + Math.sin(time + i) * 5, view.bottom - rise * (view.bottom - top - 10), 1.4 + pick(i + 5) * 2.2)
  }
}

// The boat with its angler; returns where the line leaves the rod.
export function drawBoat(ctx, x, y, time, bend) {
  const sway = Math.sin(time * 1.3) * 0.035, up = Math.sin(time * 1.7) * 2
  ctx.save()
  ctx.translate(x, y + up)
  ctx.rotate(sway)
  ctx.fillStyle = '#2f3f66'
  ctx.beginPath(); ctx.roundRect(-11, -30, 20, 27, 8); ctx.fill()
  ctx.fillStyle = '#ffcfa3'
  ball(ctx, 0, -38, 8.5)
  ctx.fillStyle = '#ffd23f'
  ctx.beginPath(); ctx.ellipse(0, -43, 14, 3.4, 0, 0, TAU); ctx.fill()
  ctx.beginPath(); ctx.arc(0, -44, 8, Math.PI, 0); ctx.fill()
  ctx.strokeStyle = '#2f3f66'
  ctx.lineCap = 'round'
  ctx.lineWidth = 6
  ctx.beginPath(); ctx.moveTo(2, -23); ctx.lineTo(16, -19); ctx.stroke()
  ctx.strokeStyle = '#5b3416'
  ctx.lineWidth = 2.6
  const tipX = 58, tipY = -72 + bend * 34
  ctx.beginPath(); ctx.moveTo(10, -15); ctx.quadraticCurveTo(38, -58 - bend * 10, tipX, tipY); ctx.stroke()
  const hull = ctx.createLinearGradient(0, -8, 0, 20)
  hull.addColorStop(0, '#e2574c')
  hull.addColorStop(0.45, '#c8413d')
  hull.addColorStop(0.46, '#fff3e0')
  hull.addColorStop(0.62, '#fff3e0')
  hull.addColorStop(0.63, '#8f2b31')
  hull.addColorStop(1, '#6d1f28')
  ctx.fillStyle = hull
  ctx.beginPath(); ctx.moveTo(-50, -9); ctx.quadraticCurveTo(0, -1, 56, -13); ctx.quadraticCurveTo(48, 17, 30, 18); ctx.lineTo(-32, 18); ctx.quadraticCurveTo(-46, 12, -50, -9); ctx.fill()
  ctx.restore()
  return [x + tipX * Math.cos(sway) - tipY * Math.sin(sway), y + up + tipX * Math.sin(sway) + tipY * Math.cos(sway)]
}

// Half length, half height and what makes each kind its own.
const KINDS = {
  minnow: { l: 13, h: 5 }, perch: { l: 17, h: 8.5, bars: '#8a4a12' }, bass: { l: 23, h: 10, bars: '#0f6b4c' },
  trout: { l: 24, h: 8.5, dots: '#8a1f3c' }, catfish: { l: 28, h: 10, beard: true }, tuna: { l: 38, h: 14, fork: true },
  swordfish: { l: 44, h: 12, bill: 34, fork: true, sail: true }, grouper: { l: 35, h: 18, dots: '#7a3d08' },
  shark: { l: 56, h: 17, fork: true, shark: true }, anglerfish: { l: 25, h: 18, lamp: true },
}
export const fishView = (id) => { const k = KINDS[id]; return k.l * 2.7 + (k.bill ?? 0) }

// Around 0,0 and looking right; `time` moves the tail.
export function drawFish(ctx, id, colour, time = 0) {
  const k = KINDS[id], { l, h } = k, wag = Math.sin(time * 7) * h * 0.35
  ctx.fillStyle = colour
  ctx.beginPath()
  if (k.fork) { ctx.moveTo(-l * 0.8, 0); ctx.lineTo(-l * 1.34, -h * 1.05 + wag); ctx.quadraticCurveTo(-l * 1.08, wag * 0.6, -l * 1.34, h * 0.95 + wag) }
  else { ctx.moveTo(-l * 0.75, 0); ctx.quadraticCurveTo(-l * 1.1, -h * 0.9 + wag, -l * 1.36, -h * 0.7 + wag); ctx.quadraticCurveTo(-l * 1.2, wag, -l * 1.36, h * 0.7 + wag); ctx.quadraticCurveTo(-l * 1.1, h * 0.9 + wag, -l * 0.75, 0) }
  ctx.fill()
  ctx.beginPath()
  if (k.shark) { ctx.moveTo(l * 0.18, -h * 0.75); ctx.quadraticCurveTo(-l * 0.02, -h * 1.7, -l * 0.18, -h * 1.85); ctx.lineTo(-l * 0.2, -h * 0.7); ctx.moveTo(l * 0.2, h * 0.5); ctx.lineTo(-l * 0.12, h * 1.7); ctx.lineTo(-l * 0.08, h * 0.6) }
  else if (k.sail) { ctx.moveTo(l * 0.45, -h * 0.7); ctx.quadraticCurveTo(l * 0.3, -h * 2.1, -l * 0.5, -h * 0.6); ctx.moveTo(l * 0.2, h * 0.6); ctx.lineTo(-l * 0.05, h * 1.6); ctx.lineTo(-l * 0.1, h * 0.7) }
  else { ctx.moveTo(l * 0.3, -h * 0.8); ctx.quadraticCurveTo(-l * 0.1, -h * 1.65, -l * 0.5, -h * 0.6); ctx.moveTo(l * 0.15, h * 0.7); ctx.quadraticCurveTo(-l * 0.1, h * 1.5, -l * 0.25, h * 0.7) }
  ctx.fill()
  if (k.bill) { ctx.beginPath(); ctx.moveTo(l * 0.8, -h * 0.35); ctx.lineTo(l + k.bill, -h * 0.05); ctx.lineTo(l * 0.8, h * 0.2); ctx.fill() }
  ctx.save()
  ctx.beginPath(); ctx.ellipse(0, 0, l, h, 0, 0, TAU); ctx.fill(); ctx.clip()
  const body = ctx.createLinearGradient(0, -h, 0, h)
  body.addColorStop(0, 'rgba(8,20,50,0.45)')
  body.addColorStop(0.45, 'rgba(255,255,255,0.05)')
  body.addColorStop(1, 'rgba(255,255,255,0.65)')
  ctx.fillStyle = body
  ctx.fillRect(-l, -h, l * 2, h * 2)
  if (k.bars) { ctx.fillStyle = k.bars; ctx.globalAlpha = 0.5; for (let i = 0; i < 4; i++) ctx.fillRect(-l * 0.65 + i * l * 0.32, -h, l * 0.11, h * 1.25); ctx.globalAlpha = 1 }
  if (k.dots) { ctx.fillStyle = k.dots; ctx.globalAlpha = 0.5; for (let i = 0; i < 12; i++) ball(ctx, -l * 0.75 + pick(i) * l * 1.2, -h * 0.75 + pick(i + 20) * h, h * 0.11); ctx.globalAlpha = 1 }
  ctx.restore()
  ctx.strokeStyle = 'rgba(8,20,50,0.4)'
  ctx.lineWidth = Math.max(1, h * 0.1)
  ctx.beginPath(); ctx.arc(l * 0.28, 0, h * 0.62, -0.9, 0.9); ctx.stroke()
  if (k.shark || k.lamp) {
    ctx.fillStyle = '#ffffff'
    ctx.beginPath(); ctx.moveTo(l * 0.5, h * 0.3)
    for (let i = 0; i < 5; i++) { ctx.lineTo(l * (0.55 + i * 0.075), h * 0.56); ctx.lineTo(l * (0.58 + i * 0.075), h * 0.28) }
    ctx.fill()
  }
  if (k.beard) { ctx.strokeStyle = colour; ctx.lineWidth = 1.6; ctx.beginPath(); for (const s of [1, 1.8]) { ctx.moveTo(l * 0.88, h * 0.2); ctx.quadraticCurveTo(l * 1.15, h * 0.4 * s, l * 1.2, h * 0.9 * s) } ctx.stroke() }
  if (k.lamp) {
    ctx.strokeStyle = colour; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(l * 0.2, -h * 0.9); ctx.quadraticCurveTo(l * 0.7, -h * 2, l * 1.15, -h * 1.1); ctx.stroke()
    drawGlow(ctx, l * 1.15, -h * 1.05, 34, '190, 255, 240', 0.8)
    ctx.fillStyle = '#e9fffa'
    ball(ctx, l * 1.15, -h * 1.05, 4)
  }
  const eye = Math.max(2, h * 0.2)
  ctx.fillStyle = '#ffffff'
  ball(ctx, l * 0.58, -h * 0.22, eye)
  ctx.fillStyle = '#0b1020'
  ball(ctx, l * 0.62, -h * 0.2, eye * 0.58)
}

export function drawLure(ctx, id, x, y, size = 1) {
  const [main, second] = { basic: ['#ff5a4f', '#ffffff'], spinner: ['#ffd23f', '#dfe7f2'], jig: ['#ff7ad0', '#7ef0e4'], deep: ['#7ef7ff', '#5b6cff'] }[id]
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size, size)
  if (id === 'deep') drawGlow(ctx, 0, 0, size > 1 ? 40 : 14, '126, 247, 255', 0.7)
  ctx.fillStyle = main
  ctx.beginPath(); ctx.ellipse(0, 0, 5.4, 8, 0, 0, TAU); ctx.fill()
  ctx.fillStyle = second
  ctx.beginPath(); ctx.ellipse(0, 0, 5.4, 8, 0, 0, Math.PI); ctx.fill()
  if (id === 'jig') { ctx.strokeStyle = main; ctx.lineWidth = 1.6; ctx.beginPath(); for (const k of [-4, 0, 4]) { ctx.moveTo(k * 0.5, 7); ctx.lineTo(k, 15) } ctx.stroke() }
  ctx.strokeStyle = '#e8eef8'
  ctx.lineWidth = 1.8
  ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, 12); ctx.arc(-3.2, 12, 3.2, 0, Math.PI * 0.9); ctx.stroke()
  ctx.restore()
}
