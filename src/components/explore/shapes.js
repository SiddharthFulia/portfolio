// Outlines of the countries, to be drawn from straight above.
// public/media/earth/countries.json comes from scripts/country-shapes.mjs.
import { useEffect, useState } from 'react'

let asked = null
let known = null
const read = (data) => Object.fromEntries(Object.entries(data).map(([code, [scale, ...rings]]) => [code, rings.map((flat) => {
  let u = 0; let v = 0; const ring = []
  for (let i = 0; i < flat.length; i += 2) { u += flat[i]; v += flat[i + 1]; ring.push([u / scale, v / scale]) }
  return ring
})]))
const load = () => {
  asked ||= fetch('/media/earth/countries.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status)))).then((data) => { known = read(data); return known }).catch(() => { asked = null; return false })
  return asked
}

/** code → rings of [lng, lat], largest first. null while it is on its way, false
 *  when it did not come. Asked for once `ready`: the first flag goes before it. */
export function useShapes(ready) {
  const [shapes, setShapes] = useState(known)
  useEffect(() => {
    if (shapes) return undefined
    let alive = true
    const go = () => load().then((s) => alive && setShapes(s))
    const timer = setTimeout(go, ready ? 0 : 4000)
    return () => { alive = false; clearTimeout(timer) }
  }, [ready, shapes])
  return shapes
}

const inside = (ring, lng, lat) => {
  let is = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x, y] = ring[i]; const [u, v] = ring[j]
    if (y > lat !== v > lat && lng < ((u - x) * (lat - y)) / (v - y) + x) is = !is
  }
  return is
}

/** The country at a place on the map, if there is land. Lesotho comes before the
 *  South Africa around it: of two, the one with the smaller outline. */
export const countryAt = (shapes, lng, lat) => {
  const width = (code) => { const [a, , c] = boxOf(shapes[code][0]); return c - a }
  return Object.keys(shapes || {}).filter((code) => shapes[code].some((ring) => inside(ring, lng, lat))).sort((a, b) => width(a) - width(b))[0]
}

const RAD = Math.PI / 180
const toBall = ([lng, lat]) => [Math.cos(lat * RAD) * Math.cos(lng * RAD), Math.cos(lat * RAD) * Math.sin(lng * RAD), Math.sin(lat * RAD)]
const boxOf = (points) => points.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)], [Infinity, Infinity, -Infinity, -Infinity])

/** Equal-area view from above a point, so Russia is not wider than it is. The
 *  third number says that a point lies on the date line or the pole, where the
 *  data cuts Chukotka and Antarctica and there is no border. */
function above(points) {
  const [a, b, c] = points.map(toBall).reduce((s, p) => s.map((n, i) => n + p[i]), [0, 0, 0])
  const lng0 = Math.atan2(b, a); const lat0 = Math.atan2(c, Math.hypot(a, b))
  return ([lng, lat]) => {
    const p = lat * RAD; const l = lng * RAD - lng0
    const near = Math.sin(lat0) * Math.sin(p) + Math.cos(lat0) * Math.cos(p) * Math.cos(l)
    if (near < -0.2) return null // behind the horizon
    const k = Math.sqrt(2 / (1 + near))
    return [k * Math.cos(p) * Math.sin(l), -k * (Math.cos(lat0) * Math.sin(p) - Math.sin(lat0) * Math.cos(p) * Math.cos(l)), Math.abs(lng) > 179.99 || lat < -89.9]
  }
}

const landOf = (ring) => Math.abs(ring.reduce((n, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return n + x * v - u * y }, 0) / 2)

// The four corners, in the order a flag likes to stand in them.
const CORNERS = [[-1, 1], [1, 1], [1, -1], [-1, -1]]

/** One country in the middle of a w × h picture and all the land around it, also
 *  beyond the edges for places with another shape, as paths.
 *  whole: the country; lines: its border and coasts, largest piece first; box:
 *  where it is; far: small islands far from each other; corners: as -1 or 1 across
 *  and down, the one it leaves most room in first. */
