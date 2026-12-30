// The bird: a small round kingfisher. `makeBird()` keeps what the rules do not
// know: how it stretches, leans, blinks and where it looks.
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const INK = '#10213f'

export function makeBird() {
  const b = { lean: 0, tall: 0, vt: 0, beat: 99, blink: 90, glad: 0, look: 0, spin: 0, t: 0 }
  return Object.assign(b, {
    flap() { b.beat = 0; if (!calm.matches) b.vt = 0.085 },
    squash(by) { if (!calm.matches) b.vt = -by },
    // n in frames of 1/60; `vy` its speed, `to` the height it looks at.
    move(n, vy, to, mode) {
      b.t += n; b.beat += n
      b.glad = Math.max(0, b.glad - n)
      b.vt = (b.vt - b.tall * 0.16 * n) * 0.8 ** n
      b.tall += b.vt * n
      const lean = mode === 'fly' ? Math.max(-0.42, Math.min(1.05, vy * 0.0019)) : 0
      b.lean += (lean - b.lean) * (1 - 0.78 ** n)
      b.look += (Math.max(-1, Math.min(1, to / 90)) - b.look) * (1 - 0.86 ** n)
      if (b.t > b.blink + 8) b.blink = b.t + 70 + Math.random() * 190
    },
  })
}

// How far the wing is up (1) or down (-1), `t` frames after a flap.
const wingAt = (t, vy) => {
  if (t < 5) return 1 - (t / 5) * 2.1
  if (t < 15) return -1.1 + ((t - 5) / 10) * 1.5
  return vy > 260 ? 0.75 + Math.sin(t * 0.9) * 0.2 : 0.4 + Math.sin(t * 0.32) * 0.28 // it lets itself fall, or glides
}

const shape = (ctx, fill, line = 1.7) => { ctx.fillStyle = fill; ctx.fill(); if (line) { ctx.strokeStyle = INK; ctx.lineWidth = line; ctx.stroke() } }

function star(ctx, x, y, r) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) }
  ctx.closePath()
  shape(ctx, '#ffd75e', 1.1)
}

