// The same light on a plain canvas, for browsers without WebGL 2. Same words as light.js.
import { BOLT, VEIN } from './looks'

const css = (c, a) => `rgb(${c.map((v) => Math.round(255 * Math.min(1, v) ** (1 / 2.2))).join(' ')} / ${a})`
const jag = (i, seed) => { const n = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return (n - Math.floor(n)) * 2 - 1 }

export function openPlain(canvas) {
  const c = canvas.getContext('2d', { alpha: false })
  let box = { w: 1, h: 1, sharp: 1 }, source = null, taken = -1
  const glow = new Map()                     // a soft point per colour, painted once
  const soft = (color) => {
    const key = color.join()
    if (!glow.has(key)) {
      const s = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), g = s.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
      r.addColorStop(0, 'rgb(255 255 255 / 1)'); r.addColorStop(0.09, css(color, 0.9)); r.addColorStop(0.35, css(color, 0.22)); r.addColorStop(1, css(color, 0))
      g.fillStyle = r; g.fillRect(0, 0, 128, 128)
      glow.set(key, s)
    }
    return glow.get(key)
  }
  const orb = (x, y, r, color, a) => { c.globalAlpha = Math.min(1, a); c.drawImage(soft(color), x - r, y - r, r * 2, r * 2) }

  function thread(b, s, color, time, step) {
    const path = new Path2D(), n = 26
    for (let i = 0; i <= n; i++) {
      const t = i / n, o = 1 - t, free = Math.min(1, 5 * t * o)
      const x = o ** 3 * b.a.x + 3 * o * o * t * b.ca.x + 3 * o * t * t * b.cb.x + t ** 3 * b.b.x
      const y = o ** 3 * b.a.y + 3 * o * o * t * b.ca.y + 3 * o * t * t * b.cb.y + t ** 3 * b.b.y
      const go = time * s.speed
      const wave = s.kind === BOLT ? jag(i, s.seed + Math.floor(go * 4)) : Math.sin(t * s.freq * 6.28 + go + s.seed) * 0.7 + Math.sin(t * 13.7 - go * 1.7 + s.seed * 2) * 0.3
      const k = (s.amp * wave * free) / (b.long || 1)
      path[i ? 'lineTo' : 'moveTo'](x - (b.b.y - b.a.y) * k, y + (b.b.x - b.a.x) * k)
    }
    for (const [w, a, col] of [[s.halo * 3.4, 0.1 * s.gain, color], [s.halo * 1.3, 0.3 * s.gain, color], [s.core * 2, Math.min(1, 0.35 + s.white * 0.4), [1, 1, 1]]].slice(step)) { c.lineWidth = w; c.strokeStyle = css(col, Math.min(1, a * b.power)); c.stroke(path) }
  }

  return {
    kind: 'plain',
    size(w, h, sharp) { box = { w, h, sharp: Math.min(1, sharp) }; canvas.width = Math.round(w * box.sharp); canvas.height = Math.round(h * box.sharp) },
    keep(from, t) { source = from; taken = t },
    kept: () => (taken >= 0 ? [taken] : []),
    forget() { source = null; taken = -1 },
    draw(scene, { look, dust, veins = [], rect, mirrored, dark, lift = 1, time }) {
      c.setTransform(box.sharp, 0, 0, box.sharp, 0, 0)
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1
      c.fillStyle = '#07070c'; c.fillRect(0, 0, box.w, box.h)
      if (source && rect.w) {
        c.save()
        if (mirrored) { c.translate(rect.x * 2 + rect.w, 0); c.scale(-1, 1) }
        c.globalAlpha = Math.min(1, Math.sqrt(dark) + 0.06)
        try {
          c.drawImage(source, rect.x, rect.y, rect.w, rect.h)
          c.globalCompositeOperation = 'lighter'
          for (let more = lift - 1; more > 0.05; more--) { c.globalAlpha = Math.min(1, more) * (Math.sqrt(dark) + 0.06); c.drawImage(source, rect.x, rect.y, rect.w, rect.h) }
        } catch { /* no picture yet */ }
        c.restore()
      }
      c.globalCompositeOperation = 'lighter'; c.lineCap = c.lineJoin = 'round'
      for (const b of scene.beams) {
        let n = 0
        c.globalAlpha = 1
        look.strands(b, Math.min(1.7, Math.max(0.55, b.size / 150)), (s) => { if (b.power > 0.01 && n++ < 4) thread(b, s, look.colors[(b.finger + (s.shift ?? 0) + 5) % 5], time, n > 1 ? 1 : 0) })
        orb((b.a.x + b.b.x) / 2, (b.a.y + b.b.y) / 2, b.size * 1.5, look.colors[b.finger], 0.2 * b.near * b.power)
      }
      for (const v of veins) { c.globalAlpha = 1; thread(v, VEIN, look.colors[v.finger], time, 1) }
      for (const t of scene.tips) orb(t.x, t.y, t.size * 0.3, look.colors[t.finger], t.power * 0.9)
      for (const k of scene.charges) orb(k.x, k.y, k.size * (0.4 + 0.6 * k.level), look.colors[1], 0.5 + 0.5 * k.level)
      for (const r of scene.rings) { c.globalAlpha = (1 - r.age) ** 1.5; for (const [w, a] of [[14, 0.25], [3, 0.9]]) { c.lineWidth = w; c.strokeStyle = css(look.colors[(r.id + 1) % 5], a); c.beginPath(); c.arc(r.x, r.y, r.r, 0, 7); c.stroke() } }
      for (const l of scene.trails) l.points.forEach((p, i) => { if (!i) return; const q = l.points[i - 1]; c.globalAlpha = p.left; c.strokeStyle = css(look.colors[Math.floor(i / 14) % 5], 1); c.lineWidth = 1 + 5 * p.left; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(p.x, p.y); c.stroke() })
      dust?.each((x, y, vx, vy, size, col, g) => { c.globalAlpha = Math.min(1, g); c.strokeStyle = css(look.colors[col], 1); c.lineWidth = size * 1.6; c.beginPath(); c.moveTo(x - vx, y - vy); c.lineTo(x + vx + 0.1, y + vy); c.stroke() })
      c.globalAlpha = 1
    },
    close() { glow.clear() },
  }
}
