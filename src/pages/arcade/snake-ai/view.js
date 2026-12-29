// What Snake AI shows: one large board with the best snake alive, the whole
// population as small boards, and under them the net and the progress. All of it
// is laid out in the pixels of the page, so that the words stay readable.

const TAU = Math.PI * 2
const PAD = 12
const FONT = 'Poppins, sans-serif'

// The small boards as large as `n` of them fit into w x h.
function pack(n, w, h, gap) {
  let best = { size: 0, cols: 1 }
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols)
    const size = Math.floor(Math.min((w - gap * (cols - 1)) / cols, (h - gap * (rows - 1)) / rows))
    if (size > best.size) best = { size, cols, rows }
  }
  return best
}

export function layout(w, h, n) {
  const beside = w > h * 1.05, small = Math.min(w, h) < 480, head = 26, gap = small ? 4 : 7
  if (beside) {
    const hero = Math.floor(Math.min(h - PAD * 2 - head, (w - PAD * 3) * 0.6))
    const x = PAD * 2 + hero, wide = w - x - PAD, low = small ? 74 : Math.min(180, Math.max(104, h * 0.24))
    const room = h - PAD * 3 - head - low
    return { small, gap, hero: { x: PAD, y: Math.round((h - hero + head) / 2), size: hero }, crowd: { x, y: PAD + head, w: wide, h: room, ...pack(n, wide, room, gap) }, panel: { x, y: h - PAD - low, w: wide, h: low } }
  }
  const low = small ? 74 : 130, hero = Math.floor(Math.min(w - PAD * 2, (h - low - head * 2 - PAD * 4) * 0.62))
  const y = PAD * 2 + head * 2 + hero, room = h - y - low - PAD * 2, wide = w - PAD * 2
  return { small, gap, hero: { x: Math.round((w - hero) / 2), y: PAD + head, size: hero }, crowd: { x: PAD, y, w: wide, h: room, ...pack(n, wide, room, gap) }, panel: { x: PAD, y: h - PAD - low, w: wide, h: low } }
}

// The lawn of a board is the same in every frame, so it is painted once per size.
const lawns = new Map()
function lawn(size, cells, k) {
  const key = `${size}/${k}`
  if (lawns.has(key)) return lawns.get(key)
  if (lawns.size > 12) lawns.clear()
  const c = document.createElement('canvas')
  c.width = c.height = Math.max(1, Math.round(size * k))
  const g = c.getContext('2d')
  g.scale(c.width / size, c.height / size)
  g.beginPath(); g.roundRect(0, 0, size, size, Math.min(16, size * 0.05)); g.clip()
  g.fillStyle = '#17442c'
  g.fillRect(0, 0, size, size)
  const u = size / cells
  g.fillStyle = '#1b4e33'
  for (let y = 0; y < cells; y++) for (let x = y % 2; x < cells; x += 2) g.fillRect(x * u, y * u, u, u)
  const light = g.createRadialGradient(size * 0.4, size * 0.3, 0, size * 0.5, size * 0.5, size * 0.8)
  light.addColorStop(0, 'rgba(190,255,190,0.13)')
  light.addColorStop(1, 'rgba(0,14,8,0.45)')
  g.fillStyle = light
  g.fillRect(0, 0, size, size)
  lawns.set(key, c)
  return c
}

function drawSnake(ctx, snake, x, y, u, large) {
  const at = ([cx, cy]) => [x + (cx + 0.5) * u, y + (cy + 0.5) * u]
  for (const f of snake.foods) {
    const [fx, fy] = at(f)
    ctx.fillStyle = '#ff5a4f'
    ctx.beginPath(); ctx.arc(fx, fy, large ? u * 0.38 : Math.max(2, u * 0.55), 0, TAU); ctx.fill()
    if (!large) continue
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.beginPath(); ctx.arc(fx - u * 0.12, fy - u * 0.14, u * 0.09, 0, TAU); ctx.fill()
    ctx.fillStyle = '#7ddc4f'
    ctx.beginPath(); ctx.ellipse(fx + u * 0.12, fy - u * 0.42, u * 0.17, u * 0.08, -0.6, 0, TAU); ctx.fill()
  }
  const body = snake.body
  if (!body.length) return
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const [color, wide] of large ? [['#0c5a45', 0.86], ['#2dd4a0', 0.7]] : [['#2dd4a0', 0.8]]) {
    ctx.strokeStyle = snake.alive ? color : '#6b7a74'
    ctx.lineWidth = large ? u * wide : Math.max(3, u * wide)
    ctx.beginPath()
    body.forEach((c, i) => { const p = at(c); if (i) ctx.lineTo(...p); else ctx.moveTo(...p) })
    if (body.length === 1) ctx.lineTo(...at(body[0]))
    ctx.stroke()
  }
  const [hx, hy] = at(body[0])
  ctx.fillStyle = snake.alive ? '#b9fbd8' : '#9aa8a2'
  ctx.beginPath(); ctx.arc(hx, hy, large ? u * 0.46 : Math.max(2, u * 0.5), 0, TAU); ctx.fill()
  if (!large) return
  const [nx, ny] = body[1] ? at(body[1]) : [hx - u, hy], a = Math.atan2(hy - ny, hx - nx)
  for (const side of [-1, 1]) {
    const ex = hx + Math.cos(a + side * 0.75) * u * 0.25, ey = hy + Math.sin(a + side * 0.75) * u * 0.25
    ctx.fillStyle = '#ffffff'
    ctx.beginPath(); ctx.arc(ex, ey, u * 0.13, 0, TAU); ctx.fill()
    ctx.fillStyle = '#10231b'
    ctx.beginPath(); ctx.arc(ex + Math.cos(a) * u * 0.04, ey + Math.sin(a) * u * 0.04, u * 0.07, 0, TAU); ctx.fill()
  }
}

