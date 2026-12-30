// Crystal, worked out point by point: a glass is a line turned around its axis,
// the drink in it swallows light the longer its way through, and the bar behind
// is seen through it, upside down where the drink makes a lens of it.
//
//   blow(kind, w, h, behind, lit)   → canvas of w x h pixels, foot at the bottom
//     behind(x, y)                    → [r, g, b] of the bar at a pixel of the glass
//     lit                             the light under the glass is on

const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }

// line: [height, radius], both in shares of the full height; drink: from, to.
export const KINDS = {
  martini: { high: 0.84, line: [[0, 0.2], [0.012, 0.2], [0.035, 0.035], [0.09, 0.013], [0.44, 0.012], [0.5, 0.03], [1, 0.33]], drink: [0.468, 0.86], tint: [36, 214, 104], garnish: 'olive' },
  wine:    { high: 0.96, line: [[0, 0.19], [0.012, 0.19], [0.03, 0.04], [0.08, 0.013], [0.36, 0.013], [0.41, 0.05], [0.5, 0.165], [0.62, 0.215], [0.74, 0.215], [0.88, 0.185], [1, 0.16]], drink: [0.375, 0.71], tint: [238, 32, 62] },
  flute:   { high: 1, line: [[0, 0.135], [0.012, 0.135], [0.03, 0.03], [0.07, 0.014], [0.2, 0.014], [0.25, 0.035], [0.36, 0.083], [0.6, 0.104], [1, 0.108]], drink: [0.215, 0.88], tint: [255, 168, 16], garnish: 'bubbles' },
  tumbler: { high: 0.56, line: [[0, 0.36], [0.02, 0.375], [0.5, 0.4], [1, 0.42]], drink: [0.075, 0.72], tint: [34, 112, 255], garnish: 'ice' },
  coupe:   { high: 0.8, line: [[0, 0.21], [0.012, 0.21], [0.035, 0.035], [0.09, 0.014], [0.5, 0.013], [0.55, 0.045], [0.62, 0.19], [0.74, 0.315], [0.88, 0.35], [1, 0.345]], drink: [0.515, 0.86], tint: [164, 62, 255] },
  tiki:    { high: 1, line: [[0, 0.15], [0.02, 0.15], [0.05, 0.05], [0.1, 0.04], [0.16, 0.1], [0.3, 0.155], [0.44, 0.145], [0.6, 0.108], [0.78, 0.125], [1, 0.17]], drink: [0.095, 0.85], tint: [10, 206, 222], garnish: 'straw' },
}

// Radius at height v, smooth between the points of the line.
export function radius(line, v) {
  let i = 0
  while (i < line.length - 2 && v > line[i + 1][0]) i++
  const [a, ra] = line[i], [b, rb] = line[i + 1], t = Math.max(0, Math.min(1, (v - a) / (b - a)))
  const before = line[i - 1] ?? line[i], after = line[i + 2] ?? line[i + 1]
  const m0 = ((rb - before[1]) / (b - before[0] || 1)) * (b - a), m1 = ((after[1] - ra) / (after[0] - a || 1)) * (b - a)
  const t2 = t * t, t3 = t2 * t, r = (2 * t3 - 3 * t2 + 1) * ra + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * rb + (t3 - t2) * m1
  return Math.max(Math.min(ra, rb) * 0.94, Math.min(Math.max(ra, rb) * 1.04, r))
}

export const SLANT = 0.17 // how far one looks down into the glasses