export function outline(shapes, code, w, h, fill = 0.76) {
  const own = shapes[code]
  if (!own) return null
  let project; let mine; let a; let b; let c; let d
  const look = (from, near) => {
    project = above(from)
    mine = own.map((ring) => ring.map(project).filter(Boolean)).filter((r) => r.length > 2).map((ring) => ({ ring, box: boxOf(ring), land: landOf(ring) }))
    ;[a, b, c, d] = mine[0].box
    const reach = Math.max(c - a, d - b) * near
    let left = mine.slice(1)
    for (let grown = true; grown;) {
      grown = false
      left = left.filter(({ box: [p, q, r, s] }) => {
        if (Math.max(p - c, a - r, 0) > reach || Math.max(q - d, b - s, 0) > reach) return true
        a = Math.min(a, p); b = Math.min(b, q); c = Math.max(c, r); d = Math.max(d, s); grown = true
        return false
      })
    }
    return left.reduce((sum, m) => sum + m.land, 0) / mine.reduce((sum, m) => sum + m.land, 0)
  }
  // The mainland and what lies near it: Easter Island does not make Chile small.
  // A country of far islands, such as the Maldives, is shown with all of them.
  const far = look(own[0], 0.45) > 0.25
  if (far) look(own.flat(), Infinity)
  const tiny = Math.max(c - a, d - b) < 0.02 // 130 km: its coast has few corners, they are rounded
  const k = Math.min((w * fill) / (c - a), (h * fill) / (d - b))
  const put = ([x, y]) => [w / 2 + (x - (a + c) / 2) * k, h / 2 + (y - (b + d) / 2) * k]
  const say = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`
  const thin = (points) => {
    let last = null
    return points.map((p) => [...put(p), p[2]]).filter((p) => { const far = !last || p[2] || Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) >= 0.7; if (far) last = p; return far })
  }
  const pathOf = (points) => {
    const all = thin(points)
    if (!tiny || all.length < 4) return `M${all.map(say).join('L')}Z`
    const middle = (i) => { const p = all[i % all.length]; const q = all[(i + 1) % all.length]; return say([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]) }
    return `M${middle(all.length - 1)}${all.map((p, i) => `Q${say(p)} ${middle(i)}`).join('')}Z`
  }
  const lineOf = (points) => {
    const from = points.findIndex((p, i) => p[2] && points[(i + 1) % points.length][2])
    if (from < 0) return pathOf(points)
    const all = thin([...points.slice(from + 1), ...points.slice(0, from + 1)])
    return all.map((p, i) => `${i === 0 || (p[2] && all[i - 1][2]) ? 'M' : 'L'}${say(p)}`).join('')
  }
  const inView = ([p, q, r, s]) => { const [x1, y1] = put([p, q]); const [x2, y2] = put([r, s]); return x2 > -w && y2 > -h && x1 < 2 * w && y1 < 2 * h }

  const land = {}
  for (const [other, rings] of Object.entries(shapes)) {
    if (other === code) continue
    const seen = rings.map((ring) => { const points = ring.map(project); return points.includes(null) ? null : points }).filter((points) => points && inView(boxOf(points)))
    if (seen.length) land[other] = seen.map(pathOf).join('')
  }
  // Lesotho lies inside South Africa: it goes on top.
  const inner = Object.keys(land).filter((other) => {
    const ring = shapes[other][0]
    const [lng, lat] = ring.reduce(([p, q], [x, y]) => [p + x / ring.length, q + y / ring.length], [0, 0])
    return own.some((r) => inside(r, lng, lat))
  })
  const placed = mine.map((m) => m.ring.map(put))
  const taken = CORNERS.map(([right, down]) => {
    let n = placed.filter(([[x, y]]) => (x / w - 0.5) * right > 0.16 && (y / h - 0.5) * down > 0.22).length // islands
    for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) { const at = [w * (0.5 + right * (0.17 + i * 0.03)), h * (0.5 + down * (0.24 + j * 0.03))]; if (placed.some((ring) => inside(ring, ...at))) n++ }
    return n
  })
  const [x1, y1] = put([a, b]); const [x2, y2] = put([c, d])
  const seen = mine.filter((m) => inView(m.box))
  return { whole: seen.map((m) => pathOf(m.ring)).join(''), lines: seen.map((m) => lineOf(m.ring)), land, inner, far, box: [x1, y1, x2 - x1, y2 - y1], corners: CORNERS.map((at, i) => [at, taken[i]]).sort((p, q) => p[1] - q[1]).map(([at]) => at) }
}

/** The outline in degrees, for the flat map of the Earth. */
export const flatPath = (rings, x, y) => rings.map((ring) => {
  let last = [999, 999]
  const seen = ring.filter((p, i) => { const far = i === 0 || Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) > 0.16; if (far) last = p; return far })
  return `M${seen.map(([lng, lat]) => `${x(lng).toFixed(2)} ${y(lat).toFixed(2)}`).join('L')}Z`
}).join('')
