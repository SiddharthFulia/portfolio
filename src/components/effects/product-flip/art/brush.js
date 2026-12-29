// Tiny drawing vocabulary shared by every label. All coordinates are in the
// caller's units; the label field is 100 x 62, a "bit" lives in a -1..1 box.
export const box = (c, col, x, y, w, h, r = 0) => {
  c.fillStyle = col; c.beginPath()
  if (r) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h)
  c.fill()
}
export const dot = (c, col, x, y, r) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill() }
export const oval = (c, col, x, y, rx, ry, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill() }
const trace = (c, pts) => { c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]) }
export const poly = (c, col, pts) => { c.fillStyle = col; trace(c, pts); c.closePath(); c.fill() }
export const line = (c, col, w, pts, close) => {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'
  trace(c, pts); if (close) c.closePath(); c.stroke()
}
export const arc = (c, col, w, x, y, r, a0 = 0, a1 = 7) => {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'
  c.beginPath(); c.arc(x, y, r, a0, a1); c.stroke()
}
// Free path, filled or stroked: shape(c, col, (c) => {...}, width?)
export const shape = (c, col, fn, w) => {
  c.beginPath(); fn(c)
  if (w) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke() } else { c.fillStyle = col; c.fill() }
}
export const text = (c, col, s, x, y, size, weight = 800) => {
  c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'
  c.font = `${weight} ${size}px "Work Sans", Geist, system-ui, sans-serif`
  c.fillText(s, x, y + size * 0.05)
}
// Draw fn around (x, y), scaled and turned.
export const at = (c, x, y, s, rot, fn) => { c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); fn(c); c.restore() }
// Pixel sprite from strings; '#' = col, 'o' = alt.
export const pixels = (c, rows, x, y, s, col, alt) => rows.forEach((row, j) => [...row].forEach((ch, i) => {
  if (ch === '#' || ch === 'o') box(c, ch === '#' ? col : alt, x + i * s, y + j * s, s * 1.04, s * 1.04)
}))
export const star = (c, col, x, y, r, n = 5, inner = 0.45, rot = -Math.PI / 2) => {
  const pts = []
  for (let i = 0; i < n * 2; i++) { const k = i % 2 ? r * inner : r, t = rot + (i * Math.PI) / n; pts.push(x + Math.cos(t) * k, y + Math.sin(t) * k) }
  poly(c, col, pts)
}
export const grid = (n, m, fn) => { for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) fn(i, j) }
export const field = (c, col) => box(c, col, -1, -1, 102, 64)
