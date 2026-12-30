// A concert stage at night: a wall of lamps with a film for every track, a truss
// with one spotlight for each drum, loudspeakers and the first rows of the crowd.
import { makeNoise, painted } from '../../../components/arcade/noise'
import { pick } from '../../../components/arcade/scenery'

export const LANES = [[255, 72, 104], [255, 172, 36], [48, 214, 122], [74, 142, 255], [188, 96, 255]]
export const LOOKS = {
  neon:  { a: [255, 84, 190], b: [70, 226, 255], sky: ['#1a0d33', '#0c1030'] },
  rush:  { a: [255, 142, 52], b: [255, 62, 50], sky: ['#2a1210', '#120a12'] },
  storm: { a: [132, 190, 255], b: [238, 244, 255], sky: ['#0d1a2c', '#070d18'] },
}
export const HEAD = 0.3 // how round a drum looks from the crowd
const mix = (c, to, v) => c.map((n, i) => Math.round(n + (to[i] - n) * v)), css = (c, a = 1) => `rgba(${c.join(',')},${a})`
const fade = (g, x0, y0, x1, y1, ...stops) => { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([at, c]) => l.addColorStop(at, c)); return l }
const sheet = (w, h, k) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.max(1, Math.ceil(w * k)); c.height = Math.max(1, Math.ceil(h * k)); g.scale(k, k); return [c, g] }

export function layStage(w, h, count) {
  const each = Math.min((w * 0.98) / count, h * 0.285), r = Math.min(each * 0.43, h * 0.135), line = h * (w < h ? 0.735 : 0.715), top = h * 0.075
  const side = (w - each * count) / 2, wall = { x: w * 0.06, y: h * 0.105, w: w * 0.88, h: h * 0.47 }
  return { w, h, each, r, line, top, side, wall, tall: r * 0.92, lanes: Array.from({ length: count }, (_, i) => side + each * (i + 0.5)) }
}
export const laneAt = (lay, x) => Math.max(0, Math.min(lay.lanes.length - 1, Math.floor((x - lay.side) / lay.each)))

// ── What stands still ──
export function paintStage(lay, k, id) {
  const { w, h, wall, top, r } = lay, [c, g] = sheet(w, h, k), look = LOOKS[id], floor = h * 0.6
  g.fillStyle = fade(g, 0, 0, 0, floor, [0, '#050509'], [1, look.sky[1]]); g.fillRect(0, 0, w, h)
  // The floor: dark boards that carry the colours of the wall.
  g.fillStyle = fade(g, 0, floor, 0, h, [0, css(mix(look.a, [10, 8, 16], 0.62))], [0.3, css(mix(look.a, [10, 8, 16], 0.86))], [1, '#08070c']); g.fillRect(0, floor, w, h - floor)
  for (let i = -14; i <= 14; i++) { g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(w / 2 + i * w * 0.045, floor); g.lineTo(w / 2 + i * w * 0.13, h); g.stroke() }
  for (let i = 0; i < 90; i++) { const y = floor + pick(i) ** 1.5 * (h - floor), x = pick(i + 90) * w; g.fillStyle = `rgba(255,255,255,${0.012 + pick(i + 180) * 0.03})`; g.fillRect(x, y, w * (0.03 + pick(i + 270) * 0.1), 1) }
  g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(0, floor, w, 1)
  // Light from the stage hangs in the air over the crowd.
  g.fillStyle = fade(g, 0, h * 0.84, 0, h, [0, css(look.a, 0)], [0.45, css(look.a, 0.34)], [1, css(mix(look.a, look.b, 0.4), 0.5)]); g.fillRect(0, h * 0.84, w, h * 0.16)
  // The frame of the wall.
  g.fillStyle = '#08080d'; g.fillRect(wall.x - 7, wall.y - 7, wall.w + 14, wall.h + 14)
  g.strokeStyle = css(look.b, 0.28); g.lineWidth = 1.5; g.strokeRect(wall.x - 6, wall.y - 6, wall.w + 12, wall.h + 12)

  // The truss.
  const deep = h * 0.045, ty = top - deep
  g.strokeStyle = '#3c3f4a'; g.lineWidth = Math.max(2, h * 0.005)
  g.beginPath(); g.moveTo(0, ty); g.lineTo(w, ty); g.moveTo(0, ty + deep); g.lineTo(w, ty + deep); g.stroke()
  g.lineWidth = Math.max(1, h * 0.003); g.strokeStyle = '#2c2e37'; g.beginPath()
  for (let x = 0, i = 0; x < w + deep; x += deep, i++) g.lineTo(x, ty + (i % 2 ? deep : 0))
  g.stroke()
  for (const [i, x] of lay.lanes.entries()) {
    const s = Math.min(r * 0.42, h * 0.04)
    g.fillStyle = fade(g, x - s, 0, x + s, 0, [0, '#0c0d12'], [0.3, '#4a4d5a'], [1, '#0c0d12']); g.beginPath(); g.moveTo(x - s * 0.55, ty + deep * 0.4); g.lineTo(x + s * 0.55, ty + deep * 0.4); g.lineTo(x + s, top + s * 0.7); g.lineTo(x - s, top + s * 0.7); g.closePath(); g.fill()
    g.fillStyle = css(mix(LANES[i], [255, 255, 255], 0.55)); g.beginPath(); g.ellipse(x, top + s * 0.7, s * 0.94, s * 0.26, 0, 0, 7); g.fill()
  }

  return c
}

