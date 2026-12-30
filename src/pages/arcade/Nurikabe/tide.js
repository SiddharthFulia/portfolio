// What the player does to the lagoon: the tide runs into every cell of sea,
// sand dries where land is marked, and a finished island turns green. The ground
// is worked out point by point, but only where something changes.
import { makeNoise, smooth } from '../../../components/arcade/noise.js'
import { put, speck, sprite } from '../../../components/arcade/sprite.js'
import { boat, hut, palm, palmShade, parasol, SAND, SEA, SUN } from './lagoon.js'

const R = 10 // points a cell in the maps of water, dry sand and grass
const FLOW = 520, DRY = 260, GROW = 700 // ms
const part = (from, long, now) => Math.max(0, Math.min(1, (now - from) / long))
const soft = (t) => t * t * (3 - 2 * t)
const back = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2

// Two passes of an average over 2r + 1 points, along rows and columns.
function blur(map, side, r) {
  const out = new Float32Array(map.length)
  let a = map, b = out
  for (let pass = 0; pass < 4; pass++) {
    const along = pass % 2 ? side : 1, across = pass % 2 ? 1 : side
    for (let l = 0; l < side; l++) {
      let sum = 0
      const at = (k) => a[l * across + Math.max(0, Math.min(side - 1, k)) * along]
      for (let k = -r; k <= r; k++) sum += at(k)
      for (let k = 0; k < side; k++) { b[l * across + k * along] = sum / (2 * r + 1); sum += at(k + r + 1) - at(k - r) }
    }
    ;[a, b] = [b, a === map ? new Float32Array(map.length) : a]
  }
  return a
}

