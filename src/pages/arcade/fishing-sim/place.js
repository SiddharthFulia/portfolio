// The place: a fjord in the morning mist, cut open so that one sees the water below.
// 0 is the surface; up is minus. The surface behind the cut runs back to the shore.
//
//   planOf(w, h)  → { box, deep, sky }      yOf(plan, depth)
//   hourOf(time)  → { top, low, land, water, night, warm }     time 0 to 1, 0 is the morning
//   paintShore(g, view)      paintDepths(g, view, plan)       both stand still
//   drawSky(ctx, view, hour)   drawRays, drawSurface, drawWeed, drawBoat …   every frame
import { glow, seeded } from '../../../components/arcade/canvasArt'

export const SHORE = -30 // where the water ends behind the boat
const mix = (a, b, u) => a + (b - a) * u
const blend = (a, b, u) => a.map((v, i) => mix(v, b[i], u))
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`
const ramp = (g, x0, y0, x1, y1, stops) => { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([at, c]) => l.addColorStop(at, c)); return l }
const poly = (g, pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill() }
const oval = (g, x, y, rx, ry, c, turn = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, 7); g.fill() }

export const planOf = (w, h) => {
  if (w < h * 1.15) return { kind: 'tall', deep: 437, sky: 118, box: [236, -118, 428, 588] }
  if (h < 380) return { kind: 'low', deep: 292, sky: 82, box: [150, -82, 600, 400] }
  if (h < 560) return { kind: 'mid', deep: 372, sky: 112, box: [0, -112, 900, 512] }
  return { kind: 'wide', deep: 437, sky: 146, box: [0, -146, 900, 612] }
}
export const yOf = (plan, depth) => 4 + depth * plan.deep

//            time  sky above        sky below        light on land    water  night warm
const HOURS = [
  [0, [112, 158, 168], [250, 222, 186], [238, 226, 214], 0.94, 0, 0.7],
  [0.2, [98, 168, 184], [226, 238, 226], [255, 255, 250], 1, 0, 0],
  [0.45, [92, 158, 180], [240, 232, 206], [255, 246, 226], 1, 0, 0.1],
  [0.58, [84, 104, 144], [255, 178, 122], [246, 190, 158], 0.86, 0.1, 1],
  [0.67, [46, 62, 108], [196, 122, 132], [146, 126, 164], 0.66, 0.7, 0.4],
  [0.75, [16, 32, 62], [62, 96, 120], [86, 112, 158], 0.52, 1, 0],
  [0.9, [20, 40, 70], [84, 118, 136], [90, 118, 160], 0.54, 1, 0],
  [1, [112, 158, 168], [250, 222, 186], [238, 226, 214], 0.94, 0, 0.7],
]
export function hourOf(time) {
  const t = ((time % 1) + 1) % 1, i = Math.max(1, HOURS.findIndex((h) => h[0] >= t)), a = HOURS[i - 1], b = HOURS[i], u = (t - a[0]) / (b[0] - a[0]), land = blend(a[3], b[3], u)
  return { t, top: blend(a[1], b[1], u), low: blend(a[2], b[2], u), land, water: mix(a[4], b[4], u), night: mix(a[5], b[5], u), warm: mix(a[6], b[6], u) }
}

/* ── Above the water ───────────────────────────────────── */
let stars
export function drawSky(ctx, view, hour) {
  ctx.fillStyle = ramp(ctx, 0, view.top, 0, SHORE, [[0, css(hour.top)], [1, css(hour.low)]]); ctx.fillRect(view.left, view.top, view.w, SHORE - view.top + 2)
  if (hour.night > 0.3) {
    stars ??= (() => { const any = seeded(8); return Array.from({ length: 70 }, () => [any(), any() ** 1.4, 0.4 + any() * 0.7]) })()
    ctx.fillStyle = '#fffdf0'
    for (const [x, y, r] of stars) { ctx.globalAlpha = Math.min(1, (hour.night - 0.3) * 1.3 * r); ctx.beginPath(); ctx.arc(view.left + x * view.w, view.top + y * (SHORE - view.top - 50), r * 0.85, 0, 7); ctx.fill() }
    ctx.globalAlpha = 1
  }
  const day = hour.t < 0.66, u = day ? (hour.t + 0.04) / 0.7 : (hour.t - 0.66) / 0.36, x = view.left + view.w * (0.16 + u * 0.72), y = SHORE + 2 - Math.sin(Math.min(1, u) * Math.PI) * Math.min(96, SHORE - view.top - 12)
  if (day) { glow(ctx, x, y, 150, '#ffe3a8', 0.55); glow(ctx, x, y, 30, '#fff8e0', 1); oval(ctx, x, y, 9, 9, '#fffaea') } else { glow(ctx, x, y, 56, '#cfe6ff', 0.45); ctx.fillStyle = '#fdf6dc'; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); oval(ctx, x - 2.6, y - 1.6, 2, 1.6, 'rgba(190,196,190,0.6)'); oval(ctx, x + 3, y + 2.4, 1.6, 1.4, 'rgba(190,196,190,0.6)') }
  return [x, y, day]
}
const ridge = (g, view, any, y, high, rough, color, step = 9) => {
  const pts = [[view.left - 10, SHORE + 2]]
  for (let x = view.left - 10; x <= view.right + step; x += step) { const k = x / 100; pts.push([x, y - high * (0.5 + 0.28 * Math.sin(k * 1.3 + high) + 0.22 * Math.sin(k * 3.1 + y) + (any() - 0.5) * rough)]) }
  pts.push([view.right + 20, SHORE + 2]); poly(g, pts, color)
  return pts
}
function cabin(g, x, y, s, wall, any) {
  g.save(); g.translate(x, y); g.scale(s, s)
  g.strokeStyle = '#3b2b28'; g.lineWidth = 1.4; g.beginPath(); for (const px of [-11, -4, 4, 11, 17]) { g.moveTo(px, -3); g.lineTo(px, 6) } g.stroke()
  poly(g, [[-15, -3], [20, -3], [20, -1], [-15, -1]], '#8a6a4e')
  const [lit, mid, dark] = wall
  poly(g, [[-12, -3], [-12, -14], [6, -14], [6, -3]], ramp(g, 0, -14, 0, -3, [[0, lit], [1, mid]])); poly(g, [[6, -3], [6, -14], [11.5, -20.5], [17, -14], [17, -3]], dark)
  g.strokeStyle = 'rgba(40,8,8,0.25)'; g.lineWidth = 0.5; g.beginPath(); for (let q = -10; q < 6; q += 2) { g.moveTo(q, -14); g.lineTo(q, -3) } g.stroke()
  poly(g, [[-14, -13.4], [-9, -21.6], [11.5, -21.6], [6.6, -13.4]], ramp(g, 0, -21, 0, -13, [[0, '#8f9a9c'], [1, '#566266']])); poly(g, [[11.5, -21.6], [18.6, -13.2], [17.2, -13.2], [11.4, -20.2], [6.6, -13.4]], '#e9ede6')
  for (const wx of [-8, 0.6]) { poly(g, [[wx - 2, -11], [wx + 2.4, -11], [wx + 2.4, -6], [wx - 2, -6]], '#f4f0e2'); poly(g, [[wx - 1.4, -10.4], [wx + 1.8, -10.4], [wx + 1.8, -6.6], [wx - 1.4, -6.6]], '#2e4450') } poly(g, [[9.4, -10], [13.4, -10], [13.4, -3], [9.4, -3]], '#f4f0e2'); poly(g, [[10, -9.4], [12.8, -9.4], [12.8, -3], [10, -3]], '#2f4a4e')
  if (any() > 0.4) { poly(g, [[-5, -21], [-5, -26], [-2, -26], [-2, -21]], '#7a5a50'); poly(g, [[-5.5, -26], [-1.5, -26], [-1.5, -25], [-5.5, -25]], '#4a3a38') }
  g.restore()
}
export const HUTS = [[566, 1.05, 0], [612, 0.86, 1], [652, 1, 2], [702, 0.8, 0]]
export const LIGHT = [838, SHORE - 2]
export function paintShore(g, view) {
  const any = seeded(12), mist = (y, h, a) => { g.fillStyle = ramp(g, 0, y - h, 0, y, [[0, 'rgba(232,240,232,0)'], [1, `rgba(232,240,232,${a})`]]); g.fillRect(view.left, y - h, view.w, h) }
  // Mountains, each row of them paler, with snow and mist between.
  const far = ridge(g, view, any, SHORE - 34, 96, 0.16, '#a9c4c4')
  g.fillStyle = 'rgba(250,252,248,0.75)'; g.beginPath(); for (let i = 2; i < far.length - 2; i++) { const [x, y] = far[i]; if (y < SHORE - 86) { g.moveTo(x - 7, y + 7 + any() * 4); g.lineTo(x, y); g.lineTo(x + 8, y + 8 + any() * 5); g.lineTo(x + 2, y + 6) } } g.fill()
  mist(SHORE, 74, 0.75)
  for (const [y, high, c, d] of [[SHORE - 14, 82, '#7ba5a6', '#6b9698'], [SHORE - 2, 62, '#4f8285', '#41716f']]) {
    const r = ridge(g, view, any, y, high, 0.2, c, 7); g.strokeStyle = d; g.lineWidth = 1.2; g.beginPath(); for (let i = 1; i < r.length - 1; i++) { const [x, q] = r[i]; for (let k = 0; k < 2; k++) { const a = 5 + any() * 14; g.moveTo(x + k * 3, q + 3 + k * 9); g.lineTo(x + k * 3 + a * 0.5, q + 3 + k * 9 + a) } } g.stroke(); mist(SHORE, 34, 0.5)
  }
  // The near shore: rock, grass, pines, huts on posts, a light on its rock.
  const near = ridge(g, view, any, SHORE + 3, 17, 0.3, '#2f5f55', 6)
  for (const [x, y] of near.slice(1, -1)) for (let k = 0; k < 2; k++) {
    if (any() < 0.4 || (x > 540 && x < 730)) continue
    const h = 9 + any() * 13, px = x + any() * 6, py = y + 5
    for (let q = 0; q < 4; q++) poly(g, [[px - (h * 0.3 * (q + 1.4)) / 4, py - h * (0.62 - q * 0.2) + 2], [px, py - h * (1 - q * 0.2)], [px + (h * 0.3 * (q + 1.4)) / 4, py - h * (0.62 - q * 0.2) + 2]], q % 2 ? '#1f463f' : '#275349')
  }
  g.fillStyle = '#7f8f86'; g.beginPath(); for (let x = view.left; x < view.right; x += 7) { g.moveTo(x, SHORE + 3); g.ellipse(x + any() * 6, SHORE + 2, 4 + any() * 5, 1.6 + any() * 1.6, 0, 0, 7) } g.fill()
  const walls = [['#d5503c', '#b23a2e', '#7c2622'], ['#e6b252', '#c98f34', '#8f6222'], ['#c94c3a', '#a63429', '#701f1f']]
  for (const [x, s, w] of HUTS) cabin(g, x, SHORE + 1, s, walls[w], any)
  oval(g, LIGHT[0], SHORE + 3, 24, 6, '#5d6b68'); oval(g, LIGHT[0] - 4, SHORE + 1, 17, 4, '#8d9c94')
  poly(g, [[LIGHT[0] - 5, SHORE], [LIGHT[0] - 3.4, SHORE - 34], [LIGHT[0] + 3.4, SHORE - 34], [LIGHT[0] + 5, SHORE]], ramp(g, LIGHT[0] - 5, 0, LIGHT[0] + 5, 0, [[0, '#fffdf6'], [0.5, '#e8e4d8'], [1, '#a9a79c']])); for (const q of [6, 20]) poly(g, [[LIGHT[0] - 4.8 + q * 0.04, SHORE - q], [LIGHT[0] - 4.5 + q * 0.04, SHORE - q - 7], [LIGHT[0] + 4.5 - q * 0.04, SHORE - q - 7], [LIGHT[0] + 4.8 - q * 0.04, SHORE - q]], ramp(g, LIGHT[0] - 5, 0, LIGHT[0] + 5, 0, [[0, '#e0604a'], [1, '#8f2c28']]))
  poly(g, [[LIGHT[0] - 5, SHORE - 34], [LIGHT[0] - 5, SHORE - 35.6], [LIGHT[0] + 5, SHORE - 35.6], [LIGHT[0] + 5, SHORE - 34]], '#37474a'); poly(g, [[LIGHT[0] - 2.8, SHORE - 35.6], [LIGHT[0] - 2.8, SHORE - 42], [LIGHT[0] + 2.8, SHORE - 42], [LIGHT[0] + 2.8, SHORE - 35.6]], '#dfe9dc'); poly(g, [[LIGHT[0] - 4, SHORE - 42], [LIGHT[0], SHORE - 47], [LIGHT[0] + 4, SHORE - 42]], '#b23a2e')
}

/* ── The water ─────────────────────────────────────────── */
export function paintDepths(g, view, plan) {
  const any = seeded(31), y = (d) => yOf(plan, d), floor = y(1), end = Math.max(view.bottom, floor + 30)
  g.fillStyle = ramp(g, 0, 0, 0, floor, [[0, '#7fd3c0'], [0.06, '#4cb3aa'], [0.3, '#218388'], [0.6, '#125870'], [0.9, '#08304a'], [1, '#051e34']]); g.fillRect(view.left, 0, view.w, end)
  // Rock at the back, on both sides, further away the paler.
  const wall = (side, near, color, seed) => {
    const q = seeded(seed), x0 = side < 0 ? view.left - 10 : view.right + 10, pts = [[x0, -2]]
    for (let v = -2; v <= end + 20; v += 14) pts.push([x0 - side * (near * (0.35 + 0.75 * (v / end) ** 1.4) + Math.sin(v / 37 + seed) * near * 0.16 + (q() - 0.5) * near * 0.16), v])
    pts.push([x0, end + 20]); poly(g, pts, color); return pts
  }
  for (const [near, a] of [[180, 0.16], [118, 0.28], [64, 0.5]]) for (const side of [-1, 1]) {
    const p = wall(side, near * Math.min(1.4, view.w / 900), `rgba(6,40,54,${a})`, near + side)
    g.strokeStyle = `rgba(140,214,204,${a * 0.24})`; g.lineWidth = 1.2; g.beginPath(); for (let i = 2; i < p.length - 2; i++) if (i % 2) { g.moveTo(...p[i]); g.lineTo(p[i][0] + side * (10 + any() * 22), p[i][1] + 5) } g.stroke()
  }
  // The floor: sand and stones, old bones of a ship, corals and vents with their own light.
  const line = []; for (let x = view.left - 10; x <= view.right + 16; x += 12) line.push([x, floor + 10 + Math.sin(x / 74) * 7 + Math.sin(x / 23) * 3])
  const at = (x) => floor + 10 + Math.sin(x / 74) * 7 + Math.sin(x / 23) * 3
  poly(g, [...line.map(([x, v]) => [x, v - 14 - Math.sin(x / 41) * 6]), [view.right + 20, end + 10], [view.left - 20, end + 10]], 'rgba(8,38,54,0.8)')
  const wx = plan.kind === 'tall' ? 560 : 706, wy = at(wx) + 4
  g.save(); g.translate(wx, wy); g.rotate(-0.1); g.scale(plan.kind === 'low' ? 0.7 : 1, plan.kind === 'low' ? 0.7 : 1)
  poly(g, [[-74, 0], [-86, -30], [-58, -24], [30, -22], [66, -34], [78, -36], [60, 0]], ramp(g, 0, -34, 0, 0, [[0, '#23505a'], [1, '#0c2a38']])); g.strokeStyle = '#0a2430'; g.lineWidth = 1.4; g.beginPath(); for (let i = 1; i < 4; i++) { g.moveTo(-80 + i * 2, -30 + i * 8); g.quadraticCurveTo(-10, -16 + i * 6, 72 - i * 4, -34 + i * 9) } g.stroke()
  poly(g, [[-34, -23], [-30, -8], [-12, -6], [-8, -14], [-14, -23]], '#071c28'); g.strokeStyle = '#2c5e66'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(0, -20); g.lineTo(9, -72); g.moveTo(-14, -56); g.lineTo(28, -60); g.stroke(); g.lineWidth = 1; g.beginPath(); g.moveTo(9, -72); g.lineTo(68, -34); g.moveTo(9, -72); g.lineTo(-76, -28); g.stroke()
  poly(g, [[-14, -56], [28, -60], [22, -40], [6, -46], [-8, -34]], 'rgba(64,112,112,0.55)'); g.restore()
  poly(g, [...line, [view.right + 20, end + 10], [view.left - 20, end + 10]], ramp(g, 0, floor, 0, end, [[0, '#123c4c'], [1, '#08222f']]))
  for (let i = 0; i < view.w / 9; i++) { const x = view.left + any() * view.w, v = at(x) + 4 + any() * (end - floor - 8), r = 1.4 + any() * 5; oval(g, x, v, r * 1.4, r * 0.8, `rgba(${40 + any() * 40 | 0},${84 + any() * 30 | 0},${96 + any() * 20 | 0},0.7)`); oval(g, x - r * 0.3, v - r * 0.25, r * 0.8, r * 0.36, 'rgba(120,176,180,0.4)') }
  for (let i = 0; i < view.w / 44; i++) {
    const x = view.left + (i + any()) * 44, v = at(x) + 5, c = ['#e27a62', '#e8b85a', '#5fd0c0', '#b98ae0'][i % 4], n = 4 + (any() * 4 | 0), h = 12 + any() * 16
    g.strokeStyle = c; g.lineCap = 'round'; g.globalAlpha = 0.75
    if (i % 3 === 0) for (let k = 0; k < n; k++) { const a = -1.57 + ((k + 0.5) / n - 0.5) * 1.9; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, v); g.quadraticCurveTo(x + Math.cos(a) * h * 0.4, v + Math.sin(a) * h * 0.7, x + Math.cos(a) * h, v + Math.sin(a) * h); g.stroke() }
    else if (i % 3 === 1) { g.fillStyle = c; g.beginPath(); g.arc(x, v, h * 0.5, Math.PI, 0); g.fill(); g.strokeStyle = 'rgba(6,30,40,0.5)'; g.lineWidth = 0.9; for (let k = 1; k < 5; k++) { g.beginPath(); g.ellipse(x, v, (h * 0.5 * k) / 5, h * 0.5, 0, Math.PI, 0); g.stroke() } } else { g.fillStyle = c; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + (k - 2) * 4.4, v - h * 0.3 - Math.sin(k) * 2, 2.6, h * (0.34 + 0.1 * Math.sin(k * 2)), (k - 2) * 0.16, 0, 7); g.fill() } }
    glow(g, x, v - h * 0.4, h * 1.4, c, 0.22); g.globalAlpha = 1
  }
  for (const vx of [0.2, 0.53, 0.9].map((u) => view.left + u * view.w)) { const v = at(vx) + 6; poly(g, [[vx - 13, v], [vx - 5, v - 22], [vx + 4, v - 24], [vx + 12, v]], '#0a2230'); oval(g, vx - 0.4, v - 23, 4.6, 1.8, '#ff9a5a'); glow(g, vx, v - 26, 26, '#ff8a4a', 0.55) }
}
export function drawRays(ctx, view, plan, t, hour) { // light that comes through the waves
  const strong = hour.water * (1 - hour.night * 0.86) * 0.26
  if (strong < 0.02) return
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 9; i++) {
    const x = view.left + view.w * ((i + 0.5) / 9 + Math.sin(t * 0.13 + i * 2.1) * 0.03), w = 12 + 16 * (0.5 + 0.5 * Math.sin(i * 5.3)), lean = -46 - i * 4, deep = plan.deep * (0.52 + 0.3 * Math.sin(i * 3.7) ** 2)
    ctx.globalAlpha = strong * (0.55 + 0.45 * Math.sin(t * 0.7 + i * 1.7))
    ctx.fillStyle = ramp(ctx, 0, 0, 0, deep, [[0, 'rgba(214,255,232,0.9)'], [1, 'rgba(120,230,214,0)']])
    ctx.beginPath(); ctx.moveTo(x, 2); ctx.lineTo(x + w, 2); ctx.lineTo(x + w * 2.4 + lean, deep); ctx.lineTo(x - w * 0.8 + lean, deep); ctx.fill()
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'
}
const wave = (x, t) => Math.sin(x / 46 + t * 1.1) * 1.7 + Math.sin(x / 19 - t * 1.6) * 0.8
export const lift = wave
// The surface that runs back to the shore, with the light of the sky on it.
export function drawSurface(ctx, view, t, hour, [sx, , day]) {
  const c = blend(hour.low, [64, 140, 144], 0.5), d = blend(hour.top, [24, 96, 104], 0.6)
  ctx.fillStyle = ramp(ctx, 0, SHORE, 0, 6, [[0, css(c)], [1, css(d)]])
  ctx.beginPath(); ctx.moveTo(view.left, SHORE + 2); ctx.lineTo(view.right, SHORE + 2); for (let x = view.right; x >= view.left - 12; x -= 12) ctx.lineTo(x, wave(x, t)); ctx.fill()
  ctx.lineCap = 'round'
  for (let r = 0; r < 5; r++) { // the ripples, wider the nearer
    const y = SHORE + 5 + r * r * 1.25 + r * 1.4
    ctx.strokeStyle = r % 2 ? css(blend(hour.low, [255, 255, 255], 0.4), 0.32) : 'rgba(10,60,70,0.22)'; ctx.lineWidth = 0.6 + r * 0.22; ctx.beginPath()
    for (let i = 0; i < 13; i++) { const x = view.left + ((((i * 97 + r * 41 + t * (3 + r * 1.6)) % (view.w + 60)) + view.w + 60) % (view.w + 60)) - 30, w = 9 + r * 6 + (i % 4) * 5; ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w / 2, y - 1.2, x + w, y) }
    ctx.stroke()
  }
  // The path of light under the sun or the moon.
  ctx.fillStyle = day ? 'rgba(255,240,196,0.8)' : 'rgba(224,238,255,0.65)'; ctx.beginPath()
  for (let i = 0; i < 18; i++) { const u = (i % 9) / 9, y = SHORE + 3 + u * u * 26, w = (3 + u * 15) * (0.4 + 0.6 * Math.abs(Math.sin(t * 1.4 + i * 2.3))), x = sx + Math.sin(i * 7.1 + t * 0.5) * (4 + u * 20); ctx.moveTo(x + w, y); ctx.ellipse(x, y, w, 0.5 + u * 0.8, 0, 0, 7) }
  ctx.fill()
}
export function drawEdge(ctx, view, t, hour) { // where the glass cuts the waves
  ctx.lineWidth = 2.6; ctx.strokeStyle = css(blend([236, 255, 246], hour.low, 0.3), 0.95 - hour.night * 0.45); ctx.beginPath(); for (let x = view.left - 12; x <= view.right + 12; x += 12) ctx.lineTo(x, wave(x, t)); ctx.stroke()
  ctx.lineWidth = 7; ctx.strokeStyle = `rgba(190,250,232,${0.22 - hour.night * 0.14})`; ctx.beginPath(); for (let x = view.left - 12; x <= view.right + 12; x += 12) ctx.lineTo(x, wave(x, t) + 5); ctx.stroke()
}
export function drawWeed(ctx, view, plan, t) { // kelp, on both sides and in the front
  const any = seeded(77), floor = yOf(plan, 1) + 16, n = Math.round(view.w / 62)
  for (let i = 0; i < n; i++) {
    const u = (i + any() * 0.8) / n, x = view.left + u * view.w, edge = Math.abs(u - 0.5) * 2, tall = (0.1 + 0.62 * edge ** 3 * (0.6 + any() * 0.5)) * plan.deep, dark = any()
    ctx.strokeStyle = dark > 0.5 ? '#1f6b56' : '#174f4e'; ctx.fillStyle = dark > 0.5 ? '#2b8a68' : '#1d675c'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, floor)
    const steps = Math.max(3, Math.round(tall / 16)), pts = []
    for (let k = 1; k <= steps; k++) { const v = k / steps, px = x + Math.sin(t * 0.8 + i * 1.7 + v * 3.2) * 11 * v + Math.sin(i * 3) * 12 * v; pts.push([px, floor - v * tall]); ctx.lineTo(px, floor - v * tall) }
    ctx.stroke(); ctx.beginPath()
    pts.forEach(([px, py], k) => { const s = k % 2 ? 1 : -1, l = 11 * (1 - (k / steps) * 0.45); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + s * l * 0.6, py - 7, px + s * l, py - 1 + Math.sin(t + k + i) * 1.6); ctx.quadraticCurveTo(px + s * l * 0.5, py + 2.6, px, py) }); ctx.fill()
  }
}

/* ── The boat ──────────────────────────────────────────── */
// Stands on 0, 0 at the water. Gives back where the end of the rod is, and how far
// it bends with `pull` from 0 to 1.
export const ROD = [66, -26]
export function drawBoat(g, hour, pull, crank) {
  const wood = ramp(g, 0, -30, 0, 16, [[0, '#fffaf0'], [0.45, '#e6ddcb'], [1, '#a89d8c']])
  poly(g, [[-70, -22], [-66, 8], [-52, 17], [34, 17], [56, 6], [80, -31], [58, -23], [20, -18], [-30, -17]], '#6e2622')
  g.save(); g.beginPath(); g.moveTo(-70, -22); g.quadraticCurveTo(-30, -14, 20, -18); g.quadraticCurveTo(56, -21, 80, -31); g.quadraticCurveTo(70, -6, 56, 6); g.quadraticCurveTo(46, 16, 34, 17); g.lineTo(-52, 17); g.quadraticCurveTo(-64, 14, -66, 6); g.closePath(); g.fillStyle = wood; g.fill(); g.clip()
  g.fillStyle = ramp(g, 0, 2, 0, 17, [[0, '#b23a30'], [1, '#6e2020']]); g.fillRect(-80, 3, 170, 20); g.fillStyle = '#1f6f72'; g.beginPath(); g.moveTo(-74, -16); g.quadraticCurveTo(-30, -9, 20, -12); g.quadraticCurveTo(56, -15, 82, -25); g.lineTo(82, -21.4); g.quadraticCurveTo(56, -11, 20, -8.4); g.quadraticCurveTo(-30, -5.4, -74, -12); g.fill()
  g.strokeStyle = 'rgba(70,52,38,0.28)'; g.lineWidth = 0.7; g.beginPath(); for (const v of [-3, 1]) { g.moveTo(-70, v); g.quadraticCurveTo(10, v + 5, 70, v - 9) } g.stroke()
  g.fillStyle = `rgba(46,140,138,${0.46 + hour.night * 0.2})`; g.fillRect(-90, 6, 190, 20); g.restore()
  g.strokeStyle = '#8a5a34'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-71, -22.4); g.quadraticCurveTo(-30, -14.6, 20, -18.6); g.quadraticCurveTo(56, -21.6, 81, -31.6); g.stroke(); g.strokeStyle = '#d9a468'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-71, -23.2); g.quadraticCurveTo(-30, -15.4, 20, -19.4); g.quadraticCurveTo(56, -22.4, 81, -32.4); g.stroke()
  // Wheelhouse with a lamp inside, mast, buoys, a box of ice.
  poly(g, [[-46, -17], [-44, -48], [-12, -48], [-8, -17]], ramp(g, -46, 0, -8, 0, [[0, '#fffdf4'], [0.6, '#e9e0cf'], [1, '#b8ad9a']])); poly(g, [[-50, -47], [-46, -54], [-10, -54], [-5, -47]], ramp(g, 0, -54, 0, -47, [[0, '#cf5a44'], [1, '#8f2f2a']]))
  const pane = hour.night > 0.25 ? '#ffdc8a' : '#4d7f8c'
  for (const [a, b] of [[-40, -30], [-27, -17]]) { poly(g, [[a, -30], [a + 0.6, -43], [b, -43], [b + 0.4, -30]], '#5a4634'); poly(g, [[a + 1.2, -31.2], [a + 1.6, -41.8], [b - 0.8, -41.8], [b - 0.6, -31.2]], pane); poly(g, [[a + 2, -34], [a + 2.2, -41], [a + 5.6, -41], [a + 3, -34]], 'rgba(255,255,255,0.4)') }
  g.strokeStyle = '#7a5434'; g.lineWidth = 2; g.beginPath(); g.moveTo(-26, -54); g.lineTo(-26, -86); g.stroke(); g.strokeStyle = 'rgba(50,44,40,0.7)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(-26, -85); g.lineTo(78, -31); g.moveTo(-26, -85); g.lineTo(-68, -22); g.stroke()
  poly(g, [[-26, -84], [-40, -80], [-26, -76]], '#e2a63a'); oval(g, -26, -87, 2, 2.4, hour.night > 0.25 ? '#fff0b8' : '#e8e4d8')
  for (const [x, c] of [[-60, '#e2643e'], [-54, '#f0b23a']]) { oval(g, x, -21, 4, 4.6, c); oval(g, x - 1.2, -22.6, 1.2, 1.5, 'rgba(255,255,255,0.55)') }
  poly(g, [[6, -19], [6, -29], [26, -30], [26, -20]], ramp(g, 0, -30, 0, -19, [[0, '#5fb0ae'], [1, '#2c6c72']])); poly(g, [[4.6, -29], [4.6, -32], [27.4, -33], [27.4, -30]], '#eaf2ea')
  // The rod in its holder, and the reel that turns.
  const [x, y] = ROD, tx = x + 46 + pull * 12, ty = y - 58 + pull * 40, cx = x + 12, cy = y - 42 + pull * 6
  g.lineCap = 'round'; for (const [w, c] of [[3.4, '#2e2a30'], [1.4, '#d98a3a']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - 9, y + 8); g.lineTo(x, y); g.quadraticCurveTo(cx, cy, tx, ty); g.stroke() }
  oval(g, x - 4, y + 7, 6.4, 6.4, '#2e2a30'); oval(g, x - 4.6, y + 6.4, 4.8, 4.8, '#c9d2d4'); g.strokeStyle = '#39434a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 4.6, y + 6.4); g.lineTo(x - 4.6 + Math.cos(crank) * 9, y + 6.4 + Math.sin(crank) * 9); g.stroke(); oval(g, x - 4.6 + Math.cos(crank) * 9, y + 6.4 + Math.sin(crank) * 9, 2.1, 2.1, '#e2643e')
  return [tx, ty]
}
const LURE = {
  basic(g) { oval(g, 0, 0, 5, 7, '#fff8ee'); g.save(); g.beginPath(); g.rect(-8, -9, 16, 9); g.clip(); oval(g, 0, 0, 5, 7, '#e2483a'); g.restore(); oval(g, -1.6, -3, 1.3, 2, 'rgba(255,255,255,0.7)') },
  spinner(g) { oval(g, 0, 1, 3.6, 8, '#f0c04a'); oval(g, -1, -1, 1.2, 4.6, '#fff2b8'); g.save(); g.rotate(0.5); oval(g, 6, -2, 3, 7, '#dfe8ea'); oval(g, 5.2, -3, 1, 4.6, '#fff'); g.restore() },
  jig(g) { g.strokeStyle = '#ff7eb0'; g.lineWidth = 1.3; g.beginPath(); for (let i = -3; i <= 3; i++) { g.moveTo(0, 2); g.quadraticCurveTo(i * 1.6, 7, i * 2.3, 13) } g.stroke(); oval(g, 0, -1, 5.4, 5.8, '#5fe0b8'); oval(g, 1.8, -2, 1.7, 1.9, '#fff'); oval(g, 2.1, -2, 0.9, 1.1, '#12222a') },
  deep(g) { glow(g, 0, 0, 20, '#7af0e0', 0.8); g.fillStyle = '#31557a'; g.beginPath(); g.moveTo(0, -9); g.quadraticCurveTo(6, -2, 3, 8); g.lineTo(0, 12); g.lineTo(-3, 8); g.quadraticCurveTo(-6, -2, 0, -9); g.fill(); oval(g, 0, -2, 2.6, 3.4, '#c9fff4') },
}
export function drawLure(g, id) {
  g.strokeStyle = '#dfe6e6'; g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 6); g.lineTo(0, 13); g.arc(-3.4, 13, 3.4, 0, 2.7); g.stroke(); LURE[id](g)
}

/* ── Who else lives here ───────────────────────────────── */
export function drawJelly(g, t, c) {
  const p = 0.5 + 0.5 * Math.sin(t * 1.8), w = 11 + p * 3, h = 10 - p * 2
  glow(g, 0, -2, 26, c, 0.35); g.strokeStyle = c; g.globalAlpha *= 0.55; g.lineWidth = 1.1; g.beginPath(); for (let i = -3; i <= 3; i++) { g.moveTo(i * 2.8, 1); g.bezierCurveTo(i * 3 + Math.sin(t * 2 + i) * 4, 10, i * 2.4 - Math.sin(t * 2 + i) * 4, 18, i * 3 + Math.sin(t * 1.6 + i) * 5, 27) } g.stroke()
  g.fillStyle = c; g.beginPath(); g.moveTo(-w, 2); g.bezierCurveTo(-w, -h * 1.5, w, -h * 1.5, w, 2); g.quadraticCurveTo(0, 5, -w, 2); g.fill(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(-w * 0.3, -h * 0.5, w * 0.3, h * 0.2, -0.5, 0, 7); g.fill()
}
export function drawWhale(g, t) { // far away, only a shape
  const b = Math.sin(t * 0.8) * 5
  g.fillStyle = 'rgba(6,46,62,0.5)'; g.beginPath(); g.moveTo(128, 2); g.bezierCurveTo(110, -30, 40, -36, -30, -20); g.quadraticCurveTo(-90, -8, -128, b - 2); g.quadraticCurveTo(-150, b - 20, -164, b - 14); g.quadraticCurveTo(-150, b - 2, -146, b + 3); g.quadraticCurveTo(-154, b + 14, -160, b + 22); g.quadraticCurveTo(-140, b + 16, -124, b + 8); g.quadraticCurveTo(-60, 22, 20, 28); g.quadraticCurveTo(100, 28, 128, 2); g.fill()
  g.beginPath(); g.moveTo(40, 18); g.quadraticCurveTo(20, 52, -10, 60); g.quadraticCurveTo(0, 30, 14, 20); g.fill()
}
