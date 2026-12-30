// Where it takes place: a valley in the far north, at night, with an aurora
// over it. The land goes round once every 3600 units; mountains further away
// move past more slowly and repeat with it.
//
//   makeNorth(view, k)
//     .draw(ctx, cam, run, t, light, colors)
//          all that lies behind the game. `cam`: the spot of the land at the left
//          edge; `run`: how far the picture has moved in all, for what does not
//          repeat with the land; `light`: 1, more after a bomb; colors: hueOf(wave)
//     .snow(ctx, run, t)          what falls in front of it
import { glow, seeded } from '../../../components/arcade/canvasArt'
import { makeNoise } from '../../../components/arcade/noise'
import { GROUND, LAND } from './rules.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
export const EDGE = GROUND - 25 // where the snow plain begins
const LIGHTS = [['#5dffb4', '#28c8b0', '#7a5cff'], ['#4ff0e0', '#4a9cff', '#d25cff'], ['#c8ff7a', '#3fdc9a', '#ff5f9a']]
export const hueOf = (wave) => LIGHTS[Math.floor((wave - 1) / 2) % LIGHTS.length]

const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext('2d')] }

// Mountains with a side in the light and one in the shade.
function range(k, lap, high, many, seed, { snow, shade, rock, haze }) {
  const tall = high + 10, [c, g] = canvasOf(lap * k, tall * k), any = seeded(seed)
  g.scale(k, k)
  const peaks = Array.from({ length: many }, (_, i) => ({ x: ((i + any() * 0.8) / many) * lap, h: high * (0.45 + any() ** 1.3 * 0.55), a: 0.7 + any() * 0.5, b: 0.7 + any() * 0.5, s: 1 + Math.floor(any() * 9999) })).sort((p, q) => q.h - p.h)
  const down = (o, x0, y0, x1, y1, steps, rough) => { const l = []; for (let i = 1; i <= steps; i++) { const t = i / steps; l.push([x0 + (x1 - x0) * t + (o() - 0.5) * rough, y0 + (y1 - y0) * (t + (o() - 0.5) * 0.5 / steps)]) } l[steps - 1] = [x1, y1]; return l }
  for (const p of peaks) for (const off of [0, -lap, lap]) {
    const x = p.x + off, wl = p.h * p.a, wr = p.h * p.b, top = tall - p.h
    if (x + wr < 0 || x - wl > lap) continue
    const o = seeded(p.s), left = down(o, x, top, x - wl, tall, 9, 7), right = down(o, x, top, x + wr, tall, 9, 7), spine = down(o, x, top, x + (o() - 0.35) * p.h * 0.5, tall, 8, p.h * 0.13)
    const fill = (points, from, to) => { const l = g.createLinearGradient(0, top, 0, tall); l.addColorStop(0, from); l.addColorStop(1, to); g.fillStyle = l; g.beginPath(); g.moveTo(x, top); for (const q of points) g.lineTo(...q); g.closePath(); g.fill() }
    fill([...left, [x - wl, tall], ...[...spine].reverse()], snow, haze); fill([...right, [x + wr, tall], ...[...spine].reverse()], shade, haze)
    // Ribs of bare rock where the snow does not hold.
    for (let i = 0; i < 9; i++) {
      const t = 0.25 + o() * 0.6, on = o() < 0.5 ? -1 : 1, y = top + p.h * t, mx = x + on * p.h * t * (0.1 + o() * 0.55), l = p.h * (0.08 + o() * 0.17)
      g.globalAlpha = 0.5 * (1 - t); g.fillStyle = rock; g.beginPath(); g.moveTo(mx, y); g.lineTo(mx + on * l * 0.5, y + l); g.lineTo(mx + on * l * 0.16, y + l * 0.7); g.lineTo(mx - on * l * 0.1, y + l * 1.2); g.fill(); g.globalAlpha = 1
    }
    g.strokeStyle = 'rgba(236,252,255,0.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(...left[3]); g.lineTo(...left[1]); g.lineTo(...left[0]); g.lineTo(x, top); g.stroke()
  }
  return { c, w: lap, h: tall }
}

