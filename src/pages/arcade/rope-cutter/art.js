// The look of Rope Cutter: a cave with crystals (painted once per level and
// window size), rope, candy, stars, bubbles and the hungry one on its rock.
import { drawGlow, pick } from '../../../components/arcade/scenery'

const TAU = Math.PI * 2
const ball = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill() }

function crystal(g, x, y, size, lean, light, dark) {
  g.save()
  g.translate(x, y)
  g.rotate(lean)
  g.fillStyle = dark
  g.beginPath(); g.moveTo(-size * 0.22, 0); g.lineTo(-size * 0.2, -size * 0.75); g.lineTo(0, -size); g.lineTo(size * 0.2, -size * 0.7); g.lineTo(size * 0.22, 0); g.fill()
  g.fillStyle = light
  g.beginPath(); g.moveTo(-size * 0.22, 0); g.lineTo(-size * 0.2, -size * 0.75); g.lineTo(0, -size); g.lineTo(-size * 0.03, 0); g.fill()
  g.restore()
}

export function paintCave(g, view, seat, seatY) {
  const { left, right, top, bottom, w, h } = view
  const wall = g.createLinearGradient(0, top, 0, bottom)
  wall.addColorStop(0, '#4b3b8c')
  wall.addColorStop(0.5, '#2f2768')
  wall.addColorStop(1, '#120f2c')
  g.fillStyle = wall
  g.fillRect(left, top, w, h)
  // slabs of rock, a little lighter or darker than the wall
  for (let i = 0; i < 46; i++) {
    const x = left + pick(i) * w, y = top + pick(i + 50) * h, r = 40 + pick(i + 99) * 80
    g.fillStyle = i % 2 ? 'rgba(168,150,255,0.05)' : 'rgba(8,5,30,0.13)'
    g.beginPath()
    for (let k = 0; k < 6; k++) g.lineTo(x + Math.cos(k / 6 * TAU + i) * r * (0.7 + pick(i * 7 + k) * 0.5), y + Math.sin(k / 6 * TAU + i) * r * 0.7)
    g.fill()
  }
  // light from an opening above, softer towards its sides
  const shaft = g.createLinearGradient(0, top, 0, top + h * 0.95)
  shaft.addColorStop(0, 'rgba(196,214,255,0.075)')
  shaft.addColorStop(1, 'rgba(196,214,255,0)')
  g.fillStyle = shaft
  for (let i = 0; i < 6; i++) {
    const thin = i * 11, wide = i * 30
    g.beginPath(); g.moveTo(180 + thin, top); g.lineTo(380 - thin, top); g.lineTo(530 - wide, bottom); g.lineTo(50 + wide, bottom); g.fill()
  }
  drawGlow(g, 290, top, 320, '198, 210, 255', 0.45)
  // stone teeth along the top
  for (let x = Math.floor(left / 38) * 38; x < right + 38; x += 38) {
    const long = 16 + pick(x) * 46
    g.fillStyle = '#1d1845'
    g.beginPath(); g.moveTo(x - 24, top - 2); g.quadraticCurveTo(x - 4, top + long * 0.4, x + pick(x + 1) * 8, top + long); g.quadraticCurveTo(x + 8, top + long * 0.4, x + 26, top - 2); g.fill()
  }
  // crystals in the corners, away from the ropes
  for (const [side, light, dark, rgb] of [[left, '#7ef0e4', '#1f9fae', '94, 234, 212'], [right, '#ffb4ef', '#b13bb4', '240, 130, 230']]) {
    const dir = side === left ? 1 : -1, x = side + dir * Math.min(46, w * 0.05)
    drawGlow(g, x, bottom - 40, 170, rgb, 0.5)
    for (let i = 0; i < 5; i++) crystal(g, x + dir * (i * 19 - 26), bottom + 8, 54 + pick(i + dir * 9) * 62, dir * (i - 1.5) * 0.17, light, dark)
  }
  // the rock it sits on
  const rock = g.createLinearGradient(seat - 70, 0, seat + 70, 0)
  rock.addColorStop(0, '#6a5bb0')
  rock.addColorStop(0.45, '#4a3e8a')
  rock.addColorStop(1, '#241d50')
  g.fillStyle = rock
  g.beginPath()
  g.moveTo(seat - 62, seatY)
  g.quadraticCurveTo(seat, seatY - 12, seat + 62, seatY)
  g.lineTo(seat + 44, seatY + 34); g.lineTo(seat + 52, bottom + 4); g.lineTo(seat - 56, bottom + 4); g.lineTo(seat - 42, seatY + 30)
  g.fill()
  g.strokeStyle = '#7ddc6f'
  g.lineWidth = 6
  g.lineCap = 'round'
  g.beginPath(); g.moveTo(seat - 58, seatY + 1); g.quadraticCurveTo(seat, seatY - 11, seat + 58, seatY + 1); g.stroke()
  // the drop fades into mist
  const mist = g.createLinearGradient(0, bottom - 90, 0, bottom)
  mist.addColorStop(0, 'rgba(120,130,220,0)')
  mist.addColorStop(1, 'rgba(120,130,220,0.3)')
  g.fillStyle = mist
  g.fillRect(left, bottom - 90, w, 90)
}

