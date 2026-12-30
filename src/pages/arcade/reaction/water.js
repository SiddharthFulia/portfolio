// A water balloon and what is left of it t milliseconds after the burst. The
// picture depends on nothing but t: the photo a player takes shows exactly the
// moment of the press.
//
// Measured in balloons: 1 is its height from knot to bottom, (0, 0) its middle.
import { makeNoise, smooth } from '../../../components/arcade/noise'
import { pick } from '../../../components/arcade/scenery'

export const LAMP = { y: 0.2, r: 1.2 } // the round lamp behind
export const TABLE = 1.12, BOX = { x: -1.55, y: -0.95, w: 3.1, h: 2.35 } // the box a frame shows
const FALL = 43, TOUCH = 0.17                    // how fast it falls, when it reaches the table
const n = makeNoise(5)

// Half the width at a height, -0.5 (knot) to 0.5 (bottom).
export function half(y) {
  if (y > 0.5 || y < -0.5) return 0
  if (y > 0.08) { const s = (y - 0.08) / 0.42; return 0.41 * Math.sqrt(Math.max(0, 1 - s * s)) }
  const s = (0.08 - y) / 0.58
  return 0.026 + 0.384 * Math.cos(s * Math.PI / 2) ** 1.45
}

// The colour of the lamp behind, seen through a point of the water or beside it.
export const lamp = (light, x, y, out) => {
  const d = Math.hypot(x, y - LAMP.y) / LAMP.r, v = d > 1 ? 0.03 + 0.05 * Math.exp((1 - d) * 7) : 0.5 + 0.5 * (1 - d * d) ** 0.6
  for (let i = 0; i < 3; i++) out[i] = light[i] * v
  return out
}

const DROPS = Array.from({ length: 190 }, (_, i) => {
  const y = -0.42 + pick(i) * 0.9, side = pick(i + 200) * 2 - 1, r = half(y), out = 0.25 + pick(i + 400) ** 2 * 2.6
  return { x: side * r, y, vx: (side * 1.1 + (pick(i + 600) - 0.5) * 0.9) * out, vy: (y * 0.9 - 0.25 + (pick(i + 800) - 0.5) * 1.6) * out, r: 0.006 + pick(i + 1000) ** 3 * 0.024 }
})
// The crown: a wall of water all around, and out of its edge fingers of drops.
const WALL = Array.from({ length: 190 }, (_, i) => {
  const a = (i / 190) * Math.PI * 2, lift = n.fine(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 9, 2)
  return { cos: Math.cos(a), sin: Math.sin(a), from: TOUCH, out: 1.5 + lift * 0.7, up: 1.7 + lift * 1.7, r: 0.017, parts: 9, finger: false }
})
const JETS = Array.from({ length: 44 }, (_, i) => {
  const a = ((i + pick(i + 30) * 0.8) / 44) * Math.PI * 2, lift = n.fine(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 9, 2)
  return { cos: Math.cos(a), sin: Math.sin(a), from: TOUCH + 0.004, out: 1.6 + lift * 0.8 + pick(i + 90) * 0.7, up: 2.2 + lift * 1.7 + pick(i + 120) * 1.5, r: 0.016 + pick(i + 150) * 0.015, parts: 22, finger: true }
})

