// How things end up here: they burst and leave a stain on the moss, pieces of
// shell and legs fly up and come down again, mushrooms go up in spores.
import { put } from '../../../components/arcade/sprite'
import { leaf } from './floor.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const some = (a) => (Math.random() - 0.5) * 2 * a, MOST = 130, STAINS = 26

export default function makeSplat() {
  const bits = [], stains = [], puffs = []
  const age = (list, n, move) => { for (let i = list.length - 1; i >= 0; i--) { const b = list[i]; b.t += n; if (b.t > b.life) { list[i] = list[list.length - 1]; list.pop() } else move?.(b) } }
  return {
    get busy() { return bits.length > 0 || puffs.length > 0 },
    clear() { bits.length = stains.length = puffs.length = 0 },
    stain(x, y, r, color) {
      if (stains.length >= STAINS) stains.shift()
      stains.push({ x, y, r, color, t: 0, life: 1500, drops: Array.from({ length: 9 }, (_, i) => { const a = i * 0.7 + some(0.4), d = i ? r * (0.6 + Math.random() * 1.2) : 0; return [Math.cos(a) * d, Math.sin(a) * d, i ? r * (0.12 + Math.random() * 0.3) : r * 0.62] }) })
    },
    // kind: shell, leg or leaf
    fling(x, y, n, kind, colors, { speed = 2.2, size = 5, high = 2.4 } = {}) {
      if (calm.matches) return
      for (let i = 0; i < n && bits.length < MOST; i++) { const a = Math.random() * 7, v = speed * (0.3 + Math.random()); bits.push({ x, y, z: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: high * (0.6 + Math.random() * 0.7), a: Math.random() * 7, va: some(0.32), size: size * (0.6 + Math.random() * 0.7), kind, c: colors[i % colors.length], t: 0, life: kind === 'leaf' ? 90 + Math.random() * 50 : 60 + Math.random() * 60 }) }
    },
    puff(x, y, n, r, venom = false) { for (let i = 0; i < n && puffs.length < 60; i++) puffs.push({ x: x + some(r * 0.4), y: y + some(r * 0.4), r: r * (0.6 + Math.random() * 0.6), vx: some(0.5), vy: some(0.4) - 0.25, venom, t: 0, life: 34 + Math.random() * 22 }) },
    move(n) {
      age(stains, n)
      age(puffs, n, (p) => { p.x += p.vx * n; p.y += p.vy * n })
      age(bits, n, (b) => {
        if (b.kind === 'leaf') { const turn = 0.05 * n, vx = b.vx; b.vx = vx * Math.cos(turn) - b.vy * Math.sin(turn); b.vy = vx * Math.sin(turn) + b.vy * Math.cos(turn) }
        b.x += b.vx * n; b.y += b.vy * n; b.z += b.vz * n; b.vz -= 0.12 * n; b.a += b.va * n
        if (b.z < 0) { b.z = 0; b.vz = b.vz < -0.8 ? -b.vz * 0.3 : 0; b.vx *= 0.55; b.vy *= 0.55; b.va *= 0.5 }
      })
    },
    drawStains(ctx) {
      for (const s of stains) {
        const grow = calm.matches ? 1 : Math.min(1, 0.35 + s.t / 9)
        ctx.globalAlpha = Math.min(0.85, ((s.life - s.t) / s.life) * 1.3); ctx.fillStyle = s.color
        ctx.beginPath(); for (const [x, y, r] of s.drops) { ctx.moveTo(s.x + x * grow + r, s.y + y * grow); ctx.ellipse(s.x + x * grow, s.y + y * grow, r * grow, r * grow * 0.86, 0, 0, 7) } ctx.fill()
        ctx.globalAlpha *= 0.55; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(s.x - s.r * 0.2, s.y - s.r * 0.24, s.r * 0.2, s.r * 0.1, -0.5, 0, 7); ctx.fill()
      }
      ctx.globalAlpha = 1
    },
    draw(ctx, art) {
      for (const p of puffs) { const q = p.t / p.life, r = (p.r * (0.5 + q)) / 28; ctx.save(); ctx.globalAlpha = (1 - q) * 0.8; ctx.translate(p.x, p.y); ctx.scale(r, r); put(ctx, p.venom ? art.venom : art.spores, 0, 0); ctx.restore() }
      for (const b of bits) {
        const k = 1 + b.z * 0.022, fade = Math.min(1, (b.life - b.t) / 16)
        ctx.globalAlpha = fade * 0.3; ctx.fillStyle = '#0c1204'; ctx.beginPath(); ctx.ellipse(b.x + 2 + b.z * 0.4, b.y + 3 + b.z * 0.5, b.size * 0.6, b.size * 0.4, 0, 0, 7); ctx.fill()
        ctx.save(); ctx.globalAlpha = fade; ctx.translate(b.x, b.y - b.z * 0.5); ctx.rotate(b.a); ctx.scale(k, k)
        if (b.kind === 'leaf') leaf(ctx, b.size * 2.4, b.c)
        else if (b.kind === 'leg') { ctx.lineCap = 'round'; for (const [w, c] of [[3.4, '#1a1008'], [1.7, b.c]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-b.size * 0.6, 1); ctx.lineTo(0, -1.4); ctx.lineTo(b.size * 0.6, 1.6); ctx.stroke() } } else { ctx.beginPath(); ctx.arc(0, 0, b.size, 0.2, 2.9); ctx.quadraticCurveTo(0, b.size * 0.4, b.size * 0.98, b.size * 0.2); ctx.fillStyle = b.c; ctx.fill(); ctx.strokeStyle = '#1a1008'; ctx.lineWidth = 1.2; ctx.stroke() }
        ctx.restore()
      }
      ctx.globalAlpha = 1
    },
  }
}
