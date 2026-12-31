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
// The same on the left (-1) and on the right (1).
export const pair = (fn) => { fn(-1); fn(1) }
// A figure from a -1..1 box, drawn as put(c, p, figure, x, y, size, turn).
export const put = (c, p, figure, x, y, s, rot = 0) => at(c, x, y, s, rot, (k) => figure(k, p))
// n petals around a middle.
export const petals = (c, col, x, y, r, n, wide = 0.3, rot = 0) => {
  for (let i = 0; i < n; i++) { const t = rot + (i / n) * Math.PI * 2; oval(c, col, x + Math.cos(t) * r * 0.58, y + Math.sin(t) * r * 0.58, r * 0.44, r * wide, t) }
}
// Stars, snow, crumbs: n small dots strewn over the label down to h.
export const specks = (c, col, n, r = 0.6, h = 62) => { for (let i = 0; i < n; i++) dot(c, col, (i * 37 + 5) % 100, (i * 23 + 3) % h, r * (i % 3 ? 0.7 : 1.2)) }
// Seen from above: a round top with a wavy edge, for flowers, macarons and wool.
export const frill = (c, col, x, y, r, n = 14, depth = 0.1) => {
  c.fillStyle = col; c.beginPath()
  for (let i = 0; i <= 90; i++) { const t = (i / 90) * Math.PI * 2, k = r * (1 - depth / 2 + (Math.cos(t * n) * depth) / 2); c.lineTo(x + Math.cos(t) * k, y + Math.sin(t) * k) }
  c.fill()
}