// The water at t (ms) as a picture of `scale` pixels per balloon, clear elsewhere.
export function water(t, scale, light) {
  const s = t / 1000, W = Math.round(BOX.w * scale), H = Math.round(BOX.h * scale), high = new Float32Array(W * H)
  const X = (x) => (x - BOX.x) * scale, Y = (y) => (y - BOX.y) * scale
  const ball = (x, y, r) => {
    const cx = X(x), cy = Y(y), R = Math.max(0.8, r * scale), x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(W - 1, Math.ceil(cx + R)), y1 = Math.min(H - 1, Math.ceil(cy + R))
    for (let j = Math.max(0, Math.floor(cy - R)); j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const d = R * R - (i - cx) ** 2 - (j - cy) ** 2
      if (d > 0) { const k = j * W + i, v = Math.sqrt(d) / scale; if (high[k] < v) high[k] = v + Math.min(high[k], v) * 0.35 }
    }
  }
  const down = 0.5 * FALL * s * s

  // The puddle spreads on the table.
  if (s > TOUCH) {
    const q = s - TOUCH, R = 0.3 + 1.15 * (1 - Math.exp(-q * 5.5)), flat = 0.2, cy = TABLE + 0.05
    for (let j = Math.max(0, Math.floor(Y(cy - R * flat))); j < Math.min(H, Y(cy + R * flat)); j++) for (let i = Math.max(0, Math.floor(X(-R * 1.1))); i < Math.min(W, X(R * 1.1)); i++) {
      const x = i / scale + BOX.x, y = (j / scale + BOX.y - cy) / flat, d = Math.hypot(x, y) / (R * (0.94 + 0.12 * n.fine(Math.atan2(y, x) * 1.6 + 9, 2, 2)))
      if (d < 1) high[j * W + i] = Math.min(1, (1 - d) * 9) ** 0.5 * (0.03 + 0.0045 * Math.sin(d * 19 - q * 30) * Math.exp(-q * 2.6))
    }
  }
  // The water keeps the shape of the balloon and falls as a whole.
  const thin = 1 - s * 0.5, long = 1 + s * 1.15, rough = Math.min(0.06, s * 0.45) * (1 - 0.6 * smooth(TOUCH, TOUCH + 0.05, s)), top = -0.44 * long + down, bottom = 0.5 * long + down
  for (let j = Math.max(0, Math.floor(Y(top))); j < Math.min(H, Y(Math.min(bottom, TABLE + 0.07))); j++) {
    const y = j / scale + BOX.y, own = (y - down) / long, wide = half(own) * thin * smooth(-0.44, -0.36, own)
    if (wide < 0.004) continue
    const spread = 1 + 0.25 * smooth(TABLE - 0.12, TABLE + 0.05, y) * smooth(TOUCH, TOUCH + 0.03, s)
    for (let i = Math.max(0, Math.floor(X(-wide * spread * 1.15))); i < Math.min(W, X(wide * spread * 1.15)); i++) {
      const x = i / scale + BOX.x, wave = n.fine(x * 5 + 3, own * 5 + s * 3, 3) - 0.5, r = wide * spread * (1 + wave * rough * 5), u = x / r
      if (u * u >= 1) continue
      const fine = rough * (n.fine(x * 9 + 7, own * 7 - s * 4, 2) - 0.5) * 1.7
      high[j * W + i] = Math.max(high[j * W + i], Math.sqrt(1 - u * u) * r * 0.9 + fine)
    }
  }
  // A mist torn off by the skin.
  for (const d of DROPS) {
    const q = Math.max(0, s - 0.012), slow = (1 - Math.exp(-q * 5)) / 5, y = d.y + d.vy * slow + 0.5 * FALL * 0.62 * q * q
    if (s > 0.012 && y < TABLE + 0.06) ball(d.x + d.vx * slow, y, d.r * Math.min(1, q * 26))
  }
  for (const jet of [...WALL, ...JETS]) {
    const age = s - jet.from, reach = jet.finger ? 0.1 : 0.085
    if (age <= 0) continue
    for (let k = 0; k <= jet.parts; k++) {
      const q = age - (1 - k / jet.parts) * Math.min(age, reach), tip = jet.finger && k === jet.parts
      const x = jet.cos * (0.27 + jet.out * q * 0.75), base = TABLE + 0.05 + jet.sin * (0.05 + jet.out * q * 0.14), y = base - jet.up * q + 6.4 * q * q
      if (y < base + 0.01) ball(x, y, jet.r * (tip ? 1.5 : 0.7 + (k / jet.parts) * 0.3) * Math.min(1, 0.4 + age * 7) * (jet.finger ? 1 : Math.max(0, 1 - age * 2.6)))
    }
  }

  // What lies side by side flows together.
  const wide = Math.max(1, Math.round(scale * 0.007)), across = new Float32Array(W * H), part = 1 / (2 * wide + 1)
  for (let j = 0; j < H; j++) { let sum = 0; for (let i = -wide; i < W; i++) { if (i + wide < W) sum += high[j * W + i + wide]; if (i - wide - 1 >= 0) sum -= high[j * W + i - wide - 1]; if (i >= 0) across[j * W + i] = sum * part } }
  for (let i = 0; i < W; i++) { let sum = 0; for (let j = -wide; j < H; j++) { if (j + wide < H) sum += across[(j + wide) * W + i]; if (j - wide - 1 >= 0) sum -= across[(j - wide - 1) * W + i]; if (j >= 0) high[j * W + i] = sum * part } }

  const c = document.createElement('canvas'), g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data, rgb = [0, 0, 0]
  c.width = W
  c.height = H
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, v = high[k]
    if (v < 0.0006) continue
    const l = i ? high[k - 1] : v, r = i < W - 1 ? high[k + 1] : v, u = j ? high[k - W] : v, b = j < H - 1 ? high[k + W] : v
    let nx = (l - r) * scale * 0.5, ny = (u - b) * scale * 0.5
    const len = Math.sqrt(nx * nx + ny * ny + 1), nz = 1 / len
    nx /= len; ny /= len
    const x = i / scale + BOX.x, y = j / scale + BOX.y, bend = 0.5 + v * 1.1
    let sx = x - nx * bend * 1.7, sy = y - ny * bend * 1.7
    const far = Math.hypot(sx, sy - LAMP.y) / LAMP.r, thick = smooth(0.05, 0.12, v)
    if (far > 0.9) { const pull = 1 - thick + (thick * 0.9) / far; sx *= pull; sy = LAMP.y + (sy - LAMP.y) * pull } // thick water never sees the dark room
    lamp(light, sx, sy, rgb)
    for (let q = 0; q < 3; q++) rgb[q] = Math.max(rgb[q], light[q] * 0.27)
    const edge = 1 - nz, dim = 1 - edge ** 1.5 * 0.95 - Math.min(0.1, v * 0.2)
    // Two lamps from the sides and one from above.
    const left = smooth(-0.9, -0.78, nx) * (1 - smooth(-0.62, -0.5, nx)) * smooth(-0.75, -0.55, ny) * (1 - smooth(0.3, 0.55, ny))
    const right = smooth(0.6, 0.7, nx) * (1 - smooth(0.8, 0.88, nx)) * (1 - smooth(0.25, 0.5, Math.abs(ny)))
    const above = smooth(0.5, 0.75, -ny) * (1 - smooth(0.9, 0.98, -ny))
    const shine = left * 190 + right * 110 + above * 90, p = k * 4
    d[p] = rgb[0] * dim + shine; d[p + 1] = rgb[1] * dim + shine + 5; d[p + 2] = rgb[2] * dim + shine + 9
    d[p + 3] = Math.min(1, v * scale * 0.75) * 255
  }
  g.putImageData(img, 0, 0)
  return c
}