// Loudspeakers where there is room beside the drums; the cones are drawn live.
export const speakers = ({ side, r, h, w }) => (side > r * 0.9 ? [side * 0.46, w - side * 0.46].flatMap((x) => { const b = Math.min(side * 0.76, h * 0.2); return [0, 1, 2].map((i) => ({ x, y: h * 0.2 + i * b * 1.02 + b * 0.49, b })) }) : [])
export function paintBoxes(lay, k) {
  const [c, g] = sheet(lay.w, lay.h, k)
  for (const { x, y, b } of speakers(lay)) {
    const l = x - b / 2, t = y - b * 0.49
    g.fillStyle = fade(g, l, 0, l + b, 0, [0, '#23232b'], [0.08, '#15151b'], [0.9, '#0e0e13'], [1, '#2a2a33']); g.beginPath(); g.roundRect(l, t, b, b * 0.98, b * 0.05); g.fill()
    g.strokeStyle = 'rgba(255,255,255,0.09)'; g.lineWidth = 1; g.stroke()
    g.fillStyle = '#2b2c34'; for (const a of [-1, 1]) for (const v of [0.07, 0.91]) { g.beginPath(); g.arc(x + a * b * 0.43, t + b * v, b * 0.018, 0, 7); g.fill() }
  }
  return c
}

