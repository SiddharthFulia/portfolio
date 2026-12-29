// Outlines of all countries for /explore/countries, in one small file.
//
//   node scripts/country-shapes.mjs ne_10m_admin_0_countries_ind.geojson
//
// Source: Natural Earth 5.2.0-pre, 1:10m countries in the version for India
// (public domain): Jammu and Kashmir, Ladakh with Aksai Chin and Arunachal
// Pradesh are parts of India there, and its neighbours end where India begins.
// https://github.com/nvkelso/natural-earth-vector/tree/master/geojson
//
// Never use the file without _ind, it follows the lines of control. So the
// result is checked at the end, before anything is written.
//
// Writes public/media/earth/countries.json: { IND: [scale, ring, ring…], … }.
// A ring is lng, lat, lng, lat… times scale, each pair as the step from the one
// before it, largest ring first.
//
// Every outline keeps about the same detail for its size. A border is cut once,
// with the detail of the smaller of its two countries, so neighbours still meet.
// An island has the detail of its own size.

import fs from 'node:fs'

const { features } = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
const OUT = new URL('../public/media/earth/countries.json', import.meta.url)

// Drawn as a part of another country there, a country of its own in our list.
const APART = [
  ['GUF', 'FRA', -56, 1, -51, 7], ['GLP', 'FRA', -62, 15.7, -60.9, 16.7], ['MTQ', 'FRA', -61.4, 14.2, -60.6, 15],
  ['REU', 'FRA', 54, -22, 57, -20], ['MYT', 'FRA', 44, -14, 46, -12], ['SJM', 'NOR', 5, 70.5, 40, 82], ['BVT', 'NOR', 2, -56, 5, -53],
  ['BES', 'NLD', -70, 11, -62, 18], ['TKL', 'NZL', -174, -10, -170, -8], ['CXR', 'AUS', 104, -11, 106, -10], ['CCK', 'AUS', 96, -13, 97.5, -11],
]
const RENAMED = { KOS: 'UNK', SDS: 'SSD', SAH: 'ESH', PSX: 'PSE', ALD: 'ALA' }

const box = (ring) => ring.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)], [999, 999, -999, -999])
const area = (ring) => Math.abs(ring.reduce((sum, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return sum + x * v - u * y }, 0) / 2)

const rings = new Map() // code → rings without the closing point
for (const { properties: p, geometry: g } of features) {
  const own = RENAMED[p.ADM0_A3] || (/^[A-Z]{3}$/.test(p.ISO_A3_EH) ? p.ISO_A3_EH : p.ADM0_A3)
  for (const [outer] of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) {
    const ring = outer.slice(0, -1).map(([x, y]) => [+x.toFixed(5), +y.toFixed(5)])
    const [a, b, c, d] = box(ring)
    const apart = APART.find(([, of, w, s, e, n]) => of === own && a >= w && b >= s && c <= e && d <= n)
    const code = apart ? apart[0] : own
    rings.set(code, [...(rings.get(code) || []), ring])
  }
}

// The size of a country is the size of its largest piece.
const detail = new Map([...rings].map(([code, list]) => {
  list.sort((p, q) => area(q) - area(p))
  const [a, b, c, d] = box(list[0])
  return [code, Math.min(0.1, Math.max(0.0004, Math.hypot((c - a) * Math.cos((((b + d) / 2) * Math.PI) / 180), d - b) / 220))]
}))

const at = ([x, y]) => `${x},${y}`
const owners = new Map()
for (const [code, list] of rings) for (const ring of list) for (const p of ring) owners.set(at(p), new Set([...(owners.get(at(p)) || []), code]))
const shared = (p) => [...owners.get(at(p))].sort().join()

/** Douglas-Peucker, both ends kept, and the way along the pole that closes Antarctica. */
function thin(line, tolerance) {
  const keep = new Uint8Array(line.length); keep[0] = keep[line.length - 1] = 1
  const fixed = line.map((_, i) => i).filter((i) => keep[i] || line[i][1] < -89.9 || (line[i][1] < -60 && Math.abs(line[i][0]) > 179.9))
  const todo = fixed.slice(1).map((j, i) => [fixed[i], j])
  for (const i of fixed) keep[i] = 1
  while (todo.length) {
    const [i, j] = todo.pop()
    const [ax, ay] = line[i]; const k = Math.cos((ay * Math.PI) / 180) || 0.01
    const ux = (line[j][0] - ax) * k; const uy = line[j][1] - ay; const len = ux * ux + uy * uy
    let far = 0; let mid = 0
    for (let n = i + 1; n < j; n++) {
      const px = (line[n][0] - ax) * k; const py = line[n][1] - ay
      const t = len ? Math.max(0, Math.min(1, (px * ux + py * uy) / len)) : 0
      const off = Math.hypot(px - t * ux, py - t * uy)
      if (off > far) { far = off; mid = n }
    }
    if (far > tolerance) { keep[mid] = 1; todo.push([i, mid], [mid, j]) }
  }
  return line.filter((_, i) => keep[i])
}

