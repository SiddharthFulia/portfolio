// Outlines of the countries, to be drawn from straight above.
// public/media/earth/countries.json comes from scripts/country-shapes.mjs.
import { useEffect, useState } from 'react'

let asked = null
const read = (data) => Object.fromEntries(Object.entries(data).map(([code, [scale, ...rings]]) => [code, rings.map((flat) => {
  let u = 0; let v = 0; const ring = []
  for (let i = 0; i < flat.length; i += 2) { u += flat[i]; v += flat[i + 1]; ring.push([u / scale, v / scale]) }
  return ring
})]))
const load = () => {
  asked ||= fetch('/media/earth/countries.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status)))).then(read).catch(() => { asked = null; return false })
  return asked
}

/** code → rings of [lng, lat]. null while it is on its way, false when it did not come. */
export function useShapes() {
  const [shapes, setShapes] = useState(null)
  useEffect(() => { let alive = true; load().then((s) => alive && setShapes(s)); return () => { alive = false } }, [])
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

/** The country at a place on the map, if there is land. */
export const countryAt = (shapes, lng, lat) => Object.keys(shapes || {}).find((code) => shapes[code].some((ring) => inside(ring, lng, lat)))

const RAD = Math.PI / 180
const toBall = ([lng, lat]) => [Math.cos(lat * RAD) * Math.cos(lng * RAD), Math.cos(lat * RAD) * Math.sin(lng * RAD), Math.sin(lat * RAD)]
const boxOf = (points) => points.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)], [Infinity, Infinity, -Infinity, -Infinity])

/** Equal-area view from above a point, so Russia is not wider than it is. */
function above(ring) {
  const [a, b, c] = ring.map(toBall).reduce((s, p) => s.map((n, i) => n + p[i]), [0, 0, 0])
  const lng0 = Math.atan2(b, a); const lat0 = Math.atan2(c, Math.hypot(a, b))
  return ([lng, lat]) => {
    const p = lat * RAD; const l = lng * RAD - lng0
    const near = Math.sin(lat0) * Math.sin(p) + Math.cos(lat0) * Math.cos(p) * Math.cos(l)
    if (near < -0.2) return null // behind the horizon
    const k = Math.sqrt(2 / (1 + near))
    return [k * Math.cos(p) * Math.sin(l), -k * (Math.cos(lat0) * Math.sin(p) - Math.sin(lat0) * Math.cos(p) * Math.cos(l))]
  }
}

/** One country in the middle of a w × h picture and all the land around it, also
 *  beyond the edges for places with another shape, as paths. `box` is where the country is; `rough` means
 *  too little land, or too few corners, to know the country by. */
export function outline(shapes, code, w, h, fill = 0.74) {
  const own = shapes[code]
  if (!own) return null
  const project = above(own[0])
  const mine = own.map((ring) => ring.map(project).filter(Boolean)).filter((r) => r.length > 2).map((ring) => ({ ring, box: boxOf(ring) }))

  // The mainland and what lies near it. French Guiana does not make France small.
  let [a, b, c, d] = mine[0].box
  const reach = Math.max(c - a, d - b) * 0.45
  for (let grown = true, left = mine.slice(1); grown;) {
    grown = false
    left = left.filter(({ box: [p, q, r, s] }) => {
      if (Math.max(p - c, a - r, 0) > reach || Math.max(q - d, b - s, 0) > reach) return true
      a = Math.min(a, p); b = Math.min(b, q); c = Math.max(c, r); d = Math.max(d, s); grown = true
      return false
    })
  }
  const k = Math.min((w * fill) / (c - a), (h * fill) / (d - b))
  const put = ([x, y]) => [w / 2 + (x - (a + c) / 2) * k, h / 2 + (y - (b + d) / 2) * k]
  const pathOf = (points) => {
    let last = null; let path = ''
    for (const p of points) {
      const [x, y] = put(p)
      if (last && Math.abs(x - last[0]) + Math.abs(y - last[1]) < 0.7) continue
      path += `${last ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; last = [x, y]
    }
    return `${path}Z`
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
  const ground = mine.reduce((sum, { ring }) => sum + Math.abs(ring.reduce((n, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return n + x * v - u * y }, 0) / 2), 0)
  const [x1, y1] = put([a, b]); const [x2, y2] = put([c, d])
  return { path: mine.map((m) => pathOf(m.ring)).join(''), land, inner, box: [x1, y1, x2 - x1, y2 - y1], rough: own[0].length < 24 || ground < (c - a) * (d - b) * 0.09 }
}

/** The outline in degrees, for the flat map of the Earth. */
export const flatPath = (rings, x, y) => rings.map((ring) => `M${ring.map(([lng, lat]) => `${x(lng).toFixed(2)} ${y(lat).toFixed(2)}`).join('L')}Z`).join('')
