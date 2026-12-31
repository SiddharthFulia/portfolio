// The mountain, cut open: the surface with its hours, the shaft, the rock around
// the rooms, and the hall below, where one digs oneself. In pixels of the page.
//
//   const plan = planOf(w, h, 12)       where everything is
//   paintLand(g, plan)  paintRock(g, plan)  paintHall(g, plan)     still pictures
//   drawSky(g, plan, hour, t)  drawWheel  drawCage  drawTrain  drawHeap(g, level)  drawCracks
import { glow, seeded } from '../../../components/arcade/canvasArt'

const { PI, sin, cos, min, max, round } = Math
const clamp = (v, a, b) => max(a, min(b, v))
const poly = (g, pts, color) => { g.fillStyle = color; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill() }
const box = (g, x, y, w, h, r, color) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }
const bar = (g, x0, y0, x1, y1, w, color, cap = 'butt') => { g.strokeStyle = color; g.lineWidth = w; g.lineCap = cap; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke() }
const down = (g, y0, y1, ...stops) => { const l = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => l.addColorStop(i / (stops.length - 1), c)); return l }

export function planOf(w, h, count) {
  const sky = round(clamp(h * 0.17, 44, 132)), hall = round(clamp(h * 0.3, 100, 250)), sw = round(clamp(w * 0.055, 26, 60)), lab = h < 460 ? 30 : 40, gap = clamp(w * 0.009, 5, 11), x0 = sw + gap * 2, wide = w - x0 - gap * 0.5, high = h - sky - hall
  const fits = [3, 4, 6].map((cols) => { const rows = Math.ceil(count / cols), rw = max(8, wide / cols - gap), rh = max(8, high / rows - lab - gap); return { cols, rows, rw, rh, s: min(rw / 110, rh / 74) } }), { cols, rows, rw, rh, s } = fits.reduce((a, b) => (b.s > a.s ? b : a))
  const rooms = Array.from({ length: count }, (_, i) => { const x = x0 + (i % cols) * (rw + gap), y = sky + gap + Math.floor(i / cols) * (high / rows); return { x, y, w: rw, h: rh, s, lab, ox: x + rw / 2, oy: y + rh - 4 * s, R: { hw: rw / s / 2, H: rh / s - 4 } } })
  const floor = round(h - hall * 0.2), man = (hall * 0.64) / 100, face = w * (w < 600 ? 0.71 : 0.74)
  return { w, h, sky, hall: h - hall, floor, rail: h - hall * 0.075, shaft: { x: gap * 0.7, w: sw, cx: gap * 0.7 + sw / 2 }, cols, rows, rooms, face, man: { x: face + 6 * man - 71 * man, y: floor + 4 * man, k: man }, heap: { x: gap + sw + (face - 66 * man - sw - gap) * 0.42, y: floor + 3, r: min(hall * 0.62, (face - 66 * man - sw) * 0.36) } }
}

