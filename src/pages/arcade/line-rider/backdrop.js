// The valley behind the game: four moods, one for each part, by day in the
// site's light theme and by night in the dark one. Sky, two ranges and a wood
// are painted once each, on canvases that repeat sideways, and then only moved.
import { blend, pick, wrap } from '../../../components/arcade/scenery'

const TAU = Math.PI * 2

// sky from top to horizon, haze at the foot of things, the two ranges, the wood.
export const LOOKS = {
  light: [
    { sky: ['#4f9fe0', '#a9d7f3', '#fdeedd'], haze: '#e6f1f8', sun: [0.74, 0.2, '#fffaf0', '255,240,205'], far: ['#b9d0e8', '#96b4d8', '#f7fbff', '#d5e4f4'], near: ['#a4c0de', '#7f9fc8', '#ffffff', '#cbdcf0'], wood: ['#8fb3c9', '#5e8fa3'], rock: ['#6d86ad', '#4d6590', '#3c5077'], cap: ['#ffffff', '#d3e4f5'], cloud: ['#ffffff', '#d6e5f3'], edge: '#27466f' },
    { sky: ['#3f8fb0', '#a5d6d8', '#f6f3dc'], haze: '#e2f0ec', sun: [0.24, 0.22, '#fffdf0', '255,246,210'], far: ['#a9cdd0', '#86b0b8', '#f4fbfa', '#cfe5e5'], near: ['#8db9bf', '#6a98a2', '#ffffff', '#c3dedd'], wood: ['#6fa3a4', '#3f7a7f'], rock: ['#5b858f', '#3f6673', '#2f505e'], cap: ['#ffffff', '#cfe8e8'], cloud: ['#ffffff', '#d3e9e8'], edge: '#1f4d5a' },
    { sky: ['#6b7fd0', '#cdbbe6', '#ffdcc0'], haze: '#f6e6ea', sun: [0.7, 0.3, '#fff3e0', '255,214,170'], far: ['#c3b6de', '#a094cb', '#fbf5ff', '#ddd2ee'], near: ['#ab9bd0', '#8576b6', '#ffffff', '#d4c8ea'], wood: ['#9c88bd', '#6d5a97'], rock: ['#7f72a8', '#5d5189', '#484071'], cap: ['#ffffff', '#e0d8f2'], cloud: ['#fff6f0', '#ecd3dd'], edge: '#3f3470' },
    { sky: ['#2f63b8', '#8fbcec', '#eaf5ff'], haze: '#dcebfa', sun: [0.5, 0.14, '#ffffff', '235,246,255'], far: ['#a3c0e6', '#7e9fd0', '#ffffff', '#cbdcf4'], near: ['#86a9d9', '#5f84bf', '#ffffff', '#bdd2ef'], wood: ['#7d9cc9', '#4b6da2'], rock: ['#5f7db1', '#425f94', '#324b7b'], cap: ['#ffffff', '#cbddf6'], cloud: ['#ffffff', '#cfe0f4'], edge: '#213e70' },
  ],
  dark: [
    { sky: ['#0b1433', '#1f3466', '#4d5f96'], haze: '#34487c', sun: [0.76, 0.18, '#fdf6e3', '190,205,255'], far: ['#33477c', '#26376a', '#7f95c8', '#5a70a8'], near: ['#273a6e', '#1c2c58', '#8fa5d6', '#5f76ad'], wood: ['#1f3160', '#142244'], rock: ['#3a4f82', '#283a68', '#1b2950'], cap: ['#eaf2ff', '#9db4de'], cloud: ['#4a5f97', '#33477c'], edge: '#0b1531' },
    { sky: ['#06171f', '#124049', '#3a7a78'], haze: '#22565c', sun: [0.24, 0.2, '#f3fbef', '170,235,215'], far: ['#215259', '#173f48', '#6fa9a8', '#477f83'], near: ['#1a444d', '#11333c', '#83b9b6', '#4f8a8c'], wood: ['#14383f', '#0b2429'], rock: ['#2c5d68', '#1d4551', '#12313b'], cap: ['#e6f7f5', '#93c4c4'], cloud: ['#35706f', '#225257'], edge: '#061c23', lights: ['120,255,200', '90,220,235'] },
    { sky: ['#150d30', '#432a68', '#9a5a80'], haze: '#5d3a6e', sun: [0.7, 0.24, '#ffeede', '255,190,170'], far: ['#4c3373', '#3a2660', '#a58ac4', '#765a9b'], near: ['#3d2963', '#2d1d4f', '#b39ad0', '#7f64a6'], wood: ['#321f54', '#20133c'], rock: ['#584080', '#402c67', '#2c1d4e'], cap: ['#f6efff', '#b8a1da'], cloud: ['#6d4680', '#4f3269'], edge: '#170c30' },
    { sky: ['#04081c', '#132457', '#2f5490'], haze: '#24427a', sun: [0.5, 0.13, '#ffffff', '180,215,255'], far: ['#26427c', '#1a3266', '#86a8dd', '#567ab6'], near: ['#1d376c', '#142955', '#97b8e8', '#5e83bf'], wood: ['#182e5e', '#0d1c3f'], rock: ['#345390', '#233d74', '#162a57'], cap: ['#edf5ff', '#99b8e6'], cloud: ['#365893', '#254174'], edge: '#071230', lights: ['130,170,255', '110,240,220', '200,140,255'] },
  ],
}