function cut(ring) {
  // Start where the neighbour changes, so every stretch between two such places
  // is the same list of points for both countries.
  const n = ring.length
  const turns = ring.map((p, i) => i).filter((i) => { const me = shared(ring[i]); return me.length > 7 || me !== shared(ring[(i + n - 1) % n]) && me !== shared(ring[(i + 1) % n]) || me.length > 3 && me !== shared(ring[(i + 1) % n]) || me.length > 3 && me !== shared(ring[(i + n - 1) % n]) })
  const starts = turns.length > 1 ? turns : [0, Math.floor(n / 2)]
  const [w, s1, e, n1] = box(ring)
  const island = turns.length > 1 || ring.some((p) => shared(p).length > 3) ? Infinity : Math.hypot(e - w, n1 - s1) / 12
  return starts.flatMap((from, s) => {
    const to = starts[(s + 1) % starts.length]
    const line = []
    for (let i = from; ; i = (i + 1) % n) { line.push(ring[i]); if (i === to && line.length > 1) break }
    const middle = line[Math.floor(line.length / 2)]
    const tolerance = Math.min(island, ...[...owners.get(at(middle))].map((code) => detail.get(code)))
    const turned = at(line[0]) > at(line[line.length - 1])
    const thinned = thin(turned ? line.reverse() : line, tolerance)
    return (turned ? thinned.reverse() : thinned).slice(0, -1)
  })
}

const out = {}; let points = 0
for (const [code, list] of [...rings].sort()) {
  const fine = detail.get(code)
  const scale = fine > 0.004 ? 1000 : 10000
  // Islands too small to see are left out, except those of India: no map of it
  // goes without Lakshadweep and the Nicobar Islands.
  const worth = list.filter((ring, i) => i === 0 || code === 'IND' || area(ring) > (fine * 2.5) ** 2)
  out[code] = [scale, ...worth.map(cut).filter((ring) => ring.length > 2).map((ring) => {
    let u = 0; let v = 0; const flat = []
    for (const [x, y] of ring) {
      const nx = Math.round(x * scale); const ny = Math.round(y * scale)
      if (flat.length && nx === u && ny === v) continue
      flat.push(nx - u, ny - v); u = nx; v = ny
    }
    points += flat.length / 2
    return flat
  })]
}

const inside = (code, lng, lat) => out[code].slice(1).some((flat) => {
  let is = false; const ring = []
  for (let i = 0, u = 0, v = 0; i < flat.length; i += 2) { u += flat[i]; v += flat[i + 1]; ring.push([u / out[code][0], v / out[code][0]]) }
  ring.forEach(([x, y], i) => { const [u, v] = ring.at(i - 1); if (y > lat !== v > lat && lng < ((u - x) * (lat - y)) / (v - y) + x) is = !is })
  return is
})
const IN_INDIA = { Kargil: [76, 34.5], Gilgit: [74.3, 35.9], Skardu: [75.6, 35.3], Muzaffarabad: [73.5, 34.37], Siachen: [77.1, 35.4], Shaksgam: [76.6, 36.1], 'Aksai Chin': [79.5, 35.2], Tawang: [91.87, 27.58], 'Arunachal Pradesh': [94.5, 28], Walong: [97, 28.13] }
for (const [place, at] of Object.entries(IN_INDIA)) {
  const holders = Object.keys(out).filter((code) => inside(code, ...at))
  if (holders.join() !== 'IND') throw new Error(`${place} lies in ${holders.join(' and ') || 'no country'}, not in India: use the _ind file`)
}

fs.writeFileSync(OUT, JSON.stringify(out))
console.log(`${rings.size} countries, ${points} points, ${Math.round(fs.statSync(OUT).size / 1024)} KB`)