export function blow(name, w, h, behind, lit) {
  const { line, drink, tint } = KINDS[name], c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data
  const rim = line.at(-1)[1] * SLANT, foot = line[0][1] * SLANT, unit = h / (1 + rim + foot) // pixels for the height of the glass
  const top = rim * unit, mid = w / 2, bowl = drink[0]
  const deep = tint.map((v) => (v / 255) ** 1.15)
  for (let y = 0; y < h; y++) {
    const v = 1 - (y - top) / unit
    if (v < 0 || v > 1) continue
    const r = radius(line, v) * unit, stem = v < bowl - 0.02 && r < 0.09 * unit
    for (let x = Math.max(0, Math.floor(mid - r - 1)); x <= Math.min(w - 1, mid + r + 1); x++) {
      const u = (x + 0.5 - mid) / r, au = Math.abs(u), cover = Math.max(0, Math.min(1, r + 0.5 - Math.abs(x + 0.5 - mid)))
      if (!cover) continue
      const path = Math.sqrt(Math.max(0, 1 - u * u))
      // The surface of the drink is an ellipse: nearer at the middle.
      const line2 = drink[1] - (path * r * SLANT) / unit, wet = v > drink[0] && v < line2 && !stem ? smooth(0, 0.012, line2 - v) : 0
      const wall = smooth(0.86, 0.95, au) * (1 - smooth(0.965, 1, au)), edge = smooth(0.93, 1, au)
      const lens = wet ? [mid - (x - mid) * 0.85, 2 * (top + unit * (1 - (drink[0] + drink[1]) / 2)) - y] : [mid + (x - mid) * (1 - 0.25 * au ** 4), y]
      let [R, G, B] = behind(lens[0], lens[1])
      if (stem) { const glass = 0.45 + 0.4 * u; R = R * (0.7 + 0.5 * (1 - au)) + 26 * (1 - glass); G = G * (0.7 + 0.5 * (1 - au)) + 30 * (1 - glass); B = B * (0.7 + 0.5 * (1 - au)) + 38 * (1 - glass) }
      if (wet) {
        const thick = (0.35 + path * 1.25) * wet, low = (v - drink[0]) / (drink[1] - drink[0])
        const far = tint.map((_, i) => deep[i] ** thick * (1 - 0.35 * thick))
        R = (R * 0.8 + 18) * far[0] + tint[0] * 0.2 * thick; G = (G * 0.8 + 18) * far[1] + tint[1] * 0.2 * thick; B = (B * 0.8 + 18) * far[2] + tint[2] * 0.2 * thick
        if (lit) {
          const up = 0.62 + 0.85 * Math.exp(-low * 2.6), core = path ** 1.4, white = Math.exp(-low * 6) * core * 175 + core * 34
          R += tint[0] * up * (0.42 + 0.72 * core) * wet + white; G += tint[1] * up * (0.42 + 0.72 * core) * wet + white; B += tint[2] * up * (0.42 + 0.72 * core) * wet + white
        }
      }
      const dark = 1 - 0.5 * wall
      R *= dark; G *= dark; B *= dark
      // A tall window to the left, the lamps of the bar to the right.
      const soft = smooth(-0.8, -0.72, u) * (1 - smooth(-0.56, -0.5, u)), high = stem ? smooth(0.05, 0.12, v) : smooth(bowl + 0.05, bowl + 0.16, v) * (1 - smooth(0.93, 0.985, v))
      const cross = stem ? 1 : 1 - 0.75 * smooth(0.012, 0.004, Math.abs(v - (bowl + 1) / 2))
      const thin = smooth(0.62, 0.68, u) * (1 - smooth(0.74, 0.79, u)) * 0.4 + smooth(0.84, 0.87, u) * (1 - smooth(0.89, 0.91, u)) * 0.24
      const shine = (soft * 0.74 * cross + thin) * high * 235 + edge * (stem ? 92 : 118)
      const glow = lit ? (edge * 0.75 + wall * 0.42 + (stem ? 0.4 : 0.06)) * 0.75 : 0
      const i = (y * w + x) * 4
      d[i] = R + shine * 1.02 + tint[0] * glow; d[i + 1] = G + shine + tint[1] * glow; d[i + 2] = B + shine * 0.97 + tint[2] * glow
      d[i + 3] = cover * 255
    }
  }
  g.putImageData(img, 0, 0)

  const ring = (v, from, to, color, wide) => {
    const r = radius(line, v) * unit
    g.strokeStyle = color; g.lineWidth = wide
    g.beginPath(); g.ellipse(mid, top + unit * (1 - v), Math.max(0.1, r - wide / 2), r * SLANT, 0, from, to); g.stroke()
  }
  const fine = Math.max(1, unit * 0.0045), [tr, tg, tb] = tint, hue = lit ? `${Math.min(255, tr + 90)},${Math.min(255, tg + 90)},${Math.min(255, tb + 90)}` : '236,240,246'
  // The foot: a thin plate of glass with a bright edge.
  const fr = line[0][1] * unit, fy = top + unit
  if (line[0][1] < 0.3) {
    const plate = g.createRadialGradient(mid - fr * 0.3, fy - unit * 0.012, 0, mid, fy, fr)
    plate.addColorStop(0, lit ? `rgba(${hue},0.75)` : 'rgba(255,255,255,0.34)'); plate.addColorStop(0.45, lit ? `rgba(${tr},${tg},${tb},0.42)` : 'rgba(170,180,196,0.12)'); plate.addColorStop(1, lit ? `rgba(${hue},0.42)` : 'rgba(214,222,236,0.3)')
    g.fillStyle = plate
    g.beginPath(); g.ellipse(mid, fy - unit * 0.008, fr, fr * SLANT, 0, 0, 7); g.fill()
    g.strokeStyle = `rgba(${hue},0.75)`; g.lineWidth = fine * 1.2
    g.beginPath(); g.ellipse(mid, fy - unit * 0.008, fr - fine, fr * SLANT - fine * 0.5, 0, 0.1, Math.PI - 0.1); g.stroke()
    g.strokeStyle = `rgba(${hue},0.32)`; g.lineWidth = fine
    g.beginPath(); g.ellipse(mid, fy - unit * 0.012, fr * 0.62, fr * SLANT * 0.6, 0, Math.PI, 7); g.stroke()
  } else { // a thick bottom that catches the light
    const base = g.createLinearGradient(mid - fr, 0, mid + fr, 0)
    for (const [at, a] of [[0, 0.5], [0.12, 0.08], [0.3, 0.55], [0.42, 0.06], [0.66, 0.24], [0.84, 0.04], [1, 0.45]]) base.addColorStop(at, `rgba(${hue},${lit ? Math.min(1, a * 1.5) : a})`)
    g.fillStyle = base
    g.beginPath(); g.ellipse(mid, fy - unit * 0.05, fr, fr * SLANT, 0, 0, Math.PI); g.ellipse(mid, fy, fr, fr * SLANT, 0, Math.PI, 0, true); g.fill()
    ring(0.05, 0, Math.PI, `rgba(${hue},0.6)`, fine)
    ring(0.001, 0, Math.PI, `rgba(${hue},0.7)`, fine * 1.4)
  }
  // The surface of the drink, a little lighter than what is under it.
  const sr = radius(line, drink[1]) * unit * 0.965, sy = top + unit * (1 - drink[1])
  const sheet = g.createLinearGradient(mid - sr, 0, mid + sr, 0)
  sheet.addColorStop(0, `rgba(${hue},0.62)`); sheet.addColorStop(0.35, `rgba(${tr},${tg},${tb},${lit ? 0.7 : 0.34})`); sheet.addColorStop(1, `rgba(${tr},${tg},${tb},${lit ? 0.85 : 0.5})`)
  g.fillStyle = sheet
  g.beginPath(); g.ellipse(mid, sy, sr, sr * SLANT, 0, 0, 7); g.fill()
  g.strokeStyle = `rgba(${hue},${lit ? 0.95 : 0.55})`; g.lineWidth = fine
  g.beginPath(); g.ellipse(mid, sy, sr, sr * SLANT, 0, 0.05, Math.PI - 0.05); g.stroke()
  ring(1, Math.PI, Math.PI * 2, 'rgba(226,232,242,0.42)', fine)
  ring(1, 0, Math.PI, 'rgba(255,255,255,0.85)', fine * 1.5)
  ring(1, Math.PI * 0.62, Math.PI * 0.86, 'rgba(255,255,255,1)', fine * 2.2)
  return c
}

// Where the surface of the drink lies in the picture of a glass: x, y, rx, ry.
export function surface(name, w, h) {
  const { line, drink } = KINDS[name], rim = line.at(-1)[1] * SLANT, foot = line[0][1] * SLANT, unit = h / (1 + rim + foot), r = radius(line, drink[1]) * unit * 0.965
  return { x: w / 2, y: rim * unit + unit * (1 - drink[1]), rx: r, ry: r * SLANT, unit, top: rim * unit }
}
export const wideOf = (name) => 2 * Math.max(...KINDS[name].line.map(([, r]) => r))
