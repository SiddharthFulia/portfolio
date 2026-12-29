// The look of Sokoban: a warehouse with brick walls, painted marks on the
// floor, crates and a worker in a yellow helmet. `u` is the size of a tile.

const TAU = Math.PI * 2

// The tiles the worker can reach: what lies outside the walls has no floor.
export function insideOf({ grid, player }) {
  const seen = new Set(), todo = [player]
  while (todo.length) {
    const [x, y] = todo.pop(), key = `${x},${y}`
    if (seen.has(key) || grid[y]?.[x] === undefined || grid[y][x] === '#') continue
    seen.add(key)
    todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1])
  }
  return seen
}

export function paintRoom(g, w, h, level, { u, left, top }) {
  const night = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7)
  night.addColorStop(0, '#33475c')
  night.addColorStop(1, '#101822')
  g.fillStyle = night
  g.fillRect(0, 0, w, h)
  g.strokeStyle = 'rgba(255,255,255,0.028)'
  g.lineWidth = 2
  g.beginPath()
  for (let x = -h; x < w; x += 44) { g.moveTo(x, h); g.lineTo(x + h, 0) }
  g.stroke()

  const { grid, rows, cols } = level, inside = insideOf(level)
  const wall = (c, r) => grid[r]?.[c] === '#'
  g.fillStyle = 'rgba(0,0,0,0.42)'
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (wall(c, r)) g.fillRect(left + c * u + u * 0.12, top + r * u + u * 0.2, u, u)

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = left + c * u, y = top + r * u
      if (inside.has(`${c},${r}`)) {
        // boards of wood, two to a tile
        for (let k = 0; k < 2; k++) {
          g.fillStyle = ['#d8b27c', '#cfa66e', '#d3ac76', '#c99f67'][(c * 3 + r * 5 + k * 2) % 4]
          g.fillRect(x, y + k * u / 2, u + 0.5, u / 2 + 0.5)
        }
        g.fillStyle = 'rgba(94,56,20,0.35)'
        g.fillRect(x, y, u, Math.max(1, u * 0.02))
        g.fillRect(x, y + u / 2, u, Math.max(1, u * 0.02))
        g.fillRect(x + ((c + r) % 2 ? 0.3 : 0.75) * u, y, Math.max(1, u * 0.02), u / 2)
        g.fillRect(x + ((c + r) % 2 ? 0.8 : 0.2) * u, y + u / 2, Math.max(1, u * 0.02), u / 2)
        if (wall(c, r - 1)) {
          const shade = g.createLinearGradient(0, y, 0, y + u * 0.42)
          shade.addColorStop(0, 'rgba(34,16,4,0.5)')
          shade.addColorStop(1, 'rgba(34,16,4,0)')
          g.fillStyle = shade
          g.fillRect(x, y, u, u * 0.42)
        }
        if (grid[r][c] === '.') drawMark(g, x + u / 2, y + u / 2, u)
      } else if (wall(c, r)) {
        const front = !wall(c, r + 1), up = front ? u * 0.58 : u
        g.fillStyle = '#7d93ab'
        g.fillRect(x, y, u + 0.5, up)
        g.fillStyle = 'rgba(255,255,255,0.16)'
        if (!wall(c, r - 1)) g.fillRect(x, y, u, u * 0.07)
        if (!wall(c - 1, r)) g.fillRect(x, y, u * 0.07, up)
        g.fillStyle = 'rgba(12,24,38,0.2)'
        if (!wall(c + 1, r)) g.fillRect(x + u * 0.93, y, u * 0.07, up)
        if (!front) continue
        g.fillStyle = '#3d4f63'
        g.fillRect(x, y + up, u + 0.5, u - up)
        for (let k = 0; k < 2; k++) {
          const by = y + up + (u - up) * k / 2
          for (let i = 0; i < 3; i++) {
            const from = Math.max(0, i * 0.5 - (k ? 0.25 : 0)), to = Math.min(1, (i + 1) * 0.5 - (k ? 0.25 : 0))
            if (to <= from) continue
            g.fillStyle = (c + i + k) % 2 ? '#597089' : '#526881'
            g.fillRect(x + (from + 0.02) * u, by + u * 0.02, (to - from - 0.04) * u, (u - up) / 2 - u * 0.04)
          }
        }
      }
    }
  }
}

function drawMark(g, x, y, u) {
  g.fillStyle = 'rgba(214,64,32,0.2)'
  g.beginPath(); g.arc(x, y, u * 0.36, 0, TAU); g.fill()
  g.strokeStyle = '#d5442a'
  g.lineWidth = u * 0.07
  g.beginPath(); g.arc(x, y, u * 0.33, 0, TAU); g.stroke()
  g.fillStyle = '#d5442a'
  g.beginPath(); g.arc(x, y, u * 0.11, 0, TAU); g.fill()
}

export function drawHint(ctx, x, y, u) {
  ctx.fillStyle = 'rgba(56,189,248,0.3)'
  ctx.strokeStyle = '#0ea5e9'
  ctx.lineWidth = u * 0.06
  ctx.beginPath(); ctx.roundRect(x + u * 0.08, y + u * 0.08, u * 0.84, u * 0.84, u * 0.14); ctx.fill(); ctx.stroke()
}

