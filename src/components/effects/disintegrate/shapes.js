// Point clouds for the three bodies. A body is { pos, nrm, meta }:
//   pos  xyz, about one unit in radius, y up, camera on +z
//   nrm  surface normal
//   meta albedo, warmth, thin (1 = visible from both sides), sunlight (0 = in shadow)
import { LIGHT, fbm, noise, norm, rng } from './noise'

const cloud = (n) => ({ pos: new Float32Array(n * 3), nrm: new Float32Array(n * 3), meta: new Float32Array(n * 4) })

const put = (c, i, p, n, albedo, warm = 0, thin = 0, sun = 1) => {
  c.pos.set(p, i * 3); c.nrm.set(n, i * 3)
  c.meta.set([Math.min(1, Math.max(0, albedo)), warm, thin, sun], i * 4)
}

const rotate = ([x, y, z], [ax, ay, az]) => {
  let c = Math.cos(ay), s = Math.sin(ay);
  [x, z] = [x * c + z * s, z * c - x * s]
  c = Math.cos(ax); s = Math.sin(ax);
  [y, z] = [y * c - z * s, y * s + z * c]
  c = Math.cos(az); s = Math.sin(az)
  return [x * c - y * s, x * s + y * c, z]
}

// Evenly spread directions, a little jittered so no spiral shows.
const onSphere = (i, n, rand) => {
  const y = 1 - (2 * (i + rand())) / n
  const a = i * 2.399963 + rand() * 0.02
  const r = Math.sqrt(Math.max(0, 1 - y * y))
  return [Math.cos(a) * r, y, Math.sin(a) * r]
}

/* ── Moon: craters, dark seas, one young crater with bright rays ── */
export function moon(n) {
  const R = 0.94
  const rand = rng(11)
  const c = cloud(n)
  const craters = Array.from({ length: 120 }, (_, i) => ({
    d: norm([rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1]),
    r: i < 6 ? 0.2 + rand() * 0.1 : 0.035 + 0.13 * rand() ** 2.6,
  }))
  const young = { d: norm([-0.12, -0.72, 0.68]), r: 0.11 }
  craters.push(young)
  const seas = [
    [[-0.42, 0.5, 0.75], 0.42], [[0.12, 0.55, 0.82], 0.26], [[0.36, 0.28, 0.88], 0.27],
    [[-0.62, 0.05, 0.78], 0.36], [[-0.2, -0.22, 0.95], 0.22], [[0.62, 0.32, 0.7], 0.17],
  ].map(([d, r]) => ({ d: norm(d), r }))
  craters.forEach((k) => { k.cut = Math.cos(Math.min(1.5, k.r * 1.7)) })

  const height = (x, y, z) => {
    let h = (fbm(x * 5 + 9, y * 5, z * 5) - 0.5) * 0.05
    for (const k of craters) {
      const dot = x * k.d[0] + y * k.d[1] + z * k.d[2]
      if (dot < k.cut) continue
      const d = Math.acos(Math.min(1, dot)) / k.r
      const rim = (d - 1) / 0.2
      h += k.r * ((d < 1 ? (d * d - 1) * 0.3 : 0) + 0.13 * Math.exp(-rim * rim))
    }
    return h
  }

  for (let i = 0; i < n; i++) {
    const d = onSphere(i, n, rand)
    const t = norm(Math.abs(d[1]) < 0.9 ? [d[2], 0, -d[0]] : [0, -d[2], d[1]])
    const b = [d[1] * t[2] - d[2] * t[1], d[2] * t[0] - d[0] * t[2], d[0] * t[1] - d[1] * t[0]]
    const e = 0.014
    const at = (u, v) => height(...norm([d[0] + t[0] * u + b[0] * v, d[1] + t[1] * u + b[1] * v, d[2] + t[2] * u + b[2] * v]))
    const h = at(0, 0), gu = (at(e, 0) - h) / e, gv = (at(0, e) - h) / e
    const nn = norm(d.map((v, a) => v - (t[a] * gu + b[a] * gv) * 1.5))

    let sea = 0
    const w = fbm(d[0] * 3.2, d[1] * 3.2 + 4, d[2] * 3.2) - 0.5
    for (const s of seas) {
      const q = Math.acos(Math.min(1, d[0] * s.d[0] + d[1] * s.d[1] + d[2] * s.d[2])) / s.r + w * 1.1
      sea = Math.max(sea, 1 - Math.min(1, Math.max(0, (q - 0.75) / 0.35)))
    }
    const y = Math.acos(Math.min(1, d[0] * young.d[0] + d[1] * young.d[1] + d[2] * young.d[2]))
    const ang = Math.atan2(d[0] - young.d[0], d[1] - young.d[1])
    const ray = Math.exp(-y * 2.4) * Math.max(0, noise(ang * 4 + 20, 0, 0) * 2 - 0.85)
    const albedo = 0.84 + w * 0.3 - sea * 0.42 + ray * 0.45
    put(c, i, d.map((v) => v * R * (1 + h * 0.5)), nn, albedo, 0.06)
  }
  return c
}

