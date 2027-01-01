// Real data sets are packed as text, one line for each column: whole numbers, and how many of their digits stand behind the point.
// A whole number divided by a power of ten is exactly the number that the source wrote.
// Digits are one sign for each point instead, 0 to g for 0 to 16.
import { shape } from './shape.js'

export function unpack(id, title, { columns, target, places, data, points, y: labels, ...rest }) {
  const d = columns.length
  const y = Float64Array.from(labels.split(labels.includes(' ') ? ' ' : ''), Number)
  const n = y.length
  const X = new Float64Array(n * d)
  if (points) for (let i = 0; i < n * d; i++) { const c = points.charCodeAt(i); X[i] = c < 58 ? c - 48 : c - 87 }
  else {
    data.forEach((line, j) => {
      const by = 10 ** places[j]
      line.split(' ').forEach((v, i) => { X[i * d + j] = v / by })
    })
  }
  if (rest.yPlaces) { const by = 10 ** rest.yPlaces; for (let i = 0; i < n; i++) y[i] /= by; delete rest.yPlaces }
  return shape({ id, title, columns, target, X, y, n, ...rest })
}
