// Paints the skyline once per size, as data for the shader:
//   land    red = far shore, green = the plant, pylons and trees, blue = reeds in front
//   lights  windows, street lamps and the red lamps on the stack, on black
// Both cover the full width and the lowest `TALL` share of the picture.
export const TALL = 0.62

// The same trees every time.
function random(seed) {
  let s = seed
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
}

const canvas = (w, h) => {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const g = c.getContext('2d')
  g.fillStyle = '#000'
  g.fillRect(0, 0, w, h)
  g.globalCompositeOperation = 'lighter'
  return [c, g]
}

export function paintSkyline(w, h, horizon) {
  const H = Math.round(h * TALL)
  const [land, g] = canvas(w, H)
  const [lights, l] = canvas(w, H)
  const base = H - horizon * h // canvas y of the shore line
  const wide = w > h
  const rnd = random(7)
  const box = (x, up, bw, bh) => g.fillRect(x, base - up - bh, bw, bh + 1)
  const lamp = (x, y, r, color) => {
    const glow = l.createRadialGradient(x, y, 0, x, y, r)
    glow.addColorStop(0, color); glow.addColorStop(0.22, color); glow.addColorStop(1, '#000')
    l.fillStyle = glow
    l.fillRect(x - r, y - r, r * 2, r * 2)
  }

  // ── Far shore: low woods, and Pripyat's blocks on the left ──
  g.fillStyle = '#f00'
  g.beginPath(); g.moveTo(0, base + 1)
  for (let x = 0; x <= w; x += 3) {
    const n = Math.sin(x * 0.011) * 0.4 + Math.sin(x * 0.037 + 2) * 0.3 + Math.sin(x * 0.21) * 0.12 + rnd() * 0.22
    g.lineTo(x, base - h * (0.014 + 0.006 * n))
  }
  g.lineTo(w, base + 1); g.fill()
  const town = wide ? 0.05 : 0.03
  for (let i = 0; i < (wide ? 11 : 4); i++) {
    const bw = h * (0.02 + rnd() * 0.034), bh = h * (rnd() > 0.72 ? 0.042 : 0.02 + rnd() * 0.012), x = w * town + i * h * 0.047 + rnd() * h * 0.012
    box(x, 0, bw, bh)
    const room = Math.max(3, h * 0.0056)
    for (let wx = x + room * 0.8; wx < x + bw - room * 0.5; wx += room) for (let wy = room * 0.8; wy < bh - room * 0.4; wy += room) {
      if (rnd() > 0.7) lamp(wx, base - wy, room * 0.42, rnd() > 0.25 ? '#c48d4a' : '#8f97a8')
    }
  }

  // ── The plant ──
  g.fillStyle = '#0f0'
  g.strokeStyle = '#0f0'
  const m = h * (wide ? 0.00118 : 0.00086) // one metre
  const block = (x, tall) => { // one reactor hall with its lower wings
    box(x - 36 * m, 0, 72 * m, tall * 0.76 * m)
    box(x - 25 * m, 0, 50 * m, tall * m)
    box(x + 8 * m, tall * m, 10 * m, 5 * m)
  }
  const stack = (x, from, to, half) => {
    g.beginPath()
    g.moveTo(x - half * m, base - from * m); g.lineTo(x - half * 0.62 * m, base - to * m)
    g.lineTo(x + half * 0.62 * m, base - to * m); g.lineTo(x + half * m, base - from * m)
    g.fill()
  }
  const px = w * (wide ? 0.79 : 0.7) // the stack between reactors 3 and 4
  box(px - 215 * m, 0, 430 * m, 31 * m) // turbine hall
  box(px - 190 * m, 0, 380 * m, 44 * m)
  block(px - 74 * m, 71); block(px + 74 * m, 71)
  box(px - 40 * m, 0, 80 * m, 60 * m)
  stack(px, 58, 152, 5.4)
  g.lineWidth = Math.max(0.8, 0.9 * m) // the frame that holds it, with its landings
  for (const side of [-1, 1]) { g.beginPath(); g.moveTo(px + side * 17 * m, base - 60 * m); g.lineTo(px + side * 6 * m, base - 126 * m); g.stroke() }
  for (let i = 0; i < 6; i++) {
    const y = base - (72 + i * 11) * m, half = (15.4 - i * 1.85) * m
    g.beginPath(); g.moveTo(px - half, y); g.lineTo(px + half, y)
    if (i < 5) { g.lineTo(px - half * 0.86, y - 11 * m); g.moveTo(px - half, y); g.lineTo(px + half * 0.86, y - 11 * m) }
    g.stroke()
  }
  for (const y of [104, 138, 151]) box(px - 6.4 * m, y * m, 12.8 * m, 1.6 * m)
  for (const [x, y] of [[-4, 151], [4, 151], [-6, 105], [6, 105]]) lamp(px + x * m, base - y * m, 7 * m, '#e0231c')
  for (const at of wide ? [-330, -470] : []) { // reactors 1 and 2, further along
    box(px + (at - 60) * m, 0, 120 * m, 27 * m)
    box(px + (at - 26) * m, 0, 52 * m, 58 * m)
    stack(px + (at + 38) * m, 26, 128, 3.6)
    lamp(px + (at + 38) * m, base - 128 * m, 5 * m, '#b81a16')
  }
  for (let i = 0; i < 58; i++) lamp(px + (-205 + i * 7.2) * m, base - (rnd() > 0.5 ? 12 : 22) * m, 2.7 * m, rnd() > 0.45 ? '#d99a4c' : '#5c4326')

  // ── Pylons and their lines, coming towards us on the left ──
  const pylons = (wide ? [[0.015, 0.2], [0.17, 0.142], [0.285, 0.104], [0.37, 0.078], [0.435, 0.06]] : [[-0.02, 0.15], [0.2, 0.098], [0.35, 0.066]])
    .map(([x, t]) => ({ x: w * x, t: h * t }))
  const arms = [[0.98, 0.1], [0.84, 0.17], [0.7, 0.13]]
  pylons.forEach(({ x, t }, i) => {
    g.lineWidth = Math.max(0.7, t * 0.011)
    const half = (f) => t * (f > 0.62 ? 0.026 : 0.026 + (0.62 - f) * 0.13)
    g.beginPath()
    for (const s of [-1, 1]) { g.moveTo(x + s * half(0), base); g.lineTo(x + s * half(0.62), base - t * 0.62); g.lineTo(x + s * half(1) * 0.3, base - t) }
    for (let k = 0, f = 0; k < 9; k++) {
      const to = Math.min(1, f + 0.17 - k * 0.012)
      g.moveTo(x - half(f), base - t * f); g.lineTo(x + half(to), base - t * to)
      g.moveTo(x + half(f), base - t * f); g.lineTo(x - half(to), base - t * to)
      f = to
    }
    for (const [f, a] of arms) { g.moveTo(x - t * a, base - t * f); g.lineTo(x + t * a, base - t * f); g.lineTo(x, base - t * (f + 0.05)); g.lineTo(x - t * a, base - t * f) }
    g.stroke()
    const next = pylons[i + 1] || { x: px - (wide ? 470 : 200) * m, t: h * 0.045 }
    g.lineWidth = Math.max(0.6, t * 0.0055)
    g.globalAlpha = 0.75
    for (const [f, a] of arms) for (const s of [-1, 1]) {
      const y0 = base - t * f + t * 0.03, y1 = base - next.t * f
      g.beginPath(); g.moveTo(x + s * t * a, y0)
      g.quadraticCurveTo((x + next.x) / 2, Math.max(y0, y1) + t * 0.1, next.x + s * next.t * a, y1)
      g.stroke()
    }
    g.globalAlpha = 1
  })

  // ── Pines on this side of the plant, higher towards the edges ──
  const pine = (x, t) => {
    g.beginPath(); g.moveTo(x, base - t)
    const steps = 5
    for (let i = 1; i <= steps; i++) { const f = i / steps; g.lineTo(x + t * 0.2 * f * (0.8 + rnd() * 0.4), base - t * (1 - f)); if (i < steps) g.lineTo(x + t * 0.11 * f, base - t * (1 - f)) }
    for (let i = steps; i >= 1; i--) { const f = i / steps; if (i < steps) g.lineTo(x - t * 0.11 * f, base - t * (1 - f)); g.lineTo(x - t * 0.2 * f * (0.8 + rnd() * 0.4), base - t * (1 - f)) }
    g.fill()
  }
  for (let x = -10; x < w + 10; x += h * (0.004 + rnd() * 0.007)) {
    const f = x / w, near = Math.abs(x - px) / (240 * m)
    const edge = Math.max(0, (f - 0.9) / 0.1, (0.13 - f) / 0.13)
    pine(x, h * (0.013 + rnd() * 0.014 + edge * 0.03) * (near < 1 ? 0.55 : 1))
  }

  // ── Reeds in front ──
  g.strokeStyle = g.fillStyle = '#00f'
  for (let i = 0; i < w / 5; i++) {
    const x = rnd() * w, f = x / w, side = Math.max(0, 1 - Math.min(f, 1 - f) / 0.34)
    const t = h * (0.012 + 0.085 * side * side * (0.45 + rnd() * 0.55)), lean = (rnd() - 0.4) * t * 0.35
    g.lineWidth = Math.max(0.8, h * 0.0014)
    g.beginPath(); g.moveTo(x, H + 2); g.quadraticCurveTo(x, H - t * 0.6, x + lean, H - t); g.stroke()
    if (rnd() > 0.72 && side > 0.25) { g.beginPath(); g.ellipse(x + lean, H - t, h * 0.0022, h * 0.0085, lean / t, 0, 7); g.fill() }
  }
  return { land, lights }
}