// One drum: lacquer with glitter, chrome, a skin that takes the light.
export function paintDrum(lay, k, i, letter) {
  const { r, tall } = lay, pad = r * 0.22, W = 2 * r + pad * 2, H = r * HEAD * 2 + tall + r * 0.5 + pad, [c, g] = sheet(W, H, k), hue = LANES[i], x = W / 2, y = pad * 0.5 + r * HEAD, ry = r * HEAD, foot = y + tall
  const chrome = (a, b) => fade(g, a, 0, b, 0, [0, '#4d525e'], [0.12, '#f4f7fb'], [0.24, '#8b92a1'], [0.45, '#d9dee7'], [0.62, '#5d6372'], [0.84, '#eef2f7'], [1, '#3c404b'])
  // Three legs.
  g.strokeStyle = '#8b92a1'; g.lineWidth = r * 0.05; g.lineCap = 'round'
  for (const s of [-0.72, 0, 0.72]) { g.beginPath(); g.moveTo(x + s * r, foot - tall * 0.3); g.lineTo(x + s * r * 1.16, foot + ry + r * 0.2 * (1 - Math.abs(s) * 0.6)); g.stroke() }
  const shell = () => { g.beginPath(); g.moveTo(x - r * 0.97, y); g.lineTo(x - r * 0.97, foot); g.ellipse(x, foot, r * 0.97, ry * 0.97, 0, Math.PI, 0, true); g.lineTo(x + r * 0.97, y); g.closePath() }
  shell()
  g.fillStyle = fade(g, x - r, 0, x + r, 0, [0, css(mix(hue, [8, 6, 14], 0.8))], [0.16, css(mix(hue, [8, 6, 14], 0.3))], [0.28, css(mix(hue, [255, 255, 255], 0.62))], [0.36, css(hue)], [0.62, css(mix(hue, [8, 6, 14], 0.32))], [0.84, css(mix(hue, [8, 6, 14], 0.7))], [0.93, css(mix(hue, [255, 255, 255], 0.12))], [1, css(mix(hue, [8, 6, 14], 0.84))]); g.fill()
  g.save(); shell(); g.clip()
  for (let q = 0; q < 420; q++) { const a = pick(q + i * 500) * 2 - 1, gy = y + pick(q + 77) * (tall + ry); g.fillStyle = `rgba(255,255,255,${pick(q + 33) ** 3 * 0.75 * (1 - a * a * 0.7)})`; g.fillRect(x + a * r, gy, 0.6 + pick(q + 9) * 1.1, 0.6 + pick(q + 9) * 1.1) }
  g.fillStyle = fade(g, 0, y, 0, foot + ry, [0, 'rgba(0,0,0,0.42)'], [0.3, 'rgba(0,0,0,0)'], [0.7, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.5)']); g.fillRect(0, y, W, tall + ry)
  g.restore()
  // Screws from hoop to hoop.
  for (const a of [-0.88, -0.52, 0.52, 0.88]) {
    const lx = x + a * r * 0.98, dy = Math.sqrt(1 - a * a) * ry, w = r * 0.07
    g.fillStyle = chrome(lx - w, lx + w); g.beginPath(); g.roundRect(lx - w * 0.4, y + dy, w * 0.8, tall, w * 0.3); g.fill()
    g.beginPath(); g.roundRect(lx - w, y + dy + tall * 0.3, w * 2, tall * 0.4, w * 0.6); g.fill()
  }
  const hoop = (hy, thick) => { g.strokeStyle = chrome(x - r, x + r); g.lineWidth = thick; g.beginPath(); g.ellipse(x, hy, r, ry, 0, 0, Math.PI); g.stroke() }
  hoop(foot, r * 0.08)
  // The skin.
  g.fillStyle = chrome(x - r, x + r); g.beginPath(); g.ellipse(x, y, r * 1.045, ry * 1.1, 0, 0, 7); g.fill()
  const skin = g.createRadialGradient(x - r * 0.2, y - ry * 0.3, 0, x, y, r)
  skin.addColorStop(0, '#f3eee6'); skin.addColorStop(0.62, '#cfc8c4'); skin.addColorStop(1, '#847f8a')
  g.save(); g.translate(x, y); g.scale(1, HEAD); g.translate(-x, -y); g.fillStyle = skin; g.beginPath(); g.arc(x, y, r * 0.95, 0, 7); g.fill()
  g.strokeStyle = css(hue, 0.6); g.lineWidth = r * 0.05; g.beginPath(); g.arc(x, y, r * 0.55, 0, 7); g.stroke(); g.restore()
  hoop(y + r * 0.05, r * 0.09)
  // A badge with the key.
  const by = y + ry + tall * 0.46, br = r * 0.3
  g.fillStyle = chrome(x - br * 1.14, x + br * 1.14); g.beginPath(); g.arc(x, by, br * 1.12, 0, 7); g.fill()
  g.fillStyle = '#101016'; g.beginPath(); g.arc(x, by, br, 0, 7); g.fill()
  if (letter) { g.fillStyle = '#fff'; g.font = `800 ${br * 1.25}px Poppins, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(letter, x, by + br * 0.08) }
  else { g.strokeStyle = css(mix(hue, [255, 255, 255], 0.4)); g.lineWidth = br * 0.16; g.beginPath(); g.arc(x, by, br * 0.5, 0, 7); g.stroke() }
  return { pic: c, w: W, h: H, dx: -W / 2, dy: -y }
}

// A cone of light from the lamp down to the skin.
export function paintBeam(lay, k, i) {
  const { r, line, top } = lay, W = r * 2.3, H = line - top + r * HEAD, [c, g] = sheet(W, H, Math.min(1, k)), hue = LANES[i], lamp = Math.min(r * 0.4, lay.h * 0.038)
  g.fillStyle = fade(g, 0, 0, 0, H, [0, css(mix(hue, [255, 255, 255], 0.45), 0.72)], [0.35, css(hue, 0.3)], [1, css(hue, 0.2)])
  g.beginPath(); g.moveTo(W / 2 - lamp, 0); g.lineTo(W / 2 + lamp, 0); g.lineTo(W / 2 + r, H - r * HEAD); g.ellipse(W / 2, H - r * HEAD, r, r * HEAD, 0, 0, Math.PI); g.closePath(); g.fill()
  g.globalCompositeOperation = 'destination-in' // soft at the sides
  g.fillStyle = fade(g, W / 2 - r, 0, W / 2 + r, 0, [0, 'rgba(0,0,0,0)'], [0.24, 'rgba(0,0,0,0.75)'], [0.5, '#000'], [0.76, 'rgba(0,0,0,0.75)'], [1, 'rgba(0,0,0,0)']); g.fillRect(0, 0, W, H)
  return { pic: c, w: W, h: H }
}

// The light a beam leaves on the boards round the drum.
export function paintPool(lay, k, i) {
  const R = lay.r * 1.5, [c, g] = sheet(R * 2, R * 0.64, Math.min(1, k)), l = g.createRadialGradient(0, 0, 0, 0, 0, R)
  l.addColorStop(0, css(LANES[i], 0.6)); l.addColorStop(1, css(LANES[i], 0)); g.translate(R, R * 0.32); g.scale(1, 0.32); g.fillStyle = l; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill()
  return { pic: c, w: R * 2, h: R * 0.64 }
}
// Words with a dark edge, kept as pictures: to write them anew costs too much.
export function paintText(s, size, color, k) {
  const pad = size * 0.2, font = `800 ${size}px Poppins, sans-serif`, [, probe] = sheet(1, 1, 1)
  probe.font = font
  const w = probe.measureText(s).width + pad * 2, h = size * 1.4, [c, g] = sheet(w, h, k)
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
  g.strokeStyle = 'rgba(8,6,16,0.82)'; g.lineWidth = size * 0.2; g.strokeText(s, w / 2, h / 2); g.fillStyle = color; g.fillText(s, w / 2, h / 2)
  return { pic: c, w, h }
}
// The plate with the name of the track.
export function paintSign(lay, k, name) {
  const { h, w } = lay, size = Math.max(13, Math.min(h * 0.026, 20)), y = h * 0.028, font = `700 ${size}px Poppins, sans-serif`, [, probe] = sheet(1, 1, 1)
  probe.font = font
  const wide = probe.measureText(name).width + size * 2.2, [c, g] = sheet(wide, size * 2.1, k)
  g.fillStyle = 'rgba(8,8,14,0.86)'; g.beginPath(); g.roundRect(0, 0, wide, size * 2.1, size * 0.5); g.fill()
  g.font = font; g.fillStyle = '#f2f3fa'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, wide / 2, size * 0.95)
  const bar = [size * 0.6, size * 1.73, wide - size * 1.2, 2.5]
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(...bar)
  return { pic: c, w: wide, h: size * 2.1, x: w / 2 - wide / 2, y: y - size * 0.95, bar }
}

// A note: a disc of light as wide as the skin it falls on.
export function paintNote(lay, k, i) {
  const r = lay.r * 0.86, W = r * 2.5, up = r * 0.95, H = up + r * HEAD * 2 + r * 0.4, [c, g] = sheet(W, H, k), hue = LANES[i], x = W / 2, y = up + r * HEAD
  g.fillStyle = fade(g, 0, y - up, 0, y, [0, css(hue, 0)], [1, css(hue, 0.5)])
  g.beginPath(); g.moveTo(x - r * 0.9, y - up); g.lineTo(x + r * 0.9, y - up); g.lineTo(x + r, y); g.lineTo(x - r, y); g.fill()
  g.save(); g.translate(x, y); g.scale(1, HEAD)
  const glow = g.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.25)
  glow.addColorStop(0, css(hue, 0.8)); glow.addColorStop(1, css(hue, 0)); g.fillStyle = glow; g.beginPath(); g.arc(0, 0, r * 1.25, 0, 7); g.fill()
  const disc = g.createRadialGradient(-r * 0.2, -r * 0.4, 0, 0, 0, r)
  disc.addColorStop(0, css(mix(hue, [255, 255, 255], 0.86))); disc.addColorStop(0.55, css(mix(hue, [255, 255, 255], 0.3))); disc.addColorStop(1, css(hue)); g.fillStyle = disc; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill()
  g.strokeStyle = '#ffffff'; g.lineWidth = r * 0.085; g.beginPath(); g.arc(0, 0, r * 0.95, 0, 7); g.stroke()
  g.restore()
  return { pic: c, w: W, h: H, dy: -y }
}

// The heads of the front rows, two rows that jump on their own.
export function paintCrowd(lay, k, row, id) {
  const { w, h } = lay, s = Math.min(h * 0.042, w * 0.05) * (row ? 1.2 : 1), H = s * 5.4, [c, g] = sheet(w + s * 4, H, k), look = LOOKS[id], light = css(mix(row ? look.a : look.b, [8, 8, 14], row ? 0.55 : 0.68))
  g.lineCap = 'round'; g.lineJoin = 'round'
  for (let x = s * 0.4, i = row * 300; x < w + s * 4; i++) {
    const y = H - s * (1.75 + pick(i) * 0.7), q = s * (0.86 + pick(i + 40) * 0.24)
    const body = () => {
      g.beginPath(); g.ellipse(x, y, q * 0.62, q * 0.78, 0, 0, 7); g.fill()
      if (pick(i + 80) > 0.55) { g.beginPath(); g.ellipse(x, y - q * 0.12, q * 0.74, q * 0.8, 0, Math.PI, 0); g.fill() }
      g.beginPath(); g.moveTo(x - q * 1.45, H + 4); g.quadraticCurveTo(x - q * 1.4, y + q * 0.86, x - q * 0.3, y + q * 0.68); g.lineTo(x + q * 0.3, y + q * 0.68); g.quadraticCurveTo(x + q * 1.4, y + q * 0.86, x + q * 1.45, H + 4); g.fill()
      if (pick(i + 120) > 0.62) for (const a of pick(i + 160) > 0.5 ? [-1, 1] : [1]) { g.lineWidth = q * 0.42; g.beginPath(); g.moveTo(x + a * q * 1.1, y + q * 1.2); g.lineTo(x + a * q * (1.3 + pick(i + 200) * 0.4), y - q * 0.4); g.lineTo(x + a * q * (0.9 + pick(i + 240) * 0.5), y - q * (1.7 + pick(i + 280) * 0.6)); g.stroke() }
    }
    g.fillStyle = light; g.strokeStyle = light; g.save(); g.translate(0, -Math.max(1.2, s * 0.05)); body(); g.restore()
    g.fillStyle = row ? '#050509' : '#0b0a12'; g.strokeStyle = g.fillStyle; body()
    x += s * (1.85 + pick(i + 320) * 0.7)
  }
  return { pic: c, w: w + s * 4, h: H, s }
}

// ── The film on the wall ──
const film = {}
export function drawFilm(g, lay, id, { beat, push, t, still, k }) {
  const { x, y, w, h } = lay.wall, look = LOOKS[id], key = `${id}${Math.round(w)}x${Math.round(h)}@${k}`
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip()
  if (id === 'neon') {
    g.fillStyle = fade(g, 0, y, 0, y + h, [0, '#160a34'], [1, '#2c0d3e']); g.fillRect(x, y, w, h)
    // Tubes one inside the other; a wave of light runs outwards on every beat.
    const cx = x + w / 2, cy = y + h * 1.02, n = 9
    for (let i = 0; i < n; i++) {
      const q = still ? 0.45 : Math.max(0, 1 - ((beat - i * 0.11 + 8) % 1) * 1.5), r = h * (0.16 + i * 0.135), c = mix(look.a, look.b, i / (n - 1)), wide = h * 0.017
      for (const [m, a] of [[4.2, 0.13], [2, 0.3], [1, 1]]) { g.strokeStyle = css(m === 1 ? mix(c, [255, 255, 255], q * 0.7) : c, a * (0.46 + q * 0.54)); g.lineWidth = wide * m; g.beginPath(); g.moveTo(cx - r * 1.25, y + h * 1.1); g.lineTo(cx - r * 1.25, cy - r * 0.2); g.arc(cx, cy - r * 0.2, r * 1.25, Math.PI, 0); g.lineTo(cx + r * 1.25, y + h * 1.1); g.stroke() }
    }
  } else if (id === 'rush') {
    // A road at night with the shutter left open.
    if (film.key !== key) {
      const [c, q] = sheet(w, h, k)
      q.fillStyle = fade(q, 0, 0, 0, h, [0, '#1c0f22'], [0.52, '#5c2430'], [0.56, '#160b12'], [1, '#0c080d']); q.fillRect(0, 0, w, h)
      for (let i = 0; i < 46; i++) {
        const bw = w * (0.02 + pick(i) * 0.03), bx = (i / 46) * w * 1.04 - bw, bh = h * (0.12 + pick(i + 50) * 0.32) * (0.5 + 0.9 * Math.abs(bx / w - 0.5)), by = h * 0.55
        q.fillStyle = '#120a14'; q.fillRect(bx, by - bh, bw, bh)
        for (let a = 0; a < bw / 7 - 1; a++) for (let b = 0; b < bh / 9 - 1; b++) if (pick(i * 91 + a * 13 + b * 7) > 0.5) { q.fillStyle = `rgba(255,${190 + pick(a + b) * 50},120,${0.25 + pick(i + a * b) * 0.6})`; q.fillRect(bx + 3 + a * 7, by - bh + 4 + b * 9, 3, 4) }
      }
      film.key = key; film.pic = c
    }
    g.drawImage(film.pic, x, y, w, h)
    const vx = x + w / 2, vy = y + h * 0.56
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'
    for (let i = 0; i < 26; i++) {
      const left = i % 2, a = 0.08 + pick(i) * 1.15, ex = vx + (left ? -1 : 1) * w * a * 0.62, c = left ? look.b : [255, 214, 150], s = 0.45 + push * 0.5
      const curve = (wide, alpha, p0, p1) => { g.strokeStyle = css(c, alpha); g.lineWidth = wide; g.beginPath(); for (let q = 0; q <= 8; q++) { const v = p0 + (p1 - p0) * (q / 8), z = v ** 2.1; g.lineTo(vx + (ex - vx) * z + Math.sin(v * 3 + 0.5) * w * 0.02 * (1 - v), vy + (y + h * 1.06 - vy) * z) } g.stroke() }
      curve(1.2 + pick(i + 9) * 2, 0.2 + s * 0.25, 0.05, 1.05)
      const run = still ? pick(i + 60) : (t / (1500 + pick(i + 30) * 900) + pick(i + 60)) % 1, v = left ? 1 - run : run
      curve(2.5 + v * 7, 0.55, Math.max(0.05, v - 0.09), v + 0.05)
    }
    g.globalCompositeOperation = 'source-over'
  } else {
    if (film.key !== key) { const n = makeNoise(21); film.key = key; film.pic = painted(320, 90, (px, py) => { const v = n.fine(px / 40, py / 22, 5), d = Math.max(0, v - 0.32) * (1 - py / 130); return [16 + d * 150, 28 + d * 190, 52 + d * 235, 255] }) }
    const run = still ? 0 : (t / 60000) * w % (2 * w)
    g.imageSmoothingQuality = 'high'
    // Every other sheet of clouds is turned round, so no seam shows.
    for (const s of [0, 1, 2]) { g.save(); g.translate(x - run + s * (w - 1) + (s % 2 ? w : 0), y); g.scale(s % 2 ? -1 : 1, 1); g.drawImage(film.pic, 0, 0, w, h); g.restore() }
    // Lightning on every fourth beat: at the fastest tempo that is one in 0.8 seconds.
    const bar = Math.floor(beat / 4), age = beat % 4, lit = still ? 0 : Math.max(0, 1 - age * 1.6) ** 1.5
    if (lit > 0.01) {
      g.fillStyle = css(look.b, lit * 0.16); g.fillRect(x, y, w, h)
      let bx = x + w * (0.14 + pick(bar + 3) * 0.72), by = y
      g.strokeStyle = css(look.b, lit); g.lineJoin = 'round'
      const path = [[bx, by]]
      for (let q = 0; by < y + h && q < 14; q++) { bx += (pick(bar * 17 + q) - 0.5) * w * 0.07; by += h * (0.06 + pick(bar * 11 + q) * 0.07); path.push([bx, by]) }
      for (const [m, a] of [[16, 0.12], [7, 0.3], [2.4, 1]]) { g.lineWidth = m; g.strokeStyle = css(m > 3 ? look.a : look.b, lit * a); g.beginPath(); path.forEach((p) => g.lineTo(...p)); g.stroke() }
    }
    g.strokeStyle = css(look.a, 0.3 + push * 0.22); g.lineWidth = 1.2; g.beginPath()
    for (let i = 0; i < 90; i++) { const v = still ? pick(i) : (pick(i) + t / (520 + pick(i + 7) * 260)) % 1, rx = x + pick(i + 90) * w * 1.1 - v * h * 0.12, ry = y + v * h * 1.1; g.moveTo(rx, ry); g.lineTo(rx - h * 0.012, ry + h * 0.085) }
    g.stroke()
  }
  g.restore()
}
// The wall is made of single lamps: a fine grid lies over the film.
export function paintGrid(lay, k) {
  const { w, h } = lay.wall, [c, g] = sheet(w, h, k), step = Math.max(4, h / 90)
  g.fillStyle = 'rgba(2,2,8,0.3)'
  for (let x = 0; x < w; x += step) g.fillRect(x, 0, step * 0.26, h)
  for (let y = 0; y < h; y += step) g.fillRect(0, y, w, step * 0.26)
  g.fillStyle = fade(g, 0, 0, 0, h, [0, 'rgba(2,2,8,0.35)'], [0.3, 'rgba(2,2,8,0)'], [1, 'rgba(2,2,8,0.2)']); g.fillRect(0, 0, w, h)
  return c
}
