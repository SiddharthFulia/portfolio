// Round things seen from above at a slant, lit from the upper left whichever way
// they are turned. A place in a body is [f, s, u]: forward, to its right, up.
//
//   spot(a, f, s, u) → [x, y] on the picture, `a` is where the body looks
//   egg(g, a, [f, s, u], [rf, rs, ru], [lit, middle, dark], gloss)
//   onEgg(a, place, radii, [f, s, u])  a spot on its skin, or null when it is behind

export const FLAT = 0.6 // how much one sees of a circle that lies on the ground
export const TALL = 0.8 // and of a thing that stands
const SUN = [-0.5, -0.42, 0.76]

export const spot = (a, f, s, u = 0) => {
  const C = Math.cos(a), S = Math.sin(a)
  return [C * f - S * s, (S * f + C * s) * FLAT - u * TALL]
}
export const deep = (a, f, s) => Math.sin(a) * f + Math.cos(a) * s // greater is nearer

export function egg(g, a, place, [rf, rs, ru], [lit, middle, dark], gloss = 0) {
  const C = Math.cos(a), S = Math.sin(a), [x, y] = spot(a, ...place)
  const m11 = (rf * C) ** 2 + (rs * S) ** 2, m22 = (rf * S * FLAT) ** 2 + (rs * C * FLAT) ** 2 + (ru * TALL) ** 2, m12 = (rf * rf - rs * rs) * C * S * FLAT
  const mid = (m11 + m22) / 2, off = Math.hypot((m11 - m22) / 2, m12), turn = Math.atan2(2 * m12, m11 - m22) / 2
  const r1 = Math.sqrt(mid + off), r2 = Math.sqrt(Math.max(0.01, mid - off))
  // Where the skin looks straight into the sun.
  const n = [C * SUN[0] + S * SUN[1], -S * SUN[0] + C * SUN[1], SUN[2]], k = Math.hypot(rf * n[0], rs * n[1], ru * n[2]) || 1
  const [hx, hy] = spot(a, rf * rf * n[0] / k, rs * rs * n[1] / k, ru * ru * n[2] / k)
  const ux = (Math.cos(turn) * hx + Math.sin(turn) * hy) / r1, uy = (-Math.sin(turn) * hx + Math.cos(turn) * hy) / r2
  g.save()
  g.translate(x, y); g.rotate(turn); g.scale(r1, r2)
  const skin = g.createRadialGradient(ux * 0.8, uy * 0.8, 0, ux * 0.25, uy * 0.25, 1.22)
  skin.addColorStop(0, lit); skin.addColorStop(0.42, middle); skin.addColorStop(1, dark)
  g.fillStyle = skin
  g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill()
  if (gloss) {
    const shine = g.createRadialGradient(ux * 0.78, uy * 0.78, 0, ux * 0.78, uy * 0.78, 0.42)
    shine.addColorStop(0, `rgba(255,255,255,${gloss})`); shine.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = shine
    g.beginPath(); g.arc(0, 0, 0.97, 0, 7); g.fill()
  }
  g.restore()
}

export const onEgg = (a, [f, s, u], [rf, rs, ru], [df, ds, du]) => {
  const nf = df / rf, ns = ds / rs, nu = du / ru
  if (deep(a, nf, ns) * TALL + nu * FLAT < 0) return null
  return spot(a, f + rf * df, s + rs * ds, u + ru * du)
}

// A line over the skin through the given directions, broken where it goes behind.
export const overEgg = (g, a, place, radii, points) => {
  let pen = false
  g.beginPath()
  for (const p of points) {
    const at = onEgg(a, place, radii, p)
    if (!at) { pen = false; continue }
    if (pen) g.lineTo(...at); else g.moveTo(...at)
    pen = true
  }
  g.stroke()
}

export const across = (g, x0, y0, x1, y1, ...stops) => {
  const l = g.createLinearGradient(x0, y0, x1, y1)
  stops.forEach((c, i) => l.addColorStop(i / (stops.length - 1), c))
  return l
}
export const oval = (g, x, y, rx, ry, fill, turn = 0) => {
  g.fillStyle = fill
  g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, 7); g.fill()
}
export const shape = (g, points, fill) => {
  g.fillStyle = fill
  g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill()
}
export const soft = (g, x, y, rx, ry, rgb, strength) => {
  g.save()
  g.translate(x, y); g.scale(1, ry / rx)
  const l = g.createRadialGradient(0, 0, 0, 0, 0, rx)
  l.addColorStop(0, `rgba(${rgb},${strength})`); l.addColorStop(0.5, `rgba(${rgb},${strength * 0.45})`); l.addColorStop(1, `rgba(${rgb},0)`)
  g.fillStyle = l
  g.fillRect(-rx, -rx, rx * 2, rx * 2)
  g.restore()
}
// A drum that stands on x, y: its side, and the lid on top.
export const drum = (g, x, y, r, h, side, lid, narrow = 1) => {
  const t = r * narrow
  g.fillStyle = across(g, x - r, 0, x + r, 0, ...side)
  g.beginPath()
  g.moveTo(x - t, y - h)
  g.lineTo(x - r, y)
  g.ellipse(x, y, r, r * FLAT, 0, Math.PI, 0, true)
  g.lineTo(x + t, y - h)
  g.ellipse(x, y - h, t, t * FLAT, 0, 0, Math.PI, true)
  g.fill()
  if (lid) oval(g, x, y - h, t, t * FLAT, across(g, x - t, y - h - t * FLAT, x + t, y - h + t * FLAT, ...lid))
}

// Drawings kept as pictures at the scale of the canvas. `foot` is the place of
// the drawing that stands on the given spot.
export const album = () => {
  let k = 0
  const kept = new Map()
  const get = (name, w, h, foot, paint) => {
    let p = kept.get(name)
    if (!p) {
      const c = document.createElement('canvas')
      c.width = Math.ceil(w * k); c.height = Math.ceil(h * k)
      const g = c.getContext('2d')
      g.scale(k, k); g.translate(foot[0], foot[1])
      paint(g)
      p = { c, w: c.width / k, h: c.height / k, foot }
      kept.set(name, p)
    }
    return p
  }
  return {
    keep: (...what) => get(...what).c,
    scale(to) { if (to !== k) { k = to; kept.clear() } },
    put(ctx, x, y, name, w, h, foot, paint) {
      const p = get(name, w, h, foot, paint)
      ctx.drawImage(p.c, x - p.foot[0], y - p.foot[1], p.w, p.h)
    },
  }
}
