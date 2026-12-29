// Outlines of all countries for /explore/countries, in one small file.
//
//   node scripts/country-shapes.mjs ne_10m_admin_0_countries.geojson
//
// Source: Natural Earth 1:10m countries (public domain),
// https://github.com/nvkelso/natural-earth-vector/tree/master/geojson
//
// Writes public/media/earth/countries.json: { IND: [scale, ring, ring…], … }.
// A ring is lng, lat, lng, lat… times scale, each pair as the step from the one
// before it, largest ring first.
//
// Every outline keeps about the same detail for its size. A border is cut once,
// with the detail of the smaller of its two countries, so neighbours still meet.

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
  return starts.flatMap((from, s) => {
    const to = starts[(s + 1) % starts.length]
    const line = []
    for (let i = from; ; i = (i + 1) % n) { line.push(ring[i]); if (i === to && line.length > 1) break }
    const middle = line[Math.floor(line.length / 2)]
    const tolerance = Math.min(...[...owners.get(at(middle))].map((code) => detail.get(code)))
    const turned = at(line[0]) > at(line[line.length - 1])
    const thinned = thin(turned ? line.reverse() : line, tolerance)
    return (turned ? thinned.reverse() : thinned).slice(0, -1)
  })
}

const out = {}; let points = 0
for (const [code, list] of [...rings].sort()) {
  const fine = detail.get(code)
  const scale = fine > 0.03 ? 100 : fine > 0.004 ? 1000 : 10000
  const worth = list.filter((ring, i) => i === 0 || area(ring) > (fine * 4) ** 2)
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
fs.writeFileSync(OUT, JSON.stringify(out))
console.log(`${rings.size} countries, ${points} points, ${Math.round(fs.statSync(OUT).size / 1024)} KB`)
