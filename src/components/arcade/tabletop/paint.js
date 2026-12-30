// Pictures of real material, worked out pixel by pixel: stone, shell, wood,
// brass, glass. No DOM in here, so a worker can do it (tabletop/bakery.js).
// Colours are light, not screen values: 0 is black, 1 is white, and in between
// twice as much is twice as bright. picture() turns them into a picture.
//
//   picture(w, h, (x, y, out) => { out[0..2] = colour; out[3] = cover })
//   const n = grain(7)     n.at(x, y) -1..1    n.fbm(x, y, 4)    n.cells(x, y, out)
//   relief(w, h, height)   the slope of a surface, for light on it
//
// The light of every table comes from the upper left.

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const LIGHT = (() => { const v = [-0.46, -0.6, 0.78], l = Math.hypot(...v); return v.map((c) => c / l) })()

// '#rrggbb' as light.
export const hex = (s) => [1, 3, 5].map((i) => (parseInt(s.slice(i, i + 2), 16) / 255) ** 2.2)
export const blend = (a, b, t, out = [0, 0, 0]) => { for (let c = 0; c < 3; c++) out[c] = a[c] + (b[c] - a[c]) * t; return out }

// Bright light runs softly into white instead of being cut off.
const SCREEN = new Uint8Array(4097)
for (let i = 0; i <= 4096; i++) { const v = (i / 4096) * 2; SCREEN[i] = Math.round(255 * Math.min(1, v < 0.8 ? v : 0.8 + 0.2 * (1 - Math.exp(-(v - 0.8) * 3.2))) ** (1 / 2.2)) }
const screen = (v) => SCREEN[v <= 0 ? 0 : v >= 2 ? 4096 : (v * 2048) | 0]

export function picture(w, h, paint) {
  const data = new Uint8ClampedArray(w * h * 4), out = [0, 0, 0, 1]
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i += 4) {
      out[3] = 1
      paint(x, y, out)
      if (out[3] <= 0) continue
      data[i] = screen(out[0])
      data[i + 1] = screen(out[1])
      data[i + 2] = screen(out[2])
      data[i + 3] = out[3] * 255
    }
  }
  return { w, h, data }
}

// Noise that is the same every time for the same seed. With `tile` it repeats
// after so many units, for pictures that are laid side by side.
export function grain(seed = 1, tile = 256) {
  let s = seed * 7919 + 11
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  const P = new Uint8Array(512), G = new Float32Array(512)
  const order = Array.from({ length: 256 }, (_, i) => i)
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]] }
  for (let i = 0; i < 512; i++) P[i] = order[i & 255]
  for (let i = 0; i < 256; i++) { const a = rnd() * Math.PI * 2; G[i * 2] = Math.cos(a); G[i * 2 + 1] = Math.sin(a) }
  const wrap = tile === 256 ? (v) => v & 255 : (v) => ((v % tile) + tile) % tile

  const at = (x, y) => {
    const xf = Math.floor(x), yf = Math.floor(y), u = x - xf, v = y - yf
    const x0 = wrap(xf), x1 = wrap(xf + 1), y0 = wrap(yf), y1 = wrap(yf + 1)
    const a = P[P[x0] + y0] * 2, b = P[P[x1] + y0] * 2, c = P[P[x0] + y1] * 2, d = P[P[x1] + y1] * 2
    const su = u * u * u * (u * (u * 6 - 15) + 10), sv = v * v * v * (v * (v * 6 - 15) + 10)
    const top = G[a] * u + G[a + 1] * v, tr = G[b] * (u - 1) + G[b + 1] * v
    const bl = G[c] * u + G[c + 1] * (v - 1), br = G[d] * (u - 1) + G[d + 1] * (v - 1)
    return (mix(mix(top, tr, su), mix(bl, br, su), sv)) * 1.45
  }
  const fbm = (x, y, n = 4) => { let sum = 0, a = 0.5, f = 1; for (let i = 0; i < n; i++) { sum += a * at(x * f + i * 17, y * f - i * 9); a *= 0.5; f *= 2 } return sum }
  // The two nearest of one point per square: out = [nearest, second, a number of its own 0..1, dx, dy]
  const cells = (x, y, out) => {
    const xf = Math.floor(x), yf = Math.floor(y)
    let d1 = 9, d2 = 9, id = 0, px = 0, py = 0
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const h = P[P[wrap(xf + i)] + wrap(yf + j)]
      const dx = xf + i + 0.14 + P[h + 31] / 355 - x, dy = yf + j + 0.14 + P[h + 87] / 355 - y, d = dx * dx + dy * dy
      if (d < d1) { d2 = d1; d1 = d; id = h; px = dx; py = dy } else if (d < d2) d2 = d
    }
    out[0] = Math.sqrt(d1); out[1] = Math.sqrt(d2); out[2] = P[id + 5] / 255; out[3] = px; out[4] = py
    return out
  }
  return { at, fbm, cells, rnd }
}

// The slope of a surface given by its height in pixels: a function that writes
// the way it faces into `out`.
export function relief(w, h, height) {
  const H = new Float32Array(w * h)
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) H[i] = height(x, y)
  const face = (x, y, out) => {
    const i = y * w + x
    const dx = H[y * w + Math.min(w - 1, x + 1)] - H[y * w + Math.max(0, x - 1)], dy = H[Math.min(h - 1, y + 1) * w + x] - H[Math.max(0, y - 1) * w + x]
    const l = 1 / Math.sqrt(dx * dx * 0.25 + dy * dy * 0.25 + 1)
    out[0] = -dx * 0.5 * l; out[1] = -dy * 0.5 * l; out[2] = l
    return H[i]
  }
  return { H, face }
}

// Light on something that faces (nx, ny, nz), seen from straight above:
// `soft` is how much the light reaches round it.
export const lit = (nx, ny, nz, soft = 0) => { const d = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]; return Math.max(0, (d + soft) / (1 + soft)) }
const HALF = (() => { const v = [LIGHT[0], LIGHT[1], LIGHT[2] + 1], l = Math.hypot(...v); return v.map((c) => c / l) })()
export const shine = (nx, ny, nz, sharp) => { const d = nx * HALF[0] + ny * HALF[1] + nz * HALF[2]; return d <= 0 ? 0 : d ** sharp }

// How far (x, y) is from the edge of a box with round corners, below 0 inside.
export const boxAt = (x, y, x0, y0, x1, y1, r) => {
  const qx = Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + r, qy = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r
}

// A soft round shadow as a picture of its own: `edge` 0 is a blur all over.
export const shade = (px, edge = 0.35, dark = 1) => picture(px, px, (x, y, out) => {
  const d = Math.hypot(x + 0.5 - px / 2, y + 0.5 - px / 2) / (px / 2)
  out[0] = out[1] = out[2] = 0
  out[3] = dark * (1 - smooth(edge, 1, d)) ** 1.4
})