/* ── Saturn: banded globe, rings with their gaps, shadows both ways ── */
export const SATURN_GLOBE = 0.6
export function saturn(n) {
  const R = SATURN_GLOBE
  const tilt = [0.42, 0, -0.3]
  const rand = rng(23)
  const c = cloud(n)
  const axis = rotate([0, 1, 0], tilt)
  const globe = Math.floor(n * 0.42)
  // How much ring there is at radius r, 0..1
  const ring = (r) => {
    if (r < 0.74 || r > 1.32) return 0
    if (r < 0.84) return 0.28
    if (r < 1.08) return 1
    if (r < 1.125) return 0.04
    if (r > 1.27 && r < 1.283) return 0.05
    return 0.72
  }
  for (let i = 0; i < globe; i++) {
    const d = onSphere(i, globe, rand)
    const p = rotate([d[0] * R, d[1] * R * 0.92, d[2] * R], tilt)
    const lat = d[1] + (noise(d[0] * 4, d[1] * 14, d[2] * 4) - 0.5) * 0.05
    const band = 0.74 + 0.13 * Math.sin(lat * 21) + 0.1 * Math.sin(lat * 47 + 1.3)
    // Follow the sunlight back to the ring plane to find the rings' shadow.
    const k = -(p[0] * axis[0] + p[1] * axis[1] + p[2] * axis[2]) / (LIGHT[0] * axis[0] + LIGHT[1] * axis[1] + LIGHT[2] * axis[2])
    const hit = k > 0 ? Math.hypot(p[0] + LIGHT[0] * k, p[1] + LIGHT[1] * k, p[2] + LIGHT[2] * k) : 0
    put(c, i, p, norm(rotate([d[0], d[1] / 0.92, d[2]], tilt)), band, 0.42 + 0.2 * Math.sin(lat * 13), 0, 1 - 0.75 * ring(hit))
  }
  for (let i = globe; i < n; i++) {
    let r
    do { r = Math.sqrt(0.74 ** 2 + rand() * (1.32 ** 2 - 0.74 ** 2)) } while (rand() > ring(r))
    const a = rand() * Math.PI * 2
    const p = rotate([Math.cos(a) * r, (rand() - 0.5) * 0.008, Math.sin(a) * r], tilt)
    const along = p[0] * LIGHT[0] + p[1] * LIGHT[1] + p[2] * LIGHT[2]
    const off = Math.sqrt(Math.max(0, r * r - along * along))
    const shade = along < 0 && off < R * 0.97 ? 0 : 1
    const groove = 0.72 + 0.16 * Math.sin(r * 118) + 0.12 * Math.sin(r * 61 + 2)
    put(c, i, p, axis, groove * (r > 1.125 ? 0.8 : 1), 0.3, 1, shade)
  }
  return c
}

