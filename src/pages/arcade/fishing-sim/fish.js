// Ten kinds of fish, seen from the side, looking to the right.
//
//   drawFish(g, id)                      still, the mouth at LONG[id] / 2
//   swim(ctx, picture, id, phase, much)  the same fish moving, from its picture (fishPicture)
//   fishPicture(id, k, water)            k pixels a unit; `water` lays the colour of the depth on it
import { seeded } from '../../../components/arcade/canvasArt'

export const LONG = { minnow: 36, perch: 54, bass: 66, trout: 68, catfish: 88, tuna: 112, swordfish: 164, grouper: 104, shark: 168, anglerfish: 80 }
export const HIGH = { minnow: 16, perch: 38, bass: 42, trout: 34, catfish: 42, tuna: 62, swordfish: 74, grouper: 66, shark: 88, anglerfish: 84 }

const curve = (g, points, close = true) => { // a soft line through the points
  const n = points.length, at = (i) => points[close ? (i + n) % n : Math.max(0, Math.min(n - 1, i))]
  g.beginPath(); g.moveTo(...points[0])
  for (let i = 0; i < (close ? n : n - 1); i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]) }
}
const ramp = (g, y0, y1, colors) => { const l = g.createLinearGradient(0, y0, 0, y1); colors.forEach(([at, c]) => l.addColorStop(at, c)); return l }
const oval = (g, x, y, rx, ry, c, turn = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, 7); g.fill() }

// A fin: its outline, and rays that run from the root to the edge.
function fin(g, edge, root, [a, b], rays = 7, spiky = false) {
  g.save()
  curve(g, edge); const l = g.createLinearGradient(...root[0], ...edge[Math.floor(edge.length / 2)]); l.addColorStop(0, a); l.addColorStop(1, b)
  g.fillStyle = l; g.fill(); g.clip()
  g.strokeStyle = 'rgba(10,14,22,0.35)'; g.lineWidth = spiky ? 0.9 : 0.6; g.beginPath()
  const [p, q] = [root[0], root[1] ?? root[0]], tips = edge.filter((_, i) => i > 0)
  if (rays) for (let i = 0; i <= rays; i++) { const u = i / rays, t = tips[Math.min(tips.length - 1, Math.floor(u * tips.length))]; g.moveTo(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u); g.lineTo(t[0] + (t[0] - p[0]) * 0.3 + (u - 0.5) * 3, t[1] + (t[1] - p[1]) * 0.3) }
  g.stroke()
  g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 0.7; curve(g, edge); g.stroke()
  g.restore()
}
// The body: outline from the back and the belly, light from above, scales, what the kind wears.
function body(g, back, belly, colors, { scales = 2.6, wear, shine = 0.5 } = {}) {
  const all = [...back, ...[...belly].reverse()], ys = all.map((p) => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), x0 = Math.min(...all.map((p) => p[0])), x1 = Math.max(...all.map((p) => p[0]))
  g.save(); curve(g, all); g.fillStyle = ramp(g, y0, y1, colors); g.fill(); g.clip()
  wear?.(g)
  if (scales) {
    g.lineWidth = 0.35
    for (const [c, off] of [['rgba(10,18,26,0.26)', 0], ['rgba(255,255,255,0.2)', 0.45]]) { g.strokeStyle = c; g.beginPath(); for (let r = 0, y = y0; y < y1; y += scales * 0.62, r++) for (let x = x0 + (r % 2) * scales * 0.5; x < x1 - (x1 - x0) * 0.25; x += scales) { g.moveTo(x - off, y - scales * 0.5); g.arc(x - off, y, scales * 0.5, -1.57, 1.57) } g.stroke() }
  }
  const top = g.createLinearGradient(0, y0, 0, y1); top.addColorStop(0, `rgba(255,255,255,${shine * 0.25})`); top.addColorStop(0.2, `rgba(255,255,255,${shine})`); top.addColorStop(0.42, 'rgba(255,255,255,0)'); top.addColorStop(0.78, 'rgba(0,10,24,0)'); top.addColorStop(1, 'rgba(0,10,24,0.36)')
  g.fillStyle = top; g.fillRect(x0, y0, x1 - x0, y1 - y0)
  g.restore()
}
const eye = (g, x, y, r, ring = '#e8c04a') => { oval(g, x, y, r * 1.35, r * 1.35, 'rgba(10,14,22,0.5)'); oval(g, x, y, r * 1.15, r * 1.15, ring); oval(g, x + r * 0.08, y, r * 0.72, r * 0.72, '#0c0f16'); oval(g, x + r * 0.3, y - r * 0.36, r * 0.28, r * 0.28, '#fff') }
const stroke = (g, pts, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; curve(g, pts, false); g.stroke() }
const gill = (g, x, y, r, c = 'rgba(12,18,26,0.5)') => { g.strokeStyle = c; g.lineWidth = r * 0.1; g.beginPath(); g.ellipse(x, y, r * 0.55, r, 0, -1.35, 1.35); g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = r * 0.08; g.beginPath(); g.ellipse(x - r * 0.12, y, r * 0.55, r, 0, -1.2, 1.2); g.stroke() }
const spots = (g, seed, n, [x0, x1, y0, y1], [r0, r1], color) => { const any = seeded(seed); g.fillStyle = color; g.beginPath(); for (let i = 0; i < n; i++) { const x = x0 + any() * (x1 - x0), y = y0 + any() * (y1 - y0), r = r0 + any() * (r1 - r0); g.moveTo(x + r, y); g.ellipse(x, y, r, r * 0.8, any() * 3, 0, 7) } g.fill() }