const pine = (g, x, y, h, o) => {
  const w = h * 0.2
  g.fillStyle = '#0b2030'; g.fillRect(x - h * 0.02, y - h * 0.14, h * 0.04, h * 0.14)
  for (let i = 0; i < 5; i++) {
    const t = i / 5, yy = y - h * 0.1 - h * 0.18 * i, half = w * (1 - t * 0.78) * (0.9 + o() * 0.2)
    g.fillStyle = i % 2 ? '#10303f' : '#0d2836'; g.beginPath(); g.moveTo(x - half, yy); g.lineTo(x, yy - h * 0.32); g.lineTo(x + half, yy); g.quadraticCurveTo(x, yy - h * 0.05, x - half, yy); g.fill()
    g.fillStyle = 'rgba(206,240,250,0.75)'; g.beginPath(); g.moveTo(x - half, yy); g.lineTo(x - half * 0.1, yy - h * 0.27); g.lineTo(x - half * 0.35, yy - h * 0.08); g.fill()
  }
}
const hut = (g, x, y, k) => {
  g.save(); g.translate(x, y); g.scale(k, k)
  glow(g, 0, -6, 62, '#ffb040', 0.5)
  g.fillStyle = '#4a1f22'; g.fillRect(-21, -19, 42, 20); g.fillStyle = '#6b2c2a'; for (let i = 0; i < 6; i++) g.fillRect(-21 + i * 7.2, -19, 5.6, 20)
  g.fillStyle = '#ffd37a'; g.fillRect(-15, -13, 8, 8); g.fillRect(6, -13, 8, 8); g.fillStyle = '#4a1f22'; g.fillRect(-11.6, -13, 1.2, 8); g.fillRect(9.4, -13, 1.2, 8); g.fillStyle = '#2b1218'; g.fillRect(-4, -12, 7, 13)
  g.fillStyle = '#e2f6ff'; g.beginPath(); g.moveTo(-28, -16); g.quadraticCurveTo(-14, -31, 0, -37); g.quadraticCurveTo(14, -31, 28, -16); g.quadraticCurveTo(14, -21, 0, -29); g.quadraticCurveTo(-14, -21, -28, -16); g.fill()
  g.fillStyle = '#8fbdd6'; g.beginPath(); g.moveTo(0, -29); g.quadraticCurveTo(14, -21, 28, -16); g.quadraticCurveTo(12, -19, 0, -25); g.fill()
  g.fillStyle = '#5c4a4a'; g.fillRect(9, -39, 6, 11); g.fillStyle = '#eefaff'; g.fillRect(8, -41, 8, 3)
  g.restore()
}