export function drawCrate(ctx, x, y, u, home) {
  const [light, main, dark, edge] = home ? ['#c5f7a8', '#6fcf56', '#3f9a38', '#1f5a22'] : ['#ffcf87', '#e39a3f', '#b56c20', '#6b3a0e']
  ctx.fillStyle = 'rgba(40,18,4,0.36)'
  ctx.beginPath(); ctx.roundRect(x + u * 0.12, y + u * 0.16, u * 0.84, u * 0.82, u * 0.1); ctx.fill()
  const a = x + u * 0.07, b = y + u * 0.05, s = u * 0.86
  const wood = ctx.createLinearGradient(0, b, 0, b + s)
  wood.addColorStop(0, light)
  wood.addColorStop(0.25, main)
  wood.addColorStop(1, dark)
  ctx.fillStyle = wood
  ctx.beginPath(); ctx.roundRect(a, b, s, s, u * 0.09); ctx.fill()
  ctx.strokeStyle = edge
  ctx.lineWidth = u * 0.035
  ctx.stroke()
  // boards, a brace across them and a frame
  ctx.beginPath()
  for (const k of [0.36, 0.64]) { ctx.moveTo(a + s * 0.16, b + s * k); ctx.lineTo(a + s * 0.84, b + s * k) }
  ctx.globalAlpha = 0.5
  ctx.stroke()
  ctx.globalAlpha = 1
  for (const [color, wide] of [[edge, 0.19], [main, 0.12]]) {
    ctx.strokeStyle = color
    ctx.lineWidth = u * wide
    ctx.lineCap = 'butt'
    ctx.beginPath(); ctx.moveTo(a + s * 0.2, b + s * 0.8); ctx.lineTo(a + s * 0.8, b + s * 0.2); ctx.stroke()
  }
  ctx.strokeStyle = edge
  ctx.lineWidth = u * 0.17
  ctx.strokeRect(a + s * 0.1, b + s * 0.1, s * 0.8, s * 0.8)
  ctx.strokeStyle = home ? '#8fe070' : '#f0b05c'
  ctx.lineWidth = u * 0.11
  ctx.strokeRect(a + s * 0.1, b + s * 0.1, s * 0.8, s * 0.8)
  ctx.fillStyle = edge
  for (const kx of [0.1, 0.9]) for (const ky of [0.1, 0.9]) { ctx.beginPath(); ctx.arc(a + s * kx, b + s * ky, u * 0.026, 0, TAU); ctx.fill() }
  if (!home) return
  const mx = a + s / 2, my = b + s / 2
  ctx.fillStyle = '#ffffff'
  ctx.beginPath(); ctx.arc(mx, my, u * 0.2, 0, TAU); ctx.fill()
  ctx.strokeStyle = '#2f8a32'
  ctx.lineWidth = u * 0.075
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.beginPath(); ctx.moveTo(mx - u * 0.095, my + u * 0.005); ctx.lineTo(mx - u * 0.02, my + u * 0.08); ctx.lineTo(mx + u * 0.105, my - u * 0.07); ctx.stroke()
}

const WAYS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }

// `stride` runs while the worker walks and moves the feet.
export function drawWorker(ctx, x, y, u, facing, stride) {
  const [fx, fy] = WAYS[facing] ?? WAYS.down, cx = x + u / 2, cy = y + u / 2
  const step = Math.sin(stride) * u * 0.07
  ctx.fillStyle = 'rgba(40,18,4,0.38)'
  ctx.beginPath(); ctx.ellipse(cx, cy + u * 0.36, u * 0.27, u * 0.09, 0, 0, TAU); ctx.fill()
  ctx.fillStyle = '#3a2a20'
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + side * u * 0.1 + fx * step * side, cy + u * 0.34 + (fy ? step * side : -Math.abs(step) * 0.3), u * 0.09, u * 0.06, 0, 0, TAU); ctx.fill() }
  const coat = ctx.createLinearGradient(cx - u * 0.2, 0, cx + u * 0.2, 0)
  coat.addColorStop(0, '#4aa3e8')
  coat.addColorStop(1, '#1f5f9e')
  ctx.fillStyle = coat
  ctx.beginPath(); ctx.roundRect(cx - u * 0.2, cy - u * 0.02, u * 0.4, u * 0.36, u * 0.12); ctx.fill()
  ctx.fillStyle = '#ffb938'
  ctx.fillRect(cx - u * 0.2, cy + u * 0.12, u * 0.4, u * 0.055)
  ctx.fillStyle = '#ffd3ad'
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + side * u * 0.23 + fx * u * 0.05, cy + u * 0.16 - side * step * 0.6 + fy * u * 0.03, u * 0.065, 0, TAU); ctx.fill() }
  ctx.beginPath(); ctx.arc(cx, cy - u * 0.13, u * 0.19, 0, TAU); ctx.fill()
  if (facing !== 'up') {
    ctx.fillStyle = '#2a1a12'
    for (const side of facing === 'down' ? [-1, 1] : [0.1, 1.15]) { ctx.beginPath(); ctx.arc(cx + (facing === 'down' ? side * u * 0.075 : fx * side * u * 0.125), cy - u * 0.1, u * 0.026, 0, TAU); ctx.fill() }
  }
  const helmet = ctx.createLinearGradient(0, cy - u * 0.4, 0, cy - u * 0.12)
  helmet.addColorStop(0, '#fff0a3')
  helmet.addColorStop(1, '#f5a80f')
  ctx.fillStyle = helmet
  ctx.beginPath(); ctx.arc(cx, cy - u * 0.17, u * 0.215, Math.PI, 0); ctx.fill()
  if (facing === 'up') { ctx.beginPath(); ctx.arc(cx, cy - u * 0.15, u * 0.2, 0, TAU); ctx.fill() }
  ctx.fillStyle = '#d98a06'
  ctx.beginPath(); ctx.roundRect(cx - u * 0.25 + fx * u * 0.06, cy - u * 0.2, u * 0.5, u * 0.055, u * 0.027); ctx.fill()
}
