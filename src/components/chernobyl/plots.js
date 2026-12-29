// Time charts of a reactor run. One quantity on the left axis, optionally a
// second one with its own scale on the right.
//   plot(canvas, data, { left: side, right: side })
//   side: { lines: [{ key, color, fill }], unit, log, from, to, times, mark: [value, text] }
import { cssRgb, cssVar } from '../redesign/theme'

export const PAD = { left: 50, right: 46, top: 12, bottom: 26 }

const font = () => `13px ${getComputedStyle(document.body).fontFamily}`

export function ticks(min, max, want) {
  const raw = (max - min) / want, pow = 10 ** Math.floor(Math.log10(raw)), n = raw / pow
  const step = (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * pow, out = []
  for (let v = Math.ceil(min / step) * step; v <= max + step / 1e6; v += step) out.push(Math.abs(v) < step / 1e6 ? 0 : Number(v.toPrecision(12)))
  return out
}

export function short(v) {
  const a = Math.abs(v)
  if (a >= 1e6) return `${Number((v / 1e6).toPrecision(3))}M`
  if (a >= 1e4) return `${Number((v / 1e3).toPrecision(3))}k`
  return String(Number(v.toPrecision(4)))
}

function prepare(canvas) {
  const box = canvas?.parentElement
  if (!box?.clientWidth || !box.clientHeight) return null
  const dpr = Math.min(window.devicePixelRatio || 1, 2), w = box.clientWidth, h = box.clientHeight
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
  }
  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, w, h)
  return { ctx, w, h }
}

const lg = (v) => Math.log10(Math.max(1e-6, v))

// The span of an axis. A flat line stays flat: never closer than 4 % of its value.
function span(data, { lines, log, from, to, times = 1, mark }) {
  if (from != null && to != null) return [from, to]
  let lo = Infinity, hi = -Infinity
  for (const p of data) for (const { key } of lines) {
    const v = log ? lg(p[key]) : p[key] * times
    if (v < lo) lo = v
    if (v > hi) hi = v
  }
  if (mark) { const v = log ? lg(mark[0]) : mark[0]; lo = Math.min(lo, v); hi = Math.max(hi, v) }
  if (!Number.isFinite(lo)) return [0, 1]
  if (log) return [Math.floor(lo - 0.05), Math.ceil(hi + 0.05)]
  const least = Math.max(Math.abs(lo), Math.abs(hi)) * 0.04 || 1
  if (hi - lo < least) { const mid = (lo + hi) / 2; lo = mid - least / 2; hi = mid + least / 2 }
  const pad = (hi - lo) * 0.07
  return [from ?? lo - pad, to ?? hi + pad]
}