// The plain, with everything that stands on it, a quarter of the land at a time.
const PART = LAND / 4
function plain(k, part, bottom) {
  const up = 110, [c, g] = canvasOf(PART * k, (bottom - EDGE + up) * k), any = seeded(5), n = makeNoise(12), x0 = part * PART
  g.scale(k, k); g.translate(-x0, up - EDGE)
  const things = []
  for (let i = 0; i < 74; i++) { const x = any() * LAND; if (n.fine(x / 260, 3, 2) > 0.47) things.push({ x, h: 26 + any() * 44, s: i + 1, y: EDGE + 1 + any() * 7 }) }
  for (const x of [240, 330, 1180, 1960, 2040, 2130, 2900]) things.push({ x, hut: 0.95 + (x % 7) * 0.05, y: EDGE + 9 })
  things.sort((a, b) => a.y - b.y)
  const everywhere = (x, r, draw) => { for (const o of [0, -LAND, LAND]) if (x + o + r > x0 && x + o - r < x0 + PART) draw(x + o) }
  const line = (x) => EDGE + Math.sin((x / LAND) * Math.PI * 14) * 2.6 + Math.sin((x / LAND) * Math.PI * 46) * 1.2
  const l = g.createLinearGradient(0, EDGE, 0, bottom)
  for (const [at, col] of [[0, '#e4f8fb'], [0.1, '#b4dfe9'], [0.4, '#6da9c4'], [1, '#234f74']]) l.addColorStop(at, col)
  g.fillStyle = l; g.beginPath(); g.moveTo(x0, bottom); for (let x = x0; x <= x0 + PART; x += 10) g.lineTo(x, line(x)); g.lineTo(x0 + PART, bottom); g.fill()
  g.save(); g.clip()
  for (const [x, w, y] of [[620, 210, 24], [1560, 260, 30], [2500, 240, 22], [3280, 190, 34]]) everywhere(x, w, (at) => { // frozen lakes hold the light of the sky
    const ice = g.createLinearGradient(0, EDGE + y - 12, 0, EDGE + y + 14); ice.addColorStop(0, '#1f5c70'); ice.addColorStop(1, '#58d3b8')
    g.fillStyle = ice; g.beginPath(); g.ellipse(at, EDGE + y, w, 13, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(235,252,255,0.8)'; g.lineWidth = 1.6; g.stroke()
    g.strokeStyle = 'rgba(214,255,240,0.5)'; g.lineWidth = 0.8; const o = seeded(x); for (let i = 0; i < 12; i++) { const cx = at + (o() - 0.5) * w * 1.6, cy = EDGE + y + (o() - 0.5) * 16; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 20 + o() * 40, cy + (o() - 0.5) * 6); g.stroke() }
  })
  for (let i = 0; i < 90; i++) { const x = any() * LAND, y = EDGE + 12 + any() ** 0.7 * (bottom - EDGE), w = 30 + any() * 90, r = 2 + (y - EDGE) * 0.08; everywhere(x, w, (at) => { g.fillStyle = 'rgba(34,86,124,0.2)'; g.beginPath(); g.ellipse(at, y + r * 0.6, w, r, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(240,253,255,0.24)'; g.beginPath(); g.ellipse(at - w * 0.08, y - r * 0.2, w * 0.9, r * 0.7, 0, 0, 7); g.fill() }) }
  g.restore()
  for (const o of things) everywhere(o.x, 70, (at) => {
    g.fillStyle = 'rgba(20,62,96,0.35)'; g.beginPath(); g.ellipse(at + (o.hut ? 16 : o.h * 0.18), o.y + 1, o.hut ? 38 : o.h * 0.3, 3, 0, 0, 7); g.fill()
    if (o.hut) hut(g, at, o.y, o.hut); else pine(g, at, o.y, o.h, seeded(o.s))
  })
  return { c, w: PART, h: bottom - EDGE + up, y: EDGE - up }
}

/* The aurora: curtains of rays, painted small and shown large. The next picture
   of it grows a few rays a frame behind the one that is seen. */
const WIDE = 260, HIGH = 90, RAY = 2, CURTAINS = 3, AT_ONCE = 60
function makeAurora() {
  const n = makeNoise(4), strips = {}, RAYS = (WIDE / RAY) * CURTAINS
  const strip = (colors) => (strips[colors[0]] ??= (() => { const [s, q] = canvasOf(1, 64), l = q.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, `${colors[2]}00`); l.addColorStop(0.4, `${colors[2]}66`); l.addColorStop(0.7, `${colors[1]}aa`); l.addColorStop(0.87, colors[0]); l.addColorStop(1, `${colors[0]}00`); q.fillStyle = l; q.fillRect(0, 0, 1, 64); return s })())
  let [seen, next] = [canvasOf(WIDE, HIGH), canvasOf(WIDE, HIGH)], done = RAYS, t = 0, off = 0, colors = null
  const paint = (many) => {
    const g = next[1], s = strip(colors)
    for (const end = Math.min(RAYS, done + many); done < end; done++) {
      const k = Math.floor((done * RAY) / WIDE), x = (done * RAY) % WIDE, a = (x * 0.58 + off * (0.2 + k * 0.06)) / 46 + k * 7
      const foot = HIGH * (0.44 + k * 0.17) + (n.fine(a * 0.7 + t * 0.0012, k * 3 + t * 0.0005, 3) - 0.5) * HIGH * 0.62
      const ray = n(a * 9 + t * 0.006, k * 5 + t * 0.011), veil = n(a * 1.1 - t * 0.002, k * 9 + 2), long = HIGH * (0.32 + ray * 0.3)
      g.globalAlpha = Math.max(0, veil - 0.24) * (0.34 + ray * 0.75)
      g.drawImage(s, x, foot - long, RAY, long)
    }
  }
  return (now, at, of) => {
    if (done >= RAYS) {
      const fresh = colors !== of
      if (!fresh && now === t && at === off) return seen[0]
      ;[t, off, colors, done] = [now, at, of, 0]
      next[1].globalCompositeOperation = 'source-over'; next[1].globalAlpha = 1; next[1].clearRect(0, 0, WIDE, HIGH); next[1].globalCompositeOperation = 'lighter'
      if (fresh || calm.matches) paint(RAYS)
    }
    paint(AT_ONCE)
    if (done >= RAYS) [seen, next] = [next, seen]
    return seen[0]
  }
}

export default function makeNorth(view, k) {
  const far = range(Math.min(1, k * 0.7), LAND / 4, 176, 7, 21, { snow: '#9fd0dc', shade: '#2d5f7e', rock: '#1c4560', haze: '#2b6a7c' }), mid = range(Math.min(1.5, k), LAND / 2, 128, 13, 8, { snow: '#cdeff2', shade: '#23557a', rock: '#123650', haze: '#1f5670' })
  const parts = [], aurora = makeAurora(), any = seeded(3)
  const flakes = Array.from({ length: 70 }, () => ({ x: any(), y: any(), d: 0.3 + any() * 0.7, s: any() * 7 }))
  const [sky, g] = canvasOf(view.w * Math.min(k, 1.5), (EDGE + 6 - view.top) * Math.min(k, 1.5)), q = Math.min(k, 1.5)
  g.setTransform(q, 0, 0, q, -view.left * q, -view.top * q)
  const l = g.createLinearGradient(0, view.top, 0, EDGE); l.addColorStop(0, '#030b1c'); l.addColorStop(0.5, '#082238'); l.addColorStop(0.86, '#12485a'); l.addColorStop(1, '#2a7a80')
  g.fillStyle = l; g.fillRect(view.left, view.top, view.w, view.h)
  for (let i = 0; i < 210; i++) { const y = view.top + any() ** 1.4 * (EDGE - view.top); g.globalAlpha = (0.2 + any() * 0.7) * (1 - (y - view.top) / (EDGE - view.top)); g.fillStyle = '#e8fbff'; g.beginPath(); g.arc(view.left + any() * view.w, y, 0.5 + any() ** 5 * 1.3, 0, 7); g.fill() }
  g.globalAlpha = 1
  const lay = (ctx, { c, w, h }, cam, y) => { let x = view.left - ((cam * w) / LAND) % w; if (x > view.left) x -= w; for (; x < view.right; x += w) ctx.drawImage(c, x, y, w + 0.6, h) }
  return {
    draw(ctx, cam, run, t, light, colors) {
      const still = calm.matches
      ctx.drawImage(sky, view.left, view.top, view.w, EDGE + 6 - view.top)
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, 0.78 * light)
      ctx.drawImage(aurora(still ? 0 : t, run * 0.1, colors), view.left, view.top, view.w, (EDGE - view.top) * 0.9)
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1
      lay(ctx, far, cam, EDGE - 158); lay(ctx, mid, cam, EDGE - 116)
      // The light of the sky lies on the snow.
      ctx.save(); ctx.globalAlpha = 0.5 * Math.min(1.6, light); ctx.translate((view.left + view.right) / 2, EDGE); ctx.scale(1, 0.24); glow(ctx, 0, 0, view.w * 0.65, colors[0], 0.34); ctx.restore()
      for (let i = 0; i < 4; i++) for (const o of [0, LAND]) {
        const x = view.left + i * PART - cam + o
        if (x > view.right || x + PART < view.left) continue
        const p = (parts[i] ??= plain(Math.min(k, 1.7), i, view.bottom + 2)); ctx.drawImage(p.c, x, p.y, p.w + 0.6, p.h)
      }
    },
    // One part of the plain ahead of time.
    ahead() { for (let i = 0; i < 4; i++) if (!parts[i]) { parts[i] = plain(Math.min(k, 1.7), i, view.bottom + 2); return } },
    snow(ctx, run, t) {
      if (calm.matches) return
      ctx.fillStyle = '#ffffff'
      for (const f of flakes) {
        const x = (((f.x * view.w - run * f.d + Math.sin(t * 0.012 + f.s) * 14 - t * 0.25) % view.w) + view.w) % view.w, y = (f.y * view.h + t * (0.35 + f.d * 0.55)) % view.h
        ctx.globalAlpha = 0.25 + f.d * 0.45; ctx.beginPath(); ctx.arc(view.left + x, view.top + y, 0.7 + f.d * 1.5, 0, 7); ctx.fill()
      }
      ctx.globalAlpha = 1
    },
  }
}