const KIND = {
  minnow(g) {
    fin(g, [[-12, -0.6], [-18, -5.4], [-16, 0], [-18, 5.4], [-12, 0.6]], [[-12, 0]], ['#93b4c4', '#d8eef2'], 6); fin(g, [[-1, -3.6], [-3.6, -7.2], [-6, -2.8]], [[-1, -3.4], [-6, -2.6]], ['#7fa3b4', '#cfe6ec'], 4); fin(g, [[-3, 3], [-6, 6], [-7.4, 2.4]], [[-3, 3], [-7, 2.4]], ['#a9c6cf', '#e6f6f6'], 3)
    body(g, [[-12.6, -1.2], [-7, -2.8], [2, -4], [10, -3.4], [16, -1], [18, 0.4]], [[-12.6, 1.2], [-7, 2.7], [2, 3.9], [10, 3.2], [15, 2]], [[0, '#3f6f86'], [0.34, '#86b8c4'], [0.52, '#eaf6f2'], [1, '#ffffff']], { scales: 1.6, wear: (q) => stroke(q, [[-13, 0], [0, -0.4], [12, -0.2]], '#2c4c60', 1.2), shine: 0.65 })
    gill(g, 9.6, 0.2, 2.7); fin(g, [[8.4, 1], [4.6, 4], [5.4, 1.2]], [[8.4, 1]], ['#cfe6ea', '#ffffff'], 3); eye(g, 13.4, -0.9, 1.35, '#f3f0dc'); stroke(g, [[17.8, 0.5], [15.6, 1.3]], '#35505e', 0.5)
  },
  perch(g) {
    fin(g, [[-18, -1.6], [-27, -9], [-24, 0], [-27, 9], [-18, 1.6]], [[-18, 0]], ['#c2542a', '#f08a4a'], 9); fin(g, [[12, -9], [9, -17], [4, -18.4], [-1, -16.4], [-4, -9]], [[12, -9], [-4, -9]], ['#5a6a32', '#8f9c56'], 9, true); fin(g, [[-6, -8], [-8, -13], [-14, -10], [-14, -5]], [[-6, -8], [-14, -5]], ['#7a7a38', '#b4a862'], 6)
    fin(g, [[-6, 7.6], [-8, 14], [-14, 9], [-13, 4.6]], [[-6, 7.6], [-13, 4.6]], ['#d8481f', '#ff8a4e'], 6); fin(g, [[9, 8.6], [4, 15.6], [2, 9]], [[9, 8.6], [2, 9]], ['#d8481f', '#ff8a4e'], 5)
    body(g, [[-19, -2], [-12, -5.4], [-2, -9.6], [9, -10.4], [18, -7], [24, -2], [27, 1]], [[-19, 2], [-12, 5.2], [-2, 8.8], [9, 9.4], [18, 7], [24, 4]], [[0, '#4e5c26'], [0.3, '#96973c'], [0.62, '#d9c25e'], [0.86, '#f6efcc'], [1, '#fffbe8']], { scales: 2.3, wear: (q) => { q.fillStyle = 'rgba(38,46,20,0.72)'; for (const [x, w, d] of [[13, 3.2, 6], [7, 3.6, 7], [0.6, 3.8, 7.4], [-5.4, 3.2, 6], [-10.6, 2.6, 4.6], [-15, 2, 3]]) { q.beginPath(); q.moveTo(x - w / 2, -12); q.quadraticCurveTo(x + 0.6, -2, x - 0.4, d); q.quadraticCurveTo(x + w * 0.4, -2, x + w / 2, -12); q.fill() } } })
    gill(g, 14.6, 0.6, 7); fin(g, [[12, 2], [4, 7.6], [4.4, 2]], [[12, 2]], ['#d98a3a', '#ffd08a'], 6); eye(g, 20.4, -2.6, 1.9); stroke(g, [[27, 1.2], [24.6, 2.6], [21.6, 3.2]], '#4a3c1c', 0.8)
  },
  bass(g) {
    fin(g, [[-23, -2.4], [-33, -10], [-30, 0], [-33, 10], [-23, 2.4]], [[-23, 0]], ['#3d5236', '#7f9468'], 10); fin(g, [[12, -10], [8, -16.4], [0, -16], [-5, -9.6]], [[12, -10], [-5, -9.6]], ['#33462e', '#6c8258'], 9, true); fin(g, [[-6, -9.4], [-9, -17], [-17, -12.6], [-17, -6]], [[-6, -9.4], [-17, -6]], ['#3d5236', '#8ba274'], 8)
    fin(g, [[-9, 8], [-12, 14.6], [-18, 10], [-17, 5]], [[-9, 8], [-17, 5]], ['#5d7048', '#a9b98a'], 6); fin(g, [[9, 9.6], [4, 16], [1.4, 10]], [[9, 9.6], [1.4, 10]], ['#5d7048', '#b7c698'], 5)
    body(g, [[-24, -2.6], [-15, -6.6], [-3, -10.4], [9, -11.4], [20, -8.6], [28, -3.6], [32, 0]], [[-24, 2.6], [-15, 6.6], [-3, 10.2], [9, 10.8], [20, 9.4], [28, 7], [33, 3.4]], [[0, '#22401f'], [0.3, '#4e7a35'], [0.55, '#a8b96c'], [0.8, '#eef0d4'], [1, '#ffffff']], { scales: 2.7, wear: (q) => { const any = seeded(4); q.fillStyle = 'rgba(22,38,18,0.72)'; q.beginPath(); for (let i = 0; i < 13; i++) { const x = -23 + i * 3.4, h = 1.6 + any() * 2.4; q.moveTo(x + 3, 0); q.ellipse(x, any() * 1.4 - 0.4, 2.6 + any(), h, any(), 0, 7) } q.fill(); spots(q, 9, 26, [-18, 14, -10, -3], [0.4, 1.1], 'rgba(20,36,16,0.55)') } })
    gill(g, 15.6, 1, 8); fin(g, [[13, 3.6], [4, 9.4], [4.6, 3.4]], [[13, 3.6]], ['#86986a', '#cfdab2'], 6); eye(g, 23.4, -3.4, 1.9, '#d8863a')
    stroke(g, [[32.6, 1.4], [28, 4], [21, 5]], '#1e2a18', 1); stroke(g, [[33, 3.4], [28, 6.6], [21.6, 6.6]], 'rgba(30,42,24,0.5)', 0.6)
  },
  trout(g) {
    fin(g, [[-24, -2.2], [-34, -8.4], [-32.6, 0], [-34, 8.4], [-24, 2.2]], [[-24, 0]], ['#7a7444', '#b9a765'], 10); fin(g, [[4, -8.4], [0, -15.6], [-8, -13], [-9, -7.4]], [[4, -8.4], [-9, -7.4]], ['#6d6a3c', '#b5a868'], 8); fin(g, [[-15, -5.6], [-19, -9], [-20, -6.4], [-18.4, -4.4]], [[-15, -5.6], [-18, -4.4]], ['#8a6a3a', '#c98a5a'], 2)
    fin(g, [[-11, 6.4], [-15, 12], [-19, 8], [-18, 4.2]], [[-11, 6.4], [-18, 4.2]], ['#b06a48', '#e8a27a'], 5); fin(g, [[3, 8], [-2, 13.6], [-4.4, 7.8]], [[3, 8], [-4.4, 7.8]], ['#b06a48', '#f0b48c'], 5)
    body(g, [[-25, -2.4], [-15, -5.4], [-3, -8.2], [10, -8.6], [22, -6.2], [30, -2], [34, 0.8]], [[-25, 2.4], [-15, 5], [-3, 7.8], [10, 8], [22, 6.6], [30, 4.2]], [[0, '#4b5a2e'], [0.3, '#8d9a58'], [0.46, '#d98a84'], [0.6, '#e6a79a'], [0.78, '#f4ecd6'], [1, '#ffffff']], { scales: 1.9, wear: (q) => { spots(q, 3, 74, [-24, 28, -8.6, 0.4], [0.35, 0.95], 'rgba(28,28,18,0.8)'); spots(q, 14, 9, [-18, 14, -1, 3.4], [0.8, 1.3], '#c93a2c') } })
    gill(g, 18.4, 0.4, 6); fin(g, [[16.6, 3], [8, 8.6], [8, 3]], [[16.6, 3]], ['#b98a5c', '#efc79a'], 6); eye(g, 25.4, -2, 1.7); stroke(g, [[33.6, 1.2], [30, 2.6], [25.6, 2.6]], '#3a3420', 0.8)
  },
  catfish(g) {
    fin(g, [[-31, -3], [-43, -8], [-44, 0], [-43, 8], [-31, 3]], [[-31, 0]], ['#3f3948', '#6e657c'], 10); fin(g, [[13, -9.6], [9, -20], [5, -17], [4, -9.8]], [[13, -9.6], [4, -9.8]], ['#3a3444', '#7a7088'], 5, true); fin(g, [[-18, -6], [-24, -9.6], [-26, -5]], [[-18, -6], [-26, -5]], ['#4a4356', '#6e657c'], 2)
    fin(g, [[-2, 9.4], [-8, 14.6], [-24, 11.6], [-27, 4.4]], [[-2, 9.4], [-27, 4.4]], ['#4a4356', '#857b94'], 14); fin(g, [[9, 10], [3, 16], [1, 10]], [[9, 10], [1, 10]], ['#4a4356', '#857b94'], 5)
    body(g, [[-32, -3], [-20, -6.4], [-4, -9.6], [12, -10.6], [27, -9.4], [38, -5.4], [43, 0]], [[-32, 3], [-20, 6.6], [-4, 10.4], [12, 11.4], [27, 9.4], [38, 6.4], [42.6, 3]], [[0, '#2c2734'], [0.4, '#5d5468'], [0.66, '#9a8fa0'], [0.86, '#e2d6d4'], [1, '#f6ece6']], { scales: 0, wear: (q) => spots(q, 6, 44, [-30, 34, -9, 4], [0.6, 2.2], 'rgba(28,24,36,0.32)'), shine: 0.42 })
    gill(g, 24, 1.6, 8); fin(g, [[21, 5], [9, 13], [10, 5.4]], [[21, 5]], ['#57506a', '#938aa6'], 6); eye(g, 34, -3.6, 1.5, '#cfc6a0'); stroke(g, [[43, 1.4], [38, 3.4], [32, 3.8]], '#241f2c', 1.1)
    for (const [p, w] of [[[[41, 0], [47, -5], [54, -4]], 1], [[[40, 3.6], [47, 9], [45, 15]], 1.1], [[[36, 5.8], [38, 12], [33, 17]], 0.9], [[[39, 5], [43, 11], [39, 15]], 0.8]]) { stroke(g, p, '#2e2838', w); stroke(g, p.map(([x, y]) => [x - 0.2, y - 0.3]), '#9b90a8', w * 0.35) }
  },
  tuna(g) {
    g.fillStyle = '#16263f'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-41, s); g.quadraticCurveTo(-47, s * 8, -56, s * 24); g.quadraticCurveTo(-49, s * 12, -47.4, 0); g.fill() }
    fin(g, [[18, -15], [12, -23], [3, -18], [0, -15]], [[18, -15], [0, -15]], ['#1d3454', '#4b6c92'], 8, true); fin(g, [[-4, -14], [-13, -27], [-12, -13]], [[-4, -14], [-12, -13]], ['#e0a92c', '#ffd75e'], 4); fin(g, [[-6, 14], [-15, 27], [-14, 12]], [[-6, 14], [-14, 12]], ['#e0a92c', '#ffd75e'], 4)
    g.fillStyle = '#f2bf3a'; for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const x = -17 - i * 3.6, y = s * (12.4 - i * 1.5); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3.4, y + s * 3); g.lineTo(x - 2.6, y - s * 0.4); g.fill() }
    body(g, [[-43, -1.4], [-30, -6], [-12, -13.4], [8, -16.4], [28, -14], [44, -7], [55, 1]], [[-43, 1.4], [-30, 6], [-12, 13.4], [8, 16.2], [28, 13.4], [44, 8], [53, 3.6]], [[0, '#0f2038'], [0.3, '#24507e'], [0.46, '#6fa0bf'], [0.6, '#d3e3ea'], [1, '#ffffff']], { scales: 0, wear: (q) => { q.strokeStyle = 'rgba(255,255,255,0.35)'; q.lineWidth = 1; for (let i = 0; i < 9; i++) stroke(q, [[-30 + i * 7, 3], [-32 + i * 7, 9], [-30 + i * 7, 15]], 'rgba(120,150,170,0.35)', 1) }, shine: 0.55 })
    gill(g, 31, 0.6, 11); fin(g, [[29, 3], [10, 8.6], [12, 2.6]], [[29, 3]], ['#1d3454', '#5f83a6'], 5); eye(g, 44, -2.2, 2.3, '#e9edf0'); stroke(g, [[54.6, 1.8], [48, 4], [43, 4.4]], '#12203a', 1)
  },
  swordfish(g) {
    g.fillStyle = '#221c40'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-63, s); g.quadraticCurveTo(-69, s * 10, -81, s * 28); g.quadraticCurveTo(-73, s * 12, -70, 0); g.fill() }
    fin(g, [[14, -12], [9, -34], [2, -20], [-7, -11.6]], [[14, -12], [-7, -11.6]], ['#2a2350', '#5e5694'], 6); fin(g, [[-42, -6], [-48, -11], [-49, -5]], [[-42, -6], [-49, -5]], ['#2a2350', '#5e5694'], 2); fin(g, [[-22, 9], [-32, 21], [-31, 7]], [[-22, 9], [-31, 7]], ['#3a3266', '#6d65a4'], 4)
    g.fillStyle = ramp(g, -3, 4, [[0, '#2b2550'], [1, '#c3bfe0']]); g.beginPath(); g.moveTo(31, -4); g.quadraticCurveTo(56, -1, 82, 1.4); g.quadraticCurveTo(56, 3, 32, 4); g.fill()
    body(g, [[-65, -1.6], [-48, -5.4], [-24, -10.6], [0, -13], [18, -11.4], [30, -6], [38, 0]], [[-65, 1.6], [-48, 5], [-24, 9.6], [0, 11.8], [18, 10.4], [30, 6.6], [37, 3]], [[0, '#1d1838'], [0.34, '#453c7c'], [0.52, '#8d88bb'], [0.68, '#dcdcec'], [1, '#ffffff']], { scales: 0, shine: 0.55 })
    gill(g, 18, 0.6, 8.6); fin(g, [[14, 6], [-1, 20], [2, 6.6]], [[14, 6]], ['#322a5e', '#6d65a4'], 5); eye(g, 27.6, -1.6, 2.6, '#d5e4f0'); stroke(g, [[37, 3.2], [31, 4], [26, 4]], '#1d1838', 0.9)
  },
  grouper(g) {
    fin(g, [[-33, -5], [-46, -13], [-51, 0], [-46, 13], [-33, 5]], [[-33, 0]], ['#7a4a20', '#b87a36'], 12); fin(g, [[22, -17], [16, -26], [4, -28], [-10, -26], [-26, -21], [-28, -10]], [[22, -17], [-28, -10]], ['#6a3e1c', '#b0722f'], 16, true); fin(g, [[-10, 16], [-14, 26], [-26, 20], [-26, 9]], [[-10, 16], [-26, 9]], ['#7a4a20', '#c98a40'], 8); fin(g, [[18, 18], [10, 29], [6, 19]], [[18, 18], [6, 19]], ['#7a4a20', '#c98a40'], 6)
    body(g, [[-35, -5.4], [-24, -11.6], [-6, -18.4], [14, -20], [32, -14.6], [45, -5], [51, 2]], [[-35, 5.4], [-24, 11], [-6, 17], [14, 19.4], [32, 17.6], [44, 13], [51, 7.6]], [[0, '#5a3114'], [0.36, '#a8652a'], [0.62, '#d69a52'], [0.86, '#f0cf9a'], [1, '#f8e6c4']], { scales: 3.4, wear: (q) => { spots(q, 8, 26, [-34, 30, -18, 12], [2.4, 5], 'rgba(82,42,16,0.42)'); spots(q, 21, 90, [-34, 42, -18, 16], [0.4, 1], 'rgba(60,28,10,0.55)') } })
    gill(g, 24, 2, 14); fin(g, [[21, 6], [4, 17], [5, 5]], [[21, 6]], ['#93591f', '#e0a75c'], 8); eye(g, 35, -5.6, 2.8, '#f0c060'); stroke(g, [[51, 4], [43, 9], [33, 10.4]], '#3e2210', 1.5); stroke(g, [[51, 7.4], [43, 12.6], [34, 13]], 'rgba(62,34,16,0.5)', 0.9)
  },
  shark(g) {
    g.fillStyle = ramp(g, -34, 22, [[0, '#59707e'], [1, '#3b4d5a']]); g.beginPath(); g.moveTo(-60, -2); g.quadraticCurveTo(-68, -12, -84, -36); g.quadraticCurveTo(-76, -14, -73.6, -2); g.quadraticCurveTo(-74, 8, -78, 18); g.quadraticCurveTo(-68, 10, -60, 3); g.fill()
    fin(g, [[12, -16], [2, -40], [-3, -36], [-8, -15]], [[12, -16], [-8, -15]], ['#4a606e', '#6f8896'], 0); fin(g, [[-38, -7], [-45, -13], [-46, -6]], [[-38, -7], [-46, -6]], ['#4a606e', '#6f8896'], 0); fin(g, [[-36, 6], [-43, 13], [-44, 5]], [[-36, 6], [-44, 5]], ['#4a606e', '#8ba1ad'], 0); fin(g, [[-14, 13], [-24, 22], [-24, 11]], [[-14, 13], [-24, 11]], ['#4a606e', '#8ba1ad'], 0)
    body(g, [[-62, -2.6], [-46, -6.6], [-22, -13], [4, -17.4], [30, -16.4], [54, -11.6], [74, -4.6], [84, 0]], [[-62, 2.6], [-46, 6], [-22, 11.6], [4, 14.8], [30, 13.6], [54, 9.4], [72, 5]], [[0, '#3e5463'], [0.42, '#6d8796'], [0.55, '#8ba3ae'], [0.6, '#e6eef0'], [1, '#ffffff']], { scales: 0, wear: (q) => spots(q, 11, 60, [-60, 70, -16, -1], [0.3, 0.8], 'rgba(30,44,54,0.35)'), shine: 0.42 })
    g.strokeStyle = 'rgba(24,36,46,0.7)'; g.lineWidth = 1.1; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(33 + i * 3.6, -5.4 + i * 0.4); g.quadraticCurveTo(30.6 + i * 3.6, 0, 33.6 + i * 3.6, 5 - i * 0.4); g.stroke() }
    fin(g, [[30, 7], [10, 34], [7, 31], [14, 9]], [[30, 7], [14, 9]], ['#4a606e', '#7f96a3'], 0); eye(g, 64, -3.4, 1.9, '#26323a')
    g.fillStyle = '#4a1f2a'; g.beginPath(); g.moveTo(73, 3.4); g.quadraticCurveTo(64, 7.4, 55, 6.4); g.quadraticCurveTo(64, 9.4, 72, 5.4); g.fill(); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 7; i++) { const x = 57 + i * 2.2, y = 6.6 - Math.abs(i - 1) * 0.36; g.moveTo(x, y); g.lineTo(x + 0.9, y + 1.8); g.lineTo(x + 1.8, y) } g.fill()
  },
  anglerfish(g) {
    fin(g, [[-24, -4], [-38, -10], [-41, 0], [-38, 10], [-24, 4]], [[-24, 0]], ['#3a2238', '#7a4a6a'], 8); fin(g, [[-6, -20], [-14, -30], [-24, -20], [-22, -10]], [[-6, -20], [-22, -10]], ['#3a2238', '#7a4a6a'], 6, true); fin(g, [[-8, 20], [-16, 29], [-24, 18], [-20, 10]], [[-8, 20], [-20, 10]], ['#3a2238', '#7a4a6a'], 6)
    body(g, [[-26, -4], [-18, -13], [-4, -21], [12, -21.4], [25, -13], [30, -5]], [[-26, 4], [-18, 13], [-4, 21.6], [12, 24], [26, 20], [36, 9]], [[0, '#231426'], [0.4, '#54304e'], [0.75, '#7a4a62'], [1, '#4a2a40']], { scales: 0, wear: (q) => { spots(q, 5, 46, [-26, 24, -18, 20], [0.7, 2.2], 'rgba(20,10,24,0.5)'); spots(q, 31, 26, [-22, 20, -16, 18], [0.4, 0.9], 'rgba(214,150,190,0.55)') }, shine: 0.26 })
    g.fillStyle = '#12060f'; g.beginPath(); g.moveTo(31, -5); g.quadraticCurveTo(16, -2, 6, 7); g.quadraticCurveTo(18, 15, 35, 9); g.quadraticCurveTo(30, 3, 31, -5); g.fill()
    g.fillStyle = '#f6f0dc'; g.beginPath(); for (let i = 0; i < 6; i++) { const x = 10 + i * 4, y = 4.4 - i * 1.7, h = 5 + (i % 2) * 2.6; g.moveTo(x, y); g.lineTo(x + 1.6, y + h); g.lineTo(x + 2.4, y - 0.6) } for (let i = 0; i < 6; i++) { const x = 11 + i * 4.2, y = 10.8 + Math.sin(i * 0.8) * 1.6, h = 4.4 + ((i + 1) % 2) * 3; g.moveTo(x, y); g.lineTo(x + 1.3, y - h); g.lineTo(x + 2.4, y) } g.fill()
    stroke(g, [[30.4, -5.4], [17, -3], [5, 7]], '#8f5a78', 1.2); stroke(g, [[6, 7.6], [18, 15.4], [35.6, 9.4]], '#8f5a78', 1.4); eye(g, 13, -9.6, 2.7, '#bfe8d8'); fin(g, [[-2, 8], [-14, 16], [-13, 5]], [[-2, 8]], ['#4a2a46', '#8f5a80'], 6)
    stroke(g, [[8, -20.6], [16, -36], [31, -33], [36, -24]], '#54304e', 1.5); const l = g.createRadialGradient(36, -21, 0, 36, -21, 13); l.addColorStop(0, 'rgba(210,255,240,1)'); l.addColorStop(0.3, 'rgba(110,240,214,0.75)'); l.addColorStop(1, 'rgba(60,220,200,0)'); g.fillStyle = l; g.fillRect(23, -34, 26, 26); oval(g, 36, -21, 3, 3.6, '#f2fff8')
  },
}
export const drawFish = (g, id) => KIND[id](g)

