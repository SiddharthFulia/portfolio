// The climber: a radish. Its leaves, its root and its legs follow a little
// later than it moves, which is what makes it look alive.
import { drawGift } from './plants.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const INK = '#5a1233', LEAF = '#17502f'

export function makeRadish() {
  const r = { tall: 0, vt: 0, hair: 0, vh: 0, lean: 0, face: 1, turn: 0, blink: 80, glad: 0, t: 0 }
  return Object.assign(r, {
    land(hard) { if (!calm.matches) { r.vt = -0.1 * hard; r.vh += 0.12 * hard } },
    move(n, vx, vy, dir) {
      r.t += n
      r.glad = Math.max(0, r.glad - n)
      const stretch = Math.max(-0.05, Math.min(0.16, -vy / 4200))
      r.vt = (r.vt - (r.tall - stretch) * 0.17 * n) * 0.79 ** n; r.tall += r.vt * n
      const to = Math.max(-1, Math.min(1.1, vy / 520)) // up in the wind when it falls, down when it rises
      r.vh = (r.vh + (to - r.hair) * 0.09 * n) * 0.8 ** n; r.hair += r.vh * n
      r.lean += (vx / 280 * 0.2 - r.lean) * (1 - 0.84 ** n)
      r.face += (dir - r.face) * (1 - 0.72 ** n)
      if (r.t > r.blink + 8) r.blink = r.t + 60 + Math.random() * 170
    },
  })
}

const leafAt = (ctx, a, long, wide, color) => {
  ctx.save(); ctx.rotate(a)
  ctx.fillStyle = color; ctx.strokeStyle = LEAF; ctx.lineWidth = 1.7
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-wide, -long * 0.35, -wide * 1.25, -long * 0.85, 0, -long); ctx.bezierCurveTo(wide * 1.25, -long * 0.85, wide, -long * 0.35, 0, 0); ctx.closePath(); ctx.fill(); ctx.stroke()
  ctx.strokeStyle = 'rgba(226,255,190,0.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, -long * 0.8); ctx.stroke()
  ctx.restore()
}