export function plot(canvas, data, { left, right }) {
  const P = prepare(canvas)
  if (!P || !data.length) return
  const { ctx, w, h } = P
  const ink = cssRgb('--ink-2-c', 1), grid = cssRgb('--ink-1-c', 0.09), zero = cssRgb('--ink-1-c', 0.3)
  const x0 = data[0].t, x1 = Math.ceil(data[data.length - 1].t - 0.3) || x0 + 1
  const X = (t) => PAD.left + ((t - x0) / (x1 - x0)) * (w - PAD.left - PAD.right)
  ctx.font = font()
  ctx.lineWidth = 1

  const sides = [[left, 'left'], ...(right ? [[right, 'right']] : [])].map(([side, place]) => {
    const [y0, y1] = span(data, side)
    const Y = (v) => PAD.top + (1 - ((side.log ? lg(v) : v * (side.times ?? 1)) - y0) / (y1 - y0)) * (h - PAD.top - PAD.bottom)
    const at = side.log
      ? Array.from({ length: y1 - y0 + 1 }, (_, i) => 10 ** (y0 + i)).filter((_, i) => (y1 - y0 <= 4 || i % 2 === 0))
      : ticks(y0, y1, 4).map((v) => v / (side.times ?? 1))
    ctx.fillStyle = ink
    if (right) ctx.fillStyle = `color-mix(in srgb, ${side.lines[0].color} 50%, ${cssRgb('--ink-1-c')})`
    ctx.textBaseline = 'middle'
    ctx.textAlign = place === 'left' ? 'right' : 'left'
    for (const v of at) {
      if (place === 'left') {
        ctx.strokeStyle = v === 0 ? zero : grid
        ctx.beginPath(); ctx.moveTo(PAD.left, Y(v)); ctx.lineTo(w - PAD.right, Y(v)); ctx.stroke()
      }
      ctx.fillText(short(v * (side.times ?? 1)), place === 'left' ? PAD.left - 8 : w - PAD.right + 8, Y(v))
    }
    return { side, Y }
  })

  ctx.fillStyle = ink
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'center'
  for (const t of ticks(x0, x1, 4)) ctx.fillText(`${t} s`, X(t), h - 6)

  for (const { side, Y } of sides) {
    if (side.mark) {
      const [v, text] = side.mark
      ctx.strokeStyle = cssVar('--rose')
      ctx.fillStyle = `color-mix(in srgb, ${cssVar('--rose')} 72%, ${cssRgb('--ink-1-c')})`
      ctx.setLineDash([5, 5])
      ctx.beginPath(); ctx.moveTo(PAD.left, Y(v)); ctx.lineTo(w - PAD.right, Y(v)); ctx.stroke()
      ctx.setLineDash([])
      ctx.textAlign = 'right'
      ctx.fillText(text, w - PAD.right - 4, Y(v) + (Y(v) < PAD.top + 22 ? 17 : -7))
    }
    for (const { key, color, fill } of side.lines) {
      ctx.beginPath()
      data.forEach((p, i) => (i ? ctx.lineTo(X(p.t), Y(p[key])) : ctx.moveTo(X(p.t), Y(p[key]))))
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.lineJoin = 'round'
      ctx.stroke()
      if (fill) {
        ctx.lineTo(X(data[data.length - 1].t), Y(0)); ctx.lineTo(X(x0), Y(0)); ctx.closePath()
        ctx.globalAlpha = 0.16
        ctx.fillStyle = color
        ctx.fill()
        ctx.globalAlpha = 1
      }
    }
  }
}

// How much of each mass number a split uranium nucleus leaves behind.
export function plotYield(canvas) {
  const P = prepare(canvas)
  if (!P) return
  const { ctx, w, h } = P
  const hump = (a, mu, s) => Math.exp(-((a - mu) ** 2) / (2 * s ** 2))
  const share = (a) => 6.5 * hump(a, 95, 6) + 6.2 * hump(a, 137, 6) + 0.02 * hump(a, 118, 8)
  const L = 40, R = 8, T = 30, B = 28
  const X = (a) => L + ((a - 70) / 95) * (w - L - R), Y = (v) => T + (1 - v / 7) * (h - T - B)
  ctx.font = font()
  ctx.fillStyle = cssRgb('--ink-2-c', 1)
  ctx.strokeStyle = cssRgb('--ink-1-c', 0.09)
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  for (const v of [0, 2, 4, 6]) {
    ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(w - R, Y(v)); ctx.stroke()
    ctx.fillText(`${v} %`, L - 7, Y(v))
  }
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  for (const a of [80, 100, 120, 140, 160]) ctx.fillText(a, X(a), h - 7)
  const line = new Path2D()
  for (let a = 70; a <= 165; a += 0.5) line[a === 70 ? 'moveTo' : 'lineTo'](X(a), Y(share(a)))
  const under = new Path2D(line)
  under.lineTo(X(165), Y(0)); under.lineTo(X(70), Y(0)); under.closePath()
  const glow = ctx.createLinearGradient(0, T, 0, h - B)
  glow.addColorStop(0, cssRgb('--accent-c', 0.55))
  glow.addColorStop(1, cssRgb('--accent-c', 0.04))
  ctx.fillStyle = glow
  ctx.fill(under)
  ctx.strokeStyle = cssRgb('--accent-c', 1)
  ctx.lineWidth = 2
  ctx.stroke(line)
  for (const [a, name] of [[92, 'Krypton-92'], [141, 'Barium-141']]) {
    ctx.fillStyle = cssVar('--rose')
    ctx.beginPath(); ctx.arc(X(a), Y(share(a)), 5, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = cssRgb('--ink-1-c', 1)
    ctx.fillText(name, X(a), T - 8)
  }
}
