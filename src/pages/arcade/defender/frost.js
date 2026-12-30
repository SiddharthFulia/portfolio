// How things end up here: they burst like glass, and frost grows where they
// were. The splinters fall into the snow.
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const any = (a) => (Math.random() - 0.5) * 2 * a, MOST = 220

// A star of ice with side branches; `t` from 0 to 1. Drawn around 0,0.
function star(ctx, r, t, color) {
  const out = 1 - (1 - t) ** 3
  ctx.lineCap = 'round'
  for (const [w, c, a] of [[r * 0.055, color, 0.5], [r * 0.02 + 0.8, '#ffffff', 1]]) {
    ctx.strokeStyle = c; ctx.lineWidth = w * (1 - t * 0.6); ctx.globalAlpha = a * (1 - t) ** 0.8
    ctx.beginPath()
    for (let i = 0; i < 6; i++) {
      const cos = Math.cos((i * Math.PI) / 3 + 0.3), sin = Math.sin((i * Math.PI) / 3 + 0.3), long = r * out
      ctx.moveTo(cos * long * 0.12, sin * long * 0.12); ctx.lineTo(cos * long, sin * long)
      for (const at of [0.4, 0.62, 0.82]) for (const s of [-1, 1]) { const b = long * (1.02 - at) * 0.55, ang = (i * Math.PI) / 3 + 0.3 + s * 0.95; ctx.moveTo(cos * long * at, sin * long * at); ctx.lineTo(cos * long * at + Math.cos(ang) * b, sin * long * at + Math.sin(ang) * b) }
    }
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}

// Everything keeps its place on the land; `X` turns it into the picture.
export default function makeFrost(floor) {
  const bits = [], stars = []
  return {
    get busy() { return bits.length > 0 || stars.length > 0 },
    clear() { bits.length = stars.length = 0 },
    burst(x, y, n, colors, { vx = 0, vy = 0, speed = 3.4, size = 7 } = {}) {
      if (calm.matches) return
      for (let i = 0; i < n && bits.length < MOST; i++) { const a = Math.random() * 7, v = speed * (0.3 + Math.random()); bits.push({ x, y, vx: vx + Math.cos(a) * v, vy: vy + Math.sin(a) * v - 1, a: any(3), va: any(0.3), s: size * (0.4 + Math.random() * 0.9), long: 1.3 + Math.random() * 1.7, c: colors[i % colors.length], t: Math.random() * 6, life: 70 + Math.random() * 40 }) }
    },
    star(x, y, r, color, life = 34) { stars.push({ x, y, r, color, life, t: 0 }) },
    move(n) {
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i]
        b.t += n; b.vy += 0.11 * n; b.vx *= 0.985 ** n; b.x += b.vx * n; b.y += b.vy * n; b.a += b.va * n
        if (b.t > b.life || b.y > floor + 6) { bits[i] = bits[bits.length - 1]; bits.pop() }
      }
      for (let i = stars.length - 1; i >= 0; i--) if ((stars[i].t += n) > stars[i].life) { stars[i] = stars[stars.length - 1]; stars.pop() }
    },
    draw(ctx, X) {
      for (const s of stars) { ctx.save(); ctx.translate(X(s.x), s.y); star(ctx, s.r, s.t / s.life, s.color); ctx.restore() }
      for (const b of bits) {
        // A splinter flashes white whenever it turns to the light.
        const shine = Math.abs(Math.sin(b.a * 2.3)) > 0.9
        ctx.save(); ctx.globalAlpha = Math.min(1, ((b.life - b.t) / b.life) * 2.2); ctx.translate(X(b.x), b.y); ctx.rotate(b.a); ctx.scale(1, 0.4 + 0.6 * Math.abs(Math.cos(b.a * 1.7)))
        ctx.fillStyle = shine ? '#ffffff' : b.c; ctx.beginPath(); ctx.moveTo(-b.s * b.long * 0.5, b.s * 0.3); ctx.lineTo(b.s * b.long * 0.6, 0); ctx.lineTo(-b.s * 0.1, -b.s * 0.55); ctx.closePath(); ctx.fill(); ctx.restore()
      }
      ctx.globalAlpha = 1
    },
  }
}