const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c }
const clear = (rgb) => `${rgb}00`

function mountain(g, x, foot, tall, half, seed, [lit, shade, snow, blue], haze) {
  const side = (dir) => Array.from({ length: 7 }, (_, k) => {
    const t = k / 6, wob = (pick(seed + k * 3 + (dir > 0 ? 40 : 0)) - 0.5) * half * 0.13 * (k % 6 ? 1 : 0)
    return [x + dir * half * t + wob, foot - tall * (1 - t) ** 1.18]
  })
  const l = side(-1), r = side(1), spine = Array.from({ length: 6 }, (_, k) => [x + ((k % 2 ? 1 : -0.6) * (0.06 + pick(seed + k) * 0.07) + 0.03 * k) * half * (k ? 1 : 0), foot - tall * (1 - k / 5)])
  const shape = (pts) => { g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fill() }
  g.fillStyle = lit; shape([...[...l].reverse(), ...r.slice(1)])
  g.fillStyle = shade; shape([...r, ...[...spine].reverse()])
  // Snow down to a ragged edge, in the sun on the left, in the shade on the right.
  g.save()
  g.beginPath(); [...[...l].reverse(), ...r.slice(1)].forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.clip()
  const edge = (pts, dir, deep) => {
    const out = [pts[0]], upto = 2 + Math.round(pick(seed + 9) * 1)
    for (let k = 1; k <= upto; k++) out.push(pts[k])
    const [ex, ey] = pts[upto], sx = spine[upto - 1][0], sy = spine[upto - 1][1] + tall * deep
    for (let k = 1; k < 5; k++) { const t = k / 5; out.push([ex + (sx - ex) * t, ey + (sy - ey) * t + (k % 2 ? -1 : 0.7) * tall * 0.07]) }
    out.push([sx, sy])
    return [...out, ...spine.slice(0, upto).reverse()]
  }
  g.fillStyle = snow; shape(edge(l, -1, 0.03))
  g.fillStyle = blue; shape(edge(r, 1, 0.03))
  g.restore()
  const mist = g.createLinearGradient(0, foot - tall * 0.75, 0, foot)
  mist.addColorStop(0, clear(haze)); mist.addColorStop(1, haze)
  g.fillStyle = mist; shape([...[...l].reverse(), ...r.slice(1)])
}

function fir(g, x, y, tall, body, snow) {
  g.fillStyle = body
  g.fillRect(x - tall * 0.025, y - tall * 0.1, tall * 0.05, tall * 0.12)
  for (let k = 0; k < 4; k++) {
    const low = y - tall * (0.07 + k * 0.21), w = tall * (0.25 - k * 0.05), h = tall * 0.36
    g.fillStyle = body
    g.beginPath(); g.moveTo(x, low - h); g.quadraticCurveTo(x + w * 0.35, low - h * 0.35, x + w, low); g.quadraticCurveTo(x, low + h * 0.14, x - w, low); g.quadraticCurveTo(x - w * 0.35, low - h * 0.35, x, low - h); g.fill()
    if (!snow) continue
    g.fillStyle = snow
    g.beginPath(); g.moveTo(x, low - h); g.quadraticCurveTo(x - w * 0.35, low - h * 0.35, x - w, low); g.quadraticCurveTo(x - w * 0.5, low - h * 0.12, x - w * 0.28, low - h * 0.2); g.quadraticCurveTo(x - w * 0.12, low - h * 0.5, x, low - h); g.fill()
  }
}

