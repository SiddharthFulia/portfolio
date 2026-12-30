// The climber: a mountain goat kid with a bell. Head, ears, tail and bell
// follow a little later than the body, and its hooves take the wall first.
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const INK = '#3a2233', FUR = '#e79f5b', DARK = '#c27a3e', CREAM = '#fff3df', SOCK = '#5b3a45'

// Hooves from the ground up, seen from the side, facing right: two behind, two in front.
const POSES = {
  stand: { pitch: 0,     feet: [[-10, 0], [-14, 0], [11, 0], [7, 0]] },
  up:    { pitch: -0.5,  feet: [[-23, 3], [-19, 6], [15, -13], [9, -9]] },
  over:  { pitch: 0,     feet: [[-17, -5], [-12, -4], [17, -5], [12, -3]] },
  down:  { pitch: 0.3,   feet: [[-18, -9], [-14, -7], [17, 1], [12, 4]] },
  wall:  { pitch: 0,     feet: [[-9, 1], [-13, 1], [11, 1], [7, 1]] },
  sit:   { pitch: -0.62, feet: [[1, 0], [-3, 1], [13, 0], [9, 0]] },
}

export function makeKid() {
  const r = { t: 0, face: 1, tall: 0, vt: 0, pitch: 0, feet: POSES.stand.feet.map((f) => [...f]), ear: 0, ve: 0, bell: 0, vb: 0, step: 0, blink: 90, glad: 0, kick: 99, side: 1, crouch: 0 }
  return Object.assign(r, {
    land(hard) { if (!calm.matches) { r.vt = -0.11 * hard; r.ve += 0.16 * hard } r.vb += 0.12 * hard },
    push(side) { r.kick = 0; r.side = side; r.vb -= 0.3 * side; if (!calm.matches) r.ve -= 0.2 },
    move(n, vx, vy, dir, mode) {
      r.t += n; r.kick += n
      r.glad = Math.max(0, r.glad - n)
      const wall = mode === 'air' && r.kick < 8, runs = mode === 'floor' && Math.abs(vx) > 40
      const pose = POSES[wall ? 'wall' : mode === 'air' ? (vy < -260 ? 'up' : vy < 160 ? 'over' : 'down') : mode === 'sit' ? 'sit' : 'stand']
      const soft = 1 - (wall ? 0.35 : 0.72) ** n
      if (runs) r.step += vx * dir * 0.0011 * n
      pose.feet.forEach(([x, y], i) => {
        const a = r.step * 6.28 + [0, 0.9, 3.4, 4.2][i], f = r.feet[i]
        f[0] += (x + (runs ? Math.cos(a) * 9 : 0) - f[0]) * soft
        f[1] += (y - (runs ? Math.max(0, Math.sin(a)) * 8 : 0) - f[1]) * soft
      })
      r.pitch += (pose.pitch + (runs ? Math.sin(r.step * 6.28) * 0.1 : 0) - r.pitch) * soft
      r.crouch += ((wall ? 1 : 0) - r.crouch) * (1 - 0.5 ** n)
      const stretch = mode === 'air' ? Math.max(-0.03, Math.min(0.12, -vy / 6500)) : 0
      r.vt = (r.vt - (r.tall - stretch) * 0.2 * n) * 0.78 ** n; r.tall += r.vt * n
      r.ve = (r.ve + (Math.max(-1, Math.min(1.2, vy / 560)) - r.ear) * 0.1 * n) * 0.8 ** n; r.ear += r.ve * n
      r.vb = (r.vb - (r.bell + vx / 900 * dir) * 0.09 * n) * 0.93 ** n; r.bell += r.vb * n
      r.face += ((wall ? r.side : dir) - r.face) * (1 - (wall ? 0.3 : 0.62) ** n)
      if (r.t > r.blink + 7) r.blink = r.t + 70 + Math.random() * 160
    },
  })
}

const line = (g, color, wide, ...p) => { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); g.moveTo(p[0], p[1]); if (p.length === 6) g.quadraticCurveTo(p[2], p[3], p[4], p[5]); else g.lineTo(p[2], p[3]); g.stroke() }