// The balloon itself: rubber with water behind it. `light` shines from behind,
// `front` is what the side lamps give (0 to 1).
export function balloon(scale, tint, light, front) {
  const c = document.createElement('canvas'), W = Math.ceil(scale * 0.9), H = Math.ceil(scale * 1.06), g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data, back = [0, 0, 0]
  c.width = W
  c.height = H
  for (let j = 0; j < H; j++) {
    const y = j / scale - 0.5, w = half(y)
    if (!w) continue
    const slope = (half(y + 0.004) - half(y - 0.004)) / 0.008
    for (let i = 0; i < W; i++) {
      const x = (i + 0.5 - W / 2) / scale, cover = Math.min(1, (w - Math.abs(x)) * scale + 0.5)
      if (cover <= 0) continue
      const u = Math.max(-1, Math.min(1, x / w)), path = Math.sqrt(1 - u * u), k = 1 / Math.sqrt(1 + slope * slope * path * path)
      const nx = u * k, ny = -slope * k * 0.9, nz = path * k, au = Math.abs(u)
      lamp(light, -x * 1.5, -y * 1.35, back)
      const through = 0.34 + 0.5 * path, neck = smooth(-0.5, -0.32, y)
      const face = front * (0.24 + 0.62 * Math.max(0, -nx * 0.5 - ny * 0.45 + nz * 0.55)), rim = front * smooth(0.82, 1, au) * 0.28
      const box = smooth(-0.86, -0.8, nx) * (1 - smooth(-0.6, -0.54, nx)) * smooth(-0.6, -0.52, ny) * (1 - smooth(0.36, 0.44, ny)) * (1 - 0.8 * smooth(0.02, 0.012, Math.abs(ny + 0.08)))
      const thin = smooth(0.7, 0.76, nx) * (1 - smooth(0.82, 0.87, nx)) * (1 - smooth(0.4, 0.55, Math.abs(ny)))
      const dot = Math.exp(-((nx + 0.34) ** 2 + (ny + 0.62) ** 2) * 60), shine = (box * 0.86 + thin * 0.42 + dot * 0.7) * front * 235
      const p = (j * W + i) * 4
      for (let q = 0; q < 3; q++) { const t = tint[q] / 255; d[p + q] = back[q] * t ** (1.1 + (1 - neck) * 0.8) * through + tint[q] * (face + rim) + shine }
      d[p + 3] = cover * 255
    }
  }
  g.putImageData(img, 0, 0)
  return c
}