// mode: sit (on the post), fly, hit (falling), swim (dazed on the water)
export function drawBird(ctx, b, x, y, vy, mode) {
  const still = calm.matches, wide = mode === 'fly' && vy > 430, breath = mode === 'sit' || mode === 'swim' ? Math.sin(b.t * 0.07) * 0.02 : 0
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(mode === 'hit' ? b.spin : mode === 'swim' ? Math.sin(b.t * 0.06) * (still ? 0 : 0.09) - 0.08 : b.lean)
  const tall = still ? 0 : Math.max(-0.3, Math.min(0.3, b.tall + breath))
  ctx.scale(1.16 * (1 - tall * 0.8), 1.16 * (1 + tall))
  ctx.lineJoin = ctx.lineCap = 'round'

  if (mode === 'sit' || mode === 'hit') { // feet
    ctx.strokeStyle = '#e4502f'; ctx.lineWidth = 2.6
    const kick = mode === 'hit' ? Math.sin(b.t * 0.7) * 3 : 0
    for (const [fx, dir] of [[-3, 1], [5, -1]]) { ctx.beginPath(); ctx.moveTo(fx, 13); ctx.lineTo(fx + kick * dir, 18.5); ctx.lineTo(fx + 4 + kick * dir, 18.5); ctx.stroke() }
  }

  // tail, two feathers that lag behind
  const sway = mode === 'fly' ? -b.lean * 0.35 + b.tall * 1.6 : 0
  ctx.save(); ctx.translate(-14, 2); ctx.rotate(sway)
  ctx.beginPath(); ctx.moveTo(2, -4); ctx.lineTo(-17, -5); ctx.quadraticCurveTo(-20, -1, -16, 1); ctx.lineTo(1, 4); ctx.closePath(); shape(ctx, '#0b5c86')
  ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(-13, 3); ctx.quadraticCurveTo(-15, 7, -10, 8); ctx.lineTo(3, 6); ctx.closePath(); shape(ctx, '#127fa6')
  ctx.restore()

  // the wing on the far side
  const up = mode === 'sit' || mode === 'swim' ? null : mode === 'hit' ? 0.8 + Math.sin(b.t * 0.8) * 0.3 : wingAt(b.beat, vy)
  if (up !== null) {
    ctx.save(); ctx.translate(1, -6); ctx.rotate(-0.35 - up * 0.95)
    ctx.beginPath(); ctx.moveTo(4, 0); ctx.quadraticCurveTo(-8, -9, -22, -4); ctx.quadraticCurveTo(-14, 6, 3, 6); ctx.closePath(); shape(ctx, '#0a5679')
    ctx.restore()
  }

  // crest
  const ruffle = (mode === 'fly' ? Math.max(0, vy) / 1500 : 0) + (wide || mode === 'hit' ? 0.35 : 0)
  ctx.fillStyle = '#0f86ad'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6
  for (const [a, l] of [[-0.25, 13], [0.12, 15], [0.5, 12]]) {
    ctx.save(); ctx.translate(-3, -13); ctx.rotate(-Math.PI + 0.55 + a * (1 + ruffle) + ruffle * 0.5)
    ctx.beginPath(); ctx.moveTo(0, -3); ctx.quadraticCurveTo(l * 0.7, -3.4, l, 0); ctx.quadraticCurveTo(l * 0.6, 3, 0, 3); ctx.fill(); ctx.stroke()
    ctx.restore()
  }

  // body: back, then belly and throat inside the same outline
  const back = ctx.createLinearGradient(0, -18, 0, 16)
  back.addColorStop(0, '#46dccb'); back.addColorStop(0.5, '#14a3b8'); back.addColorStop(1, '#0a6c94')
  const body = new Path2D('M-17 2 C-18 -9 -8 -19 5 -18 C15 -17 20 -9 19 -1 C18 10 9 16 -1 16 C-10 16 -16 11 -17 2 Z')
  ctx.fillStyle = back; ctx.fill(body)
  ctx.save(); ctx.clip(body)
  const belly = ctx.createLinearGradient(0, -2, 0, 17)
  belly.addColorStop(0, '#ffc060'); belly.addColorStop(1, '#f0672f')
  ctx.fillStyle = belly
  ctx.beginPath(); ctx.moveTo(24, 0); ctx.quadraticCurveTo(9, 0, 1, 6); ctx.quadraticCurveTo(-7, 11, -16, 9); ctx.lineTo(-14, 22); ctx.lineTo(24, 22); ctx.fill()
  ctx.fillStyle = '#fff6e6'
  ctx.beginPath(); ctx.ellipse(16, 5, 8, 5, -0.2, 0, 7); ctx.fill()
  ctx.beginPath(); ctx.ellipse(-3, -2, 4.6, 2.8, 0.7, 0, 7); ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.28)' // light on the head
  ctx.beginPath(); ctx.ellipse(3, -14.5, 9, 2.8, 0.08, 0, 7); ctx.fill()
  ctx.restore()
  ctx.strokeStyle = INK; ctx.lineWidth = 1.9; ctx.stroke(body)

  // beak: a little open when it is frightened
  const open = wide || mode === 'hit' ? 0.2 : b.glad ? 0.12 : 0
  ctx.save(); ctx.translate(16, -3)
  ctx.save(); ctx.rotate(open); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, 1.4); ctx.lineTo(1, 4.6); ctx.closePath(); shape(ctx, '#f0672f', 1.5); ctx.restore()
  ctx.rotate(-open * 0.6); ctx.beginPath(); ctx.moveTo(-1, -4.4); ctx.quadraticCurveTo(9, -3.4, 21, 1.2); ctx.lineTo(0, 1.6); ctx.closePath(); shape(ctx, '#2b3d63', 1.5)
  ctx.restore()

  // eye
  const ex = 8.4, ey = -7
  ctx.strokeStyle = INK
  if (mode === 'hit' || (mode === 'swim' && b.t % 150 > 110)) {
    ctx.lineWidth = 2.4; ctx.beginPath()
    ctx.moveTo(ex - 3.6, ey - 3.6); ctx.lineTo(ex + 3.6, ey + 3.6); ctx.moveTo(ex + 3.6, ey - 3.6); ctx.lineTo(ex - 3.6, ey + 3.6); ctx.stroke()
  } else if (b.glad || (b.t > b.blink && mode !== 'swim')) {
    ctx.lineWidth = 2.4; ctx.beginPath()
    if (b.glad) ctx.arc(ex, ey + 2, 4.4, Math.PI * 1.1, Math.PI * 1.9); else { ctx.moveTo(ex - 4.4, ey + 0.5); ctx.lineTo(ex + 4.4, ey + 0.5) }
    ctx.stroke()
  } else {
    const r = wide ? 7 : 6.2
    ctx.beginPath(); ctx.arc(ex, ey, r, 0, 7); shape(ctx, '#ffffff', 1.6)
    ctx.fillStyle = INK
    ctx.beginPath(); ctx.arc(ex + 1.6, ey + b.look * 2.2, wide ? 2.6 : 3.5, 0, 7); ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath(); ctx.arc(ex + 2.8, ey + b.look * 2.2 - 1.5, 1.3, 0, 7); ctx.fill()
    if (mode === 'swim') { ctx.fillStyle = '#1a9cb4'; ctx.beginPath(); ctx.arc(ex, ey, r - 0.4, Math.PI * 1.02, Math.PI * 1.98); ctx.fill() } // a heavy lid
  }
  ctx.fillStyle = 'rgba(255,112,92,0.55)'
  ctx.beginPath(); ctx.ellipse(12, 1.4, 2.9, 1.8, 0, 0, 7); ctx.fill()

  // the wing on this side
  ctx.save()
  if (up === null) { // folded
    ctx.beginPath(); ctx.moveTo(1, -3); ctx.quadraticCurveTo(4, 6, -6, 9); ctx.quadraticCurveTo(-14, 10, -21, 6); ctx.quadraticCurveTo(-12, 0, 1, -3); ctx.closePath(); shape(ctx, '#0f86ad')
  } else {
    ctx.translate(-2, -1); ctx.rotate(-up * 1.05)
    ctx.beginPath(); ctx.moveTo(6, -2)
    ctx.quadraticCurveTo(-7, -11, -26, -6 - up * 2); ctx.quadraticCurveTo(-24, -1, -20, 0); ctx.quadraticCurveTo(-19, 4, -14, 4.6); ctx.quadraticCurveTo(-12, 8, -6, 7.6); ctx.quadraticCurveTo(3, 8, 6, -2)
    ctx.closePath(); shape(ctx, '#0f86ad')
    ctx.strokeStyle = 'rgba(160,240,240,0.75)'; ctx.lineWidth = 1.4
    ctx.beginPath(); ctx.moveTo(1, -3); ctx.quadraticCurveTo(-8, -7, -19, -4); ctx.moveTo(1, 1); ctx.quadraticCurveTo(-6, 0, -14, 0.6); ctx.stroke()
  }
  ctx.restore()
  ctx.restore()

  if (mode === 'swim') for (let i = 0; i < 3; i++) {
    const a = (still ? 0 : b.t * 0.06) + i * 2.09
    if (Math.sin(a) > -0.9) star(ctx, x + 6 + Math.cos(a) * 24, y - 32 + Math.sin(a) * 6, 4.4 + Math.sin(a))
  }
}