function leg(g, hip, foot, back, far) {
  const mx = (hip[0] + foot[0]) / 2 + (back ? -3.4 : 1.6), my = (hip[1] + foot[1]) / 2 + 0.5
  line(g, INK, 7.6, ...hip, mx, my, ...foot)
  line(g, far ? DARK : FUR, 4.2, ...hip, mx, my, foot[0], foot[1] - 1)
  const at = Math.atan2(foot[1] - my, foot[0] - mx) - Math.PI / 2
  g.save(); g.translate(...foot); g.rotate(at * 0.7)
  g.fillStyle = INK; g.beginPath(); g.roundRect(-4.4, -5.6, 9.6, 6.8, 2.6); g.fill()
  g.fillStyle = far ? '#4a2f3b' : SOCK; g.beginPath(); g.roundRect(-2.8, -4.4, 6, 3.6, 1.4); g.fill()
  g.restore()
}

function ear(g, x, y, a, far) {
  g.save(); g.translate(x, y); g.rotate(a)
  g.fillStyle = far ? DARK : FUR; g.strokeStyle = INK; g.lineWidth = 1.7
  g.beginPath(); g.moveTo(1, -2.6); g.quadraticCurveTo(-8, -6.4, -14, -0.6); g.quadraticCurveTo(-8, 4.4, 1, 3); g.closePath(); g.fill(); g.stroke()
  if (!far) { g.fillStyle = '#f7b7a8'; g.beginPath(); g.ellipse(-6.4, -0.4, 4.4, 1.7, 0, 0, 7); g.fill() }
  g.restore()
}
function horn(g, x, y, far) {
  g.save(); g.translate(x, y)
  const p = new Path2D('M-3 1.5 C-3.6 -5 -6.6 -9.6 -12.4 -11.6 C-6 -13.6 2.6 -9 3.4 0.6 Z')
  g.fillStyle = far ? '#8d6246' : '#c99a68'; g.strokeStyle = INK; g.lineWidth = 1.7; g.fill(p); g.stroke(p)
  if (!far) { g.strokeStyle = 'rgba(90,50,40,0.75)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-3, -2.6); g.lineTo(2.6, -3.6); g.moveTo(-5, -6.6); g.lineTo(-0.6, -8.6); g.stroke() }
  g.restore()
}

function head(g, r, look) {
  const { mood, vy } = look, still = calm.matches, e = still ? 0 : r.ear
  ear(g, -1, -4, 0.45 - e * 0.95, true)
  horn(g, 3.4, -9.6, true)
  const skull = new Path2D('M-2 -11.6 C6 -13.6 12.6 -9 13 -3 C18.6 -2 20.4 3.4 18 7.4 C15.6 11 9.6 11.6 5 10.8 C-3 11.4 -10.8 7.6 -11.2 -0.6 C-11.4 -6.6 -7.4 -10.6 -2 -11.6 Z')
  // a little beard
  g.fillStyle = CREAM; g.strokeStyle = INK; g.lineWidth = 1.7
  g.beginPath(); g.moveTo(6, 9); g.quadraticCurveTo(6 - e * 2, 15, 9 - e * 5, 18 - Math.abs(e) * 3); g.quadraticCurveTo(12, 14, 12.4, 9.6); g.fill(); g.stroke()
  g.fillStyle = CREAM; g.fill(skull)
  g.save(); g.clip(skull)
  g.fillStyle = FUR; g.beginPath(); g.moveTo(-14, -14); g.lineTo(3, -14); g.quadraticCurveTo(1, -4, -3, 1); g.quadraticCurveTo(-7, 6, -13, 8); g.fill()
  g.fillStyle = 'rgba(150,80,90,0.16)'; g.beginPath(); g.ellipse(3, 12.5, 15, 5, 0, 0, 7); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(6, -9.6, 5, 1.8, 0.2, 0, 7); g.fill()
  g.restore()
  g.strokeStyle = INK; g.lineWidth = 2; g.stroke(skull)
  horn(g, -2.6, -9.4, false)
  ear(g, -7.4, -3.6, 0.1 - e * 0.95, false)

  const shut = mood === 'ease' || mood === 'push' || r.glad > 0 || r.t > r.blink, wide = mood === 'fear' || mood === 'hot'
  g.strokeStyle = g.fillStyle = INK
  for (const [x, w] of [[1.6, 3.5], [9.6, 2.8]]) {
    if (shut) {
      g.lineWidth = 2.1; g.beginPath()
      if (mood === 'push') { g.moveTo(x - w, -4); g.lineTo(x + w * 0.5, -1.6); g.lineTo(x - w, 0.6) } else if (r.glad) g.arc(x, -0.6, w * 0.95, Math.PI * 1.1, Math.PI * 1.9)
      else g.arc(x, -3, w * 0.95, Math.PI * 0.1, Math.PI * 0.9)
      g.stroke(); continue
    }
    g.fillStyle = '#ffffff'; g.lineWidth = 1.3; g.beginPath(); g.ellipse(x, -2.2, w, wide ? 5.4 : 4.6, 0, 0, 7); g.fill(); g.stroke()
    const up = Math.max(-1.7, Math.min(1.9, vy / 260))
    g.fillStyle = '#2a1420'; g.beginPath(); g.ellipse(x + 0.7, -2 + up, wide ? 1.5 : 2.1, wide ? 1.7 : 2.7, 0, 0, 7); g.fill()
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + 1.3, -3.1 + up, 0.8, 0, 7); g.fill()
  }
  g.fillStyle = 'rgba(255,130,120,0.5)'; g.beginPath(); g.ellipse(-1, 4.6, 3, 1.8, 0, 0, 7); g.fill()
  g.fillStyle = '#d96b76'; g.beginPath(); g.ellipse(17.2, 1.8, 2.3, 1.8, 0.3, 0, 7); g.fill()
  g.strokeStyle = g.fillStyle = INK; g.lineWidth = 1.7; g.beginPath()
  if (wide) { g.ellipse(13, 6.8, 2.6, 3, 0, 0, 7); g.fill() } else if (r.glad || mood === 'ease') { g.arc(12.4, 4.8, 3.2, 0.1, Math.PI * 0.9); g.stroke() } else { g.moveTo(15.8, 5.6); g.quadraticCurveTo(13.4, 7.6, 10.6, 6.4); g.stroke() }
}