/* ── The hours ───────────────────────────────────────── */
const HOURS = [[0, [104, 98, 168], [255, 192, 164], [238, 200, 204], 0.25], [0.12, [132, 152, 214], [252, 224, 206], [255, 250, 244], 0], [0.46, [132, 152, 214], [252, 224, 206], [255, 250, 244], 0], [0.6, [88, 64, 138], [255, 152, 98], [246, 178, 154], 0.2], [0.7, [22, 17, 56], [74, 50, 106], [112, 100, 168], 1], [0.92, [22, 17, 56], [74, 50, 106], [112, 100, 168], 1], [1, [104, 98, 168], [255, 192, 164], [238, 200, 204], 0.25]]
export function hourOf(v) {
  const u = v - Math.floor(v), i = HOURS.findIndex(([at]) => at > u), a = HOURS[i - 1], b = HOURS[i], k = (u - a[0]) / (b[0] - a[0]), mix = (p, q) => p.map((x, n) => x + (q[n] - x) * k), rgb = (c) => `rgb(${c.map(round).join()})`
  return { u, top: rgb(mix(a[1], b[1])), low: rgb(mix(a[2], b[2])), land: rgb(mix(a[3], b[3])), night: a[4] + (b[4] - a[4]) * k }
}
const luck = (i, n) => { const v = sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v) }
export function drawSky(g, { w, sky }, hour, t) {
  g.fillStyle = down(g, 0, sky, hour.top, hour.low); g.fillRect(-12, -12, w + 24, sky + 16)
  if (hour.night > 0.3) for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,246,226,${(hour.night - 0.3) * (0.5 + 0.4 * sin(t * 1.4 + i * 2))})`; const s = i % 9 ? 1.1 : 1.8; g.fillRect(luck(i, 1) * w, luck(i, 2) * sky * 0.7, s, s) }
  const day = hour.u < 0.66, p = day ? hour.u / 0.66 : (hour.u - 0.66) / 0.34, x = w * (0.16 + p * 0.74), y = sky * (0.92 - sin(p * PI) * 0.66), r = clamp(sky * 0.1, 6, 12)
  glow(g, x, y, r * (day ? 6 : 4), day ? '#ffe2b0' : '#c9c4ff', 0.8); g.fillStyle = day ? '#fff3d6' : '#f3efff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill()
  g.fillStyle = `rgba(255,244,240,${0.5 - hour.night * 0.38})`; for (let i = 0; i < 5; i++) { const cw = 40 + luck(i, 5) * 60, cx = ((luck(i, 6) * (w + 200) + t * (2 + i)) % (w + 200)) - 100, cy = sky * (0.14 + luck(i, 7) * 0.3); g.beginPath(); g.ellipse(cx, cy, cw, sky * 0.026, 0, 0, 7); g.ellipse(cx + cw * 0.3, cy - sky * 0.028, cw * 0.5, sky * 0.03, 0, 0, 7); g.fill() }
}

/* ── The surface ─────────────────────────────────────── */
const peaks = (g, w, base, high, step, seed, [sun, shade, snow]) => {
  const any = seeded(seed)
  for (let x = -step; x < w + step; x += step * (0.7 + any() * 0.5)) {
    const h = high * (0.55 + any() * 0.45), half = step * (0.8 + any() * 0.4), top = [x, base - h], j = (any() - 0.5) * half * 0.3
    poly(g, [[x - half, base + 2], [x - half * 0.45, base - h * 0.52], top, [x + j, base - h * 0.4], [x + half * 0.1, base + 2]], sun); poly(g, [top, [x + half * 0.5, base - h * 0.46], [x + half, base + 2], [x + half * 0.1, base + 2], [x + j, base - h * 0.4]], shade)
    if (snow) { poly(g, [top, [x - half * 0.27, base - h * 0.7], [x - half * 0.12, base - h * 0.64], [x - half * 0.04, base - h * 0.73], [x + j * 0.6, base - h * 0.62]], snow); poly(g, [top, [x + j * 0.6, base - h * 0.62], [x + half * 0.16, base - h * 0.7], [x + half * 0.3, base - h * 0.68]], '#c5b6d6') }
  }
}
const pine = (g, x, y, s) => { for (let i = 0; i < 3; i++) { const w = s * (0.34 - i * 0.08), y0 = y - s * (0.12 + i * 0.26); poly(g, [[x - w, y0], [x, y0 - s * 0.4], [x + w, y0]], '#3f3a56'); poly(g, [[x - w, y0], [x, y0 - s * 0.4], [x - w * 0.2, y0]], '#6d5b78') } g.fillStyle = '#2d2338'; g.fillRect(x - s * 0.03, y - s * 0.14, s * 0.06, s * 0.16) }
export const houseOf = ({ sky, shaft }) => ({ x: shaft.x + shaft.w + sky * 0.42, w: sky * 0.62, h: sky * 0.3, wheel: [shaft.cx, sky * 0.27, sky * 0.12], stack: sky * 0.5 })
export function paintLand(g, plan) {
  const { w, sky, shaft } = plan, any = seeded(9), house = houseOf(plan), step = clamp(w * 0.16, 70, 170)
  peaks(g, w, sky, sky * 0.74, step, 5, ['#b9a3c6', '#8d7aa6', '#fff6f4']); peaks(g, w, sky, sky * 0.36, step * 0.62, 17, ['#8b7394', '#66537a', null])
  for (let x = house.x + house.w + 8; x < w; x += 5 + any() * 20) if (any() < 0.72) pine(g, x, sky + 1, sky * (0.13 + any() * 0.15))
  const [wx, wy, wr] = house.wheel, legs = [[shaft.x - 2, sky], [shaft.x + shaft.w + 2, sky]]
  for (const [x, y] of legs) { bar(g, x, y, wx + (x < wx ? -4 : 4), wy, max(2.6, sky * 0.034), '#4b3a52', 'round'); bar(g, x + (x < wx ? -0.6 : -0.8), y, wx + (x < wx ? -4.6 : 3.2), wy, max(0.8, sky * 0.01), '#d9a878', 'round') }
  bar(g, shaft.x + shaft.w + sky * 0.42, sky, wx + 4, wy, max(2.2, sky * 0.026), '#4b3a52', 'round')
  for (const k of [0.3, 0.56, 0.8]) { const y = sky - (sky - wy) * k, half = (shaft.w / 2 + 2) * (1 - k) + 4 * k; bar(g, wx - half, y, wx + half, y, max(1.4, sky * 0.016), '#5f4a62') }
  g.fillStyle = '#4b3a52'; g.fillRect(wx - wr * 0.9, wy + wr * 0.9, wr * 1.8, max(2, sky * 0.02))
  const y = sky - house.h
  box(g, house.x + house.w * 0.7, sky - house.stack, house.w * 0.12, house.stack, 1, '#7d4a45'); g.fillStyle = '#b5725c'; g.fillRect(house.x + house.w * 0.7, sky - house.stack, house.w * 0.04, house.stack); box(g, house.x + house.w * 0.68, sky - house.stack - 2, house.w * 0.16, 3, 1, '#4b3a52')
  g.fillStyle = down(g, y, sky, '#b06a56', '#7f4748'); g.fillRect(house.x, y, house.w, house.h); g.fillStyle = 'rgba(255,214,176,0.25)'; g.fillRect(house.x, y, house.w * 0.05, house.h)
  poly(g, [[house.x - 3, y + 1], [house.x + house.w * 0.24, y - house.h * 0.5], [house.x + house.w * 0.86, y - house.h * 0.5], [house.x + house.w + 3, y + 1]], '#4a3b56'); bar(g, house.x + house.w * 0.24, y - house.h * 0.5, house.x + house.w * 0.86, y - house.h * 0.5, 1.4, '#a890b4')
  for (let i = 0; i < 4; i++) box(g, house.x + house.w * (0.09 + i * 0.23), y + house.h * 0.3, house.w * 0.13, house.h * 0.4, 1, '#55404f')
}
export function drawLandLive(g, plan, hour, t, speed) {
  const { sky } = plan, house = houseOf(plan), [x, y, r] = house.wheel, on = max(0.12, hour.night)
  for (let i = 0; i < 4; i++) box(g, house.x + house.w * (0.09 + i * 0.23), sky - house.h * 0.7, house.w * 0.13, house.h * 0.4, 1, `rgba(255,212,130,${on})`)
  if (hour.night > 0.1) { g.globalCompositeOperation = 'lighter'; glow(g, house.x + house.w / 2, sky - house.h * 0.5, house.w * 0.8, '#ffb45c', hour.night * 0.6); glow(g, x, y, r * 2, '#ffdf9a', hour.night * 0.5); g.globalCompositeOperation = 'source-over' }
  if (speed) for (let i = 0; i < 5; i++) { const u = (t * 0.16 + i / 5) % 1; g.fillStyle = `rgba(240,226,232,${(1 - u) * 0.5 * (1 - hour.night * 0.5)})`; g.beginPath(); g.arc(house.x + house.w * 0.76 + u * u * sky * 0.4 + sin(i * 2) * 2, sky - house.stack - 4 - u * sky * 0.34, sky * (0.02 + u * 0.05), 0, 7); g.fill() }
  bar(g, x + r * 0.8, y - r * 0.4, house.x + 4, sky - house.h * 0.9, 1, '#2d2338')
  g.save(); g.translate(x, y); g.strokeStyle = '#2d2338'; g.lineWidth = max(1.6, r * 0.2); g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.strokeStyle = '#f0b878'; g.lineWidth = max(0.7, r * 0.07); g.beginPath(); g.arc(0, 0, r * 1.02, 2.4, 5.2); g.stroke(); g.rotate(t * speed); for (let i = 0; i < 4; i++) bar(g, cos((i * PI) / 4) * r, sin((i * PI) / 4) * r, -cos((i * PI) / 4) * r, -sin((i * PI) / 4) * r, max(0.9, r * 0.09), '#4b3a52'); g.restore()
}
// The train that fetches the gold: comes, waits, goes. 40 high, its nose at x = 0.
export function drawTrain(g, full) {
  for (let i = 0; i < 3; i++) { const x = 58 + i * 34; if (full) for (let k = 0; k < 5; k++) poly(g, [[x + 1 + k * 5.4, -18], [x + 4 + k * 5.4, -25 - (k % 2) * 2], [x + 8 + k * 5.4, -18]], k % 2 ? '#fff0a6' : '#f6b92f'); g.fillStyle = down(g, -19, -6, '#8a5a78', '#573a58'); g.fillRect(x, -19, 29, 13); g.fillStyle = '#c79ab4'; g.fillRect(x, -19, 29, 1.8); for (const wx of [6, 23]) { g.fillStyle = '#21182b'; g.beginPath(); g.arc(x + wx, -4, 4, 0, 7); g.fill() } bar(g, x - 5, -7, x, -7, 1.6, '#21182b') }
  g.fillStyle = down(g, -26, -8, '#d5674c', '#8b3540'); g.beginPath(); g.roundRect(4, -25, 34, 16, 5); g.fill(); box(g, 32, -37, 21, 28, 2, '#a3434a'); box(g, 36, -33, 12, 9, 1.4, '#ffe2a0'); box(g, 29, -40, 27, 4, 1.6, '#3a2a42'); box(g, 9, -36, 6, 12, 1, '#3a2a42'); box(g, 7, -38, 10, 3, 1, '#5b4462'); bar(g, 7, -23.4, 30, -23.4, 1.6, '#ffb592', 'round'); poly(g, [[4, -10], [-3, -1], [8, -1], [8, -10]], '#3a2a42'); box(g, 4, -10, 50, 3.4, 1, '#3a2a42')
  for (const [x, r] of [[12, 4.6], [24, 4.6], [43, 6.4]]) { g.fillStyle = '#21182b'; g.beginPath(); g.arc(x, -r, r, 0, 7); g.fill(); g.fillStyle = '#c79a78'; g.beginPath(); g.arc(x, -r, r * 0.4, 0, 7); g.fill() }
}

/* ── The rock ────────────────────────────────────────── */
export function paintRock(g, plan) {
  const { w, h, sky, shaft } = plan, any = seeded(23), deep = h - sky
  const band = ['#80576a', '#6c4a68', '#5a3f62', '#4b355a', '#3e2b50', '#33233f']
  g.fillStyle = down(g, sky, h, '#80576a', '#6a4867', '#543a60', '#432f56', '#33233f'); g.fillRect(-12, sky, w + 24, deep + 14)
  for (let i = 1; i < 6; i++) { const y = sky + (deep * i) / 6; g.fillStyle = band[i]; g.globalAlpha = 0.55; g.beginPath(); g.moveTo(-12, y); for (let x = -12; x <= w + 24; x += 24) g.lineTo(x, y + sin(x * 0.011 + i * 2) * 9 + sin(x * 0.031 + i) * 4); g.lineTo(w + 24, y + deep * 0.1); g.lineTo(-12, y + deep * 0.1); g.fill(); g.globalAlpha = 1 }
  for (let i = 0; i < (w * deep) / 2600; i++) { const x = any() * w, y = sky + any() * deep, r = 7 + any() * 20; poly(g, Array.from({ length: 5 }, (_, k) => [x + cos(k * 1.257 + i) * r * (0.6 + any() * 0.6), y + sin(k * 1.257 + i) * r * (0.45 + any() * 0.4)]), i % 2 ? 'rgba(255,216,206,0.055)' : 'rgba(18,6,30,0.13)') }
  for (let i = 0; i < w / 26; i++) { const x = any() * w, y = sky + deep * (0.08 + any() * 0.9), s = 1.6 + any() * 2.2; poly(g, [[x - s, y], [x, y - s * 1.5], [x + s, y], [x, y + s * 1.2]], ['#f6b92f', '#c98cff', '#63dfee', '#ff9a7a'][i % 4]); poly(g, [[x - s, y], [x, y - s * 1.5], [x, y]], 'rgba(255,255,255,0.6)') }
  // Turf, and roots below it
  g.fillStyle = '#5c4a5c'; g.beginPath(); g.moveTo(-12, sky - 1); for (let x = -12; x <= w + 12; x += 8) g.lineTo(x, sky + 4 + sin(x * 0.23) * 1.6 + any() * 2.6); g.lineTo(w + 12, sky - 1); g.fill(); g.fillStyle = '#a07f7c'; g.fillRect(-12, sky - 1.4, w + 24, 2)
  g.fillStyle = '#150c1e'; g.fillRect(shaft.x, sky - 1, shaft.w, plan.floor - sky + 1)
  const l = g.createLinearGradient(shaft.x, 0, shaft.x + shaft.w, 0); l.addColorStop(0, 'rgba(255,190,120,0.02)'); l.addColorStop(0.5, 'rgba(255,190,120,0.12)'); l.addColorStop(1, 'rgba(255,190,120,0.02)'); g.fillStyle = l; g.fillRect(shaft.x, sky, shaft.w, plan.floor - sky)
  for (let y = sky + 6; y < plan.hall; y += max(18, shaft.w * 0.6)) bar(g, shaft.x, y, shaft.x + shaft.w, y, 2, '#4d3440'); for (const x of [shaft.x + 1.6, shaft.x + shaft.w - 1.6]) bar(g, x, sky, x, plan.floor, 3.2, '#8a5c4a'); for (const x of [0.3, 0.7]) bar(g, shaft.x + shaft.w * x, sky, shaft.x + shaft.w * x, plan.floor, 1.2, '#75657e')
}
// The way from the shaft to the last room that is dug on this level.
export function drawWay(g, { shaft, rooms }, first, last) {
  const a = rooms[first], b = rooms[last], x = shaft.x + shaft.w - 3, y = a.y + a.h, high = min(a.h * 0.5, 34 * a.s)
  g.fillStyle = '#1d1226'; g.fillRect(x, y - high, b.x + 6 - x, high); g.fillStyle = '#7a575a'; g.fillRect(x, y - 3, b.x + 6 - x, 3)
}
export function paintHall(g, plan) {
  const { w, h, hall: y, floor, shaft, face, rail } = plan, high = h - y, any = seeded(41), x0 = shaft.x + shaft.w * 0.5
  const roof = (d) => { g.beginPath(); g.moveTo(-14, h + 14); g.lineTo(-14, y + high * (0.24 + d)); for (let i = 0; i <= 24; i++) g.lineTo(-14 + ((w + 28) * i) / 24, y + high * (0.075 + d) + (i % 3 === 1 ? high * 0.07 * luck(i, 3) : 0) + sin(i * 1.7) * high * 0.022); g.lineTo(w + 14, h + 14); g.closePath() }
  g.fillStyle = '#1a0f24'; roof(0); g.fill(); g.save(); roof(0.035); g.clip()
  g.fillStyle = down(g, y, floor, '#3a2650', '#6b4660', '#8a5c5e'); g.fillRect(-14, y, w + 28, high + 14)
  for (const [d, color, n] of [[0.2, 'rgba(58,36,76,0.75)', 9], [0.1, 'rgba(44,27,62,0.85)', 6]]) for (let i = 0; i < n; i++) { const x = w * ((i + luck(i, n) * 0.8) / n), cw = w * (0.018 + luck(i, n + 1) * 0.035) + 6; poly(g, [[x - cw * 1.5, y], [x - cw * 0.5, y + high * 0.36], [x - cw * 0.6, floor - high * 0.22], [x - cw * 1.4, floor + 4], [x + cw * 1.4, floor + 4], [x + cw * 0.6, floor - high * d], [x + cw * 0.5, y + high * 0.3], [x + cw * 1.3, y]], color) }
  for (let i = 0; i < w / 14; i++) { const x = any() * w, py = y + any() * high * 0.75, r = 6 + any() * high * 0.1; poly(g, Array.from({ length: 5 }, (_, k) => [x + cos(k * 1.257 + i) * r * (0.7 + any() * 0.5), py + sin(k * 1.257 + i) * r * (0.5 + any() * 0.4)]), i % 2 ? 'rgba(255,206,170,0.05)' : 'rgba(20,6,30,0.1)') }
  for (const x of lampsOf(plan)) { const l = g.createRadialGradient(x, y + high * 0.36, 2, x, y + high * 0.4, high * 1.05); l.addColorStop(0, 'rgba(255,190,112,0.5)'); l.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = l; g.fillRect(x - high * 1.1, y, high * 2.2, high) }
  g.fillStyle = down(g, floor - high * 0.06, h, '#8a605a', '#5a3d4c', '#33213a'); g.beginPath(); g.moveTo(-14, h + 14); g.lineTo(-14, floor - 3); for (let i = 0; i <= 20; i++) g.lineTo(-14 + ((w + 28) * i) / 20, floor - high * 0.045 + sin(i * 2.1) * 1.6); g.lineTo(w + 14, h + 14); g.fill()
  for (let i = 0; i < w / 11; i++) { const x = any() * w, py = floor + any() * (h - floor), r = 1.4 + any() * 3.4; g.fillStyle = 'rgba(24,10,30,0.4)'; g.beginPath(); g.ellipse(x + 1, py + 1, r * 1.3, r * 0.6, 0, 0, 7); g.fill(); g.fillStyle = i % 3 ? '#7b5558' : '#a5786a'; g.beginPath(); g.ellipse(x, py, r, r * 0.6, 0, 0, 7); g.fill() }
  for (const x of lampsOf(plan)) { bar(g, x, floor, x, y + high * 0.34, max(2.4, high * 0.018), '#3a2734'); bar(g, x - 0.8, floor, x - 0.8, y + high * 0.34, 0.9, '#c58a5c'); bar(g, x, y + high * 0.35, x + high * 0.07, y + high * 0.35, max(1.6, high * 0.012), '#3a2734'); box(g, x + high * 0.05, y + high * 0.36, high * 0.05, high * 0.07, 2, '#ffeab4'); box(g, x + high * 0.044, y + high * 0.35, high * 0.062, high * 0.018, 1, '#2d2030') }
  g.restore()
  for (let x = -8; x < w + 10; x += max(14, high * 0.1)) box(g, x, rail - 2, max(7, high * 0.05), high * 0.06, 1, '#2f1e30'); for (const d of [0, high * 0.032]) { bar(g, -12, rail + d, w + 12, rail + d, max(1.8, high * 0.012), '#584a60'); bar(g, -12, rail + d - 0.8, w + 12, rail + d - 0.8, 0.9, '#d3c3d0') }
  g.save(); g.translate(face, floor + high * 0.05); paintFace(g, w - face + 14, high * 0.86); g.restore()
  g.fillStyle = '#150c1e'; g.fillRect(shaft.x, y, shaft.w, floor - y); for (const x of [shaft.x + 1.6, shaft.x + shaft.w - 1.6]) bar(g, x, y - 2, x, floor + 2, 3.2, '#8a5c4a'); for (const u of [0.3, 0.7]) bar(g, shaft.x + shaft.w * u, y, shaft.x + shaft.w * u, floor, 1.2, '#75657e'); bar(g, shaft.x - 3, y + high * 0.12, shaft.x + shaft.w + 3, y + high * 0.12, max(4, high * 0.03), '#9a6a4c'); box(g, x0 - shaft.w * 0.6, floor - 1, shaft.w * 1.2, 5, 1, '#6d5a70')
}
export const lampsOf = ({ w, face, man }) => [w * 0.14 + 30, man.x - man.k * 58].map((x) => min(x, face - 20))
// The rock one digs in: gold in seams, its foot at (0, 0), growing to the right.
function paintFace(g, w, h) {
  const any = seeded(7), edge = Array.from({ length: 9 }, (_, i) => [w * [0.03, 0, 0.05, 0.02, 0.1, 0.09, 0.2, 0.25, 0.42][i] + any() * w * 0.03, -(h * i) / 8])
  g.fillStyle = 'rgba(16,6,24,0.5)'; g.beginPath(); g.ellipse(w * 0.45, 2, w * 0.56, h * 0.05, 0, 0, 7); g.fill()
  const l = g.createLinearGradient(0, -h, w, 0); l.addColorStop(0, '#a77463'); l.addColorStop(0.45, '#7b5159'); l.addColorStop(1, '#3f2a44'); poly(g, [...edge, [w, -h * 1.06], [w, 4], [0, 4]], '#5e4150'); g.save(); g.beginPath(); [...edge, [w, -h * 1.06], [w, 4], [0, 4]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.clip(); g.fillStyle = l; g.fillRect(-2, -h * 1.1, w + 4, h * 1.2)
  const at = Array.from({ length: 5 }, (_, r) => Array.from({ length: 6 }, (_, c) => [w * (c / 4.6 - 0.04) + (any() - 0.5) * w * 0.12, -h * (r / 4) + (any() - 0.5) * h * 0.1]))
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { const [a, b, d, e] = [at[r][c], at[r][c + 1], at[r + 1][c + 1], at[r + 1][c]]; poly(g, [a, b, e], `rgba(255,220,190,${any() * 0.16})`); poly(g, [b, d, e], `rgba(22,6,30,${0.06 + any() * 0.24})`) }
  for (let v = 0; v < 3; v++) { g.strokeStyle = '#f0a52a'; g.lineJoin = 'round'; for (const [lw, color] of [[h * 0.026, '#a8641c'], [h * 0.014, '#ffd45c']]) { g.strokeStyle = color; g.lineWidth = lw; g.beginPath(); for (let i = 0; i <= 8; i++) { const x = (w * i) / 8, y = -h * (0.2 + v * 0.27) + sin(i * 1.9 + v * 2) * h * 0.05 - i * h * 0.012; if (i) g.lineTo(x, y); else g.moveTo(x, y) } g.stroke() } }
  g.restore()
  for (const [x, y, r] of [[0.13, 0.3, 0.095], [0.07, 0.5, 0.07], [0.36, 0.42, 0.12], [0.3, 0.16, 0.08], [0.24, 0.68, 0.085], [0.52, 0.7, 0.1], [0.62, 0.3, 0.1], [0.46, 0.9, 0.06], [0.82, 0.54, 0.11], [0.8, 0.16, 0.07]]) nugget(g, x * w, -y * h, r * h, any)
  g.strokeStyle = 'rgba(255,214,168,0.5)'; g.lineWidth = 1.6; g.beginPath(); edge.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke()
}
export function nugget(g, x, y, r, any = seeded(3)) {
  const a0 = any() * 7, p = Array.from({ length: 6 }, (_, i) => { const a = a0 + (i * PI) / 3; return [x + cos(a) * r * (0.8 + any() * 0.35), y + sin(a) * r * (0.72 + any() * 0.3)] }), c = [x - r * 0.12, y - r * 0.16]
  p.forEach((q, i) => { const n = p[(i + 1) % 6], up = -((q[1] + n[1]) / 2 - y) / r - ((q[0] + n[0]) / 2 - x) / r * 0.4; poly(g, [q, n, c], up > 0.4 ? '#fff0ae' : up > 0 ? '#ffd24e' : up > -0.5 ? '#eba01f' : '#b86a14') })
}

/* ── What moves in the shaft and the hall ────────────── */
export function drawCage(g, { sky, floor, shaft }, u, full) {
  const s = shaft.w / 44, y = floor - 2 - u * (floor - sky - 30 * s), x = shaft.cx
  bar(g, x, sky - 4, x, y - 34 * s, 1.2, '#b9a6b4'); box(g, x - 16 * s, y - 34 * s, 32 * s, 34 * s, 2, 'rgba(66,46,72,0.95)'); box(g, x - 13 * s, y - 29 * s, 26 * s, 26 * s, 1.4, '#ffd08a')
  g.fillStyle = 'rgba(40,20,44,0.55)'; g.fillRect(x - 13 * s, y - 29 * s, 26 * s, 26 * s); if (full) for (let i = 0; i < 6; i++) nugget(g, x + (-8 + (i % 4) * 5.4) * s, y - (5 + (i > 3 ? 5 : 0)) * s, 4 * s, seeded(i + 2)); for (const d of [-13, -4.6, 4, 12.4]) bar(g, x + d * s, y - 30 * s, x + d * s, y - 3 * s, 1.3 * s, '#8b7690'); box(g, x - 17 * s, y - 36 * s, 34 * s, 4 * s, 1, '#c98a52'); box(g, x - 17 * s, y - 3.6 * s, 34 * s, 3.6 * s, 1, '#c98a52')
}
// What is there to spend, as a heap: level 0 … 14, 200 wide at the most.
export function paintHeap(g, level) {
  const any = seeded(19), r = 22 + level * 5.6, high = 8 + level * 5.4
  g.fillStyle = 'rgba(16,6,24,0.45)'; g.beginPath(); g.ellipse(0, 1, r * 1.12, 6 + level * 0.3, 0, 0, 7); g.fill()
  poly(g, [[-r, 1], [-r * 0.72, -high * 0.42], [-r * 0.36, -high * 0.8], [0, -high], [r * 0.4, -high * 0.74], [r * 0.76, -high * 0.34], [r, 1]], '#c47a16')
  for (let i = 0; i < 26 + level * 16; i++) { const u = any(), x = (any() * 2 - 1) * r * (1.02 - u * 0.9), y = -u * high * (1 - Math.abs(x / r) * 0.4); if (i % 5 === 0) nugget(g, x, y - 1, 3.4 + any() * 2.6, any); else { g.fillStyle = '#a8620f'; g.beginPath(); g.ellipse(x, y + 1, 4.2, 2.4, 0, 0, 7); g.fill(); g.fillStyle = i % 3 ? '#ffcf45' : '#fff0ae'; g.beginPath(); g.ellipse(x, y, 4.2, 2.2, 0, 0, 7); g.fill() } }
  if (level > 5) for (let i = 0; i < level - 5; i++) { const x = -30 + (i % 4) * 20 + (i > 3 ? 10 : 0), y = 4 - Math.floor(i / 4) * 7; poly(g, [[x - 10, y + 1], [x - 6.6, y - 7.4], [x + 6.6, y - 7.4], [x + 10, y + 1]], '#7d4210'); poly(g, [[x - 9, y], [x - 6, y - 6.4], [x + 6, y - 6.4], [x + 9, y]], '#ffc93c'); poly(g, [[x - 6, y - 6.4], [x + 6, y - 6.4], [x + 5, y - 4.6], [x - 5, y - 4.6]], '#fff4c0') }
}
export function drawCracks(g, x, y, r, u) {
  if (u <= 0) return
  g.lineCap = 'round'
  for (const [lw, color] of [[r * 0.05, 'rgba(20,6,26,0.8)'], [r * 0.014, 'rgba(255,214,130,0.5)']]) { g.strokeStyle = color; g.lineWidth = lw; g.beginPath(); for (let i = 0; i < 5; i++) { const a = -1.25 + i * 0.6 + luck(i, 9) * 0.3, long = r * (0.45 + luck(i, 8) * 0.75) * u; g.moveTo(x, y); let px = x, py = y; for (let k = 1; k < 4; k++) { px += (cos(a) * long) / 3 + (luck(i, k) - 0.5) * r * 0.3 * u; py += (sin(a) * long) / 3 + (luck(i, k + 5) - 0.5) * r * 0.42 * u; g.lineTo(px, py) } } g.stroke() }
}