const words = (ctx, text, x, y, { size = 13, weight = 600, color = '#e8edf2', align = 'left' } = {}) => {
  ctx.font = `${weight} ${size}px ${FONT}`
  ctx.textAlign = align
  ctx.fillStyle = color
  ctx.fillText(text, x, y)
}

const card = (ctx, x, y, w, h) => {
  ctx.fillStyle = 'rgba(255,255,255,0.045)'
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.11)'
  ctx.lineWidth = 1
  ctx.stroke()
}

export function drawAll(ctx, box, k, s, hero, { cells, inputs, hidden }) {
  const { hero: big, crowd, panel, gap, small } = box
  // the best snake alive
  words(ctx, 'Best alive', big.x, big.y - 9, { size: 14, color: '#ffc857' })
  words(ctx, `${hero.score} eaten, ${hero.steps} steps`, big.x + big.size, big.y - 9, { size: 13, weight: 500, color: '#b9c3cd', align: 'right' })
  ctx.drawImage(lawn(big.size, cells, k), big.x, big.y, big.size, big.size)
  drawSnake(ctx, hero, big.x, big.y, big.size / cells, true)

  // the whole population
  words(ctx, `Generation ${s.gen}`, crowd.x, crowd.y - 9, { size: 14 })
  words(ctx, `${s.pop.filter((sn) => sn.alive).length} of ${s.pop.length} alive`, crowd.x + crowd.w, crowd.y - 9, { size: 13, weight: 500, color: '#b9c3cd', align: 'right' })
  if (crowd.size > 12) {
    const used = crowd.cols * (crowd.size + gap) - gap, left = crowd.x + Math.max(0, (crowd.w - used) / 2)
    const tile = lawn(crowd.size, cells, k)
    s.pop.forEach((snake, i) => {
      const x = Math.round(left + (i % crowd.cols) * (crowd.size + gap)), y = Math.round(crowd.y + Math.floor(i / crowd.cols) * (crowd.size + gap))
      ctx.globalAlpha = snake.alive ? 1 : 0.4
      ctx.drawImage(tile, x, y, crowd.size, crowd.size)
      drawSnake(ctx, snake, x, y, crowd.size / cells, false)
      ctx.globalAlpha = 1
      if (snake === hero) {
        ctx.strokeStyle = '#ffc857'
        ctx.lineWidth = 2
        ctx.beginPath(); ctx.roundRect(x - 1, y - 1, crowd.size + 2, crowd.size + 2, 5); ctx.stroke()
      }
    })
  }

  // the net, turned on its side: one column per input
  const half = (panel.w - gap - 4) / 2, inset = small ? 8 : 12, line = small ? 20 : 26
  card(ctx, panel.x, panel.y, half, panel.h)
  words(ctx, small ? 'Its net' : 'Its net, first layer', panel.x + inset, panel.y + line - 5, { size: 12 })
  const nx = panel.x + inset, ny = panel.y + line + 2, cw = (half - inset * 2) / inputs, ch = (panel.h - line - 2 - inset) / hidden
  for (let i = 0; i < inputs; i++) {
    for (let j = 0; j < hidden; j++) {
      const v = Math.max(-1, Math.min(1, hero.genome[i * hidden + j]))
      ctx.fillStyle = v > 0 ? `rgba(255,176,72,${0.12 + v * 0.88})` : `rgba(82,170,255,${0.12 - v * 0.88})`
      ctx.fillRect(nx + i * cw, ny + j * ch, Math.max(1, cw - 1), Math.max(1, ch - 1))
    }
  }

  // the best of each generation
  const gx = panel.x + half + gap + 4
  card(ctx, gx, panel.y, half, panel.h)
  const most = Math.max(3, ...s.history)
  words(ctx, small ? 'Progress' : 'Best of each generation', gx + inset, panel.y + line - 5, { size: 12 })
  const top = panel.y + line + 4, foot = panel.y + panel.h - inset, x0 = gx + inset, wide = half - inset * 2
  if (s.history.length < 2) {
    words(ctx, small ? 'Soon' : 'After two generations', x0, (top + foot) / 2 + 4, { size: 12, weight: 500, color: '#8d99a5' })
    return
  }
  const point = (v, i) => [x0 + i / (s.history.length - 1) * wide, foot - v / most * (foot - top - 4)]
  ctx.beginPath()
  s.history.forEach((v, i) => { if (i) ctx.lineTo(...point(v, i)); else ctx.moveTo(...point(v, i)) })
  ctx.strokeStyle = '#3ddc97'
  ctx.lineWidth = 2.5
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.lineTo(x0 + wide, foot); ctx.lineTo(x0, foot)
  ctx.fillStyle = 'rgba(61,220,151,0.16)'
  ctx.fill()
  words(ctx, `most ${most}`, gx + half - inset, panel.y + line - 5, { size: 12, weight: 500, color: '#b9c3cd', align: 'right' })
}