export default function makeTide(sfx) {
  let puzzle = null, marks = [], cells = [], done = [], made = null, won = 0, trip = null, waves = null, ground = 0

  // Every cell knows how much water, dry sand and grass it has, and since when it changes.
  const look = (s, now) => {
    const n = s.puzzle.n
    if (s.puzzle !== puzzle) {
      puzzle = s.puzzle
      won = 0
      cells = s.marks.map((m, i) => ({ water: +(m === 1), dry: +(m === 2), green: s.view.done[i], to: [+(m === 1), +(m === 2), s.view.done[i]], at: 0 }))
      marks = s.marks
      done = s.view.done
      if (made) made.all = true
      return
    }
    if (s.marks !== marks || s.view.done !== done) {
      const changed = []
      s.marks.forEach((m, i) => { const o = cells[i], to = [+(m === 1), +(m === 2 || s.view.done[i]), s.view.done[i]]; if (to.some((x, k) => x !== o.to[k])) changed.push([i, to]) })
      const gap = Math.min(45, 700 / changed.length)
      changed.forEach(([i, to], k) => { const o = cells[i]; o.from = [o.water, o.dry, o.green]; o.to = to; o.at = now + k * gap; o.moves = true })
      marks = s.marks
      done = s.view.done
    }
    if (!s.won) won = 0
    else if (!won) { won = now + 500; trip = route(n, s.marks) }
  }

  // The longest way through the finished sea without a detour, for the boat.
  const route = (n, m) => {
    const far = (from) => { const came = new Map([[from, -1]]), queue = [from]; for (const i of queue) for (const j of [i - n, i + 1, i + n, i - 1]) if (j >= 0 && j < n * n && (Math.abs(j - i) === n || Math.floor(j / n) === Math.floor(i / n)) && m[j] === 1 && !came.has(j)) { came.set(j, i); queue.push(j) } return [queue[queue.length - 1], came] }
    const [a] = far(m.indexOf(1)), [b, came] = far(a), way = []
    for (let i = b; i >= 0; i = came.get(i)) way.push([(i % n) + 0.5, Math.floor(i / n) + 0.5])
    return way
  }

  // Canvases and random fields for one size of the board.
  const make = (v, n) => {
    const t = Math.round(Math.min(430, v.size * v.k)), c = document.createElement('canvas'), light = document.createElement('canvas')
    c.width = c.height = light.width = light.height = t
    const a = makeNoise(31), b = makeNoise(8), jit = new Float32Array(t * t), grain = new Float32Array(t * t), web = new Float32Array(t * t), cell = t / n
    for (let y = 0; y < t; y++) for (let x = 0; x < t; x++) {
      const i = y * t + x, u = x / cell, w = y / cell
      jit[i] = (a.fine(u * 3.1, w * 3.1, 3) - 0.5) * 0.36
      grain[i] = b(x / 1.4, y / 1.4) - 0.5
      // Ripples the tide left in the sand, and the net of light on the sea floor.
      const q = a(u * 1.3 + 9, w * 1.3), k = b(u * 2.3, w * 2.3 + 4)
      web[i] = Math.sin((w * 5.2 + u * 1.1 + q * 4.2) * Math.PI) * 0.5 + 0.5 + (1 - Math.min(1, Math.abs(k - 0.5) * 9)) * 2
    }
    const unit = (size, draw) => sprite(v.k, size, size, draw), k = v.size / n
    return {
      key: `${v.size} ${v.k} ${n}`, t, c, light, g: c.getContext('2d'), lg: light.getContext('2d'), jit, grain, web, all: true,
      palms: [1, 2, 3].map((seed) => unit(k * 0.98, (g) => palm(g, k * 0.44, seed))), shades: [1, 2, 3].map((seed) => unit(k * 0.98, (g) => palmShade(g, k * 0.44, seed))),
      small: unit(k * 0.5, (g) => palm(g, k * 0.2, 4)), smallShade: unit(k * 0.5, (g) => palmShade(g, k * 0.2, 4)),
      hut: unit(k * 1.1, (g) => hut(g, k * 0.3)), parasol: unit(k, (g) => parasol(g, k * 0.2)), star: unit(k * 0.5, (g) => star(g, k * 0.13)), boat: unit(k * 1.2, (g) => boat(g, k * 0.36)),
    }
  }

  const star = (g, r) => {
    const arms = (dx, dy, k, tone) => { g.fillStyle = tone; g.beginPath(); for (let j = 0; j < 10; j++) { const a = (j / 10) * Math.PI * 2 - Math.PI / 2, d = r * k * (j % 2 ? 0.46 : 1); g.lineTo(dx + Math.cos(a) * d, dy + Math.sin(a) * d) } g.closePath(); g.lineJoin = 'round'; g.strokeStyle = tone; g.lineWidth = r * 0.34; g.stroke(); g.fill() }
    arms(r * 0.2, r * 0.26, 1, 'rgba(90,56,20,0.4)')
    arms(0, 0, 1, '#c8431f'); arms(-r * 0.03, -r * 0.05, 0.86, '#f27a3c')
    g.fillStyle = '#ffd9a8'
    for (let j = 0; j < 5; j++) { const a = (j / 5) * Math.PI * 2 - Math.PI / 2; for (const d of [0.32, 0.62, 0.9]) { g.beginPath(); g.arc(Math.cos(a) * r * d, Math.sin(a) * r * d, r * 0.06, 0, 7); g.fill() } }
  }

  // The ground of the cells in `list`, or of all of them.
  const shade = (n, list) => {
    const { t, jit, grain, web } = made, side = (n + 2) * R, water = new Float32Array(side * side).fill(1), dry = new Float32Array(side * side), green = new Float32Array(side * side)
    cells.forEach((o, i) => {
      const r = Math.floor(i / n) + 1, c = (i % n) + 1
      for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) {
        const at = (r * R + y) * side + c * R + x, d = Math.hypot(x - R / 2 + 0.5, y - R / 2 + 0.5) / (R * 0.7)
        water[at] = o.water === 0 || o.water === 1 ? o.water : Math.max(0, Math.min(1, o.water * 2.2 - d * 1.2))
        dry[at] = o.dry
        green[at] = o.green
      }
    })
    const near = blur(water, side, 2), wide = blur(water, side, 5), sand = blur(dry, side, 2), grass = blur(green, side, 2), cell = t / n
    const { shallow, mid, deep } = SEA, { damp, dry: light, wet, grass: blade, deep: root } = SAND
    const tile = (L, T, W, H) => {
      const img = made.g.createImageData(W, H), film = made.lg.createImageData(W, H), px = img.data, wx = film.data
      let q0 = 0, q1 = 0, q2 = 0
      const to = (r, g, b, k) => { q0 += (r - q0) * k; q1 += (g - q1) * k; q2 += (b - q2) * k }
      for (let y = 0; y < H; y++) {
        const fy = ((y + T + 0.5) / cell + 1) * R - 0.5, j = Math.floor(fy), b = fy - j
        for (let x = 0; x < W; x++) {
          const fx = ((x + L + 0.5) / cell + 1) * R - 0.5, k = Math.floor(fx), a = fx - k, m = j * side + k, i = (y + T) * t + x + L
          const w0 = (1 - a) * (1 - b), w1 = a * (1 - b), w2 = (1 - a) * b, w3 = a * b, down = m + side
          const f = near[m] * w0 + near[m + 1] * w1 + near[down] * w2 + near[down + 1] * w3 + jit[i] * 0.42, o = (y * W + x) * 4, gr = grain[i]
          if (f > 0.5) {
            const far = wide[m] * w0 + wide[m + 1] * w1 + wide[down] * w2 + wide[down + 1] * w3, t1 = (f - 0.5) * 2
            q0 = shallow[0]; q1 = shallow[1]; q2 = shallow[2]
            to(mid[0], mid[1], mid[2], smooth(0.04, 0.6, t1))
            to(deep[0], deep[1], deep[2], smooth(0.62, 1, far) * 0.62)
            to(6, 74, 104, Math.max(0, near[m] - near[m - 2 * side - 2]) * 0.55)
            if (t1 < 0.13 + gr * 0.08) to(255, 255, 255, 0.92)
            else if (t1 > 0.25 && t1 < 0.31 && jit[i] > 0) to(255, 255, 255, 0.42)
            wx[o] = wx[o + 1] = wx[o + 2] = 255
            wx[o + 3] = 255 * smooth(0.12, 0.5, t1)
          } else {
            const land = (0.5 - f) * 2, d = smooth(0.3, 0.7, sand[m] * w0 + sand[m + 1] * w1 + sand[down] * w2 + sand[down + 1] * w3 + jit[i] * 0.4)
            q0 = damp[0]; q1 = damp[1]; q2 = damp[2]
            to(light[0], light[1], light[2], d)
            if (d < 1) to(150, 124, 84, (web[i] % 1) * 0.17 * (1 - d))
            const lush = smooth(0.42, 0.56, (grass[m] * w0 + grass[m + 1] * w1 + grass[down] * w2 + grass[down + 1] * w3 - 0.5) * 2 * smooth(0.25, 0.75, land) + jit[i] * 0.9)
            if (lush > 0) { const u = Math.max(0, Math.min(1, 0.62 + gr * 0.9 + jit[i])); to(root[0] + (blade[0] - root[0]) * u, root[1] + (blade[1] - root[1]) * u, root[2] + (blade[2] - root[2]) * u, lush) }
            to(wet[0], wet[1], wet[2], (1 - smooth(0.02, 0.4, land)) * 0.62)
            const slope = near[m - side - 1] - near[down + 1] // away from the light in shade, towards it lit
            if (slope > 0) to(96, 62, 26, Math.min(0.4, slope * 0.75))
            else to(255, 250, 226, Math.min(0.5, -slope * 0.85))
            if (gr > 0) to(255, 250, 232, gr * 0.2)
            else to(120, 88, 50, -gr * 0.2)
          }
          px[o] = q0; px[o + 1] = q1; px[o + 2] = q2; px[o + 3] = 255
        }
      }
      made.g.putImageData(img, L, T)
      made.lg.putImageData(film, L, T)
    }
    if (!list) return tile(0, 0, t, t)
    for (const i of list) { const L = Math.round((i % n) * cell), T = Math.round(Math.floor(i / n) * cell); tile(L, T, Math.round(((i % n) + 1) * cell) - L, Math.round((Math.floor(i / n) + 1) * cell) - T) }
  }

  // Light that plays on the water: two nets of bright lines that cross.
  const glitter = () => {
    const c = document.createElement('canvas'), size = 256
    c.width = c.height = size
    const g = c.getContext('2d'), img = g.createImageData(size, size), at = Array.from({ length: 34 }, (_, k) => [speck(k, 1) * size, speck(k, 2) * size])
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let a = 1e9, b = 1e9
      for (const [u, w] of at) { const dx = Math.abs(x - u), dy = Math.abs(y - w), d = Math.min(dx, size - dx) ** 2 + Math.min(dy, size - dy) ** 2; if (d < a) { b = a; a = d } else if (d < b) b = d }
      const edge = Math.sqrt(b) - Math.sqrt(a), i = (y * size + x) * 4
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255
      img.data[i + 3] = 215 * Math.max(0, 1 - edge / 5.5) ** 2
    }
    g.putImageData(img, 0, 0)
    return c
  }

  return function draw(g, v, now, s) {
    look(s, now)
    const n = s.puzzle.n, { x: x0, y: y0 } = v, c = v.size / n
    if (made?.key !== `${v.size} ${v.k} ${n}`) made = make(v, n)
    waves ??= glitter()
    let busy = false
    const flows = cells.flatMap((o, i) => (o.moves ? [i] : []))
    // The ground follows thirty times a second; that is enough for water.
    if (flows.length && (v.calm || now - ground > 30 || now < ground)) {
      ground = now
      const wet = new Set()
      for (const i of flows) {
        const o = cells[i], ease = (long) => (v.calm ? 1 : now < o.at ? 0 : soft(part(o.at, long, now))), go = (k, long) => o.from[k] + (o.to[k] - o.from[k]) * ease(long)
        if (now < o.at && !v.calm) continue
        o.water = go(0, FLOW); o.dry = go(1, DRY); o.green = go(2, GROW)
        if (v.calm || now > o.at + (o.to[2] !== o.from[2] ? GROW : FLOW)) { [o.water, o.dry, o.green] = o.to; o.moves = false }
        const r = Math.floor(i / n), k = i % n
        for (let y = Math.max(0, r - 1); y <= Math.min(n - 1, r + 1); y++) for (let x = Math.max(0, k - 1); x <= Math.min(n - 1, k + 1); x++) wet.add(y * n + x)
      }
      if (!made.all && wet.size) shade(n, wet)
    }
    if (made.all) { shade(n); made.all = false }
    if (flows.length) busy = true

    g.imageSmoothingQuality = 'high'
    g.drawImage(made.c, x0, y0, v.size, v.size)
    // The light on the water, only where water is.
    const { t, light } = made, mask = (made.mask ??= Object.assign(document.createElement('canvas'), { width: t, height: t })), m = mask.getContext('2d'), k = (t / n) * 1.9 / 256
    m.globalCompositeOperation = 'source-over'
    m.clearRect(0, 0, t, t)
    for (const [dx, dy, big] of [[0.011, 0.006, 1], [-0.008, 0.009, 1.37]]) {
      const size = 256 * k * big, ox = v.calm ? 0 : (now * dx) % size, oy = v.calm ? 0 : (now * dy) % size
      m.globalAlpha = big === 1 ? 0.75 : 0.55
      for (let y = oy - size; y < t; y += size) for (let x = ox - size; x < t; x += size) m.drawImage(waves, x, y, size + 0.5, size + 0.5)
    }
    m.globalAlpha = 1
    m.globalCompositeOperation = 'destination-in'
    m.drawImage(light, 0, 0)
    g.globalAlpha = 0.4
    g.drawImage(mask, x0, y0, v.size, v.size)
    g.globalAlpha = 1

    // The cells, quiet enough to look like ridges in the sand.
    g.strokeStyle = 'rgba(54,60,48,0.24)'
    g.lineWidth = 1
    g.beginPath()
    for (let i = 1; i < n; i++) { g.moveTo(x0 + i * c, y0); g.lineTo(x0 + i * c, y0 + v.size); g.moveTo(x0, y0 + i * c); g.lineTo(x0 + v.size, y0 + i * c) }
    g.stroke()
    if (s.hover.current >= 0 && !s.won) { g.fillStyle = 'rgba(255,255,255,0.2)'; g.beginPath(); g.roundRect(x0 + (s.hover.current % n) * c + 2, y0 + Math.floor(s.hover.current / n) * c + 2, c - 4, c - 4, c * 0.14); g.fill() }

    // What stands on the islands.
    const stand = (o, x, y, size, turn = 0) => { if (size <= 0) return; g.save(); g.translate(x, y); g.rotate(turn); g.scale(size, size); put(g, o, 0, 0); g.restore() }
    cells.forEach((o, i) => {
      const x = x0 + ((i % n) + 0.5) * c, y = y0 + (Math.floor(i / n) + 0.5) * c, clue = s.puzzle.clues[i], a = speck(i, 1), b = speck(i, 2), grown = back(Math.max(0, Math.min(1, o.green * 1.15 - 0.15)))
      const sway = v.calm ? 0 : Math.sin(now / 900 + i) * 0.035
      if (o.dry > 0 && !clue && o.green < 1) stand(made.star, x + (a - 0.5) * c * 0.12, y + (b - 0.5) * c * 0.12, back(o.dry) * (1 - o.green), a * 1.2)
      if (o.green <= 0) return
      const pair = (kind, shade, px, py, size, turn) => { stand(shade, px + c * 0.15 * SUN[0] * size, py + c * 0.17 * SUN[1] * size, size, turn); stand(kind, px, py, size, turn + sway) }
      if (clue) { for (const [dx, dy, j] of [[-0.34, -0.33, 3], [0.35, 0.33, 4], [0.36, -0.34, 5]]) if (speck(i, j) > 0.36) pair(made.small, made.smallShade, x + dx * c, y + dy * c, grown * (0.8 + speck(i, j, 2) * 0.35), speck(i, j, 3) * 6); return }
      const px = x + (a - 0.5) * c * 0.2, py = y + (b - 0.5) * c * 0.2, kind = speck(i, 6)
      if (kind < 0.2) stand(made.hut, px, py, grown)
      else if (kind < 0.36) { stand(made.parasol, px - c * 0.08, py - c * 0.06, grown, a * 3); pair(made.small, made.smallShade, px + c * 0.25, py + c * 0.22, grown, b * 6) } else { const w = Math.floor(b * 3); pair(made.palms[w], made.shades[w], px, py, grown * (0.86 + a * 0.2), a * 6); if (kind > 0.72) pair(made.small, made.smallShade, x + (a > 0.5 ? -0.34 : 0.34) * c, y + 0.32 * c, grown, b * 6) }
    })

    // Numbers.
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.lineJoin = 'round'
    g.font = `700 ${c * 0.52}px Poppins, sans-serif`
    s.puzzle.clues.forEach((clue, i) => {
      if (!clue) return
      const x = x0 + ((i % n) + 0.5) * c, y = y0 + (Math.floor(i / n) + 0.5) * c + c * 0.03
      g.strokeStyle = 'rgba(255,244,212,0.85)'
      g.lineWidth = c * 0.1
      g.strokeText(clue, x, y)
      g.fillStyle = '#2c1a0a'
      g.fillText(clue, x, y)
    })

    // A frame around cells: what is wrong, what a hint is about, where the keys are.
    const frame = (i, tone, inset, dash) => {
      const x = x0 + (i % n) * c + inset, y = y0 + Math.floor(i / n) * c + inset, q = c - inset * 2
      for (const [colour, wide] of [['rgba(30,20,20,0.55)', 5.5], [tone, 3]]) { g.strokeStyle = colour; g.lineWidth = Math.max(wide * 0.75, wide * c * 0.0125); g.setLineDash(dash ? [c * 0.1, c * 0.075] : []); g.beginPath(); g.roundRect(x, y, q, q, c * 0.13); g.stroke() }
      g.setLineDash([])
    }
    if (!s.won) {
      const pulse = v.calm ? 1 : 0.72 + 0.28 * Math.sin(now / 300)
      for (const f of s.view.faults) {
        for (const i of f.cells) frame(i, '#ff4a57', c * 0.05)
        if (f.kind === 'pool') whirl(g, x0 + ((f.cells[0] % n) + 1) * c, y0 + (Math.floor(f.cells[0] / n) + 1) * c, c * 0.42, v.calm ? 0 : now / 700)
      }
      const told = s.note.cells.length ? s.note : s.lead
      if (told) {
        for (const i of told.from ?? []) frame(i, '#fff3c4', c * 0.06, true)
        g.globalAlpha = s.lead === told ? pulse : 1
        for (const i of told.cells) { if (told === s.lead) { g.fillStyle = 'rgba(24,186,204,0.6)'; g.beginPath(); g.roundRect(x0 + (i % n) * c + c * 0.06, y0 + Math.floor(i / n) * c + c * 0.06, c * 0.88, c * 0.88, c * 0.13); g.fill() } frame(i, told.bad ? '#ff4a57' : '#ffffff', c * 0.06) }
        g.globalAlpha = 1
      }
      if (s.cursor.on) frame(s.cursor.i, '#ffffff', c * 0.02)
      if (s.view.faults.some((f) => f.kind === 'pool') || s.lead) busy = true
    }

    // Solved: a boat goes from one end of the sea to the other.
    if (won && trip?.length > 1 && (v.calm || now > won)) {
      const long = trip.length - 1, all = Math.min(5200, long * 330), at = v.calm ? long : soft(part(won, all, now)) * long, spot = (q) => {
        const j = Math.max(0, Math.min(long, q)), i = Math.min(long - 1, Math.floor(j)), f = j - i, [ax, ay] = trip[i], [bx, by] = trip[i + 1]
        return [ax + (bx - ax) * f, ay + (by - ay) * f]
      }
      const round = (q) => { let x = 0, y = 0; for (const d of [-0.4, -0.2, 0, 0.2, 0.4]) { const [a, b] = spot(q + d); x += a / 5; y += b / 5 } return [x0 + x * c, y0 + y * c] }
      const [bx, by] = round(at), [ax, ay] = round(at - 0.12), [ex, ey] = round(at + 0.12)
      const turn = Math.atan2(ey - ay, ex - ax)
      if (at < long) for (let q = 1; q < 13; q++) if (at - q * 0.12 > 0) { const [wx, wy] = round(at - 0.3 - q * 0.12); g.strokeStyle = `rgba(255,255,255,${0.5 - q * 0.038})`; g.lineWidth = c * 0.03; g.beginPath(); g.arc(wx, wy, c * (0.05 + q * 0.017), 0, 7); g.stroke() }
      g.globalAlpha = Math.min(1, part(won, 350, now) + +v.calm)
      stand(made.boat, bx, by, 1, turn + (v.calm ? 0 : Math.sin(now / 500) * 0.05))
      g.globalAlpha = 1
      if (at < long) busy = true
    } else if (won) busy = true
    return v.calm ? 0 : busy ? 1 : 50
  }
}

// Water that has nowhere to go turns in circles.
function whirl(g, x, y, r, turn) {
  const hole = g.createRadialGradient(x, y, 0, x, y, r)
  hole.addColorStop(0, 'rgba(2,34,58,0.95)'); hole.addColorStop(0.5, 'rgba(4,66,96,0.7)'); hole.addColorStop(1, 'rgba(8,110,136,0)')
  g.fillStyle = hole
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill()
  g.lineCap = 'round'
  for (let arm = 0; arm < 3; arm++) {
    g.strokeStyle = `rgba(236,255,255,${0.85 - arm * 0.18})`
    g.lineWidth = r * 0.07
    g.beginPath()
    for (let k = 0; k <= 22; k++) { const t = k / 22, a = turn + (arm / 3) * Math.PI * 2 + t * 4.2, d = r * (0.12 + t * 0.78); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d) }
    g.stroke()
  }
}
