// The look of Line Rider: a winter valley that moves slower the further away it
// is, packed snow for the lines, and the rider. In the units of the game.
import { drawCloud, drawGlow, pick, wrap } from '../../../components/arcade/scenery'

const TAU = Math.PI * 2
const ball = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill() }

// A chain of peaks `far` away (0 moves with the track, 1 stands still).
function peaks(ctx, view, camera, far, base, high, wide, light, dark, snow) {
  const shift = camera.x * (1 - far), y0 = base - camera.y * (1 - far) * 0.35
  const from = Math.floor((view.left + shift) / wide) - 1
  for (let i = from; i * wide - shift < view.right + wide; i++) {
    const x = i * wide - shift + pick(i) * wide * 0.4, tall = high * (0.6 + pick(i + 31) * 0.4), half = wide * (0.75 + pick(i + 77) * 0.3)
    ctx.fillStyle = light
    ctx.beginPath(); ctx.moveTo(x - half, y0); ctx.lineTo(x, y0 - tall); ctx.lineTo(x + half, y0); ctx.fill()
    ctx.fillStyle = dark
    ctx.beginPath(); ctx.moveTo(x, y0 - tall); ctx.lineTo(x + half, y0); ctx.lineTo(x + half * 0.18, y0); ctx.lineTo(x - half * 0.08, y0 - tall * 0.5); ctx.fill()
    if (!snow) continue
    ctx.fillStyle = snow
    ctx.beginPath(); ctx.moveTo(x, y0 - tall); ctx.lineTo(x + half * 0.3, y0 - tall * 0.7); ctx.lineTo(x + half * 0.12, y0 - tall * 0.75); ctx.lineTo(x, y0 - tall * 0.62); ctx.lineTo(x - half * 0.12, y0 - tall * 0.74); ctx.lineTo(x - half * 0.3, y0 - tall * 0.7); ctx.fill()
  }
  ctx.fillStyle = light
  ctx.fillRect(view.left, y0 - 1, view.w, Math.max(0, view.bottom - y0 + 2))
}

export function paintSky(g, view) {
  const sky = g.createLinearGradient(0, view.top, 0, view.bottom)
  sky.addColorStop(0, '#3f7fc4')
  sky.addColorStop(0.55, '#a9d6f2')
  sky.addColorStop(1, '#fff1dc')
  g.fillStyle = sky
  g.fillRect(view.left, view.top, view.w, view.h)
  drawGlow(g, view.left + view.w * 0.76, view.top + view.h * 0.24, view.h * 0.42, '255, 244, 214', 0.95)
  g.fillStyle = '#fffaf0'
  ball(g, view.left + view.w * 0.76, view.top + view.h * 0.24, 26)
}

export function drawValley(ctx, view, camera, time) {
  const span = view.w + 260
  for (let i = 0; i < 6; i++) {
    const x = view.left - 160 + wrap(i / 6 * span + pick(i) * 90 - camera.x * 0.12 + time * 5, span)
    drawCloud(ctx, x, view.top + 40 + pick(i + 9) * view.h * 0.26, 54 + pick(i + 5) * 46, 'rgba(255,255,255,0.92)', 'rgba(190,214,238,0.8)')
  }
  const foot = view.top + view.h
  peaks(ctx, view, camera, 0.92, foot - view.h * 0.2, view.h * 0.46, 250, '#a8c4e2', '#8fb0d6', '#f6fbff')
  peaks(ctx, view, camera, 0.8, foot - view.h * 0.1, view.h * 0.3, 190, '#c4d9ee', '#aac6e4', '#ffffff')
  // firs on the near slope
  const shift = camera.x * 0.35, y0 = foot - view.h * 0.05 - camera.y * 0.1
  for (let i = Math.floor((view.left + shift) / 58) - 1; i * 58 - shift < view.right + 60; i++) {
    const x = i * 58 - shift + pick(i) * 30, tall = 44 + pick(i + 13) * 44
    for (let k = 0; k < 3; k++) {
      const y = y0 - tall * (0.12 + k * 0.27), half = tall * (0.3 - k * 0.07)
      ctx.fillStyle = '#4c7d86'
      ctx.beginPath(); ctx.moveTo(x - half, y); ctx.lineTo(x, y - tall * 0.42); ctx.lineTo(x + half, y); ctx.fill()
      ctx.fillStyle = '#eef7ff'
      ctx.beginPath(); ctx.moveTo(x - half * 0.5, y - tall * 0.21); ctx.lineTo(x, y - tall * 0.42); ctx.lineTo(x + half * 0.5, y - tall * 0.21); ctx.lineTo(x, y - tall * 0.26); ctx.fill()
    }
  }
  const snow = ctx.createLinearGradient(0, y0 - 20, 0, Math.max(foot, y0 + 20))
  snow.addColorStop(0, '#f8fcff')
  snow.addColorStop(1, '#cfe1f3')
  ctx.fillStyle = snow
  ctx.beginPath()
  ctx.moveTo(view.left, foot + 2)
  for (let x = view.left; x <= view.right + 20; x += 20) ctx.lineTo(x, y0 - 6 - 8 * Math.sin((x + shift) / 90) - 4 * Math.sin((x + shift) / 37))
  ctx.lineTo(view.right + 20, foot + 2)
  ctx.fill()
  // falling snow
  ctx.fillStyle = 'rgba(255,255,255,0.9)'
  for (let i = 0; i < 60; i++) {
    const near = 0.4 + pick(i) * 0.6
    const x = view.left + wrap(pick(i + 100) * view.w - camera.x * near * 0.6 + Math.sin(time + i) * 8, view.w)
    ball(ctx, x, view.top + wrap(pick(i + 200) * view.h - camera.y * near * 0.6 + time * 34 * near, view.h), 1 + near * 1.5)
  }
}

