// How a hit feels: sparks, a ring, a short word, a knock of the picture, and a
// blink of standing still. For games on a canvas, in the units of the game.
//
//   const feel = makeFeel()                        once per game, in a ref
//   for (let n = feel.steps(steps(now)); n > 0; n--) step()     (fixedSteps.js)
//   feel.before(ctx, view)   … draw the world …   feel.after(ctx)
//
//   feel.sparks(x, y, { color, n, speed, size, fall, life, dir, wide })
//   feel.ring(x, y, { color, r })       feel.say(x, y, '+50', { color, size })
//   feel.knock(2)                       1 a tap, 3 a bang
//   feel.hold(50)                       ms in which the world stands still
//   feel.clear()                        with a new round
//   feel.busy                           something still moves, for games that
//                                       draw only when there is something new
//
// Asked for less motion, it does not knock, hold or scatter: rings and words stay.
import { say as write } from './canvasArt'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const MOST = 220

export default function makeFeel() {
  const bits = [], rings = [], words = []
  let shake = 0, held = 0, seen = 0, slow = 0, seed = 1
  const any = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

  const move = (n) => {
    for (const list of [bits, rings, words]) {
      for (let i = list.length - 1; i >= 0; i--) {
        const b = list[i]
        b.t += n
        if (b.t >= b.life) { list[i] = list[list.length - 1]; list.pop(); continue }
        if (list === bits) { b.x += b.vx * n; b.y += b.vy * n; b.vx *= 0.97 ** n; b.vy = b.vy * 0.97 ** n + b.fall * n }
      }
    }
    shake = shake < 0.05 ? 0 : shake * 0.86 ** n
  }

  return {
    get busy() { return bits.length > 0 || rings.length > 0 || words.length > 0 || shake > 0 },
    clear() { bits.length = rings.length = words.length = 0; shake = held = 0 },

    steps(n) {
      const now = performance.now(), took = now - seen
      seen = now
      // Frames that come late three seconds long: fewer sparks from then on.
      if (took < 250) slow = Math.max(0, Math.min(180, slow + (took > 24 ? 1 : -1)))
      if (n > 0) move(n)
      return now < held ? 0 : n
    },

    sparks(x, y, { color = '#ffffff', n = 12, speed = 2.6, size = 2.4, fall = 0.06, life = 34, dir, wide = Math.PI } = {}) {
      const many = calm.matches ? 0 : Math.min(Math.ceil(slow > 120 ? n / 3 : n), MOST - bits.length)
      for (let i = 0; i < many; i++) {
        const a = dir === undefined ? any() * Math.PI * 2 : dir + (any() - 0.5) * wide, v = speed * (0.35 + any() * 0.9)
        bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, fall, size: size * (0.6 + any() * 0.8), life: life * (0.6 + any() * 0.7), t: 0, color: Array.isArray(color) ? color[i % color.length] : color })
      }
    },
    ring(x, y, { color = '#ffffff', r = 36, life = 22, width = 3 } = {}) { if (rings.length < 24) rings.push({ x, y, r, life, width, color, t: 0 }) },
    say(x, y, text, { color = '#ffffff', size = 16, life = 48 } = {}) { if (words.length < 16) words.push({ x, y, text, color, size, life, t: 0 }) },
    knock(power = 1) { if (!calm.matches) shake = Math.min(4, Math.max(shake, power)) },
    hold(ms = 45) { if (!calm.matches) held = Math.max(held, performance.now() + Math.min(ms, 120)) },

    before(ctx, view) {
      ctx.save()
      if (!shake) return
      const far = shake * 2.4 * (view?.dot ?? 1)
      ctx.translate((any() - 0.5) * 2 * far, (any() - 0.5) * 2 * far)
    },
    after(ctx) {
      for (const b of bits) {
        const left = 1 - b.t / b.life, s = b.size * (0.35 + left * 0.65)
        ctx.globalAlpha = Math.min(1, left * 1.8)
        ctx.fillStyle = b.color
        // A streak along its way while it is fast, a dot when it slows down.
        const far = Math.hypot(b.vx, b.vy)
        if (far > 1.2) {
          ctx.strokeStyle = b.color
          ctx.lineWidth = s
          ctx.lineCap = 'round'
          ctx.beginPath(); ctx.moveTo(b.x - b.vx * 1.6, b.y - b.vy * 1.6); ctx.lineTo(b.x, b.y); ctx.stroke()
        } else { ctx.beginPath(); ctx.arc(b.x, b.y, s / 2, 0, 7); ctx.fill() }
      }
      for (const o of rings) {
        const t = o.t / o.life
        ctx.globalAlpha = (1 - t) * 0.9
        ctx.strokeStyle = o.color
        ctx.lineWidth = o.width * (1 - t) + 0.4
        ctx.beginPath(); ctx.arc(o.x, o.y, o.r * (1 - (1 - t) ** 3), 0, Math.PI * 2); ctx.stroke()
      }
      for (const w of words) {
        const t = w.t / w.life
        ctx.globalAlpha = t < 0.7 ? 1 : (1 - t) / 0.3
        write(ctx, w.text, w.x, w.y - (calm.matches ? 0 : (1 - (1 - t) ** 2) * w.size * 1.8), w.color, w.size * (t < 0.12 && !calm.matches ? 0.7 + t * 2.5 : 1), 800)
      }
      ctx.globalAlpha = 1
      ctx.restore()
    },
  }
}
