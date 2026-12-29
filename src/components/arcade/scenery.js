// Small pieces of landscape that several canvas games share.

// The same "random" number (0 to 1) for the same n: scenery needs no memory.
export const pick = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }

// v brought into 0 to span, also below zero: for things that come round again.
export const wrap = (v, span) => ((v % span) + span) % span

// Between two colours, '#rrggbb' each.
export function blend(a, b, t) {
  const part = (at) => {
    const p = parseInt(a.slice(at, at + 2), 16), q = parseInt(b.slice(at, at + 2), 16)
    return Math.round(p + (q - p) * t)
  }
  return `rgb(${part(1)},${part(3)},${part(5)})`
}

export function drawCloud(ctx, x, y, w, light, shade) {
  ctx.fillStyle = shade
  ctx.beginPath()
  ctx.arc(x + w * 0.1, y + w * 0.09, w * 0.3, 0, Math.PI * 2)
  ctx.arc(x + w * 0.42, y + w * 0.1, w * 0.3, 0, Math.PI * 2)
  ctx.arc(x + w * 0.74, y + w * 0.11, w * 0.24, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = light
  ctx.beginPath()
  ctx.arc(x, y + w * 0.03, w * 0.27, 0, Math.PI * 2)
  ctx.arc(x + w * 0.4, y - w * 0.09, w * 0.34, 0, Math.PI * 2)
  ctx.arc(x + w * 0.76, y + w * 0.04, w * 0.25, 0, Math.PI * 2)
  ctx.fill()
}

// Soft light around a point; `rgb` as '255, 250, 220'.
export function drawGlow(ctx, x, y, r, rgb, strength = 0.4) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, `rgba(${rgb}, ${strength})`)
  g.addColorStop(0.4, `rgba(${rgb}, ${strength * 0.45})`)
  g.addColorStop(1, `rgba(${rgb}, 0)`)
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
}