const follow = (ctx, pts, dy) => {
  ctx.moveTo(pts[0].x, pts[0].y + dy)
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], n = pts[i + 1]
    ctx.quadraticCurveTo(p.x, p.y + dy, (p.x + n.x) / 2, (p.y + n.y) / 2 + dy)
  }
  ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y + dy)
}

export function drawTracks(ctx, tracks, stroke) {
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const lines = tracks.filter((t) => t.pts.length > 1)
  for (const [color, wide, dy] of [['rgba(40,78,124,0.22)', 12, 5], ['#2c4f7c', 8, 0], ['#ffffff', 4, -2]]) {
    ctx.strokeStyle = color
    ctx.lineWidth = wide
    ctx.beginPath()
    lines.forEach((t) => follow(ctx, t.pts, dy))
    ctx.stroke()
  }
  if (!stroke || stroke.pts.length < 2) return
  for (const [color, wide] of [['#be185d', 8], ['#ff9ecb', 4]]) {
    ctx.strokeStyle = color
    ctx.lineWidth = wide
    ctx.beginPath(); follow(ctx, stroke.pts, 0); ctx.stroke()
  }
}

export function drawFlag(ctx, x, y, time) {
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#5b3a1e'
  ctx.lineWidth = 4
  ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x, y - 44); ctx.stroke()
  const wave = Math.sin(time * 4) * 3
  ctx.fillStyle = '#ef4444'
  ctx.beginPath(); ctx.moveTo(x + 1, y - 44); ctx.quadraticCurveTo(x + 14, y - 48 + wave, x + 30, y - 38 + wave); ctx.quadraticCurveTo(x + 14, y - 32 + wave, x + 1, y - 26); ctx.fill()
  ctx.fillStyle = '#ffd166'
  ball(ctx, x, y - 46, 3)
}

export function drawRider(ctx, sd, sledLength) {
  const mx = (sd.backX + sd.frontX) / 2, my = (sd.backY + sd.frontY) / 2
  const tilt = Math.atan2(sd.frontY - sd.backY, sd.frontX - sd.backX), half = sledLength / 2
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.save()
  ctx.translate(mx, my)
  ctx.rotate(tilt)
  ctx.strokeStyle = '#c53030'
  ctx.lineWidth = 3
  ctx.beginPath(); ctx.moveTo(-half - 5, 4); ctx.lineTo(half + 3, 4); ctx.quadraticCurveTo(half + 12, 4, half + 9, -7); ctx.stroke()
  ctx.strokeStyle = '#7b4a22'
  ctx.lineWidth = 2.4
  ctx.beginPath(); ctx.moveTo(-half + 3, 3); ctx.lineTo(-half + 3, -4); ctx.moveTo(half - 4, 3); ctx.lineTo(half - 4, -4); ctx.stroke()
  ctx.strokeStyle = '#c98b4a'
  ctx.lineWidth = 4.5
  ctx.beginPath(); ctx.moveTo(-half - 3, -5); ctx.lineTo(half + 3, -5); ctx.stroke()
  // the legs stretch along the sled
  ctx.strokeStyle = '#2f4a6d'
  ctx.lineWidth = 6
  ctx.beginPath(); ctx.moveTo(-5, -9); ctx.lineTo(half - 3, -10); ctx.stroke()
  ctx.fillStyle = '#3b2314'
  ctx.beginPath(); ctx.roundRect(half - 5, -16, 6, 11, 2.5); ctx.fill()
  ctx.restore()
  const hx = sd.headX, hy = sd.headY
  const sx = mx - Math.cos(tilt) * 5 + Math.sin(tilt) * 9, sy = my - Math.sin(tilt) * 5 - Math.cos(tilt) * 9
  ctx.strokeStyle = '#1f7a8c'
  ctx.lineWidth = 11
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (hx - sx) * 0.5, sy + (hy - sy) * 0.5); ctx.stroke()
  const swing = Math.sin(sd.armSwing) * 5
  const ax = sx + (hx - sx) * 0.5, ay = sy + (hy - sy) * 0.5
  ctx.strokeStyle = '#2a9db3'
  ctx.lineWidth = 4.5
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + Math.cos(tilt) * 13, ay + Math.sin(tilt) * 13 + swing); ctx.stroke()
  ctx.fillStyle = '#ffd166'
  ball(ctx, ax + Math.cos(tilt) * 14, ay + Math.sin(tilt) * 14 + swing, 2.8)
  ctx.save()
  ctx.translate(hx, hy)
  ctx.rotate(tilt * 0.6)
  ctx.strokeStyle = '#ffd166'
  ctx.lineWidth = 5
  ctx.beginPath(); ctx.moveTo(-6, 8); ctx.lineTo(5, 8); ctx.moveTo(-6, 8); ctx.lineTo(-17, 6 + swing * 0.8); ctx.stroke()
  ctx.fillStyle = '#ffd9b5'
  ball(ctx, 0, 0, 9)
  ctx.fillStyle = '#e23d3d'
  ctx.beginPath(); ctx.arc(0, -1, 9.6, Math.PI, 0); ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.beginPath(); ctx.roundRect(-10.5, -4, 21, 4.4, 2.2); ctx.fill()
  ball(ctx, -3, -12, 3.6)
  ctx.fillStyle = '#1c1917'
  ball(ctx, 5, 2.6, 1.4)
  ctx.restore()
}
