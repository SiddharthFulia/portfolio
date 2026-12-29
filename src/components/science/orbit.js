// Where a satellite is and where it goes next, worked out from its two-line
// elements: the ellipse, the slow turn that the bulge of the Earth gives it, and
// the Earth turning below. Right to about a degree while the elements are fresh.

const RAD = Math.PI / 180
const GM = 398600.4418 // km³/s²
const EARTH = 6371
const ISS_TILT = 51.64
const ISS_LAP = 92.9 // minutes
const wrap = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180

/** The two lines as orbital elements. */
export function parseTLE(line1, line2) {
  if (!line2) return null
  const parts = line2.trim().split(/\s+/)
  if (parts.length < 8) return null
  const year = +line1.slice(18, 20)
  const day = parseFloat(line1.slice(20, 32))
  return {
    inclination: parseFloat(parts[2]),
    raan: parseFloat(parts[3]),
    eccentricity: parseFloat('0.' + parts[4]),
    argPerigee: parseFloat(parts[5]),
    meanAnomaly: parseFloat(parts[6]),
    meanMotion: parseFloat(parts[7]), // revs/day
    drag: parseFloat(line1.slice(33, 43)) || 0,
    epoch: Date.UTC(year < 57 ? 2000 + year : 1900 + year, 0, 1) + (day - 1) * 86_400_000,
  }
}

/** Period and height above ground from the mean motion, by Kepler's third law. */
export function orbitFacts(elements) {
  if (!elements?.meanMotion) return null
  const n = (elements.meanMotion * 2 * Math.PI) / 86400
  const a = Math.cbrt(GM / (n * n))
  return { periodMinutes: 1440 / elements.meanMotion, altitude: a - EARTH, a }
}

/** The place on the ground right below: [lng, lat]. */
export function placeAt(el, time) {
  const days = (time - el.epoch) / 86_400_000
  const { a } = orbitFacts(el)
  const e = el.eccentricity
  const i = el.inclination * RAD
  // How fast the oblate Earth turns the orbit, in degrees a day
  const k = 1.5 * 1.08263e-3 * (6378.137 / (a * (1 - e * e))) ** 2 * 360 * el.meanMotion
  const node = el.raan - k * Math.cos(i) * days
  const perigee = el.argPerigee + k * (2 - 2.5 * Math.sin(i) ** 2) * days
  const M = ((el.meanAnomaly + 360 * (el.meanMotion * days + el.drag * days * days)) % 360) * RAD
  let E = M
  for (let j = 0; j < 12; j += 1) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E))
  const seen = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2))
  const u = seen + perigee * RAD
  const turned = 280.46061837 + 360.98564736629 * (time / 86_400_000 + 2440587.5 - 2451545)
  return [
    wrap(node + Math.atan2(Math.cos(i) * Math.sin(u), Math.cos(u)) / RAD - turned),
    Math.asin(Math.sin(i) * Math.sin(u)) / RAD,
  ]
}

/** One lap from now on, at most a day of it. */
export function trackOf(el, from) {
  const minutes = Math.min(1440, 1440 / el.meanMotion)
  return Array.from({ length: 241 }, (_, i) => placeAt(el, from + (i / 240) * minutes * 60_000))
}

/** The ISS, from two sightings a few seconds apart: which way it goes is all that is missing. */
export function issTrack([lngA, latA], [lngB, latB], laps = 1) {
  const i = ISS_TILT * RAD
  const up = latB >= latA
  const s = Math.asin(Math.max(-1, Math.min(1, Math.sin(latB * RAD) / Math.sin(i))))
  const start = up ? s : Math.PI - s
  const along = (u) => Math.atan2(Math.cos(i) * Math.sin(u), Math.cos(u)) / RAD
  return Array.from({ length: 241 }, (_, j) => {
    const minutes = (j / 240) * laps * ISS_LAP
    const u = start + (minutes / ISS_LAP) * 2 * Math.PI
    return [wrap(lngB + along(u) - along(start) - minutes * (0.25068 + 0.0035)), Math.asin(Math.sin(i) * Math.sin(u)) / RAD]
  })
}

/** Cut where it leaves the map on one side and comes back on the other. */
export function cutAtDateLine(points) {
  const parts = [[]]
  points.forEach((p, i) => {
    const before = points[i - 1]
    if (before && Math.abs(p[0] - before[0]) > 180) {
      const side = before[0] > 0 ? 180 : -180
      const share = (side - before[0]) / (p[0] + 2 * side - before[0])
      const lat = before[1] + (p[1] - before[1]) * share
      parts[parts.length - 1].push([side, lat])
      parts.push([[-side, lat]])
    }
    parts[parts.length - 1].push(p)
  })
  return parts
}