export function drawRopes(ctx, constraints) {
  ctx.beginPath()
  for (const c of constraints) if (!c.cut) { ctx.moveTo(c.a.x, c.a.y); ctx.lineTo(c.b.x, c.b.y) }
  ctx.lineCap = 'round'
  for (const [color, wide, dash] of [['#4a2a10', 6.5, []], ['#e2ad66', 4.2, []], ['#a06a2f', 4.2, [2.2, 4.4]]]) {
    ctx.strokeStyle = color
    ctx.lineWidth = wide
    ctx.lineCap = dash.length ? 'butt' : 'round'
    ctx.setLineDash(dash)
    ctx.stroke()
  }
  ctx.setLineDash([])
}

export function drawPeg(ctx, x, y) {
  ctx.fillStyle = 'rgba(8,5,30,0.4)'
  ball(ctx, x + 2, y + 4, 11)
  ctx.fillStyle = '#8a5526'
  ball(ctx, x, y, 11)
  ctx.fillStyle = '#c98b4a'
  ball(ctx, x - 1, y - 1.5, 8.5)
  ctx.fillStyle = '#efe6d8'
  ball(ctx, x, y, 3.6)
}

export function drawStar(ctx, x, y, turn) {
  drawGlow(ctx, x, y, 34, '253, 224, 71', 0.5)
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(turn)
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 7 : 14, a = -Math.PI / 2 + i / 10 * TAU
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  ctx.closePath()
  ctx.lineJoin = 'round'
  ctx.lineWidth = 4
  ctx.strokeStyle = '#c2750c'
  ctx.stroke()
  ctx.fillStyle = '#ffd43b'
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.65)'
  ball(ctx, -3, -4, 2.6)
  ctx.restore()
}

export function drawBubble(ctx, b) {
  const skin = ctx.createRadialGradient(b.x, b.y, b.r * 0.55, b.x, b.y, b.r)
  skin.addColorStop(0, 'rgba(186,240,255,0.05)')
  skin.addColorStop(0.8, 'rgba(147,225,255,0.22)')
  skin.addColorStop(1, 'rgba(214,190,255,0.7)')
  ctx.fillStyle = skin
  ball(ctx, b.x, b.y, b.r)
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'
  ctx.lineWidth = 1.4
  ctx.stroke()
  ctx.lineCap = 'round'
  ctx.lineWidth = b.r * 0.12
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'
  ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.74, Math.PI * 1.08, Math.PI * 1.42); ctx.stroke()
}