const PAD = 10
const WATER = { shallow: null, mid: ['rgba(20,90,104,0.24)'], deep: ['rgba(8,52,78,0.34)'], abyss: ['rgba(4,20,40,0.16)'] }
export function fishPicture(id, k, zone) {
  const w = LONG[id] + PAD * 2 + 12, h = HIGH[id] + PAD, c = document.createElement('canvas')
  c.width = Math.ceil(w * k); c.height = Math.ceil(h * k)
  const g = c.getContext('2d')
  g.setTransform(k, 0, 0, k, c.width / 2, c.height / 2)
  KIND[id](g)
  if (WATER[zone]) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = WATER[zone][0]; g.fillRect(-w, -h, w * 2, h * 2) }
  return { c, w, h }
}
// The body bends from the gills to the tail: narrow strips, each a little shorter and
// a little shifted. The head stays where it is.
const STRIPS = 15
export function swim(ctx, { c, w, h }, phase, much = 1) {
  const sw = c.width / STRIPS, dw = w / STRIPS
  let x = w / 2, lift = 0
  for (let i = STRIPS - 1; i >= 0; i--) {
    const u = Math.max(0, 1 - (i + 0.5) / STRIPS - 0.22) / 0.78, wave = Math.sin(phase - u * 3.4), wide = dw * (1 - 0.34 * u * u * much * (0.5 + 0.5 * wave)), next = Math.sin(phase * 1 - u * 3.4 + 0.6) * u * u * h * 0.055 * much
    x -= wide
    ctx.save(); ctx.transform(1, (lift - next) / wide, 0, 1, x, next)
    ctx.drawImage(c, i * sw, 0, sw, c.height, 0, -h / 2, wide + 0.35, h)
    ctx.restore()
    lift = next
  }
}
