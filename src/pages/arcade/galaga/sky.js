// Where it takes place: high over the night side of home, in front of a
// nebula. The hive comes through two rifts, left and right.
//
//   nebula(view, n)            its clouds, painted bit by bit (noise.js)
//   paintSky(g, view, n, clouds)         all that stands still
//   makeRoad(view)             stars that rush by and the lamps along the way
//   drawRift(ctx, x, y, …)     the tear they come through
import { glow, seeded } from '../../../components/arcade/canvasArt'
import { makeNoise, paintSlowly, painted, smooth } from '../../../components/arcade/noise'
import { H, MID, W } from './rules.js'

// Four regions, one after the other. `far` and `deep`: the dark between the
// clouds; `cloud`: their colours from edge to heart.
export const REGIONS = [
  { hue: '#57b6ff', far: [10, 20, 58], deep: [3, 6, 24], cloud: [[24, 66, 150], [196, 62, 128], [255, 190, 150]] },
  { hue: '#4fe0c8', far: [4, 34, 52], deep: [2, 9, 22], cloud: [[12, 92, 118], [32, 176, 150], [226, 255, 196]] },
  { hue: '#ff9a5c', far: [36, 14, 44], deep: [10, 4, 22], cloud: [[112, 28, 84], [220, 84, 52], [255, 220, 142]] },
  { hue: '#a99bff', far: [20, 16, 66], deep: [6, 4, 26], cloud: [[52, 48, 176], [140, 92, 236], [216, 226, 255]] },
]
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

export const nebula = (view, n) => {
  const { far, deep, cloud } = REGIONS[n], a = makeNoise(31 + n * 7), b = makeNoise(63 + n * 5), w = 380, h = Math.max(120, Math.round((380 * view.h) / view.w))
  return paintSlowly(w, h, (px, py) => {
    const x = (view.left + (px / w) * view.w) / 170, y = (view.top + (py / h) * view.h) / 170
    const bend = a.fine(x + 4, y + 1, 3) * 2.2, cloudy = a.fine(x + bend, y * 1.25 - bend * 0.7, 6), dust = b.fine(x * 1.7 - bend, y * 1.7, 4)
    // Thicker towards the sides: the middle belongs to the fight.
    const side = Math.min(1, Math.abs(px / w - 0.5) * 2), wisp = b.fine(x * 5 + bend * 3, y * 5, 4)
    const thick = smooth(0.4, 0.86, cloudy + side * side * 0.12 + (wisp - 0.5) * 0.24) * (0.5 + side * 0.5)
    let c = mix(far, deep, smooth(0, 1, py / h * 0.8 + 0.1))
    c = mix(c, cloud[0], thick * 0.9)
    c = mix(c, cloud[1], smooth(0.4, 1, thick) * 0.72)
    c = mix(c, cloud[2], smooth(0.7, 1.05, thick + (wisp - 0.5) * 0.3) * 0.6)
    const dark = (1 - smooth(0.5, 0.76, dust) * 0.66) * (0.82 + wisp * 0.3)
    return [c[0] * dark, c[1] * dark, c[2] * dark, 255]
  })
}

// Home: only its edge is lit, the towns are awake.
const planet = (g, view, n) => {
  const R = 1250, cx = MID + 70, top = H - 96, cy = top + R, any = seeded(77 + n), air = g.createRadialGradient(cx, cy, R, cx, cy, R + 74)
  for (const [at, a] of [[0, 0.72], [0.06, 0.44], [0.2, 0.2], [0.5, 0.06], [1, 0]]) air.addColorStop(at, `rgba(96,190,255,${a})`)
  g.fillStyle = air; g.fillRect(view.left, top - 80, view.w, view.bottom - top + 80)
  // The sun stands on the left: the edge is brightest there.
  const sx = view.left + view.w * 0.2, sy = cy - Math.sqrt(R * R - (sx - cx) ** 2)
  g.save(); g.translate(sx, sy); g.rotate(Math.atan2(sx - cx, cy - sy)); g.scale(5, 1); glow(g, 0, 0, 34, '#d8f4ff', 0.75); g.restore()
  g.save()
  g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip()
  const body = g.createRadialGradient(cx, cy, R - 150, cx, cy, R)
  body.addColorStop(0, '#02040d'); body.addColorStop(0.55, '#050c20'); body.addColorStop(0.86, '#0b2146'); body.addColorStop(0.97, '#1d5590'); body.addColorStop(1, '#3f93d2')
  g.fillStyle = body; g.fillRect(view.left, top - 4, view.w, view.bottom - top + 8)
  // Clouds, and the lights of towns strung along coasts.
  const land = makeNoise(11 + n), wide = 260, high = Math.max(24, Math.round((wide * (view.bottom - top)) / view.w))
  g.globalAlpha = 0.5
  g.drawImage(painted(wide, high, (x, y) => { const v = smooth(0.5, 0.8, land.fine(x / 26 + 3, y / 9, 5)); return [120, 176, 232, v * 120] }), view.left, top, view.w, view.bottom - top)
  g.globalAlpha = 1
  for (let k = 0; k < 11; k++) {
    let x = view.left + any() * view.w, y = top + 26 + any() * (view.bottom - top - 20), a = any() * 7
    for (let i = 0; i < 34; i++) {
      a += (any() - 0.5) * 1.3; x += Math.cos(a) * 5; y += Math.sin(a) * 1.5
      const big = any()
      if (big > 0.9) glow(g, x, y, 9, '#ffb45c', 0.5)
      g.fillStyle = big > 0.6 ? '#ffe2a8' : '#e8944a'; g.globalAlpha = 0.35 + big * 0.6
      g.beginPath(); g.arc(x + (any() - 0.5) * 6, y + (any() - 0.5) * 3, 0.5 + big * 0.7, 0, 7); g.fill()
    }
  }
  g.globalAlpha = 1
  g.restore()
}