export default function makeBackdrop() {
  let key = '', parts = null, still = null, stillKey = '', clouds = []

  const paint = (canvas, view, look, night) => {
    const kx = canvas.width / view.w, ky = canvas.height / view.h, { w, h } = view
    const layer = (tall, draw) => {
      const c = canvasOf(canvas.width, tall * ky), g = c.getContext('2d')
      g.scale(kx, ky)
      draw(g, tall)
      return { c, tall }
    }
    // Everything near a side is painted on the other side too, so the ends meet.
    const around = (n, draw) => { for (let i = 0; i < n; i++) for (const by of [-w, 0, w]) draw(i, by) }
    const big = Math.min(h, w * 1.15)
    const sky = layer(h, (g) => {
      const s = g.createLinearGradient(0, 0, 0, h * 0.86)
      look.sky.forEach((c, i) => s.addColorStop(i / 2, c))
      g.fillStyle = s; g.fillRect(0, 0, w, h)
      if (night) {
        for (let i = 0; i < 130; i++) {
          g.fillStyle = `rgba(255,255,255,${0.25 + pick(i + 3) * 0.65 * (1 - pick(i + 60))})`
          g.beginPath(); g.arc(pick(i) * w, pick(i + 500) ** 1.4 * h * 0.62, (0.35 + pick(i + 90) ** 3 * 0.9) * Math.min(1.5, w / 640), 0, TAU); g.fill()
        }
        ;(look.lights || []).forEach((rgb, n) => {
          for (let x = 0; x <= w; x += 3) {
            const t = x / w, y = h * (0.2 + n * 0.055) + Math.sin(t * 7 + n * 2) * h * 0.045 + Math.sin(t * 17 + n) * h * 0.012
            const up = h * (0.13 + 0.06 * Math.sin(t * 11 + n * 4)), a = 0.17 * Math.sin(Math.PI * t) ** 0.7 * (0.6 + 0.4 * Math.sin(t * 29 + n * 9))
            const c = g.createLinearGradient(0, y - up, 0, y + h * 0.03)
            c.addColorStop(0, `rgba(${rgb},0)`); c.addColorStop(0.75, `rgba(${rgb},${Math.max(0, a)})`); c.addColorStop(1, `rgba(${rgb},0)`)
            g.fillStyle = c; g.fillRect(x, y - up, 3.4, up + h * 0.03)
          }
        })
      }
      const [sx, sy, disc, glow] = look.sun, x = w * sx, y = h * sy, r = big * (night ? 0.032 : 0.042)
      const wide = g.createRadialGradient(x, y, 0, x, y, big * 0.5)
      wide.addColorStop(0, `rgba(${glow},${night ? 0.42 : 0.85})`); wide.addColorStop(0.3, `rgba(${glow},${night ? 0.14 : 0.3})`); wide.addColorStop(1, `rgba(${glow},0)`)
      g.fillStyle = wide; g.fillRect(0, 0, w, h)
      g.fillStyle = disc; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill()
      if (night) for (const [dx, dy, k] of [[-0.3, -0.2, 0.22], [0.25, 0.3, 0.3], [0.35, -0.35, 0.14]]) { g.fillStyle = 'rgba(120,130,170,0.16)'; g.beginPath(); g.arc(x + dx * r, y + dy * r, r * k, 0, TAU); g.fill() }
    })
    const n = Math.max(3, Math.round(w / 190))
    const far = layer(big * 0.6, (g, tall) => around(n, (i, by) => mountain(g, (i + 0.2 + pick(i + 2) * 0.55) * (w / n) + by, tall, tall * (0.6 + pick(i + 31) * 0.36), (w / n) * (0.86 + pick(i + 77) * 0.35), i * 17 + 5, look.far, look.haze)))
    const m = Math.max(4, Math.round(w / 135))
    const near = layer(big * 0.4, (g, tall) => around(m, (i, by) => mountain(g, (i + 0.15 + pick(i + 12) * 0.6) * (w / m) + by, tall, tall * (0.55 + pick(i + 51) * 0.38), (w / m) * (0.9 + pick(i + 67) * 0.4), i * 23 + 211, look.near, look.haze)))
    const wood = layer(big * 0.27, (g, tall) => {
      const hill = (x, a, s) => a * (Math.sin((x / w) * TAU * 2 + s) * 0.6 + Math.sin((x / w) * TAU * 5 + s * 2) * 0.25)
      for (const [depth, colour, size, count, s] of [[0.42, blend(look.wood[0], look.haze, 0.42), 0.4, 34, 1], [0.66, look.wood[0], 0.52, 24, 4]]) {
        const y = (x) => tall * depth + hill(x, tall * 0.08, s)
        around(Math.round(count * w / 640), (i, by) => {
          const x = ((i + pick(i + s * 100) * 0.9) * w) / Math.round(count * w / 640)
          fir(g, x + by, y(x) + 3, tall * size * (0.6 + pick(i + s * 50) * 0.5), colour, blend(colour, look.cap[night ? 1 : 0], night ? 0.28 : 0.55))
        })
        const white = g.createLinearGradient(0, tall * depth - tall * 0.1, 0, tall)
        white.addColorStop(0, blend(look.haze, look.cap[night ? 1 : 0], night ? 0.18 : 0.6)); white.addColorStop(1, look.haze)
        g.fillStyle = white
        g.beginPath(); g.moveTo(0, tall); for (let x = 0; x <= w + 4; x += 4) g.lineTo(x, y(x)); g.lineTo(w, tall); g.fill()
      }
    })
    clouds = [0, 1, 2].map((s) => {
      const cw = 150, ch = 74, c = canvasOf(cw * kx, ch * ky), g = c.getContext('2d')
      g.scale(kx, ky)
      const puffs = Array.from({ length: 6 }, (_, i) => [28 + i * 19, 52 - Math.sin((i + 0.6) / 6.4 * Math.PI) * (13 + pick(i + s * 9) * 8), 11 + Math.sin((i + 0.6) / 6.4 * Math.PI) * (9 + pick(i + s * 5) * 5)])
      const lay = (fill, dy, k) => { g.fillStyle = fill; g.beginPath(); for (const [x, y, r] of puffs) { g.moveTo(x + r * k, y + dy); g.arc(x, y + dy, r * k, 0, TAU) } g.fill() }
      lay(look.cloud[1], 3, 1); lay(look.cloud[0], -1.5, 0.95)
      g.globalCompositeOperation = 'destination-in'
      const soft = g.createLinearGradient(0, 26, 0, 70)
      soft.addColorStop(0, '#000'); soft.addColorStop(0.5, 'rgba(0,0,0,0.9)'); soft.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = soft; g.fillRect(0, 0, cw, ch)
      return { c, w: cw, h: ch }
    })
    parts = { sky, far, near, wood, big }
  }

  const compose = (ctx, view, look, cam, time, level) => {
    const { w, h, left, top } = view, { sky, far, near, wood, big } = parts
    ctx.drawImage(sky.c, left, top, w, h)
    const strip = ({ c, tall }, share, foot) => {
      const x = left - wrap(cam.x * share, w), y = foot - tall - cam.y * share * 0.4
      ctx.drawImage(c, x, y, w, tall)
      if (x < left - 0.01) ctx.drawImage(c, x + w, y, w, tall)
      return y + tall
    }
    const floor = top + h
    clouds.forEach((c, i) => { for (const k of [0, 1]) { const n = i + k * 3, size = (0.5 + pick(n + 5) * 0.5) * (big / 400), x = left - c.w * size + wrap(pick(n + 20) * w * 1.4 - cam.x * 0.05 + time * (1.4 + pick(n) * 1.6), w + c.w * size); ctx.globalAlpha = 0.75; ctx.drawImage(c.c, x, top + h * (0.04 + pick(n + 8) * 0.26) - cam.y * 0.03, c.w * size, c.h * size) } })
    ctx.globalAlpha = 1
    strip(far, 0.08, floor - big * 0.1)
    strip(near, 0.16, floor - big * 0.04)
    const end = strip(wood, 0.3, floor + (level ? big * 0.03 : big * 0.01))
    if (end < floor) { ctx.fillStyle = look.haze; ctx.fillRect(left, end - 0.5, w, floor - end + 1) }
  }

  return {
    // `at` is where the camera has moved to from its place of rest.
    draw(ctx, canvas, view, look, night, at, time, { level, calm }) {
      const now = `${canvas.width}x${canvas.height}/${look.sky[0]}${look.sky[1]}`
      if (key !== now) { key = now; stillKey = ''; paint(canvas, view, look, night) }
      if (calm) {
        // Nothing moves behind the board while somebody draws: one picture.
        const same = `${now}/${at.x.toFixed(1)},${at.y.toFixed(1)}/${level}`
        if (stillKey !== same) {
          stillKey = same
          if (!still || still.width !== canvas.width || still.height !== canvas.height) still = canvasOf(canvas.width, canvas.height)
          const g = still.getContext('2d')
          g.setTransform(canvas.width / view.w, 0, 0, canvas.height / view.h, -view.left * canvas.width / view.w, -view.top * canvas.height / view.h)
          compose(g, view, look, at, time, level)
        }
        ctx.drawImage(still, view.left, view.top, view.w, view.h)
      } else { stillKey = ''; compose(ctx, view, look, at, time, level) }
    },
  }
}

// Snow in the air, nearer flakes larger and quicker.
export function snowfall(ctx, view, cam, time, night) {
  ctx.fillStyle = night ? 'rgba(225,236,255,0.62)' : 'rgba(255,255,255,0.9)'
  ctx.beginPath()
  for (let i = 0; i < 44; i++) {
    const near = 0.35 + pick(i) * 0.65, r = (0.5 + near * 1.1) * Math.max(0.8, Math.min(1.5, view.w / 640))
    const x = view.left + wrap(pick(i + 100) * view.w - cam.x * near * 0.6 + Math.sin(time * 0.7 + i) * 7, view.w)
    const y = view.top + wrap(pick(i + 200) * view.h - cam.y * near * 0.6 + time * 17 * near, view.h)
    ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU)
  }
  ctx.fill()
}