// mode: stand, jump, hit (tumbling), earth (stuck in the bed, only half of it is seen)
export function drawRadish(ctx, r, x, y, vy, { mode = 'jump', power = null, now = 0, spin = 0 } = {}) {
  const still = calm.matches, dizzy = mode === 'hit', fall = mode === 'jump' && vy > 380 && !power
  const breath = mode === 'stand' && !still ? Math.sin(r.t * 0.08) * 0.025 : 0, tall = still ? 0 : Math.max(-0.34, Math.min(0.3, r.tall + breath))
  ctx.save()
  ctx.translate(x, y + 7) // from the soles up, so that it squashes onto the leaf
  ctx.rotate(dizzy ? spin : r.lean)
  ctx.scale(1.2, 1.2)
  if (dizzy) ctx.translate(0, 18)
  ctx.lineCap = ctx.lineJoin = 'round'

  if (power === 'jetpack' || power === 'rocket') { ctx.save(); ctx.translate(-r.face * 16, -20); ctx.rotate(-r.face * 0.12); ctx.scale(1.12, 1.12); drawGift(ctx, power, now); ctx.restore() }

  // legs: long when it pushes off, tucked in at the top
  const legs = mode === 'earth' ? 0 : mode === 'stand' ? 7 : power ? 9 : Math.max(3, Math.min(12, 6 - vy / 85)), run = still ? 0 : dizzy ? Math.sin(r.t * 0.6) * 4 : power ? Math.sin(r.t * 0.35) * 3 : 0
  ctx.scale(1 - tall * 0.75, 1 + tall)
  if (legs) for (const dir of [-1, 1]) {
    const fx = dir * 6 + run * dir * 0.6, fy = mode === 'jump' ? -5 + Math.min(7, legs * 0.55) : 0
    ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(dir * 5, -10); ctx.quadraticCurveTo(dir * 8 + run, -6, fx, fy); ctx.stroke()
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(fx + r.face * 2.4, fy, 5, 2.7, 0, 0, 7); ctx.fill()
  }

  ctx.translate(0, -22)
  // the root, a small tail
  if (mode !== 'earth') { ctx.strokeStyle = '#fff1f1'; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.moveTo(0, 13); ctx.quadraticCurveTo(-r.face * 5, 20 - r.hair * 3, -r.face * (9 + r.hair * 3), 17 - r.hair * 7); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke() }

  // its leaves, blown by its own speed
  ctx.save(); ctx.translate(0, -13)
  const blow = still ? 0.1 : r.hair, sway = still ? 0 : Math.sin(r.t * 0.09) * 0.06
  leafAt(ctx, -0.95 + blow * 0.6 - r.face * 0.1 + sway, 21, 7, '#2f9a50')
  leafAt(ctx, 0.95 - blow * 0.6 - r.face * 0.1 + sway, 21, 7, '#2f9a50')
  leafAt(ctx, -r.face * (0.14 - blow * 0.06) + sway * 1.6, 25 + blow * 4, 7.6, '#5cc85f')
  ctx.restore()

  const body = new Path2D('M0 -16 C11 -16.5 17.5 -9 17 0 C16.6 9 9 15.5 0 16 C-9 15.5 -16.6 9 -17 0 C-17.5 -9 -11 -16.5 0 -16 Z')
  const c = ctx.createLinearGradient(0, -16, 0, 17)
  c.addColorStop(0, '#ff7694'); c.addColorStop(0.42, '#ee2f63'); c.addColorStop(0.66, '#d81d57'); c.addColorStop(0.8, '#ffc6cf'); c.addColorStop(1, '#fff6f3')
  ctx.fillStyle = c; ctx.fill(body)
  ctx.save(); ctx.clip(body)
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.ellipse(6, -11.5, 6.5, 2.8, 0.35, 0, 7); ctx.fill()
  ctx.fillStyle = 'rgba(110,10,60,0.2)'; ctx.beginPath(); ctx.ellipse(-19, 3, 9, 20, 0, 0, 7); ctx.fill()
  ctx.restore()
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(body)

  // face, a little to the side it goes
  const fx = r.face * 4.4
  if (dizzy) {
    ctx.lineWidth = 2.4; ctx.beginPath(); for (const e of [-6, 6]) { ctx.moveTo(fx + e - 3, -6); ctx.lineTo(fx + e + 3, 0); ctx.moveTo(fx + e + 3, -6); ctx.lineTo(fx + e - 3, 0) } ctx.stroke()
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(fx, 6, 3, 3.6, 0, 0, 7); ctx.fill()
  } else {
    const shut = r.glad > 0 || r.t > r.blink, up = mode === 'earth' ? 0 : fall ? 1.8 : -1.8
    for (const e of [-6, 6]) {
      const ex = fx + e
      if (shut) { ctx.lineWidth = 2.3; ctx.beginPath(); if (r.glad) ctx.arc(ex, -1, 3.6, Math.PI * 1.1, Math.PI * 1.9); else { ctx.moveTo(ex - 3.6, -3); ctx.lineTo(ex + 3.6, -3) } ctx.stroke(); continue }
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(ex, -3, 4.9, fall ? 6.2 : 5.5, 0, 0, 7); ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#2a0b22'; ctx.beginPath(); ctx.arc(ex + r.face * 1.2, -3 + up, fall ? 2.1 : 2.8, 0, 7); ctx.fill()
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex + r.face * 1.2 + 0.9, -4.1 + up, 1, 0, 7); ctx.fill()
    }
    ctx.fillStyle = 'rgba(255,190,190,0.75)'; for (const e of [-11, 11]) { ctx.beginPath(); ctx.ellipse(fx + e, 3, 2.4, 1.5, 0, 0, 7); ctx.fill() }
    ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = 1.9
    ctx.beginPath()
    if (fall) { ctx.ellipse(fx, 6.4, 2.6, 3.2, 0, 0, 7); ctx.fill() } else if (r.glad || power) { ctx.arc(fx, 4, 3.8, 0, Math.PI); ctx.fill() } else { ctx.arc(fx, 3.4, 3, 0.35, Math.PI - 0.35); ctx.stroke() }
  }
  // arms: up in the air when it falls
  if (mode !== 'earth') { ctx.strokeStyle = INK; ctx.lineWidth = 3; for (const dir of [-1, 1]) { const a = still ? 0.2 : dizzy ? Math.sin(r.t * 0.5 + dir) : fall || power ? -0.95 + Math.sin(r.t * 0.5) * 0.25 : 0.5 - r.hair * 0.9; ctx.beginPath(); ctx.moveTo(dir * 15, 3); ctx.quadraticCurveTo(dir * 20, 4 + a * 4, dir * 22.5, 3 + a * 9); ctx.stroke() } }
  ctx.restore()
}