export function paintSky(g, view, n, clouds) {
  const any = seeded(5 + n), { hue } = REGIONS[n]
  g.imageSmoothingQuality = 'high'
  g.drawImage(clouds, view.left, view.top, view.w, view.h)
  for (let i = 0; i < 260; i++) {
    const x = view.left + any() * view.w, y = view.top + any() * view.h, big = any()
    g.globalAlpha = 0.2 + any() * 0.55
    g.fillStyle = ['#ffffff', '#cfe0ff', '#ffe4c4'][i % 3]
    g.beginPath(); g.arc(x, y, big > 0.93 ? 1.15 : big > 0.6 ? 0.7 : 0.45, 0, 7); g.fill()
    if (big > 0.985) { glow(g, x, y, 22, hue, 0.7); g.globalAlpha = 0.5; g.fillRect(x - 9, y - 0.3, 18, 0.6); g.fillRect(x - 0.3, y - 9, 0.6, 18) }
  }
  g.globalAlpha = 1
  // A moon in the light of the same sun, where there is room for it.
  const r = 46, mx = view.right - r * 0.9, my = view.top + view.h * 0.47
  if (view.w > W * 1.3) {
    glow(g, mx - 10, my - 10, r * 2, hue, 0.28)
    const l = g.createRadialGradient(mx - r * 0.55, my - r * 0.6, r * 0.1, mx - r * 0.2, my - r * 0.2, r * 1.25)
    l.addColorStop(0, '#d9e6f6'); l.addColorStop(0.35, '#7f95bb'); l.addColorStop(0.75, '#27365c'); l.addColorStop(1, '#0a1127')
    g.fillStyle = l; g.beginPath(); g.arc(mx, my, r, 0, 7); g.fill()
    g.save(); g.beginPath(); g.arc(mx, my, r, 0, 7); g.clip()
    for (const [x, y, c] of [[-20, -16, 9], [-2, -26, 6], [-28, 6, 6], [2, -4, 11], [-10, 22, 7], [20, 14, 8]]) {
      g.fillStyle = 'rgba(10,18,44,0.34)'; g.beginPath(); g.arc(mx + x, my + y, c, 0, 7); g.fill()
      g.strokeStyle = 'rgba(230,240,255,0.32)'; g.lineWidth = 1; g.beginPath(); g.arc(mx + x, my + y, c, 0.4, 2.6); g.stroke()
    }
    g.restore()
  }
  planet(g, view, n)
  const shade = g.createLinearGradient(0, view.top, 0, view.top + 90)
  shade.addColorStop(0, 'rgba(2,4,14,0.5)'); shade.addColorStop(1, 'rgba(2,4,14,0)')
  g.fillStyle = shade; g.fillRect(view.left, view.top, view.w, 90)
}

/* ── What moves behind the fight ─────────────────── */
export function makeRoad() {
  const any = seeded(9), stars = Array.from({ length: 96 }, (_, i) => ({ x: any(), y: any(), layer: i % 3, tint: any() > 0.7 }))
  let road = 0
  return {
    move(far) { road += far },
    // `rush` is 0 on the way and up to 1 between two stages.
    draw(ctx, view, rush, hue) {
      for (const s of stars) {
        const fast = [0.5, 1.1, 2][s.layer], y = view.top + ((s.y * view.h + road * fast) % view.h), long = 1.2 + s.layer * 1.1 + rush * fast * 62, wide = 0.8 + s.layer * 0.35
        ctx.globalAlpha = [0.4, 0.6, 0.85][s.layer]
        ctx.fillStyle = s.tint ? hue : '#ffffff'
        ctx.fillRect(view.left + s.x * view.w, y - long, wide, long)
      }
      ctx.globalAlpha = 1
    },
    // Lamps on both sides: up to here the ship can fly.
    lamps(ctx, view, left, right, hue) {
      const gap = 118, from = view.top - gap + ((road * 1.1) % gap)
      for (let y = from; y < view.bottom; y += gap) for (const [x, dir] of [[left, 1], [right, -1]]) {
        glow(ctx, x, y, 20, hue, 0.55)
        ctx.fillStyle = 'rgba(8,14,34,0.9)'; ctx.fillRect(x - 2.6, y - 9, 5.2, 18)
        ctx.fillStyle = 'rgba(214,230,255,0.75)'; ctx.fillRect(x - 2.6, y - 9, 1.3, 18)
        ctx.fillStyle = '#f4faff'; ctx.fillRect(x + dir * 1.4 - 1, y - 5, 2, 10)
      }
    },
  }
}

// A whirl, seen from the side: the board draws it turning and pressed flat.
export const RIFT = 190
export const paintRift = (g) => {
  const n = makeNoise(4), size = 150
  g.drawImage(painted(size, size, (px, py) => {
    const x = (px / size) * 2 - 1, y = (py / size) * 2 - 1, r = Math.hypot(x, y)
    if (r > 1) return [0, 0, 0, 0]
    const a = Math.atan2(y, x) + 5.2 * (1 - r) ** 1.4, arm = 0.5 + 0.5 * Math.cos(a * 3), rough = n.fine(Math.cos(a) * 2.4 + 5, Math.sin(a) * 2.4 + r * 3, 4)
    const light = smooth(0.25, 0.9, arm * 0.62 + rough * 0.6) * smooth(1, 0.5, r) + smooth(0.34, 0, r)
    const c = mix(mix([72, 60, 255], [236, 72, 214], smooth(0.9, 0.35, r)), [255, 240, 255], smooth(0.4, 0.05, r))
    return [...c, Math.min(1, light) * 235]
  }), -RIFT / 2, -RIFT / 2, RIFT, RIFT)
}