/* ── Space station: truss, sixteen solar blankets, modules, radiators ── */
export function station(n) {
  const rand = rng(37)
  const c = cloud(n)
  const turn = [0.36, -0.5, -0.2]
  const S = 0.98
  const parts = []
  const add = (weight, make) => parts.push({ weight, make })
  const span = (a, b) => a + (b - a) * rand()

  // Solar wings: thin sheets with a cell grid
  for (const x of [-1.06, -0.66, 0.66, 1.06]) for (const side of [-1, 1]) for (const half of [-1, 1]) {
    add(0.62 * 0.135, () => {
      const u = rand(), v = rand()
      const line = Math.min(Math.abs(((u * 4) % 1) - 0.5), Math.abs(((v * 14) % 1) - 0.5)) < 0.07
      return [[x + half * (0.014 + u * 0.135), side * (0.1 + v * 0.62), 0], [0, 0, 1], line ? 1 : 0.5, 0.85, 1]
    })
  }
  // Masts between each pair of blankets
  for (const x of [-1.06, -0.66, 0.66, 1.06]) add(0.022, () => [[x + span(-0.006, 0.006), span(-0.74, 0.74), 0.004], [0, 0, 1], 1, 0, 1])
  // Truss: four long rails and zig-zag struts
  add(0.2, () => {
    const h = 0.04, x = span(-1.2, 1.2), face = Math.floor(rand() * 4)
    const zig = Math.abs(((x * 9) % 1 + 1) % 1 * 2 - 1) * 2 - 1
    const w = rand() < 0.5 ? (rand() < 0.5 ? h : -h) : zig * h
    const p = [[x, w, h], [x, w, -h], [x, h, w], [x, -h, w]][face]
    return [p, norm([0, p[1], p[2]]), 0.95, 0.05, 0]
  })
  // Pressurised modules: tubes along an axis
  const tube = (axis, at, len, r, weight = 1) => add(len * r * 6.3 * weight, () => {
    const a = rand() * Math.PI * 2, end = rand() < r / (len + r)
    const q = end ? Math.sqrt(rand()) * r : r
    const l = end ? (rand() < 0.5 ? -0.5 : 0.5) * len : span(-0.5, 0.5) * len
    const o = [Math.cos(a), Math.sin(a)]
    const band = Math.abs(((l / 0.11) % 1 + 1) % 1 - 0.5) < 0.06 ? 0.62 : 0.94
    const place = (u, v, w) => (axis === 0 ? [w, u, v] : axis === 1 ? [u, w, v] : [u, v, w])
    const p = place(o[0] * q, o[1] * q, l).map((v, i) => v + at[i])
    return [p, end ? place(0, 0, Math.sign(l)) : place(o[0], o[1], 0), band, 0.02, 0]
  })
  tube(2, [0, -0.11, 0.18], 0.34, 0.08); tube(2, [0, -0.11, 0.52], 0.28, 0.072)
  tube(2, [0, -0.11, -0.2], 0.36, 0.066); tube(2, [0, -0.11, -0.52], 0.24, 0.055)
  tube(0, [0.24, -0.11, 0.5], 0.32, 0.066); tube(0, [-0.22, -0.11, 0.5], 0.28, 0.066)
  tube(1, [0, -0.26, 0.2], 0.2, 0.055); tube(1, [0, 0.02, 0.42], 0.14, 0.05)
  // Radiators: bright, plain panels
  for (const x of [-0.3, 0.3]) add(0.1, () => {
    const v = rand()
    return [[x + span(-0.085, 0.085), 0.02 + v * 0.05, -0.08 - v * 0.52], norm([0, 1, 0.1]), (v * 6) % 1 < 0.08 ? 0.6 : 1, 0, 1]
  })

  const total = parts.reduce((s, p) => s + p.weight, 0)
  let i = 0
  parts.forEach((part, j) => {
    const until = j === parts.length - 1 ? n : Math.min(n, i + Math.round((part.weight / total) * n))
    for (; i < until; i++) {
      const [p, nn, albedo, warm, thin] = part.make()
      put(c, i, rotate(p.map((v) => v * S), turn), rotate(nn, turn), albedo, warm, thin)
    }
  })
  return c
}