// A feather that came loose: it falls slowly and swings.
const TINTS = ['#14a3b8', '#46dccb', '#f58a3c', '#0f86ad']
export const makeFeathers = () => {
  let list = []
  return {
    clear() { list = [] },
    add(x, y, n, hard = 1) { if (!calm.matches) for (let i = 0; i < n; i++) list.push({ x, y, vx: (Math.random() - 0.62) * 5 * hard, vy: -(0.6 + Math.random() * 2.6) * hard, a: Math.random() * 6, t: 0, p: Math.random() * 6, color: TINTS[i % 4], life: 90 + Math.random() * 60 }) },
    move(n, drift) {
      for (const f of list) { f.t += n; f.vx *= 0.94 ** n; f.vy += (0.75 - f.vy) * 0.045 * n; f.x += (f.vx + Math.sin(f.t * 0.09 + f.p) * 0.7 - drift) * n; f.y += f.vy * n; f.a = Math.sin(f.t * 0.09 + f.p) * 0.8 }
      list = list.filter((f) => f.t < f.life)
    },
    draw(ctx) {
      for (const f of list) {
        ctx.save(); ctx.globalAlpha = Math.min(1, (f.life - f.t) / 25); ctx.translate(f.x, f.y); ctx.rotate(f.a)
        ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(0, -4.4, 7, 0); ctx.quadraticCurveTo(0, 3.6, -6, 0); shape(ctx, f.color, 1)
        ctx.restore()
      }
    },
  }
}