// x, y: between its hooves. mood: calm, fear, push, hot, ease. spin turns all of it.
export function drawKid(g, r, x, y, { vy = 0, mood = 'calm', spin = 0, size = 1.12 } = {}) {
  const still = calm.matches, tall = still ? 0 : Math.max(-0.32, Math.min(0.24, r.tall)), c = r.crouch
  g.save()
  g.translate(x, y - 19.6)
  g.scale(Math.abs(r.face) < 0.2 ? 0.2 * Math.sign(r.face || 1) : r.face, 1)
  g.rotate(spin - c * 1.42)
  g.scale(size * (1 - tall * 0.6 + c * 0.1), size * (1 + tall - c * 0.2))
  g.lineCap = g.lineJoin = 'round'
  const breath = still ? 0 : Math.sin(r.t * 0.07) * 0.35, cos = Math.cos(r.pitch), sin = Math.sin(r.pitch)
  const at = (px, py) => [px * cos - py * sin, px * sin + py * cos]
  const legs = [[[-8, 4], true, true], [[-10.4, 5], true, false], [[9.4, 4], false, true], [[6.4, 5], false, false]]
  const paw = (i) => leg(g, at(...legs[i][0]), [r.feet[i][0], 17 + r.feet[i][1]], legs[i][1], legs[i][2])
  paw(0); paw(2)

  g.save(); g.rotate(r.pitch)
  // tail
  const wag = still ? 0 : r.ear * 0.7 + (mood === 'hot' ? Math.sin(r.t * 0.9) * 0.5 : Math.sin(r.t * 0.13) * 0.12)
  g.save(); g.translate(-16, -4); g.rotate(-0.5 - wag)
  g.fillStyle = CREAM; g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.moveTo(2, -3.4); g.quadraticCurveTo(-7, -7, -10.4, -1.4); g.quadraticCurveTo(-5, 3.8, 2.4, 3.4); g.fill(); g.stroke()
  if (mood === 'hot') for (const [color, s] of [['#ff5a1f', 1], ['#ffb02e', 0.66], ['#fff3b0', 0.34]]) { const f = still ? 0 : Math.sin(r.t * 0.8 + s * 5) * 3; g.fillStyle = color; g.beginPath(); g.moveTo(-8 + 7 * s, 2 * s); g.quadraticCurveTo(-9, -15 * s, -14 - 15 * s, -11 * s + f); g.quadraticCurveTo(-13 - 3 * s, 1, -10 - 8 * s, 5 * s); g.quadraticCurveTo(-9, 7 * s, -8 + 7 * s, 2 * s); g.fill() }
  g.restore()
  // body: caramel on top, cream below, a woolly outline
  const body = new Path2D('M-11 -9.6 C-4 -12.8 7 -12.4 13 -9.4 C18 -6 17.6 3 12 7.4 C8 9.4 4.6 8 1.6 9.8 C-2.6 8.2 -5.4 10.4 -9 9 C-15 8.4 -19 3.6 -18 -2 C-17.4 -6.6 -14.6 -8.8 -11 -9.6 Z')
  g.fillStyle = FUR; g.fill(body)
  g.save(); g.clip(body)
  g.fillStyle = CREAM; g.beginPath(); g.ellipse(0, 11 - breath, 18, 7.4, 0, 0, 7); g.fill()
  g.fillStyle = 'rgba(255,238,200,0.5)'; g.beginPath(); g.ellipse(-2, -9.4, 11, 2.6, 0.04, 0, 7); g.fill()
  g.fillStyle = 'rgba(110,50,60,0.2)'; g.beginPath(); g.ellipse(-19, 3, 7, 12, 0, 0, 7); g.fill()
  g.restore()
  g.strokeStyle = INK; g.lineWidth = 2; g.stroke(body)
  g.restore()
  paw(1); paw(3)

  // neck, strap and bell
  const n = at(10, -7), h = at(15.4 + c * 2, -20 + breath)
  g.lineCap = 'butt'
  line(g, INK, 15, n[0] - 1, n[1] + 3, h[0] - 3, h[1] + 4); line(g, FUR, 11.4, n[0] - 1, n[1] + 3, h[0] - 3, h[1] + 4)
  g.lineCap = 'round'
  const sx = n[0] + (h[0] - n[0]) * 0.3, sy = n[1] + (h[1] - n[1]) * 0.3 + 2.4
  line(g, INK, 5, sx - 7, sy - 2, sx, sy + 3.4, sx + 7.4, sy + 1); line(g, '#e23d52', 2.8, sx - 6.6, sy - 2, sx, sy + 3.2, sx + 7, sy + 1)
  g.save(); g.translate(sx + 3, sy + 2.6); g.rotate(still ? 0 : Math.max(-1.1, Math.min(1.1, r.bell)))
  const brass = new Path2D('M-2 0 C-4.4 2 -3.8 5.6 -5.4 8.4 L5.4 8.4 C3.8 5.6 4.4 2 2 0 Z')
  g.fillStyle = INK; g.beginPath(); g.arc(0, 9.8, 2.2, 0, 7); g.fill()
  g.fillStyle = '#ffc93c'; g.strokeStyle = INK; g.lineWidth = 1.5; g.fill(brass); g.stroke(brass)
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(-1.9, 2.4, 1.3, 4.4)
  g.restore()

  g.save(); g.translate(...h); g.rotate(r.pitch * 0.35 + c * 0.55 + (mood === 'ease' ? -0.12 : 0))
  head(g, r, { mood: c > 0.5 ? 'push' : mood, vy })
  g.restore()
  g.restore()
}