export function drawCandy(ctx, x, y, r) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(x * 0.03)
  // the twisted ends of the paper
  ctx.fillStyle = '#ffc4d2'
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * r * 0.8, 0); ctx.lineTo(side * r * 1.75, -r * 0.6); ctx.lineTo(side * r * 1.55, 0); ctx.lineTo(side * r * 1.75, r * 0.6); ctx.fill()
  }
  ctx.fillStyle = '#fff7f7'
  ball(ctx, 0, 0, r)
  ctx.fillStyle = '#ef3b5a'
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, Math.cos(a + 0.5) * r, Math.sin(a + 0.5) * r)
    ctx.arc(0, 0, r, a + 0.5, a + 1.13)
    ctx.quadraticCurveTo(Math.cos(a + 0.63) * r * 0.6, Math.sin(a + 0.63) * r * 0.6, 0, 0)
    ctx.fill()
  }
  ctx.restore()
  const shine = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, 0, x, y, r)
  shine.addColorStop(0, 'rgba(255,255,255,0.85)')
  shine.addColorStop(0.35, 'rgba(255,255,255,0.1)')
  shine.addColorStop(1, 'rgba(90,0,30,0.35)')
  ctx.fillStyle = shine
  ball(ctx, x, y, r)
}

// `open` from 0 to 1. The eyes follow the candy.
export function drawMonster(ctx, x, y, candy, open) {
  ctx.fillStyle = '#2f8f4e'
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + side * 20, y + 37, 14, 7, 0, 0, TAU); ctx.fill() }
  ctx.strokeStyle = '#3fae5f'
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(x + side * 12, y - 34); ctx.quadraticCurveTo(x + side * 14, y - 50, x + side * 24, y - 54); ctx.stroke()
    ctx.fillStyle = '#ffd166'
    ball(ctx, x + side * 24, y - 54, 5)
  }
  const skin = ctx.createRadialGradient(x - 14, y - 20, 4, x, y, 44)
  skin.addColorStop(0, '#c4fba0')
  skin.addColorStop(0.5, '#6fdb76')
  skin.addColorStop(1, '#258a4b')
  ctx.fillStyle = skin
  ctx.beginPath(); ctx.ellipse(x, y, 42, 40, 0, 0, TAU); ctx.fill()
  const a = candy ? Math.atan2(candy.y - y + 14, candy.x - x) : -1.2
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#ffffff'
    ball(ctx, x + side * 14, y - 14, 11.5)
    ctx.fillStyle = '#1b1530'
    ball(ctx, x + side * 14 + Math.cos(a) * 5, y - 14 + Math.sin(a) * 5, 5.6)
    ctx.fillStyle = '#ffffff'
    ball(ctx, x + side * 14 + Math.cos(a) * 5 - 1.8, y - 16 + Math.sin(a) * 5, 1.8)
  }
  ctx.fillStyle = 'rgba(255,120,130,0.4)'
  for (const side of [-1, 1]) ball(ctx, x + side * 28, y + 3, 6)
  const mouth = 4 + open * 15
  ctx.save()
  ctx.beginPath(); ctx.ellipse(x, y + 14, 15 + open * 5, mouth, 0, 0, TAU); ctx.clip()
  ctx.fillStyle = '#5a1030'
  ctx.fillRect(x - 24, y - 8, 48, 44)
  ctx.fillStyle = '#ff6f91'
  ctx.beginPath(); ctx.ellipse(x, y + 14 + mouth, 13, mouth * 0.7, 0, 0, TAU); ctx.fill()
  ctx.fillStyle = '#ffffff'
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + side * 9 - 4, y + 13 - mouth); ctx.lineTo(x + side * 9 + 4, y + 13 - mouth); ctx.lineTo(x + side * 9, y + 21 - mouth * 0.7); ctx.fill() }
  ctx.restore()
}

// The cut: a white streak, thin at its old end.
export function drawCut(ctx, trail) {
  ctx.lineCap = 'round'
  for (const [color, wide] of [['rgba(255,196,84,0.35)', 11], ['rgba(255,255,255,0.95)', 4]]) {
    ctx.strokeStyle = color
    for (let i = 1; i < trail.length; i++) {
      ctx.lineWidth = wide * i / trail.length
      ctx.beginPath(); ctx.moveTo(trail[i - 1].x, trail[i - 1].y); ctx.lineTo(trail[i].x, trail[i].y); ctx.stroke()
    }
  }
}
