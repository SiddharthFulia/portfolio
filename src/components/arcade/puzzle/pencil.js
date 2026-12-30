// Marks that look drawn by hand, as SVG paths in units of a cell. The same seed
// always gives the same mark.
//
// What a whole board is full of goes through asImage() into a CSS background and
// is wiped in with clip-path from var(--undrawn) to var(--drawn) (desk.css): a
// path that draws itself with stroke-dashoffset (class "pencil-once") costs a
// layout in every frame, so that is for a handful of lines.
import { speck } from '../sprite'

const off = (seed, k, far) => (speck(seed, k, 5) - 0.5) * 2 * far

// asImage([path, colour, width], …): the cell from 0,0 to 1,1 as a CSS image.
export const asImage = (...strokes) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" fill="none" stroke-linecap="round" stroke-linejoin="round">${strokes.map(([d, colour, width]) => `<path d="${d}" stroke="${colour}" stroke-width="${width}"/>`).join('')}</svg>`)}")`

const join = (points) => `M${points.map((p) => p.map((n) => +n.toFixed(3)).join(' ')).join('L')}`

// A cell shaded in one go, from its top left corner to the bottom right.
export function shading(x, y, seed, lines = 8, rim = 0.09) {
  const wide = 1 - 2 * rim, points = []
  for (let k = 0; k < lines; k++) {
    const s = 0.16 + (1.68 * k) / (lines - 1), ends = s <= 1 ? [[0, s], [s, 0]] : [[s - 1, 1], [1, s - 1]]
    if (k % 2) ends.reverse()
    ends.forEach(([a, b], e) => points.push([x + rim + a * wide + off(seed, k * 4 + e, 0.028), y + rim + b * wide + off(seed, k * 4 + e + 2, 0.028)]))
  }
  return join(points)
}

// Two strokes that cross.
export function crossing(x, y, seed, rim = 0.3) {
  const at = (a, b, k) => [x + (a ? 1 - rim : rim) + off(seed, k, 0.035), y + (b ? 1 - rim : rim) + off(seed, k + 9, 0.035)]
  return join([at(0, 0, 0), at(1, 1, 1)]) + join([at(1, 0, 2), at(0, 1, 3)])
}

// A straight line by a steady hand.
export function stroke(x0, y0, x1, y1, seed = 0, shake = 0.02) {
  const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5))
  return join(Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n
    return [x0 + (x1 - x0) * t + (k % n ? off(seed, k, shake) : 0), y0 + (y1 - y0) * t + (k % n ? off(seed, k + 50, shake) : 0)]
  }))
}

// A ring that does not quite meet where it began.
export function ring(x, y, r, seed = 0) {
  const turn = off(seed, 1, 0.5) - 2, n = 22
  return join(Array.from({ length: n + 3 }, (_, k) => {
    const a = turn + (k / n) * Math.PI * 2, far = r * (1 + off(seed, k % n, 0.03) + (k / n - 0.5) * 0.07)
    return [x + Math.cos(a) * far, y + Math.sin(a) * far]
  }))
}

// From where to where something can lie: a line with a short foot at each end.
export const span = (x0, y0, x1, y1, foot, seed = 0) => {
  const [fx, fy] = y0 === y1 ? [0, foot] : [foot, 0]
  return `${join([[x0 + fx, y0 + fy], [x0, y0]])}${stroke(x0, y0, x1, y1, seed, 0.012).replace('M', 'L')}${join([[x1, y1], [x1 + fx, y1 + fy]]).replace('M', 'L')}`
}
